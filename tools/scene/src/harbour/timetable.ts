/**
 * What moves in the harbour, and when (T208): every vessel's place at so many seconds since the scene began. It is a pure function of the word
 * and the seconds, so the same scene can be shown again, or taken up at any moment. Places are `a` m right of the window's line and `d` m out.
 */
import { BEARING, quay } from "./place.ts";

export type HarbourWord = "flagship-lying" | "flagship-sailing" | "quiet";
export type Kind = "flagship" | "frigate" | "pelican" | "ordinary" | "sheerhulk" | "hoy" | "boat" | "buoy" | "lighter";
export interface Sails {
  /** Each sail's canvas that is drawn, 0 (furled or in its gear) to 1 (set). */
  topsails: number; jib: number; foresail: number; spanker: number; topgallants: number;
  /** The yards' brace angle (90 square across; less, the starboard arms forward): the fore mast's, and the others'. */
  fore: number; main: number;
}
export interface Vessel { id: string; kind: Kind; a: number; d: number; heading: number; /** Through the water, m/s, ahead. */ speed: number; heel: number; going?: "oars" | "lying" | "sail"; sails?: Sails }

/** The wind: from the north, a fresh breeze off the land and small water; and the ebb, which has begun to run down the harbour. */
export const WIND = { from: 335, speed: 6.5 } as const;
export const EBB = { toward: 152, speed: 0.55 } as const;
/** Every ship at a mooring rides to the ebb with the wind near ahead. */
export const RIDING = 318;
export const LENGTH: Record<Kind, number> = { flagship: 52, frigate: 42, pelican: 28, ordinary: 47, sheerhulk: 44, hoy: 16, boat: 8.5, buoy: 2, lighter: 17 };
const RAD = Math.PI / 180;
/** The way a heading runs on the plan: right and out. */
export function along(heading: number): { a: number; d: number } { const r = (heading - BEARING) * RAD; return { a: Math.sin(r), d: Math.cos(r) }; }

type Knots = readonly (readonly [number, number])[];
/** A smooth line through a table of times and values. */
export function through(k: Knots, t: number): number {
  if (t <= k[0]![0]) return k[0]![1];
  for (let i = 1; i < k.length; i++) if (t <= k[i]![0]) {
    // A cubic with the slopes of its neighbours, held so that it never overshoots (Fritsch and Carlson).
    const [x0, y0] = k[i - 1]!, [x1, y1] = k[i]!, h = x1 - x0, s = (y1 - y0) / h, m = (j: number): number => {
      if (j <= 0 || j >= k.length - 1) return 0;
      const l = (k[j]![1] - k[j - 1]![1]) / (k[j]![0] - k[j - 1]![0]), r = (k[j + 1]![1] - k[j]![1]) / (k[j + 1]![0] - k[j]![0]);
      return l * r <= 0 ? 0 : (2 * l * r) / (l + r);
    }, u = (t - x0) / h, u2 = u * u, u3 = u2 * u;
    void s;
    return y0 * (2 * u3 - 3 * u2 + 1) + m(i - 1) * h * (u3 - 2 * u2 + u) + y1 * (3 * u2 - 2 * u3) + m(i) * h * (u3 - u2);
  }
  return k[k.length - 1]![1];
}

// ------------------------------------------------------------------ the flagship going out

/** She slips at `SLIPS`. Her fore topsail is backed, her head falls off to the westward, and she runs down the harbour with the wind aft. */
export const SLIPS = 24;
const MOORED = { a: 47, d: 432 };
const HEAD: Knots = [[0, RIDING], [SLIPS, RIDING], [60, 309], [105, 276], [150, 236], [195, 203], [235, 183], [275, 172], [330, 167], [2000, 167]];
const WAY: Knots = [[0, 0], [SLIPS, 0], [52, -0.22], [80, 0.05], [125, 0.65], [185, 1.35], [260, 1.95], [360, 2.35], [2000, 2.6]];
const track: { a: number; d: number }[] = [{ ...MOORED }];
function gone(t: number): { a: number; d: number } {
  const run = along(EBB.toward);
  for (let i = track.length; i <= Math.ceil(t) + 1 && i < 4000; i++) {
    const p = track[i - 1]!, u = i - 0.5, f = along(through(HEAD, u)), v = through(WAY, u), e = u < SLIPS ? 0 : EBB.speed * Math.min(1, (u - SLIPS) / 25);
    track.push({ a: p.a + f.a * v + run.a * e, d: p.d + f.d * v + run.d * e });
  }
  const i = Math.floor(t), p = track[i]!, q = track[i + 1]!, k = t - i;
  return { a: p.a + (q.a - p.a) * k, d: p.d + (q.d - p.d) * k };
}
/** The brace of a yard drawing on the wind so far off her bow (+ to starboard). */
export function braced(off: number): number { const w = Math.abs(off), b = w >= 165 ? 90 : 34 + (56 * Math.max(0, w - 55)) / 110; return off >= 0 ? b : 180 - b; }
function flagship(t: number): Vessel {
  const heading = through(HEAD, t), off = ((WIND.from - heading + 540) % 360) - 180, speed = through(WAY, t), p = gone(t);
  // The fore yards are braced the other way until she has cast, so that the wind on their fore side pushes her head round.
  const draw = braced(off), cast = through([[95, 0], [122, 1]], t);
  const out: Sails = {
    topsails: through([[4, 0], [22, 1]], t), jib: through([[34, 0], [46, 1], [240, 1], [262, 0]], t), foresail: through([[236, 0], [262, 1]], t), spanker: 0, topgallants: through([[300, 0], [330, 1]], t),
    fore: t < 2 ? 90 : through([[2, 90], [16, 146]], t) * (1 - cast) + draw * cast, main: through([[2, 90], [16, draw]], t),
  };
  const drawing = Math.max(0, Math.sin(Math.max(0, Math.min(180, Math.abs(off))) * RAD)) * out.topsails * through([[60, 0], [130, 1]], t);
  return { id: "flagship", kind: "flagship", ...p, heading, speed, heel: -Math.sign(off) * 2.6 * drawing, sails: out };
}

// ------------------------------------------------------------------ boats

/** A boat's round: from place to place, waiting at each; [right, out, seconds she waits there]. */
interface Round { id: string; stops: readonly (readonly [number, number, number])[]; speed: number; late: number; kind?: Kind }
const TURN = 7; // a boat rounds a corner on so many metres
function round(r: Round, t: number): Vessel {
  const n = r.stops.length, legs = r.stops.map((s, i) => { const e = r.stops[(i + 1) % n]!; return { from: s, to: e, long: Math.hypot(e[0] - s[0], e[1] - s[1]), wait: s[2] }; });
  // Way is got on and lost over some seconds at a place where she stops; a corner with no wait is only passed.
  const slow = (l: (typeof legs)[number]) => (l.wait > 0 ? 3 : 0) + (l.to[2] > 0 ? 3 : 0), time = (l: (typeof legs)[number]) => l.wait + l.long / r.speed + slow(l);
  const all = legs.reduce((s, l) => s + time(l), 0);
  let u = (((t + r.late) % all) + all) % all, k = 0;
  while (u >= time(legs[k]!) && k < n - 1) { u -= time(legs[k]!); k++; }
  const l = legs[k]!, way = (x: { from: readonly number[]; to: readonly number[] }) => Math.atan2(x.to[0]! - x.from[0]!, x.to[1]! - x.from[1]!) / RAD + BEARING;
  const go = u - l.wait, w = time(l) - l.wait, up = l.wait > 0 ? 6 : 0, down = l.to[2] > 0 ? 6 : 0;
  let s = 0, v = 0;
  if (go > 0) {
    if (go < up) { v = (r.speed * go) / up; s = (v * go) / 2; }
    else if (go > w - down) { const e = w - go; v = (r.speed * e) / Math.max(1e-6, down); s = l.long - (v * e) / 2; }
    else { v = r.speed; s = (r.speed * up) / 2 + r.speed * (go - up); }
  }
  s = Math.min(l.long, Math.max(0, s));
  // Her head comes round before a corner and is steady after it.
  const mine = way(l), prev = way(legs[(k + n - 1) % n]!), next = way(legs[(k + 1) % n]!), turn = (a: number, b: number, q: number) => a + (((b - a + 540) % 360) - 180) * q;
  const waiting = go <= 0, lying = waiting ? Math.min(1, u / Math.min(14, l.wait)) : 1;
  let heading = mine;
  if (waiting) heading = turn(prev, mine, lying * lying * (3 - 2 * lying));
  else if (l.to[2] === 0 && l.long - s < TURN) heading = turn(mine, next, 0.5 * (1 - (l.long - s) / TURN));
  else if (l.wait === 0 && s < TURN) heading = turn(prev, mine, 0.5 + (0.5 * s) / TURN);
  const c = s / Math.max(1e-6, l.long);
  return { id: r.id, kind: r.kind ?? "boat", a: l.from[0] + (l.to[0] - l.from[0]) * c, d: l.from[1] + (l.to[1] - l.from[1]) * c, heading: ((heading % 360) + 360) % 360, speed: v, heel: 0, going: v > 0.15 ? "oars" : "lying" };
}
const STAIRS = [-40, quay(-40) + 7] as const, STEPS = [106, quay(106) + 7] as const, SHIP = [MOORED.a - 14, MOORED.d - 15.4] as const, FRIGATE = [-172, 642.5] as const, BRIG = [122, 489] as const;
const BOATS: Record<HarbourWord, readonly Round[]> = {
  "flagship-lying": [
    { id: "boat-1", speed: 1.8, late: 30, stops: [[STAIRS[0], STAIRS[1], 45], [-34, 330, 0], [SHIP[0], SHIP[1], 60], [-8, 350, 0]] },
    { id: "boat-2", speed: 1.7, late: 40, stops: [[STEPS[0], STEPS[1], 60], [104, 410, 0], [BRIG[0], BRIG[1], 80], [116, 400, 0]] },
    { id: "boat-3", speed: 1.7, late: 60, stops: [[FRIGATE[0], FRIGATE[1], 50], [-120, 440, 0], [STAIRS[0] - 34, quay(-74) + 8, 60], [-150, 430, 0]] },
  ],
  // The boats keep out of her way.
  "flagship-sailing": [
    { id: "boat-1", speed: 1.6, late: 12, stops: [[STAIRS[0], STAIRS[1], 40], [-90, 300, 0], [-170, 296, 60], [-100, 280, 0]] },
    { id: "boat-2", speed: 1.7, late: 40, stops: [[STEPS[0] + 6, STEPS[1], 60], [108, 420, 0], [BRIG[0], BRIG[1], 90], [118, 405, 0]] },
  ],
  quiet: [
    { id: "boat-1", speed: 1.6, late: 80, stops: [[STAIRS[0], STAIRS[1], 90], [-100, 430, 0], [FRIGATE[0], FRIGATE[1], 160], [-130, 430, 0]] },
    { id: "boat-2", speed: 1.7, late: 20, stops: [[STEPS[0], STEPS[1], 120], [30, 560, 0], [-2, 868, 100], [26, 560, 0]] },
  ],
};

/** A victualling hoy running down the harbour with the wind aft, and none for some minutes after she has gone. */
function hoy(t: number, late: number): Vessel | null {
  const v = 1.5, every = 1500, u = (((t + late) % every) + every) % every, a = 640 - (v + EBB.speed) * u;
  return a < -900 ? null : { id: "hoy", kind: "hoy", a, d: 760 + 0.02 * a, heading: 166, speed: v, heel: 1, sails: { topsails: 0, jib: 1, foresail: 0, spanker: 1, topgallants: 0, fore: 90, main: 90 } };
}

/** Every vessel at `t` seconds. */
export function harbourAt(word: HarbourWord, t: number): Vessel[] {
  // They do not lie as still as the land: each swings a little to the eddies of the tide, in her own time.
  const lie = (id: string, kind: Kind, a: number, d: number, own = 0): Vessel => { const k = id.length + id.charCodeAt(id.length - 1); return { id, kind, a, d, heading: RIDING + own + 1.6 * Math.sin(t / (97 + (k % 40)) + k) + 0.7 * Math.sin(t / 31 + 2 * k), speed: 0, heel: 0.25 * Math.sin(t / 5.3 + k) }; };
  const out: Vessel[] = [
    lie("pelican", "pelican", 132, 506), lie("frigate", "frigate", -165, 656, 1),
    lie("ordinary-1", "ordinary", -98, 868, -1), lie("ordinary-2", "ordinary", 214, 900, 1), lie("ordinary-3", "ordinary", -2, 890, 0),
    { id: "sheerhulk", kind: "sheerhulk", a: 152, d: quay(152) + 13, heading: 345, speed: 0, heel: 0 },
    { id: "lighter", kind: "lighter", a: -14, d: quay(-14) + 6, heading: 345, speed: 0, heel: 0 },
    { id: "buoy", kind: "buoy", a: MOORED.a + 37, d: MOORED.d + 19, heading: 0, speed: 0, heel: 0 }, { id: "buoy-2", kind: "buoy", a: -230, d: 480, heading: 0, speed: 0, heel: 0 },
  ];
  if (word === "flagship-lying") out.push(lie("flagship", "flagship", MOORED.a, MOORED.d));
  if (word === "flagship-sailing" && t < 1100) out.push(flagship(t));
  for (const r of BOATS[word]) out.push(round(r, t));
  const h = hoy(t, word === "flagship-sailing" ? 1180 : word === "quiet" ? 330 : 240);
  if (h) out.push(h);
  return out;
}

// ------------------------------------------------------------------ what is heard

export type Heard = "hail" | "pipe" | "bell" | "gun" | "capstan" | "canvas";
export interface Sounding { at: number; kind: Heard; /** Strokes of a bell. */ strokes?: number; /** How far off (m). */ far: number }
/** What is heard in the harbour from `from` to `to` seconds, the scene having begun at `hour`. Times and kinds only: the page makes the sounds. */
export function sounds(word: HarbourWord, from: number, to: number, hour: number): Sounding[] {
  const all: Sounding[] = [];
  if (word === "flagship-sailing") all.push({ at: 3, kind: "pipe", far: 432 }, { at: 9, kind: "capstan", far: 432 }, { at: 21, kind: "hail", far: 432 }, { at: 24, kind: "canvas", far: 432 }, { at: 98, kind: "hail", far: 450 }, { at: 238, kind: "pipe", far: 540 });
  for (let i = 0; i < 40; i++) { const at = 47 + 151 * i + 37 * Math.sin(i * 2.4); if (at >= from && at < to) all.push({ at, kind: "hail", far: 560 + 60 * (i % 4) }); }
  // Ships strike the bell each half hour: one stroke at the first of a watch, eight at the last.
  for (let h = Math.floor(hour * 2) / 2; h < hour + to / 3600 + 0.5; h += 0.5) {
    const at = (h - hour) * 3600; if (at < 0) continue;
    const half = Math.round(h * 2) % 8 || 8, dog = h > 18 && h <= 20 ? (Math.round((h - 18) * 2) === 4 ? 8 : Math.round((h - 18) * 2)) : half;
    all.push({ at, kind: "bell", strokes: dog, far: 506 }, { at: at + 4.5, kind: "bell", strokes: dog, far: 656 });
  }
  // The flagship, or the frigate when she has gone, fires a gun as the sun sets and the colours come down.
  const gun = (SUNSET - hour) * 3600; all.push({ at: gun, kind: "gun", far: word === "flagship-lying" ? 432 : 656 });
  return all.filter((s) => s.at >= from && s.at < to).sort((p, q) => p.at - q.at);
}
/** By the town's clock. */
export const SUNSET = 16.77;
