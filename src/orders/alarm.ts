/**
 * The alarm along the coast (docs/design/the-week.md, model 4; WK4). The signal posts (vigies) on the headlands of
 * the bay of Saint-Brieuc, west to east, each passing the alarm to its neighbours once it has it: by day by smoke
 * and flags, 10 to 25 minutes a hop; by night by fire, 20 to 45; in thick weather by bells and a mounted messenger,
 * an hour for each 10 km (Decided here, 3). Each hop's time is drawn when the alarm reaches the post that passes
 * it, from a stream of its own, so a level with posts draws nothing from the world's dice for them.
 *
 * A battery is alarmed from along the coast once its district's post has the alarm: T85's commander reads
 * `alarmReached` and raises its own `BatteryAlarmed` with why "coast". The other way, a battery's commander alarmed
 * by what he sees gives the alarm at his district's post (`stepAlarm`), unless the word came along the coast.
 */
import * as Maths from "../core/maths.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { chartedDepth } from "../coast/coast.ts";
import { place, placeAt } from "../coast/places.ts";
import { lightsShow } from "../weather/light.ts";
import { visibleDistance } from "../weather/visibility.ts";
import { eyeOf, lightClarity, lightNow, POSTS, seeing } from "./clarity.ts";
import type { Battery } from "./battery.ts";
import { ours, seedFor, type GameEvent, type World } from "./world.ts";

/** How the alarm reached a post: smoke and flags by day, fire by night, bells and a messenger in thick weather. */
export type AlarmBy = "smoke" | "fire" | "bells";

export interface Post {
  /** Its place's id (`src/coast/places.ts`), its name, and where it stands in the world's plane (m). */
  id: string;
  name: string;
  x: number;
  y: number;
  /** Its height above the sea (m): above mean sea level, from the coast's chart; 0 with no coast. */
  height: number;
  /** The district it watches for (the week's districts, `src/exercise/week-bay.ts`). */
  district: string;
  /** The posts either side of it along the coast, west first. */
  neighbours: string[];
  /** When it had the alarm (s, game time), and how. */
  alarmedAt?: number;
  by?: AlarmBy;
  /** Our deck has reported its smoke or its fire. */
  seenTold?: true;
}

export interface AlarmState {
  posts: Post[];
  /** The hops on their way: the post to be alarmed, when, and how. */
  due: { post: string; at: number; by: AlarmBy }[];
}

/** The posts west to east round the bay, and the district each watches for. */
export const POST_DISTRICT: Readonly<Record<string, string>> = {
  brehat: "brehat", plouezec: "saint-quay", "saint-quay": "saint-quay", roselier: "saint-brieuc",
  "cap-erquy": "erquy", frehel: "frehel", "saint-cast": "saint-cast",
};

/** The post a district's battery gives the alarm at (Saint-Quay's district has two: Saint-Quay's own). */
const DISTRICT_POST: Readonly<Record<string, string>> = {
  brehat: "brehat", "saint-quay": "saint-quay", "saint-brieuc": "roselier", erquy: "cap-erquy", frehel: "frehel", "saint-cast": "saint-cast",
};

/** Mean sea level above chart datum at Saint-Quay (m; its Z0). */
const MEAN_SEA_LEVEL = 6.49;

/** A hop's time by day and by night (minutes, drawn evenly between), and the messenger's pace in thick weather (m/s). */
const BY_DAY = [10, 25], BY_NIGHT = [20, 45], MESSENGER = 10_000 / 3600;

/** A signal post's smoke stands this far above it (m), and its fire is seen this far on a dark clear night (m). ESTIMATES. */
const SMOKE_RISE = 40, FIRE_RANGE = 8 * NAUTICAL_MILE;

/** The coast's posts in a world, none alarmed. */
export function createAlarm(world: World): AlarmState {
  const ids = Object.keys(POST_DISTRICT);
  const posts = ids.map((id, i): Post => {
    const at = placeAt(world, id);
    const height = world.coast ? Math.max(0, -chartedDepth(world, at) - MEAN_SEA_LEVEL) : 0;
    return {
      id, name: place(id).name, x: at.x, y: at.y, height, district: POST_DISTRICT[id]!,
      neighbours: [ids[i - 1], ids[i + 1]].filter((n): n is string => n !== undefined),
    };
  });
  return { posts, due: [] };
}

export function postOf(world: World, id: string): Post | undefined {
  return world.alarm?.posts.find((p) => p.id === id);
}

/** The way the alarm goes now: by bells in thick weather, by fire once lights show, else by smoke. */
function wayNow(world: World): AlarmBy {
  if (visibleDistance(world.visibility) < NAUTICAL_MILE) return "bells";
  return lightsShow(lightNow(world)) ? "fire" : "smoke";
}

/** How long the alarm takes from one post to the next (s), drawn from the alarm's own stream. */
function hopTime(world: World, from: Post, to: Post, by: AlarmBy): number {
  if (by === "bells") return Maths.hypot(to.x - from.x, to.y - from.y) / MESSENGER;
  const [lo, hi] = by === "fire" ? BY_NIGHT : BY_DAY;
  const u = new Rng(seedFor(world.rng, `alarm:${from.id}:${to.id}`)).next();
  return (lo! + (hi! - lo!) * u) * 60;
}

/**
 * The alarm given at a post now (it saw a ship of war close in, a raid, a vessel taken, or its district's battery
 * was alarmed): the post takes it, and its neighbours' hops are drawn. Null if it had it already.
 */
export function giveAlarm(world: World, id: string, by: AlarmBy = wayNow(world)): GameEvent | null {
  const post = postOf(world, id);
  if (!post || post.alarmedAt !== undefined) return null;
  post.alarmedAt = world.t;
  post.by = by;
  const next = wayNow(world);
  for (const n of post.neighbours) {
    const to = postOf(world, n)!;
    if (to.alarmedAt === undefined) world.alarm!.due.push({ post: n, at: world.t + hopTime(world, post, to, next), by: next });
  }
  return { t: world.t, type: "PostAlarmed", significance: 0, data: { post: id, name: post.name, district: post.district, by } };
}

/** Whether the alarm has come to a battery's district along the coast. */
export function alarmReached(world: World, battery: Battery): boolean {
  if (!battery.district || !world.alarm) return false;
  return world.alarm.posts.some((p) => p.district === battery.district && p.alarmedAt !== undefined);
}

/**
 * Each step: the hops come due, and a battery alarmed this step by what it saw gives the alarm at its district's
 * post (not one alarmed by the coast's word, which would only echo it).
 */
export function stepAlarm(world: World, events: readonly GameEvent[]): GameEvent[] {
  const alarm = world.alarm;
  if (!alarm) return [];
  const out: GameEvent[] = [];
  for (const e of events) {
    if (e.type !== "BatteryAlarmed" || e.data?.why === "coast") continue;
    const district = world.batteries?.find((x) => x.id === e.data?.battery)?.district;
    const given = district && DISTRICT_POST[district] ? giveAlarm(world, DISTRICT_POST[district]!) : null;
    if (given) out.push(given);
  }
  const now = alarm.due.filter((d) => d.at <= world.t);
  alarm.due = alarm.due.filter((d) => d.at > world.t);
  for (const d of now) {
    const given = giveAlarm(world, d.post, d.by);
    if (given) out.push(given);
  }
  return out;
}

/**
 * What our deck sees of the alarm (model 4, "Seen"): an alarmed post's smoke by day, its fire by night, each reported
 * once by the officer of the watch when it is first made out. A post alarmed by bells shows nothing.
 */
export function watchPosts(world: World): GameEvent[] {
  if (!world.alarm || world.forecast) return [];
  const me = ours(world), out: GameEvent[] = [];
  for (const p of world.alarm.posts) {
    if (p.alarmedAt === undefined || p.seenTold || p.by === "bells") continue;
    const by = lightsShow(lightNow(world)) ? "fire" : "smoke";
    const made = by === "smoke"
      ? POSTS.some((post) => seeing(world, me, post, { id: `${p.id}:smoke`, x: p.x, y: p.y, height: p.height + SMOKE_RISE }).clarity > 0)
      : POSTS.some((post) => lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, post) }, { x: p.x, y: p.y, range: FIRE_RANGE, height: p.height + 5 }) > 0);
    if (!made) continue;
    p.seenTold = true;
    out.push({ t: world.t, type: "AlarmSeen", significance: 1, data: { post: p.id, name: p.name, by } });
  }
  return out;
}
