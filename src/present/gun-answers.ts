/**
 * The first lieutenant's answers to the captain's gunnery questions (T96 item 4, the user's UAT of the first
 * command, 2026-12-17):
 * - "Will the guns bear on her?": yes and which side, with how the guns stand; or where she lies and the head that
 *   brings a broadside to bear, by the guns' own arcs (`bears`) and a head she will lie.
 * - "When will the guns be ready?": a span for each side, from every working gun's own time (`gunReadyTimes`): the
 *   reload is ragged, gun by gun.
 */
import { POINT, compassName, describeRelative, norm180, norm360 } from "../core/angles.ts";
import { rangeTo, relativeBearing } from "../core/relative.ts";
import { bears, targetName, targetOf, withinWill } from "../orders/firing.ts";
import { yawServes } from "../orders/yaw.ts";
import { reachWords } from "../orders/gun-range.ts";
import { gunReadyTimes, gunsOf } from "../orders/guns.ts";
import { spokenName } from "../orders/known.ts";
import { atQuarters, clearingTime } from "../orders/quarters.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import type { GunSide, GunSpec } from "../ship/guns.ts";
import { numberWords } from "../core/words.ts";

const SIDES: readonly GunSide[] = ["larboard", "starboard"];

/** The broadside guns of a side that can be fought: not dismounted, overboard or at a chase port. */
function broadside(v: Vessel, side: GunSide): GunSpec[] {
  const st = gunsOf(v);
  return (v.cls.armament ?? []).filter((g) => g.side === side && !st.state[g.id]?.dismounted && !st.state[g.id]?.overboard && !st.state[g.id]?.chase);
}

/** How the guns of a side stand, for "they bear": ready, being got ready, or not run out. */
function standing(world: World, v: Vessel, side: GunSide): string {
  const st = gunsOf(v), guns = broadside(v, side);
  if (st.manned && st.manned !== side) return `but every crew is at the ${st.manned} guns`;
  const out = guns.filter((g) => st.state[g.id]?.stage === "run-out" || st.state[g.id]?.want === "run-out");
  if (!out.length) return "once they're run out";
  const ready = guns.every((g) => { const s = st.state[g.id]!; return s.stage === "run-out" && !!s.loaded && !s.busy && (s.readyAt ?? 0) <= world.t; });
  return ready ? "and they're ready" : "as they're ready";
}

/** "Will the guns bear on her?": the vessel named, else the guns' target. */
export function gunsBearAnswer(world: World, of?: string): string {
  const v = ours(world), id = of ?? gunsOf(v).target ?? null;
  const t = id ? targetOf(world, id) : null;
  if (!id || !t) return "Bear on which vessel, sir?";
  const name = spokenName(world, id) ?? "her";
  const she = world.ships.some((x) => x.id === id) || world.objects.find((o) => o.id === id)?.motion ? "she's" : "it's"; // a cask, or a buoy
  const bearing = SIDES.filter((side) => broadside(v, side).some((g) => bears(v, g, t)));
  // Beyond the reach of every gun of ours, as a gun captain firing as they bear would judge it (the play of seed 27205).
  const range = rangeTo(v.ship, t), reach = (v.cls.armament ?? []).some((g) => withinWill(g, range));
  if (!reach) {
    const off = reachWords(range);
    return bearing.length
      ? `The ${bearing[0]} guns bear on ${name}, sir, but ${she} ${off} off, beyond their reach.`
      : `No, sir: ${she} ${describeRelative(relativeBearing(v.ship, t))}, ${off} off, beyond the reach of our guns.`;
  }
  if (bearing.length) {
    const side = bearing[0]!;
    return `Yes, sir: the ${side} guns bear on ${name}, ${standing(world, v, side)}.`;
  }
  const where = `${she} ${describeRelative(relativeBearing(v.ship, t))}`, h = headToBear(world, t);
  if (!h) return `No, sir: ${where}, too near the wind for either broadside. We must bear away to bring a broadside to bear.`;
  return `No, sir: ${where}. Bring her head to ${h.head} and the ${h.side} guns bear.`;
}

/** The head that puts a thing abeam, if she will lie it, on the side that wants the smaller alteration; null where neither will serve. */
export function headToBear(world: World, t: { x: number; y: number }): { side: GunSide; head: string } | null {
  const v = ours(world), rel = relativeBearing(v.ship, t), heading = v.ship.heading;
  const windFrom = world.wind.meanDir + world.wind.veer, close = v.crew.weatherliness.closeHauledTwa;
  const heads = SIDES.map((side) => {
    const head = norm360(heading + rel + (side === "larboard" ? 90 : -90));
    return { side, head, turn: Math.abs(norm180(head - heading)), lies: Math.abs(norm180(windFrom - head)) >= close };
  }).filter((h) => h.lies && broadside(v, h.side).length).sort((a, b) => a.turn - b.turn);
  return heads[0] ? { side: heads[0].side, head: compassName(Math.round(heads[0].head / POINT) * POINT) } : null;
}

/**
 * The guns have leave to fire on her, and not one that is run out points at her: what is wrong, and the words that mend it (docs/review/lessons-stranger.md: ten
 * minutes of "We're engaging her now, sir", and not a shot). Null while any bears, or she is being turned for it.
 */
export function noneBears(world: World, id: string, name: string): string | null {
  const v = ours(world), t = targetOf(world, id), st = gunsOf(v);
  if (!t || v.yaw) return null;
  const out = (side: GunSide) => broadside(v, side).some((g) => st.state[g.id]?.want === "run-out"), on = SIDES.filter((side) => broadside(v, side).some((g) => bears(v, g, t)));
  if (on.some(out)) return null;
  if (on.length) {
    const other = SIDES.find((side) => side !== on[0] && out(side));
    return `The ${name} bears to ${on[0]}, sir, and our guns are ${other ? `run out to ${other}` : "not run out"}. (run out the ${on[0]} guns)`;
  }
  const none = `None of our guns will bear on the ${name} as we lie, sir, and she must be turned until they do.`;
  if (yawServes(world, id)) return `${none} (bring the guns to bear on the ${name})`;
  const h = headToBear(world, t);
  return h ? `${none} Her head to ${h.head} would bring the ${h.side} guns to bear. (steer ${h.head})` : `${none} She's too near the wind for either broadside: we must bear away first. (bear away)`;
}

/** Seconds as the first lieutenant says them: "under a minute", "a minute", "three minutes". */
function minutes(s: number): string {
  const m = Math.round(s / 60);
  return s < 45 ? "under a minute" : m <= 1 ? "a minute" : `${numberWords(m)} minutes`;
}

/** A span of times: "in about a minute", or "between one and three minutes". */
function span(least: number, most: number): string {
  const a = Math.max(1, Math.round(least / 60)), b = Math.max(1, Math.round(most / 60));
  if (most < 45 || a === b) return `in about ${minutes(most)}`.replace("in about under", "in under");
  return `between ${least < 45 ? "less than one" : numberWords(a)} and ${numberWords(b)} minutes`;
}

/** One side's readiness: "ready now", "in about a minute", "three ready now, the rest between one and two minutes". */
function sideReady(world: World, v: Vessel, side: GunSide): string | null {
  const times = gunReadyTimes(world, side, v).map((x) => x.seconds);
  if (!times.length) return null;
  const waiting = times.filter((s) => s > 0.5);
  if (!waiting.length) return "ready now";
  const now = times.length - waiting.length;
  const when = span(Math.min(...waiting), Math.max(...waiting));
  return now ? `: ${numberWords(now)} ready now, the rest ${when}` : ` ${when}`;
}

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/**
 * What the guns are laid on and the standing orders they keep (T96 item 4; the play of seed 27205: "what are we aiming
 * at?" named no vessel): "Laid on the Vigilante, firing as they bear on any enemy, only within effective range. Every crew
 * is at the starboard guns." Null with nothing to say.
 */
export function gunOrdersWords(world: World, v: Vessel = ours(world)): string | null {
  const st = gunsOf(v), id = st.target, known = id ? spokenName(world, id) ?? targetOf(world, id)?.name : undefined;
  const name = known ? targetName(known) : undefined;
  const firing = st.fire === "as-they-bear"
    ? `firing as they bear${st.free?.any ? " on any enemy" : ""}${st.free?.within === "effective" ? ", only within effective range" : ""}`
    : st.fire === "by-broadside" ? `firing by broadsides${st.yawFire ? ", yawing her to bring each to bear" : ""}`
    : st.fire === "held" ? "held for your word" : null;
  const laid = name ? `Laid on ${name}${firing ? `, ${firing}` : ""}.` : firing ? `${capital(firing)}.` : null;
  const crews = st.manned ? `Every crew is at the ${st.manned} guns.` : null;
  const out = [laid, crews].filter((x): x is string => !!x);
  return out.length ? out.join(" ") : null;
}

/** "When will the guns be ready?": each side, or the side asked about. */
export function gunsReadyAnswer(world: World, side?: GunSide): string {
  const v = ours(world);
  const manned = gunsOf(v).manned;
  const parts = (side ? [side] : SIDES).map((s) => {
    if (manned && manned !== s) return `${s}: every crew is at the ${manned} guns`;
    const r = sideReady(world, v, s);
    return r === null ? `${s}: no gun fit to fight` : r === "ready now" ? `${s} ready now` : `${s}${r}`;
  });
  // Not at quarters: the guns are not worked till the drum beats and she is cleared for action.
  if (!atQuarters(world, v)) return `Not till we beat to quarters, sir: clearing for action takes ${minutes(clearingTime(world, v))}, then the guns.`;
  return `${capital(parts.join("; "))}, sir.`;
}
