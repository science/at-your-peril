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
import * as Maths from "../core/maths.ts";
import { norm180, norm360, toDeg, toRad } from "../core/angles.ts";
import { issueOrder } from "../orders/orders.ts";
import { atQuarters, beatToQuarters, clearedForAction } from "../orders/quarters.ts";
import { ceaseFiring, fireAsTheyBear, gunTarget } from "../orders/firing.ts";
import { gunsOf, runOut } from "../orders/guns.ts";
import { relativeBearing } from "../core/relative.ts";
import { clearAway } from "../orders/boats.ts";
import { ours, type World } from "../orders/world.ts";
import { boardingOrders, leadingOrders, normalWay, type Way } from "./par.ts";
import { comeTo } from "../orders/anchors.ts";
import { placeAt } from "../coast/places.ts";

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

/**
 * Following the cutter with her cleared away first (T43, the user, 2026-12-14): the time runs from the order to hoist
 * her out, so the gripes and cover cast off, the purchases rigged and her crew told off beforehand take the clearing
 * away (three minutes from the booms) off the clock. Then the normal way's orders: the hoisting starts from the hook on.
 */
const clearAwayFirst: Way = {
  name: "clear the cutter away before the order to hoist her out",
  idea: "The time runs from the order to hoist her out. Clear her away first, while the ship heaves to, and the hoisting starts from the hook on: three minutes off the clock.",
  begin: (w: World) => {
    const ex = w.exercise;
    if (ex?.kind === "lead") clearAway(w, ex.leading.boat);
    leadingOrders(w);
  },
  step: leadingOrders,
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
  const fwd = { x: Maths.sin(h), y: Maths.cos(h) }, right = { x: Maths.cos(h), y: -Maths.sin(h) };
  const weather = norm180(w.wind.meanDir - course) > 0 ? 1 : -1;
  const dx = hoy.x - fwd.x * astern + right.x * weather * out - me.x, dy = hoy.y - fwd.y * astern + right.y * weather * out - me.y;
  const v = under ? ex.boarding.speed : 0, s = Math.max(me.u, ex.boarding.speed + 0.5);
  const a = v * v - s * s, b = 2 * (dx * fwd.x + dy * fwd.y) * v, c = dx * dx + dy * dy, disc = b * b - 4 * a * c;
  const t = disc >= 0 ? (-b - Math.sqrt(disc)) / (2 * a) : 0;
  return { range: Maths.hypot(dx, dy), heading: Math.round(norm360(toDeg(Maths.atan2(dx + v * fwd.x * t, dy + v * fwd.y * t)))) % 360, under };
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

/** At the mark: open fire within this range of the cask (400 yards, Broke's farthest), and cease as she comes to this (just outside the 300 yards within which no shot counts). */
export const MARK_OPEN = 366, MARK_CLOSE = 290;
/** Hove to and drifting no nearer the cask in this long (s), she fires from where she is. */
const MARK_NOT_CLOSING = 180;
/** Firing as they bear and no gun fired in this long (s): the cask has gone out of their arc. */
const MARK_IDLE = 180;

/**
 * The mark by approaches (the-mark-scored.md, K5; the user's idea, 2026-12-09): bring to at the firing
 * station as the master does, but hold fire until she has drifted within 400 yards; fire as they bear
 * down to 300; then cease fire, bring to at the station again and come down once more, while the
 * powder lasts. With the powder all served out the guns keep firing, so as not to give up the rounds
 * left in them; but if no gun has fired for three minutes, the cask out of their arc, she ceases fire
 * (giving up those rounds when the powder is gone) and comes again.
 */
export function approaches(): Way {
  let watch: { t: number; range: number } | null = null, lastShot: { t: number; fired: number } | null = null;
  const bringTo = (w: World) => { const ex = w.exercise; if (ex?.kind === "mark") issueOrder(w, { kind: "bring-to", target: ex.mark.target, name: ex.mark.target }); };
  return {
    name: "hold fire until within 400 yards, and come again",
    idea: "The master fires from his station some 550 yards off as she drifts down. Hold fire until she is within 400 yards, cease fire at 300, bring to at the station again and come down once more: Broke's distance, and the time does not grade.",
    begin: (w) => {
      watch = null;
      lastShot = null;
      issueOrder(w, { kind: "make-sail", preset: w.exercise!.parSail });
      bringTo(w);
      beatToQuarters(w);
    },
    step: (w) => {
      const ex = w.exercise;
      if (ex?.kind !== "mark" || ex.progress.finished) return;
      if (!atQuarters(w)) beatToQuarters(w);
      if (!clearedForAction(w)) return;
      const me = ours(w), st = gunsOf(me), target = gunTarget(w);
      if (!target) return;
      if (!Object.values(st.state).some((s) => s.want === "run-out")) {
        const from = (w.wind.meanDir * Math.PI) / 180;
        runOut(w, relativeBearing(me.ship, { x: me.ship.x + Maths.sin(from), y: me.ship.y + Maths.cos(from) }) < 0 ? "starboard" : "larboard"); // the lee side
      }
      const range = Maths.hypot(target.x - me.ship.x, target.y - me.ship.y);
      if (st.fire) {
        if (!lastShot || ex.progress.fired !== lastShot.fired) lastShot = { t: w.t, fired: ex.progress.fired };
        const idle = w.t - lastShot.t > MARK_IDLE;
        if ((range < MARK_CLOSE && st.powder?.left !== 0) || idle) { ceaseFiring(w); bringTo(w); watch = null; lastShot = null; }
        return;
      }
      const hove = me.crew.manoeuvre?.kind === "heave-to" && me.crew.manoeuvre.phase === "hove to";
      if (!hove || me.order) { watch = null; return; }
      if (range < MARK_CLOSE) { bringTo(w); return; }
      if (range <= MARK_OPEN) { fireAsTheyBear(w); return; }
      // Drifting down on it: if she comes no nearer, she fires from where she is.
      if (!watch || range < watch.range - 10) watch = { t: w.t, range };
      else if (w.t - watch.t > MARK_NOT_CLOSING) fireAsTheyBear(w);
    },
  };
}

/**
 * The pilotage trial's smart way (the-coast.md, CS12): across the plateau north of the Cap d'Erquy near its eastern side
 * while the tide is high, where the old chart shows it drying and the water is two fathoms and more at half ebb, then
 * round the cape's west point close and into the roads. The master, going by the chart and the lowest of the next two
 * hours, takes her round the plateau's east side. The turning points are metres east and north of the post on the cape.
 */
const ACROSS_THE_PLATEAU: readonly (readonly [number, number])[] = [[-150, 4500], [-350, 3000], [-400, 1000], [-800, 450], [-1000, 0], [-950, -500]];
/** A turning point is reached within this (m); she is steered again toward the next this often (s); the berth within this, she comes to. */
const TURN_AT = 150, RESTEER_S = 30, BERTH_AT = 120;

function acrossThePlateau(): Way {
  let next = 0, lastSteer = -Infinity;
  const points = (w: World) => {
    const cape = placeAt(w, "cap-erquy"), ex = w.exercise!;
    const berth = ex.kind === "pilotage" ? ex.pilotage.berth : cape;
    return [...ACROSS_THE_PLATEAU.map(([dx, dy]) => ({ x: cape.x + dx, y: cape.y + dy })), { x: berth.x, y: berth.y }];
  };
  const steerFor = (w: World, p: { x: number; y: number }) => {
    const me = ours(w).ship;
    issueOrder(w, { kind: "steer", heading: norm360(toDeg(Maths.atan2(p.x - me.x, p.y - me.y))) });
    lastSteer = w.t;
  };
  return {
    name: "across the plateau at half ebb",
    idea: "The old chart shows the plateau north of the cape drying where it has two fathoms and more at half ebb: cross it near its eastern side with the lead going while the tide is high, round the cape's west point close, and come to in the roads.",
    begin(w) {
      next = 0;
      issueOrder(w, { kind: "make-sail", preset: "plain sail" });
      steerFor(w, points(w)[0]!);
    },
    step(w) {
      const me = ours(w), ps = points(w);
      if (me.crew.moored || me.comingTo || next >= ps.length) return;
      const p = ps[next]!, d = Maths.hypot(p.x - me.ship.x, p.y - me.ship.y);
      if (next === ps.length - 1 && d < BERTH_AT) { next++; comeTo(w, me, {}); return; }
      if (next < ps.length - 1 && d < TURN_AT) { next++; steerFor(w, ps[next]!); return; }
      if (w.t - lastSteer >= RESTEER_S) steerFor(w, p);
    },
  };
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
  "windward-leeward": { owed: "Carrying all she will bear, since the master beats by lay lines (T64): it saves 4 to 34 minutes at seven seeds of eight and loses half a minute at seed 6. Owed: a way of the beat itself (the favoured tack, playing the shifts), or the carrying of sail made steady on the beat." },
  narrows: { owed: "The trial is sailed under topsails by its orders, and the standing order to carry sail changes nothing in it. Owed: an idea of pilotage in the channel (the tide, or the side of it)." },
  hoy: { owed: "Steering for where she will be (the intercept) and then laying her aboard: it is up with her a minute or more sooner, and the master's close work then loses more than that about half the time. Owed: his close work made quick and steady from any quarter of her, or the hoy started so that the stern chase is plainly the long way." },
  boat: clearAwayFirst,
  "great-guns": approaches(),
  pilotage: acrossThePlateau(),
  "sham-fight": { owed: "None tried: par is the master and first lieutenant's own fight by the coded tactics. Owed: a tactic that beats them (raking her, the weather gauge), proved against the coded captain." },
};
