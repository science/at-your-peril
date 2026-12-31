/**
 * The journal's record of the game itself (the user, 2026-12-11): beside each line the captain types
 * (journal.ts), a start row, a row for each event the game raised with the words it was told in, and
 * each game minute the state of every vessel. Read back by `readRecords` and the report.
 */
import type { CommandLogHeader } from "./record.ts";
import { toKnots } from "../core/units.ts";
import { boatOfficerOf } from "../orders/boat-officer.ts";
import { prizeWords } from "../orders/prizes.ts";
import { atQuarters } from "../orders/quarters.ts";
import type { GameEvent } from "../orders/types.ts";
import type { Vessel, World } from "../orders/world.ts";
import { describeEvent } from "../present/text.ts";
import { presetSet } from "../ship/ship.ts";

/** A state row every this many game seconds. */
export const STATE_EVERY = 60;

/** One vessel as the journal keeps her: where she is, her way, and whatever of her is not as she began. */
export interface VesselRecord {
  id: string;
  name: string;
  /** Position (m, x east, y north), heading (deg) and speed through the water (kn). */
  x: number;
  y: number;
  hdg: number;
  kn: number;
  plan: string | null;
  colours?: string | null;
  /** In the convoy: escort or merchant, what she takes us for, and what a merchant is doing. */
  convoy?: { role: string; believes: string; state?: string };
  quarters?: true;
  beaten?: string;
  /** Real damage: water aboard (tons), holes open and in all, the killed and the wounded. */
  water?: number;
  holes?: { open: number; all: number };
  killed?: number;
  wounded?: number;
  /** Men away from their stations by party (parties.ts). */
  parties?: Record<string, number>;
  wrecks?: number;
  prize?: string;
  boat?: string;
}

export type JournalRecord =
  /** `build`: which making of the public site wrote it (the commit; absent in a game played at home). Another may not play the same lines to the same end (T296). */
  | { rec: "start"; build?: string; t: number; scenario: string | null; seed: number | null; damage?: string; escorts?: string; calm?: true; nerve?: true; boarding?: true;
      /** All the game was begun with, as a command log keeps it (record.ts; T223): the career's night and hour, the day's wind, the company. Absent from journals before 2026-12-25. */
      game?: CommandLogHeader; ships: VesselRecord[] }
  | { rec: "event"; t: number; type: string; sig: number; by?: string; text?: string; data?: Record<string, unknown> }
  | { rec: "state"; t: number; wind: { from: number; kn: number }; ships: VesselRecord[] }
  /** A study the deck page asked for as the glass was held on her (T126): what it showed, or why not. */
  | { rec: "study"; t: number; wall: string; line: string; vessel: string; shown?: { course: number; speedKn: number; sails: string | null; harm?: string }; why?: string };

const r1 = (n: number) => Math.round(n * 10) / 10;

export function vesselRecord(world: World, v: Vessel): VesselRecord {
  const s = v.ship, c = world.convoy?.vessels.find((x) => x.id === v.id), r = v.rulings;
  const out: VesselRecord = {
    id: v.id, name: s.name ?? v.id, x: Math.round(s.x), y: Math.round(s.y), hdg: Math.round(s.heading), kn: r1(toKnots(s.u)),
    plan: presetSet(s, v.cls),
  };
  if (v.colours !== undefined) out.colours = v.colours;
  if (c) out.convoy = { role: c.role, believes: c.believes, ...(c.state ? { state: c.state } : {}) };
  if (v.quarters && atQuarters(world, v)) out.quarters = true;
  if (r?.beaten) out.beaten = r.beaten.why;
  if (s.water) out.water = r1(s.water / 1000);
  if (r?.holes?.length) out.holes = { open: r.holes.filter((h) => h.plugged === undefined).length, all: r.holes.length };
  if (r?.killed) out.killed = r.killed;
  if (r?.wounded) out.wounded = r.wounded;
  if (v.parties?.length) out.parties = Object.fromEntries(v.parties.map((p) => [p.id, Object.values(p.from).reduce((a, b) => a + b, 0)]));
  if (v.wrecks?.length) out.wrecks = v.wrecks.length;
  if (v.prize) out.prize = prizeWords(world, v) ?? `pendant ${v.prize.pendant}`;
  const o = boatOfficerOf(v);
  if (o) out.boat = o.duty;
  return out;
}

export function startRecord(world: World, scenario: string | null, seed: number | null, calm?: true, game?: CommandLogHeader, build?: string): JournalRecord {
  return { rec: "start", ...(build ? { build } : {}), t: world.t, scenario, seed, ...(world.damage ? { damage: world.damage } : {}), ...(world.escorts ? { escorts: world.escorts } : {}), ...(calm ? { calm } : {}), ...(world.nerve ? { nerve: true as const } : {}), ...(world.boarding ? { boarding: true as const } : {}), ...(game ? { game } : {}), ships: world.ships.map((v) => vesselRecord(world, v)) };
}

export function stateRecord(world: World): JournalRecord {
  return { rec: "state", t: world.t, wind: { from: Math.round(world.wind.meanDir), kn: r1(toKnots(world.wind.meanSpeed)) }, ships: world.ships.map((v) => vesselRecord(world, v)) };
}

/** An event's data, if it is small: what it names, not whole objects. */
const SMALL = 1500;

export function eventRecord(world: World, e: GameEvent): JournalRecord {
  const text = describeEvent(e, world) ?? undefined;
  const data = e.data && JSON.stringify(e.data).length <= SMALL ? e.data : undefined;
  return { rec: "event", t: e.t, type: e.type, sig: e.significance, ...(text ? { text } : {}), ...(data ? { data } : {}) };
}
