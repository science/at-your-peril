/**
 * How far our guns reach, by each kind of gun aboard and each kind of shot (the user's UAT of the first command,
 * 2026-12-18): "what is the range of our guns?". The figures are worked from the game's own flight of the shot
 * (`src/ballistics/flight.ts`), not typed in, so they stay true if the ballistics change.
 *
 * - **Point blank:** where a shot laid level from the gun's port first meets the water.
 * - **Good work (effective):** the farthest range at which a shot, laid for that range, still strikes a ship's side
 *   (the height `EFFECTIVE.top`, the same side Broke's judges counted a shot "effective" against) if the range has
 *   been misjudged by a tenth. Past it the shot falls so steeply that an error of judgement by eye throws it into the
 *   sea short or over her. A tenth is an ESTIMATE of how well a range is judged by eye at a mark of a ship's size. For
 *   grape and canister, no farther than the cone of balls is as wide as that side is high: past it most of the balls
 *   fly clear of her.
 * - **Extreme:** round shot at the most elevation the carriage gives (`GunKind.elevation.up`), to its first graze.
 *
 * The first lieutenant says them as an officer would, to the half cable, and in miles past ten cables.
 */
import * as Maths from "../core/maths.ts";
import { FLIGHT_STEP, advance, grazeOf, launch, meetWater } from "../ballistics/flight.ts";
import { EFFECTIVE } from "../ballistics/strike.ts";
import { CABLE } from "../core/units.ts";
import { GUN_KINDS, nominalLb, type GunKind, type GunSpec, type ShotKind } from "../ship/guns.ts";
import type { Vessel } from "./world.ts";

/** A range misjudged by this share still hits a ship's side, out to the range called effective (ESTIMATE). */
export const JUDGED_WITHIN = 0.1;
/** The shot said, in the order an officer would give them; bar shot flies as chain does and is said with it. */
const SAID: readonly ShotKind[] = ["round", "double", "chain", "grape", "canister"];
/** The elevations tried for the effective range (deg). */
const ELEVATION_STEP = 0.1;

export interface ShotRange { pointBlank: number; effective: number; extreme: number }

const memo = new WeakMap<GunKind, Map<string, ShotRange>>();

/** Where a shot laid at `elevation` first meets the water, and the angle it falls at (deg). */
function fall(kind: GunKind, shot: ShotKind, elevation: number, height: number): { x: number; angle: number } {
  const f = launch(kind, shot, { x: 0, y: 0, z: height }, 90, elevation);
  for (let i = 0; i < 100000; i++) {
    const l = meetWater(f, advance(f, FLIGHT_STEP));
    if (l) return { x: l.x, angle: l.angle };
  }
  return { x: f.x, angle: 90 };
}

/** The ranges of one kind of gun with one kind of shot, from a port `height` m above the water (m). */
export function shotRange(kind: GunKind, shot: ShotKind, height: number): ShotRange {
  const key = `${shot}:${height.toFixed(1)}`;
  let byKind = memo.get(kind);
  const kept = byKind?.get(key);
  if (kept) return kept;
  let effective = 0;
  for (let el = 0; el <= kind.elevation.up + 1e-9; el += ELEVATION_STEP) {
    const g = fall(kind, shot, el, height);
    const danger = EFFECTIVE.top / Maths.tan((Math.max(g.angle, 1e-3) * Math.PI) / 180);
    if (danger >= JUDGED_WITHIN * g.x) effective = Math.max(effective, g.x);
  }
  const spread = launch(kind, shot, { x: 0, y: 0, z: height }, 90, 0).spread;
  if (spread > 0.01) effective = Math.min(effective, EFFECTIVE.top / Maths.tan(spread));
  const range = { pointBlank: grazeOf(kind, shot, 0, height), effective, extreme: grazeOf(kind, shot, kind.elevation.up, height) };
  if (!byKind) memo.set(kind, (byKind = new Map()));
  byKind.set(key, range);
  return range;
}

/**
 * How far her broadside does good work with `shot` (m), and the kind of gun that sets it (T96, item 4): the range within
 * which at least half her guns not dismounted do good work with it, of those holding it, else of all. A sloop of
 * sixteen carronades and two long sixes does good work to the carronades' range, not the sixes'.
 */
export function goodWork(v: Vessel, shot: ShotKind): { m: number; kind: GunKind | null } {
  const st = v.guns?.state ?? {}, guns = (v.cls.armament ?? []).filter((g) => !st[g.id]?.dismounted);
  const holding = guns.filter((g) => (st[g.id]?.busy?.load?.shot ?? st[g.id]?.loaded?.shot) === shot);
  const ranged = (holding.length ? holding : guns).map((g) => ({ m: shotRange(GUN_KINDS[g.kind]!, shot, g.sill).effective, kind: GUN_KINDS[g.kind]! }))
    .sort((a, b) => b.m - a.m);
  return ranged[Math.floor((ranged.length - 1) / 2)] ?? { m: 0, kind: null };
}

/** How far her broadside does good work with `shot` (m): `goodWork`'s range. */
export const goodWorkOf = (v: Vessel, shot: ShotKind): number => goodWork(v, shot).m;

const NUMBERS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];

/** A range as an officer says it: to the half cable, in miles past ten cables. */
export function reachWords(m: number): string {
  const c = Math.round((m / CABLE) * 2) / 2;
  if (c > 10) {
    const miles = Math.round((m / 1852) * 2) / 2, whole = Math.floor(miles), half = miles % 1 ? " and a half" : "";
    return whole === 1 ? `a mile${half}` : `${NUMBERS[whole] ?? whole} miles${half}`;
  }
  if (c <= 0.5) return "half a cable";
  const whole = Math.floor(c), half = c % 1 ? " and a half" : "";
  return whole === 1 ? `a cable${half}` : `${NUMBERS[whole]}${half} cables`;
}

/** Which guns were asked after: all of them, the carronades, the long guns, or the chasers. */
export type GunsAsked = "carronades" | "long" | "chasers" | undefined;

function said(kind: GunKind, count: number, chasers: boolean): string {
  const lb = nominalLb(kind);
  if (kind.carronade) return `our ${lb}-pounder carronade${count === 1 ? "" : "s"}`;
  return `the long ${lb}-pounder${count === 1 ? "" : "s"}${chasers ? " in the chase ports" : ""}`;
}

/**
 * The first lieutenant's answer: for each kind of gun aboard (the chasers apart from the broadside when they are a
 * kind of their own), round shot's point blank, good work and extreme, and how far each other shot does good work.
 */
export function gunRangeAnswer(v: Vessel, asked?: GunsAsked): string {
  const guns = v.cls.armament ?? [];
  const chaserIds = new Set((v.cls.chasers ?? []).map((c) => c.gun));
  const groups = new Map<string, { kind: GunKind; guns: GunSpec[]; chasers: boolean }>();
  for (const g of guns) {
    const kind = GUN_KINDS[g.kind];
    if (!kind) continue;
    // Chasers are a group of their own only when no gun of their kind fights in the broadside.
    const chase = chaserIds.has(g.id) && !guns.some((o) => o.kind === g.kind && !chaserIds.has(o.id));
    const key = `${g.kind}:${chase}`;
    const group = groups.get(key) ?? { kind, guns: [], chasers: chase };
    group.guns.push(g);
    groups.set(key, group);
  }
  const chosen = [...groups.values()].filter((gr) =>
    asked === "carronades" ? gr.kind.carronade
      : asked === "long" ? !gr.kind.carronade
        : asked === "chasers" ? gr.guns.some((g) => chaserIds.has(g.id))
          : true);
  if (!chosen.length) return asked === "carronades" ? "We carry no carronades, sir." : asked === "chasers" ? "We have no chase guns, sir." : "We carry no long guns, sir.";
  const parts = chosen.map((gr, i) => {
    const height = gr.guns.reduce((s, g) => s + g.sill, 0) / gr.guns.length;
    const r = (shot: ShotKind) => shotRange(gr.kind, shot, height);
    const round = r("round");
    const others = SAID.filter((s) => s !== "round").map((s) => `${s === "double" ? "double shot" : s} to ${reachWords(r(s).effective)}`);
    const name = said(gr.kind, gr.guns.length, gr.chasers);
    return `${name[0]!.toUpperCase()}${name.slice(1)}${i === 0 ? ", sir" : ""}: round shot point blank about ${reachWords(round.pointBlank)}, good work to ${reachWords(round.effective)}, `
      + `and ${reachWords(round.extreme)} at the most elevation; ${others.join(", ")}.`;
  });
  return parts.join(" ");
}
