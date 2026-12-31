/**
 * The raid on a battery, pure (docs/design/batteries.md, model 8; BA7): the captain's plan, the flaws his officers
 * see in it, and the beats ashore as rolls on the raid's own dice, each with its modifiers. The raid in the world
 * (BA8) reads the situation from the world at each beat's time; here it is given whole, so the odds can be tried over
 * many seeds. Every figure is an ESTIMATE, set so that Smith's thirty-odd men taking Erquy's battery by day, quiet,
 * succeed in most raids.
 */
import { poisson, type Rng } from "../core/rng.ts";

export type RaidLeader = "first-lieutenant" | "second-lieutenant" | "sergeant";
export type RaidWork = "spike" | "destroy";

export interface RaidPlan {
  battery: string;
  leader: RaidLeader;
  men: number;
  /** The marines lent who go with them (0 if none). */
  marines: number;
  /** Royalist soldiers who go with them (the-royalists.md, R4); absent or 0, none. One is worth `ROYALIST` seamen ashore. */
  royalists?: number;
  boats: string[];
  /** The ShorePlace landed at. */
  place: string;
  work: RaidWork;
  /** The carronade goes in the launch's bow (boat-guns.ts). */
  carronade?: true;
  /** Game time to land at; now if absent. */
  at?: number;
}

/** What the beats read of the world. */
export interface RaidSituation {
  /** The climb from the place landed at to the battery (s). */
  climbS: number;
  /** The place landed at lies in a gun's arc. */
  inArc: boolean;
  dark: boolean;
  /** The moon up (only matters in the dark). */
  moon: boolean;
  /** The battery's men. */
  guard: number;
  alarmed: boolean;
  /** A coast that was warned, or that is sitting up for her: the guard keeps awake, and looks for a party as an alarmed one does; but it has seen nobody yet. */
  watchful?: boolean;
  /** How weary the party is, from a half to one (week-reckless.ts); absent, when it is not. */
  weary?: number;
  /** Driven from its guns by the ship's fire. */
  slackened: boolean;
  /** The ship standing in to draw the battery's eyes. */
  drawing: boolean;
  /** The troops' march from the village once alarmed (s). */
  marchS: number;
  /** The ship's guns bear on the beach within grape range. */
  covered: boolean;
  /** The boats' pull in (s). */
  boatsS: number;
  /** The trips the boats must make to land them all, where royalists make them more than a boatload; 1 if absent. */
  trips?: number;
}

export type BeatId = "landed" | "noise" | "discovered" | "climbed" | "assault" | "repulsed" | "taken" | "work" | "spiked" | "destroyed" | "troops" | "fell-back" | "off";

export interface RaidBeat {
  beat: BeatId;
  /** Seconds after the boats left the ship. */
  t: number;
  /** Men lost in this beat. */
  lost?: number;
}

export interface RaidOutcome {
  beats: RaidBeat[];
  discovered: boolean;
  taken: boolean;
  /** The guns spiked (a party sent to destroy them spikes them first), and destroyed. */
  done: boolean;
  destroyed: boolean;
  /** Men killed and wounded. */
  lost: number;
}

/** A noise on the climb (a fall, a musket dropped): more by night. */
const NOISE = { day: 0.1, night: 0.15 };
/** The chance of discovery on the climb by the guard's watch, and what moves it. */
const SEEN = { quiet: 0.3, alarmed: 0.6, dark: 0.4, moon: 1.6, drawing: 0.5, noise: 2 };
/** Spiking the guns, and then destroying them (more than spiking). */
const SPIKE_S = 5 * 60, DESTROY_S = 35 * 60, DESTROY_DEATH = 0.1;
const LEADS: Record<RaidLeader, number> = { "first-lieutenant": 1.2, "second-lieutenant": 1, sergeant: 1.1 };
const MARINE = 1.3;
/**
 * A royalist soldier in the assault, in seamen. One was reckoned as a seaman while seventy went in, fifty of them; three boats hold fifty-seven, and the user would have those worth as much
 * (2026-12-30: "The raids are scaled to make them about the same difficulty as now when faced with 57 soldiers"). Ten of ours and forty-seven of theirs come to it at 1.3, which is a marine's worth.
 */
export const ROYALIST = 1.3;
/** The guard's strength for each man: ready, or surprised; less when driven from its guns. */
const GUARD = { ready: 1.5, surprised: 0.7, slackened: 0.6 };
/** Losses in the assault: a share of the guard's strength, won or lost. */
const ASSAULT_LOSS = { won: 0.1, lost: 0.3, /** Beaten off by a guard that they knew to be doubled: they fall back at the first fire, and do not fight it out at the bank (raid-warned.ts). */ brokenOff: 0.1 };
/** The troops' fire on the party within reach, men for each minute; a quarter with the ship's grape on the beach. */
const TROOP_FIRE = 0.6, COVERED = 0.25;
/** The way down to the boats, against the climb up. */
const DOWN = 0.4;
/**
 * Whether the village hears the assault (the T85 night tuning, batteries.md Decided here 12). By day it is seen; a guard
 * ready for them fires. By night a guard surprised and rushed with the bayonet, the muskets unprimed as cutting-out
 * parties went in, is heard by half the time. Unheard, the village learns of it from the work: the carriages burning
 * and the first gun burst, halfway through destroying them.
 */
const HEARD_NIGHT = 0.5, WORK_HEARD = 0.5;
/**
 * Each further trip of the boats, with the first of the party waiting under the cliff: the chance it is seen, against the chance of the climb (ESTIMATE:
 * the climb's own reckoning takes in one trip of the boats and the way up, and this is the one without the other).
 */
const BOATS_SEEN = 0.5;

/** The figures the raid in the world (raid-ashore.ts) shares with `rollRaid`. */
export const RAID = {
  noise: NOISE, spikeS: SPIKE_S, destroyS: DESTROY_S, destroyDeath: DESTROY_DEATH, down: DOWN,
  troopFire: TROOP_FIRE, covered: COVERED, assaultLoss: ASSAULT_LOSS, ready: GUARD.ready, workHeard: WORK_HEARD, boatsSeen: BOATS_SEEN,
} as const;

/** The chance the village hears the assault: always by day or against a guard ready for them; by night, surprised, half. */
export function assaultHeardChance(sit: RaidSituation, ready: boolean): number {
  return ready || !sit.dark ? 1 : HEARD_NIGHT;
}

/** The guard's strength in the assault: its men, ready or surprised, fewer if driven from its guns. */
export function guardStrength(sit: RaidSituation, ready: boolean): number {
  return sit.guard * (ready ? GUARD.ready : GUARD.surprised) * (sit.slackened ? GUARD.slackened : 1);
}

/** All who go. */
export const partySize = (plan: Pick<RaidPlan, "men" | "marines" | "royalists">): number => plan.men + plan.marines + (plan.royalists ?? 0);

/** Near enough to a landing place to send the party from (m): a boat's pull of under an hour (ESTIMATE). */
export const PULL_MOST = 3 * 1852;
/**
 * Of ours who go with royalists enough (ESTIMATE: the officer who leads, and nine to carry the powder and the tools, lay it, and spike the guns: a gunner's mate and
 * eight). The marines stay in the ship then: they are for the fighting, and the royalists are soldiers. With the ten who stay in the boats these are twenty of the twenty-five whom the oars and the
 * tillers want, and five of the royalists pull (all-her-boats.md, "The raid").
 */
export const OURS_WITH_THEM = 10;
/** The most royalists who go in: with those ten, as many as the launch, the cutter and the jolly boat hold in one trip (the user, 2026-12-30: "57 in one trip, but more royalists make up the total group and fewer sailors"). */
export const MOST_ROYALISTS = 47;
/** How many of the lent marines go, where so many of ours do: those there is room for beside the ten. */
export const marinesAmong = (lent: number, ours: number): number => Math.max(0, Math.min(lent, ours - OURS_WITH_THEM));

/** Men who have had no sleep: how much oftener they are heard on the climb, and how much less they are worth at the bank (ESTIMATES); and they lose as many men again for it. */
const WEARY = { noise: 0.5, fights: 0.5 };
/** A noise on the climb. Royalists are of the country and lead the way up by paths they know: with them nobody falls. */
export const noiseChance = (plan: RaidPlan, dark: boolean, weary = 0): number => (plan.royalists ? 0 : dark ? NOISE.night : NOISE.day) + WEARY.noise * weary;

/** The share of the climb on which the party can be seen. In the dark a sentry who challenges the royalists is answered in his own language, so that only ours are to be known for strangers. */
export function discoveryChance(plan: RaidPlan, sit: RaidSituation, noise: boolean): number {
  let p = sit.alarmed || sit.watchful ? SEEN.alarmed : SEEN.quiet;
  if (sit.dark) p *= SEEN.dark * (sit.moon ? SEEN.moon : 1);
  if (sit.drawing) p *= SEEN.drawing;
  if (noise) p *= SEEN.noise;
  p *= Math.sqrt((sit.dark && plan.royalists ? plan.men + plan.marines : partySize(plan)) / 30);
  return Math.min(0.95, Math.max(0.02, p));
}

/** The chance the party carries the battery. */
export function assaultChance(plan: RaidPlan, sit: RaidSituation, ready: boolean): number {
  const ours = (plan.men + (plan.royalists ?? 0) * ROYALIST) * LEADS[plan.leader] + plan.marines * MARINE, fights = ours * (1 - WEARY.fights * (sit.weary ?? 0));
  return 1 / (1 + (guardStrength(sit, ready) / fights) ** 2);
}

/** The raid's beats rolled on its dice (`rng`, the raid's own). */
export function rollRaid(plan: RaidPlan, sit: RaidSituation, rng: Rng): RaidOutcome {
  const beats: RaidBeat[] = [];
  let t = sit.boatsS, lost = 0;
  beats.push({ beat: "landed", t });
  const noise = rng.chance(noiseChance(plan, sit.dark, sit.weary), "raid.noise");
  const climb = sit.climbS * (0.85 + 0.3 * rng.next());
  if (noise) beats.push({ beat: "noise", t: t + climb * rng.next() });
  const discovered = rng.chance(discoveryChance(plan, sit, noise), "raid.seen");
  // Discovered, the alarm goes to the village as he is seen; else when the assault's firing is heard.
  let alarmAt = discovered ? t + climb * (0.3 + 0.6 * rng.next()) : Infinity;
  if (discovered) beats.push({ beat: "discovered", t: alarmAt });
  t += climb;
  beats.push({ beat: "climbed", t });
  beats.push({ beat: "assault", t });
  const ready = discovered || sit.alarmed;
  const taken = rng.chance(assaultChance(plan, sit, ready), "raid.assault");
  const fell = poisson(rng, guardStrength(sit, ready) * (1 + (sit.weary ?? 0)) * (taken ? ASSAULT_LOSS.won : ASSAULT_LOSS.lost));
  // Heard, the troops march from the assault; by day and against a ready guard always, and no die is drawn.
  const heardP = assaultHeardChance(sit, ready);
  if (heardP >= 1 || rng.chance(heardP, "raid.heard")) alarmAt = Math.min(alarmAt, t);
  lost += fell;
  t += 3 * 60;
  beats.push({ beat: taken ? "taken" : "repulsed", t, lost: fell });
  // Repulsed and unheard, the village hears them going down: the alarm at the repulse.
  if (!taken) alarmAt = Math.min(alarmAt, t);
  let troops = alarmAt + sit.marchS;
  let done = false, destroyed = false;
  if (taken) {
    beats.push({ beat: "work", t });
    t += SPIKE_S;
    done = true;
    beats.push({ beat: "spiked", t });
    // To destroy them: burst each, burn the carriages, blow the magazine; left as it stands if the troops come up first.
    if (plan.work === "destroy") {
      // Unheard until now, the village hears the work halfway through.
      alarmAt = Math.min(alarmAt, t + DESTROY_S * WORK_HEARD);
      troops = alarmAt + sit.marchS;
      if (troops < t + DESTROY_S) t = Math.max(t, troops);
      else {
        t += DESTROY_S;
        destroyed = true;
        if (rng.chance(DESTROY_DEATH, "raid.blast")) lost += 1;
        beats.push({ beat: "destroyed", t });
      }
    }
  }
  // Down to the boats, and off: under the troops' fire for the time they are in reach.
  const down = sit.climbS * DOWN;
  const off = t + down + 2 * 60;
  if (troops < off) {
    const minutes = (off - Math.max(troops, t)) / 60;
    const hit = poisson(rng, minutes * TROOP_FIRE * (sit.covered ? COVERED : 1));
    lost += hit;
    beats.push({ beat: "troops", t: Math.max(troops, t), lost: hit });
  }
  beats.push({ beat: "fell-back", t: t + down });
  beats.push({ beat: "off", t: off });
  beats.sort((a, b) => a.t - b.t);
  return { beats, discovered, taken, done, destroyed, lost };
}

export type FlawId = "too-few" | "long-climb" | "boats-in-arc" | "daylight" | "moon" | "guns-short" | "trips";
/** Who sees each flaw. */
const SEES: Record<FlawId, "first-lieutenant" | "second-lieutenant" | "master"> = {
  "too-few": "first-lieutenant", "long-climb": "second-lieutenant", "boats-in-arc": "master", daylight: "master", moon: "master", "guns-short": "master", trips: "master",
};
/** An officer whose regard for the captain is below this keeps his doubts to himself. */
export const SPEAKS_ABOVE = -2;

/** The flaws in the plan as it stands, each said by the officer who sees it, if he thinks well enough of his captain. */
export function flawsIn(plan: RaidPlan, sit: RaidSituation, regard: Partial<Record<string, number>>): { who: string; flaw: FlawId }[] {
  const seen: FlawId[] = [];
  if (partySize(plan) < sit.guard * 1.2) seen.push("too-few");
  if (sit.climbS >= 20 * 60 && sit.marchS <= 30 * 60) seen.push("long-climb");
  if (sit.inArc) seen.push("boats-in-arc");
  if ((sit.trips ?? 1) > 1) seen.push("trips");
  if (!sit.dark) seen.push("daylight");
  else if (sit.moon) seen.push("moon");
  if (plan.leader === "first-lieutenant") seen.push("guns-short");
  return seen.filter((f) => (regard[SEES[f]] ?? 0) >= SPEAKS_ABOVE).map((flaw) => ({ who: SEES[flaw], flaw }));
}
