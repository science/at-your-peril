import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { createBoard, placeAtStation } from "../../src/exercise/board.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, submit, tick, type Session } from "../../src/cli/session.ts";
import { snapshot } from "../../src/inspect/frame.ts";
import { ours } from "../../src/orders/world.ts";

const tmp = () => mkdtempSync(join(tmpdir(), "ayp-record-"));

/** A hash of the god-view frame every ten seconds of game time, and at every event. */
function watch(s: Session): string[] {
  const out: string[] = [];
  s.observers.push((w, ev) => {
    if (Math.round(w.t / 0.5) % 20 === 0 || ev.length) out.push(`${w.t} ${createHash("sha1").update(JSON.stringify(snapshot(w, ev))).digest("hex")}`);
  });
  return out;
}

/** Part of the demo, as a player would type it, with real time passing between orders. */
function play(s: Session): void {
  execute(s, "make sail plain sail");
  for (let i = 0; i < 50; i++) tick(s, 0.2); // ten seconds at ×1
  execute(s, "steer W");
  execute(s, "x20");
  for (let i = 0; i < 30; i++) tick(s, 0.2);
  execute(s, "status");
  execute(s, "wait 5");
  execute(s, "beat to NE 2");
  execute(s, "next");
  execute(s, "next");
  execute(s, "steer 351");
  execute(s, "next"); // no end to wait for: the officer asks, and the answer is logged too
  execute(s, "yes");
}

describe("the command log", () => {
  it("keeps every command from the start of the game with its game time", () => {
    const s = createSession(demo(1), { scenario: "demo", seed: 1 });
    execute(s, "make sail plain sail");
    for (let i = 0; i < 50; i++) tick(s, 0.2);
    execute(s, "steer W");
    expect(s.history).toEqual([
      { t: 0, line: "make sail plain sail" },
      { t: 10, line: "steer W" },
    ]);
  });

  it("record <file> writes the header and the commands so far, then each new one; record off ends it", () => {
    const file = join(tmp(), "game.jsonl");
    const s = createSession(demo(1), { scenario: "demo", seed: 1, autoPause: false });
    execute(s, "make sail plain sail");
    execute(s, "wait 1");
    expect(execute(s, `record ${file}`).join(" ")).toMatch(/Recording/);
    execute(s, "steer W");
    execute(s, "wait 2");
    execute(s, "record off");
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.header).toMatchObject({ type: "commands", scenario: "demo", seed: 1, autoPause: "off" });
    expect(log.entries.map((e) => e.line)).toEqual(["make sail plain sail", "wait 1", "steer W", "wait 2"]);
    expect(log.entries[2]!.t).toBe(60);
    expect(log.end).toBe(180);
  });

  it("a game started at a station on the working-up board says so in the header", () => {
    const file = join(tmp(), "board.jsonl");
    const s = createSession(createBoard(1, { par: false }), { scenario: "working-up", seed: 1, station: "narrows" });
    execute(s, `record ${file}`);
    expect(readCommandLog(readFileSync(file, "utf8")).header).toMatchObject({ scenario: "working-up", station: "narrows" });
  });

  it("replaying a command log reproduces the game exactly", () => {
    const file = join(tmp(), "game.jsonl");
    const a = createSession(demo(1), { scenario: "demo", seed: 1 });
    const seen = watch(a);
    execute(a, `record ${file}`);
    play(a);
    execute(a, "quit");
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.end).toBe(a.clock.world.t);

    const b = createSession(demo(log.header.seed), { scenario: log.header.scenario, seed: log.header.seed, autoPause: log.header.autoPause });
    const again = watch(b);
    replayCommands(b, log);
    expect(b.clock.world.t).toBe(a.clock.world.t);
    expect(again.length).toBeGreaterThan(50);
    expect(again).toEqual(seen);
  });

  it("a working-up day replays exactly from the progress in its header, and the save is left alone", async () => {
    const { newProgress, progressAfter } = await import("../../src/exercise/progress.ts");
    const { memoryStore, keepProgress, progressSource } = await import("../../src/cli/saves.ts");
    const start = progressAfter(newProgress("Apollo"), 1, 45, [
      { trial: "narrows", title: "The narrows", accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] },
    ]);
    const file = join(tmp(), "day.jsonl");
    const wa = createBoard(1, { par: false, progress: start });
    placeAtStation(wa, "out-and-back"); // just short of its start line, so it is under way before it is given up
    const a = createSession(wa, { scenario: "working-up", seed: 1, station: "out-and-back" });
    const store = memoryStore(start);
    keepProgress(a, store);
    const seen = watch(a);
    execute(a, `record ${file}`);
    execute(a, "make sail plain sail");
    execute(a, "sail the course");
    execute(a, "wait 10");
    expect(a.clock.world.exercise?.progress.started).toBe(true);
    execute(a, "abandon");
    execute(a, "wait 2");
    execute(a, "quit");
    expect(store.saved).toHaveLength(1);
    const log = readCommandLog(readFileSync(file, "utf8"));

    const source = progressSource(log.header.scenario, "captain", log, tmp());
    expect(source.store).toBeNull();
    const wb = createBoard(log.header.seed, { par: false, progress: source.progress! });
    placeAtStation(wb, log.header.station!);
    const b = createSession(wb, { scenario: "working-up", seed: 1, autoPause: log.header.autoPause });
    const again = watch(b);
    replayCommands(b, log);
    expect(b.clock.world.board!.day).toBe(2);
    expect(again).toEqual(seen);
  });

  it("an order a paid tier understood is logged with its reply, and replays with no service", async () => {
    const file = join(tmp(), "game.jsonl");
    const reply = { kind: "directive" as const, directive: { intent: { kind: "steer" as const, course: { kind: "absolute" as const, deg: 200 } } } };
    const a = createSession(demo(1), { scenario: "demo", seed: 1, providers: { model: { interpret: async () => reply } } });
    execute(a, `record ${file}`);
    await submit(a, "make sail plain sail");
    await submit(a, "run her off to the sou'-sou'-west-ish, would you");
    await submit(a, "wait 2");
    await submit(a, "quit");
    const log = readCommandLog(readFileSync(file, "utf8"));
    expect(log.header.v).toBe(3);
    expect(log.entries[1]).toEqual({ t: 0, line: "run her off to the sou'-sou'-west-ish, would you", reply });
    expect(log.entries[0]!.reply).toBeUndefined(); // the lexicon's own lines need no reply stored

    const b = createSession(demo(1), { scenario: "demo", seed: 1 }); // no providers at all
    replayCommands(b, log);
    expect(b.clock.world.t).toBe(a.clock.world.t);
    expect(ours(b.clock.world).crew.helm.order).toEqual(ours(a.clock.world).crew.helm.order);
    expect(ours(b.clock.world).ship.heading).toBe(ours(a.clock.world).ship.heading);
  });

  it("older logs' auto-pause on means the aggressive setting they were played with", () => {
    const head = (autoPause: unknown) => readCommandLog(JSON.stringify({ type: "commands", v: 2, scenario: "demo", seed: 1, autoPause })).header.autoPause;
    expect(head(true)).toBe("aggressive");
    expect(head(false)).toBe("off");
    expect(head("normal")).toBe("normal");
  });

  it("version 1 logs, lines only, still replay", () => {
    const log = readCommandLog([
      JSON.stringify({ type: "commands", v: 1, scenario: "demo", seed: 1, autoPause: true }),
      JSON.stringify({ t: 0, line: "steer W" }),
    ].join("\n"));
    const s = createSession(demo(1), { scenario: "demo", seed: 1 });
    replayCommands(s, log);
    expect(ours(s.clock.world).order?.spec).toEqual({ kind: "steer", heading: 270 });
  });
});
