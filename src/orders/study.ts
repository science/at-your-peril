/**
 * Studying a ship through the glass (the-captains-view.md, "Studying a ship through the glass"; the user's UAT of
 * the first command, 2026-12-17). The captain holds a vessel in the middle of his glass; the page asks the game to
 * study her (`study <id>`, a game control kept in the command log). The engine answers into what the ship knows of
 * her (`Known.studied`): her course and speed, better than the watch's figure by eye, and her sails by name; held
 * longer, her harm as our deck can see it. The figures carry errors drawn once from the world's `Rng` when the
 * study is made, larger the further off she is and the poorer the light, and half as large again if the glass was
 * not steadied. Nothing is drawn until a study is made.
 *
 * The study is dropped when she changes: course by more than a point, speed by more than a knot, her sails, a mast
 * lost or her colours struck; or after `STUDY_KEPT_S` of game time. The page keeps it 30 s of real time at most.
 */
import * as Maths from "../core/maths.ts";
import { angleDiff, norm360, POINT } from "../core/angles.ts";
import { NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { streamAt } from "../coast/streams.ts";
import { isSet, presetSet } from "../ship/ship.ts";
import { postOf, seesOut } from "./cabin.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import { isOurBoat } from "./boats.ts";
import { DETAIL_RANGE, herHarm, type HarmSeen } from "./seen.ts";
import { canMakeOut, judgeHer } from "./stages.ts";
import { studyLooks } from "./character.ts";
import type { Ruling } from "./rulings.ts";
import { ours, type Vessel, type World } from "./world.ts";
import { nameReadable } from "./stern.ts";

/** Her sails are named within this (m; ESTIMATE: as the officers make out a sail shot away, `DETAIL_RANGE` in seen.ts, written out
 * here because known.ts, which imports this module, is itself imported by seen.ts: the constant may not be ready yet). */
export const SAILS_RANGE = 2 * NAUTICAL_MILE;
/** The study is kept at most this long in game time (s), whatever she does. */
export const STUDY_KEPT_S = 600;
/** The spreads (one standard deviation) of the course (deg) and speed (kn): at hand, and added for each mile off. */
export const COURSE_SD = { base: 1.5, perMile: 2 };
export const SPEED_SD = { base: 0.1, perMile: 0.2 };
/** Unsteadied, the spreads are this much larger. */
export const UNSTEADY = 1.5;
/** Seen dimly (haze, fog, dusk), the spreads grow: twice as large as she fades to nothing. */
const DIM = 1;

/** What she was doing when studied: the study is dropped when this changes. */
interface StudyBase { heading: number; speedKn: number; set: string; masts: number; struck: boolean }

export interface Study {
  t: number;
  /** Her course over the ground (deg true) and speed (kn), as made out: errors included. */
  course: number;
  speedKn: number;
  /** Her sails: a plan's name ("topsails"), "n sails set", with ", some yards aback"; null when too far to make out. */
  sails: string | null;
  /** Her harm, once held on her long enough: undefined until then; null when she has not been in action. */
  harm?: HarmSeen | null;
  /**
   * What the captain makes of a strange sail through his own glass (T133): her character, likely class and, within
   * four miles, her build, as a supposition; undefined for one known by name or whose ports are counted.
   */
  looks?: string;
  base: StudyBase;
}

export type StudyResult = { ok: true; study: Study; harmTooFar?: true; /** Her name read on her stern by this study (T156). */ nameRead?: true } | { ok: false; why: "below" | "unknown" | "not-in-sight" | "own-boat" };

/** Her true way over the ground (deg, kn). */
function wayOf(world: World, her: Vessel): { course: number; speedKn: number } {
  const g = groundVelocity(her.ship, streamAt(world, her.ship)), kn = toKnots(Maths.hypot(g.east, g.north));
  return { course: kn < 0.3 ? norm360(her.ship.heading) : norm360((Maths.atan2(g.east, g.north) * 180) / Math.PI), speedKn: kn };
}

function mastsLost(her: Vessel): number {
  return new Set(((her.rulings?.log ?? []) as Ruling[]).filter((x) => x.kind === "mast" && x.away && x.mast).map((x) => x.mast)).size;
}

function struck(world: World, her: Vessel): boolean {
  const state = world.convoy?.vessels.find((x) => x.id === her.id)?.state;
  return !!her.rulings?.beaten || state === "struck" || state === "taken";
}

function setNow(her: Vessel): string {
  return her.cls.sails.filter((s) => isSet(her.ship.sails[s.id]!)).map((s) => s.id).sort().join(",");
}

function baseOf(world: World, her: Vessel): StudyBase {
  return { heading: her.ship.heading, speedKn: wayOf(world, her).speedKn, set: setNow(her), masts: mastsLost(her), struck: struck(world, her) };
}

/** Her sails in words. */
export function sailWords(her: Vessel): string {
  const plan = presetSet(her.ship, her.cls);
  const n = her.cls.sails.filter((s) => isSet(her.ship.sails[s.id]!)).length;
  const words = plan ?? (n === 0 ? "bare poles" : `${n} sail${n === 1 ? "" : "s"} set`);
  const aback = Object.values(her.ship.trim).some((t) => t.mode === "aback");
  return aback ? `${words}, some yards aback` : words;
}

/** Whether she has been in action: any ruling against her. */
function inAction(her: Vessel): boolean {
  return (her.rulings?.log.length ?? 0) > 0 || (her.rulings?.dismounted.length ?? 0) > 0;
}

/**
 * Study the vessel `id` through our glass. `steady`: the glass held steady; `harm`: held on her long enough to make
 * out her harm. A second study of her while the first is kept adds her harm and draws nothing.
 */
export function studyHer(world: World, id: string, opts: { steady?: boolean; harm?: boolean } = {}): StudyResult {
  const us = ours(world);
  if (!seesOut(world)) return { ok: false, why: "below" };
  const k = us.known?.list[id], her = world.ships.find((v) => v.id === id);
  if (!k || !her || k.kind !== "vessel") return { ok: false, why: "unknown" };
  if (isOurBoat(world, id) || her.cls.boat) return { ok: false, why: "own-boat" };
  const post = postOf(world), c = clarity(world, us, post, vesselTarget(her));
  if (c <= 0) return { ok: false, why: "not-in-sight" };
  const d = Maths.hypot(her.ship.x - us.ship.x, her.ship.y - us.ship.y), miles = d / NAUTICAL_MILE;
  let s = k.studied;
  if (!s) {
    const widen = (opts.steady ? 1 : UNSTEADY) * (1 + DIM * (1 - Math.min(1, c)));
    const way = wayOf(world, her);
    const course = norm360(way.course + world.rng.normal() * (COURSE_SD.base + COURSE_SD.perMile * miles) * widen);
    const speedKn = Math.max(0, way.speedKn + world.rng.normal() * (SPEED_SD.base + SPEED_SD.perMile * miles) * widen);
    s = k.studied = { t: world.t, course, speedKn, sails: d <= SAILS_RANGE ? sailWords(her) : null, base: baseOf(world, her) };
    // His own supposition of a strange sail, drawn on her dice as his officers' are (T133).
    if (!k.named && k.made?.rig !== undefined && k.made.force === undefined && canMakeOut(world, us, post, her, "character")) {
      s.looks = studyLooks(judgeHer(world, us, her));
    }
  }
  // Her name on her stern, read by the captain himself (T156): at once, and no officer says it after.
  let nameRead: true | undefined;
  if (!k.named && nameReadable(world, us, her)) { k.named = true; delete k.supposed; nameRead = true; }
  if (opts.harm && s.harm === undefined) {
    if (d > DETAIL_RANGE) return { ok: true, study: s, harmTooFar: true, ...(nameRead ? { nameRead } : {}) };
    s.harm = inAction(her) ? herHarm(her, d, true) : null;
  }
  return { ok: true, study: s, ...(nameRead ? { nameRead } : {}) };
}

/** Why a study was dropped (T126): she is gone, it is old, or she has altered course, speed, sail, masts or struck. */
export type StudyDropped = "gone" | "age" | "heading" | "speed" | "sails" | "masts" | "struck";

/** Drop a study when she has changed, or it is old (called as the book is kept): why, or null if it is kept (or none). */
export function keepStudy(world: World, her: Vessel | undefined, k: { studied?: Study }): StudyDropped | null {
  const s = k.studied;
  if (!s) return null;
  const why = droppedFor(world, her, s);
  if (why) delete k.studied;
  return why;
}

function droppedFor(world: World, her: Vessel | undefined, s: Study): StudyDropped | null {
  if (!her) return "gone";
  if (world.t - s.t > STUDY_KEPT_S) return "age";
  const now = baseOf(world, her), b = s.base;
  if (Math.abs(angleDiff(b.heading, now.heading)) > POINT) return "heading";
  if (Math.abs(now.speedKn - b.speedKn) > 1) return "speed";
  if (now.set !== b.set) return "sails";
  if (now.masts > b.masts) return "masts";
  if (now.struck && !b.struck) return "struck";
  return null;
}
