/**
 * The corvette sent into the middle of the fleet to make its signals good, and to hunt whoever is falsifying them
 * (docs/design/the-false-lights.md). The Atalante did it on the night of the 16th of December 1796.
 *
 * - **Enforcing:** she keeps the middle of the fleet with two lights up, one over the other, and goes to any light near her that
 *   is going the wrong way, and speaks her: a ship spoken to by her is put right.
 * - **Hunting:** a signal that comes from where the admiral cannot be, or was made close by her, is false. She goes to where it was made, by
 *   the bearing of its flashes and a guess at the range, then searches outward from there for some twelve minutes.
 * - **A cask with a lantern on it** she takes for him who made the signal, till she is a cable and a half off. Once cheated so
 *   she is not so easily cheated again.
 * - **Chasing:** she makes out a brig with no light, and knows what she is. A ship with a stern light near where a false
 *   signal was made she closes, and hails.
 * - **Fighting** her is the coded captain's work (captain.ts); she lights up, and comes back to hunting when she has lost her enemy.
 *
 * Her marks and times are ESTIMATES. She works from what her own people see (known.ts, clarity.ts), and from what she reckons of her admiral.
 */
import { easySail } from "../ship/ship.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { norm180 } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { captainOf, createCaptain } from "./captain.ts";
import { eyeOf, lightClarity, seeing, showsLights, vesselTarget } from "./clarity.ts";
import type { Said } from "./boat-officer.ts";
import { along, allows, clearOf, flagship, followers, meaningOf, nightShipOf, sailable, setRight, SIGNAL_ENDS, takeFlash, TELLS_ADMIRAL, type NightShip } from "./night-fleet.ts";
import { issueOrder } from "./orders.ts";
import { speaker } from "./disguise.ts";
import { beatToQuarters } from "./quarters.ts";
import { ceaseFiring } from "./firing.ts";
import { ours, rngOf, type Vessel, type World } from "./world.ts";

export type HunterPhase = "enforcing" | "speaking" | "hunting" | "searching" | "chasing" | "hailing" | "fighting";

export interface NightHunter {
  kind: "night-hunter";
  phase: HunterPhase;
  since: number;
  flag: NightShip["flag"];
  heard: NightShip["heard"];
  /** Where the last false signal was made, as she reckons it, and when; and how many there have been. */
  mark?: Pt & { t: number };
  falses: number;
  /** When the admiral last signalled, to her. */
  signalled?: number;
  /** A light she thinks is going wrong, and since when. */
  eyes?: { id: string; t: number };
  /** The last blue light she went to. */
  alarm?: number;
  points?: Pt[];
  /** The ship she is going to speak, or the cask she is after. */
  after?: string;
  cask?: number;
  /** How many times she has been cheated by a cask, and the lights that have passed her inspection. */
  cheated: number;
  /** She has spoken to us and been satisfied, till this time. */
  satisfied?: number;
  /** When she last saw a false signal made near enough to see by whom. */
  sawIt?: number;
  hail?: { t: number; answered?: boolean };
  seenAt?: number;
  last?: Pt & { t: number; heading: number };
  /** Her fight, kept beside her while the coded captain has her. */
  steering?: number;
  sail?: string;
  /** The side of the wind she is working up on. */
  tack?: number;
  nextLook: number;
}

const LOOK_S = 10;
/**
 * The chance at each look that her people make out a dark brig, for each part of the clearness they see her with: at three
 * cables about once in half a minute, at four and a half once in two or three, at five and a half once in five; and, once they have her, twice as good. ESTIMATES.
 */
const FINDS = 2.2, HOLDS = 5;
/** She fights so long (s) and no longer where it takes her from her charge, or so long wherever it is, if her enemy has made no signal for a good while; and leaves us alone so long after. ESTIMATES. */
const FIGHTS = [600, 900] as const, LEAVES_US = 900;
/** She allows him so much of the fleet's own way since he made it. ESTIMATE. */
const HE_GOES = 0.6;
/** A false signal made within this of her (m), she saw who made it, and remembers so long (s); then she takes an answer so much less often. ESTIMATES. */
/** She makes out a brig at four cables or so by the flash of her guns, for so long after it (s), so far off (m). ESTIMATE. */
const SAW_IT_MADE = 5 * CABLE, SAW_IT_FOR = 1200, HALF_BELIEVED = 1 / 5;
const FLASH_SHOWS = 0.8 * NAUTICAL_MILE, FLASH_LASTS = 20;
/** A guess at a range by a flash: this share of the truth. ESTIMATE, as our own people guess. */
const GUESS = [0.75, 1.3] as const;
/** She searches so long (s), and the rings she looks in (m). ESTIMATES. */
export const SEARCH_S = 720;
const RINGS = [3 * CABLE, 5 * CABLE, 8 * CABLE] as const;
/** A cask's lantern is seen so far off (m), and found out at this (m). ESTIMATES. */
export const CASK_SEEN = NAUTICAL_MILE, CASK_FOUND = 1.5 * CABLE;
/** She speaks a ship within this (m), and hails within this. */
const SPEAKS = 2 * CABLE, HAILS = 2 * CABLE;
/** She waits so long for an answer to her hail (s), and is satisfied by good French, or by poor, this often. ESTIMATES (as the patrol lugger's). */
export const HAIL_WITHIN = 75, SATISFIED = { fluent: 1 / 2, poor: 1 / 6 } as const;
/** A light within this of where the last false signal was made (m), so soon after it (s), she goes to look at. */
const SUSPECT_NEAR = 0.6 * NAUTICAL_MILE, SUSPECT_FOR = 1200;
/** After so many false signals her lights go out while she hunts. */
export const DARK_AFTER = 3;
/** Her enemy out of sight so long (s), she goes back to searching. */
const LOST_S = 90;

export function hunterOf(v: Vessel | undefined | null): NightHunter | null {
  const c = v?.officer;
  if (c?.kind === "night-hunter") return c;
  return v?.nightHunter ?? null;
}
export const corvette = (world: World): Vessel | null => world.ships.find((v) => v.id === world.nightFleet?.corvette) ?? null;

function turnTo(world: World, c: NightHunter, phase: HunterPhase): void {
  c.phase = phase;
  c.since = world.t;
  delete c.steering;
}
/** To windward she works up tack and tack: she goes about when she can lie her mark on the other one. */
function steer(world: World, v: Vessel, c: NightHunter, want: number): void {
  const wind = world.wind.meanDir, close = v.crew.weatherliness.closeHauledTwa + 6, off = norm180(want - wind);
  let heading = want;
  if (Math.abs(off) < close) {
    const now = c.tack ?? (Math.sign(off) || 1);
    c.tack = off * now < -(close - 12) ? -now : now;
    heading = wind + c.tack * close;
  } else delete c.tack;
  const h = sailable(world, v, clearOf(world, v, heading, 1.6 * CABLE) ?? heading), r = Math.round(h);
  if (c.steering !== undefined && Math.abs(norm180(r - c.steering)) < 4) return;
  c.steering = r;
  issueOrder(world, { kind: "steer", heading: r }, v);
}
function carry(world: World, v: Vessel, c: NightHunter, plan: string): void {
  if (c.sail === plan) return;
  c.sail = plan;
  issueOrder(world, { kind: "make-sail", preset: plan }, v);
}

/** What she makes of us just now: a brig's hull, or a light that goes with a hull, or a light only. */
function makesUsOut(world: World, v: Vessel): "hull" | "light" | null {
  const me = ours(world), t = vesselTarget(me), s = (["deck", "masthead"] as const).map((p) => seeing(world, v, p, t));
  const hull = Math.max(...s.map((x) => x.hull)), c = hunterOf(v)!, knows = c.phase === "chasing" || c.phase === "hailing" || c.phase === "fighting";
  // A dark sail is found at the edge of sight by luck and by looking; found, she is easier kept.
  if (hull > 0 && rngOf(world, v).next() < hull * (knows ? HOLDS : FINDS)) return "hull";
  const lit = world.nightFleet!.flashes.some((f) => f.by === me.id && world.t - f.t <= FLASH_LASTS);
  if (lit && rangeTo(v.ship, me.ship) < FLASH_SHOWS) return "hull";
  return s.some((x) => x.light > 0) ? "light" : null;
}

function falseSignal(world: World, v: Vessel, c: NightHunter, h: NightShip["heard"][number]): void {
  const dice = rngOf(world, v);
  const d = rangeTo(v.ship, h) * dice.range(GUESS[0], GUESS[1]);
  c.mark = { ...along(v.ship, h.bearing, d), t: world.t };
  c.falses++;
  // Whoever satisfied her a while ago satisfies her no longer; and what she saw made under her eyes no French will explain.
  delete c.satisfied;
  if (h.makers.includes(ours(world).id) && rangeTo(v.ship, h) < SAW_IT_MADE) c.sawIt = world.t;
  delete c.points; delete c.after; delete c.cask;
  if (c.phase !== "chasing" && c.phase !== "hailing") turnTo(world, c, "hunting");
  if (c.falses >= DARK_AFTER) v.lights = "darkened";
}

/** Whether a signal is false to her: she knows better than any of them where her admiral is, and that she made none. */
function knowsFalse(world: World, v: Vessel, c: NightHunter, h: NightShip["heard"][number]): boolean {
  if (!h.call && h.guns < 2) return false; // a ship asking, by one gun
  const off = Math.abs(norm180(h.bearing - bearingTo(v.ship, c.flag))), sees = world.t - c.flag.seen < 60;
  if (off > (sees ? 10 : allows(c, v.ship))) return true;
  // From his own place, but saying nothing in the code: his number spoilt by another's gun.
  return sees && h.call !== null && meaningOf(world.nightFleet!, h.guns) === null && h.makers.length > 1;
}

/** Her captain's work at each look. What our people see of it is told by the watch, but for her hail. */
export function commandHunter(world: World, v: Vessel): Said[] {
  const n = world.nightFleet, c = hunterOf(v)!, me = ours(world);
  if (!n || world.forecast) return [];
  for (const f of n.flashes) if (f.t === world.t) takeFlash(world, v, c, f);
  const done = c.heard.filter((h) => world.t - h.last > SIGNAL_ENDS);
  if (done.length) { c.heard = c.heard.filter((h) => !done.includes(h)); for (const h of done) if (knowsFalse(world, v, c, h)) falseSignal(world, v, c, h); else if (h.call) c.signalled = world.t; }
  if (world.t + 1e-9 < c.nextLook) return [];
  c.nextLook = world.t + LOOK_S;
  // A blue light from one of the fleet: a stranger there. No doubt of the place.
  if (n.alarm && c.alarm !== n.alarm.t && world.t - n.alarm.t < 60 && rangeTo(v.ship, n.alarm) < 4 * NAUTICAL_MILE) {
    c.alarm = n.alarm.t;
    c.mark = { x: n.alarm.x, y: n.alarm.y, t: world.t };
    if (c.phase !== "chasing" && c.phase !== "hailing") { delete c.points; delete c.after; delete c.cask; turnTo(world, c, "hunting"); }
  }
  const d = rangeTo(v.ship, me.ship), sees = makesUsOut(world, v), said: Said[] = [];
  reckonFlag(world, v, c);
  // Whoever made it is going along with the fleet, or he could not make another.
  if (c.mark && (c.phase === "hunting" || c.phase === "searching")) {
    const by = along({ x: 0, y: 0 }, c.flag.course, HE_GOES * c.flag.speed * LOOK_S);
    for (const p of [c.mark, ...(c.points ?? [])]) { p.x += by.x; p.y += by.y; }
  }
  if (c.phase !== "enforcing" && c.phase !== "speaking") n.corvetteNearest = Math.min(n.corvetteNearest ?? Infinity, d);
  if (sees) { c.seenAt = world.t; if (sees === "hull" || d < 0.6 * NAUTICAL_MILE) c.last = { x: me.ship.x, y: me.ship.y, heading: me.ship.heading, t: world.t }; }
  // A brig with no light, in the middle of the fleet: she knows what that is.
  const dark = !showsLights(me);
  if (sees === "hull" && dark && c.phase !== "chasing" && c.phase !== "hailing" && !(c.satisfied && world.t < c.satisfied)) { if (!c.last) c.last = { x: me.ship.x, y: me.ship.y, heading: me.ship.heading, t: world.t }; turnTo(world, c, "chasing"); }
  if (sees && !dark && !(c.satisfied && world.t < c.satisfied) && c.mark && world.t - c.mark.t < SUSPECT_FOR && rangeTo(me.ship, c.mark) < SUSPECT_NEAR + (d < 0.5 * NAUTICAL_MILE ? CABLE * 3 : 0)
    && (c.phase === "hunting" || c.phase === "searching")) turnTo(world, c, "chasing");
  switch (c.phase) {
    case "enforcing": enforce(world, v, c); break;
    case "speaking": {
      const her = world.ships.find((o) => o.id === c.after), k = nightShipOf(her);
      if (!her || !k || seeing(world, v, "deck", vesselTarget(her)).light <= 0 || world.t - c.since > 900) { turnTo(world, c, "enforcing"); break; }
      carry(world, v, c, "plain sail");
      steer(world, v, c, bearingTo(v.ship, along(her.ship, her.ship.heading, 60)));
      if (rangeTo(v.ship, her.ship) < SPEAKS) { setRight(world, her, { x: c.flag.x, y: c.flag.y, course: c.flag.course }); (n.watch.spoken ??= []).push({ t: world.t, id: her.id }); turnTo(world, c, "enforcing"); }
      break;
    }
    case "hunting": {
      const m = c.mark!;
      carry(world, v, c, "plain sail");
      lookForCask(world, v, c);
      if (goesToCask(world, v, c)) break;
      steer(world, v, c, bearingTo(v.ship, m));
      if (rangeTo(v.ship, m) < 1.5 * CABLE || world.t - c.since > 1500) beginSearch(world, v, c);
      break;
    }
    case "searching": {
      carry(world, v, c, easySail(v.cls));
      lookForCask(world, v, c);
      if (goesToCask(world, v, c)) break;
      const p = c.points?.[0];
      if (!p || world.t - c.since > SEARCH_S) { delete c.points; if (c.falses < DARK_AFTER) v.lights = "shown"; turnTo(world, c, "enforcing"); break; }
      steer(world, v, c, bearingTo(v.ship, p));
      if (rangeTo(v.ship, p) < 1.2 * CABLE) c.points!.shift();
      break;
    }
    case "chasing": {
      if (!c.last || world.t - (c.seenAt ?? 0) > LOST_S) { c.mark = { ...(c.last ?? v.ship), t: world.t }; beginSearch(world, v, c); break; }
      carry(world, v, c, "plain sail");
      // To where she will be, as he last saw her going.
      const lead = Math.min(120, d / 5), at = along(c.last, c.last.heading, lead * 2.5);
      steer(world, v, c, bearingTo(v.ship, sees ? at : c.last));
      if (d < HAILS || (dark && d < 4 * CABLE && sees === "hull")) {
        if (dark) { said.push(...fight(world, v, c)); break; }
        turnTo(world, c, "hailing");
        c.hail = { t: world.t };
        said.push({ type: "FleetNight", significance: 3, data: { what: "hail", who: "officer-of-the-watch", stop: true, rel: relOf(world, v.ship), fluent: speaker(world)?.french === "fluent" } });
      }
      break;
    }
    case "hailing": {
      const h = c.hail!;
      carry(world, v, c, easySail(v.cls));
      steer(world, v, c, d > 1.5 * CABLE ? bearingTo(v.ship, along(me.ship, me.ship.heading, 150)) : me.ship.heading);
      if (h.answered === true) {
        delete c.hail;
        c.satisfied = world.t + 1200;
        delete c.mark;
        turnTo(world, c, "enforcing");
        said.push({ type: "FleetNight", significance: 2, data: { what: "satisfied", who: "second-lieutenant", rel: relOf(world, v.ship) } });
      } else if (h.answered === false || world.t - h.t > HAIL_WITHIN || dark) said.push(...fight(world, v, c));
      break;
    }
  }
  return said;
}

const relOf = (world: World, p: Pt) => norm180(bearingTo(ours(world).ship, p) - ours(world).ship.heading);

function reckonFlag(world: World, v: Vessel, c: NightHunter): void {
  const f = flagship(world);
  Object.assign(c.flag, along(c.flag, c.flag.course, c.flag.speed * LOOK_S));
  c.flag.sure += 0.15 * LOOK_S;
  if (rangeTo(v.ship, f.ship) > 1.5 * TELLS_ADMIRAL || seeing(world, v, "masthead", vesselTarget(f)).light <= 0) return;
  Object.assign(c.flag, { x: f.ship.x, y: f.ship.y, seen: world.t, sure: 80, course: nightShipOf(f)!.course });
}

/** In the middle of the fleet; and off to any light near her that is going wrong. */
function enforce(world: World, v: Vessel, c: NightHunter): void {
  const astray = followers(world).filter((o) => rangeTo(v.ship, o.ship) < 1.5 * NAUTICAL_MILE && seeing(world, v, "deck", vesselTarget(o)).light > 0 && Math.abs(norm180(o.ship.heading - c.flag.course)) > 30 && world.t - (nightShipOf(o)!.obeyed?.t ?? -Infinity) > 120)
    .sort((a, b) => rangeTo(v.ship, a.ship) - rangeTo(v.ship, b.ship))[0];
  // The fleet may be turning by the admiral's own signal: she waits to see how he goes himself, and gives the slow ones time.
  // One going wrong for a minute and more, and not only keeping clear of her neighbour.
  if (!astray) delete c.eyes;
  else if (c.eyes?.id !== astray.id) c.eyes = { id: astray.id, t: world.t };
  if (astray && world.t - c.eyes!.t >= 70 && world.t - c.flag.seen < 600 && world.t - c.since > 60 && world.t - (c.signalled ?? -Infinity) > 300) { c.after = astray.id; turnTo(world, c, "speaking"); return; }
  const to = along(c.flag, c.flag.course + 180, 0.9 * NAUTICAL_MILE), off = rangeTo(v.ship, to);
  carry(world, v, c, off > 5 * CABLE ? "plain sail" : easySail(v.cls));
  steer(world, v, c, off > 2.5 * CABLE ? bearingTo(v.ship, along(to, c.flag.course, Math.min(900, off / 2))) : c.flag.course);
}

function beginSearch(world: World, v: Vessel, c: NightHunter): void {
  const dice = rngOf(world, v), m = c.mark!;
  turnTo(world, c, "searching");
  // Outward from the place, first the way the fleet goes: whoever made it is most likely going with it.
  let b = c.flag.course + dice.range(-60, 60);
  c.points = RINGS.map((r) => { const p = along(along(m, c.flag.course, r * 0.6), b, r); b += dice.next() < 0.5 ? 120 : -120; return p; });
}

function lookForCask(world: World, v: Vessel, c: NightHunter): void {
  if (c.cask !== undefined || c.cheated >= 2) return;
  const eye = { x: v.ship.x, y: v.ship.y, eye: eyeOf(v, "deck") };
  const k = world.nightFleet!.casks.find((x) => lightClarity(world, eye, { x: x.x, y: x.y, range: CASK_SEEN, height: 2 }) > 0 && (!c.mark || rangeTo(x, c.mark) < 1.2 * NAUTICAL_MILE));
  if (!k || (c.cheated === 1 && rngOf(world, v).next() < 0.9)) return; // once cheated, she looks at each light long before she goes to it
  c.cask = k.id;
}
function goesToCask(world: World, v: Vessel, c: NightHunter): boolean {
  if (c.cask === undefined) return false;
  const k = world.nightFleet!.casks.find((x) => x.id === c.cask);
  if (!k) { delete c.cask; return false; }
  steer(world, v, c, bearingTo(v.ship, k));
  if (rangeTo(v.ship, k) > CASK_FOUND) return true;
  k.found = true;
  delete c.cask;
  c.cheated++;
  (world.nightFleet!.watch.shown ??= []).push({ t: world.t, id: v.id, why: "cask" });
  c.mark = { x: k.x, y: k.y, t: world.t };
  beginSearch(world, v, c);
  return true;
}

/** She knows us, and engages: the coded captain has her till she loses us. */
function fight(world: World, v: Vessel, c: NightHunter): Said[] {
  delete c.hail;
  turnTo(world, c, "fighting");
  v.lights = "shown";
  beatToQuarters(world, v);
  v.nightHunter = c;
  v.officer = createCaptain(ours(world).id, { temperament: "eager", believes: "smart" });
  return [{ type: "FleetNight", significance: 3, data: { what: "engages", who: "officer-of-the-watch", stop: true, rel: relOf(world, v.ship) } }];
}

/** Each step while she fights: she has lost us, or is beaten. */
export function watchTheFight(world: World): void {
  const v = corvette(world), c = v?.nightHunter;
  if (!v || !c || !captainOf(v) || Math.floor(world.t / LOOK_S) !== world.t / LOOK_S) return;
  world.nightFleet!.corvetteNearest = Math.min(world.nightFleet!.corvetteNearest ?? Infinity, rangeTo(v.ship, ours(world).ship));
  if (v.rulings?.beaten) return;
  if (makesUsOut(world, v)) { c.seenAt = world.t; c.last = { x: ours(world).ship.x, y: ours(world).ship.y, heading: ours(world).ship.heading, t: world.t }; }
  const lost = world.t - (c.seenAt ?? 0) > LOST_S, fought = world.t - c.since;
  const recalled = (fought > FIGHTS[1] && world.t - (world.nightFleet!.lastSent ?? -Infinity) > FIGHTS[0]) || (fought > FIGHTS[0] && rangeTo(v.ship, flagship(world).ship) > 1.2 * NAUTICAL_MILE);
  if (!lost && !recalled) return;
  ceaseFiring(world, v);
  delete v.nightHunter;
  v.officer = c;
  delete c.sail;
  if (!lost) {
    // Her orders are to keep the fleet together, and it is going from her.
    c.satisfied = world.t + LEAVES_US;
    delete c.mark;
    c.nextLook = world.t;
    turnTo(world, c, "enforcing");
    (world.nightFleet!.watch.shown ??= []).push({ t: world.t, id: v.id, why: "leaves-us" });
    return;
  }
  c.mark = { ...(c.last ?? v.ship), t: world.t };
  c.nextLook = world.t;
  (world.nightFleet!.watch.shown ??= []).push({ t: world.t, id: v.id, why: "lost-us" });
  beginSearch(world, v, c);
}

/** She is hailing us, and has had no answer. */
export function hailedByCorvette(world: World): boolean {
  const v = corvette(world), c = v && hunterOf(v);
  return !!c?.hail && c.hail.answered === undefined;
}

/** Our answer to her hail, in French, by whoever aboard has it best. */
export function answerCorvette(world: World): { how: "fluent" | "poor"; who: string } | "not hailed" | "none" {
  const v = corvette(world), c = v && hunterOf(v), who = speaker(world);
  if (!v || !c?.hail || c.hail.answered !== undefined) return "not hailed";
  if (!who) return "none";
  c.hail.answered = rngOf(world, v).next() < SATISFIED[who.french] * (world.t - (c.sawIt ?? -Infinity) < SAW_IT_FOR ? HALF_BELIEVED : 1);
  return { how: who.french, who: who.short };
}

const DOING: Record<HunterPhase, string> = { enforcing: "keeping the middle of the fleet", speaking: "going to speak a ship", hunting: "going to where a false signal was made", searching: "searching", chasing: "chasing us", hailing: "hailing us", fighting: "fighting us" };
export const hunterDoing = (v: Vessel): string => { const c = hunterOf(v)!; return `${DOING[c.phase]}${c.cask !== undefined ? ", after a cask" : ""}; false signals ${c.falses}`; };
