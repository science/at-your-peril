import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { readCommandLog, replayCommands } from "../../src/cli/record.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

/**
 * The deck's graphics bench (tools/deck/src/bench.ts) is run on one scene, so that two runs can be
 * compared: `npm start -- --replay tools/deck/bench/sham-close.jsonl --viz`, then /deck/?bench. It
 * is worth benching only while it shows a ship close aboard, off the bow, with our guns out: if the
 * game changes so it no longer does, record it again (the orders are in the file).
 */
describe("the graphics bench's scene", () => {
  it("replays to the Circe close on our bow with our guns run out", () => {
    const log = readCommandLog(readFileSync("tools/deck/bench/sham-close.jsonl", "utf8"));
    const r = startLevel(log.header.scenario, { seed: log.header.seed, autoPause: log.header.autoPause, station: null, save: null, replay: log });
    if ("error" in r) throw new Error(r.error);
    replayCommands(r.session, log);
    const f = captainFrame(r.session.clock.world);
    const circe = f.things.find((t) => t.kind === "vessel");
    expect(circe).toBeDefined();
    const range = Math.hypot(circe!.dx, circe!.dy);
    expect(range).toBeGreaterThan(300);
    expect(range).toBeLessThan(1500);
    // Off the bow, not dead ahead behind our own head sails, and not abaft the beam.
    const rel = ((Math.atan2(circe!.dx, circe!.dy) * 180) / Math.PI - f.own.heading + 540) % 360 - 180;
    expect(Math.abs(rel)).toBeGreaterThan(20);
    expect(Math.abs(rel)).toBeLessThan(90);
    expect(f.told.quarters).toBeTruthy();
  });
});
