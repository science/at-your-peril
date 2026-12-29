/**
 * "Proceed 1 mile", "carry on for ten minutes", "stay on this tack for half a mile" (T266; the user, 2026-12-28: "I've simply asked him to stay on
 * the current course for 1 mile"). She keeps whatever she is doing, and the master reports when it is run: nothing is asked of the wind, and nothing
 * in hand is ended. The run is an order of its own beside the helm order in force (`Vessel.keepOn`; orders.ts, world.ts).
 */
import { norm360 } from "../core/angles.ts";
import { lyingFast } from "./anchor-watch.ts";
import { weighingNow } from "./anchors.ts";
import type { Intent } from "./directive.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type World } from "./world.ts";

/** The master's work that can be left for a run on one course or tack and taken up again after it. */
const TAKEN_UP: ReadonlySet<OrderSpec["kind"]> = new Set<OrderSpec["kind"]>(["make-for", "beat-to", "sail-course", "round", "bring-to", "chase", "keep-station", "match-course", "lay-aboard"]);

/** The orders it comes to, or why she can run no distance. `last`: nothing is to follow it. */
export function keepOnOrders(world: World, i: Extract<Intent, { kind: "keep-on" }>, last: boolean): OrderSpec[] | string {
  const v = ours(world), { crew } = v, lying = crew.manoeuvre?.kind === "heave-to";
  const limit = i.distanceNm !== undefined ? { distanceNm: i.distanceNm } : { forS: Math.round(i.minutes! * 60) };
  if (i.distanceNm !== undefined) {
    if (v.ship.aground) return "We're aground, sir, and going nowhere till she floats.";
    if (weighingNow(v)) return "The anchor's not up yet, sir. Give me a course, and she shall steer it as soon as it is.";
    if (v.comingTo && !crew.moored) return "I'm bringing her to an anchor, sir, as you ordered. Belay that first, or give me a course.";
    if (crew.moored || lyingFast(v)) return "We're riding to our anchor, sir, and going nowhere. Weigh, and give me a course, and I'll run it.";
    if (lying && !crew.underWay) return [{ kind: "full-and-by", ...limit }];
  }
  // He named the course or the tack: the master bound somewhere would alter it or go about, so he leaves that for the run, and takes it up again.
  const o = v.order, going = !lying && (!crew.manoeuvre || crew.manoeuvre.done);
  if (i.hold && last && going && !v.anchorThere && o?.status === "active" && TAKEN_UP.has(o.spec.kind) && !(o.spec.kind === "chase" && o.spec.how === "rake")) {
    const helm = crew.helm.order;
    const hold: OrderSpec = helm.kind === "wind" ? { kind: "full-and-by", tack: helm.twa >= 0 ? "starboard" : "larboard", ...limit }
      : { kind: "steer", heading: Math.round(norm360(helm.kind === "course" ? helm.heading : v.ship.heading)), regardless: true, ...limit };
    const again: OrderSpec = o.spec.kind === "beat-to" && crew.task?.kind === "beat" ? { ...o.spec, at: { x: crew.task.mark.x, y: crew.task.mark.y } } : o.spec;
    return [hold, again, ...(v.queue?.after === o.id ? v.queue.specs : [])];
  }
  return [{ kind: "keep-on", ...limit }];
}
