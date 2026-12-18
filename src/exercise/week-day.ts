/**
 * The day of the week (docs/design/the-week.md, model 9; WK5): the morning's choices, and a day left to the
 * officers resolved by the week's dice, weighted by the district's attention, and reported in the first
 * lieutenant's words that evening. The day taken in hand (an episode) comes with WK7; the temptations with WK8.
 */
import { Rng } from "../core/rng.ts";
import { compassWords } from "../core/angles.ts";
import { beaufortName } from "../weather/beaufort.ts";
import { place } from "../coast/places.ts";
import { DISTRICTS, districtOf, reachable, type DistrictId } from "./week-bay.ts";
import { NOISE, quietDay, raise, REST, type Attention } from "./week-attention.ts";
import { isLeeShore, type Choice, type Outcome, type Week } from "./week.ts";
import { patrolWords, setPatrols, stepWarship } from "./week-patrols.ts";

export type { Choice } from "./week.ts";

/** The batteries the week knows, by T85's ids, as the first lieutenant names them. */
export const BATTERY_NAMES: Readonly<Record<string, string>> = {
  brehat: "the battery at Bréhat", "saint-quay": "the battery at Saint-Quay", roselier: "the battery on the Pointe du Roselier",
  erquy: "the battery on the Cap d'Erquy", "la-latte": "Fort-la-Latte",
};

/** The morning's choices: the offing always; and for each district she can reach by the evening, the rest. */
export function morningChoices(week: Week): Choice[] {
  const out: Choice[] = [{ kind: "offing" }];
  const reach = reachable(week.station, week.weather[week.day - 1]!);
  for (const d of DISTRICTS) {
    if (!reach.includes(d.id)) continue;
    out.push({ kind: "show", district: d.id });
    for (const harbour of d.harbours) out.push({ kind: "look", district: d.id, harbour });
    for (const battery of d.batteries) if (week.targets[battery] === "standing") out.push({ kind: "raid", district: d.id, battery });
  }
  return out;
}

/** The day's own dice: from the week's seed and the day, so a day is the same however the week is taken up again. */
const diceOf = (week: Week) => new Rng(week.seed * 7919 + 1000 + week.day);

/** The alarm given at a district's post spreads along the coast by the evening: every district a little (model 4). */
function alarmAlong(att: Attention): void {
  for (const d of DISTRICTS) att[d.id] = Math.min(1, att[d.id] + NOISE.alarm);
}

/** How roused a district is above the coast's ordinary watch, 0 to 1. */
const roused = (week: Week, d: DistrictId) => Math.max(0, (week.attention[d] - REST) / (1 - REST));

/** A raid left to the officers carries the battery this often at the ordinary watch, and this much less when roused (ESTIMATES). */
const RAID_CARRIES = 0.6, RAID_ROUSED = 0.75;

/** Each armed craft lying under the battery takes this share off a raid's chance of carrying it (ESTIMATE). */
const PATROL_GUARDS = 0.25;

/** What a raid costs: so many chances of a man wounded and of a man killed, each likelier where the coast is roused (ESTIMATES). */
const WOUND_ROLLS = 4, KILL_ROLLS = 2;

/** So many men, in words: "one man", "three men". */
const men = (n: number) => (n === 1 ? "one man" : `${["no", "one", "two", "three", "four", "five", "six"][n] ?? n} men`);
const capital = (s: string) => `${s[0]!.toUpperCase()}${s.slice(1)}`;

function costWords(wounded: number, killed: number): string {
  if (!wounded && !killed) return "No one hurt, sir.";
  if (!killed) return `${capital(men(wounded))} wounded, sir.`;
  return `${capital(men(killed))} killed${wounded ? ` and ${men(wounded)} wounded` : ""}, sir.`;
}

/**
 * A day left to the officers: the choice must be one offered this morning. It is resolved by the day's dice, the
 * week changed by it (where she lies, the attention, the battery's state, her hurt), the quiet districts settle, the
 * day logged, and the week goes on to the next morning. The evening report in the first lieutenant's words.
 */
export function reportDay(week: Week, choice: Choice): { outcome: Outcome; words: string } {
  if (!morningChoices(week).some((c) => JSON.stringify(c) === JSON.stringify(choice))) throw new Error(`not offered this morning: ${JSON.stringify(choice)}`);
  const rng = diceOf(week), att = week.attention;
  let outcome: Outcome, said: string;
  if (choice.kind === "offing") {
    let mended = 0;
    for (let i = 0; i < week.wounded; i++) if (rng.chance(0.5, "week: a wounded man mends")) mended++;
    week.wounded -= mended;
    outcome = "quiet";
    said = `A quiet day in the offing, sir: nothing seen, and nothing saw us.${mended ? ` ${capital(men(mended))} back to duty from the surgeon's list.` : ""}`;
  } else {
    const d = districtOf(choice.district), post = place(d.post).name, patrols = week.patrols[d.id] ?? [];
    const corvette = week.corvette && week.corvette.from <= week.day && week.corvette.searching === d.id;
    if (corvette) {
      // Met by the officers, the corvette is kept away from: an even fight, and the orders forbid it (model 5).
      raise(att, d.id, "seen-by-day");
      outcome = "avoided";
      said = `A French corvette was off ${d.name}, sir, sixteen guns or so, out of Saint-Malo by her look: we kept away from her, as the orders say, and did nothing there.`;
    } else if (choice.kind === "show") {
      raise(att, d.id, "seen-by-day");
      alarmAlong(att);
      outcome = "seen";
      said = `We stood in off ${d.name} at noon, sir, and were seen: the smoke went up on ${post}, and along the coast after it. We hauled off before the light went.`;
    } else if (choice.kind === "look") {
      raise(att, d.id, "seen-by-day");
      alarmAlong(att);
      outcome = "looked";
      said = `We looked into ${place(choice.harbour).name} at noon, sir: fishing boats and a coaster or two, nothing armed. They saw us, and the smoke went up on ${post}.`;
    } else {
      const r = roused(week, d.id), name = BATTERY_NAMES[choice.battery] ?? choice.battery;
      const armed = patrols.filter((p) => p !== "chasse-maree").length;
      const carried = rng.chance(RAID_CARRIES * (1 - RAID_ROUSED * r) * (1 - PATROL_GUARDS * armed), "week: the raid carries the battery");
      let wounded = 0, killed = 0;
      for (let i = 0; i < WOUND_ROLLS; i++) if (rng.chance(0.15 + 0.3 * r, "week: a man wounded")) wounded++;
      for (let i = 0; i < KILL_ROLLS; i++) if (rng.chance(0.05 + 0.15 * r, "week: a man killed")) killed++;
      week.wounded += wounded;
      week.killed += killed;
      raise(att, d.id, carried ? "destroyed" : "raid");
      alarmAlong(att);
      if (carried) week.targets[choice.battery] = "destroyed";
      outcome = carried ? "destroyed" : "beaten-off";
      said = carried
        ? `We landed the party under ${name} at dawn, sir, and carried it: the guns spiked and the magazine blown. ${costWords(wounded, killed)}`
        : `We tried ${name} at dawn, sir, and were beaten off: they were awake and ready for us. ${costWords(wounded, killed)}`;
      if (patrols.length) said += ` ${capital(patrolWords(patrols))} lay under the battery and gave the alarm.`;
    }
    if (patrols.length && outcome !== "avoided" && choice.kind !== "raid") said += ` ${capital(patrolWords(patrols))} came out to look at us, and ran back in under the guns.`;
  }
  quietDay(att, choice.kind === "offing" ? [] : [choice.district]);
  week.station = choice.kind === "offing" ? "offing" : choice.district;
  const words = `First lieutenant: ${said}`;
  week.log.push({ day: week.day, choice, how: "reported", outcome, words });
  stepWarship(week, choice.kind === "offing" ? undefined : choice.district);
  week.day++;
  setPatrols(week);
  return { outcome, words };
}

/**
 * The morning report at eight (model 9): the master on the day's wind, and the first lieutenant on the ship and the
 * news. What the captain has learned (model 8) joins the news with WK8.
 */
export function morningReport(week: Week): string[] {
  const w = week.weather[week.day - 1]!;
  const lee = isLeeShore(w.from) ? " It's blowing onto the land: I'd keep the sea today, sir." : "";
  const ship = week.wounded ? `${capital(men(week.wounded))} on the surgeon's list, sir.` : "All well aboard, sir.";
  return [
    `Master: The wind's ${compassWords(w.from)} this morning, sir, a ${beaufortName(w.force)}.${lee}`,
    `First lieutenant: ${ship} Nothing yet from the shore.`,
  ];
}
