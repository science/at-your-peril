/**
 * The pickup on a coast that has been stirred up (docs/design/the-rounds-at-the-cove.md; T278; the user, 2026-12-29: "a little harder after a raid at Erquy or an
 * alarmed coast, so that the officers' warning is true"). A round of the coast militia goes along the beach by night, and it does three things and no more:
 *
 * - **The four are kept waiting.** They hear the men before the men could see them, lie close among the rocks, and show no light until they have gone by.
 * - **The boat is kept waiting.** Her officer makes the men out as he comes near, more often than not, and lies off on his oars till the beach is empty.
 * - **The boat is seen.** Not made out, or come upon while she lies on the sand, she is fired on. If those four are getting into her already they are pulled in over the side;
 *   if not, she comes off without them, they lie close again, and show their light when the soldiers have done looking. That is the second try, tonight or tomorrow.
 *
 * Nobody is hit, nobody is taken, and there is nothing in it to steer or to outwit: it is the simple pickup still. What the captain can do about it he is told as the
 * night begins (`RoundsExpected`): lie near in, with the cutter in the water, and send her as soon as their light shows, for they show it when a round has just gone by.
 * Nothing of a round can be seen from the ship: the men carry no light. On a quiet coast there is none of this, and no die is drawn.
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import { momentOf } from "./clarity.ts";
import { errandBoat, partyOf, PER_HEAD, placeOf, PULL_RECKONED, type Landing } from "./landing.ts";
import { GROUP_EVERY } from "./lanterns.ts";
import { skyLight } from "../weather/light.ts";
import { DT, seedFor, type GameEvent, type World } from "./world.ts";

/** Why there are rounds: a raid on Erquy's battery; the ship seen on the sand on the landing night; or only the soldiers who are about there now. */
export interface RoundsKept { why: "raid" | "seen" | "soldiers"; /** Soldiers are quartered at the place, and the rounds are oftener. */ many?: true }

export interface CoveRounds extends RoundsKept {
  /** The round that is on the beach, or the next: when it comes there, and when it has gone. */
  by: { from: number; until: number };
  /** The first lieutenant has said what he looks for. */
  told?: true;
}

/** What a round came to for the boat, kept with her errand and told in her officer's report. */
export interface MetRound {
  /** The round (`by.from`) that he has looked for, or that has looked about it, as she lay on the sand. */
  looked?: number;
  sand?: number;
  /** He made them out, and lies off where he is until they have gone. */
  holds?: { x: number; y: number };
  waited?: true;
  /** They went by her as she lay on the sand, and saw nothing. */
  passed?: true;
  fired?: true;
  /** Fired on with some of them still to get in: they were pulled in over the side. */
  pulledIn?: true;
  /** She came off without the four: fired on before she touched, or with them hardly begun upon; or the tide would wait no longer. */
  without?: "before" | "sand" | "tide";
}

/**
 * All ESTIMATES. A round is at the cove so long (s): it has fourteen hundred metres of sand to walk. Then the beach is empty for so long: about every two hours, or every hour and a
 * half with soldiers quartered there.
 */
const BY = [15 * 60, 25 * 60] as const, EMPTY = { some: [90 * 60, 150 * 60], many: [50 * 60, 90 * 60] } as const;
/** They show no light until the men have been gone so long (s). */
const CLEAR = 5 * 60;
/** He looks for men on the beach at this distance from it (m), and makes them out so often: he hears them oftener than he sees them. They make out a boat at this distance. */
const LOOKS = 600, MAKES_OUT = 0.8, SEEN_AT = 400;
/** A round makes out a boat on the sand so often as it goes by, in the dark and with the moon up; so long as she is within so far of the head of the beach (m). */
const SEES = { dark: 0.35, moon: 0.55 }, OFF_THE_SAND = 400;
/** Fired on, and half of them in the boat or more, the rest are over the side in this long (s). */
const PULLED_IN = 60;
/** After shots, there are men about the beach for so long (s). */
const SEARCHED = 60 * 60;
/** He says what he looks for no later than this before their light is due (s). */
const TOLD_BEFORE = 2 * 3600;
/** He puts their light's being late down to the rounds until it is so late (s): a round, and the longest wait for the next showing. */
export const KEPT_WAITING = 45 * 60;

function diceOf(world: World): Rng {
  world.umpires ??= {};
  return (world.umpires["cove-rounds"] ??= new Rng(seedFor(world.rng, "cove-rounds")));
}
const among = (rng: Rng, [a, b]: readonly [number, number]): number => a + (b - a) * rng.next();

/** The night's rounds, on a coast that keeps them: the first comes anywhere in its time. */
export function keepRounds(world: World, kept: RoundsKept | undefined): void {
  if (!kept) return;
  const rng = diceOf(world), long = among(rng, BY), from = world.t - long + (long + among(rng, EMPTY[kept.many ? "many" : "some"])) * rng.next();
  world.coveRounds = { ...kept, by: { from, until: from + long } };
}

/** There are men on the beach now. */
export const roundBy = (world: World): boolean => { const by = world.coveRounds?.by; return !!by && world.t >= by.from && world.t < by.until; };

/** Each step: the rounds coming and going, the four lying close for them, and the boat. */
export function stepCoveRounds(world: World): GameEvent[] {
  const r = world.coveRounds!, sv = world.service, events: GameEvent[] = [];
  if (!sv || sv.ended) return events;
  if (world.t >= r.by.until) { const rng = diceOf(world), from = r.by.until + among(rng, EMPTY[r.many ? "many" : "some"]); r.by = { from, until: from + among(rng, BY) }; }
  const due = world.lanterns?.[0];
  if (!r.told && world.officers.enabled && world.sky?.dark && due && world.t >= due.from - TOLD_BEFORE) {
    r.told = true;
    // On a later night than the 6th he has said it all before (2026-12-30: word for word on each of three nights).
    const again = !!world.epoch && new Date(world.epoch).getUTCDate() > 6;
    if (world.t < due.from) events.push({ t: world.t, type: "RoundsExpected", significance: 2, data: { why: r.why, ...(r.many ? { many: true } : {}), ...(again ? { again: true } : {}) } });
  }
  if (roundBy(world)) lieClose(world, r.by.until + CLEAR);
  events.push(...atTheBoat(world, r));
  return events;
}

/** Their light covered until `until`, and shown again at one of its own times, whole. One that is being shown is finished. */
function lieClose(world: World, until: number): void {
  for (const l of world.lanterns ?? []) {
    if (l.party !== world.service!.party || l.answered !== undefined || (l.hushed !== undefined && l.hushed > world.t)) continue;
    const into = (t: number) => (((t - l.from) % GROUP_EVERY) + GROUP_EVERY) % GROUP_EVERY;
    if (world.t >= l.from && into(world.t) < 30) continue;
    l.hushed = until + GROUP_EVERY - into(until) - 1;
  }
}

/** The boat sent for them, with men on the beach. */
function atTheBoat(world: World, r: CoveRounds): GameEvent[] {
  const boat = errandBoat(world), l = boatOfficerOf(boat)?.landing, place = l && placeOf(world, l.place);
  if (!boat || !l || !place || l.how !== "take-off" || l.party !== world.service!.party) return [];
  const m = (l.round ??= {}), off = Maths.hypot(boat.ship.x - place.x, boat.ship.y - place.y);
  if (m.holds && l.stage !== "lying-off") delete m.holds;
  if (m.holds && tideGoing(world, l, off)) return without(world, l, m, "tide");
  if (!roundBy(world)) return [];
  if (l.stage === "pulling" && !l.off && !l.done && off < LOOKS && m.looked !== r.by.from) {
    m.looked = r.by.from;
    if (diceOf(world).chance(MAKES_OUT, "cove: her officer makes out the round")) {
      m.waited = true;
      m.holds = { x: boat.ship.x, y: boat.ship.y };
      Object.assign(l, { stage: "lying-off", until: r.by.until + CLEAR });
      delete l.via;
    }
    return [];
  }
  if (l.stage === "pulling" && !l.done && !l.off && off < SEEN_AT && m.looked === r.by.from) return [...shots(world, r, m), ...without(world, l, m, "before")];
  const onSand = l.stage === "beached" || l.stage === "hauling" || l.stage === "waiting-flood";
  if (!(onSand || (l.stage === "shoving-off" && off < OFF_THE_SAND)) || m.sand === r.by.from || m.fired) return [];
  m.sand = r.by.from;
  if (!diceOf(world).chance(moonUp(world) ? SEES.moon : SEES.dark, "cove: the round sees the boat")) {
    m.passed = true;
    // All of them lie flat on the sand till the men have gone.
    if (l.until !== undefined && !l.done) l.until += r.by.until - world.t;
    return [];
  }
  const said = shots(world, r, m);
  if (l.done) return said;
  const party = partyOf(world, l.party)!, all = party.count * PER_HEAD[party.kind];
  // Hardly begun upon it, and afloat to go: she goes. Else they are pulled in over the side, or get in while her people haul her down.
  if (l.stage === "beached" && (l.until === undefined || l.until - world.t > all / 2)) return [...said, ...without(world, l, m, "sand")];
  m.pulledIn = true;
  l.until = Math.min(l.until ?? Infinity, world.t + PULLED_IN);
  return said;
}

/** They fire on her, and are about the beach for an hour after it, looking. */
function shots(world: World, r: CoveRounds, m: MetRound): GameEvent[] {
  m.fired = true;
  r.by.until = world.t + SEARCHED;
  return [{ t: world.t, type: "ShotsAtCove", significance: 2, data: {} }];
}

/** She comes off without them. They lie close, and when the beach is quiet they show their light again as they did at first: she must be answered afresh. */
function without(world: World, l: Landing, m: MetRound, why: NonNullable<MetRound["without"]>): GameEvent[] {
  m.without = why;
  delete m.holds;
  delete l.until;
  l.stage = l.stage === "beached" ? "shoving-off" : "standing-out";
  world.service!.drivenOff = { t: world.t };
  for (const lt of world.lanterns ?? []) {
    if (lt.party !== world.service!.party) continue;
    for (const k of ["met", "answered", "answer", "watch", "unseen", "hushed"] as const) delete lt[k];
    lt.from = Math.max(world.t, world.coveRounds!.by.until) + CLEAR + GROUP_EVERY * diceOf(world).next();
  }
  return [];
}

/** Lying off for them, he must go in now or find no water on the bar as he comes out. */
function tideGoing(world: World, l: Landing, off: number): boolean {
  const w = world.service!.water, party = partyOf(world, l.party);
  return !!w && !!party && world.t + (off + w.off) / PULL_RECKONED + party.count * PER_HEAD[party.kind] > w.until - 2 * DT;
}

const moonUp = (world: World): boolean => skyLight(world.origin, momentOf(world)).moon.altitude > 0;

/** For her officer's report. */
export function roundTold(m: MetRound): { round?: Pick<MetRound, "waited" | "passed" | "fired" | "pulledIn" | "without"> } {
  const { looked: _l, sand: _s, holds: _h, ...told } = m;
  return Object.keys(told).length ? { round: told } : {};
}
