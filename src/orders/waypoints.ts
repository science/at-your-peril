/**
 * The captain's waypoints on the chart (docs/design/the-chart-instruments.md, "Waypoints", T244; the user, 2026-12-26). Marked in pencil at a point he
 * chooses, with a letter or a name of his own. A waypoint is a place in his orders like another: made for, asked after, its bearing ruled. The lines it was
 * marked by may be rubbed out, and it stays until it is rubbed out by itself.
 *
 * As she comes up with one the master says so, once each time: by his reckoning, which is all that he has to tell by, so where the reckoning is out the
 * call is out with it. One marked by the Tacks tool is where to go about (`tack`): there he asks, if she is on the other tack.
 * The figures marked ESTIMATE are decided here.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { KNOT } from "../core/units.ts";
import { lyingFast } from "./anchor-watch.ts";
import { channelStage, marksSeen } from "./channel.ts";
import { ENTRY, POOL } from "./channel-entry.ts";
import { doubtOf, reckonedOf } from "./dead-reckoning.ts";
import { noticed } from "./findings.ts";
import type { Seen } from "./officers.ts";
import { setAllowed } from "./tide-set.ts";
import type { GameEvent } from "./types.ts";
import { ours, type World } from "./world.ts";

type Tack = "starboard" | "larboard";
/** How she stands to a mark: `open`, it has been ahead of her since she last passed it; `due`, she has come to where she is to go about, and when. */
export interface Passing { open?: true; due?: number; /** Told of, and not to be told of again till she has been away from it. */ called?: true; /** Last made for by order (game time, s). */ bound?: number }
export interface Waypoint {
  id: string;
  /** A letter, "P", or his own words, "the gap". */
  name: string;
  x: number;
  y: number;
  /** She is to go about here, on to this tack. */
  tack?: Tack;
  passing?: Passing;
}

/** Letters for those he does not name, from P on: strange sails have theirs from A (known.ts). None is a point of the compass, and neither O nor I nor Z, which are read as figures. */
const LETTERS = "PQRTUVXYMLKJHGFDCBA";
/** Passed no farther off than this (m), it is called; and a mark to go about at, which the way she makes may bring out to one side, a good deal farther. ESTIMATES. */
const CALLED = 556, CALLED_TURN = 926;
/** He speaks so long before she is up with a mark to go about at, for the hands to get to their stations (s), and with any other so near (s). ESTIMATES. */
const TURN_AHEAD = 25, AHEAD = 5;
/** Asked and not answered in this time (s), or gone about, it is past. ESTIMATE. */
const DUE_FOR = 150;
/** So unsure of her place (m), he will not swear to a mark; and so long after coming to a place by his order (s) it is not called again. ESTIMATES. */
export const UNSURE_AT_MARK = 370;
const JUST_TOLD = 300;
/** With less way than this over the ground (m/s) she passes nothing. */
const LEAST_WAY = 0.5 * KNOT;
/** Called once, a mark is not called again till she has been so far from it (m): drifting by it hove to, she was told of it at every swing of her head (a newcomer's play, 2026-12-27). ESTIMATE. */
const AWAY_AGAIN = 2 * CALLED;

/** As it is spoken of: "waypoint P", or his own name for it. */
export const waypointName = (w: Pick<Waypoint, "name">): string => (w.name.length === 1 ? `waypoint ${w.name}` : w.name);

const plain = (n: string) => n.toLowerCase().replace(/^(?:the|a) /, "").replace(/^(?:waypoint|mark|point) (?=\w$)/, "");
/** The waypoint of that id or name, however he says it. */
export const waypointOf = (world: World, words: string): Waypoint | null => world.waypoints?.find((w) => w.id === words || plain(w.name) === plain(words)) ?? null;

/** A name already on the chart, or known of: another waypoint's, a place in the orders, a buoy, a strange sail's letter. */
export function nameTaken(world: World, name: string, but?: Waypoint): boolean {
  const n = plain(name);
  if (Object.values(ours(world).known?.list ?? {}).some((k) => k.tag?.toLowerCase() === n)) return true;
  return [...(world.waypoints ?? []).filter((w) => w !== but), ...(world.levelOrders?.places ?? []), ...world.objects].some((x) => plain(x.name) === n || ("aliases" in x && x.aliases.some((a) => plain(a) === n)));
}

/** Marked there, with his name for it or the next letter; null if there is no letter left. */
export function markWaypoint(world: World, at: { x: number; y: number }, name?: string, tack?: Tack): Waypoint | null {
  const list = (world.waypoints ??= []), letter = [...LETTERS].find((l) => !nameTaken(world, l));
  const called = name ?? letter;
  if (!called) return null;
  const n = Math.max(0, ...list.map((w) => Number(w.id.slice(2)))) + 1;
  const w: Waypoint = { id: `wp${n}`, name: called, x: at.x, y: at.y, ...(tack ? { tack } : {}) };
  list.push(w);
  return w;
}

export function eraseWaypoint(world: World, w: Waypoint): void {
  world.waypoints = world.waypoints!.filter((x) => x !== w);
  if (!world.waypoints.length) delete world.waypoints;
}

/** Her way over the ground as he reckons it (m/s): the log, the leeway and the set he allows for. */
function wayReckoned(world: World): { x: number; y: number } {
  const log = world.reckoned?.log, h = ((ours(world).ship.heading + (log?.leeway ?? 0)) * Math.PI) / 180, v = (log?.kn ?? 0) * KNOT, s = setAllowed(world);
  return { x: v * Maths.sin(h) + s.east, y: v * Maths.cos(h) + s.north };
}

/** She goes the other way than the line in: out by the channel (the user's game, 2026-12-27: told the line in as she left). */
const standingOut = (way: { x: number; y: number }, line: number): boolean => way.x * Maths.sin((line * Math.PI) / 180) + way.y * Maths.cos((line * Math.PI) / 180) < 0;

/** The tack she is on. */
const tackNow = (world: World): Tack => (norm180(world.wind.meanDir + world.wind.veer - ours(world).ship.heading) >= 0 ? "starboard" : "larboard");

/** Each step, after his reckoning: the marks she has come up with. The pilot's entry is one of them, once it is on the chart. */
export function stepWaypoints(world: World): GameEvent[] {
  const entry = world.levelOrders?.places?.filter((p) => p.pencilled) ?? [], list: (Waypoint & { through?: number; pencilled?: unknown })[] = [...(world.waypoints ?? []), ...entry];
  if (!list.length || lyingFast(ours(world))) return [];
  const v = ours(world), at = reckonedOf(world), way = wayReckoned(world), speed = Maths.hypot(way.x, way.y), out: GameEvent[] = [];
  const about = !!v.crew.manoeuvre && !v.crew.manoeuvre.done, bound = v.order?.status === "active" && v.order.spec.kind === "make-for" ? v.order.spec.target : null;
  for (const w of list) {
    const p = (w.passing ??= {});
    if (bound === w.id) p.bound = world.t;
    if (p.due !== undefined && (about || tackNow(world) === w.tack || world.t - p.due > DUE_FOR)) delete p.due;
    const dx = w.x - at.x, dy = w.y - at.y;
    if (p.called && Maths.hypot(dx, dy) > AWAY_AGAIN) delete p.called;
    if (speed < LEAST_WAY || p.called) continue;
    const ahead = (dx * way.x + dy * way.y) / speed, right = (dx * way.y - dy * way.x) / speed;
    if (ahead > speed * (w.tack ? TURN_AHEAD : AHEAD)) { p.open = true; continue; }
    if (!p.open) continue;
    delete p.open;
    if (Math.abs(right) > (w.tack ? CALLED_TURN : CALLED) || about) continue;
    if (w.tack) { if (tackNow(world) !== w.tack) p.due = world.t; continue; }
    // Making for it by his order, the master tells of it in his own way when she is there.
    // Nor the line in, to a ship being brought to an anchor (channel-lie-outside.ts).
    // And that he has just told: his order done as she came there, he said it over again at the next step (a newcomer's play, 2026-12-28).
    if ((p.bound !== undefined && world.t - p.bound < JUST_TOLD) || (w.through !== undefined && ours(world).comingTo)) continue;
    p.called = true;
    // So unsure of where she is, he leaves it to the pilot, who has her place by the marks: "the pool's abeam, and I'd not swear to it within a mile" (the same play).
    if (w.pencilled && doubtOf(world) >= UNSURE_AT_MARK && marksSeen(world) && channelStage(world) !== "offing") continue;
    // Going in, the entry and the pool are the captain's to find, by the sextant and the marks (the user, 2026-12-29).
    if (world.channel && (w.id === ENTRY || w.id === POOL) && !standingOut(way, world.channel.line)) continue;
    out.push({ t: world.t, type: "WaypointPassed", significance: 3, data: { name: waypointName(w), off: Math.abs(right), hand: right > 0 ? "starboard" : "larboard", ...(world.coast ? { doubt: doubtOf(world) } : {}), ...(w.through !== undefined ? { out: true } : {}) } });
  }
  return out;
}

/** The master's: she is at the mark to go about. */
export function waypointChecks(world: World): Seen[] {
  const w = world.waypoints?.find((x) => x.passing?.due !== undefined);
  return w ? [noticed("go-about", { grace: 0, matter: `${w.id}:${w.passing!.due}`, facts: { mark: waypointName(w) }, proposal: { kind: "tack" } })] : [];
}
