/**
 * The user's own play in the pilot's pool (T271, 2026-12-28): under bare poles with way on her and the sweeps out, "north" had the master wear her, and she
 * went on the bank. She lies here where she lay when he ordered it, 47 metres to the west of the line, heading south by west, at the hour it was.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine } from "../../src/coast/pilots-bay.ts";
import { KNOT } from "../../src/core/units.ts";
import { sailsSet } from "../../src/orders/channel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
const say = (s: Session, line: string) => execute(s, line).join("\n");

function inThePool(kn: number, orders: string[]): Session {
  const w: World = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(-16, -47), { heading: 195, u: kn * KNOT, v: 0, r: 0 });
  for (const x of Object.values(me.ship.sails)) x.stage = "furled";
  me.crew.helm.order = { kind: "course", heading: 195 };
  w.t = 31375;
  delete w.reckoned;
  delete w.channel!.planning;
  const s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" });
  for (const line of orders) say(s, line);
  return s;
}

describe("in the pilot's pool under bare poles, the sweeps out", () => {
  it("\"north\" is a turn by the sweeps where she lies: she is round in six minutes, and never touches", () => {
    const s = inThePool(0.9, ["out sweeps"]), me = ours(s.clock.world);
    me.sweeps!.ready = s.clock.world.t;
    const from = { x: me.ship.x, y: me.ship.y };
    expect(say(s, "north")).toMatch(/The sweeps shall turn her to north: .* side pulling, .* side backing/);
    for (let i = 0; i < 6; i++) {
      say(s, "wait 1");
      expect(ours(s.clock.world).crew.manoeuvre).toBeNull();
      expect(ours(s.clock.world).ship.aground ?? null).toBeNull();
      expect(Math.hypot(ours(s.clock.world).ship.x - from.x, ours(s.clock.world).ship.y - from.y)).toBeLessThan(60);
    }
    const h = ours(s.clock.world).ship.heading;
    expect(Math.min(h, 360 - h)).toBeLessThan(12);
  }, 60_000);

  it("\"turn her around\" and \"stop her\" are the sweeps' work with no word of them, and are asked nothing", () => {
    const s = inThePool(0.4, ["out sweeps", "wait 5"]);
    expect(say(s, "turn her around")).toMatch(/The sweeps shall turn her to north by east/);
    expect(say(s, "stop her")).toMatch(/Hold water, aye aye, sir\./);
    expect(ours(s.clock.world).sweeps?.lying).toBe(true);
  }, 60_000);

  it("hove to, the sweeps ordered out: he says they will lie on their oars; and a hundred yards ahead is made, she stops, and no sail is set", () => {
    const s = inThePool(0.4, ["heave to"]);
    expect(say(s, "out sweeps")).toMatch(/Out sweeps, aye aye, sir\. They'll be out in four minutes\. We're hove to, so they'll stop her and lie on their oars till you give me a course or a distance\./);
    expect(say(s, "what are the sweeps doing?")).toMatch(/going out, sir, sixteen of them/);
    say(s, "wait 5");
    const w = () => ours(s.clock.world), from = { x: w().ship.x, y: w().ship.y };
    expect(say(s, "use the sweeps to move us forward 100 yards")).toMatch(/A hundred yards ahead under the sweeps, aye aye, sir\. I'll stop her there\./);
    let said = "";
    for (let i = 0; i < 10; i++) said += say(s, "wait 1");
    expect(said).toContain("That's our hundred yards, sir, and the way's off her.");
    const yards = Math.hypot(w().ship.x - from.x, w().ship.y - from.y) / 0.9144;
    expect(yards).toBeGreaterThan(85);
    expect(yards).toBeLessThan(125);
    expect(sailsSet(w())).toBe(false);
    expect(w().crew.underWay).toBeNull();
  }, 60_000);
});
