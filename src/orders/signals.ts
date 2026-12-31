/**
 * Flag signals (docs/design/the-boat-ahead.md, model 6; docs/references/signals.md, section 7).
 *
 * - **The signal book** is the game's own, in the period's form: numbered signals made with
 *   numeral flags (the ten designs of 1799), a substitute that repeats the flag above it, a
 *   preparative flag flown above a signal as the warning and hauled down as the order to carry it
 *   out, an answering pendant, the cutter's own pendant and the weft that recalls her.
 * - **A hoist** is flags at one place in a vessel. It takes the hands some seconds to bend the
 *   flags on and send them up; until then nothing flies. Every vessel keeps her own hoists.
 *
 * - **Seeing and reading.** A flag is noticed when its hoist fills 2 minutes of arc at the eye and
 *   read at 8; a glass multiplies both ranges. It streams down its vessel's apparent wind, and seen
 *   within 20 degrees of edge-on it cannot be read at all (`legible`, which gives the reason).
 *
 * Who looks, and when, is the lookout's and the signal midshipman's affair (midshipman.ts).
 */
import * as Maths from "../core/maths.ts";
import type { PrizeStep } from "./prizes.ts";
import { clearEquivalent, vesselTarget } from "./clarity.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { norm180 } from "../core/angles.ts";
import type { Hand } from "../core/marks.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { currentWind } from "../weather/wind.ts";
import { rngOf, type Vessel, type World } from "./world.ts";
import { streamAt } from "../coast/streams.ts";

export type FlagId =
  | "n0" | "n1" | "n2" | "n3" | "n4" | "n5" | "n6" | "n7" | "n8" | "n9"
  | "substitute" | "preparative" | "answering" | "interrogative" | "annul" | "cutter-pendant" | "weft"
  // For the prizes (signalling-prizes.md, PS2): their pendants, the Rendezvous flag (all prizes), the compass
  // quarter flags, the "number only" pendant, and the British jack a prize answers with.
  | "pendant-1" | "pendant-2" | "pendant-3" | "pendant-4" | "pendant-5" | "pendant-6"
  | "rendezvous" | "compass-n" | "compass-e" | "compass-s" | "compass-w" | "number-pendant" | "jack"
  // A boat's signal of distress (T44): her ensign hoisted union down (docs/references/ships-boats.md).
  | "ensign-union-down";

/** A flag as the god view draws it: its colours, and how they are laid out. */
export interface FlagDesign {
  name: string;
  colors: string[];
  /** How the colours are arranged; "plain" when there is one. */
  pattern: "plain" | "cross" | "vertical-stripe" | "border" | "quartered" | "diagonal" | "saltire" | "vertical-halves" | "horizontal-stripes" | "centre" | "stopped" | "ensign-inverted";
  /** A pendant: long and tapering, not a square flag. */
  pendant?: true;
}

/** The flags (signals.md, section 7): the 1799 numerals, and the rest as the note chose them. */
export const FLAGS: Record<FlagId, FlagDesign> = {
  n1: { name: "numeral 1", colors: ["red"], pattern: "plain" },
  n2: { name: "numeral 2", colors: ["white", "blue"], pattern: "cross" },
  n3: { name: "numeral 3", colors: ["blue", "white"], pattern: "vertical-stripe" },
  n4: { name: "numeral 4", colors: ["yellow", "black"], pattern: "border" },
  n5: { name: "numeral 5", colors: ["red", "white"], pattern: "quartered" },
  n6: { name: "numeral 6", colors: ["white", "blue"], pattern: "diagonal" },
  n7: { name: "numeral 7", colors: ["blue", "yellow"], pattern: "saltire" },
  n8: { name: "numeral 8", colors: ["yellow", "blue"], pattern: "vertical-halves" },
  n9: { name: "numeral 9", colors: ["blue", "white", "red"], pattern: "horizontal-stripes" },
  n0: { name: "numeral 0", colors: ["blue", "white"], pattern: "centre" },
  substitute: { name: "the substitute", colors: ["white"], pattern: "plain" },
  preparative: { name: "the preparative", colors: ["blue", "white"], pattern: "horizontal-stripes" },
  answering: { name: "the answering pendant", colors: ["red", "white"], pattern: "vertical-halves", pendant: true },
  interrogative: { name: "the interrogative pendant", colors: ["red", "white"], pattern: "quartered", pendant: true },
  annul: { name: "the annul", colors: ["white", "red"], pattern: "border" },
  "cutter-pendant": { name: "the cutter's pendant", colors: ["red"], pattern: "plain", pendant: true },
  weft: { name: "the weft", colors: ["red", "white", "blue"], pattern: "stopped" },
  "pendant-1": { name: "pendant one", colors: ["red"], pattern: "plain", pendant: true },
  "pendant-2": { name: "pendant two", colors: ["white", "blue"], pattern: "cross", pendant: true },
  "pendant-3": { name: "pendant three", colors: ["blue", "white"], pattern: "vertical-stripe", pendant: true },
  "pendant-4": { name: "pendant four", colors: ["yellow", "black"], pattern: "border", pendant: true },
  "pendant-5": { name: "pendant five", colors: ["red", "white"], pattern: "quartered", pendant: true },
  "pendant-6": { name: "pendant six", colors: ["white", "blue"], pattern: "diagonal", pendant: true },
  rendezvous: { name: "the Rendezvous flag", colors: ["yellow", "red"], pattern: "diagonal" },
  "compass-n": { name: "the north quarter flag", colors: ["blue", "white"], pattern: "quartered" },
  "compass-e": { name: "the east quarter flag", colors: ["red", "yellow"], pattern: "quartered" },
  "compass-s": { name: "the south quarter flag", colors: ["white", "red"], pattern: "quartered" },
  "compass-w": { name: "the west quarter flag", colors: ["yellow", "blue"], pattern: "quartered" },
  "number-pendant": { name: "the number pendant", colors: ["white", "red"], pattern: "horizontal-stripes", pendant: true },
  jack: { name: "the jack", colors: ["blue", "red", "white"], pattern: "saltire" },
  "ensign-union-down": { name: "the ensign, union down", colors: ["red", "blue"], pattern: "ensign-inverted" },
};

/** What a numbered signal means. */
export type Signal =
  | { kind: "alter-course"; hand: Hand; points: number }
  | { kind: "stand-on" }
  | { kind: "danger" }
  | { kind: "shorten-sail" }
  | { kind: "make-more-sail" }
  | { kind: "heaving-to" }
  | { kind: "course-completed" }
  /** The boat's: too much sea for her, and she is making for the ship (T42). */
  | { kind: "returning" }
  | { kind: "come-alongside" };

/** The most points of alteration one signal can order: the second flag is a numeral from 1 to this. */
export const MOST_POINTS = 8;
const FIXED: [number, Signal["kind"]][] = [
  [40, "stand-on"], [45, "danger"], [50, "shorten-sail"], [51, "make-more-sail"], [60, "heaving-to"], [70, "course-completed"], [71, "returning"], [90, "come-alongside"],
];

/** The number in the book for a signal: 2N alters course N points to starboard, 3N to larboard. */
export function numberFor(s: Signal): number {
  if (s.kind === "alter-course") {
    if (!Number.isInteger(s.points) || s.points < 1 || s.points > MOST_POINTS) throw new Error(`no signal alters course ${s.points} points`);
    return (s.hand === "starboard" ? 20 : 30) + s.points;
  }
  return FIXED.find(([, k]) => k === s.kind)![0];
}

/** What a number means, or null if the book has no such signal. */
export function signalFor(n: number): Signal | null {
  const tens = Math.floor(n / 10), units = n % 10;
  if ((tens === 2 || tens === 3) && units >= 1 && units <= MOST_POINTS) return { kind: "alter-course", hand: tens === 2 ? "starboard" : "larboard", points: units };
  const fixed = FIXED.find(([k]) => k === n);
  return fixed ? ({ kind: fixed[1] } as Signal) : null;
}

const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"];

/** A signal's meaning as the book words it. */
export function signalWords(s: Signal): string {
  switch (s.kind) {
    case "alter-course": return `alter course in succession, ${COUNT[s.points]} point${s.points === 1 ? "" : "s"} to ${s.hand}`;
    case "stand-on": return "stand on: the way is clear, follow in my wake";
    case "danger": return "danger ahead of me: keep off, and heave to";
    case "shorten-sail": return "shorten sail: you are closing me";
    case "make-more-sail": return "make more sail: you are dropping astern";
    case "heaving-to": return "I am heaving to: heave to";
    case "course-completed": return "my course is completed: prepare to hoist me in";
    case "returning": return "too much sea for the boat: I am returning to you";
    case "come-alongside": return "come alongside under my lee, to be hoisted in";
  }
}

/** The flags that make a number, top first: a figure repeated is the substitute under the flag it repeats. */
export function flagsFor(n: number): FlagId[] {
  const digits = String(n).split("");
  return digits.map((d, i) => (i > 0 && digits[i - 1] === d ? "substitute" : (`n${d}` as FlagId)));
}

/** The number a hoist of numerals makes, or null if it is not one. */
export function numberOf(flags: readonly FlagId[]): number | null {
  let digits = "";
  for (const f of flags) {
    if (f === "substitute") {
      if (!digits) return null;
      digits += digits[digits.length - 1];
    } else if (/^n\d$/.test(f)) digits += f[1];
    else return null;
  }
  return digits ? Number(digits) : null;
}

/** Where a hoist flies: a boat's one masthead; in a ship, signals at the main and the answer at the mizzen, never read as one. */
export type HoistPlace = "masthead" | "main-topgallant" | "mizzen-topgallant";
/** "private": an escort's private signal, the secret recognition signal of the day; "muddle": our flags run up to gain time against it (the-private-signal.md). */
export type HoistKind = "signal" | "answer" | "recall" | "interrogative" | "possess" | "private" | "muddle" | "prize" | "distress"
  // The commodore's signal to his consort (T71, the-escorts-together.md): "close the commodore", "take your station".
  | "consort";

export interface Hoist {
  /** Its number among this vessel's hoists, from 1. */
  serial: number;
  /** The vessel that made it. */
  vessel: string;
  kind: HoistKind;
  /** A signal's number in the book. */
  number?: number;
  /** The flags, top first, without the preparative. */
  flags: FlagId[];
  place: HoistPlace;
  /** The preparative flies above it: stand by. Hauled down (`executed`), carry it out now. */
  preparative: boolean;
  /** When the hands began to bend it on, when it is close up, when the preparative came down and when the hoist did (s). */
  ordered: number;
  up: number;
  executed?: number;
  down?: number;
  /** An answering pendant: the hoist it answers. It comes down when that hoist does. */
  answers?: { vessel: string; serial: number };
  /** A signal made again because the other vessel asked for it with the interrogative. */
  repeat?: true;
  /** Made by night, with a lantern shown toward the boat (T246): she takes it as the recall if she sees the light, for she can read no flags. */
  lantern?: true;
  /** When a gun was fired while it flew (signal-gun.ts): it draws a boat's eye to it, and a boat of ours takes a recall so (T147, 6). */
  gun?: number;
  /** "Take possession of the vessel indicated": the vessel (the-convoy-and-the-summons.md, 5). */
  indicated?: string;
  /** A recall or a possession signal: the boat it is made to (ticket T24). Only she answers it. */
  boat?: string;
  /** A ruse: the halyard fouled, the hoist jammed half-way (the-private-signal.md). */
  fouled?: boolean;
  /** A signal to prizes (signalling-prizes.md): the vessels addressed, and what it tells them. */
  to?: string[];
  steps?: PrizeStep[];
}

/** Seconds to bend on and send up: a signal in a ship and in a boat, and a pendant alone (signals.md, section 8). */
const BEND_ON = { ship: [20, 40], boat: [30, 60], pendant: [10, 20] } as const;
/** The height of a signal flag's hoist: a ship's 6 ft flags and a boat's 2 ft (m). */
export const FLAG_HEIGHT = { ship: 1.8, boat: 0.6 } as const;
/** A flag is noticed when its hoist fills this angle at the eye (minutes of arc). */
const NOTICE_ARC = 2;

/** The useful gain of a day glass on a moving deck (signals.md, section 5). */
export const GLASS = 8;

/** How far off a flag of this height (m) is noticed in clear weather (m): by eye, or with a glass of this gain. */
export function noticeRange(height: number, gain = 1): number {
  return (gain * height) / Maths.tan((NOTICE_ARC / 60) * (Math.PI / 180));
}

/**
 * A lookout sees a new hoist this long after it flies (s), and the officer with the glass has read it this
 * long after that (signals.md, section 8). In the ship they are the masthead lookout and the signal
 * midshipman; in a boat, her officer.
 */
export const NOTICE_TIME: [number, number] = [5, 20];
export const READ_TIME: [number, number] = [10, 30];

/** A flag is read when its hoist fills this angle at the eye (minutes of arc). */
const READ_ARC = 8;
/** Seen within this of edge-on (deg), a flag cannot be read at any distance. */
export const EDGE_ON = 20;

/** How far off a flag of this height (m) is read broadside on in clear weather (m): by eye, or with a glass of this gain. */
export function readRange(height: number, gain = 1): number {
  return (gain * height) / Maths.tan((READ_ARC / 60) * (Math.PI / 180));
}

/**
 * Why a hoist cannot be read: edge-on, too far, or veiled by fog (thick weather). Smoke and the dark are
 * named so that the day they exist, the report already has its words.
 */
export type Unreadable = "edge-on" | "too-far" | "thick-weather" | "smoke" | "dark";

/** How a hoist of `maker`'s stands to `viewer`'s eye: the angle of her flags to the line of sight (deg, 0 edge-on), the range and the range it could be read at (m). */
export type Legibility = { ok: boolean; why?: Unreadable; angle: number; range: number; limit: number };

/**
 * The angle (deg, 0 to 90) between the line of sight from `viewer` to `maker` and the line her flags
 * stream along. A flag streams down her apparent wind, so from dead to windward or leeward of her (as
 * she feels the wind) it is edge-on, 0; from abeam of that wind it is broadside on, 90.
 */
export function flagAngle(world: World, maker: Vessel, viewer: Vessel): number {
  const wind = currentWind(world.wind);
  const a = apparentWind(maker.ship, wind, streamAt(world, maker.ship));
  const streams = maker.ship.heading + a.awa + 180; // the way the flag points (deg true)
  const sight = (Maths.atan2(viewer.ship.x - maker.ship.x, viewer.ship.y - maker.ship.y) * 180) / Math.PI;
  const off = Math.abs(norm180(sight - streams));
  return off > 90 ? 180 - off : off;
}

/** Whether `viewer` can read a hoist of `maker`'s now, by eye or with a glass of this gain; and if not, why not. */
export function legible(world: World, maker: Vessel, viewer: Vessel, gain = 1): Legibility {
  const angle = flagAngle(world, maker, viewer);
  const range = Maths.hypot(maker.ship.x - viewer.ship.x, maker.ship.y - viewer.ship.y);
  const limit = readRange(flagHeight(maker), gain) * Maths.sin((angle * Math.PI) / 180);
  if (angle < EDGE_ON) return { ok: false, why: "edge-on", angle, range, limit: 0 };
  if (range > limit) return { ok: false, why: "too-far", angle, range, limit };
  // Near enough in clear air, but the fog between veils the flags as a greater distance would; or the night does.
  if (clearEquivalent(world, viewer, vesselTarget(maker), false) > limit) return { ok: false, why: "thick-weather", angle, range, limit };
  if (clearEquivalent(world, viewer, vesselTarget(maker)) > limit) return { ok: false, why: "dark", angle, range, limit };
  return { ok: true, angle, range, limit };
}

/** The height of this vessel's signal flags (m). */
export function flagHeight(v: Vessel): number {
  return v.cls.boat ? FLAG_HEIGHT.boat : FLAG_HEIGHT.ship;
}

/** Every hoist the vessel has made, oldest first. */
export function hoistsOf(v: Vessel): Hoist[] {
  return v.hoists ?? [];
}

/** Her hoists close up and not yet hauled down at `t`. */
export function hoistsFlying(v: Vessel, t: number): Hoist[] {
  return hoistsOf(v).filter((h) => h.up <= t && (h.down === undefined || h.down > t));
}

/**
 * The hands bend on a hoist and send it up; it flies from `up`. The time is the vessel's own chance, or
 * `dice`'s: what our ship hoists on a boat's account (her recall, the answer to her signal) is drawn from the
 * boat's dice, so that sending a boat away leaves the ship's own chance, and the weather's, as it was.
 */
export function makeHoist(world: World, v: Vessel, what: { kind: HoistKind; number?: number; preparative?: boolean; answers?: Hoist; dice?: Vessel; repeat?: boolean; indicated?: string; boat?: string; flags?: FlagId[]; to?: string[]; steps?: PrizeStep[] }): Hoist {
  const flags: FlagId[] = what.flags ? what.flags
    : what.kind === "answer" ? ["answering"]
    : what.kind === "recall" ? ["cutter-pendant", "weft"]
    : what.kind === "possess" ? ["cutter-pendant", "n8", "n0"]
    : what.kind === "interrogative" ? ["interrogative"]
    : what.kind === "distress" ? ["ensign-union-down"]
    : flagsFor(what.number!);
  const pendant = what.kind === "answer" || what.kind === "interrogative";
  const [least, most] = pendant ? BEND_ON.pendant : v.cls.boat ? BEND_ON.boat : BEND_ON.ship;
  const place: HoistPlace = v.cls.boat ? "masthead" : what.kind === "answer" || what.kind === "interrogative" ? "mizzen-topgallant" : "main-topgallant";
  const list = (v.hoists ??= []);
  const h: Hoist = {
    serial: list.length + 1, vessel: v.id, kind: what.kind, flags, place, preparative: !!what.preparative,
    ordered: world.t, up: world.t + Math.round(rngOf(world, what.dice ?? v).range(least, most)),
    ...(what.number !== undefined ? { number: what.number } : {}),
    ...(what.answers ? { answers: { vessel: what.answers.vessel, serial: what.answers.serial } } : {}),
    ...(what.to ? { to: what.to } : {}),
    ...(what.boat ? { boat: what.boat } : {}),
    ...(what.steps ? { steps: what.steps } : {}),
    ...(what.repeat ? { repeat: true as const } : {}),
    ...(what.indicated ? { indicated: what.indicated } : {}),
  };
  list.push(h);
  return h;
}

/** The preparative is hauled down, the signal left flying: carry it out now. */
export function executeHoist(world: World, h: Hoist): void {
  if (!h.preparative) return;
  h.preparative = false;
  h.executed = world.t;
}

/** The hoist is hauled down (one never sent up is taken off the halyards). */
export function haulDown(world: World, h: Hoist): void {
  if (h.down === undefined) h.down = world.t;
}

/**
 * Whether a hoist of `maker`'s is near enough to `viewer` to be noticed at all: by eye, or with a
 * glass of this gain. Fog between them counts as the distance the usual weather would veil her by
 * (`clearEquivalent`, orders/clarity.ts).
 */
export function inSight(world: World, maker: Vessel, viewer: Vessel, gain = 1): boolean {
  return clearEquivalent(world, viewer, vesselTarget(maker)) <= noticeRange(flagHeight(maker), gain);
}

/** The hoist a vessel made with this serial. */
export function hoistOf(world: World, ref: { vessel: string; serial: number }): Hoist | null {
  return hoistsOf(world.ships.find((v) => v.id === ref.vessel) ?? ({} as Vessel)).find((h) => h.serial === ref.serial) ?? null;
}

/** The answering pendant flying for this hoist, if one is. */
export function answerTo(world: World, h: Hoist): Hoist | null {
  for (const v of world.ships) {
    const a = hoistsFlying(v, world.t).find((x) => x.kind === "answer" && x.answers?.vessel === h.vessel && x.answers.serial === h.serial);
    if (a) return a;
  }
  return null;
}

/** Whether our ship has sent an answer up for this hoist (flying, going up, or since hauled down). */
export function answered(world: World, h: Hoist): boolean {
  return hoistsOf(world.ships[0]!).some((a) => a.kind === "answer" && a.answers?.vessel === h.vessel && a.answers.serial === h.serial);
}

/** The newest signal another vessel has made (flying or going up) that ours has sent no answer up for. */
export function signalToAnswer(world: World): Hoist | null {
  let newest: Hoist | null = null;
  for (const v of world.ships.slice(1)) {
    for (const h of hoistsOf(v)) {
      if (h.kind !== "signal" || h.down !== undefined || h.up > world.t || answered(world, h)) continue;
      if (!newest || h.up > newest.up) newest = h;
    }
  }
  return newest;
}

/** Our ship answers the signal flying: the answering pendant goes up. Null if there is none unanswered. */
export function answerSignal(world: World): Hoist | null {
  const h = signalToAnswer(world);
  const maker = h && world.ships.find((v) => v.id === h.vessel);
  return h && maker ? makeHoist(world, world.ships[0]!, { kind: "answer", answers: h, dice: maker }) : null;
}

/** Our interrogative is given up this long after it flew (s), if nothing has been made again. */
const INTERROGATIVE_UP = 120;

export type AnswerOrder = { ok: true } | { ok: false; why: "none" | "answered" };

/** "Answer it": the captain has the answering pendant hoisted for the signal flying, read or not. */
export function answerOrder(world: World): AnswerOrder {
  if (answerSignal(world)) return { ok: true };
  const flying = world.ships.slice(1).some((v) => hoistsFlying(v, world.t).some((h) => h.kind === "signal"));
  return { ok: false, why: flying ? "answered" : "none" };
}

export type RepeatOrder = { ok: true } | { ok: false; why: "not away" | "no signal" | "flying" };

/**
 * "Repeat": the captain asks the boat away to make her signal again. Our ship hoists the interrogative
 * pendant. What she does about it is her officer's affair (boat-officer.ts), once he has seen and read it.
 */
export function askRepeat(world: World): RepeatOrder {
  const me = world.ships[0]!;
  const boat = world.ships.slice(1).find((v) => { const o = boatOfficerOf(v); return !!o && o.duty !== "making-sail" && o.duty !== "returning" && o.duty !== "at-work"; });
  if (!boat) return { ok: false, why: "not away" };
  if (!hoistsOf(boat).some((h) => h.kind === "signal")) return { ok: false, why: "no signal" };
  if (hoistsOf(me).some((h) => h.kind === "interrogative" && h.down === undefined)) return { ok: false, why: "flying" };
  makeHoist(world, me, { kind: "interrogative", dice: boat });
  return { ok: true };
}

/**
 * The signalmen's routine, each step: an answering pendant comes down when the hoist it answers does; our
 * recall comes down once the boat's answer to it is close up and can be made out with the glass; and our
 * interrogative comes down when she has made her signal again.
 */
export function stepSignals(world: World): void {
  const me = world.ships[0]!;
  for (const v of world.ships) {
    for (const a of hoistsOf(v)) {
      if (a.kind !== "answer" || a.down !== undefined || !a.answers) continue;
      const to = hoistOf(world, a.answers);
      if (!to || (to.down !== undefined && to.down <= world.t)) haulDown(world, a);
    }
  }
  // Our interrogative comes down when a signal has been made again for it, or when it has flown long enough unheeded.
  for (const q of hoistsOf(me)) {
    if (q.kind !== "interrogative" || q.down !== undefined || q.up > world.t) continue;
    const again = world.ships.slice(1).some((v) => hoistsOf(v).some((h) => h.repeat && h.ordered >= q.up && h.up <= world.t));
    if (again || world.t - q.up >= INTERROGATIVE_UP) haulDown(world, q);
  }
  for (const r of hoistsOf(me)) {
    if ((r.kind !== "recall" && r.kind !== "possess") || r.down !== undefined || r.up > world.t) continue;
    const a = answerTo(world, r);
    const boat = a && world.ships.find((v) => v.id === a.vessel);
    if (boat && inSight(world, boat, me, GLASS)) haulDown(world, r);
  }
}

