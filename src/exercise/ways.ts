/**
 * The smart way of each trial (docs/design/the-smart-way.md; the user, 2026-12-08). Par is the
 * master's own time sailing a trial the normal way (par.ts). A smart way is a second run of his,
 * by an idea a player could have, that beats par: `test/exercise/ways.test.ts` sails both and fails
 * if it does not. So every level that has one has a way for the player to outdo the master, and a
 * level that has none yet says here what idea it is owed.
 *
 * The game does not use a smart way: par stays the normal way's time. This table is the proof
 * that par can be beaten, and how.
 */
import { norm180, norm360, toDeg, toRad } from "../core/angles.ts";
import { issueOrder } from "../orders/orders.ts";
import { atQuarters, beatToQuarters } from "../orders/quarters.ts";
import { ours, type World } from "../orders/world.ts";
import { boardingOrders, normalWay, type Way } from "./par.ts";

export { normalWay, sailBy, type Way, type Sailed } from "./par.ts";

/**
 * Carry all the sail she will bear: the standing order in place of the trial's plain sail, the
 * master making and shortening sail as the wind allows. Otherwise the normal way's orders.
 */
const crackOn: Way = {
  name: "carry all the sail she will bear",
  idea: "Par is sailed under plain sail. Give the standing order to carry all she will bear, and she is faster on every leg off the wind.",
  begin: (w: World) => normalWay(w.exercise!, { carry: true }).begin(w),
};

/** The intercept's aim: a point this far astern of the hoy and this far out on her weather side (m); the order to lay her aboard is given this near it. */
const AIM_ASTERN = 60, AIM_OUT = 40, HAND_OVER = 60;
/** The course is worked again this often (s). */
const WORK_EVERY = 30;

/**
 * The hoy by the intercept: from the start line, the course for where her weather quarter will be
 * when the frigate gets there (the third side of the triangle), worked again every half minute; close
 * on that quarter, "lay her aboard", and the rest as the normal way. A candidate: it does not yet
 * beat par (see `SMART_WAYS.hoy`).
 */
function intercept(): Way {
  return {
    name: "steer for where she will be",
    idea: "The master chases the hoy as she is and comes up in her wake. Steer for where she will be, and give the order to lay her aboard when close on her quarter.",
    begin: (w) => {
      issueOrder(w, { kind: "make-sail", preset: w.exercise!.parSail });
      issueOrder(w, { kind: "sail-course" }); // to the start line
      steerTheIntercept(w);
    },
    step: steerTheIntercept,
  };
}

/**
 * The intercept worked: where the hoy's weather quarter lies from the frigate now (`astern` of her
 * and `out` on her weather side, m), and the course to meet it, she going on at her speed on her
 * course and the frigate at the speed she has now (the third side of the triangle).
 */
export function interceptOf(w: World, astern: number, out: number): { range: number; heading: number; under: boolean } | null {
  const ex = w.exercise;
  if (ex?.kind !== "board") return null;
  const me = ours(w).ship, hoy = w.objects.find((o) => o.id === ex.boarding.vessel);
  if (!hoy) return null;
  const under = !!hoy.motion && hoy.motion.state !== "moored";
  const course = under ? hoy.motion!.course : hoy.heading, h = toRad(course);
  const fwd = { x: Math.sin(h), y: Math.cos(h) }, right = { x: Math.cos(h), y: -Math.sin(h) };
  const weather = norm180(w.wind.meanDir - course) > 0 ? 1 : -1;
  const dx = hoy.x - fwd.x * astern + right.x * weather * out - me.x, dy = hoy.y - fwd.y * astern + right.y * weather * out - me.y;
  const v = under ? ex.boarding.speed : 0, s = Math.max(me.u, ex.boarding.speed + 0.5);
  const a = v * v - s * s, b = 2 * (dx * fwd.x + dy * fwd.y) * v, c = dx * dx + dy * dy, disc = b * b - 4 * a * c;
  const t = disc >= 0 ? (-b - Math.sqrt(disc)) / (2 * a) : 0;
  return { range: Math.hypot(dx, dy), heading: Math.round(norm360(toDeg(Math.atan2(dx + v * fwd.x * t, dy + v * fwd.y * t)))) % 360, under };
}

function steerTheIntercept(w: World): void {
  const ex = w.exercise;
  if (ex?.kind !== "board") return;
  if (!ex.progress.taken && !atQuarters(w)) beatToQuarters(w);
  if (!ex.progress.started || ex.progress.taken) return;
  const me = ours(w);
  // Once the order to lay her aboard is given (or she is fast), the rest is the normal way's.
  if (me.crew.task?.kind === "alongside" || w.grapple) return boardingOrders(w);
  const aim = interceptOf(w, AIM_ASTERN, AIM_OUT);
  if (!aim) return boardingOrders(w);
  if (aim.under && aim.range < HAND_OVER) {
    issueOrder(w, { kind: "lay-aboard", target: ex.boarding.vessel, name: ex.boarding.vessel });
    return;
  }
  if (Math.round(w.t * 2) % (WORK_EVERY * 2) !== 0 && me.order?.spec.kind === "steer") return;
  issueOrder(w, { kind: "steer", heading: aim.heading });
}

/**
 * Ways tried that do not yet beat par at every seed: kept so that each can be measured again as the
 * game changes (`./scripts/test.sh ways`). When one does, it moves to `SMART_WAYS`.
 */
export const CANDIDATE_WAYS: Record<string, Way> = {
  hoy: intercept(),
  "windward-leeward": crackOn,
};

/** Every trial: its smart way, or the idea it is owed (what was tried, and why it is not yet a way that beats par). */
export const SMART_WAYS: Record<string, Way | { owed: string }> = {
  "out-and-back": crackOn,
  "out-and-back-tide": crackOn,
  triangle: crackOn,
  "bring-to": crackOn,
  "windward-leeward": { owed: "Carrying all she will bear was tried: the beat to the weather mark varies by half an hour from one seed to the next either way, so it proves nothing. Owed: the master's beat made steady first; then a way of the beat itself (the favoured tack, the lay line)." },
  narrows: { owed: "The trial is sailed under topsails by its orders, and the standing order to carry sail changes nothing in it. Owed: an idea of pilotage in the channel (the tide, or the side of it)." },
  hoy: { owed: "Steering for where she will be (the intercept) and then laying her aboard: it is up with her a minute or more sooner, and the master's close work then loses more than that about half the time. Owed: his close work made quick and steady from any quarter of her, or the hoy started so that the stern chase is plainly the long way." },
  boat: { owed: "None tried. Par itself varies from 43 to 55 minutes (the handoff log). Owed: par made steady; then an idea in recalling and recovering the cutter." },
  "great-guns": { owed: "None tried: the trial is judged on hits as well as time. Owed: an idea of the station or the roll to fire on." },
  "sham-fight": { owed: "None tried: par is the master and first lieutenant's own fight by the coded tactics. Owed: a tactic that beats them (raking her, the weather gauge), proved against the coded captain." },
};
