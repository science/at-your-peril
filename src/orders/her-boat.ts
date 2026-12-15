/**
 * A struck vessel hailed to send her own boat (tickets.md, T62; the user's decision, 2026-12-14). The period's
 * practice: a vessel that has struck is hailed to send her boat across with her captain (a merchant's master) and
 * her papers, and our prize crew goes back to her in it. It works whenever we lie within hail of her, and needs no
 * boat of ours: the first lieutenant offers it when none can go (lieutenant.ts, `her-boat-offered`).
 *
 * Her boat is not a vessel of the world: it is timed. Her people lower it (LOWER_S), pull across the water between
 * us at PULL_MS, her captain and papers come up our side and our men go down into it (CHANGE_S), and they pull back.
 * Alongside her again, our men go aboard, and the convoy takes her as it takes a prize boarded from our boat or our
 * side (`PrizeBoarded`, convoy.ts), under our own colours. If she is taken some other way first, or retaken, the
 * hail is done with. No chance is drawn.
 */
import { rangeTo } from "../core/relative.ts";
import { HAIL } from "./boat-officer.ts";
import { shipPrizeOfficer } from "./boats.ts";
import { SHIP_PRIZE_CREW } from "./board-prize.ts";
import type { ConvoyVessel } from "./convoy.ts";
import type { GameEvent } from "./types.ts";
import { spokenName } from "./known.ts";
import { ours, type World } from "./world.ts";

/** Her people get her boat into the water (s): a merchant's or a brig's boat, hoisted out by her own tackles. */
export const LOWER_S = 180;
/** A small boat pulled by her few oars (m/s): about two and a half knots. */
export const PULL_MS = 1.2;
/** Her captain and his papers up our side, and our prize crew down into her boat (s). */
export const CHANGE_S = 120;

/** Her boat, from the hail until our prize crew is aboard her. */
export interface HerBoat {
  phase: "lowering" | "across" | "changing" | "back";
  /** When the phase in hand ends (s). */
  next: number;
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
  const officer = shipPrizeOfficer(world), men = SHIP_PRIZE_CREW;
  cv.herBoat = { phase: "lowering", next: world.t + LOWER_S, officer, men };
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
    if (world.t + 1e-9 < b.next) continue;
    const pull = rangeTo(ours(world).ship, v.ship) / PULL_MS;
    if (b.phase === "lowering") { b.phase = "across"; b.next = world.t + pull; }
    else if (b.phase === "across") { b.phase = "changing"; b.next = world.t + CHANGE_S; }
    else if (b.phase === "changing") { b.phase = "back"; b.next = world.t + pull; }
    else {
      delete cv.herBoat;
      out.push({ t: world.t, type: "PrizeBoarded", significance: 0, data: { vessel: cv.id, men: b.men, officer: b.officer, hailed: true } });
    }
  }
  return out;
}
