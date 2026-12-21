/**
 * The first command's scenes with struck vessels and our boats (T62): a vessel struck where we put her, the French
 * sent far off, and both sailing boats away in tow of prizes, as in the user's game at 127:00.
 */
import { expect } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { officerOf, possess } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
export function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}
export const has = (type: string, id?: string) => (es: GameEvent[]) => es.some((e) => e.type === type && (!id || e.data?.vessel === id));
export function struckAt(w: World, id: string, along: number, out: number): void {
  const v = ship(w, id), at = bodyToWorld(ours(w).ship, along, out);
  v.ship.x = at.x; v.ship.y = at.y; v.ship.u = 0;
  const cv = w.convoy!.vessels.find((x) => x.id === id)!;
  cv.state = "struck"; cv.believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  // Known by name, as a vessel that has fought or been chased is: not a strange sail.
  const k = ours(w).known?.list[id];
  if (k) k.named = true;
}
/** The first command under our colours, lying still, the French far off, the officers quiet. */
export function quietScene(w: World): World {
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  return w;
}
/** Both sailing boats away, each in tow of a prize with her last prize crew put aboard (the user's game at 127:00). */
export function boatsAway(w: World): World {
  for (const [boat, prize] of [["first-cutter", "marie-jeanne"], ["jolly-boat", "deux-freres"]] as const) {
    if (!hoistOut(w, boat).ok) throw new Error(`no ${boat}`);
    run(w, 1200, has("BoatHoistedOut"));
    struckAt(w, prize, 0, (boat === "jolly-boat" ? -3 : 3) * CABLE);
    possess(w, prize, boat);
    // Her last men (T174): five left in the cutter, too few to keep four after a crew of three; the jolly boat's three.
    if (boat === "first-cutter") officerOf(w, boat)!.men = 5;
    run(w, 1800, has("PrizeTaken", prize));
    expect(officerOf(w, boat)!.duty).toBe("in-tow");
  }
  return w;
}

