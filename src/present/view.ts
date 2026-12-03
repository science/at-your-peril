/**
 * perceive(): what the captain knows, as his officers would tell him. This is the only way the
 * presentation sees the world, so fog of war slots in here when there are other ships.
 * No true position: at sea without sights there is only dead reckoning.
 */
import { compassName, describeRelative, norm180 } from "../core/angles.ts";
import { toKnots, NAUTICAL_MILE } from "../core/units.ts";
import { resolvePreset } from "../ship/ship.ts";
import { beaufortForce, beaufortName } from "../weather/beaufort.ts";
import { seaDescription } from "../weather/sea-state.ts";
import { envOf, type World } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";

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
}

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
    case "steer": return `steer ${compassName(spec.heading)}`;
    case "full-and-by": return spec.tack ? `full and by, ${spec.tack} tack` : "full and by";
    case "tack": return "come about";
    case "wear": return "wear ship";
    case "heave-to": return "heave to";
    case "make-sail": return `make sail: ${spec.preset}`;
    case "beat-to": return `beat to ${compassName(spec.bearing)}, ${spec.distanceNm} miles`;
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
