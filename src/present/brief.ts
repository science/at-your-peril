/**
 * The opposing captain's situation in words, as Jev and Claude read it (the-opposing-captain.md,
 * "What he knows", P7). Code works out every fact (`src/orders/tactics.ts`); these are its words, never
 * its figures (docs/references/jev.md: "Jev is not a calculator"). Two forms:
 *
 * - **The brief**, for his plan: the situation as it stands, from his own deck, with the ships named.
 * - **The doctrine case**, for his strategy: the same facts put as a general case, the way tactics are
 *   written about, with no names (the user's suggestion: a judge trained on what people write may
 *   answer best when the question is put as the books put it).
 *
 * Only what could be seen from her deck goes in (`sightOf`, through `lookOf`): never our orders or what
 * our officers foresee.
 */
import { norm180 } from "../core/angles.ts";
import { beaufortForce, BEAUFORT } from "../weather/beaufort.ts";
import { lookOf, type Captain, type Decision, type Look, type PlanKind, type Strategy, type Why } from "../orders/captain.ts";
import { gunsOf } from "../orders/guns.ts";
import { menOut, rulingsOf } from "../orders/rulings.ts";
import { broadsideAt, reachOf, type RangeBand } from "../orders/tactics.ts";
import { GUN_KINDS, nominalLb } from "../ship/guns.ts";
import { presetSet } from "../ship/ship.ts";
import type { ShipClass } from "../ship/types.ts";
import type { Vessel, World } from "../orders/world.ts";
import { aboutWords } from "./situation.ts";

export interface Brief {
  /** Who he is, what the exercise is, and its rules. */
  role: string;
  temperament: string;
  /** The other ship as seen from his deck: where she lies, the range, her course, her sail, her guns. */
  her: string;
  /** The gauge, the breeze, and the heel against either ship's guns. */
  wind: string;
  /** The guns' reach and weight, his people, and what he has heard of hers. */
  guns: string;
  /** Raking, either way. */
  rake: string;
  /** His damage as ruled, hers, the powder left, the time left. */
  state: string;
  /** His strategy and the plan in hand, with how long it has run. */
  plan: string;
  /** What made him stop and ask. */
  why: string;
}

/** The plans in the period's terms: what each does and what it costs. The options' wording is part of every recorded request. */
export const PLAN_NOTES: Record<PlanKind, string> = {
  close: "Bear down and close the range, where even a raw crew hits and carronades bear; at the cost of taking her fire on the way in.",
  "engage-abeam": "Lie abeam of her at about the present range and exchange broadsides, every gun of one side bearing.",
  "stand-off": "Keep at long range, where heavier long guns tell and a raw crew is least exposed, and fire at her rigging to cripple her.",
  "weather-gauge": "Work to windward of her: the weather gauge lets a captain choose when to engage and how close.",
  rake: "Cross her bow or stern and fire down her length, where she cannot answer: the most destructive fire there is.",
  "bring-to-bear": "Turn so that our broadside bears on her before she can rake us or slip out of our arc.",
  "haul-off": "Haul off and open the range: to escape a rake, to repair, or to keep clear of the half-cable limit.",
};

export const STRATEGY_NOTES: Record<Strategy, string> = {
  "weather-gauge": "Hold the weather gauge, so that she chooses when and how close to fight; her smoke blows down on the enemy.",
  leeward: "Fight from leeward at long range: the heeled weather guns reach farther, the smoke clears sooner, and she can bear away to break off.",
  close: "Bear down and close quickly, where carronades bear and a raw crew can hardly miss.",
};

/** The plan in hand, as he would say it. */
export const PLAN_WORDS: Record<PlanKind, string> = {
  close: "close her", "engage-abeam": "lie abeam of her and engage", "stand-off": "stand off at long range", "weather-gauge": "win the weather gauge",
  rake: "cross her bow or stern and rake her", "bring-to-bear": "turn to bring our broadside to bear", "haul-off": "haul off and open the range",
};
const STRATEGY_WORDS: Record<Strategy, string> = { "weather-gauge": "hold the weather gauge", leeward: "fight from leeward at long range", close: "close her quickly" };

const WHY_WORDS: Record<Why, string> = {
  start: "The fight is beginning: how to set about it.",
  review: "A routine look at whether the plan still serves.",
  raked: "She is raking us, or is about to.",
  "rake-chance": "A chance to rake her has come.",
  "she-altered": "She has altered course.",
  assumption: "What the plan counted on no longer holds.",
  succeeded: "The plan has done what it set out to do.",
  reflex: "A reflex took over: the plan is to be taken up again or changed.",
  ruling: "The umpires have ruled heavy damage aboard us.",
};

const UNITS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

/** A whole number under a hundred in words: "thirty-two". */
export function numberWords(n: number): string {
  if (n < 20) return UNITS[n] ?? "many";
  if (n >= 100) return "many";
  const t = TENS[Math.floor(n / 10)]!, u = n % 10;
  return u ? `${t}-${UNITS[u]}` : t;
}

const noFigures = (s: string) => s.replace(/\d+/g, (d) => numberWords(Number(d)));
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "eighteen-pounders": the heaviest long gun she carries. */
function longGuns(cls: ShipClass): string {
  const kinds = (cls.armament ?? []).map((g) => GUN_KINDS[g.kind]!).filter((k) => !k.carronade);
  const top = kinds.sort((a, b) => b.shotLb - a.shotLb)[0];
  return top ? `${numberWords(nominalLb(top))}-pounders` : "guns";
}
const hasCarronades = (cls: ShipClass) => (cls.armament ?? []).some((g) => GUN_KINDS[g.kind]!.carronade);

const BAND_WORDS: Record<RangeBand, string> = {
  beyond: "beyond the reach of either ship's guns",
  long: "at long range",
  carronade: "within carronade range",
  close: "at close range",
  "too-close": "near the half-cable limit",
};

/** "on our lee bow", "right ahead": where a ship at relative bearing `rel` lies, the wind at `windRel` on our bow. */
function whereWords(rel: number, windRel: number): string {
  const b = Math.abs(rel);
  if (b <= 15) return "right ahead";
  if (b >= 165) return "right astern";
  const part = b <= 67.5 ? "bow" : b <= 112.5 ? "beam" : "quarter";
  const weather = Math.sign(rel) === Math.sign(windRel) ? "weather" : "lee";
  return `on our ${weather} ${part}`;
}

/** How she heads, against us: "crossing ahead of us", "on a parallel course", "closing end on". */
function headingWords(l: Look, other = "us"): string {
  const d = Math.abs(norm180(l.her.heading - l.me.heading));
  const closing = l.f.closingKn > 0.75 ? "closing" : l.f.closingKn < -0.75 ? "opening" : "holding";
  const crossing = Math.abs(l.f.myAspect) < 60 ? `crossing ahead of ${other}` : Math.abs(l.f.myAspect) > 120 ? `crossing astern of ${other}` : `standing across ${other === "us" ? "our" : other} course`;
  const course = d < 25 ? "on much the same course" : d > 155 ? (Math.abs(l.f.herBearing) < 45 ? "heading end on toward us" : "on an opposite course") : crossing;
  return `${course}, the range ${closing}`;
}

/** The gun-crews' skill in words. */
const peopleWords = (g: number) => (g < 0.35 ? "new to the guns, slow and wild at long range" : g < 0.7 ? "fair hands at the guns" : "smart at the guns");

/** A share as a man would put it. */
const shareWords = (s: number) => (s > 0.85 ? "nearly all" : s > 0.6 ? "most" : s > 0.35 ? "about half" : s > 0.1 ? "little" : "almost none");

function damageWords(v: Vessel): string {
  const r = v.rulings;
  if (!r || (!menOut(v) && !r.dismounted.length && !r.cut.length && !r.wheel && !r.leaks)) return "no damage ruled";
  const out = menOut(v) / v.cls.complement;
  const parts = [out === 0 ? null : out < 0.08 ? "a few men ruled out of action" : out < 0.2 ? "many men ruled out of action" : "a great part of the people ruled out of action"];
  if (r.dismounted.length) parts.push("guns dismounted");
  if (r.cut.length) parts.push("braces cut");
  if (r.wheel) parts.push("the wheel shot away");
  if (r.leaks) parts.push("shot between wind and water");
  if (r.beaten) parts.push("ruled beaten");
  return parts.filter(Boolean).join(", ");
}

function timeWords(world: World): string {
  const ex = world.exercise;
  if (!ex) return "";
  if (!ex.progress.started) return " Time: the exercise not yet begun.";
  if (ex.limit === null) return "";
  const left = ex.limit - (world.t - (ex.progress.startT ?? 0));
  return left <= 0 ? " Time: the exercise's time has run out." : ` Time: ${aboutWords(left)} left of the exercise.`;
}

/** The brief for one decision: everything he knows, in words. */
export function captainBrief(world: World, v: Vessel, c: Captain, d: Pick<Decision, "why">): Brief {
  const l = lookOf(world, v, c);
  if (!l) throw new Error(`${v.ship.name}'s captain does not see his enemy`);
  const { f, enemy } = l;
  const windRel = norm180(f.wind.from - l.me.heading);
  const raw = (l.skill.gunnery ?? l.skill.training) < 0.35;
  const role = `Captain of the ${v.ship.name}, a frigate of ${numberWords(v.cls.guns)} guns, a capable officer with a ${raw ? "new and raw" : "steady"} ship's company. A sham fight with blank powder against the ${enemy.ship.name}, a frigate of ${numberWords(enemy.cls.guns)} guns; umpires rule the damage. Not to close within half a cable.`;
  const temperament = c.temperament === "eager" ? "Eager; he would rather fight close." : "Careful; he would rather choose his moment.";
  const sail = presetSet(enemy.ship, enemy.cls);
  const inReach = f.band !== "beyond";
  const herGuns = !f.herSide ? "none of her guns bear on us" : inReach ? `her ${f.herSide} guns bear on us` : `her ${f.herSide} side toward us`;
  const her = `The ${enemy.ship.name}: ${whereWords(f.herBearing, windRel)}, ${BAND_WORDS[f.band]}; ${headingWords(l)}; ${sail ? `under ${sail}` : "her sails being worked"}; ${herGuns}.`;
  const gauge = f.gauge === "mine" ? "we hold the weather gauge" : f.gauge === "hers" ? "she holds the weather gauge" : "neither ship holds the weather gauge";
  const breeze = BEAUFORT[beaufortForce(f.wind.kn)]?.name ?? "a breeze";
  const heel = !inReach ? [] : [f.myHeel !== "ok" ? `our heel puts our guns ${f.myHeel === "short" ? "short of her" : "over her"}` : null, f.herHeel !== "ok" ? `her heel puts her guns ${f.herHeel === "short" ? "short of us" : "over us"}` : null].filter(Boolean);
  const wind = `${capital(gauge)}. ${capital(breeze)}; ${heel.length ? heel.join(", ") : "neither ship heels too far to fight"}.`;
  const mine = reachOf(v.cls).long, theirs = reachOf(enemy.cls).long;
  const reach = theirs > mine * 1.03 ? `her ${longGuns(enemy.cls)} outrange our ${longGuns(v.cls)}` : mine > theirs * 1.03 ? `our ${longGuns(v.cls)} outrange her ${longGuns(enemy.cls)}` : `her ${longGuns(enemy.cls)} and our ${longGuns(v.cls)} carry about as far`;
  // Out of range neither broadside carries: they are weighed as they would be at long range, within both ships' reach.
  const at = inReach ? "at this range" : "at long range", long = Math.min(mine, theirs) * 0.95;
  const [my, hersLb] = inReach ? [f.myBroadside, f.herBroadside] : [broadsideAt(v.cls, long), broadsideAt(enemy.cls, long)];
  const weight = hersLb > my * 1.3 ? `${at} her broadside is much the heavier` : hersLb > my * 1.05 ? `${at} her broadside is the heavier`
    : my > hersLb * 1.3 ? `${at} our broadside is much the heavier` : my > hersLb * 1.05 ? `${at} our broadside is the heavier` : `${at} the broadsides are about equal`;
  const carr = hasCarronades(v.cls) && (f.band === "close" || f.band === "carronade") ? "; close in, our carronades narrow the gap" : "";
  const rumour = c.believes === "smart" ? `We have heard the ${enemy.ship.name}'s people are smart at their guns.` : c.believes === "raw" ? `We have heard the ${enemy.ship.name}'s people are raw at their guns.` : `We know nothing of how the ${enemy.ship.name}'s people serve their guns.`;
  const guns = `${capital(reach)}; ${weight}${carr}. Our people are ${peopleWords(l.skill.gunnery ?? l.skill.training)}. ${rumour}`;
  const rakes = [f.iRake ? `we lie across her ${f.iRake}, raking her` : f.iWillRake ? `we shall cross her ${f.iWillRake} within the minute` : null,
    f.sheRakes ? `she lies across our ${f.sheRakes}, raking us` : f.sheWillRake ? `she will cross our ${f.sheWillRake} within the minute` : null].filter(Boolean);
  const rake = rakes.length ? `${capital(rakes.join("; "))}.` : "Neither ship rakes the other, or will within the minute.";
  const powder = gunsOf(v).powder;
  const state = `Our state: ${damageWords(v)}. Hers: ${damageWords(enemy)}.${powder ? ` Powder: ${shareWords(powder.left / Math.max(1, powder.issued))} left.` : ""}${timeWords(world)}`;
  const strategy = c.strategy ? `Our strategy: ${STRATEGY_WORDS[c.strategy]}. ` : "";
  const plan = `${strategy}The plan in hand: ${c.plan ? `${PLAN_WORDS[c.plan.kind]}, for ${aboutWords(world.t - c.plan.since)}` : "none yet"}.`;
  const all: Brief = { role, temperament, her, wind, guns, rake, state, plan, why: WHY_WORDS[d.why] };
  return Object.fromEntries(Object.entries(all).map(([k, s]) => [k, noFigures(s)])) as unknown as Brief;
}

/** The strategy question's case: the same facts as a general case, as the books put it, with no names. */
export function doctrineCase(world: World, v: Vessel, c: Captain): string {
  const l = lookOf(world, v, c);
  if (!l) throw new Error(`${v.ship.name}'s captain does not see his enemy`);
  const { f, enemy } = l;
  const lighter = reachOf(enemy.cls).long > reachOf(v.cls).long * 1.03 || enemy.cls.guns > v.cls.guns;
  const raw = (l.skill.gunnery ?? l.skill.training) < 0.35 ? "a raw crew" : (l.skill.gunnery ?? l.skill.training) < 0.7 ? "a fair crew" : "a smart crew";
  const hers = c.believes === "smart" ? "a smart crew" : c.believes === "raw" ? "a raw crew" : "a crew of unknown quality";
  const ships = lighter ? `A frigate with lighter guns and ${raw} meets a larger frigate with heavier guns and ${hers}` : `A frigate with ${raw} meets another of much her own force with ${hers}`;
  const breeze = BEAUFORT[beaufortForce(f.wind.kn)]?.name ?? "a breeze";
  const where = f.gauge === "mine" ? "She is to windward" : f.gauge === "hers" ? "She is to leeward" : "Neither holds the weather gauge; she is";
  const off = f.range > 3000 ? "some miles off" : f.range > 1200 ? "a mile or so off" : f.range > 400 ? "within long gun-shot" : "close aboard";
  const other = lighter ? "the larger ship" : "the other ship";
  const heading = headingWords(l, "her").replace(/\btoward us\b/, "toward her");
  return noFigures(`${ships}, in a ${breeze}. ${where} ${off}, and ${other} is ${heading}. The damage is ruled by umpires, and closing within half a cable is forbidden. How should she fight?`);
}
