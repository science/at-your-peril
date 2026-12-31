/**
 * The way in by the pilot's channel, asked of the master ("what would you advise?") or left to him ("take us in"): the entry first, and from there the line by the marks.
 * A newcomer who asked on the way to it was told to keep the offing until dark, and "take us in" was answered of the landing by boat (2026-12-27, `docs/review/pilots-channel-newcomer.md`).
 */
import * as Maths from "../core/maths.ts";
import { barLeft, barWater, channelStage, marksSeen, nearPool, standsOut, tooEarly } from "./channel.ts";
import { setToLeeward } from "./channel-set.ts";
import { ENTRY, ENTRY_ANGLE, ENTRY_NOWHERE, entryUnlaid, POOL_ANGLE } from "./channel-entry.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { orderedPlace } from "./level-orders.ts";
import { pilotsWord } from "./pilots-word.ts";
import { headingFor } from "./tide-set.ts";
import { compassWords, norm180 } from "../core/angles.ts";
import { aboutTimeWords } from "../core/clock.ts";
import { CABLE } from "../core/units.ts";
import { ours, type World } from "./world.ts";

/** By his reckoning she is at the entry within this (m). ESTIMATE. */
const AT_IT = 2 * CABLE;

/** The tack on which she waits off the entry for the water on the bar: null with the water there, the marks gone, or no such waiting to be done. */
export function standsOffFor(world: World): "larboard" | "starboard" | null {
  const bar = barWater(world), v = ours(world);
  if (!bar || world.t >= bar.from || v.crew.moored || v.ship.aground || channelStage(world) !== "offing" || entryUnlaid(world) || !marksSeen(world)) return null;
  return world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore") ? null : standsOut(world);
}

/** Setting down on the sand with little way on her, the tack that the pilot or the master would stand off on (`setting-down`): "stand off" is that then, and not out to sea and the night over (played on the page, 2026-12-29). */
export function standsOffSand(world: World): "larboard" | "starboard" | null {
  const f = world.channel && world.officers.findings.find((x) => x.kind === "setting-down"), p = f?.proposal;
  return p?.kind === "under-way" && p.heading !== undefined ? (norm180(world.wind.meanDir + world.wind.veer - p.heading) >= 0 ? "starboard" : "larboard") : null;
}

/**
 * Come to the entry with no water on the bar yet, the master does not hand her over steering for it: he stands her off on the pilot's tack till the pilot says (played
 * through, 2026-12-28: "I'll steer south", "put her about and stand back" and "stand off to windward", in one minute, from three officers). Null when she may go in.
 */
export function arrivedEarly(world: World): { from: number; tack: "larboard" | "starboard" } | null {
  const early = world.channel ? tooEarly(world) : null, tack = early ? standsOffFor(world) : null;
  return early && tack ? { from: early.from, tack } : null;
}

/** Where she is to go now: "entry", to be made for; or what he says of it. Null with no channel to be taken in by: the passengers ashore, the marks gone with the light, at anchor or aground. */
export function wayIn(world: World): { go: "entry" } | { words: string } | null {
  const c = world.channel, v = ours(world);
  if (!c || v.crew.moored || v.ship.aground || world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore")) return null;
  const stage = channelStage(world);
  if (nearPool(world)) return { words: `We should be near the pool, sir. It's for the sextant to say when: ${POOL_ANGLE} degrees from the spire to the mill, with the rock and the mill in one, and let go there. (let go the anchor)` };
  if (stage === "pool") return { words: "We should be in the pool, sir, by the log. (let go the anchor)" };
  if (!marksSeen(world)) return null;
  const by = `the rock and the mill in one, or the rock just open to the left of it. (steer ${compassWords(v.ship.u >= 1 ? headingFor(world, c.line) : c.line)}; how do the marks stand?)`;
  // The pilot's course for her stands, and the master has no other (T284).
  const his = pilotsWord(world);
  if (his.now === "order") return { words: his.about ? `The pilot would have her put about, sir, and I'd do it now: she'll not win back to the line before the sand. (${his.order})` : `I'd do as the pilot has called for, sir, till the marks are in one. (${his.order})` };
  if (stage === "line") return { words: `The way in is by the line, sir: ${by}` };
  if (entryUnlaid(world)) return { words: ENTRY_NOWHERE };
  // Lying there she is set past it (channel-set.ts): he says what he would ask of his own accord.
  const set = setToLeeward(world);
  if (set?.how === "late") return { words: "She's set too far to leeward to be at the entry with light enough to go in by, sir. I'd anchor her outside the sands, and leave it to the boats. (anchor outside the sands)" };
  if (set?.proposal.kind === "full-and-by") return { words: `She'll not keep her place lying here, sir. I'd fill, and stand off to windward till the pilot calls us in. (full and by on the ${set.proposal.tack} tack)` };
  const at = reckonedOf(world), to = orderedPlace(world, ENTRY)!, bar = barWater(world), left = barLeft(world);
  // The pilot has her wait for the water, and the master says the same of it.
  const early = tooEarly(world);
  if (early?.off) return { words: `There's no water on the bar yet, sir, nor will be till ${aboutTimeWords(early.from)}. I'd stand on as we go, off the land, till the pilot says it's time to turn back.` };
  if (early) return { words: noWater(world, early.from) };
  if (Maths.hypot(to.x - at.x, to.y - at.y) > AT_IT) return { go: "entry" };
  if (left) return { words: `We should be near the entry, sir, by my reckoning, which is no better than a cable or two. The sextant will find it: ${ENTRY_ANGLE} degrees from the spire to the tree, and the rock and the mill in one. There's water on the bar for ${left} yet, and I'd stand in by ${by}` };
  if (bar && world.t < bar.from) return { words: noWater(world, bar.from) };
  return null;
}

const noWater = (world: World, from: number): string => `There's no water on the bar yet, sir, nor will be till ${aboutTimeWords(from)}. I'd keep way on her, stand off and on, and come back to the entry then. (full and by on the ${standsOut(world)} tack)`;
