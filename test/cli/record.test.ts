import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { demo } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { snapshot } from "../../src/inspect/frame.ts";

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
    expect(log.header).toMatchObject({ type: "commands", scenario: "demo", seed: 1, autoPause: false });
    expect(log.entries.map((e) => e.line)).toEqual(["make sail plain sail", "wait 1", "steer W", "wait 2"]);
    expect(log.entries[2]!.t).toBe(60);
    expect(log.end).toBe(180);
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
});
