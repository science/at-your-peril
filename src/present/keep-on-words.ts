/** What the master says of a distance or a time to be run as she is (orders/keep-on.ts, T266): as it is ordered, and when it is done. */
import { courseName, headName } from "../core/angles.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { runWords } from "../core/distance.ts";
import { conOf } from "../orders/con.ts";
import { endsDefinitely } from "../orders/orders.ts";
import type { OrderSpec } from "../orders/types.ts";
import { ours, type World } from "../orders/world.ts";
import { intended } from "./con.ts";
import { courseOrdered, describeOrder, forWords, timeWords } from "./view.ts";

/** What she goes by with nothing but a course or the wind to steer by: "S by W", "full and by". */
function steering(world: World): string {
  const v = ours(world), to = courseOrdered(v);
  return v.crew.helm.order.kind === "wind" ? "full and by" : to === null ? headName(v.ship.heading, null) : courseName(to);
}

/** The master's work or the manoeuvre in hand, that goes on under the run: "make for the cove", "come about". Null on a plain course. */
function inHand(world: World): string | null {
  const v = ours(world), o = v.order;
  if (conOf(world).helm === "master") return intended(world);
  if (o?.status !== "active" || !endsDefinitely(o.spec)) return null;
  return [o.spec, ...(v.queue?.after === o.id ? v.queue.specs : [])].map(describeOrder).join(", then ");
}

/** What was to follow an earlier distance follows this one (orders.ts): said when nothing else was ordered with it. */
export function followsRun(world: World): string {
  const v = ours(world), then = v.keepOn && v.queue?.after === v.keepOn.order.id ? v.queue.specs : [];
  return then.length ? ` Then ${then.map(describeOrder).join(", then ")}.` : "";
}

/** His answer to the order, once it is given. */
export function keepOnAnswer(world: World, spec: Extract<OrderSpec, { kind: "keep-on" }>): string {
  const v = ours(world), limit = forWords(spec);
  if (v.crew.moored) return `Aye aye, sir: she'll ride as she is ${limit}.`;
  if (v.ship.aground) return `Aye aye, sir: she'll lie as she is ${limit}.`;
  if (v.crew.manoeuvre?.kind === "heave-to") return `Aye aye, sir: she'll lie to ${limit}.`;
  const doing = inHand(world);
  if (doing) return `Aye aye, sir. I'll ${doing}, as you ordered, and tell you ${spec.distanceNm !== undefined ? `when we've run ${runWords(spec.distanceNm)}` : `in ${timeWords(spec.forS!)}`}.`;
  return `Aye aye, sir: ${steering(world)} ${limit}.`;
}

/** It is run. `step`: his next order follows at once, and is told after this. */
export function runDone(world: World, d: { distanceNm?: number; forS?: number }, step: boolean): string {
  const v = ours(world), head = d.distanceNm !== undefined ? `We've run our ${runWords(d.distanceNm).replace(/^a | a(?= mile$)/, "")}, sir.` : `That's ${timeWords(d.forS!)}, sir.`;
  if (step || v.crew.moored || v.ship.aground) return head;
  if (v.crew.manoeuvre?.kind === "heave-to") return `${head} She's lying to.`;
  if (conOf(world).helm === "master") return `${head} I'm still to ${intended(world)}.`;
  if (v.crew.manoeuvre && !v.crew.manoeuvre.done) return head;
  const helm = v.crew.helm.order;
  return helm.kind === "wind" ? `${head} Full and by on the ${helm.twa >= 0 ? "starboard" : "larboard"} tack.` : `${head} Steady on ${headName(v.ship.heading, courseOrdered(v))}.`;
}

/** The run among the orders in hand: what it is, and how much of it is done. */
export function runInHand(world: World): { id: string; at: number; words: string; stands: string } | null {
  const k = ours(world).keepOn, spec = k?.order.spec;
  if (!k || spec?.kind !== "keep-on") return null;
  const nm = k.run / NAUTICAL_MILE, minutes = Math.floor((world.t - k.order.issuedAt) / 60);
  const stands = spec.distanceNm === undefined ? (minutes ? `${timeWords(minutes * 60)} gone` : "just begun")
    : nm < 0.1 ? "less than a cable run" : `${runWords(Math.floor(nm * 10) / 10)} run`;
  return { id: "keep-on", at: k.order.issuedAt, words: `To ${describeOrder(spec)}`, stands };
}
