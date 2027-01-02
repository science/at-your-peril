/**
 * The ships cut apart, and the great guns again (docs/design/boarding-while-fighting.md, "After a beaten rush"): when there is water enough between them the fight
 * goes back to the ordinary gunnery of the game, with the people each has left and a captain in her. It is over when one of them strikes, or when she has got away.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { billFor } from "../crew/quarter-bill.ts";
import type { HandToHand } from "./boarding.ts";
import { captainOf, createCaptain } from "./captain.ts";
import { gunsAgain } from "./laying-on.ts";
import { menAt, strikeMan, strikeOf } from "./parties.ts";
import { menOut, rulingsOf } from "./rulings.ts";
import { toldOf } from "./strike.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Side from side so far (m) that the guns are the guns again: they no longer touch her, and her people cannot be fought from ours. ESTIMATE. */
export const GUNS_AT = 30;
/** She is away when she is so far off (m), or it has gone on so long (s). ESTIMATES. */
export const AWAY = 1.5 * NAUTICAL_MILE, LONG_S = 3600;
/** The same in a fight that began at the guns, where there is a whole day for it: out of sight of each other's intentions, or four hours. ESTIMATES. */
const OPEN_AWAY = 4 * NAUTICAL_MILE, OPEN_LONG_S = 4 * 3600;

/** With so many of our people down there are not hands to brace her yards and serve one gun as well, and somebody hauls the colours down whatever the captain says. ESTIMATE. */
const NOBODY_LEFT = 0.75;

/** So many of her people out of action in all: those the guns had not put out already are taken from every station by who stands there, and then from the parties (T297). */
export function putOut(v: Vessel, n: number): void {
  const { out } = rulingsOf(v), at = billFor(v.cls).groups.map((g) => ({ id: g.id, men: menAt(v, g.id) })), all = at.reduce((s, g) => s + g.men, 0), more = Math.max(0, n - menOut(v));
  let left = more;
  for (const g of at) for (let k = Math.min(g.men, left, Math.round((Math.min(more, all) * g.men) / Math.max(1, all))); k > 0 && strikeMan(v, out, g.id); k--) left--;
  for (const g of [...at].reverse()) while (left > 0 && strikeMan(v, out, g.id)) left--; // what the rounding left
  for (const p of v.parties ?? []) while (left > 0 && strikeOf(p, out)) left--;
}

/** Her captain stood among them: he knows what share of her people is down. He has borne that much and fought on, and thinks of striking when more fall. */
function knows(t: number, v: Vessel, share: number): void {
  const r = rulingsOf(v), men = share * v.cls.complement;
  if (men > toldOf(r).men) (r.told ??= []).push({ t, items: [{ what: "men", by: "first-lieutenant", after: 0, men: men - toldOf(r).men }] });
  r.borne = toldOf(r).men;
}

/** The deck fight is done with, and the ships are ships again. */
export function toTheGuns(world: World, b: HandToHand): void {
  const v = world.ships.find((x) => x.id === b.enemy)!, me = ours(world), f = b.fight;
  const gone = (side: "ours" | "hers") => f.decks[side].down + f.parties.reduce((n, p) => n + (p.side === side && !p.embarked ? p.taken ?? 0 : 0), 0);
  putOut(me, gone("ours")); putOut(v, gone("hers"));
  rulingsOf(v).real = true;
  knows(world.t, v, gone("hers") / Math.max(1, f.decks.hers.company));
  if (b.open) { gunsAgain(world, v, b); delete world.sailedOnly; return; }
  v.officer = createCaptain(me.id, { temperament: b.careful ? "careful" : "eager" });
  delete world.sailedOnly;
  b.guns = world.t;
}

/** How it ends at the guns; null while it goes on. */
export function gunsEnd(world: World, b: HandToHand): NonNullable<HandToHand["ended"]>["how"] | null {
  const v = world.ships.find((x) => x.id === b.enemy)!, me = ours(world);
  if (v.rulings?.beaten) return "struck";
  if (me.rulings?.beaten || (b.open && menOut(me) >= NOBODY_LEFT * me.cls.complement)) return "lost";
  return Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y) > (b.open ? OPEN_AWAY : AWAY) || world.t - (b.open?.from ?? b.guns!) > (b.open ? OPEN_LONG_S : LONG_S) || !captainOf(v) ? "parted" : null;
}
