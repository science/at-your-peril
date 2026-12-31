/**
 * "What do I do now?" in a sea trial, with nothing in hand that serves it (scripts/yes-man.ts, 2026-12-28: with the hoy
 * getting away the master answered "She's doing very well as she is, sir" for fourteen hours): the next step of the trial,
 * and in brackets the order that does it. The steps are the plain ones he sails it by himself (exercise/par.ts, the normal way).
 */
import * as Maths from "../core/maths.ts";
import { CABLE } from "../core/units.ts";
import { relativeBearing, type Pt } from "../core/relative.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { boatInPlace, boatName, boatVessel } from "../orders/boats.ts";
import { boatOfficerOf } from "../orders/boat-officer.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { gunsOf } from "../orders/guns.ts";
import { nextWaypoint } from "../orders/objectives.ts";
import { atQuarters } from "../orders/quarters.ts";
import { ours, type World } from "../orders/world.ts";

/** Little enough way on to hoist a boat out (m/s). */
const STILL = 0.26;
/** Hove to at the mark, she has been set off it when it lies this many times the range she was to fire at. */
const OFF_THE_MARK = 2;
/** She is in the berth she was sent to: he hands her back this near it (m). */
const BERTH_REACH = 4 * CABLE;

const The = (name: string) => name.replace(/^the /, "The ");

export function trialAdvice(world: World): string | null {
  const ex = world.exercise, me = ours(world);
  if (!ex || ex.result || ex.progress.finished) return null;
  const hove = me.crew.manoeuvre?.kind === "heave-to", still = hove && me.crew.manoeuvre!.phase === "hove to";
  const bears = (p: Pt) => bearingWords(world, reckonedOf(world), p), p = ex.progress;
  const drum = atQuarters(world) ? null : "We should have the people at quarters for this, sir. (beat to quarters)";
  const next = nextWaypoint(world), line = "We've the start line to cross first, sir. (sail the course)";
  // An order in hand is let finish; but a course to steer, or the wind, is held till she runs out of sea.
  const kind = me.order?.status === "active" ? me.order.spec : undefined, busy = !!kind && !(kind.kind === "full-and-by" || (kind.kind === "steer" && kind.forS === undefined));
  switch (ex.kind) {
    case "course": return busy || !next ? null : `${next.kind === "line" ? `We've ${next.name} to cross` : `${The(next.name)} is next`}, sir: it bears ${bears(next)}. (sail the course)`;
    case "station": return busy || hove || !next ? null : `We're to bring to by ${next.name}, sir: it bears ${bears(next)}. (bring to by ${next.name})`;
    case "pilotage": return busy || me.crew.moored || me.comingTo ? null : Maths.hypot(ex.pilotage.berth.x - reckonedOf(world).x, ex.pilotage.berth.y - reckonedOf(world).y) <= BERTH_REACH ? `This is ${ex.pilotage.berth.name}, sir. (come to an anchor)` : `${The(ex.pilotage.berth.name)} bears ${bears(ex.pilotage.berth)}, sir. (make for ${ex.pilotage.berth.name})`;
    case "board": {
      if (ex.progress.taken) return null;
      const her = world.objects.find((o) => o.id === ex.boarding.vessel), task = me.crew.task?.kind === "alongside" ? me.crew.task : null;
      if (drum) return drum;
      if (world.grapple?.phase === "fast") return "She's fast alongside, sir. (boarders away)";
      if (task?.reported && !world.grapple) return "We're alongside her, sir. (grapple)";
      // Closed as near as he was told, he keeps her there till he is told more, and the half hour goes by (lessons-stranger.md).
      const near = me.crew.station?.vessel === ex.boarding.vessel && me.crew.station.reported;
      if ((busy && !near) || task || world.grapple) return null;
      return !ex.progress.started ? line : her ? `${The(her.name)} bears ${bears(her)}, sir, and we're to lay her aboard. (lay ${her.name} aboard)` : null;
    }
    case "mark": {
      const o = world.objects.find((x) => x.id === ex.mark.target), st = gunsOf(me);
      if (!o || busy) return null;
      if (drum) return drum;
      // Set off it while she lay to, out of good shot: worked up to it again.
      const off = Maths.hypot(o.x - me.ship.x, o.y - me.ship.y) > OFF_THE_MARK * ex.mark.range;
      if (!hove || off) return `We're to bring to by ${o.name}, sir: it bears ${bears(o)}. (bring to by ${o.name})`;
      if (st.fire) return null;
      const side = relativeBearing(me.ship, o) < 0 ? "larboard" : "starboard";
      // Told of the guns as soon as she is brought to: she drifts down on the mark from then, and an order at a time she was on to it before the first shot.
      return Object.values(st.state).some((s) => s.want === "run-out") ? "The guns may begin when you please, sir. (fire as they bear)" : `${The(o.name)} lies to ${side}, sir. (run out the ${side} guns and fire as they bear)`;
    }
    case "engage": {
      const her = world.ships.find((v) => v.id === ex.engage.enemy);
      if (drum) return drum;
      if (!ex.progress.started) return busy ? null : line;
      return busy || gunsOf(me).fire || !her ? null : `The ${her.ship.name} bears ${bears(her.ship)}, sir. (engage the ${her.ship.name})`;
    }
    case "lead": {
      const id = ex.leading.boat, name = `the ${boatName(me.cls, id)}`, stage = me.boats.boats[id]?.stage, boat = boatVessel(world, id), duty = boatOfficerOf(boat)?.duty;
      if (ex.progress.lost || me.boats.work) return null;
      const stop = `We must have the way off her for ${name}, sir. (heave to)`;
      if (stage !== "afloat" || !boat) return p.finished || busy ? null : !hove ? stop : still && Math.abs(me.ship.u) <= STILL ? `She's lying quiet enough for ${name}, sir. (hoist out ${name})` : null;
      if (!duty) return ex.progress.awayT === null ? `${The(name)} is manned and alongside, sir. (send ${name} away)` : boatInPlace(world) === id ? `${The(name)} is alongside, sir. (hoist in ${name})` : null;
      if (duty === "leading") return me.crew.station || me.sailOrder?.spec.kind === "keep-station" || me.order?.spec.kind === "keep-station" ? null : `${The(name)} is leading, sir, and bears ${bears(boat.ship)}. (keep station two cables astern of ${name})`;
      return duty !== "lying-to" ? null : !hove && me.order?.spec.kind !== "heave-to" ? stop : still ? `She's hove to, sir, and ${name} is waiting for us. (recall ${name})` : null;
    }
  }
}
