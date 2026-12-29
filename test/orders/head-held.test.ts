/**
 * Her head ordered round at her anchor, and the cable holding it short (docs/review/mission-2-night-of-the-28th.md, 5): she lay two hours with her sweeps manned and her head three to
 * five points from the course, and nobody said that it could not be done, or why.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { norm180 } from "../../src/core/angles.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");
const OUT = 349;

/** One anchor down in the pool at twelve minutes past four, head to the wind, W by S and nine knots, and the sail in: as it was played. */
function inPool(): Session {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, 0), { heading: 259, u: 0, v: 0, r: 0 });
  for (const sail of Object.values(me.ship.sails)) sail.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: 259 };
  w.t = 8.2 * 3600; me.lights = "darkened"; delete w.reckoned; delete w.channel!.planning;
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  say(s, "let go the anchor"); say(s, "wait 8");
  return s;
}

describe("her head ordered to north by west at a single anchor", () => {
  it("he says after a fair trial how near it comes, that the cable has her by the bow, and when it will come round; and so it does", () => {
    const s = inPool(), w = s.clock.world;
    say(s, "turn her head out");
    const said = [1, 2, 3, 4, 5].map(() => say(s, "wait 5")).join("\n");
    expect(Math.abs(norm180(ours(w).ship.heading - OUT))).toBeGreaterThan(11);
    expect(said.match(/Her head's [\w-]+(?: by \w+)?, sir, and the sweeps can bring it no nearer north by west while she rides to her cable: it has her by the bow\. They'll bring it farther round as the cable comes in, and not before\./g)).toHaveLength(1);
    // Nor is he told again to have it turned.
    expect(say(s, "status")).not.toMatch(/her head turned/);
    // Told again, it is tried again, and he says so again.
    say(s, "turn her head to north by west");
    expect([1, 2, 3].map(() => say(s, "wait 5")).join("\n")).toMatch(/the sweeps can bring it no nearer north by west/);
    // What he says of the cable is so.
    say(s, "weigh anchor");
    let nearest = 180;
    for (let i = 0; i < 6; i++) { say(s, "wait 1"); nearest = Math.min(nearest, Math.abs(norm180(ours(w).ship.heading - OUT))); }
    expect(nearest).toBeLessThan(8);
  }, 90_000);

  it("a course the cable lets her lie is said to be reached", () => {
    const s = inPool();
    say(s, "out sweeps"); say(s, "turn her head to west-northwest");
    expect([1, 2, 3].map(() => say(s, "wait 5")).join("\n")).toMatch(/Her head's [\w-]+(?: by \w+)?, sir\. The sweeps will hold it there\. \(in sweeps, to let her swing\)/);
  }, 60_000);
});
