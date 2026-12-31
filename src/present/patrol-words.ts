/**
 * What is said of the patrol lugger on deck (docs/design/the-patrol-lugger.md), for each `NightPatrol` event: in the
 * officers' voices (docs/references/period-language.md). The order that would do what an officer proposes is in brackets.
 */
import * as Maths from "../core/maths.ts";
import { compassWords, describeRelative } from "../core/angles.ts";
import { numberWords } from "../core/words.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { aboutTimeWords } from "../core/clock.ts";
import type { BerthCost, NightFacts } from "../orders/patrol-counsel.ts";
import type { Coming } from "../orders/patrol-watch.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** A range by guess (nm), as said: "two miles and a half", "a mile", "six cables". */
function guess(nm: number): string {
  if (nm >= 1.25 && nm < 2) return "a mile and a half";
  if (nm >= 1.25) return `${numberWords(Math.floor(nm))} mile${Math.floor(nm) === 1 ? "" : "s"}${nm % 1 ? " and a half" : ""}`;
  const cables = Math.round(nm * 10);
  return cables >= 9 ? "a mile" : cables === 5 ? "half a mile" : `${numberWords(cables)} cable${cables === 1 ? "" : "s"}`;
}

/** The compass point her course is nearest, of eight, as "the eastward". */
const WAYS = ["northward", "north-eastward", "eastward", "south-eastward", "southward", "south-westward", "westward", "north-westward"];
const toward = (course: number) => `the ${WAYS[Math.round((((course % 360) + 360) % 360) / 45) % 8]}`;

export function patrolWords(d: Record<string, unknown>): string {
  const where = d.rel === undefined ? "" : describeRelative(Number(d.rel)), range = guess(Number(d.range ?? 0));
  switch (d.what) {
    case "sighted": return `Two lights, sir, one over the other, ${where}. That will be the lugger they told us of: ${range} off, by guess, and standing to ${toward(Number(d.course))}.${lantern(d)}`;
    case "again": return d.dark ? `There she is again, sir, ${where}, and no light on her: ${range} off, and heading to ${toward(Number(d.course))}.` : `The lugger's lights again, sir, ${where}: ${range} off, by guess, and standing to ${toward(Number(d.course))}.${lantern(d)}`;
    case "hull": return `I can make out the lugger herself, sir, ${where}: she's dark, and no more than ${range} off.`;
    case "lights-gone": return d.near ? `The lugger's lights are gone, sir, ${where}. She has put them out, or the point has shut her in: I can't tell which.` : `I've lost the lugger's lights, sir. They were ${where}.`;
    case "lost-dark": return `I've lost her again, sir, ${where}. She's showing no light.`;
    case "drawn-off": return `The lugger's lights are out of sight, sir, ${where}.`;
    case "altered": return `The lugger has altered, sir: she's heading straight for us, ${range} off.`;
    case "turned": return `The lugger has turned${d.comes ? " back" : ""}, sir, ${where}: she's standing to ${toward(Number(d.course))}, and ${d.comes ? "coming our way" : "away from us"}. ${cap(range)} off, by guess.`;
    case "by": return `The lugger's gone by, sir, and is drawing away ${where}. She was ${guess(Number(d.nearest))} off at the nearest${d.altered ? `, and came our way for a time, ${d.answered ? "and went on" : "but I don't think she made us out"}.` : d.answered ? "." : ", and never altered: she has not seen us."}${d.answered ? " She has had our answer, and lets us be." : ""}`;
    case "passing": return passing(d);
    case "challenge": return `The lugger's hove to ${where}, sir, and showing a light, once and twice and once again. That's the night's signal, and we haven't the answer. Any light might bring her closer to ask; none, and she'll know us. (show two lights${d.riding ? "; or slip the cable" : ""}; or beat to quarters)`;
    case "hail": return `She's hailing us in French, sir, ${where}, close to: what ship, and where from? (hail her in French; or beat to quarters)`;
    case "satisfied": return "She has taken it, sir. They bid us good night, and tell us to show a light another time. She's filling, and lighting her lanterns.";
    case "alarm": return `A gun, sir, ${where}! And a blue light, and there go two rockets. ${d.by === "boat" ? "They've seen the boat." : "They've seen us."} Every soul on this coast will be awake.`;
    case "shore-alarm": return `A musket, sir, ${where}, and they've put fire to something by ${d.name}: there's a blaze going up. They've made us out from the shore, and every soul on this coast will be awake.`;
    case "berths": return berthsWords(d.costs as BerthCost[], d.night as NightFacts);
    case "berths-boat": return boatsBerth(d.costs as BerthCost[], d.night as NightFacts);
    case "left-to-do": return leftToDo(d);
    case "boat-taken": return `Musketry, sir, ${where}, and shouting. It's the lugger, and I'm afraid she has our boat.`;
    case "boat-seen": return `Our boat, sir, ${where}: Mr Lisle's coming off.`;
    case "boat-light": return d.again ? `The ${d.name}'s lantern again, sir, ${where}. She's not found us yet.` : `A lantern, sir, low on the water, ${where}, and gone again. That's the ${d.name}, looking for us. ${d.between ? "I'd not answer her yet, sir: the lugger lies between, and would see our light first." : "(show one light)"}`;
    case "shifted": return `We're off the place where we put the ${d.name} in the water, sir. That's where she'll look for us, unless we show her a light when she comes.`;
    case "set-off": return `We're ${guess(Maths.hypot(Number(d.dx), Number(d.dy)) / NAUTICAL_MILE)} off the place where we put the ${d.name} in the water, sir: it bears ${compassWords(ways(d))}. She'll not find us here. Shall we work back to it? (${backTo(d.berth)})`;
    default: return "";
  }
}

const ways = (d: Record<string, unknown>) => (Maths.atan2(Number(d.dx), Number(d.dy)) * 180) / Math.PI;
const backTo = (berth: unknown) => (berth ? `make for ${berth}` : "take us closer to the land");

/** What the master would do with the boat away on her errand, and the lugger not upon us. */
export function boatAwayAdvice(h: { name: string; dx: number; dy: number; off: number; berth?: string }): string {
  if (h.off < 0.3 * NAUTICAL_MILE) return "I'd lie where we are, sir, and dark: this is where she'll look for us. Three lights would tell her to lie close, if the lugger comes near her. (show three lights)";
  return `I'd work back to where we put the ${h.name} in the water, sir: it bears ${compassWords(ways(h))}, ${guess(h.off / NAUTICAL_MILE)} off, and she'll look for us there. (${backTo(h.berth)})`;
}

/** Whether the lugger might make us out, darkened: how far off, under sail and furled. */
export const luggerSees = (night: NightFacts): string => `The lugger might make us out at about ${guess(night.sail / NAUTICAL_MILE)} under sail, or ${guess(night.bare / NAUTICAL_MILE)} with the sails furled; showing a light, from as far as she can see one.`;

/** What a light to the boat would do, she being away and the lugger seen. */
const lantern = (d: Record<string, unknown>) => !d.boat ? "" : d.between ? " I'd show the boat no lantern, sir: the lugger lies between, and would see it first." : " Three lights would tell the boat to lie close. (show three lights)";

function passing(d: Record<string, unknown>): string {
  const n = Number(d.minutes), when = n <= 2 ? "in a minute or two" : `in ${n < 8 ? numberWords(n) : `about ${numberWords(Math.round(n / 5) * 5)}`} minutes`;
  const lights = d.lights ? " And we've our lights showing. (darken ship)" : "";
  if (d.answered && d.band !== "clear") return `The lugger will come by us again, sir, ${when}. She has had our answer, and should let us be: it's the boat I'd keep out of her way.`;
  switch (d.band) {
    case "aboard": return `If the lugger holds on she'll be right on top of us, sir, ${when}. ${d.riding ? "We lie still, or we slip and get out of her road, and she may see our canvas against the sky. (slip the cable)" : typeof d.course === "number" ? `Shall we bear out of her road? (steer ${compassWords(d.course)})` : "There's no water, or no wind, to get out of her road by. Shall we heave to, dark, and hope she goes by? (heave to)"}${lights}`;
    case "close": return `The lugger will pass within two or three cables of us, sir, ${d.side === "inshore" ? "and inside us, with the open sea behind us" : "to seaward, and we've the land at our back"}, ${when}.${d.side === "inshore" ? " She'd see us plain enough from there, I think." : d.riding && d.sails === false ? " I think she'd make us out at that, dark as we are." : " She'd see our sails."}${lights}`;
    case "half-mile": return `The lugger should pass us half a mile off, sir, ${d.side === "inshore" ? "inside us" : "to seaward"}, ${when}.${d.riding && !d.lights && d.side !== "inshore" ? " Lying as we are, with the land at our back, I think she'd go by." : ""}${lights}`;
    default: return `The lugger will go well clear of us, sir, if she holds on.${lights}`;
  }
}


const fathoms = (m: number) => numberWords(Math.round(m / 1.8288));
/** Cables under a mile, miles and quarters over it. */
function far(nm: number): string {
  if (nm < 0.95) return guess(nm);
  const q = Math.round(nm * 4), whole = Math.floor(q / 4), part = ["", " and a quarter", " and a half", " and three quarters"][q % 4];
  return whole === 1 ? `a mile${part}` : `${numberWords(whole)} miles${part}`;
}
/** A boat's pull, to five minutes: "a quarter of an hour's pull". */
const pullWords = (min: number) => { const m = Math.max(5, Math.round(min / 5) * 5); return m === 15 ? "a quarter of an hour's" : m === 30 ? "half an hour's" : m === 45 ? "three quarters of an hour's" : `${numberWords(m)} minutes'`; };
const short = (b: BerthCost) => b.name.replace(/ berth$/, "");
const ROAD = { outside: "lies outside the lugger's road", in: "lies square in the lugger's road", inside: "lies inside the lugger's road" };

/** The master on the berths: what each has of water, room and company, and where he would lie, for the ship's sake. */
export function berthsWords(costs: BerthCost[], night: NightFacts): string {
  const each = costs.map((b) => `${cap(short(b))}, ${far(b.off)} off the shore, ${ROAD[b.road]}, with ${pullWords(b.pull)} pull to the beach${b.road === "outside" ? ", across her road both ways" : ""}.`);
  const best = costs.reduce((a, b) => (b.off > a.off ? b : a)), least = costs.reduce((a, b) => (b.off < a.off ? b : a));
  const water = `There's water enough in them all: ${fathoms(least.low)} fathoms in ${short(least)} at the bottom of the ebb.`;
  const why = night.onshore ? `But the wind's on the land: if we had to run from ${short(least)} we'd be clawing off with a point on either hand. I'd lie in ${short(best)}` : `I'd lie in ${short(best)}, for the sea room`;
  return `There are ${numberWords(costs.length)} berths on the chart, sir. ${each.join(" ")} ${water} ${why}.`;
}

/** The first lieutenant on the berths: how far she shows on such a night, what the watch-house can see, and where he would lie, for the boat's sake. */
export function boatsBerth(costs: BerthCost[], night: NightFacts): string {
  const sail = guess(night.sail / NAUTICAL_MILE), bare = guess(night.bare / NAUTICAL_MILE), near = costs.reduce((a, b) => (b.off < a.off ? b : a)), house = near.house;
  const sky = `${night.overcast ? "It's thick overhead, sir" : "It will be a clear night, sir, all stars"}, and quite dark by ${hour(night.dark).replace(/ in the .*| o'clock.*/, "")}. After that a ship under topsails won't show beyond ${sail}, nor beyond ${bare} with everything furled`;
  const shore = !house ? "" : ` ${cap(house.name)} is ${guess(house.m / NAUTICAL_MILE)} from ${near.name}: ${house.bare ? "they'd see us there, furled or not" : house.sail ? "they'd see our topsails coming in, though not the ship once she's furled" : "they'd not see us there in the dark"}.`;
  // A berth beyond the watch-house's sight by less than she may overrun it by, coming to: two cables and a half.
  const scant = costs.filter((b) => b.house && !b.house.sail && b.house.m < night.sail + 0.25 * NAUTICAL_MILE && b !== near).map((b) => ` ${cap(short(b))} is ${guess(b.house!.m / NAUTICAL_MILE)} from it, which leaves us little to spare if we overrun it with sail set.`).join("");
  return `${sky}.${shore}${scant} I'd lie in ${short(near)}, for the boat's sake: the lugger can take the boat, and she can't take us. But whichever it is, I'd see her go by before we crossed her road with sail set. (${costs.map((b) => `make for ${b.name}`).join("; ")})`;
}

/** The alarm given: what is still open to the captain. */
function leftToDo(d: Record<string, unknown>): string {
  if (d.left === "in") return `Mr Lisle will have seen that, sir. If he has not put them ashore he'll bring them back to where he left us; if he has, there'll be soldiers on that beach in half an hour. One light will call him off, and the lugger may see it as well. (show one light)`;
  if (d.left === "off") return `The ${d.name}'s off the beach, sir: it's only to find her before the lugger does. One light will show her where we are. (show one light)`;
  const go = d.riding ? "slip the cable; set topsails; then stand out to sea" : "stand out to sea";
  return d.again !== undefined
    ? `There's no landing them while the coast's awake, sir. We could get out of sight of it, and come in again for ${hour(Number(d.again))}: if the beach is quiet by then their friends will show the light once more. (${go})`
    : `There'll be no landing them tonight now, sir. We had best be out of sight of the land by daylight. (${go}; or come back tomorrow)`;
}
const hour = (t: number) => aboutTimeWords(t).replace(/^about /, "");

/** "What would you advise?" with the lugger upon us: what he would do about her, and the order for it. */
export function comingWords(c: Coming): string {
  const lights = c.lights ? "Darken ship first, sir. " : "", when = c.minutes <= 2 ? "in a minute or two" : `in ${c.minutes < 8 ? numberWords(c.minutes) : `about ${numberWords(Math.round(c.minutes / 5) * 5)}`} minutes`;
  const french = c.french ? `${c.french.replace(/^The /, "the ")}` : "";
  switch (c.how) {
    case "challenge": return `Show her two lights, sir. It won't be the right answer, but it will bring her within hail${french ? `, and ${french} may talk us by` : ""}. If we show nothing, or draw off, she'll know us for an enemy. (show two lights)`;
    case "hail": return french ? `Let ${french} answer her, sir, and quickly. (hail her in French)` : "We've nobody aboard with the French to answer her, sir. I'd beat to quarters. (beat to quarters)";
    case "seen": return `She has put out her lights and she's coming for us, sir: she has seen us, and if we run she'll know us for an enemy. I'd ${c.lying ? "lie as we are" : "heave to"}, like an honest trader, and be ready with an answer when she asks who we are.${c.lying ? "" : " (heave to)"}`;
    case "knows-us": return `She'll be by us ${when}, sir. She has had our answer, and should let us be. I'd stand on, and show the boat no lantern while she's near.`;
    case "in-her-road":
      if (c.riding) return c.minutes >= SLIP_IN ? `${lights}She has her lights up, sir, so I don't think she has seen us, but she'll be on us ${when}. I'd slip, and get out of her road while there's time. (slip the cable)` : `${lights}There's no time to slip, sir: she'd see our canvas. I'd lie as we are, dark, and hope she goes by.`;
      return `${lights}She has her lights up, sir, so I don't think she has seen us, but she'll be on us ${when}. ${c.course === undefined ? "There's no water, or no wind, to get out of her road by. I'd heave to, dark, and hope she goes by. (heave to)" : `I'd get out of her road, and let her go by. (steer ${compassWords(c.course)})`}`;
  }
}
/** To slip, and be out of her road with sail set, he wants so many minutes. ESTIMATE. */
const SLIP_IN = 5;
