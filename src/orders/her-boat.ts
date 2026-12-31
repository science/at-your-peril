/**
 * A struck vessel hailed to send her own boat (tickets.md, T62; the user's decision, 2026-12-14). The period's
 * practice: a vessel that has struck is hailed to send her boat across with her captain (a merchant's master) and
 * her papers, and our prize crew goes back to her in it. It works whenever we lie within hail of her, and needs no
 * boat of ours: the first lieutenant offers it when none can go (lieutenant.ts, `her-boat-offered`).
 *
 * Her boat is not a vessel of the world: it is timed, and drawn where the phase puts it (`herBoatAt`, T168): at her side,
 * pulled across to some 30 m off our lee quarter, there while the men change over, and back. Each phase is reported as
 * routine (`HerBoatStage`), and status says where she is (`herBoatsReport`). Her people lower it (LOWER_S), pull across the water between
 * us at PULL_MS, her captain and papers come up our side and our men go down into it (CHANGE_S), and they pull back.
 * Alongside her again, our men go aboard, and the convoy takes her as it takes a prize boarded from our boat or our
 * side (`PrizeBoarded`, convoy.ts), under our own colours. If she is taken some other way first, or retaken, the
 * hail is done with. No chance is drawn.
 */
import * as Maths from "../core/maths.ts";
import { rangeTo } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { bodyToWorld } from "../ship/outline.ts";
import { HAIL } from "./boat-officer.ts";
import { PRIZE_CREW, prizeCrewFor, shipPrizeOfficer } from "./boats.ts";
import type { ConvoyVessel } from "./convoy.ts";
import type { GameEvent } from "./types.ts";
import { spokenName } from "./known.ts";
import { ours, type World } from "./world.ts";

/** Her people get her boat into the water (s): a merchant's or a brig's boat, hoisted out by her own tackles. */
export const LOWER_S = 180;
/** A small boat pulled by her few oars (m/s): about two and a half knots. */
export const PULL_MS = 1.2;
/** Her captain and his papers up our side, and our prize crew down into her boat (s): half a minute (T168, the user's UAT). */
export const CHANGE_S = 30;
/** How far off our lee quarter her boat lies while the men change over (m). */
export const OFF_QUARTER = 30;

/** Her boat, from the hail until our prize crew is aboard her. */
export interface HerBoat {
  phase: "lowering" | "across" | "changing" | "back";
  /** When the phase in hand ends (s), and when it began. */
  next: number;
  since?: number;
  /** Whether her getting the boat in the water has been reported. */
  told?: true;
  /** Who takes our prize crew across, and how many they are. */
  officer: string;
  men: number;
}

export type HailHerAnswer = { ok: true; officer: string; men: number } | { ok: false; why: "not struck" | "taken" | "hailed" | "far" };

/** Her name as our book has it, and whom she sends: a merchant's master, an escort's captain. */
export function herBoatFacts(world: World, id: string): Record<string, string> {
  const cv = world.convoy?.vessels.find((x) => x.id === id), v = world.ships.find((x) => x.id === id);
  return { name: spokenName(world, id) ?? v?.ship.name ?? id, his: cv?.role === "escort" ? "captain" : "master" };
}

/** Whether she lies within hail of us (the recall's hail, recalling-the-boat.md). */
export const withinHail = (world: World, id: string): boolean => {
  const v = world.ships.find((x) => x.id === id);
  return !!v && rangeTo(ours(world).ship, v.ship) <= HAIL;
};

/** "Hail the Sainte-Anne to send her boat": she lowers it at once if she has struck, is not ours yet, and lies within hail. */
export function hailHerBoat(world: World, id: string): HailHerAnswer {
  const cv = world.convoy?.vessels.find((x) => x.id === id);
  if (cv?.state === "taken") return { ok: false, why: "taken" };
  if (!cv || cv.state !== "struck") return { ok: false, why: "not struck" };
  if (cv.herBoat) return { ok: false, why: "hailed" };
  if (!withinHail(world, id)) return { ok: false, why: "far" };
  const v = world.ships.find((x) => x.id === id), officer = shipPrizeOfficer(world), men = v ? prizeCrewFor(v.cls) : PRIZE_CREW;
  cv.herBoat = { phase: "lowering", next: world.t + LOWER_S, since: world.t, officer, men };
  return { ok: true, officer, men };
}

/**
 * One step of the boats hailed for: each phase ends at its time, the next timed by the water between us then.
 * Returns `PrizeBoarded` for each whose boat has put our men aboard her, for the convoy to take her.
 */
export function stepHerBoats(world: World, vessels: ConvoyVessel[]): GameEvent[] {
  const out: GameEvent[] = [];
  for (const cv of vessels) {
    const b = cv.herBoat;
    if (!b) continue;
    const v = world.ships.find((x) => x.id === cv.id);
    if (!v || cv.state !== "struck") { delete cv.herBoat; continue; }
    const facts = herBoatFacts(world, cv.id);
    const stage = (s: string) => out.push({ t: world.t, type: "HerBoatStage", significance: 0, data: { vessel: cv.id, stage: s, name: facts.name, his: facts.his, officer: b.officer, men: b.men } });
    if (!b.told) { b.told = true; stage("lowering"); }
    if (world.t + 1e-9 < b.next) continue;
    const pull = rangeTo(ours(world).ship, v.ship) / PULL_MS;
    b.since = world.t;
    if (b.phase === "lowering") { b.phase = "across"; b.next = world.t + pull; stage("across"); }
    else if (b.phase === "across") { b.phase = "changing"; b.next = world.t + CHANGE_S; stage("alongside"); }
    else if (b.phase === "changing") { b.phase = "back"; b.next = world.t + pull; stage("away"); }
    else {
      delete cv.herBoat;
      out.push({ t: world.t, type: "PrizeBoarded", significance: 0, data: { vessel: cv.id, men: b.men, officer: b.officer, hailed: true } });
    }
  }
  return out;
}

/** Her side toward us: where her boat is lowered and comes back to. */
function atHerSide(world: World, cv: ConvoyVessel): { x: number; y: number } | null {
  const v = world.ships.find((x) => x.id === cv.id), me = ours(world).ship;
  if (!v) return null;
  const dx = me.x - v.ship.x, dy = me.y - v.ship.y, d = Maths.hypot(dx, dy) || 1, off = v.cls.hull.beam / 2 + 3;
  return { x: v.ship.x + (dx / d) * off, y: v.ship.y + (dy / d) * off };
}

/** Some 30 m off our lee quarter: where her boat lies while her captain comes up our side and our men go down. */
function offOurQuarter(world: World): { x: number; y: number } {
  const me = ours(world), lee = norm180(world.wind.meanDir - me.ship.heading) > 0 ? -1 : 1;
  return bodyToWorld(me.ship, -0.3 * me.cls.hull.lwl, lee * (me.cls.hull.beam / 2 + OFF_QUARTER));
}

/**
 * Where her boat is now and the way she heads (T168): at her side while lowered; pulled across, along the line from
 * her side to off our lee quarter as the phase's time runs; there while the men change over; and back. None once
 * our men are aboard her, or with no boat hailed for.
 */
export function herBoatAt(world: World, cv: ConvoyVessel): { x: number; y: number; heading: number } | null {
  const b = cv.herBoat, side = atHerSide(world, cv);
  if (!b || !side) return null;
  const quarter = offOurQuarter(world), v = world.ships.find((x) => x.id === cv.id)!;
  if (b.phase === "lowering") return { ...side, heading: v.ship.heading };
  if (b.phase === "changing") return { ...quarter, heading: ours(world).ship.heading };
  const [from, to] = b.phase === "across" ? [side, quarter] : [quarter, side];
  const since = b.since ?? b.next, u = b.next > since ? Math.min(1, Math.max(0, (world.t - since) / (b.next - since))) : 1;
  const heading = ((Maths.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI + 360) % 360;
  return { x: from.x + (to.x - from.x) * u, y: from.y + (to.y - from.y) * u, heading };
}

const STAGE_WORDS: Record<HerBoat["phase"], string> = { lowering: "lowering", across: "pulling across", changing: "alongside", back: "pulling back" };

/** The oars a struck vessel's boat pulls: a merchant's or a small warship's boat, a few hands (T168). */
export const HER_BOAT_OARS = 4;

/** A struck vessel's boat as the frames draw it (T168): where it is, its name, its stage in words and how it goes. */
export interface HerBoatSeen { id: string; vessel: string; name: string; x: number; y: number; heading: number; stage: string; going: "oars" | "lying" }

/** Every boat hailed for, where it is now: under oars across and back, lying on her oars at either side. */
export function herBoatsSeen(world: World): HerBoatSeen[] {
  return (world.convoy?.vessels ?? []).flatMap((cv) => {
    const at = herBoatAt(world, cv);
    if (!at) return [];
    const n = herBoatFacts(world, cv.id).name!, phase = cv.herBoat!.phase;
    return [{ id: `${cv.id}:boat`, vessel: cv.id, name: `${/^the /i.test(n) ? n : `the ${n}`}'s boat`, ...at, stage: STAGE_WORDS[phase], going: phase === "across" || phase === "back" ? "oars" as const : "lying" as const }];
  });
}

/** For status (T168): where each struck vessel's boat hailed for is ("the Sainte-Anne's boat: alongside"), or null. */
export function herBoatsReport(world: World): string | null {
  const lines = herBoatsSeen(world).map((b) => `${b.name}: ${b.stage}`);
  return lines.length ? lines.join("; ") : null;
}
