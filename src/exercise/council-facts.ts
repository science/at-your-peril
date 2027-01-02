/**
 * What each man at the captain's table knows (docs/design/the-council.md, C2; T227): read from the week and the career alone. Each fact has who knows it, where it
 * came from and, if it was learned, its day, so that the captain may weigh it. Some are false, as the week has them (`Known.false`, `PilotsWord.false`), and nothing here says
 * which. What the French alone know (their attention, their craft, the warships, the weather to come) is in no fact, nor what lies unseen in a harbour, but by the pilot's word
 * of it (test/exercise/council-facts.test.ts). What the men make of these, and how they say it, is council-words.ts.
 */
import { compassWords } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { place } from "../coast/places.ts";
import { DEFAULT_NAME, PELICAN_PEOPLE, type Career, type Person, type Role } from "./career.ts";
import { coveOf, DAY_HOURS, DISTRICTS, passage, passageHours, type DistrictId, type Station } from "./week-bay.ts";
import { marinesLeft, sergeantLost } from "./promises.ts";
import { onList, spokesman } from "./royalists.ts";
import { COVE_DISTRICT } from "./week-attention.ts";
import { weekChart, type WeekChart } from "./week-chart.ts";
import { BATTERY_NAMES, dayName, GUARDS, NO_LANDING_FORCE, shelters, temptationWords } from "./week-day.ts";
import { patrolWords } from "./week-patrols.ts";
import { dateOf, isLeeShore, today as thisDay, weekDays, type DayWeather, type Known, type Temptation, type Week } from "./week.ts";

/**
 * A place at the table, which is a matter to know and not a post: the lieutenant who has the orders and the people, the one who speaks French like a Frenchman, the
 * master, the surgeon, and the Jersey pilot; and, in a week that has them (royalists.ts), the officer of the royalist soldiers, or the doctor in his place if he was left in France. Mr Lisle is `french` whichever lieutenant he is (following.ts).
 */
export type Seat = "order" | "french" | "master" | "surgeon" | "pilot" | "royalist";
/** Who has a seat: his name as he is spoken of, and his post, or for the pilot none. */
export interface Sitter { seat: Seat; name: string; role?: Role }
export interface Company {
  captain: string; ship: string; sitters: Sitter[];
  /** Officers who would be here: killed, taken, or on the surgeon's list. */
  away: { name: string; seat: Seat; fate: "killed" | "taken" | "wounded" }[];
  /** What she has been lent for this service that goes in with the boats: how many of the flagship's marines are left. */
  lent?: { marines?: number; /** The sergeant is lost, and the corporal has them. */ corporal?: true };
}

/** Where a fact came from: the week's own sources, the captain's orders, the master's reckoning, the surgeon's list. */
export type Source = Known["how"] | "chart" | "seen" | "orders" | "reckoning" | "list";
export interface CouncilFact {
  id: "weather" | "lee-shore" | "blow" | "no-landing" | "passage" | "wants" | "tonight" | "shoals"
    | "days" | "noise" | "from-the-cove" | "men" | "broken" | "beaten"
    | "lies" | "quiet" | "unseen" | "soldiers" | "no-soldiers" | "guard" | "craft" | "corvette"
    | "wounded" | "told" | "inside";
  by: Seat;
  about?: DistrictId;
  from: Source;
  /** The day it was learned, and its date. */
  day?: number; date?: string;
  /** The fact, plainly. */
  words: string;
  harbour?: string; battery?: string; what?: string; kind?: Temptation["kind"];
  n?: number; killed?: number; hours?: number; miles?: number; reach?: boolean; beating?: boolean; far?: boolean;
}

/** Those who sit down: by the career, or, for the week played by itself, the Pelican's people as he first found them, with the pilot. */
export function companyOf(c: Career | null, week: Week): Company {
  const people: readonly Person[] = c?.people ?? PELICAN_PEOPLE, out: Company = { captain: (c?.name ?? DEFAULT_NAME).split(" ").at(-1)!, ship: c?.ship.name ?? "Pelican", sitters: [], away: [] };
  const lieutenants = people.filter((p) => p.role === "first-lieutenant" || p.role === "second-lieutenant");
  const french = lieutenants.find((p) => p.french === "fluent"), order = lieutenants.find((p) => p !== french && !p.fate) ?? lieutenants.find((p) => p !== french);
  const sit = (seat: Seat, p: Person | undefined): void => {
    if (!p) return;
    const lost = (week.officers ?? []).find((o) => o.role === p.role && (o.fate !== "wounded" || week.day < (o.until ?? 0))), fate = p.fate ?? lost?.fate;
    if (fate) out.away.push({ name: p.short, seat, fate }); else out.sitters.push({ seat, name: p.short, role: p.role });
  };
  sit("order", order); sit("french", french); sit("master", people.find((p) => p.role === "master"));
  if (onList(week) > 0) sit("surgeon", people.find((p) => p.role === "surgeon"));
  const marines = c ? marinesLeft(c) : 0; if (marines) out.lent = { marines, ...(sergeantLost(c!) ? { corporal: true as const } : {}) };
  if (!c || c.service?.pilot === "smuggler") out.sitters.push({ seat: "pilot", name: "Renouf" });
  if (week.royalists?.came) out.sitters.push({ seat: "royalist", name: spokesman(week.royalists) });
  return out;
}

/** What the pilot had heard in Gorey before she sailed: a vessel in a harbour. `false`: she is not there. */
export interface PilotsWord { kind: "privateer" | "gun-boat"; harbour: string; district: DistrictId; false?: true }
/** He is right this often of a vessel that is there; and in a week with none this often he has heard of one all the same (ESTIMATES). */
const PILOT_RIGHT = 0.75, PILOT_HEARD = 0.6;
const HEARD_OF: readonly { kind: PilotsWord["kind"]; harbour: string }[] = [
  { kind: "privateer", harbour: "saint-quay" }, { kind: "privateer", harbour: "brehat" }, { kind: "gun-boat", harbour: "saint-quay" }, { kind: "gun-boat", harbour: "le-legue" }, { kind: "gun-boat", harbour: "brehat" },
];

/** By the week's seed, on dice of its own, so that it is the same every morning. False, it costs a look into a harbour where nothing lies, and no more: nobody can be cut out until she has been seen. */
export function pilotsWord(week: Pick<Week, "seed" | "temptations">): PilotsWord | null {
  const rng = new Rng(week.seed * 7919 + 227), armed = week.temptations.filter((t) => t.kind !== "convoy"), right = rng.chance(PILOT_RIGHT, "week: what the pilot heard is so"), draw = rng.next();
  if (armed.length && right) { const t = armed[Math.floor(draw * armed.length)]!; return { kind: t.kind as PilotsWord["kind"], harbour: t.harbour, district: t.district }; }
  if (!armed.length && draw > PILOT_HEARD) return null;
  const free = HEARD_OF.filter((h) => !week.temptations.some((t) => t.harbour === h.harbour)), h = free[Math.floor(rng.next() * free.length)];
  return h ? { ...h, district: DISTRICTS.find((d) => d.harbours.includes(h.harbour))!.id, false: true } : null;
}

/** Whether a harbour has been looked into. */
export const lookedInto = (week: Week, harbour: string): boolean => week.log.some((l) => l.choice.kind === "look" && l.choice.harbour === harbour && l.outcome === "looked");

/** The wind that would have her off a place by the evening: the nearest to today's, at today's force; or none, and she wants more of it. */
function windFor(from: Station, to: DistrictId, w: DayWeather): number | null {
  for (let k = 1; k <= 16; k++) for (const side of [1, -1]) {
    const at = (w.from + side * k * 11.25 + 360) % 360;
    if (!isLeeShore(at) && passageHours(from, to, { from: at, force: w.force }) <= DAY_HOURS) return at;
  }
  return null;
}

/** What the chart and the sailing directions say of the ground at each place, as the master has read them; he has been to none of them. */
const SHOALS: Readonly<Record<DistrictId, string>> = {
  brehat: "Rocks for a league round the island, and the tide very strong among them.",
  "saint-quay": "A bank of rocks lies off Saint-Quay, and the harbour is inside it.",
  "saint-brieuc": "The head of the bay is sand, and dries out for miles.",
  erquy: "A flat of rock and sand runs out more than two miles from the cape, and dries in many places.",
  frehel: "Steep land and deep water: she may range along it within two cables.",
  "saint-cast": "A clean bay, open to the north-east.",
};
/** What Renouf knows of each from the inside, after twenty years of running brandy into it. */
const INSIDE: Readonly<Record<DistrictId, string>> = {
  brehat: "The men of the island are pilots and seamen, and will fight for nothing but the island.",
  "saint-quay": "The Newfoundland ships are laid up on the sand at Binic for the winter, without their sails, and with a boy in each to mind her.",
  "saint-brieuc": "Le Légué is a river, and can be walked across at low water; the soldiers are quartered at Saint-Brieuc, two miles up the road.",
  erquy: "The battery at Erquy was mended after the English landed in March, and has been awake since.",
  frehel: "Fort-la-Latte is an old castle on a rock, with a drawbridge and a wall as thick as a house.",
  "saint-cast": "An English army was caught on that beach in 1758, and the people of the place still tell of it.",
};

const indexOf = (id: DistrictId) => DISTRICTS.findIndex((d) => d.id === id);

/** Everything that anybody at the table knows this morning. */
export function councilFacts(week: Week, company: Company, chart: WeekChart = weekChart(week)): CouncilFact[] {
  const out: CouncilFact[] = [], today = week.weather[week.day - 1]!, dated = (l: number | { day: number; at?: number }) => { const day = typeof l === "number" ? l : dateOf(l); return { day, date: dayName(day, false, week.first) }; }, here = (s: Seat) => company.sitters.some((x) => x.seat === s);
  // What the ship has seen is told by whoever is left to tell it.
  const by = (...seats: Seat[]): Seat => seats.find(here) ?? "master", eyes = by("french", "order"), orders = by("order", "french");
  const say = (f: CouncilFact): void => void out.push(f);

  say({ id: "weather", by: "master", from: "seen", ...dated(thisDay(week)), words: `The wind is ${chart.wind.words}.` });
  if (isLeeShore(today.from)) say({ id: "lee-shore", by: "master", from: "seen", ...dated(thisDay(week)), words: "It blows onto the land." });
  if (shelters(today)) say({ id: "blow", by: "master", from: "seen", ...dated(thisDay(week)), words: coveOf(week).pilots ? "It will blow harder by the afternoon, and there is shelter from it close under the land." : "It will blow harder by the afternoon, and the cove under the land is shelter from it." });
  if (today.force >= NO_LANDING_FORCE) say({ id: "no-landing", by: "master", from: "reckoning", words: "There is too much sea on the shore today for a boat to land." });
  say({ id: "days", by: orders, from: "orders", n: weekDays(week) - week.day + 1, words: `${weekDays(week) - week.day + 1} days are left, counting this one; she goes back to the cove on ${chart.cove.pickup}.` });
  say({ id: "noise", by: orders, from: "orders", words: "She is to show herself on the coast, as far from the cove as may be." });
  if (week.killed || week.wounded) say({ id: "men", by: orders, from: "list", n: week.wounded, killed: week.killed, words: `${week.killed} killed or taken, and ${week.wounded} wounded.` });
  if (onList(week) && here("surgeon")) say({ id: "wounded", by: "surgeon", from: "list", n: onList(week), words: `${onList(week)} on the surgeon's list; a day at sea out of sight of the land mends about half.` });

  for (const p of chart.places) {
    const d = DISTRICTS.find((x) => x.id === p.id)!, about = p.id;
    say({ id: "passage", by: "master", about, from: "reckoning", hours: p.hours, reach: p.reach, beating: passage(week.station, p.id, today).beating, words: `${p.hoursWords}.` });
    if (!p.reach) {
      const wind = windFor(week.station, p.id, today);
      say({ id: "wants", by: "master", about, from: "reckoning", what: wind === null ? "more wind" : compassWords(wind), words: wind === null ? "She wants more wind for it." : `The wind at ${compassWords(wind)} would serve.` });
      if (p.things.some((t) => t.choice.kind === "stand" || t.note)) say({ id: "tonight", by: "master", about, from: "reckoning", hours: p.hours, words: "Stood for all day and all night, she may be off it at daylight." });
    }
    say({ id: "shoals", by: "master", about, from: "chart", words: SHOALS[p.id] });
    const apart = Math.abs(indexOf(p.id) - indexOf(COVE_DISTRICT));
    say({ id: "from-the-cove", by: orders, about, from: "chart", miles: Math.round(p.fromCove.miles), far: apart >= 2, words: `It lies ${p.fromCove.words}.` });
    for (const battery of d.batteries) {
      const tries = week.log.filter((l) => l.choice.kind === "raid" && l.choice.battery === battery), last = tries.at(-1), what = BATTERY_NAMES[battery] ?? battery;
      if (week.targets[battery] === "destroyed") say({ id: "broken", by: orders, about, battery, what, from: "seen", ...dated(tries.find((l) => l.outcome === "destroyed") ?? 1), words: `We destroyed ${what}.` });
      else if (last?.outcome === "beaten-off") say({ id: "beaten", by: orders, about, battery, what, from: "seen", ...dated(last), words: `We were beaten off from ${what}.` });
    }
    for (const harbour of d.harbours) {
      const name = place(harbour).name, look = week.log.filter((l) => l.choice.kind === "look" && l.choice.harbour === harbour && l.outcome === "looked").at(-1), t = week.temptations.find((x) => x.harbour === harbour && x.known !== undefined);
      if (!look) say({ id: "unseen", by: eyes, about, harbour, from: "chart", words: `Nobody has looked into ${name}.` });
      // Looked into by the captain, who did not make out what lies there (T312): it is still to be found.
      else if (look.missed && !t) say({ id: "unseen", by: eyes, about, harbour, from: "chart", words: look.masts ? `In ${name}, and made out no farther than this: ${look.masts}` : `Nobody has made out what lies in ${name}.` });
      else if (t?.state === "there") say({ id: "lies", by: eyes, about, harbour, kind: t.kind, what: temptationWords(t), from: "seen", ...dated(look), words: `${temptationWords(t)} in ${name}.` });
      else if (!t) say({ id: "quiet", by: eyes, about, harbour, from: "seen", ...dated(look), words: `Nothing armed in ${name}.` });
    }
    for (const l of week.log) if ("district" in l.choice && l.choice.district === p.id && l.met) {
      if (l.met.corvette) say({ id: "corvette", by: eyes, about, from: "seen", ...dated(l), words: `A corvette was off ${p.name}.` });
      if (l.met.patrols?.length) say({ id: "craft", by: eyes, about, what: patrolWords(l.met.patrols), from: "seen", ...dated(l), words: `${patrolWords(l.met.patrols)} off ${p.name}.` });
    }
    const last = week.log.filter((l) => (l.choice.kind === "look" || l.choice.kind === "beach") && l.choice.district === p.id && l.saw !== undefined).at(-1);
    if (last) say({ id: "guard", by: eyes, about, n: last.saw!, ...(last.saw ? { what: GUARDS[last.saw]! } : {}), from: "seen", ...dated(last), words: last.saw ? `${GUARDS[last.saw]!} turned out at ${p.name}.` : `No soldiers turned out at ${p.name}.` });
    if (here("pilot")) say({ id: "inside", by: "pilot", about, from: "pilot", words: INSIDE[p.id] });
  }
  for (const k of week.known) if (k.how === "fisherman") say({ id: k.about ? "soldiers" : "no-soldiers", by: eyes, ...(k.about ? { about: k.about } : {}), from: "fisherman", ...dated(k), words: k.text });
  const told = here("pilot") ? pilotsWord(week) : null;
  if (told && !lookedInto(week, told.harbour)) say({ id: "told", by: "pilot", about: told.district, harbour: told.harbour, kind: told.kind, from: "pilot", words: `${told.kind === "privateer" ? "A privateer lugger" : "A gun-boat"} was in ${place(told.harbour).name} three weeks ago.` });
  return out;
}
