/**
 * T156 (the user's UAT, 2026-12-20): her name read on her stern, by the officers' glass when she shows it us, and by
 * the captain's own. Within 60 degrees of stern-on: a merchant or small craft at 3 cables, a man-of-war, whose
 * letters are larger, at 5; less as the air thickens; and within a cable from any side, as before.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { knownOf } from "../../src/orders/known.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { sail } from "./support.ts";

function session(seed = 1): Session {
  const r = startLevel("first-command", { seed, autoPause: "normal", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
/** Only `keep` in sight: the other French put far off. */
function clearSea(w: World, keep: string[]): void {
  for (const v of w.ships) if (v !== ours(w) && !keep.includes(v.id)) v.ship.x += 60 * NAUTICAL_MILE;
}
/** Put her `m` metres east of us, her stern to us (heading away), or her broadside (heading north). */
function bring(w: World, id: string, m: number, stern: boolean): void {
  const me = ours(w).ship, her = ship(w, id).ship;
  her.x = me.x + m;
  her.y = me.y;
  her.heading = stern ? 90 : 0;
}
const named = (w: World, id: string) => !!knownOf(ours(w), id)?.named;

describe("her name read on her stern (T156)", () => {
  it("a merchant's at 3 cables stern-on, not beam-on", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["sainte-anne"]);
    bring(w, "sainte-anne", 2.8 * CABLE, false);
    sail(w, 30);
    expect(named(w, "sainte-anne")).toBe(false);
    bring(w, "sainte-anne", 2.8 * CABLE, true);
    const said = sail(w, 30).filter((e) => e.type === "NameRead").map((e) => describeEvent(e, w));
    expect(named(w, "sainte-anne")).toBe(true);
    expect(said).toEqual(["Officer of the watch: She's showing us her stern, sir: Sainte-Anne."]);
  });

  it("at 4 cables a man-of-war's, not a merchant's", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["sainte-anne", "vigilante"]);
    bring(w, "sainte-anne", 4 * CABLE, true);
    ship(w, "vigilante").ship.x = ours(w).ship.x - 4 * CABLE;
    ship(w, "vigilante").ship.y = ours(w).ship.y;
    ship(w, "vigilante").ship.heading = 270;
    sail(w, 30);
    expect(named(w, "sainte-anne")).toBe(false);
    expect(named(w, "vigilante")).toBe(true);
  });

  it("within a cable from any side, as before", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["sainte-anne"]);
    bring(w, "sainte-anne", 0.8 * CABLE, false);
    sail(w, 30);
    expect(named(w, "sainte-anne")).toBe(true);
  });

  it("the captain's glass reads it before the officer, and the officer does not say it again", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["sainte-anne"]);
    bring(w, "sainte-anne", 6 * CABLE, true);
    sail(w, 10);
    expect(named(w, "sainte-anne")).toBe(false);
    bring(w, "sainte-anne", 2.8 * CABLE, true);
    const looked = execute(s, "study sainte-anne").join("\n");
    expect(looked).toContain("You read her name on her stern: the Sainte-Anne.");
    expect(named(w, "sainte-anne")).toBe(true);
    expect(sail(w, 30).filter((e) => e.type === "NameRead")).toEqual([]);
  });

  it("the glass reads nothing beam-on", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["sainte-anne"]);
    bring(w, "sainte-anne", 6 * CABLE, false);
    sail(w, 10);
    bring(w, "sainte-anne", 2.8 * CABLE, false);
    expect(execute(s, "study sainte-anne").join("\n")).not.toContain("You read her name");
    expect(named(w, "sainte-anne")).toBe(false);
  });

  it("fog shortens the range", () => {
    const s = session(), w = s.clock.world;
    clearSea(w, ["sainte-anne"]);
    w.visibility = { clear: 600 };
    bring(w, "sainte-anne", 2.8 * CABLE, true);
    sail(w, 30);
    expect(named(w, "sainte-anne")).toBe(false);
    bring(w, "sainte-anne", 0.9 * CABLE, false);
    sail(w, 30);
    expect(named(w, "sainte-anne")).toBe(true);
  });
});
