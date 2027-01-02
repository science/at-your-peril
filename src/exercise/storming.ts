/**
 * A battery taken by night from the land side, by a raid that is left to chance (docs/design/the-council.md, "The raid left to chance"): every battery of the bay but Erquy's, which can be played. What is so on the night, what each
 * thing that the captain settles does to the odds, and what comes of it. As with a vessel cut out (cutting-out.ts), the dice are thrown before he settles anything, so that one night answers every plan; and the scene (storming-words.ts)
 * asks this table what comes next, and has no reckoning of its own.
 *
 * It turns on other things than the boats do: where the party lands and how far it walks, what the tide has done to the boats by the time that it is back, who was left to mind them, and how long is spent upon the guns.
 * The figures are ESTIMATES, set by the raids in docs/references/particular-service.md, 4, and not to make him win. Small parties by night mostly carried small batteries and lost few (Doëlan 1806, 24 men, no loss; the *Drake*'s thirty in
 * 1804, one killed and two wounded); but those are the raids that were gazetted, so they are carried less often here. Where they were seen the cost was a man in five (Erquy, March 1796, by day). What went wrong was
 * the coming off (Saint-Cast 1758; Cochrane's party in 1808, followed to the boats by cavalry) and the finding of the way (La Roberie's people, 1795).
 */
import { moonPhase, skyPlace } from "../core/sky.ts";
import type { Rng } from "../core/rng.ts";
import { place } from "../coast/places.ts";
import { between, costOf, highWater, waterAt, type Leader, type Water } from "./cutting-out.ts";
import { shareLost, type LostMen } from "./lost-men.ts";
import { helpOf, LANDED, marinesLanded, PARTY_FULL, partyOf } from "./royalists.ts";
import { BATTERY_PLACES } from "./week-bay.ts";
import { dayEpoch, type DayWeather } from "./week.ts";
import { fireLeft, GUN_SEATS } from "../ship/boat-guns.ts";

/** Which of the two landing places; when they land; how many are left with the boats; what is done to the guns; and what the captain does himself when he sees something from the ship. */
export interface RaidPlan { beach: Landing; hour: LandingHour; stay: "few" | "many"; work: "spike" | "burst"; then: "wait" | "signal" | "more" | "light"; /** The launch has her carronade in the bow, in the room of eight men (T292). Absent, it stays in the ship. */ gun?: "bow"; /** At the jetty: a boat is sent in first to look at it, and when he has heard what was seen there he goes on, or has them landed on the strand instead, or calls them back to the ship. Absent, they go straight in. */ look?: "on" | "strand" | "off" }
/** Where they land: two places at every battery, and at Saint-Quay the fishermen's jetty as well, if it has been arranged for (week-jetty.ts; T290, WP7). */
export type Landing = "near" | "far" | "jetty";
export type LandingHour = "early" | "midnight" | "late";
/** On a clock of thirty hours, as in cutting-out.ts: seven in the evening, midnight, four in the morning. */
export const LANDS: Readonly<Record<LandingHour, number>> = { early: 19, midnight: 24, late: 28 };

/** What has been seen by daylight of a place where they are to land. */
export type Known = "none" | "far" | "near";

/** The ground of each battery. `tide`: what the water does at its landing places: a stream among rocks, flats, sand for miles, or a ledge with deep water at it. */
export interface Site {
  tide: "race" | "flats" | "sand" | "ledge";
  /** Hours on foot from each landing place to the guns. */
  march: Record<"near" | "far", number>;
  /** What the place does to the chances, in a hundred: not to be seen from the near beach, to carry it, and to be off before the soldiers come. */
  quiet: number; hold: number; clear: number;
  /** The landward way is worth this much more to a storming party here, and as much again before day (the castle: a wall on three sides, and a drawbridge that is let down before it is light). */
  behind?: number;
  /** A stone jetty that may be landed at by arrangement: hours on foot from it to the guns, and how near high water, in hours, it has water for a boat. */
  jetty?: { march: number; afloat: number };
}
/** ESTIMATES, by the chart and the notes: Bréhat's soldiers are on the island, and no more can come but by boat; Saint-Quay's landing is under the houses; the Pointe du Roselier had two 8-pounders, and the garrison of Saint-Brieuc is an hour and a half away; Fort-la-Latte is a castle, with sixty men. The jetty of Le Portrieux is the best part of a mile from the guns by a made road, and stands in a harbour that dries: three hours on each side of high water is what such a harbour gives to a loaded boat on a coast where the sea falls thirty feet. */
export const SITES: Readonly<Record<string, Site>> = {
  brehat: { tide: "race", march: { near: 0.2, far: 0.75 }, quiet: 0, hold: 0, clear: 4 },
  "saint-quay": { tide: "flats", march: { near: 0.25, far: 1 }, quiet: -8, hold: 2, clear: 0, jetty: { march: 0.2, afloat: 3 } },
  roselier: { tide: "sand", march: { near: 0.25, far: 0.75 }, quiet: 0, hold: 4, clear: -6 },
  "la-latte": { tide: "ledge", march: { near: 0.3, far: 1.1 }, quiet: 0, hold: -46, clear: 6, behind: 14 },
};
/** Whether a raid on this battery is settled and seen in this way: Erquy's is not, for it can be played. */
export const isStormed = (battery: string): boolean => battery in SITES;

export interface RaidNight {
  battery: string; site: Site; force: number;
  leaders: readonly [Leader, Leader];
  high: number; low: number;
  /** The royalist soldiers aboard who are fit to go with them (the-royalists.md, R2); absent, on a night of a week that was never told of any. */
  royalists?: number;
  /** Their own officer is not with them (royalists.ts, `leader`). It moves no chance: what they do for a raid is their number, the ground that they know, and their French, and they have all of it without him. */
  unled?: true;
  /** What the night costs by the user's rule (`tollOf`): the dice for the killed and the wounded; and on a coast that was warned, whether the guard stands them off. Absent with `royalists`. */
  toll?: { killed: number; wounded: number; warned?: { stoodOff: boolean }; sitting?: true };
  /** They are sitting up for her after another raid, and she has been shown nowhere since (week-feint.ts); and whether that is what stands them off. Never on a coast that was warned. */
  sitting?: { stoodOff: boolean };
  /** In a week that goes by hours (T290): the hour at which they land, on the same clock, but from eight in the morning to eight the next; how much of the day there is then, from one to nothing; and when it begins to be light. Absent in an older week, where he has three hours to choose from. */
  at?: number; day?: number; first?: number;
  /** And how long the boats are in getting there, from the hour at which they leave the ship. */
  pull?: number;
  /** How weary the party is, from a half to one; and that it has been beaten off from here before in the week (week-reckless.ts). Absent, when it is not so. */
  weary?: number; again?: true;
  /** How well the landing is known to those who are sent, from having been looked at by day: not at all, from well out, or from close in (T290, WP4). Absent in an older week. */
  known?: Known;
  /** The jetty, when it has been arranged for on an earlier night: whether there is water at it at the hour that they land; whether the fisherman has sold them, which nobody aboard knows; and whether a boat sent in first would see it. */
  jetty?: { water: boolean; sold?: true; tells?: true };
  /** When the moon sets, if there is light enough in her to matter. */
  moon: number | null;
  /** In a hundred: that they come up to it unseen, that they carry it, and that they are off again before anybody can stop them; and what the coast's watch adds to the cost. Before anything is settled. */
  quiet: number; hold: number; clear: number; danger: number;
  dice: { way: number; seen: number; carry: number; clear: number; work: number; sign: number; missing: number; wounds: number[]; deaths: number[]; leader: number; /** Whether each man lost was a marine. */ fell: number[] };
}

/** What is so on the night; what is given is as in `nightOf` (cutting-out.ts). */
export function raidNightOf(o: { battery: string; day: number; first?: number | undefined; weather: DayWeather; leaders: readonly [Leader, Leader]; roused: number; armed: number; strength: number; royalists?: number | undefined; unled?: true; /** Every battery has been told of her, and stands to its guns (`Week.alarmed`). */ warned?: boolean | undefined; /** They are sitting up for her after another raid (week-feint.ts). */ sitting?: boolean | undefined; /** The hour that he has laid it off for, and the light at it (T290). */ by?: { at: number; day: number; first: number; pull?: number } | undefined; /** How well the landing is known (T290). */ known?: Known | undefined; /** Against all advice (week-reckless.ts). */ weary?: number | undefined; again?: boolean | undefined; /** The fishermen's jetty (week-jetty.ts). */ jetty?: RaidNight["jetty"] | undefined }, rng: Rng): RaidNight {
  const day = o.by?.day ?? 0, weary = o.weary ?? 0, again = o.again ? 1 : 0, less = (k: "quiet" | "hold" | "clear" | "danger") => TIRED[k] * weary + AGAIN[k] * again, site = SITES[o.battery]!, eve = dayEpoch(o.day, o.first) + 12 * 3_600_000, high = highWater(eve), at = place(BATTERY_PLACES[o.battery]!);
  let moon: number | null = null;
  if (moonPhase(eve).fraction > 0.1) for (let t = 18; t < 31; t += 0.25) if (skyPlace("moon", eve + (t - 20) * 3_600_000, at).altitude > 0) moon = t;
  const die = (_what: string) => 1 + Math.floor(rng.next() * 100), times = (n: number, what: string) => Array.from({ length: n }, () => die(what));
  const night: RaidNight = {
    battery: o.battery, site, force: o.weather.force, leaders: o.leaders, high, low: high + 6.21, moon: moon !== null && moon >= 18.5 ? moon : null, ...(o.royalists !== undefined ? { royalists: o.royalists } : {}), ...(o.unled ? { unled: true as const } : {}), ...o.by, ...(o.known ? { known: o.known } : {}), ...(o.jetty ? { jetty: o.jetty } : {}), ...(weary ? { weary } : {}), ...(again ? { again: true as const } : {}),
    quiet: Math.round(60 - 40 * o.roused - 8 * o.armed - BY_DAY.quiet * day - less("quiet")), hold: Math.round(72 * o.strength - 20 * o.roused) - 4 * o.armed + site.hold - { "first-lieutenant": 0, "second-lieutenant": 5, "master's-mate": 10 }[o.leaders[0]] - Math.round(BY_DAY.hold * day + less("hold")),
    clear: Math.round(86 - 26 * o.roused - less("clear")) + site.clear - (o.weather.force >= 5 ? 6 : 0), danger: Math.round(20 * o.roused + BY_DAY.danger * day + less("danger")) + 4 * o.armed,
    dice: { way: die("the way is lost"), seen: die("they are seen"), carry: die("it is carried"), clear: die("they are off in time"), work: die("the spikes are in when they are called"), sign: die("what is seen from the ship"), missing: die("somebody is left behind"), wounds: times(8, "a man wounded"), deaths: times(4, "a man killed"), leader: die("the officer who leads"), fell: times(15, "whether a man lost was a marine") },
  };
  const up = (die: number): Pick<RaidNight, "sitting"> => (o.sitting && !o.warned ? { sitting: { stoodOff: die <= SAT_UP } } : {});
  if (o.royalists === undefined && !o.warned && !day && !weary && !again) return o.sitting ? { ...night, ...up(die("those who sat up for them stand them off")) } : night;
  // Drawn last, so that no other die is moved.
  const toll = { killed: die("how many are killed"), wounded: die("how many are wounded") }, stood = die("a guard that was warned stands them off"); night.dice.fell.push(...times(90, "who each man lost was"));
  return { ...night, ...up(stood), toll: { ...toll, ...(o.warned ? { warned: { stoodOff: stood <= STOOD_OFF } } : o.sitting ? { sitting: true } : {}) } };
}

/** What the royalists do for a raid at the most (`helpOf`; ESTIMATES): at the wall, on the way to it, and coming off, for they know the lanes and are more to turn round with. */
const HELP = { hold: 24, quiet: 16, clear: 8 };
const help = (n: RaidNight, p: Pick<RaidPlan, "gun">) => helpOf(n.royalists ?? 0, seatsOf(p));
/** The room in the boats: eight men's less with the carronade in the launch. */
const seatsOf = (p: Pick<RaidPlan, "gun">): number => PARTY_FULL - (p.gun ? GUN_SEATS : 0);
/** The party that lands by a plan. */
export const partyBy = (n: Pick<RaidNight, "royalists">, p: Pick<RaidPlan, "gun">) => partyOf(n.royalists ?? 0, seatsOf(p));
/**
 * What is left of the fire of those who follow a party to its boats, with the boats firing on them (ship/boat-guns.ts, as in the raid that is played): the carronade, and the swivels of the cutter; or without it the swivels of both, and of one boat where there are but two boat-keepers to
 * serve them. None of it is of any use before they are at the boats.
 */
const followed = (n: RaidNight, p: RaidPlan): number => fireLeft({ carronade: !!p.gun, swivels: p.gun || p.stay === "few" ? 1 : 2 }, n.day ?? 0);
/** On a coast that has been warned a raid is two fifths less likely to succeed, and has twice the killed and wounded (the user, 2026-12-28): so often in a hundred the double guard stands them off, whatever the plan. */
const STOOD_OFF = 40, WARNED_COSTS = 2;
/** A second raid with no showing of the ship between is half as hard as that (the user, 2026-12-29): one fifth less likely to succeed, and half as many killed and wounded again. So often in a hundred those who sat up stand them off; and what the figures are raised by, which is less than a half, because a party stood off loses more in any case (measured, scripts/feint.ts). */
const SAT_UP = 20;
export const SITTING_COSTS = 1.35;
/** What a raid costs on the average, whoever is in it (the user, 2026-12-28), at the danger that the first lieutenant's plans come to on the average (measured): a quiet one costs much less, and a party that is beaten off much more. */
const TOLL = { killed: 5, wounded: 15 }, USUAL_DANGER = 44;
/** A full party on shore is more to be hit than fifty of our own, though it is the likelier to win (ESTIMATE): by so much, with all of the royalists that the boats hold. It was reckoned for seventy, and is kept for the fifty-seven who are worth as much (the user, 2026-12-30). */
const MORE_ON_SHORE = 0.3;
/** The most of a party who can be hit, some being left to bring off the others. */
const MOST = 0.8;
/** The killed and wounded of a raid by the user's rule, at so much danger, in a party of so many. The officer who led is among them, if he fell. */
export function tollOf(danger: number, toll: NonNullable<RaidNight["toll"]>, party: number, leader?: number, /** So much of that party as did land. */ share = 1): { wounded: number; killed: number; leader?: "wounded" | "killed" } {
  const by = share * (danger / USUAL_DANGER) * (toll.warned ? WARNED_COSTS : toll.sitting ? SITTING_COSTS : 1) * (1 + (MORE_ON_SHORE * Math.max(0, Math.min(party, PARTY_FULL) - LANDED)) / (PARTY_FULL - LANDED)), most = Math.floor(party * share * MOST), him = leader === undefined ? undefined : leader < danger / 20 ? "killed" as const : leader < danger / 5 ? "wounded" as const : undefined;
  const killed = Math.max(him === "killed" ? 1 : 0, Math.min(Math.round(most / 4), Math.round(TOLL.killed * by * (0.5 + toll.killed / 100)))), wounded = Math.max(him === "wounded" ? 1 : 0, Math.min(most - killed, Math.round(TOLL.wounded * by * (0.5 + toll.wounded / 100))));
  return { killed, wounded, ...(him ? { leader: him } : {}) };
}

/** By daylight they are seen from the first, there are men standing to the guns before they are off the beach, and they are fired on the whole way up and the whole way down (the user, 2026-12-30: "cut to pieces"; the figures ESTIMATES): so much is taken from the chances and put on the cost when the sun is up, and by dusk a part of it. */
const BY_DAY = { quiet: 100, hold: 60, danger: 60 };
/** Men who have had no sleep since they were last ashore: they are heard, they do not hold together at the wall, and they are slow down to the boats, with the wounded to carry. And a place that has beaten them off before: there are more men in it, awake, and laid where the boats came in the last time. So much is taken from the chances and put on the cost (ESTIMATES, set to the user's words of 2026-12-30: "dire", and "severe casualities and failure"). */
const TIRED = { quiet: 25, hold: 50, clear: 25, danger: 45 }, AGAIN = { quiet: 40, hold: 80, clear: 15, danger: 60 };
/** The hour at which a plan lands them; and which of the three hours it is nearest to, for what is said of it and for the porter at the castle, who lets down his bridge before it is light. */
export const landsAt = (n: Pick<RaidNight, "at">, hour: LandingHour): number => n.at ?? LANDS[hour];
export const hourNear = (at: number): LandingHour => (at < 21.5 ? "early" : at < 27 ? "midnight" : "late");
/** What the hour is worth to those who would not be seen: the figure of each of the three hours, and between them in proportion (T290). */
const BY_HOUR = [[19, -14], [24, 4], [28, 8]] as const;

/** How long they are gone, from the boats to the boats: there and back, and the best part of an hour at the place. */
export const ashore = (n: Pick<RaidNight, "site">, beach: Landing): number => 2 * (beach === "jetty" ? n.site.jetty!.march : n.site.march[beach]) + 0.9;
/** What it costs in time to send a boat in to the jetty, lie off it and listen, and come out with word of it (an ESTIMATE). */
export const LOOKED = 0.5;
/** Where they do land, when he has heard what was seen at the jetty. */
export const landsBy = (p: Pick<RaidPlan, "beach" | "look">): Landing => (p.look === "strand" ? "near" : p.beach);
type Place = Pick<RaidPlan, "hour" | "beach" | "look">;
/** When they are back at the boats. */
const backAt = (n: RaidNight, p: Place): number => landsAt(n, p.hour) + (p.look ? LOOKED : 0) + ashore(n, landsBy(p));
/** How near high water there must be, in hours, for a boat to float at a landing place; null, where there is water at all hours. */
export const afloatIn = (tide: Site["tide"]): number | null => (tide === "sand" ? 3.5 : tide === "flats" ? 4.5 : null);
/** What the tide is doing when they come back to the boats. */
export function waterOff(n: RaidNight, p: Place): Water {
  const { tide, jetty } = n.site; return waterAt(n.high, backAt(n, p), landsBy(p) === "jetty" ? jetty!.afloat : afloatIn(tide));
}
/** Whether it is getting light before they are off. */
export const byDaylight = (n: RaidNight, p: Place): boolean => backAt(n, p) > (n.first ?? 30);
/** Whether there is a moon to walk by, and to be seen by. */
export const moonUp = (n: RaidNight, hour: LandingHour): boolean => n.moon !== null && n.moon > landsAt(n, hour) + 0.25;

/**
 * What the jetty is worth (ESTIMATES; T290, WP7). It is among houses, as the strand is, but the people in them have been spoken to, and nobody wades or drags a boat over shingle: so they are heard less than on the strand, and more than out at the northern cove. They step off dry, with
 * dry powder, and form upon a road, where on a beach they come up by dozens and in the dark; and coming off they step into boats that are afloat beside them. A boat sent in to look at it first is one boat more to be seen.
 */
const JETTY = { quiet: -2, hold: 5, clear: 6, look: 4 };
/**
 * What it does if he has been sold (ESTIMATES). At the jetty they are waited for, by the guard of the battery and some thirty soldiers from Binic, who lie close and fire once at a few yards; but such people were half-drilled and as cold as the party, there is only the one way along the stones for either, and the
 * boats are still alongside. So it is seen for certain, it is much harder to carry, and it costs a good deal more, and some still win through. On the strand they are a quarter of a mile from those soldiers, and by the northern cove a good way farther, but the battery has been told to stay awake wherever they come from.
 */
const SOLD: Readonly<Record<Landing, { quiet: number; hold: number; clear: number; danger: number }>> = { jetty: { quiet: 200, hold: 28, clear: 12, danger: 12 }, near: { quiet: 30, hold: 10, clear: 12, danger: 6 }, far: { quiet: 10, hold: 8, clear: 10, danger: 4 } }, HONEST = { quiet: 0, hold: 0, clear: 0, danger: 0 };
const quietOf = (n: RaidNight, p: RaidPlan): number => n.quiet + { near: -10 + n.site.quiet, far: 8, jetty: JETTY.quiet }[landsBy(p)] - (p.look ? JETTY.look : 0) + between(BY_HOUR, landsAt(n, p.hour)) - (moonUp(n, p.hour) ? (p.beach === "far" ? 3 : 8) : 0) - (p.stay === "few" ? 3 : 0) + HELP.quiet * help(n, p);
/** Ten more at the wall; and from behind there is a gate, and no guns look that way. Seen, they are waited for; and twenty more tell in a fight, though they come to it late, and are twenty more to be hit; or, where there is no fight, for two parties to mistake each other in the dark. */
const SEEN = -30, TWENTY = 8;
const holdOf = (n: RaidNight, p: RaidPlan): number => n.hold + (p.beach === "far" ? 6 + (n.site.behind ?? 0) * (p.hour === "late" ? 2 : 1) : landsBy(p) === "jetty" ? JETTY.hold : 0) + (p.stay === "few" ? (p.gun ? 4 : 6) : 0) + HELP.hold * help(n, p); // four stay to serve the carronade, where two would have kept the boats
/** The carronade is half a ton in the launch's bow: so much worse for the coming off where she must be carried down, or kept shoved after the tide, or lies at a ledge in a swell. ESTIMATES. */
const HEAVY = { aground: 4, ebb: 2, swell: 3 };
/** What the water does to the coming off: left dry, the boats must be carried down to the sea; with the tide going, somebody must keep shoving them after it; and among rocks a hard stream is as bad one way as the other. */
function boatsOf(n: RaidNight, p: RaidPlan): number {
  const w = waterOff(n, p), few = p.stay === "few";
  switch (n.site.tide) {
    case "race": return w === "slack" ? 4 : -12;
    case "ledge": return n.force >= 4 ? -8 - (p.gun ? HEAVY.swell : 0) : 0;
    default: return w === "aground" ? (few ? -28 : -10) - (p.gun ? HEAVY.aground : 0) : w === "ebb" && landsBy(p) !== "jetty" ? (few ? -14 : -2) - (p.gun ? HEAVY.ebb : 0) : 0;
  }
}
const clearOf = (n: RaidNight, p: RaidPlan, seen: boolean): number => n.clear + (seen ? -14 : 0) + (p.work === "burst" ? -18 : 0) + { near: 0, far: -8, jetty: JETTY.clear }[landsBy(p)] + boatsOf(n, p) + (byDaylight(n, p) ? -10 : 0) + (p.then === "more" ? 8 : 0) + (p.then === "signal" ? 26 : 0) + HELP.clear * help(n, p);
/** By dark lanes to a place that none of them has seen but from the sea, this often in a hundred they never come to it; and seldom with a moon; and with people of the country among them they always do. */
const LOST = 14, LOST_BY_MOON = 5;
/** What is left of that when the place has been looked at by day: from well out they have the lie of the land, and from close in the path itself (ESTIMATES; T290). By daylight nobody misses it. */
const LEFT: Readonly<Record<Known, number>> = { none: 1, far: 0.45, near: 0.15 };
const lostIn = (n: RaidNight, p: Pick<RaidPlan, "beach" | "hour">): number => (p.beach === "far" && !n.royalists && (n.day ?? 0) < 0.5 ? (moonUp(n, p.hour) ? LOST_BY_MOON : LOST) * LEFT[n.known ?? "none"] : 0);
export const strays = (n: RaidNight, p: Pick<RaidPlan, "beach" | "hour">): boolean => n.dice.way <= lostIn(n, p);
/** A light for them to steer by is a light for everybody. */
const LIT = 20;
/** The soldiers this much too late to stop the magazine, though not to follow them down to the boats. */
const MATCH_LIT = 14;

/** How it went. `lost`, they never found it; `beaten`, they found it and could not get in; `called`, they came down when he made the signal; `cut`, the soldiers came before the powder was laid; `done`, they did what they were sent to do; `turned`, he had the boats back when he had heard what was seen at the jetty, and nobody landed. */
export type RaidWent = "lost" | "beaten" | "called" | "cut" | "done" | "turned";
export interface RaidCame {
  went: RaidWent; state: "standing" | "spiked" | "destroyed"; seen: boolean;
  /** There was fighting for it; they were followed to the boats; a boat was left on the shore. */
  fought: boolean; chased: boolean; boat?: true;
  wounded: number; killed: number; missing: number; leader?: "wounded" | "killed";
  /** The boats fired on those who followed them down: with the carronade, or with the swivels alone. All the coast has heard it. */
  fired?: "carronade" | "swivels";
}

/** Those whom he may send after the party, of our own. */
export const SENT = 20;
/** All who were on shore: those landed, and any whom he sent after them. */
export const landedIn = (n: RaidNight, p: Pick<RaidPlan, "then" | "gun">): number => partyBy(n, p).all + (p.then === "more" ? SENT : 0);
/** Who fell, if she has so many marines lent to her: those of them who landed. */
export const lostAshoreBy = (n: RaidNight, p: RaidPlan, c: RaidCame, marines: number): LostMen => shareLost(c, marinesLanded(marines, partyBy(n, p)), landedIn(n, p), n.dice.fell, partyBy(n, p).theirs);

/** What twenty more to be hit add to the danger, for a party that is fighting or followed. */
const MORE_TO_HIT = 12;
/** What comes of a plan on this night. */
export function comesOf(n: RaidNight, p: RaidPlan): RaidCame {
  const d = n.dice, cost = (danger: number) => (n.toll ? tollOf(Math.max(0, danger), n.toll, landedIn(n, { then: p.then }), d.leader, landedIn(n, p) / landedIn(n, { then: p.then })) : costOf(n, Math.max(0, danger) * (n.sitting ? SITTING_COSTS : 1))), few = p.stay === "few", left = followed(n, p), fired = { fired: p.gun ? "carronade" as const : "swivels" as const };
  if (p.look === "off") return { went: "turned", state: "standing", seen: false, fought: false, chased: false, wounded: 0, killed: 0, missing: 0 };
  const trap = n.jetty?.sold ? SOLD[landsBy(p)] : HONEST, harm = n.danger + trap.danger, holds = holdOf(n, p) - trap.hold;
  if (p.then !== "light" && strays(n, p)) { const chased = p.hour === "late" && d.clear > 70; return { went: "lost", state: "standing", seen: chased, fought: false, chased, missing: 0, ...(chased ? fired : {}), ...cost(chased ? 15 * left + harm : 0) }; }
  const seen = quietOf(n, p) - trap.quiet - (p.then === "light" ? LIT : 0) < d.seen, stood = !!(n.toll?.warned ?? n.sitting)?.stoodOff, first = !stood && holds + (seen ? SEEN : 0) >= d.carry, fought = seen || !first;
  const carried = first || (p.then === "more" && !stood && holds + (seen ? SEEN : 0) + TWENTY >= d.carry), more = p.then === "more" ? MORE_TO_HIT : 0;
  if (!carried) return { went: "beaten", state: "standing", seen, fought, chased: false, missing: 0, ...cost(52 + harm + more - (p.then === "signal" ? 14 : 0)) };
  const clear = clearOf(n, p, seen) - trap.clear, chased = clear < d.clear, water = waterOff(n, p), dry = n.site.tide === "sand" || n.site.tide === "flats" ? water === "aground" || water === "ebb" : false;
  const missing = chased && few && d.missing <= 50 * left ? 2 + (d.missing % 2) : 0, hurt = (fought ? 40 : 8) + harm + more + (chased ? (p.then === "more" ? 14 : 22) * left : 0);
  const rest = { seen, fought, chased, missing, ...(chased && few && dry ? { boat: true as const } : {}), ...(chased ? fired : {}) };
  if (p.then === "signal") return { went: "called", state: d.work <= (p.work === "spike" ? 65 : 40) ? "spiked" : "standing", ...rest, ...cost(hurt - 6) };
  if (p.work === "spike") return { went: "done", state: "spiked", ...rest, ...cost(hurt) };
  return chased && clear + MATCH_LIT < d.clear ? { went: "cut", state: "spiked", ...rest, ...cost(hurt) } : { went: "done", state: "destroyed", ...rest, ...cost(hurt + 5) };
}

/**
 * What came of the thing that he did himself from the deck, by the same night with the party let alone (a playtest, 2026-12-26: he sent in the twenty, and was never told what they had done). Of the twenty: they `won` it; they helped to bring off a party that was beaten (`carried`); they stopped those who would have
 * followed it (`held`), or came off behind it, firing (`covered`); the two parties `mistook` each other; or it was over (`late`). Of the light: the way was `found` by it, or it `woke` the place, or it made no difference (`idle`). Of the rockets: they came `down`; or had `tried` it and were coming already; or had `strayed`.
 */
export type RaidDid = "won" | "carried" | "held" | "covered" | "mistook" | "late" | "found" | "woke" | "idle" | "down" | "tried" | "strayed";
export function didOf(n: RaidNight, p: RaidPlan): RaidDid | null {
  if (p.then === "wait") return null;
  const c = comesOf(n, p), alone = comesOf(n, { ...p, then: "wait" });
  if (p.then === "signal") return c.went === "called" ? "down" : c.went === "lost" ? "strayed" : "tried";
  if (p.then === "light") return alone.went === "lost" ? "found" : c.seen && !alone.seen ? "woke" : "idle";
  if (alone.went === "beaten") return c.went === "beaten" ? "carried" : "won";
  return c.chased ? "covered" : alone.chased ? "held" : !c.fought && c.wounded + c.killed > alone.wounded + alone.killed ? "mistook" : "late";
}

/** What is seen from the ship before he must decide. `lights` and `quiet`: the party has shown that it has the place, and there are lights on the road, or there are none; `muskets`: there is firing, and then none, and nothing is shown; `nothing`: they should have been there, and nothing has been seen or heard. None is proof of anything. */
export type RaidSign = "lights" | "quiet" | "muskets" | "nothing";
export function signOf(n: RaidNight, p: Omit<RaidPlan, "then">): RaidSign {
  const plan: RaidPlan = { ...p, then: "wait" }, d = n.dice.sign; if (strays(n, plan)) return "nothing";
  const c = comesOf(n, plan); if (c.fought) return "muskets";
  // A long walk in the dark is often a longer one than was reckoned.
  if (p.beach === "far" && d > 80) return "nothing";
  return d <= (c.chased ? 60 : 25) ? "lights" : "quiet";
}

/** What a boat sent in to the jetty before the others comes back with: that there is something wrong there, or that they saw nobody but the fisherman. The first is always so. The second is all that could be seen from a boat in the dark. */
export const seenAtJetty = (n: Pick<RaidNight, "jetty">): "wrong" | "nobody" => (n.jetty?.sold && n.jetty.tells ? "wrong" : "nobody");

const BEACHES = ["near", "far"] as const, LOOKS = [undefined, "on", "strand", "off"] as const, HOURS = ["early", "midnight", "late"] as const;
/** Every plan that he can make on a night; with no night, those that he could make on any. The hour is settled already in a week that goes by hours. */
export const hoursOf = (n: Pick<RaidNight, "at"> | null): readonly LandingHour[] => (n?.at === undefined ? HOURS : [hourNear(n.at)]);
export const plansOf = (n: RaidNight | null): RaidPlan[] => [...BEACHES.map((beach) => ({ beach })), ...(n?.jetty?.water ? LOOKS.map((look) => ({ beach: "jetty" as const, ...(look ? { look } : {}) })) : [])].flatMap((where) => hoursOf(n).flatMap((hour) => (["few", "many"] as const).flatMap((stay) => (["spike", "burst"] as const).flatMap((work) => ([undefined, "bow"] as const).flatMap((gun) => {
  const p: Omit<RaidPlan, "then"> = { ...where, hour, stay, work, ...(gun ? { gun } : {}) }; return (p.look === "off" ? (["wait"] as const) : (["wait", "signal", n && signOf(n, p) === "nothing" ? "light" : "more"] as const)).map((then) => ({ ...p, then }));
})))));

/** What the first lieutenant would do, left to it: the guns burst, for that is what he was sent for, and otherwise what gives him the best chance of it by what anybody can see: the ground, the tide and the moon. He would not go in to the jetty without a look at it first, and if there was something wrong there he would bring them all back, for the battery would be awake too. */
export function hisRaid(n: RaidNight, may: (h: LandingHour) => boolean = () => true): RaidPlan {
  const worth = (p: RaidPlan) => quietOf(n, p) / 2 + holdOf(n, p) + clearOf(n, p, false) - lostIn(n, p);
  const all: RaidPlan[] = [...plansOf(null), ...(n.jetty?.water ? hoursOf(n).flatMap((hour) => (["few", "many"] as const).map((stay): RaidPlan => ({ beach: "jetty", look: "on", hour, stay, work: "burst", then: "wait" }))) : [])];
  const his = all.filter((p) => hoursOf(n).includes(p.hour) && p.work === "burst" && p.then === "wait" && !p.gun).sort((a, b) => worth(b) - worth(a)), it = his.find((p) => may(p.hour)) ?? his[0]!;
  return it.look && seenAtJetty(n) === "wrong" ? { ...it, look: "off" } : it;
}
