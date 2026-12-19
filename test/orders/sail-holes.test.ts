/**
 * Sails holed by the size of the shot, and split by the wind (T105 item 4, the user's decision 2026-12-18;
 * docs/review/mast-hits-2026-12-18.md, proposal 4). A hit holes a sail by so many square metres over its area, not by a
 * fixed share whatever its size; holed canvas is weaker, and splits under the wind's strain in the rig-loads model
 * rather than at a fixed count of hits. In force 2 and 3 a holed course draws on; in a breeze it splits.
 */
import { describe, expect, it } from "vitest";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { HOLE_M2, RAGS, rule } from "../../src/orders/rulings.ts";
import { holedStrength } from "../../src/sailing/canvas.ts";
import { planSailArea } from "../../src/ship/ship.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { engaged } from "./support.ts";
import { env, frigate, run } from "../sailing/support.ts";

const target = (w: World): Vessel => w.ships.find((v) => v.id === "target")!;
/** A strike on the target's sail from our number-7 starboard gun, an 18-pounder. */
const through = (w: World, sail: string, shot = "round") => ({ by: ours(w).id, gun: "upper-starboard-7", target: "target", shot, notional: true,
  speed: 450, from: { x: ours(w).ship.x, y: ours(w).ship.y }, pellets: 1, part: "sail", sail, mast: "main", u: 0, z: 20 });
const area = (id: string) => planSailArea(APOLLO.sails.find((s) => s.id === id)!, { set: true, reef: 0 });

describe("sails holed by the size of the shot (T105, 4)", () => {
  it("an 18-pounder's ball holes a sail by its hole over the sail's area: a course little, a topgallant more", () => {
    const w = engaged({ south: 300 }), v = target(w);
    rule(w, v, through(w, "main-course") as never);
    rule(w, v, through(w, "main-topgallant") as never);
    expect(v.ship.sails["main-course"]!.holes).toBeCloseTo(HOLE_M2.round / area("main-course"), 6);
    expect(v.ship.sails["main-topgallant"]!.holes).toBeCloseTo(HOLE_M2.round / area("main-topgallant"), 6);
  });

  it("twelve round shot through the main course leave it drawing, holed by less than a tenth", () => {
    const w = engaged({ south: 300 }), v = target(w);
    for (let i = 0; i < 12; i++) rule(w, v, through(w, "main-course") as never);
    const st = v.ship.sails["main-course"]!;
    expect(st.split).toBeFalsy();
    expect(st.holes!).toBeLessThan(0.1);
  });

  it("shot to rags, half its canvas holed, a sail is shot away", () => {
    const w = engaged({ south: 300 }), v = target(w);
    let away = false;
    for (let i = 0; i < 200 && !away; i++) away = !!rule(w, v, through(w, "main-topsail", "chain") as never)?.away;
    expect(away).toBe(true);
    expect(v.ship.sails["main-topsail"]!.holes!).toBeGreaterThanOrEqual(RAGS);
    expect(v.ship.sails["main-topsail"]!.split).toBe(true);
  });
});

describe("holed canvas splits by the wind's strain (T105, 4)", () => {
  it("holed canvas keeps less of its strength", () => {
    expect(holedStrength(0)).toBe(1);
    expect(holedStrength(0.1)).toBeCloseTo(0.7, 9);
    expect(holedStrength(0.2)).toBeCloseTo(0.4, 9);
    expect(holedStrength(0.4)).toBeCloseTo(0.2, 9);
  });

  it("a course holed by a fifth draws on in force 3, and is at risk of splitting in force 6 where a sound one is not", () => {
    const rate = (kn: number, holes: number) => {
      const ship = frigate("plain sail", 90, 6);
      ship.sails["main-course"]!.holes = holes;
      return run(ship, env(0, kn), 60, { holdHeading: true }).canvas["main-course"]!;
    };
    expect(rate(9, 0.2).rate).toBe(0);
    const sound = rate(24, 0), holed = rate(24, 0.2);
    expect(holed.ratio).toBeGreaterThan(sound.ratio * 1.5);
    expect(holed.rate).toBeGreaterThan(sound.rate);
  });
});
