/**
 * Her stern and the bank as she rides in the pilot's pool, and her berth shifted (docs/design/the-pilots-channel.md, "Her stern on the bank").
 *
 * Let go near the edge of the pool, she lies clear with her head to the wind; her head turned out by the sweeps, her stern lies up toward the bank, and she took the ground there an hour after high
 * water, in four evenings of eight for a captain who did as he was told (measured, 2026-12-31). All that is wanted to foresee it is known aboard: where the anchor lies by its buoy, the cable out, her own
 * length, the lead over the stern as she swings, and the hour of the tide. So the master says it once, and offers what serves.
 *
 * What serves was tried from the same moment of two of those evenings:
 * - **the cable hove in,** to eleven fathoms, nine or eight: the anchor came home each time, with the sweeps pulling or without, and she was on the bank the sooner;
 * - **the sweeps laid in,** her head let go back to the wind: she lay clear, but took the ground as she got under way with her head the wrong way;
 * - **weighed, pulled down the channel by the sweeps, and let go again** (`shiftBerth`): she lay clear till the bar shut. It is ten or twelve minutes' work.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { NAUTICAL_MILE, YARD } from "../core/units.ts";
import { depthAt, tideHeight } from "../coast/coast.ts";
import type { Pt } from "../core/relative.ts";
import { COMMON_SCOPE, HAWSE_HEIGHT, hawseOf, letGoAgain, tackleOf, weigh, type AnchorState } from "./anchors.ts";
import { barWater, channelStage } from "./channel.ts";
import { shutIn } from "./channel-sand.ts";
import { GETTING_OUT } from "./ferry.ts";
import { noticed, type FindingKind } from "./findings.ts";
import { aimAbout, ANCHORS, dropAim, keepAim, type KeptAim } from "./kept.ts";
import { draughtOf } from "./lighten.ts";
import { moorHer } from "./moor.ts";
import type { Seen } from "./officers.ts";
import { giveWayTogether, lyingOnOars, sweepsOut } from "./sweeps.ts";
import type { GameEvent } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Her cable comes to lead down the wind, whatever way it leads now: and with the sweeps pulling one minute and not the next, it leads as much as two points to either side of that, and her head lies as far from where it is held. ESTIMATES, by seven evenings. */
const YAWS = 22.5;
/** The leads of the cable tried between now's and the wind's. */
const LEADS = 4;
/** From her hawse to her heel, as a part of her length: the keel is tried at 0.45 of it from the middle (sailing/ground.ts). */
const TO_HEEL = 0.95;
/** Her head within this of the way out (deg), it has been turned: a gust carries it to and fro. */
const HEAD_OUT = 45;
/** So long the work takes, at the most (s). ESTIMATE. */
const THE_WORK = 900;
/** Off the ground so long (s), she lies easy again. */
const LIES_EASY = 300;
/** The distances he would shift her (yards), the least that serves. */
const FARTHER = [100, 150, 200];
/** On the ground so long (s), she is not coming off by the capstan and the sweeps. ESTIMATE. */
const STUCK = 600;
/** Under this (m/s) she is stopped. */
const STOPPED = 0.25;

const outOf = (world: World): number => norm360(world.channel!.line + 180);
const rad = (deg: number): number => (deg * Math.PI) / 180;
const from = (p: Pt, deg: number, d: number): Pt => ({ x: p.x + d * Maths.sin(rad(deg)), y: p.y + d * Maths.cos(rad(deg)) });
const riding = (v: Vessel): AnchorState | undefined => tackleOf(v).find((a) => a.where === "down" && !a.lead && a.at);

/**
 * When the ebb may leave her heel on the ground (game time, s), looked for till `until`, riding at the full length of her cable to an anchor at `at`, the cable leading as it does now (`leads`, deg, from
 * the anchor), or down the wind, or between. A touch while the tide makes is nothing: it lifts her again.
 */
function touches(world: World, v: Vessel, at: Pt, out: number, leads: number, head: number, until: number): number | null {
  const reach = Math.sqrt(Math.max(0, out * out - (Math.max(0, depthAt(world, at)) + HAWSE_HEIGHT) ** 2)), now = tideHeight(world, world.t, at), wind = norm180(world.wind.meanDir + 180 - leads), way = Math.sign(wind) || 1;
  let bank = -Infinity;
  for (let k = -1; k <= LEADS + 1; k++) {
    const lead = leads + (k < 0 ? -way * YAWS : k > LEADS ? wind + way * YAWS : (k / LEADS) * wind);
    for (const h of [-1, -0.5, 0, 0.5, 1]) bank = Math.max(bank, now - depthAt(world, from(from(at, lead, reach), head + 180 + h * YAWS, TO_HEEL * v.cls.hull.lwl)));
  }
  const wants = bank + draughtOf(v);
  let high = world.t, most = now;
  for (let t = world.t; t <= until; t += 300) { const h = tideHeight(world, t, at); if (h > most) { most = h; high = t; } }
  for (let t = high; t <= until; t += 60) if (tideHeight(world, t, at) < wants) return t;
  return null;
}
const leadsNow = (v: Vessel, at: Pt): number => { const h = hawseOf(v); return norm360((Maths.atan2(h.x - at.x, h.y - at.y) * 180) / Math.PI); };

/** At anchor in the pool, afloat: when her stern may be on the bank as she lies now, before the bar shuts. Null if it will not be. */
export function sternOnBank(world: World): number | null {
  const v = ours(world), a = riding(v), bar = barWater(world);
  if (!world.channel || !bar || !a || !v.crew.moored || v.ship.aground || channelStage(world) !== "pool" || world.t >= bar.until) return null;
  return touches(world, v, a.at!, a.out, leadsNow(v, a.at!), v.ship.heading, bar.until);
}

/** How far down the channel (m) she is to be pulled to lie clear till the bar shuts. Null if no distance he would try serves. */
function farEnough(world: World): number | null {
  const v = ours(world), a = riding(v), bar = barWater(world);
  if (!a || !bar) return null;
  const leads = leadsNow(v, a.at!), hawse = hawseOf(v);
  for (const yards of FARTHER) {
    const at = from(hawse, outOf(world), yards * YARD), depth = depthAt(world, at);
    if (depth > draughtOf(v) && touches(world, v, at, COMMON_SCOPE * depth, leads, outOf(world), bar.until) === null) return yards * YARD;
  }
  return null;
}

const headOut = (world: World, v: Vessel): boolean => sweepsOut(v) && Math.abs(norm180(v.ship.heading - outOf(world))) <= HEAD_OUT;

/** Whether he has said it of the anchor she rides to. */
export const sternTold = (world: World): boolean => { const a = riding(ours(world)); return !!a && !!world.officers.memory[`stern-bank|${Math.round(a.letGoAt ?? 0)}`]; };

/** The master's, her head turned out and lying to it: her stern will be on the bank before she is away. Once for each time she anchors. */
export function sternChecks(world: World): Seen[] {
  const v = ours(world), a = riding(v), bar = barWater(world);
  const asked = world.officers.inquiry?.kind === "stern-bank"; // his question stands though a gust has her head
  if (!world.channel || !a || !bar || !a.bitten || !(asked || (headOut(world, v) && !sternTold(world))) || shutIn(world) || aimAbout(world, ANCHORS) || tackleOf(v).some((x) => x.work && x.where !== "stowed")) return [];
  // Lifting and touching on the making tide: the pilot has told what that is (channel-sand.ts). When she lies easy.
  if (world.channel.sand && world.t - world.channel.sand.last < LIES_EASY) return [];
  // She should be weighing by then for the bar: a bank that she comes to after it is nothing to her.
  const weighs = bar.until - GETTING_OUT;
  if (world.t + THE_WORK > weighs) return [];
  const t = sternOnBank(world);
  if (t === null || t > weighs) return [];
  const far = farEnough(world), heel = from(v.ship, v.ship.heading + 180, 0.45 * v.cls.hull.lwl);
  return [noticed("stern-bank", {
    grace: 0, matter: String(Math.round(a.letGoAt ?? 0)), facts: { at: String(Math.round(t)), under: (depthAt(world, heel) - draughtOf(v)).toFixed(1), ...(far ? { yards: String(Math.round(far / YARD)) } : {}) },
    proposal: far ? { kind: "anchor", deck: { kind: "anchor", what: "shift" } } : { kind: "anchor", deck: { kind: "anchor", what: "weigh" } },
  })];
}

export type Shifted = { ok: true; yards: number } | { ok: false; why: "not here" | "aground" | "not anchored" | "sweeps" | "lies well" | "no room" | "no men" };
/** Weighed, pulled down the channel and let go again: an aim in hand (kept.ts, "shift"). */
export function shiftBerth(world: World): Shifted {
  const v = ours(world), a = riding(v);
  if (!world.channel || channelStage(world) !== "pool") return { ok: false, why: "not here" };
  if (v.ship.aground) return { ok: false, why: "aground" };
  if (!a || !v.crew.moored) return { ok: false, why: "not anchored" };
  if (sternOnBank(world) === null) return { ok: false, why: "lies well" };
  if (!headOut(world, v)) return { ok: false, why: "sweeps" };
  const far = farEnough(world);
  if (far === null) return { ok: false, why: "no room" };
  const down = tackleOf(v).filter((x) => x.where === "down" && !x.lead);
  if (!down.map((x) => weigh(world, v, x.id).ok).every(Boolean)) return { ok: false, why: "no men" };
  v.afterWeigh = [{ kind: "steer", heading: outOf(world), distanceNm: far / NAUTICAL_MILE, sweeps: "run" }];
  keepAim(world, { about: ANCHORS, want: "shift", anchor: a.id, heading: outOf(world), owner: "master" });
  return { ok: true, yards: Math.round(far / YARD) };
}
export const shifting = (world: World): KeptAim | undefined => { const a = aimAbout(world, ANCHORS); return a?.want === "shift" ? a : undefined; };

/** What the pilot and the master say of a ship on her way in, or of where to let go: she is the master's just now, and he knows where he is going. */
const HIS_AFFAIR = new Set<FindingKind>(["pool-near", "short-of-pool", "near-entry", "coming-in-one", "off-the-line", "channel-pace", "turn-her-out", "losing-water", "let-go-here"]);
/** The pilot looks only every few seconds (pilotage.ts), and what he last saw stands till then: it is not to be said just after the anchor is gone. */
const JUST_GONE = 30;
export const hisAffair = (world: World, kind: FindingKind): boolean => HIS_AFFAIR.has(kind) && (!!shifting(world) || tackleOf(ours(world)).some((a) => a.where === "down" && a.letGoAt !== undefined && world.t - a.letGoAt < JUST_GONE));

/** Each step (seeing-done.ts): the distance made and her way off her, the anchor is let go again and her head held to the way out. */
export function shiftAim(world: World, aim: KeptAim): GameEvent[] {
  const v = ours(world), a = tackleOf(v).find((x) => x.id === aim.anchor), left = (): GameEvent[] => { dropAim(world, ANCHORS); return []; };
  // Her heel may touch as the cable comes in, which draws her ahead and off it again: not left off for that, unless she stays.
  if (!a || (v.ship.aground && world.t - v.ship.aground.since > STUCK) || !sweepsOut(v) || v.comingTo) return left();
  // Not off the ground yet; or the weighing belayed.
  if (a.where === "down") return a.work?.kind === "heave" && a.work.weigh ? [] : left();
  if (v.afterWeigh) return [];
  const order = v.order?.spec, his = !order || (order.kind === "steer" && Math.abs(norm180(order.heading - aim.heading!)) < 1);
  // Another course, or sail: she is the captain's to take where he will.
  if (!his) return left();
  if (!lyingOnOars(v) || Math.abs(v.ship.u) > STOPPED) return [];
  const r = letGoAgain(world, v, a.id);
  if (!r) return [];
  dropAim(world, ANCHORS);
  giveWayTogether(v);
  moorHer(world, aim.heading!);
  return [{ t: world.t, type: "AnchorLetGo", significance: 2, data: { anchor: a.id, depth: r.depth, to: r.to } }];
}
