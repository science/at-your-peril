/**
 * The field gun (docs/design/the-pilots-channel.md, "The field gun"; the user, 2026-12-29): a ship shut in among the sands over low water is found by the French, who
 * walk them, and one field-piece is brought from the nearest garrison to the head of the beach and fires into her.
 *
 * It is a battery of one gun (battery.ts), with its own reach and rate, and shoots the wider for the dark. Its hours are drawn from dice of its own, and only for a ship
 * that is found: a night on which she gets out draws nothing. The figures marked ESTIMATE are set from the distances, and not from what becomes of her.
 */
import { tideHeight, tideTurns, depthAt } from "../coast/coast.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { Rng } from "../core/rng.ts";
import { GUN_KINDS } from "../ship/guns.ts";
import { placeBattery, type Battery, type BatterySpec } from "./battery.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { ours, seedFor, type Vessel, type World } from "./world.ts";

const MIN = 60;

/** A French 8-pounder on its field carriage, with its gunners and the foot who help them at the drag-ropes (Gribeauval's 13 men). */
export const FIELD_PIECE: Omit<BatterySpec, "x" | "y" | "platform" | "facing" | "arc"> = {
  id: "field-piece", name: "the field-piece", aliases: ["the field gun", "the gun on the beach", "the french gun"], works: "none",
  guns: [{ id: "field-1", kind: "french-field-8", along: 0 }], gunners: 13,
  // Its axis above the wheels' ground; 1,500 m at the most; a laid round a minute by day and one in three in the dark; two and a half times as wide in it (ESTIMATES, all but the reach).
  field: { muzzle: 1.1, reach: 1500, reload: { day: MIN, night: 3 * MIN }, dark: 2.5 },
};

/** The hours of the French for this ship (game time, s), and what has been told of them. */
export interface FieldGun {
  /** People on the sands see her; a horseman looks at her, and rides for a gun; the team is on the beach; and the gun opens. */
  found: number;
  horseman: number;
  team: number;
  opens: number;
  /** Told so far, of those four. */
  told: number;
  /** How near the first misses came: told of so many. */
  misses?: number;
  /** The captain has had her turned with the sweeps, that her guns may bear on it (field-broadside.ts). */
  broadside?: true;
  /** She is out of its reach, and he has said so. */
  clear?: true;
}

/** They walk the sands from so long before low water to so long after it (s): that is when they lie barest. ESTIMATES, with all below. */
const WALKED = { before: 27 * MIN, after: 13 * MIN };
/** The horseman after them; his ride to Erquy, three miles off in a line; the gunners turned out and the team harnessed; the road at a walk in the dark; and down the beach. */
const LEGS: readonly (readonly [number, number])[] = [[15, 25], [35, 45], [30, 45], [90, 110], [10, 15]];
/** Their lanterns are on the beach so long before they fire (s). */
const UNLIMBERS = 10 * MIN;

/** The hours, drawn from dice of the gun's own: the world's are not touched. */
export function drawHours(world: World, low: number): FieldGun {
  const dice = new Rng(seedFor(world.rng, "field-gun")), between = ([a, b]: readonly [number, number]) => (a + (b - a) * dice.next()) * MIN;
  const found = low - WALKED.before + (WALKED.before + WALKED.after) * dice.next(), horseman = found + between(LEGS[0]!);
  const opens = LEGS.slice(1).reduce((t, leg) => t + between(leg), horseman);
  return { found, horseman, team: opens - UNLIMBERS, opens, told: 0 };
}

/** The beach at the head of the bay: the eastings the officer looks along (m), how far north it is looked for, and so much above the highest of the tide (m). ESTIMATES. */
const BEACH = { half: 360, step: 60, from: 260, clear: 0.4 };
/** A gun of hers bears on what lies within its training of square. */
const bearsOn = (v: Vessel, at: Pt): number => {
  const rel = norm180(bearingTo(v.ship, at) - v.ship.heading);
  return (v.cls.armament ?? []).filter((g) => Math.abs(norm180(rel - (g.side === "starboard" ? 90 : -90))) <= GUN_KINDS[g.kind]!.train).length;
};
/** How far off her line of keel a place lies (deg): 0, right ahead or right astern. */
const offKeel = (v: Vessel, at: Pt): number => { const rel = Math.abs(norm180(bearingTo(v.ship, at) - v.ship.heading)); return Math.min(rel, 180 - rel); };

/** Where he puts it: along the head of the beach, above the tide, where fewest of her guns bear, and of those places the nearest her line of keel. Null, she lies beyond its reach from all of them. */
export function gunPlace(world: World, v: Vessel = ours(world)): (Pt & { height: number }) | null {
  const high = Math.max(...tideTurns(world, world.t, 13 * 3600).filter((x) => x.kind === "high").map((x) => x.height)) + BEACH.clear;
  let best: { p: Pt & { height: number }; bears: number; off: number } | null = null;
  for (let x = -BEACH.half; x <= BEACH.half; x += BEACH.step) {
    for (let y = BEACH.from; y > -100; y -= 5) {
      const height = tideHeight(world, world.t, { x, y }) - depthAt(world, { x, y });
      if (height < high) continue;
      const p = { x, y, height };
      if (rangeTo(p, v.ship) <= FIELD_PIECE.field!.reach) { const bears = bearsOn(v, p), off = offKeel(v, p); if (!best || bears < best.bears || (bears === best.bears && off < best.off)) best = { p, bears, off }; }
      break;
    }
  }
  return best?.p ?? null;
}

/** The gun brought to its place and unlimbered: it opens at its hour, if it can see her. The harm it does is the game's real damage. */
export function placeGun(world: World, g: FieldGun): Battery | null {
  const p = gunPlace(world);
  if (!p) return null;
  world.damage = "real";
  const b = placeBattery(world, { ...FIELD_PIECE, x: p.x, y: p.y, platform: p.height, facing: bearingTo(p, ours(world).ship), arc: 90 });
  b.alarm = { t: world.t, why: "coast", by: ours(world).id };
  b.mannedAt = g.opens;
  return b;
}

export const fieldPiece = (world: World): Battery | undefined => world.batteries?.find((b) => b.id === FIELD_PIECE.id);
/** It can fire yet: neither silenced nor left. */
export const gunServed = (world: World): boolean => { const b = fieldPiece(world); return !!b && b.silenced === undefined; };
/** How many of her guns bear on a place as she lies. */
export const gunsBearing = (world: World, at: Pt): number => bearsOn(ours(world), at);
