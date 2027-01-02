/**
 * The raid in the world (docs/design/batteries.md, model 8; BA8): the party landed by T77's errand, the beats ashore
 * on game time, each read from the world when it comes (raid.ts holds the odds), and the party taken off again.
 *
 * - **Landed:** the boat on the boat rope carries the armed party (`sendToLand`). Once they are ashore at the place,
 *   the climb begins: its time by the place (`RaidGround`), a noise on it, and the chance of discovery, read then
 *   (the dark, the moon, the battery alarmed, the ship drawing its eyes: within its reach and seen by it).
 * - **Discovered:** the battery is alarmed and the troops in the village march.
 * - **The assault** at the top: the guard is the battery's men, and the troops if they are up; ready if it was
 *   alarmed or the party seen; fewer if the ship's fire has driven them from their guns.
 * - **The work:** the guns spiked (the battery silenced), then destroyed if that was the plan and the troops are not
 *   up first.
 * - **The boat waits for them** (NB11, `sendToLand(..., { wait: true })`): she lands them, lies off outside the surf,
 *   and runs in when they are back at the place (while they are up the cliff their place is the battery's; it is the
 *   landing place again only when the whole party is down). While they are ashore with the troops up, the troops' fire
 *   costs men, a quarter as many with the ship's grape on the beach (at quarters, her guns run out on the side
 *   bearing on it, within 600 m).
 * - **Royalists with them** (the-royalists.md, R4): one trip of all her boats takes as many as are sent; with a boat stove, or more sent than there is room for, they go in and come off by loads, each a
 *   party of its own (`Raid.loads`). The first wait under the cliff for the rest, and all go up together; the alarm given meanwhile,
 *   those ashore go up at once, and the rest stay in the ship.
 * - **Recalled** (`recallRaid`), they give up what they are about and go down to the beach.
 * - **Back aboard:** the leader's report (`RaidReported`).
 *
 * The troops are alarmed by discovery, by the assault, or by the battery opening fire (the village hears its guns):
 * standing in under French colours draws its eyes without that.
 */
import { ropeOf } from "./berths.ts";
import * as Maths from "../core/maths.ts";
import { boatAlongside, boatName, boatVessel } from "./boats.ts";
import { KILLED_SHARE } from "./damage.ts";
import { boatOfficerOf, obeyRecall } from "./boat-officer.ts";
import { boatsFire, carronadeIn, gunSeats, shipCarronade, type BoatGuns } from "./boat-guns.ts";
import { boatLost } from "./boat-lost.ts";
import { awaited, fallsBack, guardAdded, picketSees, tooMany, type SittingUp, type Warned } from "./raid-warned.ts";
import { Rng, poisson } from "../core/rng.ts";
import { DAYLIGHT_LUX, skyLight } from "../weather/light.ts";
import { boatHolds, boatKeepers } from "../ship/boat-holds.ts";
import type { BoatSpec } from "../ship/types.ts";
import { batteryOf, type Battery } from "./battery.ts";
import { batterySees, raiseAlarm, REACH } from "./battery-commander.ts";
import { lightNow, momentOf } from "./clarity.ts";
import { gunsOf } from "./guns.ts";
import { partyOf, placeOf, sendToLand } from "./landing.ts";
import { atQuarters } from "./quarters.ts";
import { assaultChance, assaultHeardChance, discoveryChance, guardStrength, MOST_ROYALISTS, noiseChance, partySize, RAID, ROYALIST, PULL_MOST, type RaidBeat, type RaidPlan, type RaidSituation } from "./raid.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import { sideBearing } from "./tactics.ts";
import type { GameEvent } from "./types.ts";
// world.ts imports this module too; each uses the other only inside functions, so the cycle is safe.
import { DT, ours, seedFor, type World } from "./world.ts";

/** The troops' march for a party landed at a place (s). */
export function marchFor(g: RaidGround, place: string): number {
  return g.marchFrom?.[place] ?? g.marchS;
}

/** The ground of a raid, the level's: each landing place's climb to the battery, and the troops' march and number. */
export interface RaidGround {
  climbS: Record<string, number>;
  /** The troops' march once alarmed, until they are up with the party (s); by landing place where it differs. */
  marchS: number;
  marchFrom?: Record<string, number>;
  troops: number;
  /** The coast was warned (raid-warned.ts): what the French have made ready. */
  warned?: Warned;
  /** How weary the party is, from a half to one: they have not slept since they were last ashore (week-reckless.ts). Absent, when they have. */
  weary?: number;
  /** They are sitting up for her after another raid (raid-warned.ts). Never with `warned`. */
  sitting?: SittingUp;
  /** The first lieutenant has said why he would land where he would (raid-council.ts): once in the raid. */
  placeSaid?: true;
  /** He has said what the launch's carronade would cost: once in the raid. */
  gunSaid?: true;
  /** What he last said the party would leave the ship's guns (raid-hands.ts): said again only when it is otherwise. */
  handsSaid?: string;
  /** Marines lent, who go with the party, and their sergeant may lead it. */
  marines?: number;
  /** Royalist soldiers aboard and fit, whom the captain may send with the party (the-royalists.md, R4). */
  royalists?: number;
  /** Their own officer is not with them (exercise/royalists.ts, `leader`): only what is said of them differs. */
  unled?: true;
  /** Their sergeant was lost on an earlier raid: he cannot lead. */
  sergeantLost?: true;
  /** The officers' regard for the captain, from the career: those below -2 keep their doubts to themselves. */
  regard?: Partial<Record<string, number>>;
}

export type RaidStage = "boats" | "climbing" | "assault" | "work" | "down" | "beach" | "over";

/** The kinds of men a raiding party is made of. */
type Kind = "officer" | "marine" | "seaman" | "royalist";
type Kinds = Record<Kind, number>;

/** One load of the boats, where royalists go with the party: a ShoreParty of its own. Ours are all in the first, and it is the last to come off. */
export interface RaidLoad {
  party: string;
  count: number;
  royalists: number;
  /** Put ashore; and gone off the beach again, with the unhurt of each kind who were in her. */
  landed?: true;
  off?: Kinds;
}

export interface Raid {
  plan: RaidPlan;
  party: string;
  boat: string;
  stage: RaidStage;
  /** When the stage in hand ends. */
  until: number;
  climbS?: number;
  noise?: boolean;
  discoverAt?: number;
  discovered?: boolean;
  /** Seen by the picket on the beach as they landed: it is with the guard now (raid-warned.ts). */
  picketMet?: true;
  /** Landed where it is, and not seen by it. */
  picketPassed?: true;
  /** Found the soldiers of the village at the battery before them, and came down again without going in at it (raid-warned.ts). */
  turnedBack?: true;
  /** When the troops were alarmed. */
  alarmAt?: number;
  taken?: boolean;
  done?: boolean;
  destroyed?: boolean;
  lost: number;
  /**
   * Each man who fell, in order (J6, finding 3): who he was, and his place in the killed (the lowest `u` of all who
   * fell are the killed, as many as the raid's killed share makes them). Absent in a raid begun before it was kept.
   */
  fallen?: { who: Kind; u: number; /** The load he was brought off with. */ off?: string }[];
  /** The boats' loads, where royalists go (absent with none, and then the party is one boatload). */
  loads?: RaidLoad[];
  /** Some had been brought off, and the rest were lost ashore or in the boat. */
  partLost?: boolean;
  beats: RaidBeat[];
  recalled?: boolean;
  troopsTold?: boolean;
  /** The ship's grape on the beach when it was last read. */
  covered?: boolean;
  /** The boats' guns have fired on the soldiers at the beach (boat-guns.ts). */
  boatGuns?: BoatGuns;
  /** Every man of the party killed, wounded or taken ashore: none came off. */
  lostAll?: boolean;
  /** Where they were lost: storming the battery, waiting by the beach, or in the boat lost on the rocks. */
  lostAt?: "battery" | "beach" | "boat";
  /** Whether the troops of the district were up when they were. */
  lostToTroops?: boolean;
  /** The losses counted into the ship's own when it was over (raid-hands.ts); how many of the whole party were left ashore; and how many of the marines lent and of the royalists were hit, who are none of hers. */
  reckoned?: { killed: number; wounded: number; taken: number; marines: number; royalists: number };
}

/** The fates of a raid's people (J6, finding 3): the officers by role, and the marines and seamen by number. */
export interface RaidLoss {
  officers: { role: string; name?: string; fate: "killed" | "wounded" | "taken" }[];
  marines: { killed: number; wounded: number; taken: number };
  seamen: { killed: number; wounded: number; taken: number };
  /** The royalist soldiers, where any were sent (the-royalists.md, R4). */
  royalists?: { killed: number; wounded: number; taken: number };
}

/** What the raid did and what it cost (T88's week reads it): its battery, the battery's state, and the losses. */
export interface RaidResult {
  battery: string;
  state: "standing" | "spiked" | "destroyed";
  /** A spiked gun is drilled out and served again by then (ESTIMATE: six hours). */
  spikedUntil?: number;
  killed: number;
  wounded: number;
  missing: number;
  boatsLost: number;
  /** Who was lost, by kind (J6, finding 3): adding up to `killed`, `wounded` and `missing` (taken). */
  lost: RaidLoss;
  /** Where royalists went and men were killed: whether their dead were brought off with them, or had to be left. */
  dead?: "brought-off" | "left";
  /** The raid was seen (T88's attention): the party discovered, the troops alarmed, or a battery alarmed by it. */
  seen: boolean;
}

/**
 * An officer leading is this much likelier to be hit than a man beside him (ESTIMATE: the period's officers fell out of
 * all proportion to their numbers, being in front and in plain sight).
 */
const OFFICER_EXPOSURE = 2;

/** The party at the start, by kind: the leader (an officer, or the sergeant among the marines), marines, seamen. */
function partyKinds(r: Raid): Kinds {
  const led = r.plan.leader === "sergeant" ? "marine" : "seaman";
  const officer = (led === "marine" ? r.plan.marines : r.plan.men) > 0 ? 1 : 0;
  return { officer, marine: r.plan.marines - (led === "marine" ? officer : 0), seaman: r.plan.men - (led === "seaman" ? officer : 0), royalist: r.plan.royalists ?? 0 };
}

const KINDS = ["officer", "marine", "seaman", "royalist"] as const;
const total = (k: Kinds): number => KINDS.reduce((n, x) => n + k[x], 0);

/** Those ashore and unhurt, by kind: not the fallen, nor those gone off, nor the royalists who were never landed. */
function standing(r: Raid): Kinds {
  const k = partyKinds(r);
  for (const f of r.fallen ?? []) k[f.who]--;
  for (const l of r.loads ?? []) {
    if (!l.landed) k.royalist -= l.royalists;
    if (l.off) for (const x of KINDS) k[x] -= l.off[x];
  }
  return k;
}

/** How many of them are ashore and on their feet. */
const ashoreNow = (r: Raid, party: { count: number }): number => (r.loads ? total(standing(r)) : party.count - r.lost);

/** What those are worth in a fight, in seamen: the leader who asks himself whether there are too many for them reckons as the assault does. */
export const inSeamen = (r: Raid, party: { count: number }): number => ashoreNow(r, party) + (r.loads ? (ROYALIST - 1) * standing(r).royalist : 0);

/**
 * A load leaves the beach: the hurt and the dead first, then the rest by share of those there, the officer in the last boat. (By share, and
 * nobody put before another: whose place it is to go last is not in any source that was found.)
 */
function goesOff(r: Raid, l: RaidLoad): void {
  let room = l.count;
  for (const f of r.fallen ?? []) if (f.off === undefined && room > 0) { f.off = l.party; room--; }
  const there = standing(r), last = r.loads!.every((x) => x === l || x.off || !x.landed), off: Kinds = { officer: 0, marine: 0, seaman: 0, royalist: 0 };
  if (last) { l.off = there; return; }
  const men = ["marine", "seaman", "royalist"] as const, many = men.reduce((n, k) => n + there[k], 0), take = Math.min(room, many);
  for (const k of men) off[k] = many ? Math.floor((take * there[k]) / many) : 0;
  let left = take - total(off);
  for (const k of [...men].sort((a, b) => there[b] - there[a])) { const n = Math.min(left, there[k] - off[k]); off[k] += n; left -= n; }
  l.off = off;
}

/** The raid's own dice for who falls (J6, finding 3), apart from its beats', so that no beat's draw is moved. */
function lossDice(world: World): Rng {
  world.umpires ??= {};
  return (world.umpires["raid:losses"] ??= new Rng(seedFor(world.rng, "raid:losses")));
}

/**
 * Whom a hit finds, royalists being in the party (the user, 2026-12-28): one of theirs nine times in ten while twenty of them or more are on their feet,
 * evenly under that, and ours when none are left.
 */
const theirShare = (royalists: number): number => (royalists >= 20 ? 0.9 : royalists > 0 ? 0.5 : 0);

/** `n` more of the party fall. */
function fall(world: World, r: Raid, n: number): void {
  if (n > 0) hit(r, lossDice(world), n);
}

/** `n` hits upon the party, each drawn: theirs or ours, where there are royalists; and among ours by share of those standing, the officer weighted by his exposure. */
export function hit(r: Raid, dice: Rng, n: number): void {
  const fallen = (r.fallen ??= []);
  for (let i = 0; i < n; i++) {
    const there = standing(r), own = { ...there, royalist: 0 }, theirs = there.royalist > 0;
    if (theirs && (total(own) <= 0 || dice.next() < theirShare(there.royalist))) { fallen.push({ who: "royalist", u: dice.next() }); continue; }
    const weights = KINDS.map((k) => own[k] * (k === "officer" ? OFFICER_EXPOSURE : 1)), all = weights.reduce((a, b) => a + b, 0);
    if (all <= 0) break;
    let x = dice.next() * all;
    const who = KINDS.find((_, k) => (x -= weights[k]!) < 0) ?? "seaman";
    fallen.push({ who, u: dice.next() });
  }
  r.lost += n;
}

/**
 * Who was lost, by kind: of those who fell, the `killed` lowest by their draw are the killed, the rest wounded, or,
 * the party left ashore, taken; and those still standing ashore when it was left are taken.
 */
function lossOf(world: World, r: Raid, killed: number, leftAshore: boolean): RaidLoss {
  const there = standing(r), fallen = r.fallen ?? [];
  const order = fallen.map((f, i) => ({ ...f, i })).sort((a, b) => a.u - b.u || a.i - b.i);
  const dead = new Set(order.slice(0, killed).map((f) => f.i));
  const out: RaidLoss = { officers: [], marines: { killed: 0, wounded: 0, taken: 0 }, seamen: { killed: 0, wounded: 0, taken: 0 }, ...(r.loads ? { royalists: { killed: 0, wounded: 0, taken: 0 } } : {}) };
  const role = r.plan.leader, name = world.people?.find((p) => p.role === role)?.name;
  const officer = (fate: "killed" | "wounded" | "taken") => out.officers.push({ role, ...(name ? { name } : {}), fate });
  fallen.forEach((f, i) => {
    const fate = dead.has(i) ? "killed" : r.lostAll || (r.loads && leftAshore && f.off === undefined) ? "taken" : "wounded";
    if (f.who === "officer") officer(fate);
    else out[f.who === "marine" ? "marines" : f.who === "royalist" ? "royalists" : "seamen"]![fate]++;
  });
  // The fallen beyond the drawn (a raid begun before they were kept): counted among the seamen.
  const extra = Math.max(0, r.lost - fallen.length), extraKilled = Math.max(0, killed - dead.size);
  out.seamen.killed += Math.min(extra, extraKilled);
  out.seamen[r.lostAll ? "taken" : "wounded"] += extra - Math.min(extra, extraKilled);
  if (leftAshore) {
    if (there.officer > 0) officer("taken");
    out.marines.taken += Math.max(0, there.marine);
    out.seamen.taken += Math.max(0, there.seaman - extra);
    if (out.royalists) out.royalists.taken += Math.max(0, there.royalist);
  }
  return out;
}

/** A spike is drawn in this (s): ESTIMATE, "the French will have them served again in hours". */
export const SPIKE_HOLDS_S = 6 * 3600;

/** The raid's result; null if no party was sent. */
export function raidResult(world: World): RaidResult | null {
  const r = world.raid;
  if (!r) return null;
  const state = r.destroyed ? "destroyed" : r.done ? "spiked" : "standing";
  const spiked = r.beats.find((x) => x.beat === "spiked")?.t;
  const party = world.shoreParties?.find((x) => x.id === r.party);
  const killed = Math.round(r.lost * KILLED_SHARE);
  // An alarm the week raised before the day ("roused") is not the raid seen.
  const seen = !!r.discovered || (r.alarmAt !== undefined && r.alarmAt <= world.t) || (world.batteries ?? []).some((b) => b.alarm && b.alarm.why !== "roused");
  if (r.loads) return { battery: r.plan.battery, state, ...(state === "spiked" && spiked !== undefined ? { spikedUntil: spiked + SPIKE_HOLDS_S } : {}), ...counted(world, r, killed), boatsLost: 0, seen };
  if (r.lostAll) return { battery: r.plan.battery, state, ...(state === "spiked" && spiked !== undefined ? { spikedUntil: spiked + SPIKE_HOLDS_S } : {}), killed, wounded: 0, missing: (party?.count ?? r.lost) - killed, boatsLost: 0, lost: lossOf(world, r, killed, true), seen };
  const missing = r.stage !== "over" && party && party.where !== "ship" ? Math.max(0, party.count - r.lost) : 0;
  return { battery: r.plan.battery, state, ...(state === "spiked" && spiked !== undefined ? { spikedUntil: spiked + SPIKE_HOLDS_S } : {}), killed, wounded: r.lost - killed, missing, boatsLost: 0, lost: lossOf(world, r, killed, missing > 0), seen };
}

/** Lost so large a share of those landed, they are very badly cut up, and cannot carry their dead down (ESTIMATE). */
const CUT_UP = 1 / 3;

/** The losses of a party with royalists in it, counted from who they were; and their dead, who are brought off unless they were beaten back, or cut up. */
function counted(world: World, r: Raid, killed: number): Pick<RaidResult, "killed" | "wounded" | "missing" | "lost" | "dead"> {
  const lost = lossOf(world, r, killed, !!r.lostAll || !!r.partLost || r.stage !== "over");
  const all = (fate: "killed" | "wounded" | "taken") => lost.marines[fate] + lost.seamen[fate] + lost.royalists![fate] + lost.officers.filter((o) => o.fate === fate).length;
  const landed = partySize(r.plan) - r.loads!.reduce((n, l) => n + (l.landed ? 0 : l.royalists), 0);
  const dead = r.taken && !r.lostAll && !r.partLost && r.lost < landed * CUT_UP ? "brought-off" as const : "left" as const;
  return { killed: all("killed"), wounded: all("wounded"), missing: all("taken"), lost, ...(all("killed") ? { dead } : {}) };
}

/** A level that ends with the raid (the raid level): its battery, and how it ended once it has. */
export interface RaidLevel {
  battery: string; ended?: "back" | "lost" | "burnt" | "left";
  /** Since when she has been standing out of the bay with nobody sent: the captain is told of it (raid-aims.ts), and has `LEFT_AFTER` to think better of it. */
  out?: number;
  /** The landing place that the captain has had her taken toward, and since when she has been within a boat's pull of it and still standing in. */
  toward?: string; near?: number;
  /** She has been so long about it that the boats might go from there: he says so (raid-aims.ts). */
  long?: true;
}
/** She has beaten so long (s) within that pull of it: the boats may go from here (played on the page, 2026-12-30: five hours to windward in a light breeze, the day gone, and nobody said it). ESTIMATE. */
const LONG_IN = 40 * 60;
/** Farther than this from the battery with no party out, she is standing out of the bay (m), and farther than this she has left it. */
const OUT_M = 5 * 1852, LEFT_M = 6 * 1852;
/**
 * Told that she is leaving it, he has so long (s) before the raid is given up for him, and is told a second time in it. Turned off a shoal by the master, she stood to the northward for half an hour by
 * three words of "next", and the raid was over with nobody asked (mission-2-newcomer-2.md, the raid played).
 */
const LEFT_AFTER = 45 * 60;

/** Nobody ashore, sent or being told off for it: the raid may be given up. */
const nobodySent = (world: World): boolean => (!world.raid || world.raid.stage === "over") && !world.raidDue && !world.council;

/** Whether the captain may give the raid up by standing out to sea (T229): in the raid level, not ended, nobody sent. */
export const mayLeaveRaid = (world: World): boolean => !!world.raidLevel && !world.raidLevel.ended && nobodySent(world);

/** The raid given up by the captain's word (T229, the user: "stand out to sea" to end the mission): over, as if she had left the bay. */
export function leaveRaid(world: World): GameEvent | null {
  const l = world.raidLevel;
  if (!l || !mayLeaveRaid(world)) return null;
  l.ended = "left";
  return { t: world.t, type: "RaidEnded", significance: 3, data: { how: "left", battery: l.battery, name: world.batteries?.find((x) => x.id === l.battery)?.name ?? l.battery } };
}

/** After each step of the raid level: it ends with the party back aboard, the ship burnt, or the ship gone. */
export function watchRaidLevel(world: World): GameEvent[] {
  const l = world.raidLevel;
  if (!l || l.ended) return [];
  const me = ours(world), b = world.batteries?.find((x) => x.id === l.battery), r = world.raid;
  const making = me.order?.spec.kind === "make-for" && me.order.status === "active" && !world.keepOff ? world.shorePlaces?.find((p) => p.id === (me.order!.spec as { target: string }).target) : undefined;
  if (making) {
    if (l.toward !== making.id) { l.toward = making.id; delete l.near; delete l.long; }
    const at = reckonedOf(world);
    if (Maths.hypot(making.x - at.x, making.y - at.y) <= PULL_MOST) l.near ??= world.t;
    if (!l.long && l.near !== undefined && world.t - l.near >= LONG_IN) l.long = true;
  } else { delete l.near; delete l.long; }
  const far = b && nobodySent(world) && !(me.order?.spec.kind === "make-for" && me.order.status === "active") ? Maths.hypot(me.ship.x - b.x, me.ship.y - b.y) : 0;
  if (far > OUT_M) l.out ??= world.t; else delete l.out;
  const how = me.burnt !== undefined ? "burnt" : r?.stage === "over" ? (r.lostAll ? "lost" : "back") : far > LEFT_M && world.t - l.out! >= LEFT_AFTER ? "left" : null;
  if (!how) return [];
  l.ended = how;
  return [{ t: world.t, type: "RaidEnded", significance: 3, data: { how, battery: l.battery, name: b?.name ?? l.battery } }];
}

/** The party's id, and its name. */
export const RAIDERS = "raiders";
export const RAIDERS_NAME = "the raiding party";

/** The raid's own boat: the first cutter, which stands for all the boats that go in with her (batteries.md, "Which boats"). */
export const RAID_BOAT = "first-cutter";

/** The boats she has that would swim, the biggest first. */
export function soundBoats(world: World): BoatSpec[] {
  const me = ours(world);
  return (me.cls.boats ?? []).filter((b) => me.boats.boats[b.id]?.stage !== "stove" && !boatLost(world, b.id)).sort((p, q) => boatHolds(q) - boatHolds(p));
}

/** The armed men whom a boat lands: all that she holds but those of her crew who stay with her at the beach (boat-holds.ts), for the party pull her in themselves. The launch 26, or eighteen with the carronade in her bow, the cutter 19, the jolly boat 12. */
export const landsOf = (world: World, b: BoatSpec): number => Math.max(0, boatHolds(b) - boatKeepers(b) - gunSeats(world, b));
const placesIn = (world: World, boats: readonly BoatSpec[]): number => boats.reduce((n, b) => n + landsOf(world, b), 0);

/**
 * The boats that go in with a party: every one of them for a party with royalists in it (`all`); for a party of our own the cutter and the launch together, one vessel here standing for the two (batteries.md, Decided here 14), or either alone when the other is stove; the jolly boat
 * alone, when it is she that is sent.
 */
export function boatsThatGo(world: World, boatId: string, all = false): BoatSpec[] {
  if (all) return soundBoats(world);
  const boats = ours(world).cls.boats ?? [], spec = boats.find((x) => x.id === boatId), two = (b: BoatSpec) => b.id === RAID_BOAT || !!b.heavy;
  return !spec ? boats.filter(two) : [spec, ...(two(spec) ? soundBoats(world).filter((b) => two(b) && b !== spec) : [])];
}

/** How many of our own they land. */
export const boatCarries = (world: World, boatId: string): number => placesIn(world, boatsThatGo(world, boatId));

/** What all her boats land in one trip: with royalists to go, every boat goes. */
export const tripCarries = (world: World): number => placesIn(world, soundBoats(world));

/** The loads that a party with royalists goes in by: ours in the first, and as many royalists as there is room for; then royalists alone. */
export function loadsOf(world: World, plan: RaidPlan): { count: number; royalists: number }[] {
  const most = tripCarries(world), own = plan.men + plan.marines;
  let left = plan.royalists ?? 0;
  const loads = [{ count: 0, royalists: Math.min(left, Math.max(0, most - own)) }];
  loads[0]!.count = own + loads[0]!.royalists;
  for (left -= loads[0]!.royalists; left > 0; left -= most) loads.push({ count: Math.min(most, left), royalists: Math.min(most, left) });
  return loads;
}

/** Whether the first lieutenant is away with the party: from the boat's leaving until they are back aboard. */
export function firstLieutenantAway(world: World): boolean {
  const r = world.raid;
  return !!r && r.plan.leader === "first-lieutenant" && r.stage !== "over" && partyOf(world, r.party)?.where !== "ship";
}

/** "What of the party?": where the raiding party is, as the ship knows it; null with none out. */
export function raidWork(world: World): string | null {
  const r = world.raid;
  if (!r || r.stage === "over") return world.raidDue ? `${capitalised(RAIDERS_NAME)} waits to go down into the boat, sir.` : null;
  const place = placeOf(world, r.plan.place)?.name ?? "the beach", name = batteryOf(world, r.plan.battery)?.name ?? "the battery";
  switch (r.stage) {
    case "boats": return r.recalled ? `${capitalised(RAIDERS_NAME)} is coming back in the boat, sir.` : `${capitalised(RAIDERS_NAME)} is in the boat, going in to ${place}, sir.`;
    case "climbing": return `${capitalised(RAIDERS_NAME)} is ashore, climbing from ${place} to ${name}, sir.`;
    case "assault": case "work": return `${capitalised(RAIDERS_NAME)} is at ${name}, sir.`;
    case "down": return `${capitalised(RAIDERS_NAME)} is coming down to ${place}, sir.`;
    case "beach": return partyOf(world, r.party)?.where === "boat"
      ? `${capitalised(RAIDERS_NAME)} is coming off in the boat, sir.`
      : `${capitalised(RAIDERS_NAME)} is down at ${place}, waiting for the boat, sir.`;
    default: return null;
  }
}
const capitalised = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** The ship's grape reaches the beach within this (m). */
const GRAPE_M = 600;
const ASSAULT_S = 3 * 60;

function diceOf(world: World): Rng {
  world.umpires ??= {};
  return (world.umpires.raid ??= new Rng(seedFor(world.rng, "raid")));
}

/** Land the party: its men (and the marines) put in the boat on the boat rope for the place; null if she can't go. */
export function beginRaid(world: World, plan: RaidPlan): Raid | null {
  // The boat on the boat rope, whichever she is (the T90 UAT: the cutter stove, the jolly boat alongside).
  const boat = boatAlongside(world) ?? plan.boats[0];
  if (!boat || !world.raidGround?.climbS[plan.place]) return null;
  if (plan.carronade) shipCarronade(world, true);
  const royalists = Math.min(plan.royalists ?? 0, world.raidGround.royalists ?? 0, MOST_ROYALISTS), carries = royalists ? tripCarries(world) : boatCarries(world, boat);
  const { royalists: _asked, ...own } = plan;
  plan = { ...own, boats: [boat], men: Math.max(0, Math.min(plan.men, carries - plan.marines)), ...(royalists ? { royalists } : {}) };
  if (royalists) return beginByLoads(world, plan, boat);
  (world.shoreParties ??= []).push({ id: RAIDERS, name: RAIDERS_NAME, count: plan.men + plan.marines, kind: "armed", where: "ship" });
  // The boat lands them and lies off until they come down again (NB11), then brings them off.
  const sent = sendToLand(world, "land", boat, RAIDERS, plan.place, { wait: true });
  if (!sent.ok) { world.shoreParties = world.shoreParties.filter((p) => p.id !== RAIDERS); return null; }
  gunFirst(world, boat);
  world.raid = { plan, party: RAIDERS, boat, stage: "boats", until: Infinity, lost: 0, beats: [] };
  return world.raid;
}

/** A party with royalists in it: a boatload at a time, the last of which the boat waits for. */
function beginByLoads(world: World, plan: RaidPlan, boat: string): Raid | null {
  const loads: RaidLoad[] = loadsOf(world, plan).map((l, i) => ({ party: i ? `${RAIDERS}-${i + 1}` : RAIDERS, ...l }));
  const before = world.shoreParties ?? [];
  world.shoreParties = [...before, ...loads.map((l) => ({ id: l.party, name: RAIDERS_NAME, count: l.count, kind: "armed" as const, where: "ship" as const }))];
  if (!sendToLand(world, "land", boat, RAIDERS, plan.place, { wait: loads.length === 1 }).ok) { world.shoreParties = before; return null; }
  gunFirst(world, boat);
  return (world.raid = { plan, party: RAIDERS, boat, stage: "boats", until: Infinity, lost: 0, beats: [], loads });
}

/** They do not leave the side till the carronade is in the launch's bow, if she is to have it. */
function gunFirst(world: World, boat: string): void {
  const l = boatOfficerOf(boatVessel(world, boat))?.landing, ready = carronadeIn(world) ? ours(world).boats.carronade!.ready : 0;
  if (l?.until !== undefined) l.until = Math.max(l.until, ready);
}

/** The boat's errand, if she is on one of the raid's. */
const errandOf = (world: World, r: Raid) => boatOfficerOf(boatVessel(world, r.boat))?.landing;

/** The boat at the beach with a load just landed is to lie off for the party, and not go back to the ship; `now`, they are down already. */
function waitThere(world: World, r: Raid, now = false): void {
  const l = errandOf(world, r);
  if (l?.how === "land" && l.done && l.stage !== "standing-out") Object.assign(l, { wait: true, ...(now ? { left: true } : {}) });
}

/** The loads still in the ship stay there: one going down into the boat comes up again. */
function sendNoMore(world: World, r: Raid): void {
  const boat = boatVessel(world, r.boat), l = errandOf(world, r), p = l && partyOf(world, l.party);
  if (boat && l?.stage === "embarking" && p) { delete boat.officer; p.where = "ship"; delete p.boat; }
}

/** Down on the beach, they tell themselves off afresh: the boats are filled each time, and the odd few wait for the last trip. */
function fillBoats(world: World, r: Raid): void {
  const landed = r.loads!.filter((l) => l.landed && !l.off), most = tripCarries(world);
  let left = landed.reduce((n, l) => n + l.count, 0);
  // The last of them is the first off (the boat may be lying off for it already).
  for (const l of [...landed].reverse()) { l.count = partyOf(world, l.party)!.count = Math.min(most, left); left -= l.count; }
}

/** The boats going to and fro for a party of more than one load: the next in while they are landing, and the next off once they are down, or sent in to wait for them. */
function stepLoads(world: World, r: Raid, say: (type: string, significance: 0 | 1 | 2 | 3, data?: Record<string, unknown>) => void): void {
  const at = (l: RaidLoad) => partyOf(world, l.party)!, first = r.loads![0]!;
  for (const l of r.loads!) {
    const p = at(l);
    if (!l.landed && p.where === "ashore") {
      l.landed = true;
      if (l !== first && r.stage === "boats") seenLanding(world, r, say);
    }
    if (l.landed && !l.off && p.where === "boat") goesOff(r, l);
    // Called back before she was in: they come up the side again.
    if (!l.landed && p.where === "boat" && ropeOf(ours(world), r.boat) && !boatVessel(world, r.boat)?.officer) { p.where = "ship"; delete p.boat; }
  }
  if (!ropeOf(ours(world), r.boat) || boatVessel(world, r.boat)?.officer || world.landingsDue?.some((d) => d.boat === r.boat) || !first.landed) return;
  const landed = r.loads!.filter((l) => l.landed), waiting = r.loads!.filter((l) => !l.landed);
  const inward = r.stage === "boats" && !r.recalled && r.alarmAt === undefined;
  if (inward && waiting.length) {
    const next = waiting[0]!;
    if (sendToLand(world, "land", r.boat, next.party, r.plan.place, { wait: waiting.length === 1 }).ok) {
      say("RaidTrip", 2, { way: "in", ashore: landed.reduce((n, l) => n + l.count, 0), going: next.count, left: waiting.reduce((n, l) => n + l.count, 0) });
    }
    return;
  }
  const next = landed.filter((l) => !l.off).at(-1);
  if (!next || partyOf(world, next.party)!.place === "taken" || !sendToLand(world, "take-off", r.boat, next.party, r.plan.place).ok) return;
  const off = landed.filter((l) => l.off).reduce((n, l) => n + l.count, 0);
  if (off) say("RaidTrip", 2, { way: "off", off, left: landed.filter((l) => !l.off).reduce((n, l) => n + l.count, 0) });
}

/** The boats seen as they came in again, with the first of the party under the cliff: the alarm is given, and there is no more waiting. */
function seenLanding(world: World, r: Raid, say: (type: string, significance: 0 | 1 | 2 | 3, data?: Record<string, unknown>) => void): void {
  const b = batteryOf(world, r.plan.battery)!, royalists = r.loads!.reduce((n, l) => n + (l.landed ? l.royalists : 0), 0);
  if (!diceOf(world).chance(discoveryChance({ ...r.plan, royalists }, situation(world, r, b), false) * RAID.boatsSeen, "raid.boats-seen")) return;
  r.discovered = true;
  r.alarmAt ??= world.t;
  if (!b.alarm) raiseAlarm(world, b, "party");
  beat(world, r, "discovered");
  say("RaidDiscovered", 2);
}

/** The first of them ashore where a picket is (raid-warned.ts): seen, they are fired on, the alarm is given, and the picket falls back on the battery. */
function meetPicket(world: World, r: Raid, say: (type: string, significance: 0 | 1 | 2 | 3, data?: Record<string, unknown>) => void): void {
  const picket = world.raidGround?.warned?.picket;
  if (!picket || picket.place !== r.plan.place || r.picketMet || r.stage !== "boats" || r.recalled || r.picketPassed) return;
  const b = batteryOf(world, r.plan.battery)!, dice = diceOf(world);
  if (!dice.chance(picketSees(situation(world, r, b), !!r.loads?.[0]!.royalists), "raid.picket")) { r.picketPassed = true; return; }
  r.picketMet = true;
  r.discovered = true;
  r.alarmAt ??= world.t;
  if (!b.alarm) raiseAlarm(world, b, "party");
  beat(world, r, "discovered");
  // They fire as they go: the losses of men who carry a place against so many ready for them.
  fall(world, r, Math.min(ashoreNow(r, partyOf(world, r.party)!), poisson(dice, picket.men * RAID.ready * RAID.assaultLoss.won)));
  say("RaidDiscovered", 2, { picket: true, place: placeOf(world, picket.place)!.name });
}

/** Whether those landed may go up: every load ashore, or the alarm given and none on the water. */
function readyToClimb(world: World, r: Raid): boolean {
  if (r.loads!.every((l) => l.landed)) return true;
  if (r.alarmAt === undefined) return false;
  sendNoMore(world, r);
  return !r.loads!.some((l) => !l.landed && partyOf(world, l.party)!.where === "boat");
}

/** Recall the party: they give up what they are about and go down to the beach. */
export function recallRaid(world: World): boolean {
  const r = world.raid;
  if (!r || r.stage === "down" || r.stage === "beach" || r.stage === "over") return false;
  if (r.stage === "boats" && r.loads?.[0]!.landed) {
    // Some ashore and some not: those in the ship stay there, those on the water come back, and the boats bring off the rest.
    r.recalled = true;
    sendNoMore(world, r);
    waitThere(world, r, true);
    const boat = boatVessel(world, r.boat), o = boatOfficerOf(boat), l = o?.landing;
    if (boat && o && l?.how === "land" && !l.done) { delete o.landing; obeyRecall(world, boat, o, null); }
    r.stage = "beach";
    fillBoats(world, r);
    beat(world, r, "fell-back");
    return true;
  }
  if (r.stage === "boats") {
    // Not yet ashore (the T90 UAT): alongside still, she is stood down and they stay aboard; away, she is recalled.
    if (r.recalled) return false;
    r.recalled = true;
    const boat = world.ships.find((v) => v.id === r.boat), o = boatOfficerOf(boat), party = partyOf(world, r.party);
    if (boat && o?.landing?.stage === "embarking") {
      delete boat.officer;
      if (party) { party.where = "ship"; delete party.boat; }
    } else if (boat && o) {
      delete o.landing;
      obeyRecall(world, boat, o, null);
    }
    return true;
  }
  r.recalled = true;
  goDown(world, r, r.stage === "climbing" ? (world.t - (r.until - r.climbS!)) / r.climbS! : 1);
  return true;
}

/** Whether the ship's grape covers the beach: at quarters, the guns run out on the side bearing on it, within reach. */
export function coversBeach(world: World, at: { x: number; y: number }): boolean {
  const me = ours(world);
  if (!atQuarters(world, me) || Maths.hypot(at.x - me.ship.x, at.y - me.ship.y) > GRAPE_M) return false;
  const side = sideBearing(me.ship, at);
  const st = gunsOf(me);
  return !!side && (me.cls.armament ?? []).some((g) => g.side === side && st.state[g.id]?.want === "run-out" && !st.state[g.id]?.dismounted);
}

/** What the beats read of the world now. */
function situation(world: World, r: Raid, b: Battery): RaidSituation {
  const g = world.raidGround!, place = placeOf(world, r.plan.place)!, me = ours(world);
  const dark = lightNow(world) < DAYLIGHT_LUX;
  const troopsUp = r.alarmAt !== undefined && world.t >= r.alarmAt + marchFor(g, r.plan.place);
  return {
    climbS: g.climbS[r.plan.place]!, inArc: false, dark,
    moon: dark && skyLight(world.origin, momentOf(world)).moon.altitude > 0,
    guard: b.gunners - b.down + guardAdded(world, b) + (r.picketMet ? g.warned!.picket.men : 0) + (troopsUp ? g.troops : 0),
    alarmed: !!b.alarm, ...(awaited(g) ? { watchful: true } : {}), slackened: (b.slackUntil ?? 0) > world.t || b.silenced !== undefined,
    drawing: Maths.hypot(me.ship.x - b.x, me.ship.y - b.y) <= REACH && batterySees(world, b, me),
    ...(g.weary ? { weary: g.weary } : {}), marchS: marchFor(g, r.plan.place), covered: coversBeach(world, place), boatsS: 0,
  };
}

function beat(world: World, r: Raid, id: RaidBeat["beat"], lost?: number): void {
  r.beats.push({ beat: id, t: world.t, ...(lost ? { lost } : {}) });
}

function goDown(world: World, r: Raid, share: number): void {
  r.stage = "down";
  r.until = world.t + r.climbS! * RAID.down * Math.max(0.1, Math.min(1, share));
  beat(world, r, "fell-back");
}

/** Every man of the party killed, wounded or taken, at the battery or by the beach: the raid is over. */
function partyLost(world: World, r: Raid, party: { place?: string }, where: "battery" | "beach" | "boat", troops: boolean, say: (type: string, significance: 0 | 1 | 2 | 3, data?: Record<string, unknown>) => void): void {
  if (r.loads && restLost(world, r)) { r.lostAt = where; r.lostToTroops = troops; say("RaidPartyLost", 3, { where, part: true }); return; }
  r.lostAll = true;
  r.lostAt = where;
  r.lostToTroops = troops;
  r.stage = "over";
  party.place = "taken";
  beat(world, r, "off");
  say("RaidPartyLost", 3, { where });
}

/** Some of the loads off the beach already, and safe: only the rest are lost, and the raid goes on until the boats are home. False if none are. */
function restLost(world: World, r: Raid): boolean {
  const at = (l: RaidLoad) => partyOf(world, l.party)!;
  for (const l of r.loads!) {
    // In her when she was lost: going in, they are lost with those ashore; coming off, they are not off after all.
    if (!boatLost(world, r.boat) || at(l).where !== "boat") continue;
    l.landed = true;
    delete l.off;
    for (const f of r.fallen ?? []) if (f.off === l.party) delete f.off;
  }
  const safe = r.loads!.filter((l) => l.off), rest = r.loads!.filter((l) => l.landed && !l.off);
  if (!safe.length) return false;
  r.partLost = true;
  for (const l of rest) Object.assign(at(l), { where: "ashore", place: "taken" });
  // The boat on her way for them has nobody to fetch.
  const boat = boatVessel(world, r.boat), o = boatOfficerOf(boat);
  if (boat && o?.landing && rest.some((l) => l.party === o.landing!.party)) { delete o.landing; obeyRecall(world, boat, o, null); }
  return true;
}

/** One step of the raid. */
export function stepRaid(world: World): GameEvent[] {
  // A raid planned for a later hour: sent when it comes, once the boat is on the boat rope.
  const away: GameEvent[] = [];
  if (world.raidDue && world.t >= world.raidDue.at && !world.forecast && beginRaid(world, world.raidDue.plan)) {
    delete world.raidDue;
    const r0 = world.raid!, b0 = batteryOf(world, r0.plan.battery);
    away.push({ t: world.t, type: "RaidAway", significance: 2, data: { battery: r0.plan.battery, name: b0?.name ?? "the battery", boat: boatName(ours(world).cls, r0.boat) } });
  }
  const r = world.raid;
  if (!r || r.stage === "over" || world.forecast) return away;
  const b = batteryOf(world, r.plan.battery), party = partyOf(world, r.party);
  if (!b || !party) return [];
  const t = world.t, dice = diceOf(world), out: GameEvent[] = [...away];
  const say = (type: string, significance: 0 | 1 | 2 | 3, data: Record<string, unknown> = {}) => {
    const dark = lightNow(world) < DAYLIGHT_LUX;
    // The deck cannot see the party land or come down to the beach at night, and is not told: what it is not told
    // does not stop the game (the agent's UAT, 2026-12-19: "Your orders, sir?" twice in the night raid, nothing said).
    const unseen = dark && (type === "RaidLanded" || type === "RaidAtBeach" || type === "RaidTurnedBack");
    out.push({ t, type, significance: unseen ? 0 : significance, data: { battery: b.id, name: b.name, dark, ...data } });
  };
  const g = world.raidGround!;
  // The village hears the battery's guns (sooner than the work it would hear later).
  if (b.opened !== undefined && (r.alarmAt === undefined || b.opened < r.alarmAt)) r.alarmAt = b.opened;
  const troopsUp = r.alarmAt !== undefined && t >= r.alarmAt + marchFor(g, r.plan.place);

  if (r.loads) stepLoads(world, r, say);
  // Recalled before they landed: aboard again once the boat is back on the boat rope.
  if (r.stage === "boats" && r.recalled) {
    if (party.where !== "ship" && ropeOf(ours(world), r.boat) && !world.ships.find((v) => v.id === r.boat)?.officer) {
      party.where = "ship";
      delete party.boat;
    }
    if (party.where === "ship") {
      r.stage = "over";
      beat(world, r, "off");
      say("RaidReported", 2, { leader: r.plan.leader, taken: false, done: false, destroyed: false, lost: 0, discovered: false, recalled: true, landed: false, work: r.plan.work });
    }
    return out;
  }
  if (r.stage === "boats" && party.where === "ashore" && r.loads && !r.beats.length) {
    beat(world, r, "landed");
    say("RaidLanded", 2, { place: placeOf(world, r.plan.place)?.name ?? "the beach", ...(r.loads.length > 1 ? { waits: r.loads.slice(1).reduce((n, l) => n + l.count, 0) } : {}) });
  }
  if (party.where === "ashore") meetPicket(world, r, say);
  if (r.stage === "boats" && party.where === "ashore" && (!r.loads || readyToClimb(world, r))) {
    const sit = situation(world, r, b), plan = up(r);
    r.stage = "climbing";
    r.climbS = sit.climbS * (0.85 + 0.3 * dice.next());
    r.until = t + r.climbS;
    r.noise = dice.chance(noiseChance(plan, sit.dark, sit.weary), "raid.noise");
    if (!r.discovered && dice.chance(discoveryChance(plan, sit, r.noise), "raid.seen")) r.discoverAt = t + r.climbS * (0.3 + 0.6 * dice.next());
    party.place = b.id; // up the cliff, not on the beach: the boat waits for them there
    if (r.loads) { for (const l of r.loads) if (l.landed) partyOf(world, l.party)!.place = b.id; waitThere(world, r); }
    else {
      beat(world, r, "landed");
      say("RaidLanded", 2, { place: placeOf(world, r.plan.place)?.name ?? "the beach" });
    }
  }
  if (r.stage === "climbing" && r.discoverAt !== undefined && !r.discovered && t >= r.discoverAt) {
    r.discovered = true;
    r.alarmAt ??= t;
    if (!b.alarm) out.push(raiseAlarm(world, b, "party"));
    beat(world, r, "discovered");
    say("RaidDiscovered", 2);
  }
  // The soldiers of the village at the battery before them: a party that was told of them goes no farther (raid-warned.ts).
  if (r.stage === "climbing" && fallsBack(g) && troopsUp && tooMany(situation(world, r, b).guard, inSeamen(r, party))) {
    r.turnedBack = true;
    goDown(world, r, (t - (r.until - r.climbS!)) / r.climbS!);
    say("RaidTurnedBack", 2);
  }
  if (r.stage === "climbing" && t >= r.until) {
    const sit = situation(world, r, b);
    const ready = !!r.discovered || sit.alarmed;
    r.taken = dice.chance(assaultChance(up(r), sit, ready), "raid.assault");
    const fell = Math.min(ashoreNow(r, party) - (r.taken ? 1 : 0), poisson(dice, guardStrength(sit, ready) * (1 + (sit.weary ?? 0)) * (r.taken ? RAID.assaultLoss.won : fallsBack(g) ? RAID.assaultLoss.brokenOff : RAID.assaultLoss.lost)));
    fall(world, r, Math.max(0, fell));
    // Heard, the troops march from the assault: by day or against a ready guard always, and no die is drawn; by
    // night, a guard surprised, by half (batteries.md Decided here 12). Repulsed, they are heard going down.
    const heardP = assaultHeardChance(sit, ready);
    if (heardP >= 1 || !r.taken || dice.chance(heardP, "raid.heard")) r.alarmAt ??= t;
    r.stage = "assault";
    r.until = t + ASSAULT_S;
    beat(world, r, "assault", fell);
    say("RaidAssault", 2);
  } else if (r.stage === "assault" && t >= r.until) {
    if (r.taken) {
      r.stage = "work";
      r.until = t + RAID.spikeS;
      beat(world, r, "taken");
      say("RaidTaken", 2);
    } else if (ashoreNow(r, party) <= 0) {
      partyLost(world, r, party, "battery", troopsUp, say);
      return out;
    } else {
      beat(world, r, "repulsed");
      say("RaidRepulsed", 2);
      goDown(world, r, 1);
    }
  } else if (r.stage === "work") {
    if (!r.done && t >= r.until) {
      r.done = true;
      for (const gun of b.guns) if (gun.state === "served") gun.state = "spiked";
      b.silenced ??= t;
      beat(world, r, "spiked");
      if (r.plan.work === "destroy") {
        r.until = t + RAID.destroyS;
        // Unheard until now, the village hears the work halfway through: the carriages burning, the first gun burst.
        const work = t + RAID.destroyS * RAID.workHeard;
        if (r.alarmAt === undefined || work < r.alarmAt) r.alarmAt = work;
      } else goDown(world, r, 1);
    } else if (r.done && troopsUp) {
      goDown(world, r, 1); // the troops are up: the work is left as it stands
    } else if (r.done && t >= r.until) {
      r.destroyed = true;
      for (const gun of b.guns) if (gun.state !== "dismounted") gun.state = "burst";
      if (dice.chance(RAID.destroyDeath, "raid.blast")) fall(world, r, 1);
      beat(world, r, "destroyed");
      say("RaidExplosion", 2);
      goDown(world, r, 1);
    }
  } else if (r.stage === "down" && t >= r.until) {
    r.stage = "beach";
    party.place = r.plan.place;
    for (const l of r.loads ?? []) if (l.landed) partyOf(world, l.party)!.place = r.plan.place;
    if (r.loads) fillBoats(world, r);
    say("RaidAtBeach", 2);
  }
  // The boat lost on the rocks (NB15) with the party in her, or with them waiting for her on the beach: nobody comes
  // for them. Those in her are taken ashore or drowned; those on the beach are taken.
  const inBoat = r.loads ? r.loads.some((l) => partyOf(world, l.party)!.where === "boat") : party.where === "boat";
  if (!r.partLost && (inBoat || r.stage === "beach") && boatLost(world, r.boat)) {
    partyLost(world, r, party, inBoat ? "boat" : "beach", troopsUp, say);
    return out;
  }
  // The troops' fire on the party ashore, a quarter of it with the ship's grape on the beach. In the assault the
  // party is fighting the guard with the troops beside it: its losses are the assault's own.
  if (troopsUp && !r.partLost && party.where === "ashore" && r.stage !== "climbing" && r.stage !== "assault") {
    const place = placeOf(world, r.plan.place)!;
    r.covered = coversBeach(world, place);
    const hit = poisson(dice, (RAID.troopFire / 60) * DT * (r.covered ? RAID.covered : 1) * boatsFire(world, r, out));
    fall(world, r, Math.min(ashoreNow(r, party), hit));
    if (ashoreNow(r, party) <= 0) {
      // None left to come off (the T90 UAT: 191 lost of 40): the party is taken, and the boat waits for nobody.
      partyLost(world, r, party, "beach", true, say);
      return out;
    }
    if (!r.troopsTold) { r.troopsTold = true; beat(world, r, "troops"); say("RaidTroops", 2); }
  }
  if (r.stage !== "boats" && (r.loads ? r.loads.every((l) => home(world, r, l)) : party.where === "ship")) {
    r.stage = "over";
    beat(world, r, "off");
    say("RaidReported", 2, { leader: r.plan.leader, taken: !!r.taken, done: !!r.done, destroyed: !!r.destroyed, lost: r.lost, discovered: !!r.discovered, recalled: !!r.recalled, work: r.plan.work, ...(r.turnedBack ? { turnedBack: true, ...(r.picketMet ? { picket: true } : {}) } : {}), ...(r.boatGuns ? { boatGuns: r.boatGuns.carronade ? "carronade" : "swivels" } : {}), ...(r.loads ? royalistsTold(world) : {}) });
  }
  return out;
}

/** Nothing more to be waited for of a load: back in the ship, never out of her, or lost ashore; and the boat bringing them home, or lost. */
function home(world: World, r: Raid, l: RaidLoad): boolean {
  const p = partyOf(world, l.party)!;
  return p.where === "ship" || (!!r.partLost && (p.place === "taken" || boatLost(world, r.boat)));
}

/** The party that went up: the plan, with those of the royalists who were landed. */
const up = (r: Raid): RaidPlan => (r.loads ? { ...r.plan, royalists: r.loads.reduce((n, l) => n + (l.landed ? l.royalists : 0), 0) } : r.plan);

/** What the leader's report has besides, with royalists in the party: whose the losses were, how many were left, and their dead. */
function royalistsTold(world: World): Record<string, unknown> {
  const { killed, wounded, missing, lost, dead } = raidResult(world)!, theirs = lost.royalists!, led = lost.officers[0]?.fate;
  return { royalists: { killed: theirs.killed, wounded: theirs.wounded, taken: theirs.taken }, own: { killed: killed - theirs.killed, wounded: wounded - theirs.wounded, taken: missing - theirs.taken }, ...(dead ? { dead } : {}), ...(world.raidGround?.unled ? { unled: true } : {}), ...(led === "killed" || led === "taken" ? { led } : {}) };
}
