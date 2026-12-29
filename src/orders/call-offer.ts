/**
 * The first lieutenant's offer to call the captain when there is nothing to do but wait for the friends' light
 * (docs/review/where-the-night-goes.md, remedy 3). In the user's games thirty minutes went by at the clock's own pace with
 * nothing in hand, for nobody had said that nothing was coming. She lies where she should, the last order carried out: he
 * says how long it is, and what might come before it, and asks whether to call him. Once for each wait: the light's.
 */
import { channelStage, inPoolTillDark, marksSeen } from "./channel.ts";
import { aboutTimeWords, eveningHour } from "../core/clock.ts";
import { tackleOf } from "./anchors.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { noticed } from "./findings.ts";
import { onErrand } from "./landing.ts";
import { lyingOff } from "./landing-aims.ts";
import { offThem } from "./night-signal.ts";
import type { Seen } from "./officers.ts";
import { masterTides } from "./pilotage.ts";
import { counselUnanswered } from "./surf-counsel.ts";
import { ours, type World } from "./world.ts";

/** Less than this to wait (s, ESTIMATE), and it is not worth the asking. */
export const LEAST_WAIT = 600;
/** What he says of the time and the tide is worked out this often (s), and not at every step. */
const LOOK = 60;

/** Lying where she should with nothing in hand, and their light not due for some while: shall he call the captain? */
export function callChecks(world: World): Seen[] {
  const lo = world.levelOrders, sv = world.service, light = world.lanterns?.[0], me = ours(world);
  if (!lo || lo.called || !sv || sv.ended || !light || light.watch?.reported !== undefined || light.answered !== undefined || world.t > light.from - LEAST_WAIT) return [];
  // Off the pilot's entry with the marks in sight there is the way in to be made first: called at the light, he had lost it (played as told, 2026-12-28).
  if (world.channel && channelStage(world) === "offing" && marksSeen(world)) return [];
  const place = world.shorePlaces?.find((p) => p.id === sv.place);
  if (!place || me.quarters || me.boats.work || me.layingBack || me.comingTo || me.ship.aground || onErrand(world, "land") || onErrand(world, "take-off") || counselUnanswered(world)) return [];
  const tackle = tackleOf(me), anchored = tackle.some((a) => a.where === "down" && (a.bitten || a.upTold));
  // An anchor laid out by boat to heave her off the ground: there is something to do (the second newcomer).
  if (tackle.some((a) => a.work || a.where === "laying-out" || (a.where === "down" && a.lead))) return [];
  if (anchored ? me.lights !== "darkened" || offThem(world) > LANTERN_RANGE : !lyingTo(world) || !lyingOff(world, place)) return [];
  if (!lo.call || world.t - lo.call.t >= LOOK) lo.call = { t: world.t, facts: whatHeSays(world, light.from, anchored) };
  return [noticed("call-offered", { due: world.t, facts: lo.call.facts, matter: "waiting for their light", proposal: { kind: "call-for-light" } })];
}

/** Hove to, with no order of the captain's still being carried out. */
function lyingTo(world: World): boolean {
  const { crew, order } = ours(world), m = crew.manoeuvre;
  return m?.kind === "heave-to" && m.done && (order?.status !== "active" || order.spec.kind === "heave-to");
}

/** How long, till what hour, and what he knows may come before it: the turn of the tide, by his own reckoning of it. */
function whatHeSays(world: World, from: number, anchored: boolean): Record<string, string> {
  const his = masterTides(world), turn = his ? Math.min(...[his.high, his.low].filter((t) => t > world.t)) : Infinity;
  return {
    due: eveningHour(from).hour, seconds: String(Math.round(from - world.t)), ...(anchored ? { anchored: "yes" } : {}), ...(inPoolTillDark(world) ? { dark: "yes" } : {}),
    ...(turn < from - LEAST_WAIT ? { tide: aboutTimeWords(turn).replace(/ in the \w+$/, "") } : {}),
  };
}
