/**
 * A pilot for the coast, aboard (T219): Jean Renouf of Jersey, in mission 2, if the captain asked Captain d'Auvergne for him.
 *
 * The user, 2026-12-25: "we get better data on our charts and he will notice if we off course or too close to land in useful
 * ways." What he brings is what such a man had, and no more:
 * - **the streams.** He knows how the tide sets along this shore, when it turns and where it does not reach, so the
 *   master allows for it from the start (`pilotSet`) and doubts his reckoning less (`PILOT_SET_KN`). He is out by a little:
 *   up to `RATE_OUT` of the rate and `TURN_OUT` in the hour of its turning, drawn once for the game;
 * - **the marks.** He knows a point of land farther off by its look, and by night, close to, against the sky; and the rock
 *   that shows, or the sea breaking on it (`rocksShowing`). How far off one of them is he judges by eye, so that one mark
 *   serves him where the master must have two (dead-reckoning.ts, `fixByPilot`);
 * - **the ground**, pencilled on the captain's chart as his (coast/pilot-notes.ts).
 * What he says of his own accord is in pilot-counsel.ts, and in pilotage.ts the matters he takes from the master. He advises, and the captain orders.
 *
 * With no pilot every function here gives nothing, and the game is as it was. The master, the lead and the chart are a
 * sound way in without him. The figures marked ESTIMATE are decided here; docs/references/particular-service.md section 5
 * has what the period says of pilots ("local knowledge was the real chart"), and no figures.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { coastPoint, tideHeight, worldPoint } from "../coast/coast.ts";
import { streamAt } from "../coast/streams.ts";
import { pencilledChart, pilotNotes, type PilotNote } from "../coast/pilot-notes.ts";
import type { Current } from "../sea/effects.ts";
import { eyeOf, seeingFrom } from "./clarity.ts";
import type { Seen } from "./officers.ts";
import { ours, seedFor, type World } from "./world.ts";
import type { Called } from "./pilots-word.ts";

/** The pilot aboard: what he has pencilled, and what his memory of the streams is out by. */
export interface PilotAboard {
  notes: PilotNote[];
  /** The captain has been told on an earlier night what is pencilled on his chart of this place. */
  charted?: true;
  /** A share of the stream's rate, and seconds in the hour of its turning. He does not know it. */
  out: { rate: number; turn: number };
  /** What he would say, at his last look (pilot-counsel.ts). */
  seen?: { at: number; found: Seen[] };
  /** The last course he called by the marks (pilots-word.ts). */
  called?: Called;
}

/** His memory of a stream: its rate to this share, its turn to this many seconds. ESTIMATES. */
const RATE_OUT = 0.15, TURN_OUT = 900;
/**
 * The set still allowed for every hour with him aboard, on a coast whose streams no directions give (kn), in place of all the
 * master does not know of them. Measured: the most his memory puts her out at the cove at springs, rate and turn both at their
 * worst, is three tenths of a mile in the first hour and one and a quarter in six; so the truth stays within it. Where the
 * directions give the streams the master has both, and allows what he did.
 */
export const PILOT_SET_KN = 0.3;
/** By day he knows a point of land this far off (m); the master is sure of it at half that. ESTIMATE. */
export const PILOT_KNOWS_IT = 4 * NAUTICAL_MILE;
/** The sea breaking on a rock he knows is there: seen as white water, or heard, this far off in the dark (m), if it runs this high (m). ESTIMATES. */
const BREAKS_HEARD = 0.3 * NAUTICAL_MILE, BREAKS_SEA = 0.4;
/** How far off a thing is, he judges by eye to this share of it (ESTIMATE). */
export const JUDGED = 0.25;

/** He comes aboard: his notes on the captain's chart, his memory drawn from the seed apart from every other chance. */
export function shipPilot(world: World): void {
  if (!world.coast) return;
  betterLandfall(world);
  const rng = new Rng(seedFor(world.rng, "pilot:memory")), out = () => 2 * rng.next() - 1;
  const works = [...(world.shorePlaces ?? []), ...(world.batteries ?? [])].map((p) => coastPoint(world, p));
  const notes = pilotNotes(world.coast, works), pencilled = pencilledChart(world.coast, notes);
  world.pilot = { notes, out: { rate: RATE_OUT * out(), turn: TURN_OUT * out() } };
  if (pencilled) world.coast = { ...world.coast, pencilled };
}

/**
 * She made the coast from Jersey with him at the master's elbow, who knows the sets between: her landfall is half as far out
 * as it would have been, and the master allows half as much for it. ESTIMATE. Only where the level began her out in her reckoning.
 */
function betterLandfall(world: World): void {
  const r = world.reckoned, s = ours(world).ship;
  if (!r || r.doubt?.by.kind !== "land") return;
  r.x = (r.x + s.x) / 2; r.y = (r.y + s.y) / 2;
  if (r.departure) r.departure = { ...r.departure, x: r.x, y: r.y };
  r.doubt.base /= 2;
}

/** The stream as he has it at a place and time (m/s): the coast's own, as near as he remembers it. */
export function pilotSet(world: World, at: { x: number; y: number }, t: number = world.t): Current {
  const p = world.pilot;
  if (!p) return { east: 0, north: 0 };
  const s = streamAt(world, at, t - p.out.turn), k = 1 + p.out.rate;
  return { east: s.east * k, north: s.north * k };
}

/** A thing he knows by sight, in the world's plane. */
export interface PilotMark { id: string; x: number; y: number; /** Known by the sea on it, not by sight. */ breaks?: true }

/** The rocks he has pencilled that show above water now, or that the sea breaks on: marks to him, by day or close to in the dark. */
export function rocksShowing(world: World): PilotMark[] {
  const p = world.pilot, me = ours(world), coast = world.coast;
  if (!p || !coast) return [];
  const eye = { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") };
  return p.notes.flatMap((n): PilotMark[] => {
    if (n.kind !== "rock" || n.at.length !== 1) return [];
    const at = worldPoint(world, n.at[0]!), above = -(n.least ?? 0) - tideHeight(world, world.t, at);
    const off = Maths.hypot(at.x - eye.x, at.y - eye.y);
    const breaks = Math.abs(above) < 2 * world.sea.waveHeight && world.sea.waveHeight >= BREAKS_SEA && off <= BREAKS_HEARD;
    const shows = above > 0 && seeingFrom(world, eye, { id: n.id, ...at, height: above }).hull > 0;
    return shows ? [{ id: n.id, ...at }] : breaks ? [{ id: n.id, ...at, breaks }] : [];
  });
}
