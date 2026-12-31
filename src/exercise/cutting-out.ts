/**
 * A vessel cut out by night with the boats (docs/design/the-council.md, "The cutting-out"): what is so on the night, what each thing that the captain settles does to the odds, and what comes of it. Nobody plays it yet: the week's
 * dice decide, and they are thrown before he settles anything, so that the same night answers every plan that he could make. The words are in cutting-words.ts, as a book for the lightbox, which goes by this same table.
 * The figures are ESTIMATES, set by the sources (docs/references/ships-company-research.md, 3) and not to make him win: of the actions there, those that came upon her unseen cost a few men or none, and those
 * that were seen were carried about as often as not, at the cost of a third of the party.
 */
import { moonPhase, skyPlace } from "../core/sky.ts";
import type { Rng } from "../core/rng.ts";
import { place } from "../coast/places.ts";
import { shareLost, type LostMen } from "./lost-men.ts";
import { dayEpoch, type DayWeather } from "./week.ts";

/** Who leads (the first of those who may, or the second), when she is boarded, how far off the boats are lowered, what they do if they are seen; and what he does himself when he sees something from the ship. */
export interface NightPlan { who: 1 | 2; hour: Hour; pull: "near" | "far"; awake: "on" | "off" | "judge"; then: "leave" | "recall" | "guns" }
export type Hour = "evening" | "middle" | "morning";
export type Leader = "first-lieutenant" | "second-lieutenant" | "master's-mate";
export const HOURS: Readonly<Record<Hour, number>> = { evening: 20, middle: 25, morning: 29 };

/** How the water stands with her at an hour: running out, running in, turning, or gone from under her. */
export type Water = "ebb" | "flood" | "slack" | "aground";
export interface Night {
  kind: "privateer" | "gun-boat"; harbour: string;
  leaders: readonly [Leader, Leader];
  /** Whether the battery over the place still stands. */
  battery: boolean;
  /** By the master's reckoning, hours after the noon before midnight as a clock of thirty hours has them: 20 is eight in the evening, 25 one in the morning. */
  high: number; low: number; water: Record<Hour, Water>;
  /** In a week that goes by hours (T290): the hour at which they are alongside of her, and how much of the day there is then. The three hours are all this one. */
  at?: number;
  /** When the moon sets, if there is light enough in her to matter while the boats could be out. */
  moon: number | null;
  /** The chance in a hundred that they come up to her unseen, and that they carry her; and what the coast's watch adds to what it costs. Before anything is settled. */
  quiet: number; hold: number; danger: number;
  dice: { seen: number; carry: number; sign: number; wounds: number[]; deaths: number[]; leader: number; /** Whether each man lost was a marine. */ fell: number[] };
}

/** Harbours that dry at low water (particular to this bay, where the tide rises thirty feet and more): a vessel in one sits on the sand. */
const DRIES: readonly string[] = ["le-legue", "erquy", "dahouet", "binic"];
/** How near high water there must be, in hours, for one to float there (ESTIMATE). */
const AFLOAT = 3.5;
/** The same of a harbour: null, where there is water at all hours. */
export const floatsIn = (harbour: string): number | null => (DRIES.includes(harbour) ? AFLOAT : null);

/** High water at full and change in the bay, a little before six, and so much later for each day of the moon's age: the master's rule, fitted to the bay's own tide for this week (test/exercise/cutting-out.test.ts). */
const FULL_AND_CHANGE = 17.8, LATER = 0.66, TIDE = 12.42;
/** High water in the evening of a day of the week, by the clock. */
export const highWater = (ms: number): number => FULL_AND_CHANGE + LATER * (moonPhase(ms).age % 14.77);

/** What the tide is doing at an hour. `afloat`: how near high water a boat or a vessel floats there, in hours; null, where there is always water. */
export function waterAt(high: number, t: number, afloat: number | null): Water {
  const since = ((t - high) % TIDE + TIDE) % TIDE, off = Math.min(since, TIDE - since);
  if (afloat !== null && off > afloat) return "aground";
  return off < 0.6 || Math.abs(since - TIDE / 2) < 0.6 ? "slack" : since < TIDE / 2 ? "ebb" : "flood";
}

/** What is so on the night. `roused`: how far the coast is above its ordinary watch, 0 to 1, and `armed` the craft that keep it, neither of which the captain is told; `strength`: what is left of her company, as a share; `battery`: whether the guns over the place still stand. */
export function nightOf(o: { kind: Night["kind"]; harbour: string; day: number; first?: number | undefined; weather: DayWeather; leaders: readonly [Leader, Leader]; roused: number; armed: number; strength: number; battery: boolean; by?: { at: number; day: number } | undefined; /** The boats' crews have not slept (week-reckless.ts). */ weary?: number | undefined }, rng: Rng): Night {
  const eve = dayEpoch(o.day, o.first) + 12 * 3_600_000, high = highWater(eve), dries = floatsIn(o.harbour), at = place(o.harbour);
  let moon: number | null = null;
  if (moonPhase(eve).fraction > 0.1) for (let t = 18; t < 31; t += 0.25) if (skyPlace("moon", eve + (t - 20) * 3_600_000, at).altitude > 0) moon = t;
  const day = o.by?.day ?? 0, weary = o.weary ?? 0, water = (h: Hour) => waterAt(high, o.by?.at ?? HOURS[h], dries), die = (_what: string) => 1 + Math.floor(rng.next() * 100), times = (n: number, what: string) => Array.from({ length: n }, () => die(what));
  return {
    ...(o.by ? { at: o.by.at } : {}), kind: o.kind, harbour: o.harbour, leaders: o.leaders, battery: o.battery, high, low: high + TIDE / 2, moon: moon !== null && moon >= 19.5 ? moon : null,
    water: { evening: water("evening"), middle: water("middle"), morning: water("morning") },
    quiet: Math.round((o.kind === "privateer" ? 52 : 44) - 40 * o.roused - 10 * o.armed - BY_DAY.quiet * day - TIRED.quiet * weary),
    // On a roused coast there are soldiers put aboard of her. A light air will not take her out, and a strong breeze makes the pull and the boarding harder.
    hold: Math.round((o.kind === "privateer" ? 72 : 68) * o.strength - 20 * o.roused) - (o.weather.force <= 1 ? 8 : o.weather.force >= 5 ? 6 : 0) + (o.battery ? 0 : 6) - Math.round(BY_DAY.hold * day + TIRED.hold * weary),
    danger: Math.round(20 * o.roused + BY_DAY.danger * day + TIRED.danger * weary) + 4 * o.armed - (o.battery ? 0 : 6),
    dice: { seen: die("they are seen"), carry: die("she is carried"), sign: die("what is seen from the ship"), wounds: times(6, "a man wounded"), deaths: times(3, "a man killed"), leader: die("the officer who leads"), fell: times(9, "whether a man lost was a marine") },
  };
}

/** The boats pulling in by daylight, as in storming.ts (ESTIMATES). */
const BY_DAY = { quiet: 100, hold: 40, danger: 50 };
/** Boats' crews who have had no sleep since they were last away, as in storming.ts (ESTIMATES). */
const TIRED = { quiet: 15, hold: 45, danger: 40 };
/** The hour at which a plan has them alongside, and which of the three it is nearest to. */
export const alongsideAt = (n: Pick<Night, "at">, hour: Hour): number => n.at ?? HOURS[hour];
export const nearestHour = (at: number): Hour => (at < 22.5 ? "evening" : at < 27 ? "middle" : "morning");
/** What the hour is worth to those who would not be seen: the figure of each of the three, and between them in proportion. */
const BY_HOUR = [[20, -14], [25, 4], [29, 9]] as const;
export function between(points: readonly (readonly [number, number])[], t: number): number {
  if (t <= points[0]![0]) return points[0]![1];
  for (let i = 1; i < points.length; i++) { const [b, y] = points[i]!, [a, x] = points[i - 1]!; if (t <= b) return Math.round(x + ((y - x) * (t - a)) / (b - a)); }
  return points.at(-1)![1];
}

/** What a thing does to the odds: in a hundred, that they are not seen, and that they carry her. */
export interface Odds { quiet: number; hold: number }
export const byWho = (n: Night, who: 1 | 2): Odds => ({ "first-lieutenant": { quiet: 3, hold: 5 }, "second-lieutenant": { quiet: 0, hold: -3 }, "master's-mate": { quiet: -2, hold: -6 } })[n.leaders[who - 1]!];
const BY_WATER: Readonly<Record<Water, number>> = { ebb: 6, slack: 0, flood: -10, aground: 0 };
export const byHour = (n: Night, hour: Hour): Odds => ({ quiet: between(BY_HOUR, alongsideAt(n, hour)) - (n.moon !== null && n.moon > alongsideAt(n, hour) - 0.5 ? 8 : 0), hold: BY_WATER[n.water[hour]] });
export const BY_PULL: Readonly<Record<NightPlan["pull"], Odds>> = { near: { quiet: -5, hold: 0 }, far: { quiet: 9, hold: -10 } };
/** Seen, she has her people up, and her nettings; with the ship firing on the shore the boats are the better for it, though not by as much as they lose if it is that which wakes her; and an officer who may judge for himself does not press a thing past reason. */
export const SEEN = -32, UNDER_GUNS = 10, HIS_JUDGEMENT = -10;

/** How it went. `quiet` and `fight`, she is carried, unseen or not; `found`, they were at her side when she woke, and were thrown off; `thrown`, seen on the way and beaten off; `aground`, she was on the sand; `off`, they came away at the first musket, as they were told; `called`, by his own signal. */
export type Went = "quiet" | "fight" | "found" | "thrown" | "aground" | "off" | "called";
export interface Came { went: Went; seen: boolean; wounded: number; killed: number; leader?: "wounded" | "killed" }

const DANGER: Readonly<Record<Went, number>> = { quiet: 12, fight: 50, found: 45, thrown: 62, aground: 35, off: 22, called: 0 };
/** What it costs, by how much was fired at them, in a hundred: each die that falls under it a man. */
export function costOf(n: { dice: Pick<Night["dice"], "wounds" | "deaths" | "leader"> }, danger: number): Pick<Came, "wounded" | "killed" | "leader"> {
  const wounds = n.dice.wounds.filter((d) => d < danger).length, killed = n.dice.deaths.filter((d) => d < danger / 4).length, leader = n.dice.leader < danger / 20 ? "killed" : n.dice.leader < danger / 5 ? "wounded" : undefined;
  return { wounded: wounds + (leader === "wounded" ? 1 : 0), killed: killed + (leader === "killed" ? 1 : 0), ...(leader ? { leader } : {}) };
}
/** Her people away in the boats, any marines who are lent her among them. */
export const BOATS_PARTY = 40;
/** Who fell, if so many marines were in the boats. */
export const lostInBoats = (n: Night, c: Came, marines: number): LostMen => shareLost(c, marines, BOATS_PARTY, n.dice.fell);
/** Whether he who leads goes on when he may judge for himself: the second lieutenant always does. */
export const willGoOn = (n: Night, p: Pick<NightPlan, "who" | "awake">): boolean => p.awake === "on" || (p.awake === "judge" && n.leaders[p.who - 1] === "second-lieutenant");
export function dangerOf(n: Night, p: NightPlan, went: Went, seen: boolean): number {
  if (went === "called") return seen ? 15 + n.danger : 0;
  return DANGER[went] + n.danger + (seen && went !== "off" && !willGoOn(n, p) ? -18 : 0) + (seen && went !== "off" && p.hour === "morning" ? 10 : 0);
}

/** What comes of a plan on this night. */
export function comes(n: Night, p: NightPlan): Came {
  const who = byWho(n, p.who), hour = byHour(n, p.hour), pull = BY_PULL[p.pull];
  const noticed = n.quiet + who.quiet + hour.quiet + pull.quiet < n.dice.seen, seen = noticed || p.then === "guns";
  const hold = n.hold + who.hold + hour.hold + pull.hold + (seen ? SEEN : 0) + (p.then === "guns" ? UNDER_GUNS : 0) + (seen && !willGoOn(n, p) ? HIS_JUDGEMENT : 0);
  const went: Went = p.then === "recall" ? "called" : seen && p.awake === "off" ? "off" : n.water[p.hour] === "aground" ? "aground" : hold >= n.dice.carry ? (seen ? "fight" : "quiet") : seen ? "thrown" : "found";
  return { went, seen, ...costOf(n, dangerOf(n, p, went, seen)) };
}

/** What came of the ship's broadside, by the same night with the boats left to it: it `woke` a place that had not seen them; it `won` her for boats that would have been thrown off; it `drew` the fire from boats that would have had her in any case; it `covered` those who came off as they were told; or it was `useless`. Null, if he did not fire. */
export type BoatsDid = "woke" | "won" | "drew" | "covered" | "useless";
export function didBoats(n: Night, p: NightPlan): BoatsDid | null {
  if (p.then !== "guns") return null;
  const c = comes(n, p), alone = comes(n, { ...p, then: "leave" }), won = (x: Came) => x.went === "quiet" || x.went === "fight";
  return !alone.seen ? "woke" : c.went === "off" ? "covered" : won(c) ? (won(alone) ? "drew" : "won") : "useless";
}

/** What is seen from the ship before he must decide: a light on the water, a dog on the quay, or nothing when there should be something. It is likelier to be one or another by whether they have been seen, and it is proof of nothing. */
export type Sign = "light" | "dog" | "nothing";
export function signOf(n: Night, pull: NightPlan["pull"], seen: boolean): Sign {
  const d = n.dice.sign;
  if (pull === "far") return d <= (seen ? 55 : 25) ? "light" : "nothing";
  return seen ? (d <= 45 ? "light" : d <= 80 ? "dog" : "nothing") : d <= 25 ? "light" : d <= 50 ? "dog" : "nothing";
}

/** What the first lieutenant would do, left to it: his own lead, the hour with the water under her and the fewest awake, a mile's pull, and his own judgement; nobody makes him a signal. */
export function hisPlan(n: Night, may: (h: Hour) => boolean = () => true): NightPlan {
  if (n.at !== undefined) return { who: 1, hour: nearestHour(n.at), pull: "near", awake: "judge", then: "leave" };
  const best = (["evening", "middle", "morning"] as const).filter((h) => n.water[h] !== "aground").sort((a, b) => { const v = (h: Hour) => byHour(n, h).quiet / 3 + byHour(n, h).hold; return Number(may(b)) - Number(may(a)) || v(b) - v(a); })[0] ?? "evening";
  return { who: 1, hour: best, pull: "near", awake: "judge", then: "leave" };
}
