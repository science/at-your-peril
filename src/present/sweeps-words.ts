/** What the master says of the sweeps (T271): how they stand when he is asked, the orders carried out by them, and when those are done. */
import { compassWords, courseWords, norm180 } from "../core/angles.ts";
import { runWords } from "../core/distance.ts";
import { KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { countWords, knotsWords } from "../core/words.ts";
import type { Moved } from "../orders/sweeps-moves.ts";
import { FATIGUE_AFTER, lyingOnOars, minutesSaid, outLeft, runsOn, runToStop, SEA_NONE, STOPPED, SWEEP_STROKE_KN, sweepsKn, sweepsMen, sweepsPulling, sweepsState, sweepsWorking, underSweeps, yardsWords } from "../orders/sweeps.ts";
import type { OrderSpec } from "../orders/types.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import { isSet } from "../ship/ship.ts";

type Steer = Extract<OrderSpec, { kind: "steer" }>;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const quarter = (kn: number) => knotsWords(Math.round(kn * 4) / 4);

/** A turn of more than this (deg) is one side pulling and the other backing, and worth saying so; less is a course to steer. */
const A_TURN = 45;
const PAST = 25; // m past the distance ordered that he owns to
/** They turn her this fast (deg/s) in nine knots of wind, the way coming off her as she turns. Measured: sweeps.md, "Moved by the sweeps". */
const TURN_RATE = 0.57;

const soon = (world: World, v: Vessel): string => (sweepsPulling(world, v) ? "" : `, as soon as they're out, in ${minutesSaid(v.sweeps!.ready - world.t)}`);
const forRun = (nm: number): string => cap(runWords(nm));

/** His answer to a course or a distance carried out by the sweeps, once it is given. `got`: what was said of getting them out for it. */
export function rowedAnswer(world: World, spec: Steer, sail = false): string {
  const v = ours(world), err = Math.abs(norm180(spec.heading - v.ship.heading)), turning = err > A_TURN, when = soon(world, v), off = sail ? " I'll have the sail off her." : "";
  if (spec.distanceNm !== undefined) {
    const where = err > 6 ? ` ${courseWords(spec.heading)}` : " ahead", over = spec.sweeps === "run" ? runsOn(world, v) : 0;
    const past = over > spec.distanceNm * NAUTICAL_MILE + 10, stop = spec.sweeps !== "run" ? "" : past ? ` But she has ${quarter(v.ship.u / KNOT)} on her, and will run ${yardsWords(over)} before they can stop her.` : " I'll stop her there.";
    return `${forRun(spec.distanceNm)}${where} under the sweeps, aye aye, sir${when}.${turning ? " They'll turn her to it first." : ""}${stop}${off}`;
  }
  const after = spec.sweeps === "turn" ? ", and they'll hold her so" : "";
  if (turning) {
    const pulls = (v.sweeps!.side ?? Math.sign(norm180(spec.heading - v.ship.heading))) > 0 ? ["larboard", "starboard"] : ["starboard", "larboard"];
    return `Aye aye, sir. The sweeps shall turn her to ${courseWords(spec.heading)}${when}: ${pulls[0]} side pulling, ${pulls[1]} side backing. She'll be ${minutesSaid(err / TURN_RATE)} coming round${after}.${off}`;
  }
  return `Aye aye, sir: ${courseWords(spec.heading)} under the sweeps${when}.${off}`;
}

/** The same, for an order that named the sweeps: getting them out goes first, with what it costs the guns after. */
export function movedAnswer(world: World, r: Moved): { master: string; lieutenant?: string } {
  if (!r.ok) return { master: r.master };
  return { master: `${r.got ? "Out sweeps! " : ""}${rowedAnswer(world, r.spec, r.sail)}`, ...(r.got?.lieutenant ? { lieutenant: r.got.lieutenant } : {}) };
}

/** Done: the distance made and the way off her, or her head round. */
export function rowedDone(world: World, d: { distanceNm?: number; sweeps?: unknown; driven?: unknown; past?: unknown }): string {
  const v = ours(world);
  if (d.sweeps === "turn" || d.distanceNm === undefined) return `She's round, sir: her head's ${compassWords(v.ship.heading)}, and they're lying on their oars.`;
  const run = runWords(d.distanceNm).replace(/^an? /, "").replace(/^half an? /, "half ");
  if (!d.driven && Number(d.past) > PAST) return `She's stopped, sir, ${yardsWords(Number(d.past))} past our ${run}: she had too much way on her. They're lying on their oars.`;
  return d.driven ? `That's our ${run}, sir, but the wind sets her on: they can't hold her here.` : `That's our ${run}, sir, and the way's off her. They're lying on their oars.`;
}

/** Made ready, and nothing more to do but put them out. */
export const readyWords = (seconds: number): string => `The sweeps are ready, sir, cast loose and laid along by their ports. ${cap(minutesSaid(seconds))} will put them out. (out sweeps)`;

/** What they are doing, or will do once they are out: "turning her to the north". */
function atWork(world: World, v: Vessel, out: boolean): string {
  const s = v.sweeps!, helm = v.crew.helm.order, run = runToStop(v);
  if (lyingOnOars(v)) {
    const why = v.crew.manoeuvre?.kind === "heave-to" ? "for we're hove to" : "till you've a course or a distance for them";
    return !out ? `Then they'll stop her, and lie on their oars, ${why}` : v.ship.u > 2 * STOPPED ? `They're backing water to stop her, and then they'll lie on their oars, ${why}` : `They're lying on their oars, ${why}`;
  }
  const to = helm.kind === "course" ? helm.heading : v.ship.heading, turning = Math.abs(norm180(to - v.ship.heading)) > A_TURN;
  const pace = s.pace === undefined ? "" : ` at ${quarter(s.pace)}`, by = courseWords(to);
  if (!out) return run !== null ? `Then they'll pull her ${runWords(run / NAUTICAL_MILE)} ${by}, and stop her there` : turning ? `Then they'll turn her to ${by}` : `Then they'll pull her ${by}${pace}`;
  if (s.backing !== undefined) return "They're backing water, to stop her where you said";
  if (turning) return `They're turning her to ${by}, one side pulling and the other backing`;
  return run !== null ? `They're pulling her ${by}: ${countWords(Math.max(0, Math.round((run - v.run) / 9.144) * 10))} yards yet, and then they'll stop her` : `They're pulling her ${by}${pace}`;
}

const DO = "They can pull her a distance or on a course, turn her round where she lies, or stop her, and no sail made for it.";

/** "How are the sweeps?", "what can we do with the sweeps?": how they stand, what she would make under them, and what they can be told. */
export function sweepsAnswer(world: World): string {
  const v = ours(world), spec = v.cls.sweeps, state = sweepsState(world, v);
  if (!spec) return "She has no sweeps, sir.";
  if (sweepsWorking(v, "all") === 0) return "We've no sweeps left, sir.";
  const s = v.sweeps, can = `${quarter(sweepsKn(world, v))} at the most`, fast = v.ship.u > SWEEP_STROKE_KN * KNOT, sea = world.sea.waveHeight >= SEA_NONE;
  if (state === null || state === "in" || state === "getting ready" || state === "ready") {
    const bar = sea ? " There's too much sea to pull her in now." : fast ? ` She's going too fast for them now: they'll serve under ${quarter(SWEEP_STROKE_KN)}.` : "";
    const stand = state === "ready" ? `The sweeps are ready, sir, laid along by their ports. ${cap(minutesSaid(outLeft(world, v)))} will put them out.`
      : state === "getting ready" ? `The sweeps are being got ready, sir: ${minutesSaid(v.sweepsReady!.at - world.t)} yet.`
      : `The sweeps are in, sir. They're ${minutesSaid(spec.outSeconds)} getting out, and most of that can be done beforehand.`;
    const hint = state === "ready" ? "(out sweeps; secure the sweeps)" : state === "getting ready" ? "(out sweeps)" : "(ready the sweeps; out sweeps)";
    return `${stand}${bar} ${sea ? "" : `Under them she'd make ${can}. `}${DO} ${hint}`;
  }
  if (state === "laying in") return `The sweeps are being laid in, sir: ${minutesSaid(s!.laidIn! - world.t)} yet.`;
  const out = state === "pulling", n = sweepsWorking(v), many = `${countWords(n)} of them, with ${countWords(sweepsMen(v, s!.manned))} men`;
  const stand = out ? `The sweeps are out, sir, ${many}.` : `The sweeps are going out, sir, ${many}: ${minutesSaid(s!.ready - world.t)} yet.`;
  if (v.crew.moored) return `${stand} She's at her anchor, and they can turn her head as she lies. (turn her head to north; in sweeps)`;
  if (!underSweeps(v) && Object.values(v.ship.sails).some(isSet)) return `${stand} She has sail on her, and they do no more than help her along. With the sail off her they can turn her where she lies. (take in all sail; in sweeps)`;
  const tired = out && world.t - s!.fresh >= FATIGUE_AFTER ? " The men are tiring, sir. (relieve the men at the sweeps)" : "";
  return `${stand} ${atWork(world, v, out)}. She'll make ${can} under them.${tired} ${DO} (move ahead 100 yards; turn her around; stop her; in sweeps)`;
}
