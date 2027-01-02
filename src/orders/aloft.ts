/**
 * An officer sent aloft with a glass (T133, question 6; docs/design/the-glass-far-off.md; the research,
 * docs/references/identifying-a-ship.md: officers went aloft with glasses whenever a stranger mattered). While he is
 * at the masthead it reads a strange sail's stages with a glass, as the deck does, and he reports from there. He is
 * away from the deck: he comes down to his guns when the people go to quarters, and to take his boat when she is
 * called away. Mr Lisle goes, or with him away in a boat, the next (`shipPrizeOfficer`).
 */
import { boatName, boatOfficerName, officerAway, shipPrizeOfficer } from "./boats.ts";
import { atQuarters } from "./quarters.ts";
import { postOf } from "./cabin.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** Who is aloft with a glass, and when he reaches the masthead (game s). */
export interface Aloft { officer: string; up: number }

/** The climb to the masthead with a glass slung (s; ESTIMATE). */
export const CLIMB_S = 60;

export type AloftAnswer = { ok: true; officer: string } | { ok: false; why: "already" | "quarters"; officer: string };

/** Send an officer aloft with a glass. */
export function sendAloft(world: World): AloftAnswer {
  const me = ours(world);
  if (me.aloft) return { ok: false, why: "already", officer: me.aloft.officer };
  const officer = shipPrizeOfficer(world);
  if (atQuarters(world, me)) return { ok: false, why: "quarters", officer };
  me.aloft = { officer, up: world.t + CLIMB_S };
  return { ok: true, officer };
}

/** Call him down: who came down, or nobody was aloft. */
export function callDown(world: World): { ok: true; officer: string } | { ok: false } {
  const me = ours(world), a = me.aloft;
  if (!a) return { ok: false };
  delete me.aloft;
  return { ok: true, officer: a.officer };
}

/** Whether `v`'s masthead has a glass now: an officer up there with one, or the captain himself (captain-aloft.ts). */
export function glassAloft(world: World, v: Vessel): boolean {
  return (!!v.aloft && world.t >= v.aloft.up) || (v === ours(world) && postOf(world) === "masthead");
}

/** Each step: he comes down to his guns at quarters, or to take his boat when she is called away. */
export function stepAloft(world: World): GameEvent[] {
  const me = ours(world), a = me.aloft;
  if (!a) return [];
  const boat = (me.cls.boats ?? []).find((b) => b.vessel && boatOfficerName(me.cls, b.id) === a.officer && officerAway(world, b.id));
  const why = atQuarters(world, me) ? "quarters" : boat ? "boat" : null;
  if (!why) return [];
  delete me.aloft;
  return [{ t: world.t, type: "AloftDown", significance: 1, data: { officer: a.officer, why, ...(boat ? { boat: boat.id, boatName: boatName(me.cls, boat.id) } : {}) } }];
}
