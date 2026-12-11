/**
 * Playtest (2026-12-11, game 1): the cutter four miles off could not read the recall, yet the first lieutenant
 * asked six times whether to heave to "for the cutter coming back"; and a signal sending her to a second prize
 * that she could not read brought no word for two hours. He asks only once she is coming back; the signal
 * midshipman says when she has not answered a possession signal, and why, as he does for the recall.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { officerOf, possess, recallBoat } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) { all.push(...stepWorld(w)); if (done(all)) break; }
  return all;
}
const has = (type: string, id?: string) => (es: GameEvent[]) => es.some((e) => e.type === type && (!id || e.data?.vessel === id));
function struckAt(w: World, id: string, along: number, out: number): void {
  const v = ship(w, id), at = bodyToWorld(ours(w).ship, along, out);
  v.ship.x = at.x; v.ship.y = at.y; v.ship.u = 0;
  const cv = w.convoy!.vessels.find((x) => x.id === id)!;
  cv.state = "struck"; cv.believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
}
/** The first prize taken by the cutter, then the cutter and that prize carried four miles off. */
function cutterFarOff(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w).ok) throw new Error("no cutter");
  run(w, 1200, has("BoatHoistedOut"));
  struckAt(w, "marie-jeanne", 0, 3 * CABLE);
  possess(w, "marie-jeanne");
  run(w, 1800, has("PrizeTaken", "marie-jeanne"));
  for (const v of [boatVessel(w)!, ship(w, "marie-jeanne")]) v.ship.x += 4 * NAUTICAL_MILE;
  w.officers.enabled = true;
  w.officers.captainSailAt = 1e9;
  return w;
}
const remarks = (es: GameEvent[], kind: string) => es.filter((e) => e.type === "Remark" && e.data?.kind === kind);

describe("the cutter out of reach of our signals", () => {
  it("the recall unread: no question of heaving to for her until she is coming back", () => {
    const w = cutterFarOff();
    recallBoat(w);
    const said = run(w, 900);
    expect(officerOf(w)!.duty).not.toBe("returning");
    expect(remarks(said, "boat-coming-back")).toEqual([]);
    expect(remarks(said, "recall-unanswered")).toHaveLength(1);
  });

  it("a possession signal unread: the signal midshipman says she has not answered it, and why", () => {
    const w = cutterFarOff();
    struckAt(w, "deux-freres", 3 * CABLE, -3 * CABLE);
    expect(possess(w, "deux-freres")).toMatchObject({ ok: true, how: "signal" });
    const said = run(w, 300);
    const r = remarks(said, "recall-unanswered");
    expect(r).toHaveLength(1);
    expect(describeEvent(r[0]!, w)).toBe("Signal midshipman: The cutter has not answered our signal to take possession of the Deux Frères, sir: she is too far off to read it.");
  });
});
