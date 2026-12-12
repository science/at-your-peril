/**
 * The prize master (docs/design/signalling-prizes.md, PS1 and PS2): a vessel taken carries a prize master
 * with standing orders (keep two miles from the enemy) and a pendant; the signals he knows by heart set what
 * she does: heave to, close, follow, a course and distance, sail to port, keep distance from a vessel, annul.
 */
import { describe, expect, it } from "vitest";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { prizeDuty, setPrizeDuty, takePrize, SENT_IN, STANDING_MILES } from "../../src/orders/prizes.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { sail } from "./support.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { PASS_RANGE, passTow } from "../../src/orders/tow.ts";

const vessel = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const range = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);

/** The Marie-Jeanne taken: the escorts sent far off unless `near` puts the gun-brig by her. */
function taken(seed = 1, near = false): { w: World; mj: Vessel } {
  const w = createFirstCommand(seed);
  const mj = vessel(w, "marie-jeanne");
  for (const id of ["vigilante", "furet"]) {
    const v = vessel(w, id);
    if (near && id === "vigilante") { v.ship.x = mj.ship.x + NAUTICAL_MILE; v.ship.y = mj.ship.y; }
    else { v.ship.x = mj.ship.x + 20 * NAUTICAL_MILE; v.ship.y = mj.ship.y + 20 * NAUTICAL_MILE; }
  }
  for (const cv of w.convoy!.vessels) if (cv.id === "marie-jeanne") cv.state = "taken";
  takePrize(w, mj);
  return { w, mj };
}

describe("the prize master", () => {
  it("each prize taken is given the next pendant, and the standing orders: keep two miles from the enemy", () => {
    const { w, mj } = taken();
    expect(mj.prize).toMatchObject({ pendant: 1 });
    expect(prizeDuty(mj)).toEqual({ kind: "standing" });
    const df = vessel(w, "deux-freres");
    takePrize(w, df);
    expect(df.prize?.pendant).toBe(2);
    expect(STANDING_MILES).toBe(2);
  });

  it("standing orders: an armed enemy within two miles, she bears away until clear of it", () => {
    const { w, mj } = taken(1, true);
    // The brig held where she is (left to herself she would chase the prize to retake her: retake.ts).
    const brig = vessel(w, "vigilante"), at = { x: brig.ship.x, y: brig.ship.y };
    for (let i = 0; i < 2 * 2400; i++) { Object.assign(brig.ship, at, { u: 0, v: 0 }); stepWorld(w); }
    expect(range(mj, brig)).toBeGreaterThan(1.9 * NAUTICAL_MILE);
  });

  it("hove to by our signal, an armed enemy within two miles: she bears away by her standing orders (ticket T24; seed 6)", () => {
    const { w, mj } = taken(1, true);
    setPrizeDuty(w, mj, [{ kind: "heave-to" }]);
    const brig = vessel(w, "vigilante"), at = { x: brig.ship.x, y: brig.ship.y };
    for (let i = 0; i < 2 * 2400; i++) { Object.assign(brig.ship, at, { u: 0, v: 0 }); stepWorld(w); }
    expect(range(mj, brig)).toBeGreaterThan(1.9 * NAUTICAL_MILE);
    expect(prizeDuty(mj).kind).toBe("heave-to");
  });

  it("\"close\": she comes near enough to pass a hawser, and stays there (ticket T24; seeds 4 and 6)", () => {
    const { w, mj } = taken();
    const at = bodyToWorld(ours(w).ship, -6 * CABLE, 2 * CABLE);
    Object.assign(mj.ship, { x: at.x, y: at.y });
    issueOrder(w, { kind: "heave-to" });
    setPrizeDuty(w, mj, [{ kind: "close" }]);
    sail(w, 40 * 60);
    expect(range(mj, ours(w))).toBeLessThanOrEqual(PASS_RANGE);
    sail(w, 10 * 60);
    expect(range(mj, ours(w))).toBeLessThanOrEqual(PASS_RANGE);
    expect(passTow(w, mj).ok).toBe(true);
  });

  it("standing orders with no enemy near: she lies to", () => {
    const { w, mj } = taken();
    sail(w, 600);
    expect(Math.hypot(mj.ship.u, mj.ship.v)).toBeLessThan(1);
  });

  it("a course and distance: she steers the course for the miles, then heaves to", () => {
    const { w, mj } = taken();
    const from = { x: mj.ship.x, y: mj.ship.y };
    setPrizeDuty(w, mj, [{ kind: "course", heading: 270, miles: 1 }]);
    sail(w, 3600);
    const run = Math.hypot(mj.ship.x - from.x, mj.ship.y - from.y);
    expect(run).toBeGreaterThan(0.9 * NAUTICAL_MILE);
    expect(run).toBeLessThan(1.4 * NAUTICAL_MILE);
    expect(mj.ship.x).toBeLessThan(from.x);
    expect(prizeDuty(mj).kind).toBe("heave-to");
  });

  it("close: she makes for the sloop and lies within hail", () => {
    const { w, mj } = taken();
    setPrizeDuty(w, mj, [{ kind: "close" }]);
    sail(w, 3600);
    expect(range(mj, ours(w))).toBeLessThan(3 * CABLE);
  });

  it("sail to port: she steers for Plymouth and is sent in when hull down", () => {
    const { w, mj } = taken();
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    setPrizeDuty(w, mj, [{ kind: "port", port: "Plymouth" }]);
    const said = sail(w, 4 * 3600, (types) => types.includes("PrizeSentIn"));
    expect(said.some((e) => e.type === "PrizeSentIn")).toBe(true);
    expect(range(mj, ours(w))).toBeGreaterThan(SENT_IN - 200);
    expect(mj.prize?.sentIn).toBeDefined();
  });

  it("keep distance from a vessel: she bears away to the miles named", () => {
    const { w, mj } = taken();
    const us = ours(w);
    us.ship.x = mj.ship.x + 0.3 * NAUTICAL_MILE; us.ship.y = mj.ship.y; us.ship.u = 0;
    setPrizeDuty(w, mj, [{ kind: "keep-from", vessel: us.id, miles: 1 }]);
    sail(w, 2400);
    expect(range(mj, us)).toBeGreaterThan(0.9 * NAUTICAL_MILE);
  });

  it("annul: she goes back to what she did before the last signal", () => {
    const { w, mj } = taken();
    setPrizeDuty(w, mj, [{ kind: "close" }]);
    setPrizeDuty(w, mj, [{ kind: "annul" }]);
    expect(prizeDuty(mj)).toEqual({ kind: "standing" });
  });
});
