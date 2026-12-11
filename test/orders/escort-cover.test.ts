/**
 * The escorts cover the convoy (docs/design/the-convoy-and-the-summons.md, section 1b): an escort's
 * captain with merchants in his care keeps within half a mile of them, between them and the sloop,
 * and fights from there; he gives up the range his guns favour rather than leave them. With no convoy
 * (the sham fight) nothing changes.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf, lookOf } from "../../src/orders/captain.ts";
import { COVERING, coverGuard } from "../../src/orders/routines.ts";
import { showColours } from "../../src/orders/colours.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cvOf = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const at = (w: World, id: string, x: number, y: number) => { const v = ship(w, id).ship; v.x = x; v.y = y; };
const middle = (w: World, ids: string[]) => {
  const ps = ids.map((id) => ship(w, id).ship);
  return { x: ps.reduce((s, p) => s + p.x, 0) / ps.length, y: ps.reduce((s, p) => s + p.y, 0) / ps.length };
};

/**
 * The gun-brig fighting, with the Sainte-Anne and the Marie-Jeanne in her care a cable north of the
 * origin; the sloop two miles south; the rest of the convoy far off.
 */
function scene(brigY: number): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  at(w, "sainte-anne", 0, CABLE);
  at(w, "marie-jeanne", CABLE, CABLE);
  for (const id of ["sainte-anne", "marie-jeanne"]) { cvOf(w, id).state = "covering"; cvOf(w, id).believes = "enemy"; }
  at(w, "vigilante", 0, brigY);
  at(w, "pelican", 0, -2 * NAUTICAL_MILE);
  cvOf(w, "vigilante").believes = "enemy";
  captainOf(ship(w, "vigilante"))!.fighting = true;
  return w;
}

describe("the escorts cover the convoy (summons plan, 1b)", () => {
  it("an escort further than half a mile from the merchants in his care steers back to a place between them and the sloop", () => {
    const w = scene(-0.8 * NAUTICAL_MILE);
    const brig = ship(w, "vigilante"), c = captainOf(brig)!;
    stepWorld(w); // he forms a plan
    const l = lookOf(w, brig, c)!;
    const p = coverGuard(l)!;
    expect(p).not.toBeNull();
    const m = middle(w, ["sainte-anne", "marie-jeanne"]);
    expect(Math.hypot(p.x - m.x, p.y - m.y)).toBeLessThanOrEqual(0.5 * COVERING + 1);
    expect(p.y).toBeLessThan(m.y); // towards the sloop, to the south
  });

  it("within half a mile of them he fights as he would; with no merchant in his care, or no convoy, the guard is never set", () => {
    const w = scene(-0.3 * NAUTICAL_MILE);
    const brig = ship(w, "vigilante"), c = captainOf(brig)!;
    stepWorld(w);
    expect(coverGuard(lookOf(w, brig, c)!)).toBeNull();
    const far = scene(-0.8 * NAUTICAL_MILE);
    for (const id of ["sainte-anne", "marie-jeanne"]) cvOf(far, id).state = "escaped";
    stepWorld(far);
    expect(coverGuard(lookOf(far, ship(far, "vigilante"), captainOf(ship(far, "vigilante"))!)!)).toBeNull();
  });

  it("in play over forty minutes the gun-brig keeps near her merchants; with none in her care she goes out to the sloop", () => {
    const guarded = scene(0), free = scene(0);
    for (const id of ["sainte-anne", "marie-jeanne"]) cvOf(free, id).state = "escaped";
    // The sloop held where she is, two miles south, so that only the brig's choice moves them together.
    for (let i = 0; i < 40 * 120; i++) for (const w of [guarded, free]) { stepWorld(w); at(w, "pelican", 0, -2 * NAUTICAL_MILE); }
    const m = middle(guarded, ["sainte-anne", "marie-jeanne"]), b = ship(guarded, "vigilante").ship;
    expect(Math.hypot(b.x - m.x, b.y - m.y)).toBeLessThan(1.3 * COVERING);
    const fb = ship(free, "vigilante").ship;
    expect(Math.hypot(fb.x, fb.y)).toBeGreaterThan(1.3 * COVERING);
  }, 300_000);
});
