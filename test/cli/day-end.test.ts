/**
 * The close of a day of working up in the game (docs/design/working-up.md, model 4): the captain
 * ends it, or she arrives at the rendezvous under orders; the letters are shown and saved; the
 * game asks whether to stand out again tomorrow or see her secured.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { keepProgress, memoryStore } from "../../src/cli/saves.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { beginStation, BOARD_STATIONS, createBoard, dayWind, placeAtStation } from "../../src/exercise/board.ts";
import { newProgress, progressAfter, type Progress } from "../../src/exercise/progress.ts";
import type { TaskResult } from "../../src/exercise/result.ts";
import { replyOffline } from "../../src/command/replies.ts";
import { ours } from "../../src/orders/world.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "ayp-dayend-"));
const result = (trial: string, over: Partial<TaskResult> = {}): TaskResult => ({
  trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000,
  touches: 0, par: 2800, limit: 5400, splits: [], ...over,
});
const allBut = (...left: string[]): Progress =>
  progressAfter(newProgress("Apollo"), 1, 45, BOARD_STATIONS.filter((s) => !left.includes(s.trial)).map((s) => result(s.trial)));

/** A session on the board, with the store it saves to; `did` exercises already done today. */
function game(opts: { progress?: Progress; did?: string[] } = {}) {
  const s = createSession(createBoard(1, { par: false, progress: opts.progress ?? newProgress("Apollo") }), { scenario: "working-up", seed: 1 });
  const store = memoryStore();
  keepProgress(s, store);
  for (const t of opts.did ?? []) s.clock.world.board!.results.push(result(t));
  return { s, store };
}
const say = (s: Session, line: string) => execute(s, line).join("\n");

describe("ending the day by word", () => {
  it("the first lieutenant acknowledges, the Port Admiral's letter is read, and the game asks about tomorrow", () => {
    const { s } = game({ did: ["windward-leeward"] });
    const out = say(s, "That will do for today.");
    expect(out).toMatch(/^First lieutenant: Very good, sir\./);
    expect(out).toMatch(/A letter from the Port Admiral/);
    expect(out).toMatch(/Port Admiral's Office, Plymouth/);
    expect(out).toMatch(/Shall we stand out again tomorrow, sir, or shall I see her secured\? \(tomorrow; or save and quit\)$/);
    expect(s.clock.world.board!.ended?.how).toBe("dismissed");
    expect(s.clock.paused).toBe(true);
  });

  it("warns that an exercise in hand goes down as not accomplished", () => {
    const { s } = game();
    beginStation(s.clock.world, "narrows");
    s.clock.world.exercise!.progress.started = true;
    s.clock.world.exercise!.progress.startT = 0;
    expect(say(s, "end the day")).toMatch(/The narrows will go down as not accomplished, sir\./);
    expect(s.clock.world.board!.results.map((r) => r.reason)).toEqual(["day ended"]);
  });

  it("with nothing attempted, there is nothing to report and nothing is saved", () => {
    const { s, store } = game();
    expect(say(s, "that'll do for today")).toMatch(/Nothing was performed today, sir: there is nothing to report to the Port Admiral\./);
    expect(store.saved).toHaveLength(0);
  });

  it("off the board, it is the order to go home, and where there is no day to end he says so; a bare \"that will do\" still answers an officer's question", () => {
    expect(say(createSession(demo(1)), "that will do for today")).toMatch(/There's no business here to be ended, sir/);
    // A reply must match a whole part of the line: the longer phrase is never read as silence.
    expect(replyOffline("that will do")).toBe("silence");
    expect(replyOffline("that will do for today")).toBeNull();
  });
});

describe("arriving at the rendezvous", () => {
  it("under orders to make for it, ends the day with the letter and the question", () => {
    const { s } = game({ did: ["windward-leeward"] });
    expect(say(s, "stand in for the rendezvous")).toMatch(/aye aye/i);
    const out = say(s, "next");
    expect(out).toMatch(/A letter from the Port Admiral/);
    expect(out).toMatch(/Shall we stand out again tomorrow/);
    expect(s.clock.world.board!.ended?.how).toBe("arrived");
  });
});

describe("after the day has ended", () => {
  it("orders and time are refused; the board, the letters, the orders and help still answer", () => {
    const { s } = game({ did: ["windward-leeward"] });
    say(s, "that will do for today");
    const t = s.clock.world.t;
    for (const line of ["steer east", "next", "resume", "x10", "wait 5"]) expect(say(s, line), line).toMatch(/^First lieutenant: The day is done, sir\./);
    expect(s.clock.world.t).toBe(t);
    expect(say(s, "board")).toMatch(/\[x\] Windward and leeward/);
    expect(say(s, "letters")).toMatch(/A letter from the Port Admiral/);
    expect(say(s, "orders")).toMatch(/By the Port Admiral at Plymouth/);
    expect(say(s, "help")).toMatch(/help/i);
  });

  it("the letters are saved with the progress", () => {
    const { s, store } = game({ did: ["windward-leeward"] });
    say(s, "that will do for today");
    expect(store.saved.at(-1)!.letters.map((l) => l.from)).toEqual(["the Port Admiral"]);
  });

  it("tomorrow: a new day in a new wind, the board laid again, what was done remembered", () => {
    const { s, store } = game({ did: ["windward-leeward"] });
    const before = s.clock.world;
    say(s, "that will do for today");
    const out = say(s, "tomorrow");
    const w = s.clock.world;
    expect(w).not.toBe(before);
    expect(w.board).toMatchObject({ day: 2, wind: dayWind(1, 2), results: [], ended: null });
    expect(w.board!.progress.tasks["windward-leeward"]?.accomplished).toBe(true);
    expect(out).toMatch(/By the Port Admiral at Plymouth/);
    expect(out).toMatch(/Windward and leeward[^\n]*\(Performed to my satisfaction\.\)/);
    // The new day sails, and saves as it goes.
    expect(say(s, "steer east")).toMatch(/aye aye/i);
    w.board!.results.push(result("narrows"));
    execute(s, "wait 1");
    expect(store.saved.at(-1)).toMatchObject({ day: 2 });
    expect(store.saved.at(-1)!.tasks["narrows"]?.accomplished).toBe(true);
  });

  it("an empty day repeats: tomorrow is the same day again", () => {
    const { s } = game();
    say(s, "that will do for today");
    say(s, "another day");
    expect(s.clock.world.board!.day).toBe(1);
  });

  it("save and quit ends the game", () => {
    const { s } = game({ did: ["windward-leeward"] });
    say(s, "that will do for today");
    expect(say(s, "save and quit")).toMatch(/Very good, sir/);
    expect(s.quit).toBe(true);
  });

  it("once the Admiralty has written, the question says there are no further orders yet", () => {
    const { s, store } = game({ progress: allBut("narrows"), did: ["narrows"] });
    const out = say(s, "that will do for today");
    expect(out).toMatch(/A letter from the Admiralty/);
    expect(out).toMatch(/Channel Fleet/);
    expect(out).toMatch(/We have no further orders yet, sir\. Another day's exercise, or shall I see her secured\? \(tomorrow; or save and quit\)$/);
    expect(store.saved.at(-1)!.complete).toBe(true);
  });
});

describe("the letters command", () => {
  it("shows the latest day's letters; letters all shows every one", () => {
    const { s } = game({ progress: progressAfter(allBut("narrows", "triangle"), 1, 45, [], [{ day: 1, from: "the Port Admiral", paragraphs: ["Day one."] }]), did: ["narrows"] });
    expect(say(s, "letters")).toMatch(/Day one\./);
    say(s, "that will do for today");
    const latest = say(s, "letters");
    expect(latest).not.toMatch(/Day one\./);
    expect(latest).toMatch(/The second day of working up/);
    expect(say(s, "letters all")).toMatch(/Day one\.[\s\S]*The second day of working up/);
  });

  it("with none yet, says so; off the board, there are none", () => {
    expect(say(game().s, "letters")).toMatch(/No letters yet, sir\./);
    expect(say(createSession(demo(1)), "letters")).toMatch(/no working-up board/);
  });
});

describe("a replay across the close of the day", () => {
  it("reproduces the next day exactly; the header holds the progress the game began with", () => {
    const file = join(tmp(), "days.jsonl");
    const start = allBut("out-and-back", "triangle");
    const wa = createBoard(1, { par: false, progress: start });
    placeAtStation(wa, "out-and-back");
    const a = createSession(wa, { scenario: "working-up", seed: 1, station: "out-and-back" });
    for (const line of ["begin out and back", "make sail plain sail", "sail the course"]) execute(a, line);
    for (let i = 0; i < 12 && !a.clock.world.board!.results.length; i++) execute(a, "next");
    expect(a.clock.world.board!.results).toHaveLength(1);
    execute(a, "that will do for today");
    execute(a, "tomorrow");
    execute(a, `record ${file}`); // begun on the second day: the log still starts from the first
    execute(a, "steer south");
    execute(a, "wait 3");
    execute(a, "record off");
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.header).toMatchObject({ progress: start, station: "out-and-back" });
    const wb = createBoard(1, { par: false, progress: log.header.progress! });
    placeAtStation(wb, log.header.station!);
    const b = createSession(wb, { scenario: "working-up", seed: 1, station: "out-and-back" });
    replayCommands(b, log);
    const [x, y] = [a.clock.world, b.clock.world];
    expect(x.board!.day).toBe(3); // the saved progress had one day sailed: this game began on the second
    expect(y.board!.day).toBe(3);
    expect(y.board!.progress).toEqual(x.board!.progress);
    expect(y.t).toBe(x.t);
    expect(ours(y).ship).toEqual(ours(x).ship);
  });
});
