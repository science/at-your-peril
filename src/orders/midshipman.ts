/**
 * The masthead lookout and the signal midshipman (docs/design/the-boat-ahead.md, G3;
 * docs/references/signals.md, sections 4 to 6).
 *
 * - **The lookout** hails a hoist a few seconds after it flies: he sees that there are flags, not
 *   what they say.
 * - **The signal midshipman** then puts his glass on it. After his reading time he has it, if it
 *   can be read from where the ship lies (`legible`): he hoists the answering pendant on his own
 *   authority and reports the signal to the captain. If it cannot be read he goes on trying while
 *   it flies, and a signal read after a failed look is reported as late.
 * - **When he cannot read her flags he tells the captain, and why** (the user's requirement,
 *   2026-12-06). These are matters raised through the officers who notice (`signalChecks`, called
 *   by officers.ts), so the rule for raising a thing again applies to them:
 *   `signal-unread`, a hoist he has looked at and cannot make out; and `signals-blind`, the ship
 *   having lain a minute where a hoist could not be read, before any is made. Each carries the
 *   reason and, where there is one, a remedy he proposes as a question. A third,
 *   `recall-unanswered`, is the same from her side: our recall has flown a minute and a half and
 *   she cannot read it from where she is.
 *
 * The routine of looking, reading and answering runs whether or not there is a captain to speak
 * to (a copy of the world sailed for par has none): only the matters for the captain need him.
 *
 * Its chance (how soon the lookout sees a hoist, how long the reading takes) is drawn from the
 * signalling vessel's dice, not the world's: a boat sent away must leave the ship's own chance
 * and the weather's exactly as they would have been (test/orders/boat-officer.test.ts).
 */
import { knownOf } from "./known.ts";
import * as Maths from "../core/maths.ts";
import { boatOfficerOf, seesLantern } from "./boat-officer.ts";
import { gunOfHimself, gunServes, UNREAD } from "./seeing-done.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE } from "../core/units.ts";
import { apparentWind } from "../sailing/apparent.ts";
import { lyingFast } from "./anchor-watch.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import {
  answered, answerTo, EDGE_ON, flagAngle, GLASS, hoistsOf, inSight, legible, makeHoist, NOTICE_TIME, READ_TIME, signalFor, signalWords,
  type Hoist, type Legibility, type Unreadable,
} from "./signals.ts";
import { trackedVessel } from "./tracked.ts";
import type { OrderSpec } from "./types.ts";
import { envOf, ours, rngOf, type GameEvent, type Vessel, type World } from "./world.ts";

/** One hoist of another vessel's, as the ship's people have had to do with it. */
export interface Sighting {
  vessel: string;
  serial: number;
  /** When the lookout will see it (it was flying and near enough from a little before). */
  noticeAt: number;
  /** When he hailed it, and when the midshipman will have had his look. */
  noticedAt?: number;
  lookAt?: number;
  /** Read, and whether only after a look that failed; and its number, read (said again if he is asked). */
  readAt?: number;
  number?: number;
  late?: boolean;
  /** He has looked and cannot read it: why, as things stand now. */
  failed?: Unreadable;
  /** Its executive has been reported. */
  executedSaid?: boolean;
  /** It has come down: nothing more to do with it. */
  done?: boolean;
}

export interface MidshipmanState {
  sightings: Sighting[];
  /** The ship lies where a hoist from this vessel could not be read, nothing of hers flying: since when, and why. */
  blind: { vessel: string; since: number; why: Unreadable } | null;
}

export function createMidshipman(): MidshipmanState {
  return { sightings: [], blind: null };
}

// NOTICE_TIME and READ_TIME are read where they are used, not copied here at load: signals.ts and this module import each other through boat-officer.ts, and a copy taken while signals.ts is still loading is undefined.
/** Our recall unanswered this long after it flew (s), he tells the captain so. */
export const RECALL_UNANSWERED = 90;
/** He warns of a blind place when the ship has lain in it this long (s). */
export const BLIND_AFTER = 60;
/** A blind hoist is clear once the flag stands five degrees past edge-on (EDGE_ON + CLEAR_MARGIN, read at use: see NOTICE_TIME above) and well inside its range. */
const CLEAR_MARGIN = 5, CLEAR_RANGE = 0.9;
/** A station he proposes must show him her flags at this angle or better (deg). */
const REMEDY_ANGLE = 30;
/** The station he proposes when none is in force (m), and how far off her wake a quarter station lies (deg): three points. */
const REMEDY_RANGE = 2 * CABLE, QUARTER = 33.75;

const nameOf = (world: World, id: string): string => trackedVessel(world, id)?.name ?? id;
const sightingOf = (m: MidshipmanState, h: Hoist) => m.sightings.find((s) => s.vessel === h.vessel && s.serial === h.serial);

/** The lookout and the midshipman, each step, after every vessel has moved. What they report. */
export function stepMidshipman(world: World): GameEvent[] {
  const me = ours(world), m = world.officers.midshipman, t = world.t;
  const said: GameEvent[] = [];
  const speak = (type: string, significance: GameEvent["significance"], data: Record<string, unknown>) => said.push({ t, type, significance, data });

  for (const s of m.sightings) if (!s.done && !world.ships.some((v) => v.id === s.vessel)) s.done = true; // she has been hoisted in

  for (const v of world.ships.slice(1)) {
    for (const h of hoistsOf(v)) {
      if (h.kind !== "signal" && h.kind !== "distress") continue;
      const flying = h.up <= t && h.down === undefined;
      let s = sightingOf(m, h);
      if (!s) {
        if (!flying || !inSight(world, v, me, GLASS)) continue;
        // A stranger's hoist (picket.ts) is not seen before she is.
        if (h.kind === "signal" && h.number === undefined && !knownOf(me, v.id)) continue;
        s = { vessel: v.id, serial: h.serial, noticeAt: t + Math.round(rngOf(world, v).range(NOTICE_TIME[0], NOTICE_TIME[1])) };
        m.sightings.push(s);
      }
      if (s.done) continue;
      if (!flying) { s.done = true; continue; }
      if (s.noticedAt === undefined) {
        if (t < s.noticeAt) continue;
        // The frigate's are told of by the first lieutenant, when he can read them (picket-friend.ts).
        if (v.id === world.picket?.frigate && world.picket.watch?.told.flags !== undefined) { s.done = true; continue; }
        // Nor are there flags to be seen in her while nobody can say what she is (the frigate at nine miles, 2027-01-01).
        if (h.kind === "signal" && h.number === undefined && knownOf(me, v.id)!.made?.rig === undefined && !knownOf(me, v.id)!.named) { s.noticeAt = t + NOTICE_TIME[1]; continue; }
        s.noticedAt = t;
        s.lookAt = t + Math.round(rngOf(world, v).range(READ_TIME[0], READ_TIME[1]));
        speak("SignalSeen", 1, { role: "lookout", vessel: v.id, name: nameOf(world, v.id) });
      }
      // A foreign hoist, not made to us and with no number in our book (picket.ts): seen, and never read or answered.
      if (h.kind === "signal" && h.number === undefined) continue;
      if (s.readAt === undefined && t >= s.lookAt!) {
        const l = legible(world, v, me, GLASS);
        if (l.ok) {
          s.readAt = t;
          s.number = h.number;
          s.late = s.failed !== undefined;
          delete s.failed;
          if (!answered(world, h)) makeHoist(world, me, { kind: "answer", answers: h, dice: v }); // unless the captain had it answered already
          // A boat's signal of distress (T44): her ensign union down, no number in the book.
          if (h.kind === "distress") { speak("DistressRead", 3, { role: "signal-midshipman", vessel: v.id, name: nameOf(world, v.id) }); continue; }
          const signal = signalFor(h.number!);
          speak("SignalRead", 2, {
            role: "signal-midshipman", vessel: v.id, name: nameOf(world, v.id), number: h.number, late: s.late, repeat: !!h.repeat,
            words: signal ? signalWords(signal) : "not in the book",
          });
        } else s.failed = l.why!;
      }
      // The executive: the preparative down. (Her course completed, it is her sails coming down, reported as that.)
      if (h.executed !== undefined && !s.executedSaid) {
        s.executedSaid = true;
        if (signalFor(h.number!)?.kind === "alter-course") {
          const st = me.crew.station, kept = st?.vessel === v.id && st.mode === "station";
          speak("SignalExecuted", 1, { role: "signal-midshipman", vessel: v.id, name: nameOf(world, v.id), read: s.readAt !== undefined, ...(kept ? { kept: true } : {}) });
        }
      }
    }
  }

  // Our recall answered: it came down this step, her answering pendant made out with the glass (signals.ts).
  for (const r of hoistsOf(me)) {
    if (r.kind !== "recall" || r.down !== t) continue;
    const a = answerTo(world, r);
    if (a) speak("RecallAnswered", 1, { role: "signal-midshipman", vessel: a.vessel, name: nameOf(world, a.vessel) });
  }

  // A blind place: a boat leading us, nothing of hers flying, and the ship where a hoist could not be read.
  // Once she is recalled her course is over, and what she might signal on it no longer matters.
  const leader = world.ships.slice(1).find((v) => { const o = boatOfficerOf(v); return o?.duty === "leading" && o.clear; });
  const flying = leader ? hoistsOf(leader).some((h) => h.kind === "signal" && h.up <= t && h.down === undefined) : false;
  const recalled = hoistsOf(me).some((h) => h.down === undefined && (h.kind === "recall" || (h.kind === "prize" && h.boat !== undefined))); // or told to do another thing
  if (!leader || flying || recalled) m.blind = null;
  else {
    const l = legible(world, leader, me, GLASS);
    if (!l.ok) {
      if (m.blind?.vessel === leader.id) m.blind.why = l.why!;
      else m.blind = { vessel: leader.id, since: t, why: l.why! };
    } else if (m.blind && l.angle >= EDGE_ON + CLEAR_MARGIN && l.range <= CLEAR_RANGE * l.limit) m.blind = null;
    else if (m.blind?.vessel !== leader.id) m.blind = null;
  }
  return said;
}

/**
 * What the signal midshipman knows of the last signal made to us, for "what was her signal?": none
 * made; one flying that he has noticed and not made out (and why, if he has looked); or the last he
 * read, with its number and when, and for an alteration whether she has hauled down the preparative.
 */
export type LastSignal =
  | { state: "none" }
  | { state: "unread"; name: string; why?: Unreadable }
  | { state: "read"; name: string; number: number; words: string; at: number; turn?: "pending" | "done" };

export function lastSignal(world: World): LastSignal {
  const seen = world.officers.midshipman.sightings.filter((s) => s.noticedAt !== undefined);
  const unread = seen.filter((s) => !s.done && s.readAt === undefined).at(-1);
  if (unread) return { state: "unread", name: nameOf(world, unread.vessel), ...(unread.failed ? { why: unread.failed } : {}) };
  const read = seen.filter((s) => s.readAt !== undefined && s.number !== undefined).sort((a, b) => a.readAt! - b.readAt!).at(-1);
  if (!read) return { state: "none" };
  const signal = signalFor(read.number!);
  const v = world.ships.find((x) => x.id === read.vessel);
  const h = v ? hoistsOf(v).find((x) => x.serial === read.serial) : undefined;
  const turn = signal?.kind !== "alter-course" ? undefined : h?.executed !== undefined || !h || h.down !== undefined ? "done" as const : "pending" as const;
  return { state: "read", name: nameOf(world, read.vessel), number: read.number!, words: signal ? signalWords(signal) : "not in the book", at: read.readAt!, ...(turn ? { turn } : {}) };
}

/** Whether her flags, edge-on to us, blow toward us (we lie down her apparent wind) or away. */
function blowsToward(world: World, maker: Vessel, viewer: Vessel): boolean {
  const env = envOf(world, maker.ship);
  const streams = maker.ship.heading + apparentWind(maker.ship, env.wind, env.current).awa + 180;
  const sight = (Maths.atan2(viewer.ship.x - maker.ship.x, viewer.ship.y - maker.ship.y) * 180) / Math.PI;
  return Math.abs(norm180(sight - streams)) < 90;
}

/**
 * What he would do about it: a station on her from which her flags could be read, as an order, and its
 * name for his question. Too far, he would close her; edge-on, he would lie astern of her if that shows
 * her flags, else out on her weather quarter, else her lee. Null: nothing to propose (the master is
 * making for such a station already, or none would serve).
 */
function remedy(world: World, v: Vessel, why: Unreadable): { proposal: OrderSpec; remedy: string } | null {
  const me = ours(world), st = me.crew.station, name = nameOf(world, v.id);
  if (lyingFast(me)) return null; // at anchor (T218: he made sail after the cutter in a gale, the anchor down)
  const on = st?.vessel === v.id && st.mode === "station" ? st.at : undefined;
  const range = on ? ("astern" in on ? on.astern : on.range) : REMEDY_RANGE;
  const station = (at: { astern: number } | { bearing: number; range: number }): OrderSpec => ({ kind: "keep-station", target: v.id, name, mode: "station", at });
  if (why === "too-far") return on ? null : { proposal: station({ astern: range }), remedy: "close" };
  if (why !== "edge-on") return null;
  const weather = norm180(envOf(world).wind.dir - v.ship.heading) >= 0 ? 1 : -1; // + the wind on her starboard side
  const tries: { bearing: number; remedy: string }[] = [
    { bearing: 180, remedy: "astern" },
    { bearing: 180 - weather * QUARTER, remedy: "windward" },
    { bearing: 180 + weather * QUARTER, remedy: "leeward" },
  ];
  for (const c of tries) {
    const a = ((v.ship.heading + c.bearing) * Math.PI) / 180;
    const there = { ship: { x: v.ship.x + range * Maths.sin(a), y: v.ship.y + range * Maths.cos(a) } } as Vessel;
    if (flagAngle(world, v, there) < REMEDY_ANGLE) continue;
    const at = c.remedy === "astern" ? { astern: range } : { bearing: norm180(c.bearing), range };
    // The master is ordered there already: the ship is not yet in her station, and there is nothing more to order.
    if (on && JSON.stringify(on) === JSON.stringify(at)) return null;
    return { proposal: station(at), remedy: c.remedy };
  }
  return null;
}

/**
 * Our signal unread by our own boat: where the ship might lie for her to read it (T147, 6). Too far: close her. Our flags
 * edge-on to her: a station on her beam or quarter from which they stand open to her, at REMEDY_ANGLE or better, judged
 * with the ship as she is now (her heading and her way give the flags' lie). Else nothing.
 */
function ourRemedy(world: World, boat: Vessel, why: Unreadable): { proposal: OrderSpec; remedy: string } | null {
  const me = ours(world), name = nameOf(world, boat.id), st = me.crew.station;
  if (lyingFast(me)) return null;
  const station = (at: { astern: number } | { bearing: number; range: number }): OrderSpec => ({ kind: "keep-station", target: boat.id, name, mode: "station", at });
  const on = st?.vessel === boat.id && st.mode === "station" ? JSON.stringify(st.at) : undefined;
  if (why === "too-far") return on ? null : { proposal: station({ astern: REMEDY_RANGE }), remedy: "close" };
  if (why !== "edge-on") return null;
  for (const bearing of [90, -90, 180 - QUARTER, 180 + QUARTER, 180]) {
    const a = ((boat.ship.heading + bearing) * Math.PI) / 180;
    const there = { ...me, ship: { ...me.ship, x: boat.ship.x + REMEDY_RANGE * Maths.sin(a), y: boat.ship.y + REMEDY_RANGE * Maths.cos(a) } } as Vessel;
    if (flagAngle(world, there, boat) < REMEDY_ANGLE) continue;
    const at = bearing === 180 ? { astern: REMEDY_RANGE } : { bearing: norm180(bearing), range: REMEDY_RANGE };
    if (on === JSON.stringify(at)) return null;
    return { proposal: station(at), remedy: bearing === 180 ? "astern" : Math.abs(norm180(bearing)) === 90 ? "abeam" : "quarter" };
  }
  return null;
}

/**
 * Our recall unread by our own boat (T147, 6, the user's choice): a gun fired with it, to windward, which she takes as the
 * recall if she can see the ship (boat-officer.ts). Not once a gun has been fired with it, nor with one already to fire,
 * nor with no gun or no powder.
 */
function gunRemedy(world: World, boat: Vessel, recall: Hoist): { proposal: OrderSpec; remedy: string } | null {
  if (!gunServes(world, boat, recall)) return null;
  // Asked under a quiet order and told no: he does not ask it again, but what else would serve (T247).
  if (world.officers.memory[gunMatter(boat, recall)] && world.officers.inquiry?.matter !== gunMatter(boat, recall)) return null;
  return { proposal: { kind: "signal-gun", to: "windward" }, remedy: "gun" };
}

const gunMatter = (boat: Vessel, h: Hoist): string => `recall-unanswered|${boat.id}#${h.serial} gun`;

/** The facts behind his words: whose flags, why they cannot be read, and what he would do. */
function matter(world: World, v: Vessel, why: Unreadable): { facts: Record<string, string>; proposal: OrderSpec | null } {
  const r = remedy(world, v, why);
  const facts: Record<string, string> = { name: nameOf(world, v.id), why, remedy: r?.remedy ?? "" };
  if (why === "edge-on") facts.toward = blowsToward(world, v, ours(world)) ? "yes" : "no";
  return { facts, proposal: r?.proposal ?? null };
}

/** The midshipman's matters for the captain, as the officers who notice see them (officers.ts puts the clocks on). */
export function signalChecks(world: World): Seen[] {
  const m = world.officers.midshipman, out: Seen[] = [];
  for (const s of m.sightings) {
    if (s.done || s.readAt !== undefined || s.failed === undefined) continue;
    const v = world.ships.find((x) => x.id === s.vessel);
    if (!v) continue;
    out.push(noticed("signal-unread", { matter: `${s.vessel}#${s.serial}`, due: world.t, ...matter(world, v, s.failed) }));
  }
  const b = m.blind, v = b && world.ships.find((x) => x.id === b.vessel);
  if (b && v) out.push(noticed("signals-blind", { matter: `${b.vessel}|${b.why}`, due: b.since + BLIND_AFTER, ...matter(world, v, b.why) }));
  // Our recall, or a signal to take possession, still flying (it comes down when she answers): if she cannot read
  // it from where she is, he says so, and why.
  const me = ours(world);
  for (const r of hoistsOf(me)) {
    if ((r.kind !== "recall" && r.kind !== "possess" && !(r.kind === "prize" && r.boat)) || r.down !== undefined || r.up > world.t) continue;
    for (const boat of world.ships.slice(1)) {
      const bo = boatOfficerOf(boat);
      // A boat coming back has no use for the recall, but reads our other signals (T45).
      if (!bo || (bo.duty === "returning" && !bo.signalled && r.kind !== "prize") || (r.boat !== undefined && r.boat !== boat.id)) continue;
      if (seesLantern(world, boat, r)) continue; // the light is enough
      if (bo.toRead === r.serial) continue; // she is coming to read it (T247)
      // A gun just fired with it, or one he fires of himself under a loud order (seeing-done.ts): nothing to ask yet (T247).
      if (me.guns?.signalGun || (r.gun !== undefined && world.t < r.gun + UNREAD) || gunOfHimself(world, boat, r)) continue;
      const why: Unreadable | null = !inSight(world, me, boat) ? "too-far" : legible(world, me, boat, GLASS).why ?? null;
      if (!why) continue; // she can read it: her answer is only a matter of seconds
      const facts: Record<string, string> = { name: nameOf(world, boat.id), why, ours: "yes", ...(r.kind === "possess" && r.indicated ? { prize: nameOf(world, r.indicated) } : {}), ...(r.kind === "prize" ? { signal: "yes" } : {}) };
      if (why === "edge-on") facts.toward = blowsToward(world, me, boat) ? "yes" : "no";
      // Where the ship might lie for her to read it (T147, 6: at seed 1 he said so once and offered nothing for 86 minutes);
      // the recall, a gun fired with it, which she takes as the recall if she can see us (the user's choice, T147, 6).
      const fix = gunRemedy(world, boat, r) ?? ourRemedy(world, boat, why);
      if (fix) facts.remedy = fix.remedy;
      if (fix?.remedy === "gun") facts.quiet = "yes"; // asked only under a quiet order
      out.push(noticed("recall-unanswered", { matter: `${boat.id}#${r.serial}${fix?.remedy === "gun" ? " gun" : ""}`, due: Math.max(r.up + RECALL_UNANSWERED, (world.officers.memory[gunMatter(boat, r)]?.at ?? -Infinity) + 60), facts, proposal: fix?.proposal ?? null }));
    }
  }
  return out;
}

/** How a hoist of another vessel's stands to our ship's glass, and what the midshipman has made of it (the god view). */
export function sightOf(world: World, v: Vessel, h: Hoist): { sight: Legibility; state: "unseen" | "seen" | "read" | "late" | "unread" } {
  const s = sightingOf(world.officers.midshipman, h);
  const state = !s || s.noticedAt === undefined ? "unseen" : s.readAt !== undefined ? (s.late ? "late" : "read") : s.failed ? "unread" : "seen";
  return { sight: legible(world, v, ours(world), GLASS), state };
}
