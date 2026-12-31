/**
 * What our people make of the lanterns on the cliff path, from the deck and the masthead (docs/design/the-cliff-path.md):
 * where one is, for the path runs along the top of a shore that they have on the chart; how many there are; and, watched for
 * five minutes, how fast they come. Whose they are they cannot tell. They say what they know that bears on it: whether the
 * round is due, and whether a lantern that went behind the land has come out again when it should.
 * Of the boat they know what her officer's flashes tell them, and the clock.
 */
import * as Maths from "../core/maths.ts";
import { norm180 } from "../core/angles.ts";
import { bearingTo } from "../core/relative.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { Rng } from "../core/rng.ts";
import { numberWords } from "../core/words.ts";
import { eyeOf, lightClarity, POSTS } from "./clarity.ts";
import { clearAt, offTheSand, groundAt, HAND_LANTERN, lanternOf, PACE, stepParties, WAY_DOWN, type CliffParty } from "./cliff.ts";
import { beachSentry, boatHome, downTheSand, fireOf, stepPickup, stepPickupWatch, type PickupNight } from "./cliff-pickup.ts";
import { lastSeenLantern } from "./lanterns.ts";
import { flashSeen, pullTo, stepDecoy, working } from "./cliff-boat.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { errandBoat, PER_HEAD, type ServiceEnd } from "./landing.ts";
import { shoreLine } from "../coast/fixture-bay.ts";
import { landShuts } from "./night-sight.ts";
import { ours, seedFor, type GameEvent, type World } from "./world.ts";

/** A lantern, or lanterns together, as our watch follows them. */
interface Followed {
  since: number;
  x0: number;
  told?: true;
  /** The pace they judge (m/s), once they have watched it. */
  pace?: number;
  /** Gone from sight: when, where along the path, and which way it was going. */
  gone?: { t: number; x: number; way: number; shut: boolean; inDoors?: true; overdue?: true; open?: number };
  passed?: true;
  way: number;
}
export interface CliffWatch {
  follows: Record<string, Followed>;
  /** The last lantern seen to pass the head of the beach: when, and which way (1 east). */
  last?: { t: number; way: number };
  sandTold?: true;
  /** What they saw flash on the beach, as they told it, and where: for the pages (present/night-seen.ts). */
  flashed?: { t: number; count: number; said: string; x: number; y: number }[];
  outTold?: true;
  /** The pickup, with nothing to decide: what has been said of a lantern on the path once, and is not said of every one. */
  once?: string[];
  shotsTold?: number;
  /** When the lanterns last seen to go down to the beach, or to go out near it, were on it, by our people's reckoning (s). */
  beach?: number;
  /** The first lieutenant has laid it before the captain, for this party. */
  asked?: Record<string, true>;
}

/** Seen this long before they speak (s); watched this long before they judge the pace (s), out by as much as this share. ESTIMATES. */
const SPEAKS = 20, WATCHED = 300, PACE_OUT = 0.15;
/** Gone this long, a lantern is gone (s). In the open again by their reckoning this long, and not seen, it is overdue (s). */
const GONE = 20, OVERDUE = 90;
/** Musketry on the beach carries so far by night (m). */
const SHOTS_HEARD = 1.5 * NAUTICAL_MILE;
const SHOTS_AGAIN = 300;
/** A blue light is seen so far (m; ESTIMATE). */
const BLUE_LIGHT = 5 * NAUTICAL_MILE;

const path = (x: number) => ({ x, y: shoreLine(x) - 700 });
const relOf = (world: World, p: { x: number; y: number }) => norm180(bearingTo(ours(world).ship, p) - ours(world).ship.heading);

/** Whether our people would see a lantern there: from the deck or the masthead. */
function wouldSee(world: World, p: { x: number; y: number }): boolean {
  const me = ours(world), f = { ...p, range: HAND_LANTERN, height: groundAt(world, p) + 1.2 };
  return POSTS.some((post) => lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, post) }, f) > 0);
}
/** Whether the land shuts in a lantern there from both. */
const shutIn = (world: World, p: { x: number; y: number }): boolean => POSTS.every((post) => landShuts(world, { x: ours(world).ship.x, y: ours(world).ship.y, eye: eyeOf(ours(world), post) }, { ...p, height: groundAt(world, p) + 1.2 }));

/** Each step of the night: the people ashore, the boats, and what is told on deck. */
export function stepCliffNight(world: World): GameEvent[] {
  const n = world.cliff!, boat = errandBoat(world), about = boat && boatOfficerOf(boat)?.landing ? boat : null, events: GameEvent[] = [];
  if (!world.service?.ended) stepParties(world, about, working(about, n.sand));
  if (n.pickup) stepPickup(world);
  if (n.boatTaken && about) loseBoat(world);
  events.push(...stepDecoy(world));
  if (Math.floor(world.t) !== world.t) return events;
  if (n.pickup) { if (!errandBoat(world) && n.pickup.people.inBoat.length && !n.boatTaken) boatHome(world); events.push(...stepPickupWatch(world)); }
  hush(world);
  events.push(...watchCliff(world));
  return events;
}

/** The friends cover their light while they see a lantern on the path. */
function hush(world: World): void {
  for (const l of world.lanterns ?? []) {
    const eye = { x: l.x, y: l.y, eye: l.height };
    if (world.cliff!.parties.some((p) => { const f = lanternOf(world, p); return !!f && lightClarity(world, eye, f) > 0; })) l.hushed = Math.max(l.hushed ?? 0, world.t + 120);
  }
}

/** The boat taken on the sand, and whoever was in her. */
function loseBoat(world: World): void {
  const b = errandBoat(world), o = boatOfficerOf(b);
  if (!b || !o || o.wrecked !== undefined) return;
  o.wrecked = o.wreckTold = world.t;
  const party = world.shoreParties?.find((p) => p.where === "boat");
  if (party) for (const who of party.names ?? []) world.cliff!.landed.push({ who, t: world.t, x: b.ship.x, y: b.ship.y, taken: true });
}

/** Of one lantern on the path while there is nothing to decide, said once in the night: the comings and the goings by are what tell him the rounds. */
const ONCE = new Set(["pace", "behind", "again", "in-doors", "drawn-off"]);

const noteFlash = (w: CliffWatch, t: number, count: number, said: string, at: { x: number; y: number }) => { w.flashed = [...(w.flashed ?? []).filter((f) => t - f.t < 60), { t, count, said, x: at.x, y: at.y }]; };

function watchCliff(world: World): GameEvent[] {
  const n = world.cliff!, w = (n.watch ??= { follows: {} }), t = world.t, events: GameEvent[] = [];
  // At the pickup with no light seen and no boat in there is nothing to decide by what walks the path: "next" runs on past it.
  const idle = !!n.pickup && !errandBoat(world) && !lastSeenLantern(world);
  const tell = (what: string, stop: boolean, data: Record<string, unknown> = {}, who = "officer-of-the-watch", significance: 1 | 2 | 3 = idle && !stop ? 1 : 2) => { if (idle && !stop && Number(data.lanterns ?? 1) === 1 && ONCE.has(what)) { if (w.once?.includes(what)) return; (w.once ??= []).push(what); } events.push({ t, type: "CliffNight", significance, data: { what, who, stop, ...(n.pickup ? { pickup: true } : {}), ...data } }); };
  const b = errandBoat(world), sand = n.sand, away = !!b && !!boatOfficerOf(b)?.landing;
  // Her officer's flashes: on the sand, and the last of them out.
  if (sand?.onSand !== undefined && !w.sandTold && t - sand.onSand < 5 && flashSeen(world)) { w.sandTold = true; noteFlash(w, t, 1, "One flash from the beach", b!.ship); tell("on-sand", false); }
  if (sand?.allOut !== undefined && !w.outTold && t - sand.allOut < 5 && flashSeen(world)) { w.outTold = true; noteFlash(w, t, 2, "Two flashes from the beach", b!.ship); tell("all-out", true); }
  if (n.shots !== undefined && n.shots !== w.shotsTold && t - n.shots < 5 && (w.shotsTold === undefined || n.shots - w.shotsTold > SHOTS_AGAIN) && Maths.hypot(ours(world).ship.x, ours(world).ship.y + 400) < SHOTS_HEARD) { w.shotsTold = n.shots; noteFlash(w, t, 5, "Musketry on the beach", b?.ship ?? world.shorePlaces![0]!); tell("shots", true, {}, "officer-of-the-watch", 3); }
  // By day nobody carries a lantern, and one put out for that says nothing.
  if (world.sky && !world.sky.dark) { w.follows = {}; return events; }
  for (const p of n.parties) {
    const f = lanternOf(world, p), seen = !!f && p.doing !== "gone" && wouldSee(world, p), k = w.follows[p.id];
    if (seen) follow(world, w, p, away, tell);
    else if (k) losing(world, w, k, p, away, tell);
  }
  return events;
}

/** Judged quicker than this (m/s), he is sure it is no man at a stroll, his own error allowed for. Reckoned when asked: cliff.ts and this file are loaded round a ring. */
const surelyQuick = (): number => PACE.round * (1 + PACE_OUT) + 0.02;
/** Whether somebody else whom our people follow will be over the beach before this one: the counsel is about them, and has been given. */
function soonerThan(world: World, w: CliffWatch, p: CliffParty, mins: number): boolean {
  return lanternsNow(world).some((x) => x.id !== p.id && x.coming && x.mins < mins && w.asked?.[x.id]);
}
/** What our people know of each lantern they follow, or lost less than a quarter of an hour ago: where, how many, and how long to the beach by the pace they judge or, not judged yet, a stroll's. */
export function lanternsNow(world: World): { id: string; side: "east" | "west"; off: number; lanterns: number; coming: boolean; mins: number; judged: boolean; gone?: "out" | "behind" }[] {
  const n = world.cliff!, out: ReturnType<typeof lanternsNow> = [];
  for (const p of n.parties) {
    const k = n.watch?.follows[p.id];
    if (!k?.told || p.doing === "gone" || p.doing === "drawn" || (k.gone && (world.t - k.gone.t > 900 || k.gone.inDoors))) continue;
    const pace = k.pace ?? PACE.round, x = k.gone ? k.gone.x + k.gone.way * pace * (world.t - k.gone.t) : p.x;
    out.push({ id: p.id, side: x < WAY_DOWN ? "west" : "east", off: Math.abs(x - WAY_DOWN), lanterns: p.lanterns, coming: Math.sign(WAY_DOWN - x) === k.way && p.doing !== "down", mins: Math.abs(x - WAY_DOWN) / pace / 60, judged: !!k.pace, ...(k.gone && world.t - k.gone.t >= GONE ? { gone: k.gone.shut ? "behind" as const : "out" as const } : {}) });
  }
  return out;
}

type Tell = (what: string, stop: boolean, data?: Record<string, unknown>, who?: string, significance?: 1 | 2 | 3) => void;

function follow(world: World, w: CliffWatch, p: CliffParty, away: boolean, tell: Tell): void {
  const t = world.t, k = (w.follows[p.id] ??= { since: t, x0: p.x, way: Math.sign(p.to - p.x) || 1 });
  if (k.gone) {
    if (t - k.gone.t > 900) { delete w.follows[p.id]; return; }
    if (t - k.gone.t > GONE) tell("again", away && k.gone.overdue === true, { rel: relOf(world, p), off: Math.abs(p.x) });
    delete k.gone;
  }
  const near = coming(p, k), data = { rel: relOf(world, p), lanterns: p.lanterns, side: p.x < WAY_DOWN ? "west" : "east", off: Math.abs(p.x - WAY_DOWN), coming: near, ...(others(world, w, p) ? { others: true } : {}) };
  if (!k.told) {
    if (t - k.since < SPEAKS) return;
    k.told = true;
    k.way = Math.sign(p.x - k.x0) || k.way;
    // On the pickup, nothing can be done about one lantern on the path before their light has been seen and with no boat in: it is told, and the clock runs on.
    tell(p.doing === "drawn" ? "running" : "lantern", away || (near && (!world.cliff!.pickup || p.lanterns > 1 || !!lastSeenLantern(world))), { ...data, ...due(world, w, k.way, data.off), boat: away });
    return;
  }
  k.way = p.doing === "drawn" || p.doing === "down" ? k.way : Math.sign(p.to - p.x) || k.way;
  if (p.doing === "down" && !k.passed) { k.passed = true; w.beach = t; tell("going-down", true, data); return; }
  if (!k.pace && t - k.since >= WATCHED && p.doing === "walking" && near) {
    k.pace = p.pace * (1 + PACE_OUT * (2 * new Rng(seedFor(world.rng, `cliff:judge:${p.id}:${Math.round(t)}`)).next() - 1));
    const mins = data.off / k.pace / 60;
    tell("pace", false, { ...data, mins, fast: k.pace > (PACE.round + PACE.officer) / 2, sure: k.pace > surelyQuick() });
    if (away && !soonerThan(world, w, p, mins)) choices(world, w, p, mins, tell);
  }
  if (!k.passed && !near && Math.abs(p.x - WAY_DOWN) > 60 && t - k.since > 120 && Math.sign(k.x0 - WAY_DOWN) !== Math.sign(p.x - WAY_DOWN)) {
    k.passed = true;
    w.last = { t, way: k.way };
    tell("passed", away, data);
  }
}
/** Coming toward the way down to the beach. */
const coming = (p: CliffParty, k: Followed): boolean => p.doing !== "drawn" && Math.sign(WAY_DOWN - p.x) === (Math.sign(p.x - k.x0) || k.way);

/** The lantern not seen: gone, and whether the land is before it; then, by the pace they judged, whether it should have shown again. */
function losing(world: World, w: CliffWatch, k: Followed, p: CliffParty, away: boolean, tell: Tell): void {
  const t = world.t;
  if (!k.told) { delete w.follows[p.id]; return; }
  if (!k.gone) { k.gone = { t, x: p.x, way: k.way, shut: shutIn(world, p) }; return; }
  const g = k.gone, here = path(g.x), near = Math.sign(WAY_DOWN - g.x) === g.way;
  if (t - g.t === GONE) {
    if (p.doing === "waiting" || p.doing === "gone") g.inDoors = true;
    const far = !g.shut && !wouldSee(world, path(g.x + g.way * 5));
    tell(p.doing === "waiting" || p.doing === "gone" ? "in-doors" : far && !near ? "drawn-off" : g.shut ? "behind" : "gone-out", away && near && !far, { rel: relOf(world, here), off: Math.abs(g.x - WAY_DOWN), side: g.x < WAY_DOWN ? "west" : "east", coming: near });
    if (near && !g.shut && !far) w.beach = t + Math.abs(g.x - WAY_DOWN) / (k.pace ?? PACE.officer);
    if (away && near && !g.shut && !far) choices(world, w, p, Math.abs(g.x - WAY_DOWN) / (k.pace ?? PACE.officer) / 60, tell, true);
    return;
  }
  if (!g.shut || g.overdue || !near || !away || t - g.t < GONE) return;
  const x = g.x + g.way * (k.pace ?? PACE.round) * (t - g.t);
  if (Math.sign(WAY_DOWN - x) !== g.way) return;
  if (!wouldSee(world, path(x))) { delete g.open; return; }
  g.open ??= t;
  if (t - g.open < OVERDUE) return;
  g.overdue = true;
  tell("overdue", true, { rel: relOf(world, path(x)), off: Math.abs(x - WAY_DOWN) });
  choices(world, w, p, Math.abs(x - WAY_DOWN) / (k.pace ?? PACE.officer) / 60, tell, true);
}

/** Whether they have another lantern in sight as well, so that this one must be told from it. */
const others = (world: World, w: CliffWatch, p: CliffParty): boolean => world.cliff!.parties.some((x) => x.id !== p.id && w.follows[x.id]?.told && !w.follows[x.id]!.gone);

/** What they know of the round that bears on it: when a lantern was last seen to pass, and which way it was going. */
function due(world: World, w: CliffWatch, way: number, off: number): Record<string, unknown> {
  // He cannot be the man who went by if there has not been the time for that man to walk so far.
  return w.last ? { ...(world.t - w.last.t < off / PACE.round ? { soon: true } : {}), lastMins: (world.t - w.last.t) / 60, lastWay: w.last.way > 0 ? "east" : "west", way: way > 0 ? "east" : "west" } : { way: way > 0 ? "east" : "west" };
}

/** The first lieutenant lays it before the captain: how long they have, how the boat stands, and what may be done. What it is, he does not know, and says so. */
function choices(world: World, w: CliffWatch, p: CliffParty, mins: number, tell: Tell, dark = false): void {
  const n = world.cliff!, key = `${p.id}${dark ? ":dark" : ""}`;
  if ((w.asked ??= {})[key] || n.roused) return;
  w.asked[key] = true;
  const boat = boatOfficerOf(errandBoat(world)), party = world.shoreParties?.find((x) => x.id === world.service?.party), on = w.sandTold ? n.sand!.onSand! : undefined;
  const out = on === undefined ? undefined : Math.min(party?.count ?? 4, Math.floor((world.t - on) / PER_HEAD.passengers));
  // Fetching people off: when they came down to her nobody aboard knows, but only when they could have.
  const fetched = n.pickup && on !== undefined ? Math.max(0, Math.min(party?.count ?? 4, Math.floor((world.t - on - downTheSand(world)) / PER_HEAD.passengers))) : undefined;
  const side = p.x < WAY_DOWN ? "west" : "east", to = n.decoy.stage === "lying" && n.decoy.side === side ? 0 : n.decoy.stage === "alongside" || n.decoy.stage === "going" || n.decoy.stage === "lying" ? pullTo(world, { x: side === "west" ? -1300 : 1400, y: 650 }) / 60 : undefined;
  tell("choices", true, { mins, side, dark, sand: (n.pickup ? downTheSand(world) : offTheSand(world)) / 60, ...(n.pickup ? { pickup: true } : {}), ...(boat?.landing?.stage === "embarking" ? { loading: true } : {}), ...(out !== undefined ? { out: fetched ?? out, of: party?.count ?? 4 } : { of: party?.count ?? 4 }), ...(w.outTold ? { allOut: true } : {}), ...(to !== undefined ? { decoy: to } : {}) }, "first-lieutenant");
}

/** One of the night's parties, as the letter afterwards tells of it: who they were, when they came by, and whether they went down. */
const told = (p: CliffParty) => ({ kind: p.kind, men: p.men, lanterns: p.lanterns, ...(p.covers ? { covers: true } : {}), ...(p.wentDown !== undefined ? { down: p.wentDown } : {}), ...(p.wasDrawn ? { drawn: true } : {}) });

/** What was not known on board, as it stands now: who walked the cliff, and what became of those landed or to be fetched. Told in the letter when the night's work ends, and on the last page of the night. */
export function cliffLetter(world: World): Record<string, unknown> {
  const n = world.cliff!, k = n.pickup, party = world.shoreParties?.find((p) => p.id === world.service!.party);
  if (k) {
    const p = k.people, left = (party?.where === "ashore" ? party.names ?? [] : []).filter((x) => !p.taken.includes(x)), taken = n.boatTaken ? [...p.taken, ...p.inBoat] : [...p.taken];
    return { what: "letter", who: "first-lieutenant", stop: true, pickup: true, saved: [...p.saved], left: left.filter((x) => !taken.includes(x)), taken, boatTaken: !!n.boatTaken, watch: k.watch, ...(k.picket ? { picket: { men: k.picket.men, woke: !!k.picket.roused } } : {}), ...(k.sent !== undefined ? { sent: true } : {}), ...(n.roused ? { roused: n.roused.by } : {}) };
  }
  const free = n.landed.filter((x) => !x.taken), late = free.filter((x) => n.roused && n.roused.soldiers < clearAt(x));
  return { what: "letter", who: "first-lieutenant", stop: true, free: free.filter((x) => !late.includes(x)).map((x) => x.who), hunted: late.map((x) => x.who), taken: n.landed.filter((x) => x.taken).map((x) => x.who), boatTaken: !!n.boatTaken, ...(party?.met === false ? { unmet: n.parties.some((p) => p.kind === "company" && p.wentDown !== undefined) ? "driven" : "alone" } : {}), roused: n.roused?.by, parties: n.parties.filter((p) => p.walked).map(told) };
}

/**
 * The night's end, in place of the landing's (`watchService`): the boat home, or taken, or the day come. What our people can
 * know is said at once; what they could not, who walked the cliff and what became of those landed, comes in a letter after.
 */
export function cliffEnds(world: World): { type: string; significance: 1 | 2 | 3; data: Record<string, unknown> }[] {
  const n = world.cliff!, sv = world.service!, party = world.shoreParties?.find((p) => p.id === sv.party), all = party?.names ?? [];
  if (n.pickup) return pickupEnds(world, n.pickup);
  const out = world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (world.landingsDue?.length ?? 0) > 0, day = !!sv.dark && !!world.sky && !world.sky.dark;
  const ashore = n.landed.filter((x) => !x.taken || !n.boatTaken).map((x) => x.who);
  let how: ServiceEnd | null = null;
  if (n.boatTaken) { if (world.t - (n.shots ?? 0) > 120) how = "boat-taken"; }
  else if (party?.where === "ashore" && !out) how = "landed";
  else if (party?.where === "ship" && !out && n.landed.length) how = "part-landed";
  else if (party?.where === "ship" && !out && n.roused && (n.roused.by === "boat" || world.t > n.roused.soldiers)) how = "not-landed";
  else if (day) how = party?.where === "ashore" ? "boat-out" : n.landed.length ? "part-landed" : "not-landed";
  if (!how) return [];
  sv.ended = how;
  return [
    { type: "ServiceEnded", significance: 2, data: { cliff: true, how, party: party?.name ?? "", ashore, aboard: party?.where === "ship" ? all.filter((x) => !ashore.includes(x)) : [], ...(n.roused ? { roused: n.roused.by } : {}), ...(day ? { day: true } : {}) } },
    { type: "CliffNight", significance: 2, data: cliffLetter(world) },
  ];
}

/** So long after daybreak the boat is given up for lost (s). ESTIMATE. */
const DAY_WAITED = 3 * 3600;
/** The pickup's end: all of them fetched who can be, and the boat home; the boat taken; or the day come. */
function pickupEnds(world: World, k: PickupNight): { type: string; significance: 1 | 2 | 3; data: Record<string, unknown> }[] {
  const n = world.cliff!, sv = world.service!, party = world.shoreParties!.find((p) => p.id === sv.party)!, p = k.people, day = !!sv.dark && !!world.sky && !world.sky.dark;
  const out = world.ships.some((v) => boatOfficerOf(v)?.duty === "landing") || (world.landingsDue?.length ?? 0) > 0;
  // The boat home: those in her are counted before anything is decided.
  if (!out && !n.boatTaken) boatHome(world);
  let how: ServiceEnd | null = null;
  if (n.boatTaken) { if (world.t - (n.shots ?? 0) > 120) how = "boat-taken"; }
  else if (!out && (party.where === "ship" || (party.count === 0 && p.saved.length > 0))) how = "taken-off";
  else if (!out && party.count === 0) how = "left-ashore";
  // Day with the boat in: the night is not over till she is back, or so long gone that nobody looks for her.
  else if (day && (!out || world.t - (k.day ??= world.t) > DAY_WAITED)) how = "left-ashore";
  if (!how) return [];
  sv.ended = how;
  return [
    { type: "ServiceEnded", significance: 2, data: { cliff: true, pickup: true, how, saved: [...p.saved], ...(out ? { out: true } : {}), ...(day ? { day: true } : {}) } },
    { type: "CliffNight", significance: 2, data: cliffLetter(world) },
  ];
}

/** What our people call a party's lanterns, once they have told the captain of them: on the beach only if they were seen to go down to it, and going away if they are. */
const lanternName = (p: CliffParty, k: Followed): string => {
  const down = k.passed && p.doing === "down", away = !down && ((k.gone?.x ?? p.x) - WAY_DOWN) * (k.gone?.way ?? k.way) > 0;
  return `${p.lanterns === 1 ? "the lantern" : `${numberWords(p.lanterns)} lanterns`} on the ${down ? "beach" : "cliff"}${away && !k.gone ? ", going away" : ""}`;
};

/** Every light of the night that is not the friends': each lantern of a party, four metres apart, and the jolly boat's blue light; with its name if our people have told of it, one for those together. */
export function cliffLights(world: World): { x: number; y: number; height: number; range: number; known: { id: string; name: string } | null }[] {
  const n = world.cliff!, out: ReturnType<typeof cliffLights> = [];
  for (const p of n.parties) {
    const f = lanternOf(world, p), k = n.watch?.follows[p.id], known = k?.told ? { id: `cliff:${p.id}`, name: lanternName(p, k) } : null;
    if (f) for (let i = 0; i < p.lanterns; i++) out.push({ ...f, x: f.x + 4 * i, known });
  }
  const fire = fireOf(world);
  if (fire) out.push({ ...fire, known: n.pickup?.told?.fire ? { id: "cliff:fire", name: "the fire at the head of the beach" } : null });
  if (n.decoy.stage === "noise") out.push({ x: n.decoy.x, y: n.decoy.y, height: 3, range: BLUE_LIGHT, known: { id: "cliff:blue-light", name: "the jolly boat's blue light" } });
  return out;
}
/** The lanterns told and gone from sight within the last quarter of an hour: where from us they were last seen, and how they went, by what our people said of it. */
export function cliffLightsSeen(world: World): { id: string; name: string; bearing: number; ago: number; character: string }[] {
  const n = world.cliff!;
  return n.parties.flatMap((p) => {
    const k = n.watch?.follows[p.id], g = k?.told ? k.gone : undefined, ago = g ? world.t - g.t : 0;
    if (!k || !g || ago < GONE || ago > 900) return [];
    return [{ id: `cliff:${p.id}`, name: lanternName(p, k), bearing: (bearingTo(ours(world).ship, path(g.x)) + 360) % 360, ago, character: g.inDoors ? "gone in" : g.shut ? "gone behind the land" : "gone out" }];
  });
}
/** For the god view: where each party is, its lantern filled while it shows, and the jolly boat when she is away. */
export function cliffMarks(world: World): { id: string; name: string; x: number; y: number; lit: boolean; answered: boolean }[] {
  const n = world.cliff!, sentry = beachSentry(world);
  return [
    ...n.parties.filter((p) => p.doing !== "gone").map((p) => ({ id: p.id, name: `${{ round: "the round", officer: "an officer's round", company: "a company" }[p.kind]}, ${p.men} men, ${p.doing}`, x: p.x, y: p.y, lit: lanternOf(world, p) !== null, answered: false })),
    ...(n.pickup ? [{ id: "waiting", name: `${n.pickup.people.doing}: ${world.shoreParties?.[0]?.count ?? 0} to be fetched`, x: n.pickup.people.x, y: n.pickup.people.y, lit: false, answered: false }] : []),
    ...(n.pickup?.picket ? [{ id: "picket", name: `a picket of ${n.pickup.picket.men}`, x: n.pickup.picket.x, y: n.pickup.picket.y, lit: fireOf(world) !== null, answered: false }] : []),
    ...(sentry ? [{ id: "beach-sentry", name: "the picket's sentry", x: sentry.x, y: sentry.y, lit: false, answered: false }] : []),
    ...(n.decoy.stage === "alongside" ? [] : [{ id: "jolly-boat", name: `the jolly boat, ${n.decoy.stage}`, x: n.decoy.x, y: n.decoy.y, lit: n.decoy.stage === "noise", answered: false }]),
  ];
}

/** On which side of the beach our watch last had a lantern, coming; undefined with none followed. */
export function sideOfLanterns(world: World): "east" | "west" | undefined {
  const n = world.cliff!, near = n.parties.filter((p) => n.watch?.follows[p.id]?.told && !n.watch.follows[p.id]!.passed);
  const k = near.map((p) => n.watch!.follows[p.id]!.gone?.x ?? p.x).sort((a, b) => Math.abs(a - WAY_DOWN) - Math.abs(b - WAY_DOWN))[0];
  return k === undefined ? undefined : k < WAY_DOWN ? "west" : "east";
}
