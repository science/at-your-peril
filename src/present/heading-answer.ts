/**
 * "What's our heading?", "which way is she pointing?" (the rehearsal of mission 2, docs/review/mission-2-rehearsal.md): the officer of the watch gives her head, and
 * the course she is to steer; at anchor, whether she has come round to where the sweeps were to bring her. By docs/references/period-language.md.
 */
import { courseWords, headWords, norm180 } from "../core/angles.ts";
import { ANCHORS, aimAbout } from "../orders/kept.ts";
import { THERE } from "../orders/moor.ts";
import { sweepsOut } from "../orders/sweeps.ts";
import { ours, type World } from "../orders/world.ts";
import { conOf } from "../orders/con.ts";
import { courseOrdered, describeOrder } from "./view.ts";

/** Within this of her course (deg) she is on it: half a point, a helmsman's wander. */
const ON_IT = 5.625;
/** Less way than this (m/s), and she has none to steer by. */
const STEERS = 0.25;

export function headingAnswer(world: World): string {
  const v = ours(world), at = v.ship.heading, head = headWords(at, courseOrdered(v)), o = v.crew.helm.order;
  if (v.ship.aground) return `Her head's ${head}, sir, and she's fast on the ground.`;
  const to = courseOrdered(v), off = to === null ? 0 : Math.abs(norm180(to - at));
  if (v.crew.moored) {
    if (!sweepsOut(v) || to === null) return `Her head's ${head}, sir, as she lies to her anchor.`;
    if (off <= THERE) return `Her head's ${head}, sir, where you wanted it, and the sweeps are holding it there.`;
    return aimAbout(world, ANCHORS)?.turning !== undefined ? `Her head's ${head}, sir, and she's to come to ${courseWords(to)}: the sweeps are bringing her round.`
      : `Her head's ${head}, sir. It was to be ${courseWords(to)}, and the sweeps can bring it no nearer while she rides to her cable.`;
  }
  const m = v.crew.manoeuvre?.kind;
  if (m === "heave-to") return `She's lying to, sir, with her head ${head}.`;
  if (m === "tack" || m === "wear") return `She's ${m === "tack" ? "in stays" : "wearing round"}, sir: her head's ${head} just now.`;
  if (Math.abs(v.ship.u) < STEERS) return `Her head's ${head}, sir, and she's no way on her to steer by.`;
  // The master's own steering of her, to a place or another ship: what he is about.
  const spec = v.order?.status === "active" && conOf(world).helm === "master" ? v.order.spec : null, his = spec ? ` The master has the helm, to ${describeOrder(spec)}.` : "";
  if (o.kind === "wind" && o.full) return `Her head's ${head}, sir, full and by on the ${o.twa > 0 ? "starboard" : "larboard"} tack.${his}`;
  if (to === null) return `Her head's ${head}, sir.${his}`;
  return off <= ON_IT ? `Her head's ${head}, sir, and that's her course.${his}` : `Her head's ${head}, sir. Her course is ${courseWords(to)}, and she's not on it yet.${his}`;
}
