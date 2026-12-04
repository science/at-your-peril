/**
 * The god-view frame: everything true about the world at one step, as plain JSON, for the dev
 * visualizer and recordings. Unlike perceive() it holds true positions, forces, every yard and
 * the crew's intent. Taking a snapshot only reads the world: it never draws from the RNG.
 *
 * The frame is a contract. Viewers and recordings depend on it, not on World, so it is versioned
 * and only grows by adding fields.
 */
import { toDeg } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { toKnots } from "../core/units.ts";
import { desiredHeading, type HelmOrder } from "../crew/helmsman.ts";
import type { Force, ForceSource } from "../sailing/step.ts";
import { seaYawSpectrum } from "../sea/effects.ts";
import type { MastId, SailKind, TrimGroupId, TrimMode } from "../ship/types.ts";
import { beaufortForce } from "../weather/beaufort.ts";
import { envOf, type GameEvent, type World } from "../orders/world.ts";
import { describeEvent } from "../present/text.ts";
import { describeOrder, perceive, type CaptainView } from "../present/view.ts";

export const FRAME_VERSION = 1;

export interface Frame {
  v: typeof FRAME_VERSION;
  /** Game time (s) and step number. */
  t: number;
  step: number;
  wind: {
    /** Direction the wind blows from (deg true) and speed (m/s), gust and veer included. */
    dir: number;
    speed: number;
    meanDir: number;
    meanSpeed: number;
    gust: number;
    veer: number;
    force: number;
  };
  sea: { waveHeight: number; period: number };
  current: { east: number; north: number };
  /**
   * Where the world's (0, 0) lies on the globe, for the latitude and longitude grid. Snapshots
   * always carry it; recordings made before it was added (2026-12-03) do not.
   */
  chart: { origin: LatLon };
  ships: ShipFrame[];
  /** Buoys, mark boats and other things in the sea (added 2026-12-03; absent in older recordings). */
  objects: ObjectFrame[];
  /** Events raised by the step this frame follows, with the officers' words (null if unremarked). */
  events: FrameEvent[];
  /** Reserved for gunnery: shot in flight, and effects such as splashes and smoke. */
  projectiles: unknown[];
  effects: unknown[];
}

export interface ObjectFrame {
  id: string;
  name: string;
  kind: string;
  pose: { x: number; y: number; heading: number };
  /** A capsule: a segment of half-length `half` along the heading, swept by `radius` (m). */
  footprint: { half: number; radius: number };
  height: number;
  /** Something is in contact with it now. */
  touching: boolean;
}

export type FrameEvent = GameEvent & { text: string | null };

export interface ShipFrame {
  id: string;
  name: string;
  classId: string;
  className: string;
  dims: { lwl: number; beam: number; clrX: number };
  /** Masts by station (m forward of midships). */
  masts: { id: MastId; x: number }[];
  /** True position (m, x east, y north), heading (deg true), heel (deg, + to starboard). */
  pose: { x: number; y: number; heading: number; heel: number };
  motion: {
    /** Through the water (m/s, body axes) and yaw rate (deg/s). */
    u: number; v: number; r: number;
    speedKn: number; sogKn: number; cogDeg: number; leewayDeg: number;
  };
  /** Angle and the angle ordered (deg, + turns her to starboard), within the stops at ±max. */
  rudder: { angle: number; cmd: number; max: number };
  apparent: { awa: number; aws: number; twa: number; tws: number };
  trim: Record<TrimGroupId, { brace: number; mode: TrimMode }>;
  sails: {
    id: string; name: string; mast: MastId; kind: SailKind; trim: TrimGroupId;
    area: number; ceX: number; ceZ: number;
    set: boolean; reef: number; lost: boolean;
    /** Force in body axes (N), or null when not drawing. */
    force: { x: number; y: number } | null;
  }[];
  sections: { id: string; mast: MastId; level: number; stress: number; lost: boolean }[];
  forces: Record<ForceSource | "total", Force>;
  crew: {
    order: string | null;
    sailOrder: string | null;
    manoeuvre: { kind: string; phase: string } | null;
    helm: HelmOrder;
    /** The heading the helmsman is steering for, or null when he holds the rudder or a turn. */
    targetHeading: number | null;
    /** The job in hand on each mast. */
    work: { lane: string; sail: string; op: string; progress: number }[];
  };
  nav: {
    closeHauledTwa: number;
    madeGoodTwa: number;
    mark: { x: number; y: number; arrival: number; lane: number } | null;
  };
  /** What the captain is told, for comparison with the truth. */
  captain: CaptainView;
}

const MAST_ORDER: MastId[] = ["bowsprit", "fore", "main", "mizzen"];

export function snapshot(world: World, events: GameEvent[] = []): Frame {
  const env = envOf(world);
  return {
    v: FRAME_VERSION,
    t: world.t,
    step: Math.round(world.t / 0.5),
    wind: {
      dir: env.wind.dir,
      speed: env.wind.speed,
      meanDir: world.wind.meanDir,
      meanSpeed: world.wind.meanSpeed,
      gust: world.wind.gust,
      veer: world.wind.veer,
      force: beaufortForce(toKnots(world.wind.meanSpeed)),
    },
    sea: { waveHeight: world.sea.waveHeight, period: seaYawSpectrum(world.sea.waveHeight).period },
    current: { ...world.current },
    chart: { origin: { ...world.origin } },
    ships: [shipFrame(world)],
    objects: world.objects.map((o) => ({
      id: o.id, name: o.name, kind: o.kind, pose: { x: o.x, y: o.y, heading: o.heading },
      footprint: { ...o.footprint }, height: o.height, touching: !!world.contacts.touching[o.id],
    })),
    events: events.map((e) => ({ ...(JSON.parse(JSON.stringify(e)) as GameEvent), text: describeEvent(e, world) })),
    projectiles: [],
    effects: [],
  };
}

function shipFrame(world: World): ShipFrame {
  const { ship, cls, crew, tel } = world;
  const env = envOf(world);
  const helm = crew.helm.order;
  const target = helm.kind === "course" || helm.kind === "wind" ? desiredHeading(helm, env, ship.heading) : null;
  const masts = MAST_ORDER.map((id) => ({
    id,
    x: id === "bowsprit" ? cls.hull.lwl / 2 : cls.sails.find((s) => s.mast === id && s.kind === "square")?.ceX ?? 0,
  }));
  const zero = { x: 0, y: 0, n: 0 };
  const forces = tel?.forces ?? {
    sails: zero, windage: zero, resistance: zero, hullLift: zero, crossflow: zero,
    inducedDrag: zero, rudder: zero, yawDamping: zero, total: zero,
  };
  return {
    id: ship.name.toLowerCase(),
    name: ship.name,
    classId: cls.id,
    className: cls.name,
    dims: { lwl: cls.hull.lwl, beam: cls.hull.beam, clrX: cls.hull.clrX },
    masts,
    pose: { x: ship.x, y: ship.y, heading: ship.heading, heel: ship.heel },
    motion: {
      u: ship.u, v: ship.v, r: toDeg(ship.r),
      speedKn: tel?.speedKn ?? toKnots(ship.u), sogKn: tel?.sogKn ?? 0, cogDeg: tel?.cogDeg ?? ship.heading,
      leewayDeg: tel?.leewayDeg ?? 0,
    },
    rudder: { angle: ship.rudder, cmd: Math.max(-cls.rudder.maxAngle, Math.min(cls.rudder.maxAngle, ship.rudderCmd)), max: cls.rudder.maxAngle },
    apparent: { awa: tel?.awa ?? 0, aws: tel?.aws ?? 0, twa: tel?.twa ?? 0, tws: tel?.tws ?? 0 },
    trim: JSON.parse(JSON.stringify(ship.trim)) as ShipFrame["trim"],
    sails: cls.sails.map((s) => {
      const st = ship.sails[s.id]!;
      const f = tel?.sailForces[s.id];
      return {
        id: s.id, name: s.name, mast: s.mast, kind: s.kind, trim: s.trim, area: s.area, ceX: s.ceX, ceZ: s.ceZ,
        set: st.set, reef: st.reef, lost: st.lost, force: f ? { x: f.x, y: f.y } : null,
      };
    }),
    sections: cls.sections.map((sec) => ({
      id: sec.id, mast: sec.mast, level: sec.level,
      stress: tel?.sectionStress[sec.id] ?? 0, lost: !!ship.sectionsLost[sec.id],
    })),
    forces: JSON.parse(JSON.stringify(forces)) as ShipFrame["forces"],
    crew: {
      order: world.order ? describeOrder(world.order.spec) : null,
      sailOrder: world.sailOrder ? describeOrder(world.sailOrder.spec) : null,
      manoeuvre: crew.manoeuvre ? { kind: crew.manoeuvre.kind, phase: crew.manoeuvre.phase } : null,
      helm: { ...helm },
      targetHeading: target,
      work: Object.entries(crew.sails.lanes).flatMap(([lane, q]) => {
        const a = q[0];
        return a ? [{ lane, sail: a.sail, op: a.op, progress: a.duration > 0 ? Math.min(1, a.elapsed / a.duration) : 1 }] : [];
      }),
    },
    nav: {
      closeHauledTwa: crew.weatherliness.closeHauledTwa,
      madeGoodTwa: crew.weatherliness.madeGoodTwa,
      mark: crew.task ? { ...crew.task.mark, arrival: crew.task.arrival, lane: crew.task.lane } : null,
    },
    captain: perceive(world),
  };
}
