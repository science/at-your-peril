/**
 * perceive(): what the captain knows, as his officers would tell him. This is the only way the
 * presentation sees the world, so fog of war slots in here when there are other ships.
 * No true position: at sea without sights there is only dead reckoning.
 */
import { distanceWords } from "../core/distance.ts";
import { compassName, describeRelative, norm180 } from "../core/angles.ts";
import { toKnots, NAUTICAL_MILE } from "../core/units.ts";
import { resolvePreset } from "../ship/ship.ts";
import { beaufortForce, beaufortName } from "../weather/beaufort.ts";
import { seaDescription } from "../weather/sea-state.ts";
import { envOf, type World } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";
import { OBJECT_KINDS } from "../objects/objects.ts";
import { nextTarget } from "../exercise/exercise.ts";
import type { Hand } from "../core/marks.ts";

export interface CaptainView {
  t: number;
  heading: number;
  headingName: string;
  /** By the log: to the nearest half knot. */
  speedKn: number;
  leewayDeg: number;
  heelDeg: number;
  wind: { dirName: string; force: number; forceName: string; relative: string };
  pointOfSail: string;
  sails: string;
  sea: string;
  order: string | null;
  sailOrder: string | null;
  activity: string | null;
  mark: { bearingName: string; distanceNm: number } | null;
  damage: string[];
  /** Buoys and boats in sight: bearing, and range by eye. */
  marks: SightedMark[];
  /** The sea trial in hand, if any. */
  trial: TrialView | null;
}

export interface SightedMark {
  id: string;
  name: string;
  describe: string;
  bearing: number;
  bearingName: string;
  /** "two points on the starboard bow". */
  relative: string;
  /** By eye: to the nearest half cable inside five cables, the nearest cable beyond. */
  rangeCables: number;
}

export interface TrialView {
  title: string;
  next: { name: string; side: Hand | null; what: "start" | "mark" | "gate" | "finish" | "station"; bearingName: string; rangeCables: number } | null;
  /** Seconds since the start (null before it). */
  elapsed: number | null;
  penalties: number;
  finished: boolean;
  total: number | null;
  par: number | null;
  /** The time allowed (s), or null. */
  limit: number | null;
}

/** How far off a buoy or boat can be made out in clear weather (m), by its height. */
const sightRange = (height: number) => (height >= 5 ? 4 : 2.5) * NAUTICAL_MILE;
const CABLE_M = NAUTICAL_MILE / 10;
const byEye = (m: number) => {
  const c = m / CABLE_M;
  return c < 5 ? Math.round(c * 2) / 2 : Math.round(c);
};

export function perceive(world: World): CaptainView {
  const { ship, crew } = world;
  const env = envOf(world);
  const tel = world.tel;
  const twa = norm180(env.wind.dir - ship.heading);
  const force = beaufortForce(toKnots(world.wind.meanSpeed));
  const task = crew.task;
  return {
    t: world.t,
    heading: Math.round(ship.heading) % 360,
    headingName: compassName(ship.heading),
    speedKn: Math.round(toKnots(ship.u) * 2) / 2,
    leewayDeg: Math.round(Math.abs(tel?.leewayDeg ?? 0)),
    heelDeg: Math.round(Math.abs(ship.heel)),
    wind: { dirName: compassName(env.wind.dir), force, forceName: beaufortName(force), relative: describeRelative(twa) },
    pointOfSail: pointOfSail(twa, crew.weatherliness.closeHauledTwa),
    sails: sailsSet(world),
    sea: seaDescription(world.sea.waveHeight),
    order: world.order ? describeOrder(world.order.spec) : null,
    sailOrder: world.sailOrder ? describeOrder(world.sailOrder.spec) : null,
    activity: activity(world),
    mark: task ? {
      bearingName: compassName(Math.atan2(task.mark.x - ship.x, task.mark.y - ship.y) * 180 / Math.PI),
      distanceNm: Math.round(Math.hypot(task.mark.x - ship.x, task.mark.y - ship.y) / NAUTICAL_MILE * 10) / 10,
    } : null,
    damage: Object.entries(ship.sectionsLost).filter(([, lost]) => lost).map(([id]) => sectionName(id)),
    marks: sightedMarks(world),
    trial: trialView(world),
  };
}

function sightedMarks(world: World): SightedMark[] {
  const { ship } = world;
  return world.objects
    .map((o) => ({ o, d: Math.hypot(o.x - ship.x, o.y - ship.y), b: (Math.atan2(o.x - ship.x, o.y - ship.y) * 180) / Math.PI }))
    .filter(({ o, d }) => d <= sightRange(o.height))
    .sort((a, b) => a.d - b.d)
    .map(({ o, d, b }) => ({
      id: o.id, name: o.name, describe: OBJECT_KINDS[o.kind].describe,
      bearing: Math.round((b + 360) % 360), bearingName: compassName(b), relative: describeRelative(norm180(b - ship.heading)), rangeCables: byEye(d),
    }));
}

function trialView(world: World): TrialView | null {
  const ex = world.exercise;
  if (!ex) return null;
  const p = ex.progress;
  const n = nextTarget(ex);
  let next: TrialView["next"] = null;
  if (n) {
    const o = world.objects.find((x) => x.id === n.object);
    const name = n.what === "start" ? "the start line" : n.what === "finish" ? "the finish line" : n.what === "gate" ? "the gate" : o?.name ?? n.object;
    const d = o ? Math.hypot(o.x - world.ship.x, o.y - world.ship.y) : 0;
    const b = o ? (Math.atan2(o.x - world.ship.x, o.y - world.ship.y) * 180) / Math.PI : 0;
    next = { name, side: n.side, what: n.what, bearingName: compassName(b), rangeCables: byEye(d) };
  }
  const startT = p.started ? p.startT : null;
  return {
    title: ex.title, next, elapsed: startT === null ? null : (p.finishT ?? world.t) - startT, penalties: p.penalties,
    finished: p.finished, total: p.finished && startT !== null ? p.finishT! - startT + p.penalties : null, par: ex.par, limit: ex.limit,
  };
}

export function pointOfSail(twa: number, closeHauled: number): string {
  const a = Math.abs(twa);
  const tack = twa >= 0 ? "starboard" : "larboard";
  if (a < closeHauled - 12) return "in the wind's eye";
  if (a <= closeHauled + 10) return `close-hauled on the ${tack} tack`;
  if (a < 80) return `on a close reach, ${tack} tack`;
  if (a <= 100) return `with the wind abeam, ${tack} tack`;
  if (a < 160) return `sailing large, ${tack} tack`;
  return "running before the wind";
}

function sailsSet(world: World): string {
  const { ship, cls } = world;
  for (const name of Object.keys(cls.presets)) {
    const plan = resolvePreset(cls, name);
    const match = cls.sails.every((s) => {
      const now = ship.sails[s.id]!, want = plan[s.id]!;
      const set = now.set && !now.lost;
      return set === (want.set && !now.lost) && (!set || now.reef === want.reef);
    });
    if (match) return name;
  }
  const n = cls.sails.filter((s) => ship.sails[s.id]!.set && !ship.sails[s.id]!.lost).length;
  return `${n} sails set`;
}

export function describeOrder(spec: OrderSpec): string {
  switch (spec.kind) {
    case "steer": return `steer ${compassName(spec.heading)}${spec.distanceNm === undefined ? "" : ` for ${distanceWords(spec.distanceNm)}`}`;
    case "full-and-by": return spec.tack ? `full and by, ${spec.tack} tack` : "full and by";
    case "tack": return "come about";
    case "wear": return "wear ship";
    case "heave-to": return "heave to";
    case "make-sail": return `make sail: ${spec.preset}`;
    case "beat-to": return `beat to ${compassName(spec.bearing)}, ${distanceWords(spec.distanceNm)}`;
    case "sail-course": return "sail the course";
    case "round": return `round ${spec.name}${spec.side ? ` to ${spec.side}` : ""}`;
    case "make-for": return `make for ${spec.name}`;
    case "bring-to": return `bring to by ${spec.name}`;
  }
}

function activity(world: World): string | null {
  const m = world.crew.manoeuvre;
  const parts: string[] = [];
  if (m) parts.push(m.phase === "hove to" ? "hove to" : `${m.kind === "heave-to" ? "heaving to" : m.kind === "tack" ? "tacking" : "wearing"}: ${m.phase}`);
  for (const queue of Object.values(world.crew.sails.lanes)) {
    const a = queue[0];
    if (!a) continue;
    const name = world.cls.sails.find((s) => s.id === a.sail)?.name ?? a.sail;
    const verb = { set: "setting", furl: "furling", reef: "reefing", shake: "shaking out the reefs in" }[a.op];
    parts.push(`${verb} the ${name}`);
  }
  return parts.length ? parts.join("; ") : null;
}

const MAST_NAMES: Record<string, string> = { fore: "fore", main: "main", mizzen: "mizzen" };

/** "fore-topgallant" → "fore topgallant mast", "main-lower" → "mainmast". */
export function sectionName(id: string): string {
  if (id === "bowsprit" || id === "jibboom") return id === "jibboom" ? "jib-boom" : "bowsprit";
  const [mast, level] = id.split("-") as [string, string];
  const m = MAST_NAMES[mast] ?? mast;
  if (level === "lower") return mast === "mizzen" ? "mizzen mast" : `${m}mast`;
  if (level === "top") return `${m} topmast`;
  return `${m} topgallant mast`;
}
