/**
 * "Make for the anchorage", said with an order to anchor in hand (found in a play of the landing night, 2026-12-28): the master took it as another course, and gave the
 * anchoring up ("We'll not bring her to an anchor, then, sir"), or let it drop with no word. The two orders have one end, and an order with the same end does not undo the one being carried
 * out (docs/design/orders-as-aims.md). What a sensible master does:
 *
 * - being brought to an anchor at that place, he says so, and goes on;
 * - being brought to an anchor short of it, or sent there to be anchored already, he makes for it and anchors her there, in the depth and by the anchor he was given, and says that he will;
 * - riding to her anchor there, he says that she is there, and does not ask whether to weigh.
 *
 * The place is an anchorage (its `anchor`, level-orders.ts), or the one the anchoring was ordered for. Sent anywhere else, he gives the anchoring up as before; and to
 * the pilot's entry, which is the way of saying that she is to go in after all (channel-lie-outside.ts).
 */
import * as Maths from "../core/maths.ts";
import type { Pt } from "../core/relative.ts";
import { CABLE } from "../core/units.ts";
import type { AnchorId } from "../ship/ground-tackle.ts";
import { hawseOf, tackleOf, weighingNow } from "./anchors.ts";
import { ENTRY } from "./channel-entry.ts";
import { orderedPlace } from "./level-orders.ts";
import { madeForPoint } from "./orders.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** A berth within this of the place is a berth at it (m): as far as he will look for his depth (`berthFor`). Coming to where she is, she herself within `HERE`. ESTIMATES. */
const BERTH = 5 * CABLE, HERE = 2 * CABLE;

export type SameBerth =
  /** She is to make for it, and be anchored there. */
  | { how: "going"; depth?: number; anchor?: AnchorId }
  /** She is being brought to an anchor there now. */
  | { how: "coming" }
  /** She rides there, to this anchor. */
  | { how: "there"; anchor: AnchorId; name: string };

type MakeFor = Extract<OrderSpec, { kind: "make-for" }>;
const samePlace = (a: { target: string; off?: MakeFor["off"] } | undefined, b: MakeFor): boolean =>
  !!a && a.target === b.target && a.off?.bearing === b.off?.bearing && a.off?.nm === b.off?.nm;

/** What an order to make for a place is to the anchoring in hand; null where it is an order like any other. */
export function sameBerth(world: World, specs: readonly OrderSpec[]): SameBerth | null {
  const spec = specs[0], v = ours(world);
  if (specs.length !== 1 || spec?.kind !== "make-for" || spec.target === ENTRY || v.ship.aground) return null;
  const c = v.comingTo, going = v.anchorThere;
  const keep = (o: { depth?: number; anchor?: AnchorId }): SameBerth => ({ how: "going", ...(o.depth !== undefined ? { depth: o.depth } : {}), ...(o.anchor ? { anchor: o.anchor } : {}) });
  if (going && samePlace(going.place, spec)) return keep(going);
  const anchorage = !!orderedPlace(world, spec.target)?.anchor, same = samePlace(c?.place, spec);
  if (!anchorage && !same) return null;
  const at = madeForPoint(world, spec), within = (p: Pt, m: number): boolean => Maths.hypot(p.x - at.x, p.y - at.y) <= m;
  if (c && c.phase !== "veering") return same || (c.berth ? within(c.berth, BERTH) : within(hawseOf(v), HERE)) ? { how: "coming" } : keep(c);
  const down = tackleOf(v).find((a) => a.where === "down" && !a.lead && !a.dragging && a.work?.kind !== "slip");
  return down?.at && !weighingNow(v) && (same || within(down.at, BERTH)) ? { how: "there", anchor: down.id, name: spec.name } : null;
}
