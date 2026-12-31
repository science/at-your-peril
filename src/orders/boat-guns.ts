/**
 * The boats' guns in the world (docs/design/boat-guns.md, T292; what they are, ship/boat-guns.ts): the carronade shipped in the launch's bow at the captain's word and taken
 * out again, the room she takes, and the boats firing on the soldiers who come down upon a party at the beach.
 *
 * They serve a party that is on the beach, and no other: nothing for the taking of a battery, and nothing for men cut off inland. When one of them has fired, every battery
 * that was not alarmed is.
 */
import * as Maths from "../core/maths.ts";
import { DAYLIGHT_LUX } from "../weather/light.ts";
import type { BoatSpec } from "../ship/types.ts";
import { CARRONADE, fireLeft, GUN_SEATS, SWIVEL, type BoatFire } from "../ship/boat-guns.ts";
import { raiseAlarm } from "./battery-commander.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { boatVessel } from "./boats.ts";
import { lightNow } from "./clarity.ts";
import { edgeAt, partyOf, placeOf, seawardOf } from "./landing.ts";
// raid-ashore.ts and world.ts import this module too; each uses the other only inside functions, so the cycle is safe.
import { boatsThatGo, type Raid } from "./raid-ashore.ts";
import type { ShorePlace } from "../coast/beach.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

/** The boat that may ship her, if this ship has one. */
export const gunBoat = (world: World): BoatSpec | undefined => (ours(world).cls.boats ?? []).find((b) => b.carronade);

/** She is in the launch's bow, or being got there. */
export function carronadeIn(world: World): boolean {
  const b = gunBoat(world), boats = ours(world).boats;
  return !!b && !!boats.carronade && boats.boats[b.id]?.stage !== "stove";
}

/** The seats she takes from this boat: while a raid is being settled, by the plan as it stands. */
export function gunSeats(world: World, b: BoatSpec): number {
  return b.carronade && (world.council ? world.council.plan.carronade : carronadeIn(world)) ? GUN_SEATS : 0;
}

export type ShipGun = { ok: true; /** When she is ready. */ ready: number } | { ok: false; why: "none" | "stove" | "away" | "already" };

/** The carronade put in the launch, or (`on` false) taken out of her: not while she is away from the ship. */
export function shipCarronade(world: World, on: boolean): ShipGun {
  const b = gunBoat(world), boats = ours(world).boats;
  if (!b) return { ok: false, why: "none" };
  if (boats.boats[b.id]?.stage === "stove") return { ok: false, why: "stove" };
  const r = world.raid, duty = boatOfficerOf(boatVessel(world, b.id))?.duty;
  if ((r && r.stage !== "over" && boatsThatGo(world, r.boat, !!r.loads).includes(b)) || (duty && duty !== "in-tow")) return { ok: false, why: "away" };
  if (!!boats.carronade === on) return { ok: false, why: "already" };
  if (!on) { delete boats.carronade; return { ok: true, ready: world.t }; }
  boats.carronade = { ready: world.t + CARRONADE.rigS };
  return { ok: true, ready: boats.carronade.ready };
}

/** What the boats have fired in this raid. */
export interface BoatGuns {
  since: number;
  /** The carronade has fired; and how many rounds. */
  carronade?: number;
  /** When each may fire again. */
  next: { carronade: number; swivel: number };
  /** The last of them, for the page. */
  shots: { t: number; gun: "carronade" | "swivel" }[];
}

/** So long (s) a round is kept for the page to show and sound. */
const KEPT_S = 5;

/** The soldiers come so near (m) to men at the water's edge, and no nearer: a musket shot at which they would hope to hit. ESTIMATE. */
const MUSKET_SHOT = 80;

/** How far the soldiers are from the boat: at the head of the beach, or, where the tide has left a breadth of sand, so far behind the party on it. */
function soldiersOff(world: World, boat: { x: number; y: number }, place: ShorePlace): number {
  const off = Maths.hypot(place.x - boat.x, place.y - boat.y);
  return off <= MUSKET_SHOT ? off : Math.min(off, Math.max(0, off - edgeAt(world, place, seawardOf(place, boat))) + MUSKET_SHOT);
}

/** What the boats could fire on soldiers at the beach now; null for nothing: no party there, or the boats too far off. */
export function gunsAtBeach(world: World): BoatFire | null {
  const r = world.raid;
  if (!r || r.stage !== "beach" || r.partLost || !(r.loads?.map((l) => l.party) ?? [r.party]).some((id) => partyOf(world, id)?.where === "ashore")) return null;
  const boat = boatVessel(world, r.boat), place = placeOf(world, r.plan.place);
  if (!boat || !place) return null;
  const off = soldiersOff(world, boat.ship, place), went = boatsThatGo(world, r.boat, !!r.loads), l = boatOfficerOf(boat)?.landing;
  const has = carronadeIn(world) && went.some((b) => b.carronade) && (r.boatGuns?.carronade ?? 0) < CARRONADE.rounds;
  // Standing out, her stern is to them, and she points only where her bow does.
  const carronade = has && off <= CARRONADE.reach && l?.stage !== "standing-out";
  const swivels = off <= SWIVEL.reach ? went.filter((b) => b.swivels && !(b.carronade && has)).length : 0;
  return carronade || swivels ? { carronade, swivels } : null;
}

/** One step of the boats' fire on soldiers who are up with the party at the beach: the share of the soldiers' fire that is left. */
export function boatsFire(world: World, r: Raid, out: GameEvent[]): number {
  const f = gunsAtBeach(world);
  if (!f) return 1;
  const t = world.t, first = !r.boatGuns, g = (r.boatGuns ??= { since: t, next: { carronade: t, swivel: t }, shots: [] });
  g.shots = g.shots.filter((s) => t - s.t < KEPT_S);
  const dark = lightNow(world) < DAYLIGHT_LUX, opens = f.carronade && !g.carronade;
  if (f.carronade && t >= g.next.carronade) { g.shots.push({ t, gun: "carronade" }); g.carronade = (g.carronade ?? 0) + 1; g.next.carronade = t + CARRONADE.roundS; }
  if (f.swivels && t >= g.next.swivel) { g.shots.push({ t, gun: "swivel" }); g.next.swivel = t + SWIVEL.roundS; }
  if (first || opens) out.push({ t, type: "BoatGunsOpened", significance: 1, data: { battery: r.plan.battery, dark, ...(f.carronade ? { carronade: true } : {}), ...(first ? {} : { again: true }) } });
  if (first) for (const b of world.batteries ?? []) if (!b.alarm) out.push(raiseAlarm(world, b, "boats"));
  return fireLeft(f, dark ? 0 : 1);
}
