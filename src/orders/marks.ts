/**
 * The marks on the land measured by the captain (docs/design/the-pilots-channel.md, PC3): a bearing by the compass, the angle
 * between two of them by the sextant, and two of them in line. Only marks that show from the sea and can be made out just now
 * (`World.channel`'s; no other level has any). What is measured is the truth to the instrument's fineness, and nothing is drawn
 * from the dice.
 *
 * A bearing is ruled on the chart. When another mark's was taken within ten minutes and the two cross well, the first is carried
 * on by the ship's run since, and the master sets his reckoning where they cross.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo } from "../core/relative.ts";
import { halfPointWords, norm180 } from "../core/angles.ts";
import type { Landmark } from "../coast/pilots-bay.ts";
import { ruleBearing } from "./chart.ts";
import { channelStage, marksSeen, onWestSide, opened, sandClose } from "./channel.ts";
import { depthAt } from "../coast/coast.ts";
import { YARD } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { draughtOf } from "./lighten.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { crossBearings, fixByMarks, tooDarkFor } from "./departure.ts";
import type { GameEvent } from "./types.ts";
import { pilotsWord } from "./pilots-word.ts";
import { ours, type World } from "./world.ts";

/** What the captain has measured, and what he waits for: the angle between two marks, or with one alone (`b` left out) its bearing. */
export interface Sights {
  bearings: Record<string, { t: number; bearing: number; at: { x: number; y: number } }>;
  angles: Record<string, { t: number; deg: number }>;
  /** Found on the shore by the glass held upon them, and known by their names since; one whose bearing has been had is known without. */
  found?: string[];
  wait?: { a: string; b?: string; deg: number; was: number; /** Waited for in one, `was` being how far open and to which side. */ one?: true };
}

/** A bearing serves for a cross with another this long (s). ESTIMATE. */
const SERVES = 600;
/** The sextant measures no wider than this (deg). */
const WIDEST = 120;
/** Marks no further apart than this are in one, to the eye at the glass (deg). ESTIMATE: a third of the mill's breadth through eight powers. */
const IN_ONE = 0.3;
/** Two readings of one angle must differ by this to say which way it goes (deg). */
const MOVED = 0.5;

/** How the master says that two bearings met: the deck page tells it, where a bearing alone, measured by the glass, is shown on the mark. */
export const CROSSES = "It crosses with";

const sights = (world: World): Sights => (world.channel!.sights ??= { bearings: {}, angles: {} });
const cap = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);
const half = (d: number) => Math.round(d * 2) / 2;
const degrees = (d: number) => `${d} degree${d === 1 ? "" : "s"}`;
const trueBearing = (world: World, m: Landmark) => bearingTo(ours(world).ship, m);
const between = (world: World, a: Landmark, b: Landmark) => Math.abs(norm180(trueBearing(world, a) - trueBearing(world, b)));

/** The mark of that id, if the land has it; null in every other level. */
export const markOf = (world: World, id: string): Landmark | null => world.channel?.marks.find((m) => m.id === id) ?? null;

/** After dark no bearing is had of any of them, whatever may be seen of one in the glass (the user, 2026-12-29): the white rock and the mill are then for his own eye. */
const DARK_ANGLE = "It's too dark to measure between the marks, sir.";

/** The glass held upon it till he makes it out: nothing is measured, and nobody says anything. */
export function findLandmark(world: World, m: Landmark): void {
  if (!marksSeen(world)) return;
  const s = sights(world);
  if (!s.found?.includes(m.id)) (s.found ??= []).push(m.id);
}

/** "What does the spire bear?": the bearing, ruled on the chart, and her place if it crosses another. */
export function takeBearing(world: World, m: Landmark): string {
  if (!marksSeen(world)) return tooDarkFor(m.name);
  const bearing = Math.round(trueBearing(world, m)) % 360, s = sights(world), at = reckonedOf(world);
  s.bearings[m.id] = { t: world.t, bearing, at: { x: at.x, y: at.y } };
  ruleBearing(world, m, bearing);
  const said = `${cap(m.name)} bears ${halfPointWords(bearing)}, ${degrees(bearing)}, sir.`;
  const others = world.channel!.marks.filter((o) => o.id !== m.id && s.bearings[o.id] && world.t - s.bearings[o.id]!.t <= SERVES)
    .sort((a, b) => s.bearings[b.id]!.t - s.bearings[a.id]!.t);
  for (const o of others) {
    const b = s.bearings[o.id]!, run = { x: at.x - b.at.x, y: at.y - b.at.y };
    const place = crossBearings(m, bearing, { x: o.x + run.x, y: o.y + run.y }, b.bearing);
    if (!place) continue;
    const by = { x: place.x - at.x, y: place.y - at.y }, shift = fixByMarks(world, place);
    // The bearings already taken go with the reckoning they were taken by.
    for (const k of Object.values(s.bearings)) { k.at.x += by.x; k.at.y += by.y; }
    return `${said} ${CROSSES} ${o.name}. ${shift}`;
  }
  return `${said} I've ruled it on the chart.`;
}

/** "What is the angle between the spire and the tree?": by the sextant. */
export function measureAngle(world: World, a: Landmark, b: Landmark): string {
  if (a.id === b.id) return "It wants two marks to measure between, sir.";
  if (!marksSeen(world)) return DARK_ANGLE;
  const deg = between(world, a, b), key = [a.id, b.id].sort().join(), was = sights(world).angles[key];
  if (deg > WIDEST) return `They're too wide apart for the sextant, sir: it measures ${degrees(WIDEST)}, and no more.`;
  sights(world).angles[key] = { t: world.t, deg };
  const way = !was || Math.abs(deg - was.deg) < MOVED ? "" : deg > was.deg ? ", and opening" : ", and closing";
  return `${cap(degrees(Math.round(deg)))} between ${a.name} and ${b.name}${way}, sir.`;
}

/** "Tell me when the spire and the tree are 84 degrees apart." */
export function waitForAngle(world: World, a: Landmark, b: Landmark, deg: number): string {
  if (a.id === b.id) return "It wants two marks to measure between, sir.";
  if (!marksSeen(world)) return DARK_ANGLE;
  if (deg > WIDEST) return `The sextant measures ${degrees(WIDEST)}, sir, and no more.`;
  const now = between(world, a, b);
  sights(world).wait = { a: a.id, b: b.id, deg, was: now };
  return `Aye aye, sir: ${degrees(Math.round(now))} now, and I'll sing out at ${deg}.`;
}

/** Within this of the bearing waited for, she is on it (deg). ESTIMATE. */
const ON_IT = 0.5;
/** "Tell me when the spire bears southeast half south", which is how the entry is laid down. */
export function waitForBearing(world: World, m: Landmark, deg: number): string {
  if (!marksSeen(world)) return tooDarkFor(m.name);
  const off = norm180(trueBearing(world, m) - deg);
  if (Math.abs(off) < ON_IT) return `${cap(m.name)} bears ${halfPointWords(deg)} now, sir.`;
  sights(world).wait = { a: m.id, deg, was: off };
  return `Aye aye, sir: ${m.name} bears ${halfPointWords(trueBearing(world, m))} now, and I'll sing out at ${halfPointWords(deg)}.`;
}

/** The two marks of the line: the nearer, that is followed, and the farther. */
const leading = (world: World): [Landmark, Landmark] => [markOf(world, "rock")!, markOf(world, "mill")!];

/** How far the nearer is open to the right of the farther (deg); to the left, less than nothing. */
function openBy(world: World): number {
  const [near, far] = leading(world);
  return norm180(trueBearing(world, near) - trueBearing(world, far));
}

/** "Tell me when they are in one": how they stand now, and he sings out when they are. After dark he undertakes nothing of them. */
export function waitForOne(world: World): string {
  const said = marksStand(world), open = openBy(world), [near, far] = leading(world);
  if (!marksSeen(world) || / are in one, sir\.$/.test(said)) return said;
  sights(world).wait = { a: near.id, b: far.id, deg: 0, was: open, one: true };
  const [, words, order] = /^(.*?)( \([^()]*\))?$/s.exec(said)!;
  return `${words} I'll sing out when they're in one.${order ?? ""}`;
}

/** The sand is on the side she has gone to: how near, nobody aboard can see, but the marks so far open are near it. Empty with him away, or room enough. */
const sandNear = (world: World, side: "east" | "west"): string => channelStage(world) === "offing" || !sandClose(world) ? "" : ` The sand's that way, to the ${side}, and not far.`;

/** "How do the marks stand?" */
export function marksStand(world: World): string {
  const [near, far] = leading(world);
  if (!marksSeen(world)) return `I can't make out the marks in this light, sir.`;
  const open = openBy(world), wide = Math.abs(open);
  // Open by enough for the pilot to say so, they are not in one to the master (the second newcomer: told both in a minute).
  if (wide <= IN_ONE && !opened(world)) return `${cap(near.name)} and ${far.name} are in one, sir.`;
  const right = open > 0, by = wide < 1 ? "by less than a degree" : `by ${degrees(half(wide))}`;
  // Right of the far mark as he looks at them: with the land to the southward, that is to the west.
  const side = Maths.cos((trueBearing(world, far) * Math.PI) / 180) < 0 ? (right ? "west" : "east") : right ? "east" : "west";
  // The pilot has just had her turn along the line: the master does not send her on across it (a play from the page, 2026-12-28).
  if (world.officers.findings.some((f) => f.kind === "coming-in-one")) return `${cap(near.name)} is open to the ${right ? "right" : "left"} of ${far.name} ${by}, sir, and closing: she's coming to the line.`;
  // Steered as he called for, till they are near one: the master has nothing else for her (T284).
  const his = pilotsWord(world);
  if (his.now === "steered" && world.pilot?.called?.go === (right ? "right" : "left")) return `${cap(near.name)} is open to the ${right ? "right" : "left"} of ${far.name} ${by}, sir, and she's steered as the pilot called for, to bring them in one.${sandNear(world, side === "east" ? "west" : "east")}`;
  if (his.now === "order" && his.about) return `${cap(near.name)} is open to the ${right ? "right" : "left"} of ${far.name} ${by}, sir: too wide, by the pilot, for her to win back to the line before the sand. (${his.order})`;
  if (side === "east" && onWestSide(world)) return `${cap(near.name)} is open to the left of ${far.name} ${by}, sir: she's a little to the west of the line, and that's the side to be on.${sandNear(world, "west")}`;
  return `${cap(near.name)} is open to the ${right ? "right" : "left"} of ${far.name} ${by}, sir: she wants to go to the ${side}.${sandNear(world, side === "east" ? "west" : "east")}`;
}

/** The angle or the bearing he waits for, reached: told once. If the light goes first, that is told instead. */
export function stepSights(world: World): GameEvent[] {
  const w = world.channel?.sights?.wait;
  if (!w) return [];
  if (w.b === undefined) return stepBearing(world, w);
  const a = markOf(world, w.a)!, b = markOf(world, w.b)!;
  if (!marksSeen(world)) { delete world.channel!.sights!.wait; return [{ t: world.t, type: "MarksLost", significance: 2, data: { a: a.name, b: b.name } }]; }
  if (w.one) {
    const open = openBy(world);
    if (Math.abs(open) > IN_ONE && open * w.was > 0) { w.was = open; return []; }
    delete world.channel!.sights!.wait;
    return [{ t: world.t, type: "MarksApart", significance: 3, data: { a: a.name, b: b.name, one: true } }];
  }
  const now = between(world, a, b);
  if ((w.was - w.deg) * (now - w.deg) > 0) { w.was = now; return []; }
  delete world.channel!.sights!.wait;
  return [{ t: world.t, type: "MarksApart", significance: 3, data: { a: a.name, b: b.name, deg: w.deg } }];
}

/** The same of one mark's bearing: `was` is how far off it she was. */
function stepBearing(world: World, w: { a: string; deg: number; was: number }): GameEvent[] {
  const m = markOf(world, w.a)!, s = world.channel!.sights!;
  if (!marksSeen(world)) { delete s.wait; return [{ t: world.t, type: "MarksLost", significance: 2, data: { a: m.name } }]; }
  const off = norm180(trueBearing(world, m) - w.deg);
  // Passed: from one side of it to the other, and not round by the mark's back.
  if (w.was * off > 0 || Math.abs(off) > 90) { w.was = off; return []; }
  delete s.wait;
  return [{ t: world.t, type: "MarksApart", significance: 3, data: { a: m.name, bears: halfPointWords(w.deg) } }];
}
