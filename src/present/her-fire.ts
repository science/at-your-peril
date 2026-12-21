/**
 * What another vessel last fired, in words (T161): the line make-of gives after her state and before her bearing, and
 * the short line on the study's label. From what our people could tell (orders/her-fire.ts).
 */
import type { ShotHeard } from "../orders/enemy-fire.ts";
import { targetName } from "../orders/firing.ts";
import { mostOf, type FireWhere, type HerFire } from "../orders/her-fire.ts";
import { spokenName } from "../orders/known.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import { numberWords } from "./brief.ts";

/** Past this (s) she is said not to have fired (the coordinator's default, T161). */
export const FIRE_TOLD_S = 600;

const SHOT_WORDS: Record<ShotHeard, string> = { round: "round shot", grape: "grape", canister: "canister", chain: "chain", bar: "bar shot" };
const AT_US: Record<FireWhere, string> = { rigging: "at our rigging", hull: "at our hull", decks: "into our decks", short: "falling short of us", over: "going over us", hit: "at us" };
const AT_HER: Partial<Record<FireWhere, string>> = { short: ", falling short", over: ", going over her", hit: ", hitting her" };
const SHORT_AIM: Record<FireWhere, string> = { rigging: "high", hull: "low", decks: "low", short: "short", over: "over", hit: "on her mark" };

/** "just now", "forty seconds ago", "a minute ago", "four minutes ago". */
function agoSaid(s: number): string {
  if (s < 10) return "just now";
  if (s < 60) return `${numberWords(Math.round(s / 10) * 10)} seconds ago`;
  const m = Math.round(s / 60);
  return m === 1 ? "a minute ago" : `${numberWords(m)} minutes ago`;
}

/** The guns she fired, as the smoke showed them: "her larboard broadside", "her starboard guns", "her bow chaser". */
function gunsSaid(f: HerFire): string {
  if (!f.from) return "her guns";
  if ("chase" in f.from) return `her ${f.from.chase} chaser`;
  return `her ${f.from.side} ${f.from.broadside ? "broadside" : "guns"}`;
}

/** What most of her last volley was, as seen: its shot, the vessel it fell about, and where it went there. */
function volley(f: HerFire): { shot: ShotHeard | null; at: string | null; where: FireWhere | null } {
  const shot = mostOf(f.falls.map((x) => x.shot)), at = mostOf(f.falls.map((x) => x.at));
  const where = mostOf(f.falls.filter((x) => x.at === at).map((x) => x.where));
  return { shot, at, where };
}

const herName = (world: World, id: string) => { const n = spokenName(world, id); return n ? targetName(n) : "another vessel"; };

/**
 * Make-of's line of her fire (T161): "She fired her larboard broadside forty seconds ago, sir: chain, at our rigging.";
 * "She has not fired these ten minutes, sir."; "She fired a minute ago, sir; I couldn't see at what." Null if she has
 * not fired in our sight or hearing.
 */
export function herFireWords(world: World, v: Vessel): string | null {
  const me = ours(world), f = me.herFire?.[v.id];
  if (!f) return null;
  const ago = world.t - f.t;
  if (ago > FIRE_TOLD_S) return "She has not fired these ten minutes, sir.";
  const fired = `She fired ${gunsSaid(f)} ${agoSaid(ago)}, sir`;
  const { shot, at, where } = volley(f);
  if (!shot && !at) return `${fired}; I couldn't see at what.`;
  const aim = !at ? null : at === me.id ? (where ? AT_US[where] : "at us") : `at ${herName(world, at)}${where ? AT_HER[where] ?? "" : ""}`;
  return `${fired}: ${[shot ? SHOT_WORDS[shot] : null, aim].filter(Boolean).join(", ")}.`;
}

/** The study label's short line (T161, 3): "chain, high, 40 s ago". Undefined if she has not fired these ten minutes. */
export function herFireShort(world: World, v: Vessel): string | undefined {
  const me = ours(world), f = me.herFire?.[v.id];
  if (!f || world.t - f.t > FIRE_TOLD_S) return undefined;
  const s = world.t - f.t, ago = s < 60 ? `${Math.round(s / 10) * 10} s ago` : `${Math.round(s / 60)} min ago`;
  const { shot, at, where } = volley(f);
  const aim = !at ? null : at === me.id ? (where ? SHORT_AIM[where] : null) : `at ${herName(world, at)}`;
  return [shot ?? "fired", aim, ago].filter(Boolean).join(", ");
}
