/**
 * The road home with the news (docs/design/level-3-the-news.md): a passage of a day or two carried out in hours, by a vessel's own sailing in the wind that there
 * is at each hour; the ports where it may end; and the road and the telegraph from there to London. Pure, and it says nothing of which way is the best.
 * Hours are counted from midnight before the 17th of December 1796.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { landAt } from "../coast/channel-land.ts";
import type { LatLon } from "../core/geo.ts";
import { heads, speedAt, type Sailing } from "../core/passage.ts";

const RAD = Math.PI / 180;

/** The wind in the western Channel: from when, where from (deg true), and its strength (kn). */
export interface Blow { at: number; from: number; kn: number; /** So thick that no telegraph could be read. */ haze?: true }
/**
 * The week's wind. To eight on the morning of the 19th it departs from the record by the user's leave: two days of a north wind. After that it is the record's own
 * (the-brest-fleet-1796.md, 4), as near as its witnesses agree: Tone's calm on the morning of the 19th, and then a wind "right in our teeth" as they steered north;
 * Colpoys on the 20th with almost a gale from the south-west, and haze; easterly and fine on the 21st; a fresh easterly on the 22nd, and that night a heavy gale
 * from the eastward with snow, blowing hard on the 23rd. The strengths in knots are ESTIMATES.
 */
export const WEEK: readonly Blow[] = [
  { at: 0, from: 0, kn: 16 }, { at: 56, from: 0, kn: 5 }, { at: 60, from: 0, kn: 12 }, { at: 72, from: 225, kn: 18, haze: true }, { at: 84, from: 225, kn: 28, haze: true }, { at: 96, from: 90, kn: 14 }, { at: 120, from: 90, kn: 20 }, { at: 140, from: 90, kn: 36 }, { at: 168, from: 90, kn: 24 },
];
export const windAt = (t: number, week: readonly Blow[] = WEEK): Blow => week.filter((b) => b.at <= t).at(-1) ?? week[0]!;

/** How a vessel sails in a wind of so many knots. */
export type SailsIn = (kn: number) => Sailing;

/** A thing on the way: she went about, or the wind did; or it was noon, or midnight. */
export interface OnTheWay { t: number; at: LatLon; what: "about" | "wind" | "noon" | "midnight"; wind: Blow }
export interface Road { arrives: number; at: LatLon; miles: number; about: number; log: OnTheWay[]; track: LatLon[] }

/** No board is longer than this (miles), as the chart's Passage tool lays them; and how near the land she goes about. */
const BOARD_MOST = 30, OFF_LAND = 3;
/** Hours to a step. */
const STEP = 0.1;
/** Past this she has been so long about it that it is no passage. */
const LONGEST = 20 * 24;

const go = (p: LatLon, bearing: number, miles: number): LatLon => {
  const lat = p.lat + (miles * Maths.cos(bearing * RAD)) / 60;
  return { lat, lon: p.lon + (miles * Maths.sin(bearing * RAD)) / (60 * Maths.cos(((p.lat + lat) / 2) * RAD)) };
};
export function between(a: LatLon, b: LatLon): { miles: number; bearing: number } {
  const n = (b.lat - a.lat) * 60, e = (b.lon - a.lon) * 60 * Maths.cos(((a.lat + b.lat) / 2) * RAD);
  return { miles: Maths.hypot(n, e), bearing: norm360(Maths.atan2(e, n) / RAD) };
}

/** The middle of Jersey. */
const ROUND: LatLon = { lat: 49.21, lon: -2.13 };

/** The first land that a passage runs over, if it does; the last few miles into the place where it ends, and out of the one where it begins, are left to the master. */
export function overLand(points: readonly LatLon[]): string | null {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!, b = points[i]!, { miles, bearing } = between(a, b);
    for (let d = 0; d <= miles; d += 0.5) {
      const p = go(a, bearing, d), land = landAt(p);
      // Between Gorey and St Helier the master takes her round the island, by whichever end serves.
      if (land === "Jersey" && [points[0]!, points.at(-1)!].some((x) => between(x, ROUND).miles < 10)) continue;
      if (land && between(p, points[0]!).miles > OFF_LAND && between(p, points.at(-1)!).miles > OFF_LAND) return land;
    }
  }
  return null;
}

/** A passage carried out: from where she lies, by each place in turn. She sails the course where she can lie it, and beats to it where she cannot. */
export function carryOut(sails: SailsIn, from: LatLon, points: readonly LatLon[], t0: number, week: readonly Blow[] = WEEK): Road {
  const known = new Map<number, Sailing>(), of = (kn: number) => { let s = known.get(kn); if (!s) known.set(kn, (s = sails(kn))); return s; };
  const log: OnTheWay[] = [], track: LatLon[] = [from], end = points.at(-1)!;
  let t = t0, at = from, miles = 0, about = 0, tack: 1 | -1 | 0 = 0, board = 0, wind = windAt(t, week);
  for (const to of points) {
    tack = 0;
    for (;;) {
      const w = windAt(t, week);
      if (w !== wind) { log.push({ t, at, what: "wind", wind: w }); wind = w; }
      const left = between(at, to);
      if (left.miles < 1e-6 || t - t0 > LONGEST) break;
      const s = of(w.kn), off = norm180(left.bearing - w.from), angle = Math.abs(off);
      let bearing = left.bearing, kn = 0, run = left.miles;
      if (angle >= s.made - 1e-6) { kn = speedAt(s, heads(s, angle)); tack = 0; board = 0; }
      else {
        kn = speedAt(s, s.lies);
        const course = (side: 1 | -1) => norm360(w.from + side * s.made), near = between(at, end).miles < 2 * OFF_LAND;
        const shut = (side: 1 | -1) => !near && !!landAt(go(at, course(side), OFF_LAND));
        const was: 1 | -1 | 0 = tack;
        // The longer board first; then about when it has been long enough, or the land is ahead.
        if (!tack) tack = off >= 0 ? 1 : -1;
        else if (board >= BOARD_MOST) tack = tack === 1 ? -1 : 1;
        if (shut(tack) && !shut(tack === 1 ? -1 : 1)) tack = tack === 1 ? -1 : 1;
        if (was && was !== tack) { about++; board = 0; log.push({ t, at, what: "about", wind: w }); track.push(at); }
        bearing = course(tack);
        // To where she can lie it on the other tack, and no farther.
        const other = Maths.sin((s.made + side(off, tack)) * RAD), all = Maths.sin(2 * s.made * RAD);
        run = all > 1e-6 && other > 0 ? Math.max((left.miles * other) / all, 1e-4) : BOARD_MOST;
      }
      const d = Math.min(run, kn * STEP), began: number = t;
      if (kn > 0) { at = d >= left.miles - 1e-9 && bearing === left.bearing ? to : go(at, bearing, d); miles += d; board += d; t += d / kn; } else t += STEP;
      const bell = Math.floor(t / 12);
      if (bell > Math.floor(began / 12)) log.push({ t: bell * 12, at, what: bell % 2 ? "noon" : "midnight", wind: w });
    }
    track.push(at);
  }
  return { arrives: t, at, miles, about, log, track };
}
/** How far the place lies from the wind, counted toward the side she is standing to. */
const side = (off: number, tack: 1 | -1): number => off * tack;

export type PortId = "falmouth" | "fowey" | "plymouth" | "dartmouth" | "exmouth" | "weymouth" | "poole" | "portsmouth" | "jersey";
export interface Port extends LatLon { id: PortId; name: string; /** So near its mark (miles) a passage is taken to end there. */ near: number; /** Hours by the road to London, at Lapenotiere's pace from Falmouth in 1805: 271 miles in under thirty-eight hours. None from an island. ESTIMATES. */ road?: number }
/** The ports where a passage may end. Jersey is St Helier, or the road at Gorey on the other side of it. */
export const PORTS: readonly Port[] = [
  { id: "falmouth", name: "Falmouth", lat: 50.13, lon: -5.03, near: 5, road: 38 },
  { id: "fowey", name: "Fowey", lat: 50.32, lon: -4.64, near: 4, road: 33 },
  { id: "plymouth", name: "Plymouth", lat: 50.33, lon: -4.15, near: 6, road: 30 },
  { id: "dartmouth", name: "Dartmouth", lat: 50.335, lon: -3.56, near: 4, road: 28 },
  { id: "exmouth", name: "Exmouth", lat: 50.6, lon: -3.42, near: 5, road: 24 },
  { id: "weymouth", name: "Weymouth", lat: 50.6, lon: -2.43, near: 5, road: 18 },
  { id: "poole", name: "Poole", lat: 50.68, lon: -1.95, near: 5, road: 15 },
  { id: "portsmouth", name: "Portsmouth", lat: 50.76, lon: -1.1, near: 7, road: 10 },
  { id: "jersey", name: "Jersey", lat: 49.19, lon: -2.06, near: 8 },
];
export const portAt = (p: LatLon): Port | null => PORTS.find((q) => between(p, q).miles <= q.near) ?? null;
export const portOf = (id: PortId): Port => PORTS.find((p) => p.id === id)!;
/** A French harbour lies so near (miles) to where a passage ends, by name. */
export const FRENCH: readonly (LatLon & { name: string })[] = [
  { name: "Brest", lat: 48.36, lon: -4.55 }, { name: "Morlaix", lat: 48.66, lon: -3.88 }, { name: "St. Malo", lat: 48.65, lon: -2.03 }, { name: "Cherbourg", lat: 49.66, lon: -1.62 }, { name: "Granville", lat: 48.835, lon: -1.61 },
];
export const frenchAt = (p: LatLon): string | null => FRENCH.find((f) => between(p, f).miles <= 4)?.name ?? null;

/** The telegraph at Portsmouth: the hours of daylight in which it can be read in December, and how long a message takes (h). It was built "by the end of 1796" and no day was found. */
export const TELEGRAPH = { from: 8, to: 16, takes: 0.25 } as const;
/** How news that is landed at a port at an hour goes up to London, and when it is there. `clear(day)`: whether the telegraph can be read that day. */
export function toLondon(port: PortId, t: number, clear: (day: number) => boolean): { at: number; by: "chaise" | "telegraph" } | null {
  const { road } = portOf(port);
  if (road === undefined) return null;
  const chaise = { at: t + road, by: "chaise" as const };
  if (port !== "portsmouth") return chaise;
  // At once, or as soon as it is light: whichever comes sooner, that or the chaise.
  for (let day = Math.floor(t / 24); day <= Math.floor(t / 24) + 1; day++) {
    const from = Math.max(t, day * 24 + TELEGRAPH.from);
    if (from <= day * 24 + TELEGRAPH.to && clear(day)) { const at = from + TELEGRAPH.takes; return at < chaise.at ? { at, by: "telegraph" } : chaise; }
  }
  return chaise;
}
