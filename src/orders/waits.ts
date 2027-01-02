/**
 * What the captain may wait for besides the light, the dark, the boat and an hour (docs/review/misread-orders.md): whether it has come, when the officers look
 * for it, and whether it is to be had at all before the wait would be a night's. `waitFor` (cli/session.ts) runs the time on; the words are present/wait-words.ts.
 *
 * - The wait ends at the thing itself (the tide as it turns, the water as it is on the bar). What is told beforehand is the officers' reckoning of it.
 * - A thing is **not to be had** when it does not come within `LONGEST` (for the bar, `BAR_SOON`: a shut bar is shut for the rest of the tide), or, for the
 *   surf and the moon, not before day breaks. Then nothing is run on.
 */
import * as Maths from "../core/maths.ts";
import { tideTurns } from "../coast/coast.ts";
import { isUp, moonPhase, risings } from "../core/sky.ts";
import { FALL_TAU, windSea } from "../weather/sea-state.ts";
import { toKnots } from "../core/units.ts";
import { barWater } from "./channel.ts";
import { momentOf } from "./clarity.ts";
import { ferryLeft, shuttles, soldiersOf } from "./ferry.ts";
import { SAFE_WAY } from "../crew/boats.ts";
import { errandBoat, SURF_MOST } from "./landing.ts";
import { floatsAt } from "./master-asks.ts";
import { masterTides } from "./pilotage.ts";
import { nextDay } from "./raid-council.ts";
import { surfNow } from "./surf-counsel.ts";
import { marksSeen } from "./channel-sight.ts";
import { ours, type World } from "./world.ts";

export const WAIT_THINGS = ["bar", "afloat", "high-water", "low-water", "tide", "ebb", "flood", "moonset", "moonrise", "boats", "surf", "rock", "way"] as const;
export type WaitThing = (typeof WAIT_THINGS)[number];
export const isThing = (what: string): what is WaitThing => (WAIT_THINGS as readonly string[]).includes(what);

/** Longer than this (s) nobody lies waiting for a turn of the tide: he is told the hour, and may be called at it. ESTIMATE. */
const LONGEST = 8 * 3600;
/** Water on the bar no sooner than this (s) is another tide's. ESTIMATE. */
const BAR_SOON = 4 * 3600;

export type WaitLook =
  /** It is so now. */
  | { is: "here" }
  /** To be waited for: `at`, when it comes (game time), where that is known; `told`, when the officers look for it. */
  | { is: "coming"; at?: number; told?: number }
  /** Not to be had: why, and when it will be, if he can say. */
  | { is: "not"; why: "none" | "late" | "day" | "wind" | "far" | "never" | "lying" | "dark"; told?: number };

const moonUp = (world: World): boolean => (world.sky?.dark ? world.sky.moonUp : isUp("moon", momentOf(world), world.origin));

/** The jolly boat away with her light, to lie at the bar or lead: she does not come back to us. */
const jollyLies = (world: World): boolean => ["lowering", "going", "lying", "leading"].includes(world.channel?.guide?.stage ?? "");
/** A boat of ours still to come back: on an errand to the shore or about to go on one, kept going to and fro (ferry.ts), or coming from the bar. */
export function boatsOut(world: World): boolean {
  const f = soldiersOf(world)?.ferried, more = ferryLeft(world) > 0;
  return !!errandBoat(world) || !!ours(world).boats.landAfter?.length || shuttles(f).length > 0 || (more && !!f?.boat) || world.channel?.guide?.stage === "coming" || !!world.channel?.guide?.home || !!world.raidDue || (!!world.raid && world.raid.stage !== "over");
}

/** The next turn of the kind, as it is and as the master has it. */
function turn(world: World, kind: "high" | "low"): WaitLook {
  const t = tideTurns(world, world.t, 14 * 3600).find((x) => x.kind === kind), told = masterTides(world)?.[kind];
  if (!t) return { is: "not", why: "none" };
  return t.t - world.t > LONGEST ? { is: "not", why: "late", ...(told !== undefined ? { told } : {}) } : { is: "coming", at: t.t, ...(told !== undefined ? { told } : {}) };
}

/** So little of her lit, there is no moon to speak of. */
const DARK_OF_THE_MOON = 0.03;

function moon(world: World, what: "moonset" | "moonrise"): WaitLook {
  if (moonPhase(momentOf(world)).fraction < DARK_OF_THE_MOON) return { is: "not", why: "none" };
  const up = moonUp(world), ms = momentOf(world), when = risings("moon", ms, ms + 26 * 3600_000, world.origin);
  if (up === (what === "moonrise")) return { is: "here" };
  const at = (what === "moonrise" ? when.rise : when.set)[0], t = at === undefined ? undefined : world.t + (at - ms) / 1000;
  if (t === undefined) return { is: "not", why: "never" };
  // By day he waits for a thing of the coming night; in the dark, for one of this night.
  const day = world.sky?.dark ? nextDay(world) ?? Infinity : Infinity;
  return t > day || t - world.t > 2 * LONGEST ? { is: "not", why: "day", told: t } : { is: "coming", told: t };
}

/** The surf on the beach the boat is for: as the sea goes down to what this wind raises (sea-state.ts), if the wind holds. */
function surf(world: World): WaitLook {
  const now = surfNow(world);
  if (now === null) return { is: "not", why: "none" };
  if (now === "too far") return { is: "not", why: "far" };
  if (!now.rough) return { is: "here" };
  const own = windSea(toKnots(world.wind.meanSpeed), world.wind.meanDir, world.sea.fetch), h = world.sea.waveHeight;
  if (!now.shut || own >= SURF_MOST) return { is: "not", why: "wind" };
  const told = world.t + FALL_TAU * Maths.log((h - own) / (SURF_MOST - own));
  return told > (world.sky?.dark ? nextDay(world) ?? Infinity : world.t + 2 * LONGEST) ? { is: "not", why: "day", told } : { is: "coming", told };
}

export function waitLook(world: World, what: WaitThing): WaitLook {
  switch (what) {
    case "bar": {
      if (!world.channel) return { is: "not", why: "none" };
      const bar = barWater(world);
      if (!bar) return { is: "not", why: "late" };
      if (world.t >= bar.from) return { is: "here" };
      return bar.from - world.t > BAR_SOON ? { is: "not", why: "late", told: bar.from } : { is: "coming", at: bar.from, told: bar.from };
    }
    case "afloat": {
      if (!ours(world).ship.aground) return { is: "here" };
      const at = floatsAt(world, ours(world));
      return at === null ? { is: "not", why: "late" } : { is: "coming", told: at };
    }
    case "high-water": return turn(world, "high");
    case "low-water": return turn(world, "low");
    case "tide": case "ebb": case "flood": {
      const next = tideTurns(world, world.t, 14 * 3600)[0];
      if (!next) return { is: "not", why: "none" };
      if (what !== "tide" && (next.kind === "low") === (what === "ebb")) return { is: "here" };
      return turn(world, next.kind);
    }
    case "moonset": case "moonrise": return moon(world, what);
    case "boats": return boatsOut(world) ? { is: "coming" } : jollyLies(world) ? { is: "not", why: "lying" } : { is: "not", why: "none" };
    case "surf": return surf(world);
    // So little that a boat may be dropped, or an anchor let go: nobody waits for the last of it.
    case "way": return Math.abs(toKnots(ours(world).ship.u)) <= SAFE_WAY ? { is: "here" } : { is: "coming" };
    // After dark nobody undertakes it, though the light may be on it (rock-glimpse.ts): that is for the captain's own eye.
    case "rock": return !world.channel ? { is: "not", why: "none" } : marksSeen(world) ? { is: "here" } : { is: "not", why: "dark" };
  }
}

/** Whether it has come; `at`, the turn waited for (game time), for what has an hour. */
export function waitCome(world: World, what: WaitThing, at?: number): boolean {
  if (at !== undefined) return world.t >= at;
  if (what === "boats") return !boatsOut(world);
  if (what === "afloat") return !ours(world).ship.aground;
  if (what === "moonset" || what === "moonrise") return moonUp(world) === (what === "moonrise");
  return waitLook(world, what).is === "here";
}
