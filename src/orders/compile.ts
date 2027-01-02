/**
 * Compiling a Directive (the order as understood, whatever words the captain used) into the
 * `OrderSpec`s the crew carries out. Courses given relative to her head or to the wind are
 * resolved here, against the ship as she is when the order is given; marks are named as the
 * captain knows them. A sequence ("wear, then steer south") becomes its orders in turn.
 */
import * as Maths from "../core/maths.ts";
import { FAST_TO_HER, heldFast } from "./boarding.ts";
import { seaByTheLine } from "./channel.ts";
import { friendsGone } from "./lanterns.ts";
import { lastPickupGone } from "./surf-counsel.ts";
import { OFFING_NM, seawardCourse, standBackHeading } from "./pilotage.ts";
import { bearingWords, offWords } from "./bearing-words.ts";
import { doubtMargin, reckonedOf } from "./dead-reckoning.ts";
import { nearerPoint, STAND_IN_WHOLE } from "./light-search.ts";
import { ENTRY, ENTRY_NOWHERE, entryUnlaid } from "./channel-entry.ts";
import { wayIn } from "./channel-way.ts";
import { keepOnOrders } from "./keep-on.ts";
import { rowed } from "./sweeps-moves.ts";
import { orderedPlace, servicePlace } from "./level-orders.ts";
import { compassName, norm180, norm360 } from "../core/angles.ts";
import { armedEnemy } from "./enemies.ts";
import { enemyOf } from "./gun-reports.ts";
import { distanceWords } from "../core/distance.ts";
import { gunTarget } from "./firing.ts";
import { knownOf, nameOf, spokenName } from "./known.ts";
import { shipSees, targetOf } from "./clarity.ts";
import { isDeckIntent } from "./directive.ts";
import type { AskAbout, AskJob, Course, Directive, Intent } from "./directive.ts";
import type { OrderSpec } from "./types.ts";
import { notUpWords, whyNotUp } from "./round-up.ts";
import { nextPlan, reefStep, type Refusal, type SailMap } from "../ship/plans.ts";
import { isSet, presetSet, resolvePreset } from "../ship/ship.ts";
import { sailsNamed, type SailWork } from "../ship/groups.ts";
import { envOf, type World, ours } from "./world.ts";
import { trackedVessel, weatherSide, type TrackedVessel } from "./tracked.ts";
import type { StationAt } from "../crew/station.ts";
import type { StationPart, StationPosition } from "./directive.ts";
import { CABLE, NAUTICAL_MILE, toKnots } from "../core/units.ts";
import { knotsWords } from "../core/words.ts";
import { bearingTo, rangeTo } from "../core/relative.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { meetingPoint, quarryOf } from "./chase.ts";
import { offerColoursToTakeHer, offerRecall } from "./officers.ts";
import { colours, nationOf } from "./colours.ts";
import { boardingQuarry } from "./board-prize.ts";
import { openEnemy } from "./laying-on.ts";
import type { GunSide } from "../ship/guns.ts";

/** `offered`: an officer has put a question to the captain in place of the order (world.officers.inquiry). */
export type Compiled = { specs: OrderSpec[] } | { belay: true } | { ask: AskAbout; side?: GunSide | "lee" | "weather"; job?: AskJob; of?: string; crews?: true; who?: true } | { error: string } | { offered: true };

export function compileDirective(world: World, d: Directive): Compiled {
  if (d.intent.kind === "belay") return d.then ? { error: BELAY_IN_SEQUENCE } : { belay: true };
  // A question is answered now: it is no step of a sequence of orders.
  if (d.intent.kind === "ask") return d.then ? { error: QUESTION_IN_SEQUENCE } : { ask: d.intent.about, ...(d.intent.side ? { side: d.intent.side } : {}), ...(d.intent.job ? { job: d.intent.job } : {}), ...(d.intent.of ? { of: d.intent.of } : {}), ...(d.intent.who ? { who: true as const } : {}), ...(d.intent.crews ? { crews: true as const } : {}) };
  const specs: OrderSpec[] = [];
  for (let step: Directive | undefined = d; step; step = step.then) {
    const spec = step.intent.kind === "keep-on" ? keepOnOrders(world, step.intent, !step.then) : compileIntent(world, step.intent);
    if (typeof spec === "string") return { error: spec };
    if ("offered" in spec) return spec;
    specs.push(...(Array.isArray(spec) ? spec : [spec]));
  }
  return { specs: rowed(world, specs) };
}

/** Under this way (kn) she cannot be turned across an enemy's end to rake her: she would lose it in the turn. */
export const RAKE_WAY_KN = 2.5;
/** With no more way than this (kn) a ship lies stopped, or drifts as one that has struck does: she may be brought to beside. */
const STOPPED_KN = 1.5;

const BELAY_IN_SEQUENCE = "Belay what, sir? Give me the orders without it.";
export const OWN_BOAT = "We don't lay our own boat aboard, sir: she comes to us.";
/** An armed enemy laid aboard before she has struck: boarders' work, for milestone 2 (the-convoy-orders.md, 4). */
export const BOARD_ARMED = "Board her, sir? She's fighting yet, and the boarders' work is for another day: make her strike first.";
/** The refusals the first lieutenant gives, not the master. */
export const FIRST_LIEUTENANT_REFUSALS: ReadonlySet<string> = new Set([OWN_BOAT, BOARD_ARMED]);
const NO_LAND_BY = "There's no land near us to stand off from, sir. Give me a course.";
const QUESTION_IN_SEQUENCE = "One thing at a time, sir: ask me, or give me the orders.";
/** Intercepting a ship faster than ours, running from her: no meeting point (make-for-and-intercept.md, model 6). */
export const CANNOT_INTERCEPT = "She's the faster ship on that course, sir: we'll not head her off so. I can make for her, and hope she alters.";

/** One intent's order; or two given together (a sail order and the helm order it runs alongside); or the officer's refusal. */
function compileIntent(world: World, i: Intent): OrderSpec | OrderSpec[] | string | { offered: true } {
  // Fast to an enemy she is neither steered nor sailed (boarding.ts).
  if (heldFast(world) && !isDeckIntent(i) && i.kind !== "ask" && i.kind !== "belay") return FAST_TO_HER;
  // The pilotage trial's berth is a place in the captain's orders, named as they name it (the-coast.md, CS12).
  const berth = world.exercise?.kind === "pilotage" ? world.exercise.pilotage.berth : null;
  const named = (id: string) => world.objects.find((o) => o.id === id)?.name ?? trackedVessel(world, id)?.name ?? (berth?.id === id ? berth.name : null) ?? orderedPlace(world, id)?.name ?? null;
  // A ship is named as her book has her ("the brig"), never by a name her people have not learned (the-captains-view.md, CV12).
  const called = (id: string) => { const k = ours(world).known ? knownOf(ours(world), id) : null; return k ? nameOf(world, k) : named(id); };
  const unseen = (id: string) => `I see no ${id.replace(/-/g, " ")} hereabouts, sir.`; // an id in words: "first-cutter" is the first cutter
  // An order about a vessel the ship knows and cannot see now: the master says what he has of her (the-captains-view.md, model 3).
  const target = "target" in i && typeof i.target === "string" ? i.target : null;
  if (target && (i.kind === "make-for" || i.kind === "intercept" || i.kind === "gauge" || i.kind === "rake" || i.kind === "bring-to" || i.kind === "keep-station" || i.kind === "lay-aboard" || i.kind === "match-course")) {
    const lost = outOfSight(world, target);
    if (lost) return lost;
  }
  // A battery is ashore: the master will not steer for it (batteries.md, model 9; T90).
  const ashore = target ? world.batteries?.find((b) => b.id === target) : undefined;
  if (ashore) return `${capital(ashore.name)} is ashore, sir: give me a course or a bearing to stand in by, and how near you'd have her.`;
  // "Make for" a ship under way is a chase: steering for her as she moves (make-for-and-intercept.md).
  const ship = target ? world.ships.find((v) => v.id === target && v !== ours(world)) : undefined;
  if (ship && i.kind === "make-for") return { kind: "chase", target: ship.id, name: called(ship.id) ?? ship.ship.name, how: "pursue" };
  // Nor is there a place to stop beside her while she sails on: she is closed.
  if (ship && i.kind === "bring-to" && toKnots(Maths.hypot(ship.ship.u, ship.ship.v)) > STOPPED_KN) return { kind: "keep-station", target: ship.id, name: called(ship.id) ?? ship.ship.name, mode: "close" };
  switch (i.kind) {
    case "steer": {
      const heading = resolveCourse(world, i.course);
      return i.distanceNm === undefined ? { kind: "steer", heading } : { kind: "steer", heading, distanceNm: i.distanceNm };
    }
    case "keep-on": return keepOnOrders(world, i, false);
    case "full-and-by": return { kind: "full-and-by", ...(i.tack ? { tack: i.tack } : {}), ...(i.distanceNm !== undefined ? { distanceNm: i.distanceNm } : i.minutes !== undefined ? { forS: Math.round(i.minutes * 60) } : {}) };
    case "tack": case "wear": case "heave-to": case "refit": return { kind: i.kind };
    case "round-up": { const why = whyNotUp(world, ours(world)); return why ? notUpWords(world, why) : { kind: "round-up" }; }
    case "stand-out": {
      const line = seaByTheLine(world), heading = line === null ? seawardCourse(world, ours(world)) : standBackHeading(world, ours(world), line);
      // The night's work over, he means to go home: that needs no land to stand off from.
      if (heading === null && (world.service?.ended || friendsGone(world) || lastPickupGone(world))) return { kind: "steer", heading: Math.round(ours(world).ship.heading), distanceNm: OFFING_NM, seaward: true };
      return heading === null ? NO_LAND_BY : { kind: "steer", heading, distanceNm: OFFING_NM, seaward: true };
    }
    case "stand-in": return standIn(world);
    // On its own the session runs time on to what is waited for; after another order she is hove to there already.
    case "wait-for": return { kind: "heave-to" };
    case "under-way": return i.tack ? { kind: "under-way", tack: i.tack } : { kind: "under-way" };
    case "make-sail": return { kind: "make-sail", preset: i.preset };
    case "carry-sail": return { kind: "carry-sail" };
    case "shift-sail": {
      // Under sails that are no plan on the ladder, one reef in the topsails (or one out), and nothing else.
      if (i.by === "less" || i.by === "more") {
        const step = reefStep(ours(world).cls, sailsNow(world), i.by), sails = ours(world).ship.sails;
        const whole = step?.sails.filter((id) => !sails[id]!.lost && !sails[id]!.split) ?? [];
        if (step && whole.length) return { kind: "handle-sail", work: step.by > 0 ? "reef" : "shake-out", sails: whole, name: "the topsails" };
      }
      const next = nextPlan(ours(world).cls, sailsNow(world), i.by);
      return "preset" in next ? { kind: "make-sail", preset: next.preset } : NO_STEP[next.none];
    }
    case "handle-sail": return compileSailWork(world, i.work, i.sails);
    case "beat-to": return { kind: "beat-to", bearing: i.bearing, distanceNm: i.distanceNm };
    case "sail-course": return world.exercise ? { kind: "sail-course" } : "There's no course laid out, sir.";
    case "round": {
      const name = named(i.mark);
      if (!name) return unseen(i.mark);
      return i.side ? { kind: "round", mark: i.mark, name, side: i.side } : { kind: "round", mark: i.mark, name };
    }
    case "make-for":
    case "bring-to": {
      if (i.target === ENTRY && entryUnlaid(world)) return ENTRY_NOWHERE;
      const name = ship ? called(ship.id) ?? ship.ship.name : named(i.target);
      if (!name) return unseen(i.target);
      // Making for a vessel under way is closing on her: steering for where she is now would never fetch her.
      const o = world.objects.find((x) => x.id === i.target);
      if (i.kind === "make-for" && o?.motion?.state === "under way") return { kind: "keep-station", target: i.target, name, mode: "close" };
      // A point given from it: named by the distance and the point of the compass ("a mile north of the cove").
      if (i.kind === "make-for" && i.off) return { kind: "make-for", target: i.target, name: `${offWords(i.off)} of ${name}`, off: i.off };
      return { kind: i.kind, target: i.target, name };
    }
    case "intercept": {
      const name = called(i.target);
      if (!name) return unseen(i.target);
      const o = world.objects.find((x) => x.id === i.target);
      // A mark, or a boat lying still, has no course to cut: he makes for it.
      if (o && o.motion?.state !== "under way") return { kind: "make-for", target: i.target, name };
      const q = quarryOf(world, ours(world), i.target);
      if (!q) return unseen(i.target);
      if (!meetingPoint(world, q)) return CANNOT_INTERCEPT;
      return { kind: "chase", target: i.target, name, how: "intercept" };
    }
    case "gauge": {
      // Take the weather gauge: station directly to windward of her (the-masters-close-orders.md).
      const v = trackedVessel(world, i.target);
      if (!v) { const name = named(i.target); return name ? `${capital(name)} is no vessel to take the wind of, sir.` : unseen(i.target); }
      const bearing = Math.round(norm180(world.wind.meanDir + world.wind.veer - v.heading));
      return { kind: "keep-station", target: i.target, name: called(i.target) ?? v.name, mode: "station", at: { bearing, range: i.range ?? GAUGE_RANGE }, weather: true };
    }
    case "rake": {
      // Cross her stern and rake her: a ship, and an enemy (the-masters-close-orders.md).
      const her = world.ships.find((x) => x.id === i.target && x !== ours(world));
      if (!her) { const name = named(i.target); return name ? `${capital(name)} is no ship to rake, sir.` : unseen(i.target); }
      if (!armedEnemy(world, ours(world), her) && enemyOf(world) !== her) return NO_ENEMY;
      // Too little way to make the turn across her end: he would lose it and lie in the wind's eye with sternway (the
      // coordinator's default 6, from the agent's UAT, 2026-12-19: luffed at a knot and a half to cross her stern).
      const way = toKnots(Maths.hypot(ours(world).ship.u, ours(world).ship.v));
      if (way < RAKE_WAY_KN) return `We've only ${knotsWords(Math.round(way * 4) / 4)} of way on her, sir: too little to turn across her stern. Let her gather way first.`;
      return { kind: "chase", target: her.id, name: called(her.id) ?? her.ship.name, how: "rake" };
    }
    case "keep-speed": return { kind: "keep-speed", kn: i.kn };
    case "keep-station": {
      const v = trackedVessel(world, i.target);
      if (!v) {
        const name = named(i.target);
        return name ? `${capital(name)} is no vessel to keep station on, sir.` : unseen(i.target);
      }
      const spec: OrderSpec = { kind: "keep-station", target: i.target, name: called(i.target) ?? v.name, mode: i.mode };
      if (i.follow) {
        // In her wake, at the distance named; else the master's, if he keeps station astern of her; else where we are now.
        const kept = ours(world).crew.station;
        const now = Math.round(rangeTo(ours(world).ship, v) / (CABLE / 4)) * (CABLE / 4);
        const astern = i.position?.range ?? (kept?.vessel === i.target && kept.at && "astern" in kept.at ? kept.at.astern : Math.max(CABLE, now));
        return { ...spec, at: { astern }, follow: true };
      }
      if (i.position) spec.at = stationAt(world, v, i.position);
      if (i.gainKn !== undefined && i.mode === "match") spec.gainKn = i.gainKn;
      if (i.rateKn !== undefined) spec.rateKn = i.rateKn;
      if (i.until !== undefined) spec.until = i.until;
      return spec;
    }
    case "lay-aboard": {
      // A sea object, or a struck vessel of the convoy, boarded from the ship (the-convoy-orders.md, 4).
      const o = boardingQuarry(world, i.target);
      // Our own boat is not laid aboard: she comes to us, and the first lieutenant offers to recall her (recalling-the-boat.md, R7).
      if (!o && boatOfficerOf(world.ships.find((v) => v.id === i.target))) return offerRecall(world, i.target, "own-boat") ? { offered: true } : OWN_BOAT;
      // A vessel of the convoy that has not struck: an armed one is for milestone 2's boarders; a merchant must be brought to.
      const cv = !o ? world.convoy?.vessels.find((x) => x.id === i.target && x.state !== "taken") : undefined;
      const hers = cv && world.ships.find((v) => v.id === cv.id);
      if (hers && !hers.rulings?.beaten) {
        const said = called(hers.id) ?? hers.ship.name;
        return hers.cls.armament?.length ? BOARD_ARMED : `${said.charAt(0).toUpperCase()}${said.slice(1)} has not struck, sir. Bring her to first, and we'll lay her aboard.`;
      }
      // Struck to a King's ship, she is taken under our own colours: the first lieutenant asks for them first.
      const struck = !world.objects.some((x) => x.id === i.target) && o && !openEnemy(world, i.target) ? world.ships.find((v) => v.id === i.target) : undefined;
      // Named as her book has her (T27): "the chasse-marée" until her name is read.
      const herName = struck ? called(struck.id) ?? struck.ship.name : "";
      if (struck && colours(ours(world)) !== nationOf(ours(world)) && offerColoursToTakeHer(world, herName, { how: "lay-aboard", target: struck.id, name: herName })) return { offered: true };
      if (!o && ship) return `${capital(called(ship.id) ?? ship.ship.name)} has not struck to us, sir. We'd have to fight her for it.`;
      if (!o) return unseen(i.target);
      if (!o.motion) return `${o.name.charAt(0).toUpperCase()}${o.name.slice(1)} is no vessel to lay aboard, sir.`;
      // "On her weather side": hers by the wind as it blows now on the course she steers.
      const weather = weatherSide(o, envOf(world).wind.dir);
      const side = i.side ?? (i.of === "weather" ? weather : i.of === "lee" ? (weather === "starboard" ? "larboard" : "starboard") : undefined);
      const name = struck ? herName : openEnemy(world, i.target) ? `the ${o.name}` : o.name;
      return { kind: "lay-aboard", target: i.target, name, ...(side ? { side } : {}), ...(i.at && openEnemy(world, i.target) ? { at: i.at } : {}) };
    }
    case "match-course": {
      const v = trackedVessel(world, i.target);
      if (!v) {
        const name = named(i.target);
        return name ? `${capital(name)} is no vessel to steer the course of, sir.` : unseen(i.target);
      }
      const name = called(i.target) ?? v.name, helm: OrderSpec = { kind: "match-course", target: i.target, name };
      // Her speed as well: the sail order first, which brings the helm order with it (issueSteps).
      return i.speed ? [{ kind: "keep-station", target: i.target, name, mode: "match" }, helm] : helm;
    }
    case "belay": return BELAY_IN_SEQUENCE;
    case "ask": return QUESTION_IN_SEQUENCE;
    // The orders on deck are carried out at once by those who answer them (src/cli/deck.ts), never compiled into the sequence.
    case "quarters": case "guns": case "load": case "fire": case "aim": case "cease-fire": case "grapple": case "cast-off": case "lash": case "cut-clear":
    case "boarders": case "hoist": case "boat": case "signal": case "make-of": case "trim-sail": case "colours": case "pumps": case "signal-vessel": case "bend": case "chasers": case "tow": case "hail-boat": case "gun": case "repair": case "wreck": case "lights": case "wet-sails": case "lead": case "show-light": case "night-signal": case "draw-off": case "turn-away": case "rock-light": case "meet-outside": case "sound-first": case "take-his-men": case "word": case "measure": case "guide": case "lighten": case "lay-off": case "waypoint":
    case "repel-boarders": case "anchor": case "land": case "embark": case "boat-gun": case "deck-fight": case "take-off": case "storm": case "withdraw": case "departure": case "discretion": case "rally": case "disguise":
    case "man-guns": case "sweeps": case "yaw": case "make-port": case "another-night": case "glass-aloft": case "go-aloft":
      return "That's an order on deck, sir: give it on its own.";
  }
}

/** Why the master lies so far off a place: his doubt of where she is, where it is the most of it, else the room to leeward. */
export function nearWhy(world: World): string {
  return doubtMargin(world) > 3 * CABLE ? "I'd not swear to her place within a mile, with the land to leeward" : "she must have room to leeward to get out again";
}

/**
 * "Take us in closer" (T218): from far off, make for the place the orders name; off it already, half as near again, or as
 * near as the master will lie with room to leeward, and when that is no nearer than she is, he says so.
 */
function standIn(world: World): OrderSpec | string {
  // By the pilot's channel, where there is one: to the entry, and then by the marks (channel-way.ts).
  const way = wayIn(world);
  if (way) return "go" in way ? { kind: "make-for", target: way.go, name: orderedPlace(world, way.go)!.name } : way.words;
  const place = servicePlace(world);
  // "Get closer", with a ship at the end of our guns: nearer to her (mission-1-newcomer.md).
  const her = gunTarget(world);
  if (!place && her) return { kind: "keep-station", target: her.id, name: spokenName(world, her.id) ?? her.name, mode: "close" };
  if (!place) return "Stand in to what, sir? Give me a course, or a place to make for.";
  const at = reckonedOf(world), d = Maths.hypot(at.x - place.x, at.y - place.y);
  const p = nearerPoint(world, place);
  // Two miles off and a little more, and he would lay her no nearer: said, and not hove to again where she lies (light-search.ts).
  if (d > STAND_IN_WHOLE && (p || !world.lanterns?.length)) return { kind: "make-for", target: place.id, name: place.name };
  if (!p) return `She's as near as I'd lay her, sir: ${place.name} bears ${bearingWords(world, at, place)}, and ${nearWhy(world)}. The boat can pull that.`;
  const near = Maths.hypot(p.x - place.x, p.y - place.y), nm = Math.max(0.05, Math.round((near / NAUTICAL_MILE) * 20) / 20), bearing = norm360(Math.round((Maths.atan2(p.x - place.x, p.y - place.y) * 180) / Math.PI));
  return { kind: "make-for", target: place.id, name: `${offWords({ bearing, nm })} of ${place.name}`, off: { bearing, nm } };
}

/** The weather gauge is taken this far to windward of her, with no distance named (m): the plan's default, for the user's review. */
export const GAUGE_RANGE = 3 * CABLE;
/** Raking a vessel that is not our enemy. */
export const NO_ENEMY = "She's no enemy of ours, sir.";

/** Bearings off her head of the stations by name. */
const PART_BEARING: Record<StationPart, number> = { ahead: 0, bow: 45, beam: 90, quarter: 135, astern: 180 };

/**
 * A station as named, as the master keeps it: astern is on her track; any other is a bearing off her
 * head and a range. Her lee or weather side is by the wind now; no side named, the side we are on.
 */
function stationAt(world: World, v: TrackedVessel, p: StationPosition): StationAt {
  const range = p.range ?? CABLE;
  if (p.part === "astern") return { astern: range };
  const b = PART_BEARING[p.part];
  if (b === 0) return { bearing: 0, range };
  const windOnHerStarboard = norm180(world.wind.meanDir + world.wind.veer - v.heading) > 0;
  const us = ours(world).ship;
  const weOnHerStarboard = norm180(bearingTo(v, us) - v.heading) > 0;
  const starboard = p.side === "starboard" || (p.side === "weather" && windOnHerStarboard) || (p.side === "lee" && !windOnHerStarboard)
    || (p.side === undefined && weOnHerStarboard);
  return { bearing: starboard ? b : -b, range };
}

const NO_STEP: Record<Refusal, string> = {
  "no-sail": "She has no sail left to shorten, sir.",
  "all-set": "She has every stitch she owns set, sir.",
  "close-reefed": "The topsails are close-reefed already, sir.",
  "no-topsails": "She has no topsails set to reef, sir.",
  "no-reef": "There's no reef in the topsails to shake out, sir.",
};

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/**
 * Work on named sails: the ids the work applies to, or the officer's reason there is none. A
 * split sail is never set or reefed; work already done is not done again.
 */
function compileSailWork(world: World, work: SailWork, words: string): OrderSpec | string {
  const { cls, ship } = ours(world);
  const named = sailsNamed(cls, words);
  if (!named) return `We carry no ${words}, sir.`;
  const Name = capital(named.name), are = named.plural ? "are" : "is";
  const sails = named.ids.filter((id) => !ship.sails[id]!.lost);
  if (!sails.length) return `${Name} ${named.plural ? "are" : "is"} carried away, sir.`;
  const whole = sails.filter((id) => !ship.sails[id]!.split);
  const stage = (id: string) => ship.sails[id]!.stage;
  let doing: string[];
  switch (work) {
    case "set":
      if (!whole.length) return `${Name} ${are} split, sir.`;
      doing = whole.filter((id) => stage(id) !== "set");
      if (!doing.length) return `${Name} ${are} set already, sir.`;
      break;
    case "clew-up":
      doing = sails.filter((id) => stage(id) === "set" || stage(id) === "flying");
      if (!doing.length) return stage(sails[0]!) === "gear" ? `${Name} ${are} in ${named.plural ? "their" : "its"} gear already, sir.` : `${Name} ${are} not set, sir.`;
      break;
    case "furl":
      doing = sails.filter((id) => stage(id) !== "furled");
      if (!doing.length) return `${Name} ${are} furled already, sir.`;
      break;
    case "let-fly":
      doing = whole.filter((id) => stage(id) === "set");
      if (!doing.length) return `${Name} ${are} not set, sir.`;
      break;
    case "reef": {
      if (named.ids.length > 1) return `Which sail shall I reef, sir? One at a time, or "take another reef" for the topsails.`;
      const id = sails[0]!, spec = cls.sails.find((x) => x.id === id)!;
      if (spec.reefFactors.length < 2) return `${Name} takes no reef, sir.`;
      if (ship.sails[id]!.split) return `${Name} is split, sir.`;
      if (stage(id) !== "set") return `${Name} is not set, sir.`;
      if (ship.sails[id]!.reef >= spec.reefFactors.length - 1) return `${Name} is ${spec.reefCeX ? "balance-reefed" : "close-reefed"} already, sir.`;
      doing = [id];
      break;
    }
  }
  return { kind: "handle-sail", work, sails: doing, name: named.name };
}

/**
 * The sail a relative sail order steps from: the plan the hands are making if a change is in
 * hand, else the plan she has set (lost sails aside), else the sails as they stand.
 */
function sailsNow(world: World): SailMap {
  const { cls, ship } = ours(world);
  const h = ours(world).crew.sails;
  if (h.plan && h.target === null) return Object.fromEntries(Object.entries(h.plan).map(([id, a]) => [id, { set: a.stage === "set", reef: a.reef }]));
  const plan = h.target ?? presetSet(ship, cls);
  if (plan) return resolvePreset(cls, plan);
  return Object.fromEntries(cls.sails.map((s) => {
    const now = ship.sails[s.id]!;
    return [s.id, { set: isSet(now), reef: now.reef }];
  }));
}

/**
 * Degrees true. A relative course is off the course the helmsman is steering, or off her head
 * if he is steering by the wind; a course relative to the wind turns toward it (+) or away (−), on
 * whichever side the wind is.
 */
export function resolveCourse(world: World, c: Course): number {
  if (c.kind === "absolute") return norm360(c.deg);
  const helm = ours(world).crew.helm.order;
  const base = helm.kind === "course" ? helm.heading : Math.round(ours(world).ship.heading);
  if (c.kind === "relative") return norm360(base + c.deg);
  if (c.kind === "toward") {
    // Never past due east or due west: from there he would be turning away from it again.
    const to = norm180((c.side === "west" ? 270 : 90) - base);
    return norm360(base + Math.sign(to) * Math.min(c.deg, Math.abs(to)));
  }
  const windSide = norm180(envOf(world).wind.dir - ours(world).ship.heading) >= 0 ? 1 : -1; // +1: wind on the starboard side
  return norm360(base + windSide * c.deg);
}

/**
 * What the master says of an order about a vessel out of sight (the-captains-view.md, model 3):
 * where she was last seen and how long ago, for he cannot work on her till she is seen again; or
 * null if she is in sight, is no vessel, or the ship keeps no book yet.
 */
function outOfSight(world: World, id: string): string | null {
  const me = ours(world);
  if (!me.known) return null;
  const vessel = world.ships.some((v) => v.id === id && v !== me) || !!world.objects.find((o) => o.id === id)?.motion;
  if (!vessel) return null;
  const k = knownOf(me, id);
  if (!k) { const t = targetOf(world, id); return t && shipSees(world, me, t) ? null : "I see no such sail, sir."; }
  if (k.deck || k.masthead) return null;
  const mins = Math.round((world.t - k.last.t) / 60);
  const ago = mins < 1 ? "a moment ago" : mins === 1 ? "a minute ago" : `${mins} minutes ago`;
  const name = nameOf(world, k);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} was last seen ${compassName(k.last.bearing)}, ${distanceWords(k.last.range / NAUTICAL_MILE)} off, ${ago}, sir. I cannot work on her till she is in sight again.`;
}
