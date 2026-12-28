/**
 * Out of the pilot's pool (docs/design/the-pilots-channel.md, "Out of the pool under sail"): a course ordered while the anchor comes up
 * is steered under the sweeps, and no sail is set that nobody ordered.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { sailsSet } from "../../src/orders/channel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const say = (s: Session, line: string) => execute(s, line).join("\n");

/** At anchor in the pool in the dark, `off` metres east of the line, no sail on her, the sweeps out and her head turned to the way out. */
function turned(off = 0): Session {
  const w: World = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(0, off), { heading: PILOTS_LINE + 180, u: 0, v: 0, r: 0 });
  for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: PILOTS_LINE + 180 };
  w.t = at(18, 54);
  me.lights = "darkened";
  delete w.reckoned;
  delete w.channel!.planning;
  for (const p of w.shoreParties!) p.where = "ship";
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  for (const line of ["let go the anchor", "out sweeps", "wait 4", "steer north by west", "wait 2"]) say(s, line);
  return s;
}
const until = (s: Session, done: () => boolean, minutes: number) => { let said = ""; for (let i = 0; i < minutes && !done(); i++) said += `\n${say(s, "wait 1")}`; return said; };

describe("a course ordered while the anchor is coming up, the sweeps manned", () => {
  it("is steered under the sweeps when she is free, and he sets no sail of himself", () => {
    const s = turned(), me = () => ours(s.clock.world);
    say(s, "weigh anchor");
    expect(say(s, "steer north by west")).toMatch(/N by W, as soon as the anchor's up/);
    until(s, () => !me().crew.moored, 15);
    say(s, "wait 2");
    expect(me().crew.moored ?? null).toBeNull();
    expect(me().crew.underWay ?? null).toBeNull();
    expect(me().crew.helm.order).toMatchObject({ kind: "course", heading: 348.75 });
    expect(sailsSet(me())).toBe(false);
  }, 60_000);
});
