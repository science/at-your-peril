/**
 * Ticket T21 (the playtest, seed 5 real, 11:53): "lay the Marie-Jeanne aboard" given as the last prize, the
 * Sainte-Anne, was about to be cast off (her prize crew across, the "across" phase). A boarding was in hand, so
 * the hail to keep a course under a little sail was skipped: she lay under bare poles with the wind on her
 * quarter, making half a knot, and the master overran her, beat back to her quarter, missed stays and lay in
 * irons for two hours. Another prize lashed or being kept clear of is no reason not to hail her.
 */
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { steadyCourse } from "../../src/orders/board-prize.ts";
import { showColours } from "../../src/orders/colours.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/** The Sainte-Anne just taken (her prize crew across, or cast off and kept clear of), the Marie-Jeanne struck, under bare poles four cables ahead. */
function scene(phase: "across" | "clear" = "clear"): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  w.officers.enabled = false;
  const v = ship(w, "marie-jeanne"), at = bodyToWorld(ours(w).ship, 4 * CABLE, CABLE);
  Object.assign(v.ship, { x: at.x, y: at.y, u: 0, heading: ours(w).ship.heading });
  cv(w, "marie-jeanne").state = "struck";
  cv(w, "marie-jeanne").believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  cv(w, "sainte-anne").state = "taken";
  w.boardPrize = { target: "sainte-anne", phase, next: w.t + (phase === "clear" ? 120 : 0), out: 0, lashed: null };
  return w;
}

function layHerAboard(w: World): void {
  const c = compileDirective(w, { intent: { kind: "lay-aboard", target: "marie-jeanne" } });
  if (!("specs" in c)) throw new Error(JSON.stringify(c));
  issueOrders(w, c.specs);
}

describe("laying a struck vessel aboard as the last prize is cast off (T21)", () => {
  it.each(["across", "clear"] as const)("with the last prize %s, she is hailed to keep a course under a little sail", (phase) => {
    const w = scene(phase);
    layHerAboard(w);
    const her = ship(w, "marie-jeanne");
    expect(her.crew.helm.order).toMatchObject({ kind: "course", heading: steadyCourse(w) });
    expect(her.crew.sails.plan).not.toBeNull();
  });

  it("the master has her alongside and the grapnels thrown from four cables, never missing stays", () => {
    const w = scene("across");
    layHerAboard(w);
    const out: GameEvent[] = [];
    for (let i = 0; i < 25 * 60 * 2 && !out.some((e) => e.type === "PrizeGrapnels"); i++) out.push(...stepWorld(w));
    expect(out.filter((e) => ["PrizeGrapnels", "MissedStays", "InIrons"].includes(e.type)).map((e) => e.type)).toEqual(["PrizeGrapnels"]);
  });
});
