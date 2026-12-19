/**
 * The glass study's plot (T118, the user's UAT and interview, 2026-12-19: "like a mini part of the chart view so you
 * can see visualize interception points"): a small dial, bow up as the wind dial is (wind.ts), with how she and we
 * stand when a study of her comes in. Both ships with course arrows scaled by speed; the point where we come nearest
 * on present courses, with its range and time; and a dashed line on the course to meet her at our present speed,
 * with its time, or none if she cannot be met or we have under `MEET_LEAST_KN` of way.
 *
 * From the captain's knowledge only, never the truth: her course and speed as the glass made them out (the study),
 * her bearing as the eye sees her and her range as the deck judges it, ours by the compass and the log. The sums are
 * src/core/relative.ts's (`closestApproach`, `interceptTime`). Pure, so tested in test/deck/plot.test.ts; `main.ts`
 * draws it.
 */
import { compassName } from "../../../src/core/angles.ts";
import { closestApproach, interceptTime, type Moving } from "../../../src/core/relative.ts";
import { dialPoint, onDial } from "./wind.ts";

const RAD = Math.PI / 180, KNOT = 1852 / 3600, CABLE = 185.2;
/** How far ahead the nearest is looked for (s): two hours. */
export const HORIZON_S = 7200;
/** She is lying still under this (kn), as the study's words say it. */
const STILL_KN = 0.25;
/**
 * Under this of our own way (kn) the plot gives no course to meet her (T127, the agent's UAT: hove to at half a knot it
 * said "meet her steering NE in 7 h", true at that speed and no use to a captain who would make sail to meet her).
 */
export const MEET_LEAST_KN = 1.5;
/** The plot's points stand within this share of the dial's radius; the longer arrow is this share of it. */
const FIT = 0.9, ARROW = 0.38;

/** What the captain knows: our heading (deg) and speed (kn); her bearing (deg true), judged range (nm), course (deg) and speed (kn). */
export interface PlotInput { ourHeading: number; ourKn: number; bearing: number; rangeNm: number; herCourse: number; herKn: number }
/** A point on the dial from its centre, in the picture's axes (x right, y down), bow up. */
export interface DialPt { x: number; y: number }

export interface Plot {
  /** Her place now; we are at the centre. */
  her: DialPt;
  /** The tips of the course arrows from each ship's place, scaled by speed (the faster `ARROW` of the radius); null when lying still. */
  ourArrow: DialPt | null;
  herArrow: DialPt | null;
  still: boolean;
  /** Where each will be when nearest, how far apart (m) and in how long (min; 0 when opening already). */
  nearest: { us: DialPt; her: DialPt; metres: number; minutes: number };
  /** The course to meet her at our present speed (deg true), in how long (min), and the meeting's place; null if she cannot be met. */
  meet: { course: number; minutes: number; at: DialPt } | null;
  /** The words beside it: "nearest 4 cables in 12 min", "meet her steering N by E in 25 min". */
  words: string[];
}

/** A distance as the deck says it: cables under a mile, miles to the half beyond. */
export function distanceWords(m: number): string {
  const cables = Math.round(m / CABLE);
  if (cables < 1) return "under a cable";
  if (cables < 10) return cables === 1 ? "1 cable" : `${cables} cables`;
  const h = Math.round((m / 1852) * 2) / 2, whole = Math.floor(h);
  return h === 1 ? "1 mile" : `${h === whole ? whole : `${whole}½`} miles`;
}

/** "12 min", "1 h 20 min". */
function minutesWords(min: number): string {
  const m = Math.round(min + 1e-6); // 7.5 is 8, not 7.4999...
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`;
}

/** Velocity over the ground (m/s east, north) of a course and speed. */
const velocity = (course: number, kn: number) => ({ east: Math.sin(course * RAD) * kn * KNOT, north: Math.cos(course * RAD) * kn * KNOT });

/** The plot of a study on a dial of radius `r`. */
export function studyPlot(k: PlotInput, r: number): Plot {
  const range = k.rangeNm * 1852, still = k.herKn < STILL_KN;
  const ours = velocity(k.ourHeading, k.ourKn), hers = still ? { east: 0, north: 0 } : velocity(k.herCourse, k.herKn);
  const us: Moving = { x: 0, y: 0, ...ours };
  const her: Moving = { x: Math.sin(k.bearing * RAD) * range, y: Math.cos(k.bearing * RAD) * range, ...hers };
  const near = closestApproach(us, her, HORIZON_S);
  const usAt = { x: ours.east * near.t, y: ours.north * near.t }, herAt = { x: her.x + hers.east * near.t, y: her.y + hers.north * near.t };
  const noWay = k.ourKn < MEET_LEAST_KN;
  const meetT = noWay ? null : interceptTime(her, hers, k.ourKn * KNOT);
  const meetAt = meetT === null ? null : { x: her.x + hers.east * meetT, y: her.y + hers.north * meetT };

  // The scale: her and the nearest places inside the dial.
  const far = Math.max(range, Math.hypot(usAt.x, usAt.y), Math.hypot(herAt.x, herAt.y), 1);
  const scale = (FIT * r) / far;
  /** A place (m east, m north of us) on the dial, bow up. */
  const at = (p: { x: number; y: number }): DialPt => {
    const d = Math.hypot(p.x, p.y);
    return d === 0 ? { x: 0, y: 0 } : dialPoint(onDial(Math.atan2(p.x, p.y) / RAD, k.ourHeading), d * scale);
  };
  // The arrows: each by its speed against the faster's, along its course.
  const fastest = Math.max(k.ourKn, still ? 0 : k.herKn, STILL_KN), arrow = (course: number, kn: number, from: DialPt): DialPt => {
    const a = dialPoint(onDial(course, k.ourHeading), (ARROW * r * kn) / fastest);
    return { x: from.x + a.x, y: from.y + a.y };
  };
  const herPt = at(her);
  const meet = meetT === null || meetAt === null ? null : { course: ((Math.atan2(meetAt.x, meetAt.y) / RAD) + 360) % 360, minutes: meetT / 60, at: at(meetAt) };
  const minutes = near.t / 60;
  const words = [
    near.t === 0 ? `opening, ${distanceWords(near.distance)} now`
      : near.t >= HORIZON_S ? `still closing in ${minutesWords(minutes)}: ${distanceWords(near.distance)}`
        : `nearest ${distanceWords(near.distance)} in ${minutesWords(minutes)}`,
    noWay ? "(we have no way on to meet her)"
      : meet ? `meet her steering ${compassName(meet.course)} in ${minutesWords(meet.minutes)}` : `not to be met at ${Math.round(k.ourKn * 2) / 2} kn`,
  ];
  return {
    her: herPt,
    ourArrow: k.ourKn >= STILL_KN ? arrow(k.ourHeading, k.ourKn, { x: 0, y: 0 }) : null,
    herArrow: still ? null : arrow(k.herCourse, k.herKn, herPt),
    still,
    nearest: { us: at(usAt), her: at(herAt), metres: near.distance, minutes },
    meet,
    words,
  };
}
