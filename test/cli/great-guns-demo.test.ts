/**
 * The great guns at a mark, played through the REPL as a player would type it (docs/design/gunnery.md,
 * D6): Broke's cask a mile and a half off; beat to quarters; bring to with it on the beam; run out the
 * lee guns; fire as they bear; the first gun starts the clock; the last shot's fall ends it, with the
 * hits on the canvas and in the cask against the master and gunner's own.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 60) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("the great guns at a mark, played through the REPL", () => {
  it("the orders, quarters, bringing to by the cask, firing as they bear, and the tally against par", () => {
    const s = createSession(SCENARIOS["great-guns"]!.create(1));
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "mark") throw new Error("a mark");
    const log: string[] = [];

    // 1. The orders: the cask, the range, four rounds a gun counting the charge in the guns; par from the master and gunner's own run.
    expect(say(s, "orders", log).join("\n")).toMatch(/the cask, a beef cask moored, with a four-foot square of canvas[\s\S]*four rounds for every gun of one broadside[\s\S]*first gun to the fall of your last shot/);
    expect(say(s, "course", log).join("\n")).toMatch(/the cask on your lee beam, some 550 yards off[\s\S]*0 fired[\s\S]*par: 4 hits on the mark/);

    // 2. Beat to quarters, and bring to by the cask; once cleared, run out the lee guns on the way.
    expect(say(s, "beat to quarters", log).join("\n")).toMatch(/cleared for action in six minutes/);
    expect(say(s, "bring to by the cask", log).join("\n")).toMatch(/aye aye, sir/i);
    until(s, "next 2", () => has(log, /Cleared for action, sir/), log);
    // The gunner draws the damp sea charges and loads fresh from the ship's own stores (every-order-understood.md, O2).
    expect(has(log, /Cleared for action, sir\. The gunner has drawn the sea charges and loaded fresh from our own stores[\s\S]*four good broadsides/)).toBe(true);
    expect(say(s, "run out the starboard guns", log).join("\n")).toMatch(/aye aye/i);
    until(s, "next 2", () => w.ships[0]!.crew.manoeuvre?.kind === "heave-to" && w.ships[0]!.crew.manoeuvre.phase === "hove to", log);
    expect(has(log, /There's nothing to engage/)).toBe(false); // the mark is what she is at quarters for

    // 3. Fire as they bear: the first gun starts the clock.
    expect(say(s, "fire as they bear", log).join("\n")).toMatch(/aye aye/i);
    until(s, "next 1", () => ex.progress.started, log);
    expect(has(log, /First gun, sir/)).toBe(true);
    expect(say(s, "status", log).join("\n")).toMatch(/the mark: \d+ fired, \d+ effective, \d+ on it/);

    // 4. The last shot falls: the tally, against par. Fired promptly from her station, few are from too near.
    until(s, "next 1", () => ex.progress.finished, log, 30);
    expect(ex.progress.fired).toBe(88); // the charge in each gun of the broadside and the 66 issued
    expect(ex.progress.near).toBeLessThan(10);
    expect(has(log, /The last shot's fallen, sir: 88 rounds in \d+ minutes?.*; \d+ close enough to be called effective; \d+ on the mark, \d+ through the canvas and \d+ in the cask(; \d+ fired from nearer than 300 yards, and not counted)?\.$/m)).toBe(true);
    expect(has(log, /We gain nothing on the cask/)).toBe(false);
    expect(say(s, "course", log).join("\n")).toMatch(/88 fired, \d+ effective, \d+ on the mark[\s\S]*result: accomplished/); // the master's way always passes (mark-par.test.ts)
  }, 120_000);
});
