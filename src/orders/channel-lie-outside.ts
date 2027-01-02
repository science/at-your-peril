/**
 * The captain's safe way (the user, 2026-12-28: "it's possible for the captain to anchor further out, send the cutter and jolly boat in, ... so playing it safe isn't
 * terrible"): she lies outside the pilot's sands, and the boats do it from there. He orders it in so many words ("anchor outside the sands"), or anchors there and is
 * asked once what he means by it. He is told once what he gives up, and taken at his word: nobody has him stand off, weigh or go in after that, unless he makes for the
 * entry himself. She is brought up where she floats at low water, or he is asked. ESTIMATES are decided here.
 */
import * as Maths from "../core/maths.ts";
import { soldiersOf } from "./ferry.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { byTheLine, PILOTS_ENTRY } from "../coast/pilots-bay.ts";
import { depthAt, tideHeight, tideTurns } from "../coast/coast.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { anchorWhenThere, comeTo } from "./anchors.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { BAR_FROM, barWater, channelStage, marksSeen, marksUntil, outsideTheBar } from "./channel.ts";
import { ENTRY, entryUnlaid, layOffEntry } from "./channel-entry.ts";
import type { DeckIntent } from "./directive.ts";
import { noticed, ofKind } from "./findings.ts";
import { stillAgainst } from "./doubtful-berth.ts";
import { draughtOf } from "./lighten.ts";
import { orderedPlace, type LevelStep } from "./level-orders.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { friendsGone, lastSeenLantern } from "./lanterns.ts";
import { offThem } from "./night-signal.ts";
import { issueOrder } from "./orders.ts";
import { counselUnanswered } from "./surf-counsel.ts";
import { backWithFour } from "./trips.ts";
import type { Seen } from "./officers.ts";
import { ours, type World } from "./world.ts";

type AnchorOrder = Extract<DeckIntent, { kind: "anchor" }>;

/** So near the entry (m) is near enough to anchor. ESTIMATE. */
const NEAR = 3 * CABLE;
/** What he would have under her keel at low water where she is to lie the night (m). ESTIMATE: two fathoms, for his berths are within a fathom of the depth he looks for. */
const TO_LIE = 2 * FATHOM;
/** To weigh, and be at the entry (s): with less light left than that there is nothing to ask of going in. ESTIMATE. */
const TO_GO_IN = 1800;
/** So far (m) she runs on while she is rounded to, and a little over. ESTIMATE: a cable and a half under plain sail, measured; and a cable. */
const RUNS_ON = 2.5 * CABLE;

/** Their light so long behind its hour (s), he says that there is none yet: he said it as the first flash showed (2026-12-28). ESTIMATE. */
const A_FEW_MINUTES = 300;

const landed = (world: World): boolean => !!world.shoreParties?.some((p) => p.kind === "passengers" && p.where !== "ship");
/** The captain has said that she is to lie outside tonight, and she is outside. */
export const meansToLieOut = (world: World): boolean => world.channel?.outside === "lies" && outsideTheBar(world);
/** She is on her way to an anchor outside, or being brought to one. */
export const bringingUpOutside = (world: World): boolean => { const v = ours(world); return outsideTheBar(world) && !v.crew.moored && !!(v.anchorThere || v.comingTo); };

/** When the falling tide leaves her on the ground where she lies (game time, s), looked for over the next twelve hours; null if it does not. */
export function sitsDownAt(world: World): number | null {
  const me = ours(world), low = me.ship, wants = draughtOf(me) + tideHeight(world, world.t, low) - Math.max(0, depthAt(world, low));
  for (let t = world.t + 300; t < world.t + 12 * 3600; t += 300) if (tideHeight(world, t, low) < wants) return t;
  return null;
}

/** The depth to look for now (fathoms), that she may float at low water with something to spare. */
export function lieIn(world: World): number {
  const v = ours(world), low = tideTurns(world, world.t, 14 * 3600).find((x) => x.kind === "low"), falls = low ? tideHeight(world, world.t, v.ship) - low.height : 0;
  return Math.ceil((draughtOf(v) + TO_LIE + Math.max(0, falls)) / FATHOM);
}

/** Come to the entry, she is not to be handed over standing in: he lies outside by his own word. */
export const staysOut = (world: World): boolean => world.channel?.outside === "lies";

/** What there is to do of the night by the boats: the orders as they stand for a ship that lies outside. */
export const OUTSIDE_AIMS: readonly string[] = ["Anchor her outside the sands before the light goes", "Land the passengers at the cove", "Bring off as many of the royalists as the boats have time for", "Stand out to sea before daylight"];

/** He means to lie outside. */
export function liesOut(world: World): void {
  const c = world.channel!;
  if (c.outside !== "lies" && world.aims) { c.aimsWere = world.aims; world.aims = [...OUTSIDE_AIMS]; }
  c.outside = "lies";
}
/** He goes in after all, or stands for the entry: the orders are what they were. */
export function goesIn(world: World): void {
  const c = world.channel;
  if (!c?.outside) return;
  if (c.aimsWere) world.aims = c.aimsWere;
  delete c.aimsWere; delete c.outside;
}

/** His answer to the first lieutenant's question of lying outside, or to the pilot's of weighing: he waits there for the water, or he lies there. Yes to lying there is the order itself. */
export function answeredOutside(world: World, asked: { kind: string; facts: Record<string, string> }, yes: boolean): void {
  if (!world.channel || yes) return;
  if (asked.kind === "launch-offered") soldiersOf(world)!.ferried!.launchNo = true;
  if (asked.kind === "lie-outside") world.channel.outside = "waits";
  if (asked.kind === "bar-water" && asked.facts.weigh) liesOut(world);
}

/** From an anchor too far off: the order for the berth outside the sands. */
export const NEARER = "weigh anchor, then anchor outside the sands";
/** What the tide allows a ship outside, and why the cutter and the jolly boat are both wanted for it. */
export const ONE_TRIP = "There'll be water for this trip, and for no other, so we'll want the cutter and the jolly boat now: the four in the cutter, and the jolly boat in with her. The soldiers' officer has a load waiting with the friends, and they'll come back in the boats, about twenty of them.";
/** The orders for it. */
export const BOTH_IN = "answer with one light, and land the passengers, and send the jolly boat for the soldiers";

/** Their light showing, and she outside to stay: the boats, for the four, and for a load of the soldiers if there is water for it. */
function sendThem(world: World): LevelStep {
  return backWithFour(world) ? {
    aim: "Their light is showing. Send the four in from here in the cutter, and the jolly boat with her: the boats bring back a load of the soldiers, and there will be water for that trip and no other.",
    remind: `Their light's showing, sir. It's a long pull from here, but the boats can do it. ${ONE_TRIP} Shall we send them both? (${BOTH_IN})`, yes: BOTH_IN, task: true,
  } : {
    aim: "Their light is showing. Send the four in from here in the cutter.",
    remind: "Their light's showing, sir. The cutter can take the four in from here, but the water will have left that beach before she could bring any of the soldiers off it. Shall we send them in? (answer with one light, and land the passengers)", task: true,
  };
}

/** The aims of a ship that lies outside by the captain's word, or has nothing else left to her tonight, till their light shows. Null in any other case. */
export function lyingOutside(world: World): LevelStep | null {
  const me = ours(world), to = me.crew.moored;
  if (!outsideTheBar(world) || landed(world) || me.ship.aground || friendsGone(world) || world.service?.ended) return null;
  const lies = meansToLieOut(world);
  const seen = lastSeenLantern(world);
  if (seen) return lies && seen.answered === undefined ? sendThem(world) : null;
  if (!to) {
    if (bringingUpOutside(world)) return { aim: "Bring her to an anchor outside the sands." };
    return lies ? { aim: "Anchor her outside the sands, off the entry, darken ship, and send the boats in when the friends' light shows.", remind: "She's to lie outside, sir, and the boats to do it from there. Shall we bring her to an anchor off the entry? (anchor outside the sands)" } : null;
  }
  const light = world.lanterns?.[0], due = !!light && world.t >= light.from, late = !!light && world.t >= light.from + A_FEW_MINUTES;
  // With the marks in sight, and nothing said of lying here, she may go in yet; and whether to wait for another night is the landing's own matter (landing-aims.ts).
  if ((!lies && marksSeen(world)) || world.service?.tellTomorrow || counselUnanswered(world)) return null;
  // Anchored miles off, he would wait there all night for a light that cannot be seen, and that the boats cannot go to (played 2027-01-02).
  if (tooFarOut(world)) return me.anchors?.some((a) => a.work?.kind === "heave" && a.work.weigh) ? { aim: "Weigh, and anchor her off the entry, outside the sands." }
    : { aim: "She lies too far off for the boats, and to see the friends' light: weigh, and anchor her off the entry, outside the sands.", remind: `We're too far off here for the boats, sir, and to see their light. Shall we weigh, and anchor her off the entry? (${NEARER})`, yes: NEARER, task: true };
  const sits = sitsDownAt(world), dries = sits !== null ? ` She lies on ground that dries, and will sit down there at ${aboutTimeWords(sits)}.` : "", when = light && !due ? `, from ${aboutTimeWords(light.from)}` : "";
  const watch = `atch for the friends' light${when}: the boats go in from here.${dries}`;
  // He is not to be sent any closer in to look for it, as the landing's own reminder has it: there are the sands.
  // Once it is dark he asks for it himself, as he would of any ship (officers.ts).
  if (me.lights !== "darkened" && world.sky?.dark) return { aim: `Darken ship, and w${watch}`, same: "darken outside" };
  return me.lights === "darkened" ? { aim: `W${watch}`, same: "watch outside", ...(late ? { remind: stillAgainst(world) ? "No light yet from the shore, sir, and by the lead we're not where the master has her, so I can't say that it's to be seen from here. (wait for the light)" : "No light yet from the shore, sir. By the master's reckoning we should see it from here when they show it. There's nothing to do but wait. (wait for the light)" } : {}) }
    : { aim: `Darken ship, and w${watch}`, same: "darken outside", remind: "They'll show us their light when it's dark, sir, and the boats go in from here. Shall we darken ship, so that nobody else sees us? (darken ship)" };
}

/** The anchor ordered down outside, where the ebb would leave her on the ground: the master asks first whether to lie farther out. Once. Whether he asked. */
export function asksFartherOut(world: World, order: AnchorOrder): boolean {
  const c = world.channel, v = ours(world), o = world.officers;
  if (!c || c.driesAsked || !o.enabled || order.outside || order.fathoms !== undefined || (order.what !== "let-go" && order.what !== "come-to")) return false;
  if (!outsideTheBar(world) || v.crew.moored || v.comingTo || v.ship.aground || landed(world)) return false;
  const at = sitsDownAt(world);
  if (at === null) return false;
  c.driesAsked = true;
  // One question about where she is to lie, and not the pilot's of the pool after it.
  c.shortAsked = true;
  const facts = { at: String(Math.round(at)), now: String(Math.max(1, Math.round(depthAt(world, v.ship) / FATHOM))), out: String(lieIn(world)) };
  o.inquiry = { ...ofKind("dries-here"), facts, proposal: { kind: "anchor", deck: { kind: "anchor", what: "come-to", fathoms: lieIn(world) } }, orders: [{ kind: "anchor", deck: order }], at: world.t, matter: "dries here", offered: true };
  return true;
}

/** What to ask of him at the entry, that she may be brought up in the depth she is to lie in (m); none, here. */
export function berthDepth(world: World): { depth?: number } {
  const lie = lieIn(world) * FATHOM;
  return depthAt(world, ours(world).ship) >= lie ? {} : { depth: lie };
}

/**
 * Bound for the entry to be anchored off it, and standing in: near enough to round her to, for she runs on some way while he does it (the evening of seed 4,
 * 2026-12-28: rounded to at the entry itself in eight fathoms, she had the anchor down in five).
 */
export function nearEnough(world: World): boolean {
  const s = ours(world).ship, to = orderedPlace(world, ENTRY);
  if (!world.channel || !to || !outsideTheBar(world) || s.u < 1 || Math.abs(norm180(s.heading - world.channel.line)) > 90) return false;
  const at = reckonedOf(world);
  return Maths.hypot(to.x - at.x, to.y - at.y) < RUNS_ON;
}

export type LiesOut = { how: "none" | "inside" | "aground" | "there" | "far" } | { how: "dries"; at: number } | { how: "here" | "bound"; fathoms: number };

/** Farther than this from the entry (m), she is too far off for the boats to do anything from. ESTIMATE: an hour's pull. */
const BOATS_REACH = 3 * NAUTICAL_MILE;
/** How far off the entry he reckons her (m). */
export const offTheEntry = (world: World): number => { const at = reckonedOf(world); return Maths.hypot(PILOTS_ENTRY.x - at.x, PILOTS_ENTRY.y - at.y); };
export const tooFarForBoats = (world: World): boolean => offTheEntry(world) > BOATS_REACH;
/** At anchor there she serves for nothing tonight: too far off for the boats, or for their friends' lantern to be seen. */
const tooFarOut = (world: World): boolean => tooFarForBoats(world) || offThem(world) > LANTERN_RANGE;

/** "Anchor outside the sands": the master takes her to the entry, if she is not off it, and brings her up where she floats at low water. In the dark she is taken no nearer than she is. */
export function lieOutside(world: World): LiesOut {
  const v = ours(world);
  if (!world.channel) return { how: "none" };
  if (v.ship.aground) return { how: "aground" };
  if (!outsideTheBar(world)) return { how: "inside" };
  liesOut(world);
  if (v.crew.moored && tooFarOut(world)) return { how: "far" };
  if (v.crew.moored) { const at = sitsDownAt(world); return at === null ? { how: "there" } : { how: "dries", at }; }
  if (v.comingTo) return { how: "there" };
  if (entryUnlaid(world)) layOffEntry(world);
  const at = reckonedOf(world), to = orderedPlace(world, ENTRY)!, fathoms = lieIn(world);
  if (Maths.hypot(to.x - at.x, to.y - at.y) < NEAR) { comeTo(world, v, berthDepth(world)); return { how: "here", fathoms }; }
  // Too far for the boats, he takes her back toward it first, and brings her up when he is near it by his reckoning.
  if (!marksSeen(world) && !tooFarForBoats(world)) { comeTo(world, v, {}); return { how: "here", fathoms: Math.round(depthAt(world, v.ship) / FATHOM) }; }
  issueOrder(world, { kind: "make-for", target: ENTRY, name: to.name });
  anchorWhenThere(world, v, {});
  return { how: "bound", fathoms };
}

/** She lies outside by his own order, and might be taken in yet: the first lieutenant asks, once, whether he means to do it from there. */
export function outsideChecks(world: World): Seen[] {
  const c = world.channel, v = ours(world);
  if (!c || c.outside || !v.crew.moored || v.comingTo || !outsideTheBar(world) || landed(world) || tooFarOut(world)) return [];
  const bar = barWater(world), light = marksUntil(world);
  if (!bar || !marksSeen(world) || bar.from > light || world.t > Math.min(light, bar.until) - TO_GO_IN) return [];
  return [noticed("lie-outside", { grace: 0, matter: "outside", facts: {}, proposal: { kind: "anchor", deck: { kind: "anchor", what: "come-to", outside: true } } })];
}
