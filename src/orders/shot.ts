/**
 * The shot in the world (docs/design/gunnery.md, model 4; D5).
 *
 * Each gun fired looses its shot (`loose`), which flies in short steps (`src/ballistics/flight.ts`)
 * against every other vessel as she lies (`src/ballistics/strike.ts`): through her sails, into her hull
 * or a mast; or it grazes the sea, ricochets and at last sinks. Each strike is an event (`ShotStruck`)
 * for the umpires' rulings to come (D8); each fall and strike is kept a few seconds for the god view.
 * Blank powder's shot is notional: flown and struck the same, marked so.
 *
 * **The first fall** (fall-of-shot.md, F3): where each shot first fell against the point it was aimed
 * at, for the gun captains to correct from (`firing.ts`): a strike on her, the moment it passes her
 * range, or a splash short of her. `along` is how far beyond (+) or short (-) of the point aimed at,
 * along the line (m): from the splash; or, reaching her, from its height against the height aimed at,
 * by the angle it was falling at; no miss for a strike on the part aimed at. `across` is how far right
 * (+) or left of her bearing it fell, as the gun captain looks (deg). Each is a `ShotFell` event.
 *
 * **The land** (batteries.md, model 2): over a coast, a ball that comes to the ground stops in it (`meetGround`).
 *
 * Nothing draws on chance here: the errors were drawn when the gun fired.
 */
import * as Maths from "../core/maths.ts";
import { advance, FLIGHT_STEP, launch, meetWater, type Flight, type P3 } from "../ballistics/flight.ts";
import { bodyOf, effectiveCrossing, markStrikes, strikes, worksStrikes, type MarkStrike, type Strike, type WorksStrike } from "../ballistics/strike.ts";
import { NEAR_M, worksOf } from "./battery.ts";
import { depthAt } from "../coast/coast.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import { GUN_KINDS, type GunSide, type ShotKind } from "../ship/guns.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import type { World } from "./world.ts";

/** The flight's own step (s), each piece tested whole. */
const FLIGHT_DT = FLIGHT_STEP;
/** How long the god view keeps a fall or a strike (s). */
const EFFECT_MEMORY = 10;

/** Who fired a shot and how it was laid: what the first fall is judged against. */
export interface Laying {
  /** The gun, its side, and its deck as corrected together ("upper", or "quarterdeck" for the quarterdeck and forecastle). */
  gun: string;
  side: GunSide;
  deck: string;
  target: string;
  /** Aimed at her rigging, or not; the height of the point aimed at above the water (m). */
  rigging: boolean;
  aimHeight: number;
  /** At the carriage's limit: he knows it could not be laid as he wanted. */
  laid: "short" | "over" | null;
  /** The broadside it was fired in, if any. */
  salvo?: number;
  /** The muzzle it left (m). */
  origin: { x: number; y: number };
  /** Heated in a battery's furnace (batteries.md, model 5): it may set what it lodges in on fire. */
  heated?: boolean;
}

export interface InFlight extends Laying {
  /** Its number among the shot of the ship that fired it: each ship counts her own, so that one ship's firing renumbers none of another's. */
  id: number;
  /** The vessel that fired it. */
  by: string;
  shot: ShotKind;
  notional: boolean;
  flight: Flight;
  /** Its first fall has been recorded. */
  fell?: boolean;
  /** At a mark: it has been judged effective or not (the-mark-scored.md, K1). */
  crossed?: boolean;
}

export interface Fall extends Laying {
  by: string;
  shot: ShotKind;
  notional: boolean;
  kind: "splash" | "strike" | "passed";
  along: number;
  across: number;
  /** Her true range from the muzzle when it fell (m), and where it fell. */
  range: number;
  /** A strike: the vessel struck and its part; a strike or a pass, its height above the water (m) (T106: where it arrived). */
  struck?: string;
  part?: string;
  z?: number;
  x: number;
  y: number;
  t: number;
}

export interface ShotEffect {
  /** "earth": a ball come to the land (batteries.md, model 2). */
  kind: "graze" | "splash" | "strike" | "earth";
  x: number;
  y: number;
  t: number;
  /** For a strike: what it struck (the canvas or the cask at a mark). */
  part?: "hull" | "sail" | "mast" | "rigging" | "deck" | "canvas" | "cask" | WorksStrike["part"];
  /** For a strike: the ball's height above the water (m), where it struck. */
  z?: number;
  /** For a strike: the flight that made it, so its ruling can mark it (T163). */
  flight?: number;
  /** For a strike on a hull, once ruled (rulings.ts): a hole where the ball went through or lodged, a scar where it glanced (T163). */
  mark?: "hole" | "scar";
}

export interface Gunnery {
  flights: InFlight[];
  effects: ShotEffect[];
  /** First falls not yet taken in by the guns that fired them. */
  falls: Fall[];
  /** The number of the next shot each ship fires, by her id (people-aboard.md, M2). */
  next: Record<string, number>;
}

/** Loose a gun's shot from its muzzle. */
export function loose(world: World, by: string, o: Laying & { kind: string; shot: ShotKind; notional: boolean; at: P3; azimuth: number; elevation: number; carrier: { east: number; north: number }; velocity: number }): InFlight {
  const g = (world.gunnery ??= { flights: [], effects: [], falls: [], next: {} });
  const { kind, at, azimuth, elevation, carrier, velocity, ...rest } = o;
  const id = g.next[by] ?? 1;
  g.next[by] = id + 1;
  const f: InFlight = { ...rest, id, by, flight: launch(GUN_KINDS[kind]!, o.shot, at, azimuth, elevation, carrier, velocity) };
  g.flights.push(f);
  return f;
}

/** Where a target is: a vessel or a sea object, by id. */
function targetAt(world: World, id: string): { x: number; y: number } | null {
  const v = world.ships.find((x) => x.id === id);
  if (v) return { x: v.ship.x, y: v.ship.y };
  const o = world.objects.find((x) => x.id === id) ?? world.batteries?.find((x) => x.id === id);
  return o ? { x: o.x, y: o.y } : null;
}

/** A height missed by, turned into range by the angle the shot is falling at (m, + over), no more than her range. */
function heightToRange(f: Flight, dz: number, range: number): number {
  const slope = Math.max(0.01, -f.vz / Math.max(1, Maths.hypot(f.vx, f.vy)));
  return Math.max(-range, Math.min(range, dz / slope));
}

/** Record a shot's first fall. */
function fall(world: World, s: InFlight, kind: Fall["kind"], at: { x: number; y: number }, along: number, range: number, target: { x: number; y: number }, where: { struck?: string; part?: string; z?: number } = {}): GameEvent {
  s.fell = true;
  const { id: _id, flight: _flight, fell: _fell, crossed: _crossed, ...laying } = s;
  const across = norm180(bearingTo(s.origin, at) - bearingTo(s.origin, target));
  const f: Fall = { ...laying, kind, along, across, range, x: at.x, y: at.y, t: world.t, ...where };
  world.gunnery!.falls.push(f);
  return { t: world.t, type: "ShotFell", significance: 0, data: { ...f } };
}

/** One world step: every shot in flight flies on, and strikes or falls. */
export function stepShot(world: World, dt: number): GameEvent[] {
  const g = world.gunnery;
  if (!g) return [];
  const t = world.t;
  g.effects = g.effects.filter((e) => t - e.t < EFFECT_MEMORY);
  if (!g.flights.length) return [];
  const events: GameEvent[] = [];
  const bodies = world.ships.map((v) => ({ id: v.id, body: bodyOf(v.cls, v.ship) }));
  const marks = world.objects.filter((o) => o.kind === "cask");
  const works = (world.batteries ?? []).map((b) => ({ id: b.id, body: worksOf(world, b) }));
  for (const s of g.flights) {
    const f = s.flight;
    for (let left = dt; left > 1e-9 && f.alive; left -= FLIGHT_DT) {
      const seg = advance(f, Math.min(FLIGHT_DT, left));
      const cone = { radius: f.spread * f.travelled, pellets: f.pellets };
      // The nearest strike along this piece, on any vessel but hers, a mark, or a battery's works.
      let hit: { id: string; strikes: (Strike | MarkStrike | WorksStrike)[]; d: number; works?: true } | null = null;
      for (const b of bodies) {
        if (b.id === s.by) continue;
        const found = strikes(b.body, seg.from, seg.to, cone);
        if (!found.length) continue;
        const d = Maths.hypot(b.body.x - seg.from.x, b.body.y - seg.from.y);
        if (!hit || d < hit.d) hit = { id: b.id, strikes: found, d };
      }
      for (const m of marks) {
        const found = markStrikes(m, seg.from, seg.to, cone);
        if (!found.length) continue;
        const d = Maths.hypot(m.x - seg.from.x, m.y - seg.from.y);
        if (!hit || d < hit.d) hit = { id: m.id, strikes: found, d };
      }
      for (const w of works) {
        if (w.id === s.by) continue;
        const found = worksStrikes(w.body, seg.from, seg.to, cone);
        if (!found.length) continue;
        const d = Maths.hypot(w.body.x - seg.from.x, w.body.y - seg.from.y);
        if (!hit || d < hit.d) hit = { id: w.id, strikes: found, d, works: true };
      }
      const tp = s.fell ? null : targetAt(world, s.target);
      const range = tp ? Maths.hypot(tp.x - s.origin.x, tp.y - s.origin.y) : 0;
      // The land (batteries.md, model 2): a ball that comes to the ground stops in it. Its first fall is told as
      // short of (or beyond) the target by the distance it came to, as a splash is. A ball landing close by a
      // battery is a strike on it for the gunners' nerves (model 3).
      const earth = world.coast && !hit?.works ? meetGround(world, seg) : null;
      if (earth) {
        f.x = earth.x; f.y = earth.y; f.z = earth.z; f.alive = false;
        g.effects.push({ kind: "earth", x: earth.x, y: earth.y, t, z: earth.z });
        if (tp) events.push(fall(world, s, "splash", earth, Maths.hypot(earth.x - s.origin.x, earth.y - s.origin.y) - range, range, tp));
        for (const b of world.batteries ?? []) {
          if (b.id !== s.by && Maths.hypot(b.x - earth.x, b.y - earth.y) <= NEAR_M) {
            events.push({ t, type: "BatteryStruck", significance: 0, data: { by: s.by, gun: s.gun, flight: s.id, from: { ...s.origin }, target: b.id, aimedAt: s.target, shot: s.shot, notional: s.notional, speed: 0, part: "near", z: earth.z, pellets: f.pellets } });
          }
        }
        break;
      }
      if (tp && hit) {
        const st = hit.strikes[0]!, at = { x: seg.to.x, y: seg.to.y };
        const onAim = hit.id === s.target && (hit.works || st.part === "canvas" || st.part === "cask" || (s.rigging ? st.part !== "hull" : st.part === "hull"));
        const along = hit.id !== s.target ? Maths.hypot(at.x - s.origin.x, at.y - s.origin.y) - range : onAim ? 0 : heightToRange(f, st.z - s.aimHeight, range);
        events.push(fall(world, s, "strike", at, along, range, tp, { struck: hit.id, part: st.part, z: st.z }));
      } else if (tp) {
        const d0 = Maths.hypot(seg.from.x - s.origin.x, seg.from.y - s.origin.y), d1 = Maths.hypot(seg.to.x - s.origin.x, seg.to.y - s.origin.y);
        if (d0 < range && d1 >= range) {
          const u = (range - d0) / (d1 - d0), z = seg.from.z + (seg.to.z - seg.from.z) * u;
          const at = { x: seg.from.x + (seg.to.x - seg.from.x) * u, y: seg.from.y + (seg.to.y - seg.from.y) * u };
          if (z >= 0) events.push(fall(world, s, "passed", at, heightToRange(f, z - s.aimHeight, range), range, tp, { z }));
        }
      }
      // At a mark: is it close enough to be called effective (the-mark-scored.md, K1)? Judged once, as it
      // crosses the line through the mark, or as it strikes the mark short of that line.
      const mark = s.crossed ? undefined : marks.find((m) => m.id === s.target);
      if (mark) {
        const inside = hit?.id === mark.id ? true : effectiveCrossing(mark, s.origin, seg.from, seg.to);
        if (inside !== null) {
          s.crossed = true;
          if (inside) events.push({ t, type: "ShotEffective", significance: 0, data: { by: s.by, gun: s.gun, flight: s.id, target: mark.id, from: { ...s.origin } } });
        }
      }
      for (const st of hit?.strikes ?? []) {
        // A strike on a battery's works is ruled by the battery (battery.ts), not by a ship's umpire.
        events.push({ t, type: hit!.works ? "BatteryStruck" : "ShotStruck", significance: 0, data: { by: s.by, gun: s.gun, flight: s.id, from: { ...s.origin }, target: hit!.id, aimedAt: s.target, shot: s.shot, notional: s.notional, speed: Maths.hypot(f.vx, f.vy, f.vz), ...(s.heated ? { heated: true } : {}), ...st } });
        g.effects.push({ kind: "strike", x: f.x, y: f.y, t, part: st.part, z: f.z, flight: s.id });
        if (st.part !== "sail" && st.part !== "canvas" && st.part !== "rigging" && st.part !== "men" && st.part !== "deck") f.alive = false;
      }
      if (!f.alive) break;
      const landing = meetWater(f, seg);
      if (landing) {
        g.effects.push({ kind: landing.kind === "graze" ? "graze" : "splash", x: landing.x, y: landing.y, t });
        if (tp && !s.fell) events.push(fall(world, s, "splash", landing, Maths.hypot(landing.x - s.origin.x, landing.y - s.origin.y) - range, range, tp));
      }
    }
  }
  g.flights = g.flights.filter((s) => s.flight.alive);
  return events;
}

/** The land's height above the water at a point (m): nothing over the sea or the covered sand. */
function groundAt(world: World, pt: { x: number; y: number }): number {
  return Math.max(0, -depthAt(world, pt));
}

/** Where a piece of flight first comes to the land, if it does: found within a few centimetres along the piece. */
function meetGround(world: World, seg: { from: P3; to: P3 }): P3 | null {
  const h = groundAt(world, seg.to);
  if (h <= 0 || seg.to.z > h) return null; // over the water, the sea meets it (meetWater)
  const at = (u: number): P3 => ({ x: seg.from.x + (seg.to.x - seg.from.x) * u, y: seg.from.y + (seg.to.y - seg.from.y) * u, z: seg.from.z + (seg.to.z - seg.from.z) * u });
  let lo = 0, hi = 1;
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2, p = at(mid);
    if (p.z > groundAt(world, p)) lo = mid;
    else hi = mid;
  }
  return at(hi);
}
