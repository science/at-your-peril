/**
 * Both boats got ready before the friends' light (docs/design/the-pilots-channel.md; found in agents' plays of the landing night, 2026-12-28). A captain at anchor in the
 * pool, with half an hour before it was dark enough for the light to be seen, had the cutter hoisted out only when it was answered, and was never told that the jolly boat could be
 * lying in the water with her.
 *
 * The first lieutenant offers it once, when she has brought up in the pool and their light is not yet seen: the jolly boat lowered from the stern, and then the cutter hoisted out, each to lie
 * alongside (at anchor there are places for them both, berths.ts; with one place, the jolly boat was veered astern). A yes has it done, a no ends it, and the captain's own order for the
 * jolly boat does either. He speaks of the boats and of nothing else: what the captain may do with the time they win him is the captain's to find.
 */
import { manyBerths, ropeOf } from "./berths.ts";
import { aboard } from "../crew/boats.ts";
import { boatVessel, hoistOut, hoistOutInTurn, hoistOutNext, shoreBoat, type HoistAnswer } from "./boats.ts";
import { jollyAt } from "./boat-errand.ts";
import { barLeft, channelStage } from "./channel.ts";
import { ferryLeft, JOLLY, LAUNCH } from "./ferry.ts";
import { noticed } from "./findings.ts";
import { onErrand } from "./landing.ts";
import { lastSeenLantern } from "./lanterns.ts";
import type { Seen } from "./officers.ts";
import { ours, type World } from "./world.ts";

/** Lying so long at her anchor with the cable veered (s), he speaks of it: she has brought up to it, and the hands are free. ESTIMATE. */
const QUIET = 240;

/** The first lieutenant's, at anchor in the pool with the jolly boat aboard and their light to wait for. */
export function boatsReadyChecks(world: World): Seen[] {
  const c = world.channel, me = ours(world), light = world.lanterns?.[0], sv = world.service, b = me.boats;
  if (!c || c.boatsAsked || !me.crew.moored || me.comingTo || me.layingBack || me.ship.aground || me.quarters || channelStage(world) !== "pool" || !barLeft(world)) return [];
  // The captain is to be called at the light: there was nothing more to be done, he was told (call-offer.ts).
  if (!sv || sv.ended || world.levelOrders?.called || !light || light.watch?.reported !== undefined || light.answered !== undefined || lastSeenLantern(world)) return [];
  // Work for them both: the passengers to land, and the soldiers after them.
  if (!world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ship") || !ferryLeft(world)) return [];
  const cutter = shoreBoat(world), out = !!boatVessel(world, cutter);
  // At work already, she is no vessel, and not at the davits (boat-errand.ts).
  if (b.work || b.next || jollyAt(world) || !aboard(b.boats[JOLLY]) || !(aboard(b.boats[cutter]) || (out && ropeOf(me, cutter))) || onErrand(world, "land")) return [];
  // The anchor and the cable first: nobody at the capstan, and no word of her dragging.
  if (me.anchors?.some((a) => a.work || a.toldDrag)) return [];
  return [noticed("boats-ready", { grace: QUIET, matter: "the boats", facts: out ? { out: cutter === LAUNCH ? "launch" : "yes" } : {}, proposal: { kind: "boats-ready" } })];
}

/** The captain's yes: the jolly boat out, and the cutter after her, unless she lies alongside already. The seconds till they are both ready, or why not. */
export function readyBoats(world: World): HoistAnswer & { both?: true } {
  const me = ours(world), cutter = shoreBoat(world);
  world.channel!.boatsAsked = true;
  // Asked for while the hands were clearing one of them away: each in the turn she has.
  const astern = !manyBerths(world), now = hoistOut(world, JOLLY, astern), jolly = !now.ok && now.why === "in hand" ? hoistOutNext(world, JOLLY, astern, astern) : now;
  if (!jolly.ok) return jolly;
  if (now.ok && astern) me.boats.towOut = JOLLY;
  if (boatVessel(world, cutter)) return jolly;
  const next = hoistOutInTurn(world, cutter);
  return next.ok ? { ok: true, seconds: Math.max(next.seconds, jolly.seconds), both: true } : jolly;
}
