/**
 * What our own people make of the French fleet by night (docs/design/the-false-lights.md): the signals seen and heard,
 * what the ships in sight do after each, the midshipman's slate of both, which of them would have us and their admiral on
 * one bearing, and the corvette. They tell what can be seen from the deck and the masthead, and no more; where they judge,
 * it is from that. Nothing of a French captain's mind is read here.
 */
import { bearingTo, closestApproach, rangeTo, type Pt } from "../core/relative.ts";
import { groundVelocity } from "../sailing/apparent.ts";
import { compassWords, norm180 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { eyeOf, lightClarity, seeing, showsLights, vesselTarget } from "./clarity.ts";
import { corvette, hunterOf, watchTheFight } from "./night-hunter.ts";
import { ALLOWS, along, flagship, followers, GUN_HEARD, LANTERN_SIGNAL, nightShipOf, ROCKET_SEEN, stepSignals, TELLS_ADMIRAL, type Call, type Meaning } from "./night-fleet.ts";
import { stepBetween } from "./night-signals.ts";
import { beatenWhy } from "./rulings.ts";
import { ours, type GameEvent, type Vessel, type World } from "./world.ts";

/** One line of the slate: a signal, whose it was, and what the ships in sight did after it. */
export interface SlateLine extends Pt {
  t: number;
  by: "admiral" | "ours";
  call: Call | null;
  guns: number;
  /** Of these, how many we added to his. */
  added: number;
  lastGun: number;
  bearing: number;
  /** How each ship in sight was heading when it was made (deg), and her way (m/s). */
  was: Record<string, { heading: number; u: number }>;
  saw: { starboard: string[]; larboard: string[]; hove: string[]; lights: string[]; asked: string[]; on: string[] };
  told?: true;
  first?: true;
  summed?: true;
}

export interface NightWatch {
  slate: SlateLine[];
  /** What each number of guns is taken to mean, from what the ships did after it. */
  learned: Record<number, Meaning>;
  /** Second lights, and other things to be seen from the deck, not yet told. */
  shown?: { t: number; id: string; why: "answers" | "asks" | "cask" | "leaves-us" | "lost-us" | "alarm" }[];
  spoken?: { t: number; id: string }[];
  asking?: { t: number; id: string }[];
  /** Where we take their admiral to be: seen, or run on from when he last was. */
  admiral: Pt & { course: number; speed: number; seen: number };
  believers?: { n: number; t: number };
  hunter: { seen?: true; dark?: true; lost?: number; band?: number; t?: number; phase?: string };
  moon: number;
  /** Since when she has lain unmanageable under the corvette's guns. */
  helpless?: number;
}

/** They wait so long after the last gun to be sure there are no more (s): short of the time the French allow. */
const COUNTED = 10;
/** They sum up what the ships have done so long after the last gun (s). */
export const SUMS_UP = 165;
/** A ship has altered when her head is so far (deg) from where it was. */
const ALTERED = 20;
/** A signal so long (s) after the last is read by itself: the ships have done with the one before. */
/** Two signals, his and ours, within this of each other (s): the ships may be at either. */
const AT_TWO = 120;
const CLEAR_OF_ANOTHER = 200;

const relOf = (world: World, p: Pt) => norm180(bearingTo(ours(world).ship, p) - ours(world).ship.heading);
/** Whether our deck or masthead sees her light, or herself. */
export function weSee(world: World, v: Vessel): boolean {
  const t = vesselTarget(v);
  return (["deck", "masthead"] as const).some((p) => seeing(world, ours(world), p, t).clarity > 0);
}
const nameOf = (world: World, id: string) => world.ships.find((v) => v.id === id)?.ship.name ?? id;
/** By eye, in the dark, to the cable under a mile and the half mile over it (nm). */
const guessed = (m: number) => (m >= 0.95 * NAUTICAL_MILE ? Math.max(1, Math.round((2 * m) / NAUTICAL_MILE) / 2) : Math.max(1, Math.round(m / CABLE)) / 10);

type Tell = (significance: 1 | 2 | 3, who: string, data: Record<string, unknown>) => void;

/** Each step of the night: the signals made, and what our people see and say. */
export function stepNightFleet(world: World): GameEvent[] {
  const n = world.nightFleet!;
  stepSignals(world);
  watchTheFight(world);
  const events: GameEvent[] = [], w = n.watch;
  // What he need not decide on is told and does not stop the clock ("next" stops for a report of the second degree).
  const tell: Tell = (significance, who, data) => events.push({ t: world.t, type: "FleetNight", significance: data.stop ? significance : 1, data: { who, ...data } });
  noteFlashes(world);
  if (Math.floor(world.t) !== world.t || n.ended) return events;
  keepAdmiral(world);
  const between = stepBetween(world);
  if (between) tell(2, "master", { stop: between.what === "between-there" || between.what === "between-lost", ...between });
  for (const l of w.slate) if (!l.summed) follow(world, l, tell);
  tellShown(world, tell);
  if (world.t % 5 === 0) watchCorvette(world, tell);
  if (world.t % 20 === 0) believersTold(world, tell);
  moonAndEnd(world, tell);
  return events;
}

/** A call or a gun seen or heard on deck, put to the slate. */
function noteFlashes(world: World): void {
  const n = world.nightFleet!, w = n.watch, me = ours(world);
  for (const f of n.flashes) {
    if (f.t !== world.t) continue;
    const us = f.by === me.id, last = w.slate.at(-1), fresh = (l: SlateLine) => world.t - Math.max(l.t, l.lastGun) <= 30;
    // Each gun to the signal it belongs to: his to his, ours to our own if we have begun one, or else to his, that it was put in on the tail of.
    const recent = w.slate.slice(-3).reverse().filter(fresh), open = us ? recent.find((l) => l.by === "ours" && l.call) ?? recent[0] : recent.find((l) => l.by === "admiral");
    if (!us && !hears(world, f)) continue;
    if (f.what === "gun") {
      if (open && (us || f.by === n.flagship)) { open.guns++; open.lastGun = world.t; if (us && open.by === "admiral") { open.added++; delete open.summed; } continue; }
      if (!us && f.by !== n.flagship) continue; // a ship asking, told by her second light
    } else if (!us && f.by !== n.flagship) continue;
    w.slate.push({
      t: world.t, x: f.x, y: f.y, by: us ? "ours" : "admiral", call: f.what === "gun" ? null : f.what, guns: f.what === "gun" ? 1 : 0, added: 0, lastGun: world.t,
      bearing: us ? 0 : bearingTo(me.ship, f), saw: { starboard: [], larboard: [], hove: [], lights: [], asked: [], on: [] },
      was: Object.fromEntries(followers(world).filter((v) => weSee(world, v)).map((v) => [v.id, { heading: v.ship.heading, u: v.ship.u }])),
    });
    // The one before it is done with: what was seen of it so far is all there will be.
    if (last && !last.summed) { sumUp(world, last); last.summed = true; }
  }
}

function hears(world: World, f: Pt & { what: Call | "gun" }): boolean {
  const me = ours(world), lit = (range: number, height: number) => (["deck", "masthead"] as const).some((p) => lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, p) }, { x: f.x, y: f.y, range, height }) > 0);
  return f.what === "rocket" ? lit(ROCKET_SEEN, 90) : f.what === "lanterns" ? lit(LANTERN_SIGNAL * 1.6, 25) : rangeTo(me.ship, f) < GUN_HEARD;
}

function keepAdmiral(world: World): void {
  const a = world.nightFleet!.watch.admiral, f = flagship(world);
  if (weSee(world, f)) { Object.assign(a, { x: f.ship.x, y: f.ship.y, course: f.ship.heading, speed: f.ship.u, seen: world.t }); return; }
  Object.assign(a, along(a, a.course, a.speed));
}

/** What the ships in sight do after a signal, told as it is seen and summed up when it is done. */
function follow(world: World, l: SlateLine, tell: Tell): void {
  const since = world.t - l.lastGun, n = world.nightFleet!;
  if (!l.told && since >= COUNTED && !n.making.some((m) => m.by === (l.by === "ours" ? ours(world).id : n.flagship))) {
    l.told = true;
    const known = n.watch.learned[l.guns];
    if (l.by === "admiral") tell(2, "signal-midshipman", { what: "signal", stop: true, rel: norm180(l.bearing - ours(world).ship.heading), call: l.call, guns: l.guns, ...(known && l.call ? { means: known } : {}), first: n.watch.slate.length === 1, ...(l.call && wouldBelieve(world, ours(world).ship).length ? { near: true } : {}) });
  }
  for (const [id, was] of Object.entries(l.was)) {
    const v = world.ships.find((x) => x.id === id);
    if (!v || l.saw.starboard.includes(id) || l.saw.larboard.includes(id) || l.saw.hove.includes(id) || !weSee(world, v)) continue;
    const by = norm180(v.ship.heading - was.heading);
    if (since < 30) continue;
    if (Math.abs(by) >= ALTERED && v.ship.u > 0.45 * was.u) {
      (by > 0 ? l.saw.starboard : l.saw.larboard).push(id);
      // One that goes the other way has not taken it: she is after some light of her own, and is told with the rest.
      const asked = n.watch.learned[l.guns], way = by > 0 ? "starboard" : "larboard";
      if (!l.first && (l.by === "ours" || l.added) && (!asked || asked === way)) { l.first = true; tell(2, "signal-midshipman", { what: "taken", name: v.ship.name, way: by > 0 ? "starboard" : "larboard", rel: relOf(world, v.ship) }); }
    } else if (v.ship.u < 0.45 * was.u) l.saw.hove.push(id);
  }
  if (since < SUMS_UP) return;
  l.summed = true;
  const fresh = sumUp(world, l);
  const names = (ids: string[]) => ids.map((id) => nameOf(world, id));
  if (l.guns === 0 && !l.call) return;
  // The other's signal so close before or after this one that what they did may be for either.
  const i = n.watch.slate.indexOf(l), near = [n.watch.slate[i - 1], n.watch.slate[i + 1]].some((x) => x && x.by !== l.by && x.call !== null && x.guns > 0 && Math.min(Math.abs(l.t - x.lastGun), Math.abs(x.t - l.lastGun)) < AT_TWO);
  const did = l.saw.starboard.length + l.saw.larboard.length + l.saw.hove.length > 0;
  tell(2, "signal-midshipman", {
    what: "summed", ...(near && did ? { mixed: true } : {}), stop: l.by === "ours" || !!l.added || fresh !== null, ours: l.by === "ours", added: l.added, guns: l.guns, call: l.call,
    starboard: names(l.saw.starboard), larboard: names(l.saw.larboard), hove: names(l.saw.hove), lights: names(l.saw.lights), asked: names(l.saw.asked), on: names(l.saw.on), ...(fresh ? { learned: fresh } : {}),
  });
}

/** The line closed: who held on, and whether the number can now be read. Returns the meaning if it is newly learned. */
function sumUp(world: World, l: SlateLine): Meaning | null {
  const w = world.nightFleet!.watch, s = l.saw;
  // One come up toward the wind and losing her way has not altered: she is bringing to.
  for (const k of ["starboard", "larboard"] as const) for (const id of [...s[k]]) {
    const v = world.ships.find((x) => x.id === id)!;
    if (v.ship.u < 0.5 * l.was[id]!.u && Math.abs(norm180(v.ship.heading - world.wind.meanDir)) < 85) { s[k] = s[k].filter((x) => x !== id); s.hove.push(id); }
  }
  s.lights = s.lights.filter((x) => ![s.starboard, s.larboard, s.hove].some((y) => y.includes(x)));
  s.on = Object.keys(l.was).filter((id) => ![s.starboard, s.larboard, s.hove, s.lights, s.asked].some((x) => x.includes(id)) && weSee(world, world.ships.find((v) => v.id === id)!));
  if (w.learned[l.guns] || !l.call || l.guns === 0) return null;
  // Only what followed a signal by itself can be trusted: with another just before it, or since, he can't tell which they are at.
  // A light shown in answer is plain enough, whatever went before.
  const turns = s.starboard.length + s.larboard.length + s.hove.length;
  if (s.lights.length >= 2 && s.lights.length > turns && !Object.values(w.learned).includes("hold")) { w.learned[l.guns] = "hold"; return "hold"; }
  const i = w.slate.indexOf(l), before = w.slate[i - 1], since = w.slate[i + 1];
  if ((before && l.t - before.lastGun < CLEAR_OF_ANOTHER) || (since && since.t - l.lastGun < SUMS_UP - 30)) return null;
  const counts: [Meaning, number][] = [["starboard", s.starboard.length], ["larboard", s.larboard.length], ["bring-to", s.hove.length]];
  counts.sort((a, b) => b[1] - a[1]);
  const best: Meaning | null = counts[0]![1] >= 2 && counts[0]![1] > 2 * counts[1]![1] ? counts[0]![0] : null;
  // No two numbers say the same thing.
  if (!best || Object.values(w.learned).includes(best)) return null;
  w.learned[l.guns] = best;
  return best;
}

/** Second lights and single guns: the answer to "hold your course", or a ship that asks; and the corvette at our cask. */
function tellShown(world: World, tell: Tell): void {
  const w = world.nightFleet!.watch;
  for (const s of w.shown ?? []) {
    const v = world.ships.find((x) => x.id === s.id);
    if (!v || !weSee(world, v)) continue;
    const l = w.slate.at(-1);
    if (s.why === "alarm") tell(2, "officer-of-the-watch", { what: "alarm", stop: true, name: v.ship.name, rel: relOf(world, v.ship), range: guessed(rangeTo(ours(world).ship, v.ship)) });
    else if (s.why === "leaves-us" || s.why === "lost-us") { w.hunter.band = BANDS.filter((b) => rangeTo(ours(world).ship, v.ship) < b).length; w.hunter.t = world.t; tell(2, "officer-of-the-watch", { what: s.why, stop: true, rel: relOf(world, v.ship), range: guessed(rangeTo(ours(world).ship, v.ship)) }); }
    else if (s.why === "cask") tell(2, "officer-of-the-watch", { what: "cask-found", stop: true, rel: relOf(world, v.ship), range: guessed(rangeTo(ours(world).ship, v.ship)) });
    else if (s.why === "answers") { if (l && !l.saw.lights.includes(s.id)) l.saw.lights.push(s.id); if (l && !l.first && (l.by === "ours" || l.added)) { l.first = true; tell(2, "signal-midshipman", { what: "answered", name: v.ship.name, rel: relOf(world, v.ship) }); } }
    else { if (l && !l.saw.asked.includes(s.id)) l.saw.asked.push(s.id); (w.asking ??= []).push({ t: world.t, id: s.id }); }
  }
  delete w.shown;
  // Told together, when no more have asked for a quarter of a minute.
  if (w.asking && world.t - w.asking.at(-1)!.t >= 15) {
    const who = w.asking.map((a) => world.ships.find((x) => x.id === a.id)!);
    tell(2, "signal-midshipman", { what: "asks", stop: true, names: who.map((v) => v.ship.name), rel: relOf(world, who[0]!.ship) });
    delete w.asking;
  }
  for (const s of w.spoken ?? []) {
    const v = world.ships.find((x) => x.id === s.id);
    if (v && weSee(world, v)) tell(2, "officer-of-the-watch", { what: "spoken", name: v.ship.name, rel: relOf(world, v.ship) });
  }
  delete w.spoken;
}

/** Nearer a ship than this (cables), her people would see what we are by the flash. */
export const TOO_NEAR = 4.5;
/** Beyond this (m) he does not reckon on her seeing it. */
export const TOO_FAR = 3 * NAUTICAL_MILE;
/** The ships in sight that would have a light at `at` and their admiral on one bearing, near enough, and cannot tell his lights. */
export function wouldBelieve(world: World, at: Pt): Vessel[] {
  const a = world.nightFleet!.watch.admiral;
  return followers(world).filter((v) => {
    if (!weSee(world, v) || v.ship.u < 0.8) return false; // lying by, she waits for no course
    const d = rangeTo(v.ship, a), near = rangeTo(v.ship, at);
    return d > TELLS_ADMIRAL && near > TOO_NEAR * CABLE && near < TOO_FAR && Math.abs(norm180(bearingTo(v.ship, at) - bearingTo(v.ship, a))) <= ALLOWS;
  });
}

/** The nearest place from which more of them would believe us: its bearing and distance, and how many; null, none better within a mile and a half. */
export function betterPlace(world: World): { bearing: number; nm: number; n: number } | null {
  const me = ours(world).ship, now = wouldBelieve(world, me).length;
  let best: { bearing: number; nm: number; n: number } | null = null, worth = now;
  for (const nm of [0.3, 0.5, 0.75, 1, 1.5]) for (let b = 0; b < 360; b += 22.5) {
    if (rangeTo(along(me, b, nm * NAUTICAL_MILE), world.nightFleet!.watch.admiral) < 0.6 * NAUTICAL_MILE) continue; // under his own guns
    const p = along(me, b, nm * NAUTICAL_MILE);
    if (world.ships.some((v) => v !== ours(world) && rangeTo(p, v.ship) < 3.5 * CABLE && weSee(world, v))) continue; // on top of one of them
    const n = wouldBelieve(world, along(me, b, nm * NAUTICAL_MILE)).length;
    if (n - nm > worth) { worth = n - nm; best = { bearing: b, nm, n }; }
  }
  return best;
}

function believersTold(world: World, tell: Tell): void {
  const w = world.nightFleet!.watch, b = (w.believers ??= { n: 0, t: -Infinity }), who = wouldBelieve(world, ours(world).ship), n = who.length;
  if (w.slate.some((l) => !l.summed)) return;
  if (n < 2 && b.n >= 2 && world.t - b.t > 120) { b.n = n; return; }
  if (n <= b.n || (world.t - b.t < 240 && b.n >= 2)) return;
  if (n < 2) { b.n = n; return; }
  const stop = b.n < 2;
  w.believers = { n, t: world.t };
  tell(stop ? 2 : 1, "first-lieutenant", { what: "believers", stop, names: who.map((v) => v.ship.name), learned: Object.values(w.learned) });
}

const way = (v: Vessel) => { const g = groundVelocity(v.ship, { east: 0, north: 0 }); return { east: g.east, north: g.north }; };
/** Coming at us, if she would be on us within this (s): further off she may only be keeping her beat. */
const SOON = 600;
const BANDS = [1.25 * NAUTICAL_MILE, 7 * CABLE, 4 * CABLE] as const;

/** The corvette as she can be seen: her two lights, gone out or seen again; altering for us, and drawing off. */
function watchCorvette(world: World, tell: Tell): void {
  const v = corvette(world), h = world.nightFleet!.watch.hunter;
  if (!v) return;
  const c = hunterOf(v)!, me = ours(world), d = rangeTo(me.ship, v.ship), rel = relOf(world, v.ship), range = guessed(d);
  if (c.phase === "fighting") return;
  if (!weSee(world, v)) {
    if (h.seen && h.lost === undefined) h.lost = world.t;
    if (h.seen && !h.dark && !showsLights(v) && world.t - h.lost! >= 15 && d < 2.2 * NAUTICAL_MILE) { h.dark = true; tell(2, "officer-of-the-watch", { what: "corvette-dark", stop: true, rel, range }); }
    return;
  }
  const back = h.lost !== undefined && world.t - h.lost > 180;
  delete h.lost;
  if (showsLights(v)) delete h.dark;
  // How near she will pass as they both go now, by eye, and when.
  const near = closestApproach({ x: v.ship.x, y: v.ship.y, ...way(v) }, { x: me.ship.x, y: me.ship.y, ...way(me) }, 1200);
  const toUs = near.t > 30 && near.t < SOON && near.distance < 3 * CABLE, band = BANDS.filter((b) => d < b).length;
  if (!h.seen) { h.seen = true; h.band = band; h.t = world.t; tell(2, "officer-of-the-watch", { what: "corvette", rel, range, course: v.ship.heading }); return; }
  const nearer = band > (h.band ?? 0);
  if (toUs && band > 0 && (nearer || world.t - (h.t ?? 0) > 300)) {
    h.band = band; h.t = world.t; h.phase = "toward";
    tell(2, "officer-of-the-watch", { what: "corvette-toward", stop: true, rel, range, dark: !showsLights(v), lit: showsLights(me), back, minutes: Math.max(1, Math.round(near.t / 60)) });
  } else if (band >= 2 && nearer) {
    // Near, and not coming at us that they can see: he should know it all the same.
    h.band = band; h.t = world.t;
    tell(2, "officer-of-the-watch", { what: "corvette-near", stop: true, rel, range, course: v.ship.heading, dark: !showsLights(v), lit: showsLights(me) });
  } else if (h.phase === "toward" && !toUs && world.t - (h.t ?? 0) > 60) {
    h.phase = "away"; h.t = world.t; h.band = band;
    tell(2, "officer-of-the-watch", { what: "corvette-away", rel, range, course: v.ship.heading, casting: c.phase === "searching" });
  } else if (band < (h.band ?? 0)) h.band = band;
}

/** The wheel and the braces gone, she is lost only if the corvette lies close and at her for so long (s), so near (m). ESTIMATES. */
const HELPLESS_S = 300, HELPLESS_NEAR = 3 * CABLE;
/** Whether the Pelican is beaten, and by what: her men, her guns, the water, or lying helpless under the corvette's guns. */
function beatenBy(world: World): string | null {
  const me = ours(world), w = world.nightFleet!.watch, why = (me.rulings && beatenWhy(me)) || null, v = corvette(world);
  const under = why === "unmanageable" && !!v && hunterOf(v)?.phase === "fighting" && rangeTo(v.ship, me.ship) < HELPLESS_NEAR;
  if (!under) { delete w.helpless; return why === "unmanageable" ? null : why; }
  w.helpless ??= world.t;
  return world.t - w.helpless >= HELPLESS_S ? why : null;
}

const MOON_WARNS = [1500, 480];

function moonAndEnd(world: World, tell: Tell): void {
  const n = world.nightFleet!, w = n.watch, left = n.moonrise - world.t;
  while (w.moon < MOON_WARNS.length && left <= MOON_WARNS[w.moon]!) { const at = MOON_WARNS[w.moon]!; w.moon++; if (left > at - 30) tell(2, "master", { what: "moon-soon", stop: true, minutes: Math.round(at / 60) }); }
  const taken = beatenBy(world);
  if (!taken && left > 0) return;
  n.ended = { t: world.t, why: taken ? "taken" : "moon" };
  tell(3, taken ? "first-lieutenant" : "first-lieutenant", { what: "ended", stop: true, ...tally(world), why: n.ended.why, ...(taken ? { by: taken } : {}) });
}

/** What the captain is about at each moment (level-orders.ts): no reminder, for the reports are thick enough. */
export function falseLightsStep(world: World): { aim: string } | null {
  const n = world.nightFleet;
  if (!n) return null;
  if (n.ended) return { aim: n.ended.why === "moon" ? "The moon is up: haul off to the eastward. The night's work is done." : "The Pelican is taken." };
  const m = Math.max(1, Math.round((n.moonrise - world.t) / 60)), known = Object.keys(n.watch.learned).length;
  return { aim: known ? `Lead them astray before the moon rises (${m} minutes): ${known} of their signals ${known === 1 ? "is" : "are"} on the slate.` : `Learn their signals, and lead them astray before the moon rises (${m} minutes).` };
}

/** Out of company: so far from the flagship (m), or so far and going another way by three points. */
const OUT = 3.5 * NAUTICAL_MILE, OUT_ASTRAY = 1.5 * NAUTICAL_MILE;

export type Astray = { id: string; name: string; bearing: number; nm: number; course: number; hove: boolean; led: boolean };

/** How the fleet lies about its admiral, as the moon shows it. `led`, for the measure: the last signal she obeyed was ours. */
export function tally(world: World): { company: number; astray: Astray[]; sent: number; nearest: number | null; ways: number[]; killed: number; wounded: number } {
  const f = flagship(world), course = nightShipOf(f)!.course, astray: Astray[] = [];
  const all = followers(world);
  for (const v of all) {
    const d = rangeTo(f.ship, v.ship), c = nightShipOf(v)!, off = Math.abs(norm180(v.ship.heading - course)) > 33;
    if (d < OUT_ASTRAY || (d < OUT && !off && c.hove === undefined)) continue;
    astray.push({ id: v.id, name: v.ship.name, bearing: bearingTo(f.ship, v.ship), nm: d / NAUTICAL_MILE, course: v.ship.heading, hove: c.hove !== undefined, led: !!c.obeyed?.ours });
  }
  const n = world.nightFleet!;
  const r = ours(world).rulings;
  return { company: all.length - astray.length, astray, killed: r?.killed ?? 0, wounded: r?.wounded ?? 0, sent: n.sent, nearest: n.corvetteNearest === undefined ? null : n.corvetteNearest / NAUTICAL_MILE, ways: astray.map((a) => a.course) };
}

/** The bearing of a ship, in words, for the slate read out. */
export const bears = (world: World, v: Vessel): string => compassWords(bearingTo(ours(world).ship, v.ship));
