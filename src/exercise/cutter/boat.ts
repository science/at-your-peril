/**
 * The cutter in a surf (docs/design/the-cutter-game.md): twenty-five feet of open boat, eight oars and a steering oar, with the water pushing her about. Pure.
 *
 * Nothing here is told that a boat may broach. The water is felt at her bow and at her stern, each by its own motion and its own slope, and she is turned by the
 * difference: a crest under her stern goes on at nearly the crest's own speed while her bow is held in the still water ahead of it. If she runs with the sea she is
 * a long time so, and her steering oar, which bites by the water that goes past it, has nothing to bite on. If she is stopped, the sea is gone in a second.
 */
import * as Maths from "../../core/maths.ts";
import { G } from "../../core/units.ts";
import { depthOff, surfaceAt, type Seas, type Surface } from "./seas.ts";

export type Stroke = "back" | "oars" | "give way" | "pull hard";
export type Over = "rolled over" | "end over end" | "filled";
/** What is asked of the helm (-1 to 1: her bow to larboard, to starboard), and the set along the shore (m/s). `hands`: men in the water at her gunwales, who hold her and turn her. */
export interface Drive {
  helm: number; along: number; hands?: boolean;
  /** Men shoving her to seaward (m/s²). */
  shove?: number;
  /** A line made fast at her bow (1) or her stern (-1), and what it gives her (m/s²), to seaward and along. */
  line?: { end: 1 | -1; x: number; y: number };
}

export interface Boat {
  x: number; y: number;
  /** Over the ground (m/s): to seaward, and to the right as one looks at the land. */
  vx: number; vy: number;
  /** 0 when she points at the beach; more as her bow goes to starboard (rad). */
  heading: number; turning: number;
  /** Her heel to starboard, and her bow's rise (rad). */
  heel: number; heeling: number; pitch: number; pitching: number;
  /** Her height with the seas (m). */
  up: number; rising: number; /** The water she lay on at the last step: its height under her (m) and its slope along her (rad). */ level: number | null; trim: number;
  /** Water in her (kg), and people besides her crew. */
  water: number; passengers: number;
  stroke: Stroke; ordered: Stroke; since: number;
  /** The men's breath, 1 to 0. */
  breath: number;
  /** How long a sea has been carrying her with it (s), how fast it has had her, and whether her keel is on the sand. */
  carried: number; fastest: number; aground: boolean;
  /** Water that came in over the end that faced the last sea, and over the gunwale (kg, in all). */
  overEnd: number; overSide: number;
  over: Over | null;
}

/** The boat's figures: the size from docs/references/ships-boats.md; the rest ESTIMATE, fitted to its speeds under oars. */
export const CUTTER_BOAT = {
  length: 7.62, beam: 2.08, draught: 0.38,
  /** Bow and stern stand so far out of the water (m): a square stern is the lower. */
  bow: 0.78, stern: 0.6, side: 0.52,
  mass: 750 + 10 * 75, person: 72,
  /** The filled boat: she is awash and nothing more can be done with her (kg). */
  awash: 1900,
} as const;

/** Between her middle and the places at bow and stern where the water is felt (m). */
const ARM = 2.7;
/** What the oars give (m/s² with ten men and four passengers in her), and how long an order is in being obeyed (s). */
const PULL: Readonly<Record<Stroke, number>> = { back: -0.27, oars: 0, "give way": 0.185, "pull hard": 0.4 };
export const OBEYED_IN = 0.8;
/** Her gunwale goes under at about thirty degrees, and from there she rights the less the further she goes; past this there is no righting her (rad). */
const VANISHES = 0.92;

export function launch(x: number, y: number, heading: number): Boat {
  return {
    x, y, vx: 0, vy: 0, heading, turning: 0, heel: 0, heeling: 0, pitch: 0, pitching: 0, up: 0, rising: 0, level: null, trim: 0, water: 0, passengers: 4,
    stroke: "oars", ordered: "oars", since: 0, breath: 1, carried: 0, fastest: 0, aground: false, overEnd: 0, overSide: 0, over: null,
  };
}

export function order(b: Boat, stroke: Stroke): void {
  if (b.ordered === stroke) return;
  b.ordered = stroke; b.since = 0;
}

/** Her speed over the ground the way she points (m/s). */
export const speedAhead = (b: Boat): number => -b.vx * Maths.cos(b.heading) + b.vy * Maths.sin(b.heading);

/** The water at a place so far ahead of her middle, in her own terms. */
interface Felt { s: Surface; ahead: number; right: number; downAhead: number; downRight: number }
function feel(b: Boat, seas: Seas, ahead: number, along: number): Felt {
  const c = Maths.cos(b.heading), n = Maths.sin(b.heading), x = b.x - ahead * c, y = b.y + ahead * n, s = surfaceAt(seas, x, y);
  // Inside the break the water that has been thrown in runs out again along the bottom and between the seas: ESTIMATE.
  const out = depthOff(x) < 2 ? 0.12 : 0, wx = s.vx + out, wy = s.vy + along * Math.min(1, Math.max(0.25, depthOff(x) / 6));
  return { s, ahead: -wx * c + wy * n, right: wx * n + wy * c, downAhead: s.slopeX * c - s.slopeY * n, downRight: -s.slopeX * n - s.slopeY * c };
}

/** How fast she goes through water that goes so fast itself. */
const past = (ahead: number, water: number): number => ahead - water;
const drag = (v: number, square: number, straight: number): number => -(square * Math.abs(v) * v + straight * v);

export function stepBoat(b: Boat, seas: Seas, d: Drive, dt: number): void {
  if (b.over) return;
  b.since += dt;
  if (b.stroke !== b.ordered && b.since >= OBEYED_IN) b.stroke = b.ordered;
  const helm = Math.max(-1, Math.min(1, d.helm));
  const tire = b.stroke === "pull hard" ? -1 / 50 : b.stroke === "oars" ? 1 / 45 : 1 / 240;
  b.breath = Math.max(0, Math.min(1, b.breath + tire * dt));

  const c = Maths.cos(b.heading), n = Maths.sin(b.heading);
  const bow = feel(b, seas, ARM, d.along), mid = feel(b, seas, 0, d.along), stern = feel(b, seas, -ARM, d.along);
  const mass = CUTTER_BOAT.mass + b.passengers * CUTTER_BOAT.person, light = 1788 / (mass + b.water);
  const ahead = speedAhead(b), right = b.vx * n + b.vy * c;

  // Fore and aft: the oars, the water she is dragged through or that drags her, and the hill she stands on.
  const pull = b.stroke === "pull hard" ? PULL["give way"] + (PULL["pull hard"] - PULL["give way"]) * Math.min(1, b.breath / 0.25) : PULL[b.stroke];
  const by = past(ahead, (bow.ahead + mid.ahead + stern.ahead) / 3);
  const hill = G * ((bow.downAhead + mid.downAhead + stern.downAhead) / 3);
  let aAhead = pull * light + drag(by, by < 0 ? 0.13 : 0.09, 0.015) * light + hill;

  // Athwart, at each end by itself; the difference turns her.
  // Down a face her bow is deep and her stern is lifted out, oar and all: the deep end is held by the water and the other is not.
  const deep = Math.max(-1, Math.min(1, -b.pitch / 0.3));
  const side = (f: Felt, arm: number, held: number): number => 0.5 * (drag(right + b.turning * arm - f.right, 1.2, 0.3) * held * light + G * f.downRight * 0.8);
  const atBow = side(bow, ARM, 1 + 0.6 * deep), atStern = side(stern, -ARM, 1 - 0.6 * deep);
  let aRight = atBow + atStern;
  // Any long hull driven at an angle through the water would turn across it; her keel aft prevents it while it is in the water.
  const across = Math.max(0, past(ahead, bow.ahead)) * (right - bow.right);
  // The coxswain shifts his oar over when she backs, so that the helm is always where her bow is wanted.
  const flow = ahead - stern.ahead, bite = 1 - 0.75 * Math.max(0, deep);
  const blade = (0.075 * flow * flow + 0.06) * bite + (b.stroke === "oars" ? 0.24 : 0);
  let twist = ((atBow - atStern) * ARM) / 5 - (2 * Math.max(0, deep) * across) / 5 + helm * blade * light;

  // On the sand, between seas; men in the water hold her and walk her round.
  const under = depthOff(b.x) + mid.s.up - CUTTER_BOAT.draught - 0.0003 * b.water;
  b.aground = under < 0;
  if (b.aground || d.hands) {
    const hold = (b.aground ? (d.shove ? 0.4 : 3) : 0) + (d.hands && !d.shove ? 1.3 : 0), sp = Maths.hypot(ahead, right) || 1, stop = Math.min(hold, sp / dt);
    aAhead -= (stop * ahead) / sp; aRight -= (stop * right) / sp;
    twist = twist * (b.aground ? 0.5 : 0.75) - b.turning * (b.aground ? 2.5 : 1.5) + (d.hands ? 0.75 * helm : 0);
  }

  if (d.shove) { b.vx += d.shove * dt; }
  if (d.line) {
    b.vx += d.line.x * dt; b.vy += d.line.y * dt;
    twist += (d.line.end * ARM * (d.line.x * n + d.line.y * c)) / 5;
  }

  b.vx += (-aAhead * c + aRight * n) * dt; b.vy += (aAhead * n + aRight * c) * dt;
  b.turning += twist * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.heading += b.turning * dt;

  // Carried: the sea has her when she goes at more than three quarters of its speed on its face.
  const over = Maths.hypot(b.vx, b.vy);
  const near = nearest(b, seas), has = near !== null && over > 0.72 * near && over > 2.4;
  b.carried = has ? b.carried + dt : 0;
  b.fastest = Math.max(b.fastest, over);

  // Up and down, and her pitch: a light boat goes up with the water under her, for what checks her motion is the water, which is itself rising.
  // Not so the front of a broken sea: it is half air, and is on her before it bears her up (ESTIMATE); her heel, which trips over her own keel when the sea drives her sideways.
  const level = (bow.s.up + mid.s.up + stern.s.up) / 3, trim = Maths.atan2(bow.s.up - stern.s.up, 2 * ARM);
  const bears = b.level === null ? 0 : Math.max(0, 1 - 4 * Math.max(bow.s.broken, mid.s.broken, stern.s.broken)) / dt, lifts = bears * (level - (b.level ?? level)), tips = bears * (trim - b.trim);
  if (b.level === null) { b.up = level; b.pitch = trim; }
  b.level = level; b.trim = trim;
  b.rising += (30 * (level - b.up) + 8 * (lifts - b.rising)) * dt; b.up += b.rising * dt;
  b.pitching += (24 * (trim - b.pitch) + 7 * (tips - b.pitching)) * dt; b.pitch += b.pitching * dt;
  const slews = right - mid.right, trip = -0.38 * slews * Math.abs(slews) * (0.4 + 0.9 * mid.s.broken) * Math.min(1, Math.max(0.15, mid.s.up / 0.7));
  const list = Maths.atan(mid.downRight) + trip, free = b.water / 1500;
  const from = b.heel, righting = from * (1 - Math.min(1.4, (from / (VANISHES * (1 - 0.35 * Math.min(1, free)))) ** 2)) * (1 - 0.35 * Math.min(1, free));
  // In shoal water she lies over till her bilge is on the sand, and no further.
  const bilge = depthOff(b.x) + mid.s.up < 0.7 ? 5 * Math.sign(b.heel) * Math.max(0, Math.abs(b.heel) - 0.45) : 0;
  b.heeling += (9 * (list - righting - bilge) - 2 * b.heeling) * dt; b.heel += b.heeling * dt;

  // What comes aboard: over the end that faces the sea when it stands higher there than she has risen, and over the gunwale when she lies down to it.
  const low = 0.0002 * b.water;
  const end = (f: Felt, at: number, board: number): number => {
    const height = f.s.up * (1 + 0.38 * f.s.broken) - (b.up + Maths.sin(b.pitch) * at) - (board - low);
    return height > 0 ? 600 * height * (0.6 + Math.abs(ahead - f.ahead)) * Math.max(0.25, Math.abs(c)) : 0;
  };
  const byEnd = end(bow, ARM + 0.8, CUTTER_BOAT.bow) + end(stern, -ARM - 0.8, CUTTER_BOAT.stern);
  const leans = Math.abs(b.heel - Maths.atan(mid.downRight)), dips = (CUTTER_BOAT.beam / 2) * Maths.sin(leans) - (CUTTER_BOAT.side - low);
  const comes = Math.abs(n) * mid.s.broken * Math.max(0, mid.s.up * 1.3 - b.up - (CUTTER_BOAT.side - low) * 0.6);
  const bySide = 1500 * Math.max(0, dips) + 2600 * comes;
  b.overEnd += byEnd * dt; b.overSide += bySide * dt;
  b.water += (byEnd + bySide) * dt;
  // Two of the passengers and the bowman bail with what there is; the crew alone, one man.
  b.water = Math.max(0, b.water - Math.min(b.water, (b.passengers >= 2 ? 3.2 : 1.6) * dt));

  if (Math.abs(b.heel) > VANISHES + 0.25) b.over = "rolled over";
  else if (b.carried > 0.6 && b.pitch < -0.42 && bow.s.up - (b.up + Maths.sin(b.pitch) * (ARM + 0.8)) > 0.62) b.over = "end over end";
  else if (b.water > CUTTER_BOAT.awash) b.over = "filled";
}

/** The speed of the sea that has its face under her, if one has (m/s). */
function nearest(b: Boat, seas: Seas): number | null {
  for (const c of seas.crests) if (c.x - b.x > -3 && c.x - b.x < 9 && c.height > 0.25) return c.speed;
  return null;
}
