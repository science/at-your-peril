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
 * - **Recalled** (`recallRaid`), they give up what they are about and go down to the beach.
 * - **Back aboard:** the leader's report (`RaidReported`).
 *
 * The troops are alarmed by discovery, by the assault, or by the battery opening fire (the village hears its guns):
 * standing in under French colours draws its eyes without that.
 */
import { boatName } from "./boats.ts";
import { KILLED_SHARE } from "./damage.ts";
import { boatOfficerOf, obeyRecall } from "./boat-officer.ts";
import { boatLost } from "./boat-lost.ts";
import { Rng, poisson } from "../core/rng.ts";
import { DAYLIGHT_LUX, skyLight } from "../weather/light.ts";
import { batteryOf, type Battery } from "./battery.ts";
import { batterySees, raiseAlarm, REACH } from "./battery-commander.ts";
import { lightNow, momentOf } from "./clarity.ts";
import { gunsOf } from "./guns.ts";
import { partyOf, placeOf, sendToLand } from "./landing.ts";
import { atQuarters } from "./quarters.ts";
import { assaultChance, assaultHeardChance, discoveryChance, guardStrength, RAID, type RaidBeat, type RaidPlan, type RaidSituation } from "./raid.ts";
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
  /** Marines lent, who go with the party, and their sergeant may lead it. */
  marines?: number;
  /** Their sergeant was lost on an earlier raid: he cannot lead. */
  sergeantLost?: true;
  /** The officers' regard for the captain, from the career: those below -2 keep their doubts to themselves. */
  regard?: Partial<Record<string, number>>;
}

export type RaidStage = "boats" | "climbing" | "assault" | "work" | "down" | "beach" | "over";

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
  fallen?: { who: "officer" | "marine" | "seaman"; u: number }[];
  beats: RaidBeat[];
  recalled?: boolean;
  troopsTold?: boolean;
  /** The ship's grape on the beach when it was last read. */
  covered?: boolean;
  /** Every man of the party killed, wounded or taken ashore: none came off. */
  lostAll?: boolean;
  /** Where they were lost: storming the battery, waiting by the beach, or in the boat lost on the rocks. */
  lostAt?: "battery" | "beach" | "boat";
  /** Whether the troops of the district were up when they were. */
  lostToTroops?: boolean;
}

/** The fates of a raid's people (J6, finding 3): the officers by role, and the marines and seamen by number. */
export interface RaidLoss {
  officers: { role: string; name?: string; fate: "killed" | "wounded" | "taken" }[];
  marines: { killed: number; wounded: number; taken: number };
  seamen: { killed: number; wounded: number; taken: number };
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
  /** The raid was seen (T88's attention): the party discovered, the troops alarmed, or a battery alarmed by it. */
  seen: boolean;
}

/**
 * An officer leading is this much likelier to be hit than a man beside him (ESTIMATE: the period's officers fell out of
 * all proportion to their numbers, being in front and in plain sight).
 */
const OFFICER_EXPOSURE = 2;

/** The party at the start, by kind: the leader (an officer, or the sergeant among the marines), marines, seamen. */
function partyKinds(r: Raid): { officer: number; marine: number; seaman: number } {
  const led = r.plan.leader === "sergeant" ? "marine" : "seaman";
  const officer = (led === "marine" ? r.plan.marines : r.plan.men) > 0 ? 1 : 0;
  return { officer, marine: r.plan.marines - (led === "marine" ? officer : 0), seaman: r.plan.men - (led === "seaman" ? officer : 0) };
}

/** The raid's own dice for who falls (J6, finding 3), apart from its beats', so that no beat's draw is moved. */
function lossDice(world: World): Rng {
  world.umpires ??= {};
  return (world.umpires["raid:losses"] ??= new Rng(seedFor(world.rng, "raid:losses")));
}

/** `n` more of the party fall: each drawn, by share of those standing, the officer weighted by his exposure. */
function fall(world: World, r: Raid, n: number): void {
  if (n <= 0) return;
  const dice = lossDice(world), fallen = (r.fallen ??= []);
  for (let i = 0; i < n; i++) {
    const start = partyKinds(r), down = (k: "officer" | "marine" | "seaman") => fallen.filter((f) => f.who === k).length;
    const standing = { officer: start.officer - down("officer"), marine: start.marine - down("marine"), seaman: start.seaman - down("seaman") };
    const weights = [standing.officer * OFFICER_EXPOSURE, standing.marine, standing.seaman], total = weights[0]! + weights[1]! + weights[2]!;
    if (total <= 0) break;
    let x = dice.next() * total;
    const who = (["officer", "marine", "seaman"] as const).find((_, k) => (x -= weights[k]!) < 0) ?? "seaman";
    fallen.push({ who, u: dice.next() });
  }
  r.lost += n;
}

/**
 * Who was lost, by kind: of those who fell, the `killed` lowest by their draw are the killed, the rest wounded, or,
 * the party left ashore, taken; and those still standing ashore when it was left are taken.
 */
function lossOf(world: World, r: Raid, killed: number, leftAshore: boolean): RaidLoss {
  const start = partyKinds(r), fallen = r.fallen ?? [];
  const order = fallen.map((f, i) => ({ ...f, i })).sort((a, b) => a.u - b.u || a.i - b.i);
  const dead = new Set(order.slice(0, killed).map((f) => f.i));
  const out: RaidLoss = { officers: [], marines: { killed: 0, wounded: 0, taken: 0 }, seamen: { killed: 0, wounded: 0, taken: 0 } };
  const role = r.plan.leader, name = world.people?.find((p) => p.role === role)?.name;
  const officer = (fate: "killed" | "wounded" | "taken") => out.officers.push({ role, ...(name ? { name } : {}), fate });
  fallen.forEach((f, i) => {
    const fate = dead.has(i) ? "killed" : r.lostAll ? "taken" : "wounded";
    if (f.who === "officer") officer(fate);
    else out[f.who === "marine" ? "marines" : "seamen"][fate]++;
  });
  // The fallen beyond the drawn (a raid begun before they were kept): counted among the seamen.
  const extra = Math.max(0, r.lost - fallen.length), extraKilled = Math.max(0, killed - dead.size);
  out.seamen.killed += Math.min(extra, extraKilled);
  out.seamen[r.lostAll ? "taken" : "wounded"] += extra - Math.min(extra, extraKilled);
  if (leftAshore) {
    const down = (k: "officer" | "marine" | "seaman") => fallen.filter((f) => f.who === k).length;
    if (start.officer - down("officer") > 0) officer("taken");
    out.marines.taken += Math.max(0, start.marine - down("marine"));
    out.seamen.taken += Math.max(0, start.seaman - down("seaman") - extra);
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
  if (r.lostAll) return { battery: r.plan.battery, state, ...(state === "spiked" && spiked !== undefined ? { spikedUntil: spiked + SPIKE_HOLDS_S } : {}), killed, wounded: 0, missing: (party?.count ?? r.lost) - killed, boatsLost: 0, lost: lossOf(world, r, killed, true), seen };
  const missing = r.stage !== "over" && party && party.where !== "ship" ? Math.max(0, party.count - r.lost) : 0;
  return { battery: r.plan.battery, state, ...(state === "spiked" && spiked !== undefined ? { spikedUntil: spiked + SPIKE_HOLDS_S } : {}), killed, wounded: r.lost - killed, missing, boatsLost: 0, lost: lossOf(world, r, killed, missing > 0), seen };
}

/** A level that ends with the raid (the raid level): its battery, and how it ended once it has. */
export interface RaidLevel { battery: string; ended?: "back" | "lost" | "burnt" | "left" }
/** Farther than this from the battery with no party out, she has left the bay (m). */
const LEFT_M = 6 * 1852;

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
  const idle = nobodySent(world);
  const how = me.burnt !== undefined ? "burnt" : r?.stage === "over" ? (r.lostAll ? "lost" : "back") : idle && b && Math.hypot(me.ship.x - b.x, me.ship.y - b.y) > LEFT_M ? "left" : null;
  if (!how) return [];
  l.ended = how;
  return [{ t: world.t, type: "RaidEnded", significance: 3, data: { how, battery: l.battery, name: b?.name ?? l.battery } }];
}

/** The party's id, and its name. */
export const RAIDERS = "raiders";
export const RAIDERS_NAME = "the raiding party";

/** The raid's own boat: the first cutter, standing for the cutter and the launch together (batteries.md, "Which boats"). */
export const RAID_BOAT = "first-cutter";

/**
 * The armed men a boat carries besides her crew. The raid's own boat, the cutter with the launch in company, forty
 * (batteries.md, "Which boats"). The launch is a real boat now (T75 A8b), but the party still goes in one: the cutter
 * or the launch, whichever is sent, carries for both (Decided here 14) until the landing in two boats is built. Any
 * other boat by her length (ESTIMATE: two for each foot over eleven, the design's twenty for a 21-ft cutter alone):
 * the brig-sloop's 18-ft second cutter 14, her 16-ft jolly boat 10.
 */
export function boatCarries(world: World, boatId: string): number {
  const spec = ours(world).cls.boats?.find((x) => x.id === boatId);
  if (boatId === RAID_BOAT || spec?.heavy) return 40;
  return spec ? Math.max(0, Math.round(2 * (spec.lengthFt - 11))) : 40;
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
  const boat = ours(world).boatRope?.vessel ?? plan.boats[0];
  if (!boat || !world.raidGround?.climbS[plan.place]) return null;
  const carries = boatCarries(world, boat);
  plan = { ...plan, boats: [boat], men: Math.max(0, Math.min(plan.men, carries - plan.marines)) };
  (world.shoreParties ??= []).push({ id: RAIDERS, name: RAIDERS_NAME, count: plan.men + plan.marines, kind: "armed", where: "ship" });
  // The boat lands them and lies off until they come down again (NB11), then brings them off.
  const sent = sendToLand(world, "land", boat, RAIDERS, plan.place, { wait: true });
  if (!sent.ok) { world.shoreParties = world.shoreParties.filter((p) => p.id !== RAIDERS); return null; }
  world.raid = { plan, party: RAIDERS, boat, stage: "boats", until: Infinity, lost: 0, beats: [] };
  return world.raid;
}

/** Recall the party: they give up what they are about and go down to the beach. */
export function recallRaid(world: World): boolean {
  const r = world.raid;
  if (!r || r.stage === "down" || r.stage === "beach" || r.stage === "over") return false;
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
  if (!atQuarters(world, me) || Math.hypot(at.x - me.ship.x, at.y - me.ship.y) > GRAPE_M) return false;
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
    guard: b.gunners - b.down + (troopsUp ? g.troops : 0),
    alarmed: !!b.alarm, slackened: (b.slackUntil ?? 0) > world.t || b.silenced !== undefined,
    drawing: Math.hypot(me.ship.x - b.x, me.ship.y - b.y) <= REACH && batterySees(world, b, me),
    marchS: marchFor(g, r.plan.place), covered: coversBeach(world, place), boatsS: 0,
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

/** One step of the raid. */
/** Every man of the party killed, wounded or taken, at the battery or by the beach: the raid is over. */
function partyLost(world: World, r: Raid, party: { place?: string }, where: "battery" | "beach" | "boat", troops: boolean, say: (type: string, significance: 0 | 1 | 2 | 3, data?: Record<string, unknown>) => void): void {
  r.lostAll = true;
  r.lostAt = where;
  r.lostToTroops = troops;
  r.stage = "over";
  party.place = "taken";
  beat(world, r, "off");
  say("RaidPartyLost", 3, { where });
}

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
    const unseen = dark && (type === "RaidLanded" || type === "RaidAtBeach");
    out.push({ t, type, significance: unseen ? 0 : significance, data: { battery: b.id, name: b.name, dark, ...data } });
  };
  const g = world.raidGround!;
  // The village hears the battery's guns (sooner than the work it would hear later).
  if (b.opened !== undefined && (r.alarmAt === undefined || b.opened < r.alarmAt)) r.alarmAt = b.opened;
  const troopsUp = r.alarmAt !== undefined && t >= r.alarmAt + marchFor(g, r.plan.place);

  // Recalled before they landed: aboard again once the boat is back on the boat rope.
  if (r.stage === "boats" && r.recalled) {
    if (party.where !== "ship" && ours(world).boatRope?.vessel === r.boat && !world.ships.find((v) => v.id === r.boat)?.officer) {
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
  if (r.stage === "boats" && party.where === "ashore") {
    const sit = situation(world, r, b);
    r.stage = "climbing";
    r.climbS = sit.climbS * (0.85 + 0.3 * dice.next());
    r.until = t + r.climbS;
    r.noise = dice.chance(sit.dark ? RAID.noise.night : RAID.noise.day, "raid.noise");
    if (dice.chance(discoveryChance(r.plan, sit, r.noise), "raid.seen")) r.discoverAt = t + r.climbS * (0.3 + 0.6 * dice.next());
    party.place = b.id; // up the cliff, not on the beach: the boat waits for them there
    beat(world, r, "landed");
    say("RaidLanded", 2, { place: placeOf(world, r.plan.place)?.name ?? "the beach" });
  }
  if (r.stage === "climbing" && r.discoverAt !== undefined && !r.discovered && t >= r.discoverAt) {
    r.discovered = true;
    r.alarmAt ??= t;
    if (!b.alarm) out.push(raiseAlarm(world, b, "party"));
    beat(world, r, "discovered");
    say("RaidDiscovered", 2);
  }
  if (r.stage === "climbing" && t >= r.until) {
    const sit = situation(world, r, b);
    const ready = !!r.discovered || sit.alarmed;
    r.taken = dice.chance(assaultChance(r.plan, sit, ready), "raid.assault");
    const fell = Math.min(party.count - (r.taken ? 1 : 0) - r.lost, poisson(dice, guardStrength(sit, ready) * (r.taken ? RAID.assaultLoss.won : RAID.assaultLoss.lost)));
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
    } else if (r.lost >= party.count) {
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
    say("RaidAtBeach", 2);
  }
  // The boat lost on the rocks (NB15) with the party in her, or with them waiting for her on the beach: nobody comes
  // for them. Those in her are taken ashore or drowned; those on the beach are taken.
  if ((party.where === "boat" || r.stage === "beach") && boatLost(world, r.boat)) {
    partyLost(world, r, party, party.where === "boat" ? "boat" : "beach", troopsUp, say);
    return out;
  }
  // The troops' fire on the party ashore, a quarter of it with the ship's grape on the beach. In the assault the
  // party is fighting the guard with the troops beside it: its losses are the assault's own.
  if (troopsUp && party.where === "ashore" && r.stage !== "climbing" && r.stage !== "assault") {
    const place = placeOf(world, r.plan.place)!;
    r.covered = coversBeach(world, place);
    const hit = poisson(dice, (RAID.troopFire / 60) * DT * (r.covered ? RAID.covered : 1));
    fall(world, r, Math.min(party.count, r.lost + hit) - r.lost);
    if (r.lost >= party.count) {
      // None left to come off (the T90 UAT: 191 lost of 40): the party is taken, and the boat waits for nobody.
      partyLost(world, r, party, "beach", true, say);
      return out;
    }
    if (!r.troopsTold) { r.troopsTold = true; beat(world, r, "troops"); say("RaidTroops", 2); }
  }
  if (r.stage !== "boats" && party.where === "ship") {
    r.stage = "over";
    beat(world, r, "off");
    say("RaidReported", 2, { leader: r.plan.leader, taken: !!r.taken, done: !!r.done, destroyed: !!r.destroyed, lost: r.lost, discovered: !!r.discovered, recalled: !!r.recalled, work: r.plan.work });
  }
  return out;
}
