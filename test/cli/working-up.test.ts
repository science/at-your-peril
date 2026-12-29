/**
 * Working up, played as the captain types it (docs/design/working-up.md, demo script): two days in
 * one game, each exercise sailed by the master on the captain's orders, the Port Admiral's letters
 * at the close of each day; the exercises under sail done, the second part of working up the next
 * day, boarding the hoy; the third, the great guns, ending in the sham fight; and the Admiralty's
 * letter when every part has been performed.
 *
 * The passages between stations are skipped by putting her at each start, as --station does;
 * par is left out (createBoard's par: false), so the time allowed is set by hand where it matters.
 */
import { describe, expect, it } from "vitest";
import { keepProgress, memoryStore } from "../../src/cli/saves.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { BOARD_STATIONS, createBoard, placeAtStation, trialInHand } from "../../src/exercise/board.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import { captainOf } from "../../src/orders/captain.ts";
import type { TaskResult } from "../../src/exercise/result.ts";

const done = (trial: string): TaskResult => ({ trial, title: trial, accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: null, limit: null, splits: [] });

const say = (s: Session, line: string) => execute(s, line).join("\n");
/** Let the test worker breathe between long runs of simulation, so vitest's own messages are answered. */
const breathe = () => new Promise((r) => setImmediate(r));

/** Put her at a station's start, begin it, and have the master sail it until it has a result. */
async function sail(s: Session, id: string, name: string, order = "sail the course"): Promise<string> {
  const n = results(s).length;
  placeAtStation(s.clock.world, id);
  const out = [say(s, `begin ${name}`), say(s, "make sail plain sail"), say(s, order)];
  for (let i = 0; i < 20 && results(s).length === n; i++) {
    if (s.clock.world.officers.inquiry) out.push(say(s, "no")); // the officers' questions about sail: carry on as ordered
    const said = say(s, "next");
    out.push(said);
    await breathe();
    // Brought to, the order is done but the station is not: run on until something turns up.
    if (said.includes("Run on until something turns up")) out.push(say(s, "yes"));
  }
  return out.join("\n");
}
const results = (s: Session) => s.clock.world.board!.results;

describe("working up, the demo script", () => {
  it("three days: an exercise done, one failed, the letter; the rest the next day; then the second part, boarding the hoy", async () => {
    const s = createSession(createBoard(1, { par: false }), { scenario: "working-up", seed: 1 });
    const store = memoryStore();
    keepProgress(s, store);
    expect(say(s, "board")).toMatch(/\[ \] Windward and leeward/);

    // Day one: the windward and leeward, accomplished.
    expect(await sail(s, "windward-leeward", "windward and leeward")).toMatch(/Finished/);
    expect(results(s).at(-1)).toMatchObject({ trial: "windward-leeward", accomplished: true });

    // The out and back, outside a time allowed set too short to make.
    s.clock.world.board!.stations.find((x) => x.id === "out-and-back")!.exercise.limit = 600;
    await sail(s, "out-and-back", "out and back");
    expect(results(s).at(-1)).toMatchObject({ trial: "out-and-back", accomplished: false, reason: "outside the time" });

    // "That will do for today": the Port Admiral commends one, notes the other, names what wants.
    const close = say(s, "That will do for today.");
    expect(close).toMatch(/The windward and leeward was performed in/);
    expect(close).toMatch(/The out and back took [^.]*outside the 10 minutes allowed/);
    expect(close).toMatch(/You will exercise your ship's company further at the out and back, the triangle, the narrows and bringing to by the mark boat/);
    expect(store.saved.at(-1)).toMatchObject({ day: 1, complete: false });
    expect(store.saved.at(-1)!.letters).toHaveLength(1);

    // Day two, in the same game: the board remembers the windward and leeward.
    expect(say(s, "tomorrow")).toMatch(/The second day of working up/);
    expect(say(s, "board")).toMatch(/\[x\] Windward and leeward[^\n]*best: satisfactory/);
    for (const [id, name, order] of [
      ["out-and-back", "out and back", "sail the course"],
      ["triangle", "triangle", "sail the course"],
      ["narrows", "narrows", "sail the course"],
      ["bring-to", "bring to", "bring to by the mark boat"],
    ] as const) {
      await sail(s, id, name, order);
      expect(results(s).at(-1), id).toMatchObject({ trial: id, accomplished: true });
    }

    // The first lieutenant: every exercise done; shall we stand in for the rendezvous?
    let asked = "";
    for (let i = 0; i < 10 && !asked.includes("every exercise the Port Admiral set us"); i++) {
      if (s.clock.world.officers.inquiry && s.clock.world.officers.inquiry.kind !== "board-done") say(s, "no");
      asked = say(s, "wait 2");
    }
    expect(asked).toMatch(/First lieutenant: That is every exercise the Port Admiral set us, sir\. Shall we stand in for the rendezvous, sir\?/);
    expect(say(s, "yes")).toMatch(/Make for the rendezvous/);

    // She arrives; the exercises under sail done, the Port Admiral sends her on to the second part: boarding the hoy.
    const arrived = await arrive(s);
    expect(arrived).toMatch(/A letter from the Port Admiral/);
    expect(arrived).toMatch(/The exercises under sail having been performed to my satisfaction, you will put to sea again tomorrow and exercise your people at boarding the hoy and following the cutter/);
    expect(arrived).not.toMatch(/A letter from the Admiralty/);
    expect(arrived).toMatch(/Shall we stand out again tomorrow, sir/);
    expect(store.saved.at(-1)).toMatchObject({ day: 2, complete: false });

    // Day three: the second part of working up, the hoy and the cutter its exercises.
    const third = say(s, "tomorrow");
    expect(third).toMatch(/The third day of working up, and the first of its second part: boarding, and working with her boats/);
    expect(third).toMatch(/moored the dockyard hoy/);
    expect(say(s, "board")).toMatch(/\[ \] Board the hoy/);
    expect(say(s, "board")).toMatch(/\[ \] Follow the cutter/);
    expect(say(s, "board")).not.toMatch(/Windward and leeward/);
  });

  it("the second part, the cutter followed the day before: the hoy laid aboard, grappled and boarded; at the rendezvous, sent on to the great guns", async () => {
    const part1 = progressAfter(newProgress("Apollo"), 2, 45, [...BOARD_STATIONS.filter((x) => x.part === 1).map((x) => done(x.trial)), done("boat")]);
    const s = createSession(createBoard(1, { par: false, progress: part1 }), { scenario: "working-up", seed: 1 });
    const store = memoryStore();
    keepProgress(s, store);
    const w = () => s.clock.world;
    placeAtStation(w(), "hoy");
    say(s, "begin hoy");
    expect(say(s, "beat to quarters")).toMatch(/cleared for action in six minutes/);
    say(s, "sail the course");
    for (let i = 0; i < 20 && !trialInHand(w())?.progress.started; i++) { say(s, "next 2"); await breathe(); }
    expect(say(s, "lay her aboard")).toMatch(/Lay the hoy aboard, aye aye, sir/);
    let log = "";
    for (let i = 0; i < 60 && !log.includes("Alongside, sir"); i++) { log += say(s, "next 5"); await breathe(); }
    expect(log).toMatch(/Alongside, sir/);
    expect(say(s, "grapple her")).toMatch(/Grapnels away, sir!/);
    for (let i = 0; i < 20 && w().grapple?.phase !== "fast"; i++) say(s, "next 1");
    expect(say(s, "boarders away")).toMatch(/Away boarders/);
    for (let i = 0; i < 20 && !results(s).length; i++) say(s, "next 1");
    expect(results(s).at(-1)).toMatchObject({ trial: "hoy", accomplished: true });

    // The first lieutenant: every exercise done; she stands in for the rendezvous.
    let asked = "";
    for (let i = 0; i < 10 && !asked.includes("every exercise the Port Admiral set us"); i++) {
      if (w().officers.inquiry && w().officers.inquiry!.kind !== "board-done") say(s, "no");
      asked = say(s, "wait 2");
    }
    expect(say(s, "yes")).toMatch(/Make for the rendezvous/);
    const arrived = await arrive(s);
    expect(arrived).toMatch(/exercise your people at the great guns at a mark and the sham fight/);
    expect(arrived).not.toMatch(/A letter from the Admiralty/);
    expect(store.saved.at(-1)).toMatchObject({ day: 3, complete: false });
    const fourth = say(s, "tomorrow");
    expect(fourth).toMatch(/third part: exercising the great guns/);
    expect(say(s, "board")).toMatch(/\[ \] The sham fight/);
  });

  it("the third part, the mark fired the day before: the sham fight against the Circe at her berth; at the rendezvous, ready for sea, and the Admiralty writes", async () => {
    const before = progressAfter(newProgress("Apollo"), 3, 45, [...BOARD_STATIONS.filter((x) => x.part < 3).map((x) => done(x.trial)), done("great-guns")]);
    const s = createSession(createBoard(1, { par: false, progress: before }), { scenario: "working-up", seed: 1 });
    const store = memoryStore();
    keepProgress(s, store);
    const w = () => s.clock.world;
    const circe = () => w().ships.find((v) => v.id === "circe")!;
    expect(circe().ship.name).toBe("Circe"); // lying at her berth all day
    placeAtStation(w(), "sham-fight");
    expect(say(s, "begin sham fight")).not.toMatch(/no such exercise/);
    expect(say(s, "beat to quarters")).toMatch(/cleared for action in six minutes/);
    say(s, "sail the course");
    for (let i = 0; i < 20 && !trialInHand(w())?.progress.started; i++) { say(s, "next 1"); await breathe(); }
    expect(captainOf(circe())?.fighting).toBe(true);
    // Two cables off her beam (T105 items 4 to 6, 2026-12-18): her sails holed by their size stand, and at three
    // cables (or four) the long exchange ruled the Apollo beaten at 09:51, 89 of her men out to the Circe's 71; at one
    // and a half, two or two and a half cables she wins.
    expect(say(s, "keep station on her beam, two cables off")).toMatch(/aye aye, sir/i);
    for (let i = 0; i < 20 && !w().ships[0]!.quarters?.readyAt || w().t < w().ships[0]!.quarters!.readyAt!; i++) say(s, "next 1");
    expect(say(s, "run out your guns")).toMatch(/aye aye/i);
    expect(say(s, "fire as they bear")).toMatch(/aye aye/i);
    let log = "";
    // He takes his officers' advice: to close her, and to turn from her rake. With the carronades served quicker (T97,
    // 2026-12-18) a captain who let the Circe rake him unanswered was ruled beaten at 09:13.
    // The master asks of her rake once while we keep station on her (T261), and then only says it: he orders the turn himself.
    for (let i = 0, said = ""; i < 200 && !results(s).some((r) => r.trial === "sham-fight"); i++) {
      said = say(s, w().officers.inquiry ? "yes" : /Master: The Circe .*rak(e|ing) us/.test(said) ? "turn away from the fire" : "next 1");
      log += said;
      await breathe();
    }
    expect(log).toMatch(/The umpires rule the Circe beaten, sir/);
    expect(results(s).at(-1)).toMatchObject({ trial: "sham-fight", accomplished: true });
    expect(say(s, "beat the retreat")).toMatch(/aye aye/i);
    // She has struck: the captain heaves to. (Left keeping station on a ship lying to, the master is
    // at the braces for half an hour, and the first lieutenant waits for a quiet moment to speak.)
    expect(say(s, "heave to")).toMatch(/aye aye/i);

    let asked = "";
    for (let i = 0; i < 10 && !asked.includes("every exercise the Port Admiral set us"); i++) {
      if (w().officers.inquiry && w().officers.inquiry!.kind !== "board-done") say(s, "no");
      asked = say(s, "wait 2");
    }
    expect(say(s, "yes")).toMatch(/Make for the rendezvous/);
    const arrived = await arrive(s);
    expect(arrived).toMatch(/ready for sea/);
    expect(arrived).toMatch(/A letter from the Admiralty[\s\S]*off Ushant/);
    expect(arrived).toMatch(/We have no further orders yet, sir/);
    expect(store.saved.at(-1)).toMatchObject({ day: 4, complete: true });
    expect(say(s, "save and quit")).toMatch(/Very good, sir/);
    expect(s.quit).toBe(true);
  }, 300_000);
});

describe("an old save", () => {
  it("made complete before the second part existed: the day's end asks about tomorrow, for the hoy still wants doing", () => {
    const part1 = { ...progressAfter(newProgress("Apollo"), 2, 45, BOARD_STATIONS.filter((x) => x.part === 1).map((x) => done(x.trial))), complete: true };
    const s = createSession(createBoard(1, { par: false, progress: part1 }), { scenario: "working-up", seed: 1 });
    s.clock.world.board!.results.push({ ...done("hoy"), accomplished: false, grade: null, reason: "abandoned", total: null });
    const close = say(s, "that will do for today");
    expect(close).toMatch(/Shall we stand out again tomorrow, sir/);
    expect(close).not.toMatch(/no further orders/);
  });
});

/** Run on until she arrives at the rendezvous and the day ends, answering the officers no. */
async function arrive(s: Session): Promise<string> {
  let out = "";
  for (let i = 0; i < 10 && !s.clock.world.board!.ended; i++) {
    if (s.clock.world.officers.inquiry) say(s, "no");
    out += say(s, "next") + "\n";
    await breathe();
  }
  return out;
}
