/**
 * The shot in the world (docs/design/gunnery.md, model 4; D5).
 *
 * Each gun fired looses its shot (`loose`), which flies in short steps (`src/ballistics/flight.ts`)
 * against every other vessel as she lies (`src/ballistics/strike.ts`): through her sails, into her hull
 * or a mast; or it grazes the sea, ricochets and at last sinks. Each strike is an event (`ShotStruck`)
 * for the umpires' rulings to come (D8); each fall and strike is kept a few seconds for the god view.
 * Blank powder's shot is notional: flown and struck the same, marked so.
 *
 * Nothing draws on chance here: the errors were drawn when the gun fired.
 */
import { advance, launch, meetWater, type Flight, type P3 } from "../ballistics/flight.ts";
import { bodyOf, strikes } from "../ballistics/strike.ts";
import { GUN_KINDS, type ShotKind } from "../ship/guns.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import type { World } from "./world.ts";

/** The flight's own step (s): about 11 m at the muzzle, each piece tested whole. */
const FLIGHT_DT = 0.02;
/** How long the god view keeps a fall or a strike (s). */
const EFFECT_MEMORY = 10;

export interface InFlight {
  id: number;
  /** The vessel that fired it, the gun, and what it was fired at. */
  by: string;
  gun: string;
  target: string;
  shot: ShotKind;
  notional: boolean;
  flight: Flight;
}

export interface ShotEffect {
  kind: "graze" | "splash" | "strike";
  x: number;
  y: number;
  t: number;
  /** For a strike: what it struck. */
  part?: "hull" | "sail" | "mast";
}

export interface Gunnery {
  flights: InFlight[];
  effects: ShotEffect[];
  next: number;
}

/** Loose a gun's shot from its muzzle. */
export function loose(world: World, by: string, o: { gun: string; target: string; kind: string; shot: ShotKind; notional: boolean; at: P3; azimuth: number; elevation: number; carrier: { east: number; north: number }; velocity: number }): InFlight {
  const g = (world.gunnery ??= { flights: [], effects: [], next: 1 });
  const f: InFlight = { id: g.next++, by, gun: o.gun, target: o.target, shot: o.shot, notional: o.notional, flight: launch(GUN_KINDS[o.kind]!, o.shot, o.at, o.azimuth, o.elevation, o.carrier, o.velocity) };
  g.flights.push(f);
  return f;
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
  for (const s of g.flights) {
    const f = s.flight;
    for (let left = dt; left > 1e-9 && f.alive; left -= FLIGHT_DT) {
      const seg = advance(f, Math.min(FLIGHT_DT, left));
      const cone = { radius: f.spread * f.travelled, pellets: f.pellets };
      // The nearest strike along this piece, on any vessel but hers.
      let hit: { id: string; strikes: ReturnType<typeof strikes>; d: number } | null = null;
      for (const b of bodies) {
        if (b.id === s.by) continue;
        const found = strikes(b.body, seg.from, seg.to, cone);
        if (!found.length) continue;
        const d = Math.hypot(b.body.x - seg.from.x, b.body.y - seg.from.y);
        if (!hit || d < hit.d) hit = { id: b.id, strikes: found, d };
      }
      for (const st of hit?.strikes ?? []) {
        events.push({ t, type: "ShotStruck", significance: 0, data: { by: s.by, gun: s.gun, target: hit!.id, aimedAt: s.target, shot: s.shot, notional: s.notional, speed: Math.hypot(f.vx, f.vy, f.vz), ...st } });
        g.effects.push({ kind: "strike", x: f.x, y: f.y, t, part: st.part });
        if (st.part !== "sail") f.alive = false;
      }
      if (!f.alive) break;
      const landing = meetWater(f, seg);
      if (landing) g.effects.push({ kind: landing.kind === "graze" ? "graze" : "splash", x: landing.x, y: landing.y, t });
    }
  }
  g.flights = g.flights.filter((s) => s.flight.alive);
  return events;
}
