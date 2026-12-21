/**
 * The cutter away with a prize taken (T155; the user's UAT, journal 2026-12-21T04-28-56): the first command at seed 1,
 * the sloop hove to under bare poles, the rest of the convoy far off; the cutter hoisted out and sent to the Deux
 * Frères, struck half a mile on our starboard beam, until her prize crew is aboard and the cutter lies by her.
 */
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { possess } from "../../src/orders/boat-officer.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";

export function cutterAway(): World {
  const w = createFirstCommand(1);
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  issueOrder(w, { kind: "make-sail", preset: "bare poles" });
  ours(w).ship.u = 0;
  w.officers.enabled = false;
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  for (let i = 0; i < 2400 && !stepWorld(w).some((e) => e.type === "BoatHoistedOut"); i++);
  const df = w.ships.find((x) => x.id === "deux-freres")!, at = bodyToWorld(ours(w).ship, 0, NAUTICAL_MILE / 2);
  Object.assign(df.ship, { x: at.x, y: at.y, u: 0 });
  Object.assign(w.convoy!.vessels.find((x) => x.id === "deux-freres")!, { state: "struck", believes: "enemy", weighAt: Infinity });
  showColours(df, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, df);
  for (let i = 0; i < 600; i++) stepWorld(w); // sighted and made out
  if (!possess(w, "deux-freres").ok) throw new Error("the cutter would not go");
  for (let i = 0; i < 7200 && w.convoy!.vessels.find((x) => x.id === "deux-freres")!.state !== "taken"; i++) stepWorld(w);
  return w;
}
