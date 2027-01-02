/**
 * The jolly boat in the pilot's channel (docs/design/the-pilots-channel.md, PC7; the user, 2026-12-26: "put out the jolly boat with a
 * hooded bullseye lantern pointing towards the ship"). By night the marks on the land cannot be seen. One of the master's mates goes in her, with a
 * pole to sound by and a dark lantern, which shows on one side only, and that side to the ship:
 *
 * - to **lie at the bar** as a mark. The ship keeps her on the one bearing by the compass.
 * A lantern may be had on the white rock too, astern, if the captain thinks to ask for one (rock-light.ts; the user, 2026-12-29: "has to be invented by the captain"). With the two,
 * the ship is on the line when they are opposite each other; off it, both lie to one side of her, and that is the side to go to. That is seen at a glance, where one light by the
 * compass leaves some yards in doubt, and the more the farther off it is.
 *
 * - or to **lead**, two hundred yards ahead, sounding as she goes. She pulls at two and a half knots and no more.
 *
 * She comes back when she is called, or of herself once the ship is over the bar. The pilot stays aboard: a seaman needs none to pull down a channel that he has come up (the user, 2026-12-29).
 * She is a vessel, and is pulled where this sends her (boat-at-work.ts); `x` and `y` say where she has come to. A ship that would run her down she pulls clear of. Figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { onTheLine, byTheLine } from "../coast/pilots-bay.ts";
import { depthAt } from "../coast/coast.ts";
import type { Pt } from "../core/shapes.ts";
import { SITS_IN } from "./boats.ts";
import { compassWords, norm180, norm360 } from "../core/angles.ts";
import { KNOT, YARD } from "../core/units.ts";
import { ridesToAny, barLeft, barWater, boatsLight, channelStage, lightsOut, rockLit, OUT, outsideTheBar, type Guide } from "./channel.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { noticed } from "./findings.ts";
import { awayAtWork, jollyAfloat, manAtSide, pullFor, pullHome } from "./boat-at-work.ts";
import { fromTheWater, GETTING_OUT, MANNED_IN, soldiersOf } from "./ferry.ts";
import { aimAbout } from "./kept.ts";
import { onErrand } from "./landing.ts";
import type { Seen } from "./officers.ts";
import { ours, type GameEvent, type World } from "./world.ts";

/** She lies just outside the bar (m along the line), so that the ship has a mark ahead of her all the way over it. */
export const LIES_AT = -2020;
/** Ahead of the ship when she leads (m): two hundred yards. */
const LEADS_BY = 183;
/** Four oars and a man sounding (m/s). ESTIMATE: two and a half knots. */
const PULLS = 2.5 * KNOT;
/** Near enough to throw her a line (m), and way enough off the ship for her to take it (m/s). ESTIMATES. */
const HOOKS_ON = 45, HOOKS_AT = 2 * KNOT;
/** The two lights open by so much ground (m to one side), the master speaks of it: as the pilot does of the marks. */
const OPEN = 28;
/** He lets the turning of her head be seen to before he speaks of the boat (s). ESTIMATE. */
const OFFERS_AFTER = 120;
/** So long before the ship must be got under way (s) he asks for the jolly boat, if she may be at the beach: she wants half an hour to be lowered and to pull to the bar. */
const BEFORE_OUT = 1800;
/** The friends' lantern on the white rock (m along the line), and the lights' heights above the water (m). */
const ASTERN_AT = 610, ASTERN_HIGH = 14, BOAT_HIGH = 2;

export type GuideAnswer = { ok: true; minutes: number; after?: true; /** Called back and not come yet, she is to stay at it. */ stays?: true; /** Not at the bar before it shuts, at this hour. */ late?: number } | { ok: false; why: "no channel" | "not in it" | "way on" | "at it" };

/** The jolly boat sent: to lie at the bar, or to lead. Away already, she does the other instead. */
export function sendGuide(world: World, want: Guide["want"]): GuideAnswer {
  const c = world.channel, me = ours(world).ship;
  if (!c) return { ok: false, why: "no channel" };
  if (channelStage(world) === "offing") return { ok: false, why: "not in it" };
  const g = c.guide, along = byTheLine(me).along;
  const pull = (from: number) => Math.max(1, Math.round((from - (want === "lie" ? LIES_AT : along - LEADS_BY)) / PULLS / 60));
  if (g && g.stage !== "alongside") {
    if (g.want === want && g.stage !== "coming" && !g.home) return { ok: false, why: "at it" };
    const stays = g.home && g.want === want && g.stage !== "coming";
    g.want = want; delete g.home;
    if (stays) return { ok: true, minutes: 0, stays };
    if (g.stage !== "lowering") g.stage = "going";
    return { ok: true, minutes: pull(byTheLine(g).along) };
  }
  // Going to and fro for the soldiers (ferry.ts): she puts what she has aboard first, and takes the lantern then.
  const jolly = soldiersOf(world)?.ferried?.jolly;
  if (jolly) { jolly.then = want; return { ok: true, minutes: pull(along), after: true }; }
  if (me.u > HOOKS_AT) return { ok: false, why: "way on" };
  const lowered = fromTheWater(world, false);
  c.guide = { stage: "lowering", want, x: me.x, y: me.y, ready: world.t + lowered };
  // Sent with the bar about to shut, she was promised for a quarter of an hour after it, and nobody said so (a newcomer's play, 2026-12-30).
  const minutes = Math.round(lowered / 60) + pull(along), bar = barWater(world);
  return { ok: true, minutes, ...(want === "lie" && bar && bar.from <= world.t && bar.until > world.t && world.t + minutes * 60 > bar.until ? { late: bar.until } : {}) };
}

/** Called back to the ship. False if she is not away. */
export function recallGuide(world: World): boolean {
  const g = world.channel?.guide;
  if (!g || g.stage === "alongside") return false;
  if (wayFor(world, g, ours(world).ship)) { g.stage = "coming"; delete g.home; } else g.home = true;
  return true;
}

/** A boat floats in so little (m); the way is looked along so often (m), and the hour it opens so often (s). */
const LOOKS_ALONG = 25, LOOKS_EVERY = 300;
/** There will be water for her all the way from here to there, as she comes to each part of it, leaving at `t`. Inside the bar the sands dry on both sides of the channel before it does, so there is no other way round. */
function wayFor(world: World, from: Pt, to: Pt, t = world.t): boolean {
  const off = Maths.hypot(to.x - from.x, to.y - from.y);
  if (off <= HOOKS_ON) return true;
  for (let d = 0; d <= off; d += LOOKS_ALONG) if (depthAt(world, { x: from.x + ((to.x - from.x) * d) / off, y: from.y + ((to.y - from.y) * d) / off }, t + d / PULLS) < SITS_IN) return false;
  return true;
}
/** When the way between the ship and the jolly boat's place opens (game time, s): hers home, if she is at it, else down to it. Now, if it is open; null, not within so long (two tides). */
export function wayOpens(world: World, want: Guide["want"] = "lie", within = 26 * 3600): number | null {
  const me = ours(world).ship, g = world.channel?.guide, away = g && g.stage !== "alongside" && g.stage !== "lowering", along = byTheLine(me).along;
  const from = away ? { x: g.x, y: g.y } : { x: me.x, y: me.y }, to = away ? { x: me.x, y: me.y } : onTheLine(want === "lie" ? LIES_AT : Math.max(LIES_AT, along - LEADS_BY));
  for (let t = world.t; t <= world.t + within; t += LOOKS_EVERY) if (wayFor(world, from, to, t)) return t;
  return null;
}

/** The lights of the way out: hers while she lies or leads, and the one on the white rock astern, if there is one. */
export function channelLights(world: World): { id: string; name: string; x: number; y: number; height: number; range: number }[] {
  const g = world.channel?.guide;
  return [
    ...(g && boatsLight(world) ? [{ id: "jolly-boat", name: "the jolly boat's light", x: g.x, y: g.y, height: BOAT_HIGH, range: LANTERN_RANGE }] : []),
    ...(rockLit(world) ? [{ id: "astern", name: "the light on the white rock", ...onTheLine(ASTERN_AT), height: ASTERN_HIGH, range: LANTERN_RANGE }] : []),
  ];
}

/** How the ship lies by the lights: how far off the line (m), the side they show on and the side to go to; by which of them; and what nobody could tell from being on it, and what he speaks of (m). */
export interface LightsLie { off: number; hand: "larboard" | "starboard"; toward: "west" | "east"; by: "both" | "boat" | "rock"; near: number; open: number }

/** Null with no light shown. */
export function lightsLie(world: World): LightsLie | null {
  if (!lightsOut(world)) return null;
  const me = ours(world).ship, { off, along } = byTheLine(me), west = off > 0, boat = boatsLight(world), rock = rockLit(world), by = boat && rock ? "both" : boat ? "boat" : "rock";
  // The line lies square off the way in: to the west of her, W by S.
  const square = world.channel!.line + (west ? 90 : -90), far = by === "both" ? 0 : Math.abs(along - (boat ? byTheLine(world.channel!.guide!).along : ASTERN_AT));
  return { off, hand: norm180(square - me.heading) < 0 ? "larboard" : "starboard", toward: west ? "west" : "east", by, near: Math.max(ON_THE_LINE, far * DOUBT), open: Math.max(OPEN, 2 * far * DOUBT) };
}
/** One light by the compass is known to three quarters of a degree: so much to a side for each metre off. ESTIMATE. */
const DOUBT = Maths.tan((0.75 * Math.PI) / 180);

/** So near the line (m), nobody could say that the lights are not opposite. ESTIMATE: a degree or so, half-way between them. */
export const ON_THE_LINE = 15;
/**
 * The course for the way out as the lights lie: a point and a half toward the side that she wants, and the line's own when they are opposite, or not shown. A little to windward
 * of the line she is let be, unless she is on her way back to it: the master pulls her there on purpose before he sets sail (to-the-line.ts), and the first lieutenant sent her
 * back across it in the same minute (2026-12-28).
 */
export function outCourse(world: World): number {
  const l = lightsLie(world), out = world.channel!.line + 180, helm = ours(world).crew.helm.order, wind = world.wind;
  if (!l) return norm360(out);
  const across = l.toward === "west" ? -1 : 1, windward = Maths.sin(((wind.meanDir - out) * Math.PI) / 180) * across < 0;
  const back = helm.kind === "course" && norm180(helm.heading - out) * across > ACROSS;
  return norm360(out + (Math.abs(l.off) < (windward && !back ? l.open : l.near) ? 0 : across * 16.875));
}
/** The course ordered is so far (deg) across the line: she was sent over to it, and is to be called back when she has come there. */
const ACROSS = 10;

/** How far off the line she is, as he judges it by how wide the lights are open: to the ten yards near it, and the fifty when they are wide. */
export function yardsOff(off: number): number {
  const y = Math.abs(off) / YARD;
  return y < 100 ? Math.max(10, Math.round(y / 10) * 10) : Math.round(y / 50) * 50;
}

/** Before the morning's water on the bar he has the boat sent down to it (s): her pull there, and the anchor weighed. ESTIMATE. */
const FOR_THE_MORNING = 2700;

/** The master's: the boat suggested at anchor, with the passengers gone in; and the lights called when they open. */
export function guideChecks(world: World): Seen[] {
  const c = world.channel, v = ours(world);
  if (!c || v.ship.aground) return [];
  const gone = onErrand(world, "land") || world.shoreParties?.some((p) => p.kind === "passengers" && p.where === "ashore");
  // The jolly boat is wanted at the beach too (ferry.ts): he asks for her when it is time that she went down to the bar.
  const wanted = soldiersOf(world)?.where === "ashore" && soldiersOf(world)!.ferried!.held !== "told" && world.t < (barWater(world)?.until ?? 0) - GETTING_OUT - BEFORE_OUT;
  // Told to go, she has only her soldiers to put aboard first, and is not asked for again (the second newcomer: asked four times after his yes).
  const told = ["lie", "lead"].includes(soldiersOf(world)?.ferried?.jolly?.then ?? "");
  // For the morning's water, after a night shut in, he asks again, though he was told no in the evening.
  const morning = !!c.night?.sat && !!barWater(world) && barWater(world)!.from - world.t < FOR_THE_MORNING;
  if (v.crew.moored) return !c.guide && !c.rock && !told && (!wanted || morning) && gone && channelStage(world) === "pool" && (barLeft(world) || morning)
    ? [noticed("jolly-offered", { grace: OFFERS_AFTER, facts: {}, ...(morning ? { matter: "morning" } : {}), proposal: { kind: "guide", want: "lie" } })] : [];
  // He is pulling her up to the line himself, and says when she is there: "she's on the line again", said four minutes before it, was one man telling two things (T284).
  // And held by an anchor laid out she can steer for neither light.
  if (aimAbout(world, "line") || ridesToAny(v)) return [];
  const l = channelStage(world) === "offing" ? null : lightsLie(world), steer = compassWords(outCourse(world)), helm = v.crew.helm.order;
  if (l && Math.abs(l.off) < l.near && helm.kind === "course" && Math.abs(norm180(helm.heading - c.line - 180)) > ACROSS && Math.abs(norm180(helm.heading - c.line - 180)) < 60) return [noticed("lights-open", { grace: 0, matter: "opposite", proposal: null, facts: { how: "opposite", by: l.by, steer } })];
  return l && Math.abs(l.off) >= l.open ? [noticed("lights-open", { grace: 0, matter: l.toward, proposal: null, facts: { by: l.by, hand: l.hand, toward: l.toward, steer, yards: String(yardsOff(l.off)) } })] : [];
}

/** One step of the jolly boat. */
export function stepGuide(world: World): GameEvent[] {
  const g = world.channel?.guide;
  if (!g || g.stage === "alongside") return [];
  const me = ours(world).ship, tell = (what: string, significance: 1 | 2): GameEvent[] => [{ t: world.t, type: "JollyBoat", significance, data: { what } }];
  const v = g.stage !== "lowering" ? awayAtWork(world, g, false) : world.t >= g.ready! - MANNED_IN ? manAtSide(world, false) : jollyAfloat(world);
  g.x = (v?.ship ?? me).x; g.y = (v?.ship ?? me).y;
  if (g.stage === "lowering") {
    if (world.t >= g.ready!) { g.stage = "going"; delete g.ready; }
    return [];
  }
  // Called back, and the sand between has water over it again.
  if (g.home && world.t % 30 === 0 && wayFor(world, g, me)) { g.stage = "coming"; delete g.home; return tell("water", 1); }
  const away = () => Maths.hypot(me.x - g.x, me.y - g.y), along = byTheLine(me).along;
  // Over the bar with the ship past her, or nearly, her work is done.
  if (g.stage !== "coming" && along <= OUT) g.stage = "coming";
  if (g.stage === "coming") {
    const home = pullHome(world, v!);
    if (away() <= HOOKS_ON && !home && me.u > HOOKS_AT) return g.waits ? [] : ((g.waits = true), tell("way-on", 2));
    if (home) {
      g.stage = "alongside"; delete g.waits;
      // Out over the bar there is no more use for it ("By the log we should be in the pool", he said there, 2026-12-28).
      if (outsideTheBar(world)) delete world.channel!.lost;
      return tell("back", 2);
    }
    return [];
  }
  const ahead = Math.max(LIES_AT, along - LEADS_BY), to = g.want === "lie" ? LIES_AT : ahead, there = pullFor(world, v!, onTheLine(to, clearOfUs(world, g)), g.want === "lie" || ahead === LIES_AT || me.u < SLOW ? "keeps" : undefined) <= ON_STATION;
  if (g.stage === "going" && there) {
    g.stage = g.want === "lie" ? "lying" : "leading";
    return tell(g.stage, 2);
  }
  // Stopped at the bar, she lies for the ship to pass her.
  if (g.stage === "leading" && along - LEADS_BY > LIES_AT && away() < LEADS_BY / 3 && !g.waits) { g.waits = true; return tell("close", 2); }
  if (g.waits && away() > LEADS_BY / 2) delete g.waits;
  return [];
}

/** So near her place (m) she has come to it, and shows the light. */
const ON_STATION = 4;
/** The ship so nearly stopped (m/s) that she lies ahead of her on her oars. */
const SLOW = 0.3;
/** The ship so near (m along the line), and not so far to one side as this (m), she pulls out of her way, and lets her pass. ESTIMATES. */
const RUN_DOWN_IN = 90, PASSES_BY = 16;
/** How far to one side of the line (m) she is to lie for the ship to go by her: none while there is no need. */
function clearOfUs(world: World, g: Guide): number {
  const me = ours(world).ship, a = byTheLine(me), b = byTheLine(g), near = a.along - b.along;
  if (Math.abs(me.u) < SLOW || near > RUN_DOWN_IN || near < -RUN_DOWN_IN / 2 || Math.abs(a.off) > 2 * PASSES_BY) return 0;
  return a.off + PASSES_BY * (a.off > 0 ? -1 : 1);
}
