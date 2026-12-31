/** The aims of the night with the patrol lugger about (docs/design/the-patrol-lugger.md): the landing's, and the ship's own while her boat is in. */
import * as Maths from "../core/maths.ts";
import { landingStep, lyingOff } from "./landing-aims.ts";
import { bearingWords } from "./bearing-words.ts";
import { choosingBerth } from "./patrol-counsel.ts";
import { onErrand } from "./landing.ts";
import { eveningHour } from "../core/clock.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import type { LevelStep } from "./level-orders.ts";
import { coastUp } from "./patrol-watch.ts";
import { ours, type World } from "./world.ts";

/** He speaks of closing the land again so long before the friends' second hour (s), and gives them up so long after it. ESTIMATES. */
const CLOSE_AGAIN = 4500, GIVES_UP = 3600;
/** This far from the cove she is out of sight of anything on that shore (m): four miles. ESTIMATE. */
const CLEAR_OF_IT = 4 * NAUTICAL_MILE;
/** This near a berth she is at it (m). */
const AT_BERTH = 5 * CABLE;

export function patrolStep(world: World): LevelStep | null {
  const n = world.patrol, sv = world.service;
  if (!n) return landingStep(world);
  if (sv?.ended) return landingStep(world);
  // Taken, or the coast roused, where nobody aboard could see or hear it: they wait for her still.
  if (n.taken?.seen) return { aim: "The boat is taken. Get the ship clear of the land before daylight." };
  // She has found them, and waits for an answer: there is no lying unseen till she has had it.
  if (n.challenge && !n.challenge.answer && n.watch?.sight?.reported) return { aim: "Satisfy the lugger that we are French, or be ready to fight her." };
  const party = world.shoreParties?.find((p) => p.id === sv?.party), lantern = world.lanterns?.[0], me = ours(world);
  const away = onErrand(world, "land") ? landingStep(world) : null, up = coastUp(n);
  if (away?.remind && !up) return away; // long overdue
  if (away) return { aim: up ? "The coast is up: get the boat back, and get clear." : "Keep the ship unseen, and be where the boat can find you when she comes off." };
  // The alarm given with the passengers still aboard: the friends' second hour is left. Whether the coast has gone quiet, and
  // whether they will come, nobody aboard can know: the aim is the same either way.
  if (party?.where === "ship" && (n.roused || (n.before && (n.before.over || !n.before.again || lantern?.watch?.reported === undefined)))) return secondHour(world);
  const cove = world.shorePlaces?.[0];
  if (cove && lantern && world.t < lantern.from && choosingBerth(world) && !lyingOff(world, cove)) {
    // At the berth he chose, or on her way to it: the choice is made, and the master has the keeping of her there.
    const bound = world.keepOff?.spec ?? (me.order?.status === "active" && me.order.spec.kind === "make-for" ? me.order.spec : undefined);
    const chosen = n.berths?.find((b) => b.id === bound?.target), by = eveningHour(lantern.from).hour;
    if (chosen && !world.keepOff) return { aim: `Be at ${chosen.name}, dark, by ${by}.` };
    if (chosen) return { aim: `Lie at ${chosen.name}, dark, and watch for the friends' light at ${by}.`, ...(me.lights === "darkened" ? {} : { remind: "We're showing our lights, sir: they can be seen for miles. (darken ship)" }) };
    return { aim: `Choose where she is to lie while the boat is in, and be there, dark, by ${eveningHour(lantern.from).hour}.`, remind: `Where shall we lie, sir, while the boat's in? By my reckoning ${(n.berths ?? []).map((b) => `${b.name} bears ${bearingWords(world, reckonedOf(world), b)}`).join("; ")}. (make for ${n.berths?.[0]?.name ?? "the cove"})` };
  }
  if (lantern && world.t < lantern.from && me.crew.moored && party?.where === "ship") return { aim: `Lie at your anchor, dark, and watch for the friends' light at ${eveningHour(lantern.from).hour}.` };
  return landingStep(world);
}

function secondHour(world: World): LevelStep {
  const n = world.patrol!, me = ours(world), second = n.second, t = world.t, over = { aim: "There is no landing tonight. Be out of sight of the land by daylight.", remind: "They'll not come down now, sir, and we've the daylight to think of. Shall we give it up for tonight, and stand out? (come back tomorrow)" };
  if (second === undefined || t > second + GIVES_UP || n.before?.over || (n.before?.again && n.roused)) return over;
  const h = eveningHour(second).hour, cove = world.shorePlaces?.[0];
  // How long she needs to come back, at three knots, and half an hour in hand.
  const r = reckonedOf(world), out = cove ? Maths.hypot(cove.x - r.x, cove.y - r.y) : 0, back = Math.max(CLOSE_AGAIN, out / (3 * KNOT) + 1800);
  const bound = world.keepOff?.spec ?? (me.order?.status === "active" && me.order.spec.kind === "make-for" ? me.order.spec : undefined);
  if (t < second - back) {
    // Bound in already, she is not stopped because she is nearer and it is early again: heave to and make for the berth by turns, for two hours.
    const clear = !bound && out > CLEAR_OF_IT && me.ship.u > KNOT;
    return { aim: `The coast is roused. Keep out of sight of it, and be off the cove again, dark, by ${h}, when the friends will show their light if the beach is quiet.`, ...(clear ? { remind: "We're well clear of the land, sir, and nothing on it can see us. Shall we heave to till it's time to go in again? (heave to)" } : {}) };
  }
  // Lying at one of the berths, kept there, or on her way to one, she is where she should be: he told her fifteen times to make for the berth she lay at (scripts/yes-man.ts, 2026-12-28).
  const berthed = (n.berths ?? []).some((b) => b.id === bound?.target || Maths.hypot(b.x - r.x, b.y - r.y) <= AT_BERTH);
  const near = berthed || (!!cove && lyingOff(world, cove));
  return {
    aim: `Be off the cove, dark, by ${h}, and watch for the friends' light: they will show it if the beach is quiet.`,
    ...(near || !cove ? {} : { remind: `If we mean to try them again we should be closing the land, sir. The cove bears ${bearingWords(world, reckonedOf(world), cove)}. (make for ${n.berths?.[0]?.name ?? "the cove"})` }),
  };
}
