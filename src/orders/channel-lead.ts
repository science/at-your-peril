/**
 * The jolly boat in the pilot's channel (docs/design/the-pilots-channel.md, PC7; the user, 2026-12-26: "put out the jolly boat with a
 * hooded bullseye lantern pointing towards the ship"). By night the marks on the land cannot be seen. The pilot goes in her, with a
 * pole to sound by and a dark lantern, which shows on one side only, and that side to the ship:
 *
 * - to **lie at the bar** as a mark. The friends have left a lantern on the white rock, astern. She is on the line when the two are
 *   opposite each other; off it, both lie to one side of her, and that is the side to go to.
 * - or to **lead**, two hundred yards ahead, sounding as she goes. She pulls at two and a half knots and no more.
 *
 * She comes back when she is called, or of herself once the ship is over the bar. The pilot being in her, he says nothing aboard.
 * She is a place and a light and no vessel: nothing can run into her. She is hailed clear instead. Figures marked ESTIMATE are decided here.
 */
import { onTheLine, byTheLine } from "../coast/pilots-bay.ts";
import { compassWords, norm180, norm360 } from "../core/angles.ts";
import { KNOT, YARD } from "../core/units.ts";
import { barLeft, barWater, channelStage, lightsOut, OUT, outsideTheBar, type Guide } from "./channel.ts";
import { LANTERN_RANGE } from "./clarity.ts";
import { noticed } from "./findings.ts";
import { fromTheWater, GETTING_OUT, soldiersOf } from "./ferry.ts";
import { onErrand } from "./landing.ts";
import type { Seen } from "./officers.ts";
import { DT, ours, type GameEvent, type World } from "./world.ts";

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

export type GuideAnswer = { ok: true; minutes: number; after?: true } | { ok: false; why: "no channel" | "not in it" | "way on" | "at it" };

/** The jolly boat sent: to lie at the bar, or to lead. Away already, she does the other instead. */
export function sendGuide(world: World, want: Guide["want"]): GuideAnswer {
  const c = world.channel, me = ours(world).ship;
  if (!c) return { ok: false, why: "no channel" };
  if (channelStage(world) === "offing") return { ok: false, why: "not in it" };
  const g = c.guide, along = byTheLine(me).along;
  const pull = (from: number) => Math.max(1, Math.round((from - (want === "lie" ? LIES_AT : along - LEADS_BY)) / PULLS / 60));
  if (g && g.stage !== "alongside") {
    if (g.want === want && g.stage !== "coming") return { ok: false, why: "at it" };
    g.want = want;
    if (g.stage !== "lowering") g.stage = "going";
    return { ok: true, minutes: pull(byTheLine(g).along) };
  }
  // Going to and fro for the soldiers (ferry.ts): she puts what she has aboard first, and the pilot goes down into her.
  const jolly = soldiersOf(world)?.ferried?.jolly;
  if (jolly) { jolly.then = want; return { ok: true, minutes: pull(along), after: true }; }
  if (me.u > HOOKS_AT) return { ok: false, why: "way on" };
  const lowered = fromTheWater(world);
  c.guide = { stage: "lowering", want, x: me.x, y: me.y, ready: world.t + lowered };
  return { ok: true, minutes: Math.round(lowered / 60) + pull(along) };
}

/** Called back to the ship. False if she is not away. */
export function recallGuide(world: World): boolean {
  const g = world.channel?.guide;
  if (!g || g.stage === "alongside") return false;
  g.stage = "coming";
  return true;
}

/** The lights of the way out: hers while she lies or leads, and the friends' on the white rock astern while hers shows. */
export function channelLights(world: World): { id: string; name: string; x: number; y: number; height: number; range: number }[] {
  const g = world.channel?.guide;
  if (!g || !lightsOut(world)) return [];
  return [
    { id: "jolly-boat", name: "the jolly boat's light", x: g.x, y: g.y, height: BOAT_HIGH, range: LANTERN_RANGE },
    { id: "astern", name: "the friends' light on the white rock", ...onTheLine(ASTERN_AT), height: ASTERN_HIGH, range: LANTERN_RANGE },
  ];
}

/** Which side of the ship the two lights lie, as she points; and which way she must go to have them opposite. Null with the lights not shown. */
export function lightsLie(world: World): { off: number; hand: "larboard" | "starboard"; toward: "west" | "east" } | null {
  if (!lightsOut(world)) return null;
  const me = ours(world).ship, off = byTheLine(me).off, west = off > 0;
  // The line lies square off the way in: to the west of her, W by S.
  const square = world.channel!.line + (west ? 90 : -90);
  return { off, hand: norm180(square - me.heading) < 0 ? "larboard" : "starboard", toward: west ? "west" : "east" };
}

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
  const across = l.toward === "west" ? -1 : 1, windward = Math.sin(((wind.meanDir - out) * Math.PI) / 180) * across < 0;
  const back = helm.kind === "course" && norm180(helm.heading - out) * across > ACROSS;
  return norm360(out + (Math.abs(l.off) < (windward && !back ? OPEN : ON_THE_LINE) ? 0 : across * 16.875));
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
  if (v.crew.moored) return !c.guide && !told && (!wanted || morning) && gone && channelStage(world) === "pool" && (barLeft(world) || morning)
    ? [noticed("jolly-offered", { grace: OFFERS_AFTER, facts: {}, ...(morning ? { matter: "morning" } : {}), proposal: { kind: "guide", want: "lie" } })] : [];
  const l = channelStage(world) === "offing" ? null : lightsLie(world), steer = compassWords(outCourse(world)), helm = v.crew.helm.order;
  if (l && Math.abs(l.off) < ON_THE_LINE && helm.kind === "course" && Math.abs(norm180(helm.heading - c.line - 180)) > ACROSS && Math.abs(norm180(helm.heading - c.line - 180)) < 60) return [noticed("lights-open", { grace: 0, matter: "opposite", proposal: null, facts: { how: "opposite", steer } })];
  return l && Math.abs(l.off) >= OPEN ? [noticed("lights-open", { grace: 0, matter: l.toward, proposal: null, facts: { hand: l.hand, toward: l.toward, steer, yards: String(yardsOff(l.off)) } })] : [];
}

/** One step of the jolly boat. */
export function stepGuide(world: World): GameEvent[] {
  const g = world.channel?.guide;
  if (!g || g.stage === "alongside") return [];
  const me = ours(world).ship, tell = (what: string, significance: 1 | 2): GameEvent[] => [{ t: world.t, type: "JollyBoat", significance, data: { what } }];
  if (g.stage === "lowering") {
    g.x = me.x; g.y = me.y;
    if (world.t >= g.ready!) { g.stage = "going"; delete g.ready; }
    return [];
  }
  const away = () => Math.hypot(me.x - g.x, me.y - g.y), along = byTheLine(me).along;
  // Over the bar with the ship past her, or nearly, her work is done.
  if (g.stage !== "coming" && along <= OUT) g.stage = "coming";
  if (g.stage === "coming") {
    if (away() <= HOOKS_ON) {
      if (me.u > HOOKS_AT) return g.waits ? [] : ((g.waits = true), tell("way-on", 2));
      g.stage = "alongside"; delete g.waits;
      // He kept no log of her while he was away; and out over the bar there is no more use for it ("By the log we should be in the pool", he said there, 2026-12-28).
      if (outsideTheBar(world)) delete world.channel!.lost;
      return tell("back", 2);
    }
    pullTo(g, me);
    return [];
  }
  const ahead = Math.max(LIES_AT, along - LEADS_BY), goal = onTheLine(g.want === "lie" ? LIES_AT : ahead), there = pullTo(g, goal);
  if (g.stage === "going" && there) {
    g.stage = g.want === "lie" ? "lying" : "leading";
    return tell(g.stage, 2);
  }
  // Stopped at the bar, she lies for the ship to pass her.
  if (g.stage === "leading" && along - LEADS_BY > LIES_AT && away() < LEADS_BY / 3 && !g.waits) { g.waits = true; return tell("close", 2); }
  if (g.waits && away() > LEADS_BY / 2) delete g.waits;
  return [];
}

/** A step's pull towards a place; true when she is there. */
function pullTo(g: Guide, to: { x: number; y: number }): boolean {
  const d = Math.hypot(to.x - g.x, to.y - g.y), step = PULLS * DT;
  if (d <= step) { g.x = to.x; g.y = to.y; return true; }
  g.x += ((to.x - g.x) / d) * step; g.y += ((to.y - g.y) / d) * step;
  return false;
}
