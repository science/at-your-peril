/**
 * The career (the-first-command.md, K): the player's name, rank, ship and people, the money owed him,
 * the actions gazetted, the stains on his name and the record of who did what. Kept as facts, never as
 * a number. The save is `saves/<name>.career.json` (cli/saves.ts, careerStore).
 *
 * Version 2 (the-career-frame.md, CF1): his standing, hidden and told only in words by his papers:
 * his background, social status and seamanship stature, his name with each person who matters (the
 * people ashore and his own officers), a ledger of obligations and grudges with their causes, his
 * money and the ship's fittings, the letters kept, and where he stands in the chain of missions.
 *
 * Version 3 (T76): the ship's company's spirits, and the favour of the dockyards he refits at (yards.ts).
 *
 * Version 4 (T214, E1): the event log (career-log.ts), from which every regard can be accounted for.
 *
 * Every person here is invented (the plan's "Originality": no character of O'Brian's). The sloop and
 * the year are historical: HMS Pelican, an Albatross-class brig-sloop, in 1796, her real year rewritten
 * (the user's choice, the plan's open question 1).
 */

import { BEFORE_SERVICE, MISSIONS, type MissionId, type Outcome, type StepId } from "./missions.ts";
import type { Expended } from "../orders/expended.ts";
import type { ChartNote } from "../coast/coast.ts";
import type { Choice, Week } from "./week.ts";
import type { Evening } from "./evening.ts";
import type { Talk } from "./talk.ts";
import type { End } from "./talk-words.ts";
import type { LetterReading } from "./letter-words.ts";
import { emptyLog, happened, moveRegard, openLog, type CareerLog } from "./career-log.ts";

export const CAREER_VERSION = 4;

/** His name when he gives none. */
export const DEFAULT_NAME = "James Darrow";

/** The people of his ship the career keeps by name. */
export type Role = "first-lieutenant" | "second-lieutenant" | "master" | "surgeon" | "purser" | "boatswain" | "gunner" | "coxswain";

export interface Person {
  role: Role;
  /** As he is spoken of: "Mr Robert Ashby", "Joseph Brand". */
  name: string;
  /** How he is addressed or named in a line: "Mr Ashby", "Brand". */
  short: string;
  /** A line or two of his character, as the captain first sees it. */
  character: string;
  /** He may follow the captain from ship to ship (the captain's coxswain). */
  follows?: true;
  /** He speaks French: like a Frenchman, or poorly (T120: a hail in French, orders/disguise.ts). */
  french?: "fluent" | "poor";
  /** How he stands with the captain (hidden): a small whole number, 0 ordinary, about -3 to +3. Changed only by `moveRegard` (career-log.ts). */
  regard: number;
  /**
   * His skill at his own work (hidden; the-ships-company-plan.md, K6): -1 poor, +1 good, absent par. Told by what he
   * does, never as a number. Aboard only with the ship's company in action on (World.skills).
   */
  skill?: number;
  /** He joined after so many of the log's events (career-log.ts): what all her people saw before that he did not see. Absent for those who were in her from the first. */
  since?: number;
  /** How many times he has been named with credit in a letter that the Gazette printed (hidden): what the service has heard of him. Absent when never. */
  noted?: number;
  /** Lost in the service (J7 2): killed, or taken by the French. Gone from her people; kept for the letters. */
  fate?: "killed" | "taken";
}

/** A dockyard he may refit at, whose favour the career keeps (yards.ts). */
export type Yard = "plymouth";

/** His birth, chosen when the career begins (the-full-game.md, section 6). */
export type Background = "parson" | "peer" | "merchant";

/** A person ashore who matters to him: the admiral, a patron, an enemy, an acquaintance. */
export interface Acquaintance {
  id: string;
  /** As he is spoken of: "Admiral Sir Edmund Carrow". */
  name: string;
  /** As he is named in a line: "Sir Edmund". */
  short: string;
  /** What he is: "Commander-in-Chief in the Channel Soundings". */
  who: string;
  /** How he stands with the captain (hidden), as Person.regard. */
  regard: number;
  /** The yards where he has friends: his grudge against the captain makes them slower for him (yards.ts). */
  friendsAt?: Yard[];
  /** How the captain last saw him, for the papers and for a later mission to meet him again (T110). */
  last?: string;
}

/** What kind of thing an entry of the treatment ledger is (the-ships-company-plan.md, section 5). */
export type TreatmentKind = "victory" | "defeat" | "losses" | "punishment" | "slackness" | "kindness" | "victuals" | "conduct" | "prizes";

/** One entry of the treatment ledger: its kind, its cause in words, its weight on the people's belief, and when. */
export interface Treatment {
  kind: TreatmentKind;
  /** "the beef condemned at Plymouth". */
  cause: string;
  /** Its weight on their belief when written, in the spirits' whole numbers. */
  by: number;
  /** The missions finished when it was written: it weighs half as much for each finished since. */
  at: number;
}

/** One entry of the ledger: whom he has served, whom he owes, and who holds a harm against him, with the cause. */
export interface LedgerEntry {
  /** An acquaintance's id, a role of his ship's people, or a yard. */
  who: string;
  kind: "he-owes" | "owes-him" | "grudge";
  /** A sentence the papers can tell: "your father took the county's seat from his brother". */
  cause: string;
  /** Where it was written: a mission's or a scene's id, or "background". */
  when: string;
}

/** A letter kept in his papers. */
export interface Letter {
  /** "18 October 1796", or "November 1796". */
  date: string;
  from: string;
  to: string;
  lines: string[];
  /** Shown whole in his papers: the letter he wrote himself, and the answer to it. The rest are shown by their beginnings. */
  whole?: true;
}

/** A mission begun: how often it was tried, whether honestly, and how it came out. */
export interface MissionRecord {
  attempts: number;
  /** One honest attempt has been made (the-career-frame.md, "The skip"). */
  honest: boolean;
  outcome?: Outcome;
  skipped?: true;
}

/** One thing done, and by whom (ships-company.md, KR "a record of who did the work"). */
export interface Deed {
  /** The level, and the game time (s) within it. */
  level: string;
  t: number;
  who: Role | "captain";
  what: string;
}

/** An entry of the ship's expense book kept in the career: the vessel's, with the level it was expended in. */
export type CareerExpended = Expended & { level: string };

export interface Career {
  /**
   * The career's seed, from the first level begun from it, and the count of levels begun since: every level's seed is
   * derived from them (`nextCareerSeed`), so that a run plays again whole. Unset until a level is begun.
   */
  seed?: number;
  days?: number;
  version: number;
  name: string;
  rank: "commander";
  /** The date of his commission as commander. */
  seniority: string;
  ship: { name: string; cls: string; armament: string };
  people: Person[];
  /** In pounds: head and prize money owed him and not yet paid, and paid; his private means; what he owes. */
  money: { owed: number; paid: number; private: number; debt: number };
  /** Actions printed in the Gazette. */
  gazetted: string[];
  /**
   * Services spoken of within the service and never printed (T110: "nothing of this goes in the Gazette"): esteem by
   * another road than the Gazette's. Absent in older saves.
   */
  esteem?: string[];
  /** Stains on his name, until a gazetted action washes one out ("the prize-hunter"). */
  stains: string[];
  record: Deed[];
  background: Background;
  /** Hidden, as Person.regard: his birth and connections, and what the service has seen of him as a seaman. */
  standing: { social: number; seamanship: number };
  /**
   * His ship's company's spirits as the career began, or as an older save held them (hidden): a small whole number, 0
   * ordinary. What they are now is `spiritsOf` (treatment.ts): these and the treatment ledger's entries.
   */
  spirits: number;
  /**
   * The treatment ledger (the-ships-company-plan.md, K5; T140): what was done to his people and what they saw, each
   * once with its cause and its weight on their belief. Absent in older saves, as empty.
   */
  treatment?: Treatment[];
  /** The favour of a dockyard, apart from the grudges of friends there (hidden; yards.ts, yardFavour). */
  yards: Partial<Record<Yard, number>>;
  /** The people ashore who matter to him, the admiral first. */
  ashore: Acquaintance[];
  ledger: LedgerEntry[];
  /** What happened, who knows of it, and what each made of it (career-log.ts). */
  log: CareerLog;
  /** What the ship has been given beyond her establishment. */
  fittings: string[];
  /** Boats and stores lost in the service, gone from her establishment until made good (T83, Q5: "the cutter"). */
  lost?: string[];
  /**
   * Stores expended in the service, each with why and the day's level (orders/expended.ts; anchoring.md, M9): the
   * vessel's book copied at the day's end. Read by the letters; the judgement on the accounts is A13's.
   */
  expended: CareerExpended[];
  /** Mission 2's arrangements, made in the scenes at Jersey (T84): absent until they are played. */
  service?: Service;
  /**
   * The captain's own soundings written on his charts (T103, orders/chart-notes.ts), by the coast's name: given to every
   * level on that coast, and taken back at its end, so the chart he learns is kept through the mission and the career.
   */
  charts?: Record<string, ChartNote[]>;
  /** What the game has taught him once, and does not teach again: that `next` waits for a boat (T178 part 4), and that his officers may be asked what to do (T262). */
  taught?: ("next" | "ask")[];
  letters: Letter[];
  /** The evening after the first command, while his letter to the admiral is still to be written (evening.ts). */
  evening?: Omit<Evening, "career">;
  /** How that letter was read, kept with it and never asked again, and whether the Gazette printed it (letter-words.ts). */
  firstLetter?: { reading: LetterReading; printed: "whole" | "cut" | "not"; /** What the ship made of it when the Gazette came aboard, told in the scene after the admiral's. */ aboard?: string[] };
  /** Mr Ashby's talk at the inn while it is going on (inn.ts), and how it ended. */
  talk?: Talk;
  ashby?: End;
  missions: Partial<Record<MissionId, MissionRecord>>;
  /** The steps still before him, in order; the head is where the career stands. Empty when it has ended. */
  path: StepId[];
  /** Why the career ended, if it has. */
  ended?: string;
  /** The career as it stood when the mission at the head of the path was first begun: played again from there after an ending. */
  checkpoint?: Omit<Career, "checkpoint">;
}

/** The sloop's people as he finds them (invented; each line his first sight of the man). */
export const PELICAN_PEOPLE: readonly Person[] = [
  { role: "first-lieutenant", name: "Mr Robert Ashby", short: "Mr Ashby",
    regard: 0, character: "a Devon man of thirty, eleven years at sea, who kept her in order under her last commander and plainly means to go on doing so" },
  { role: "second-lieutenant", name: "Mr Henry Lisle", short: "Mr Lisle",
    regard: 0, character: "twenty-two and newly made, eager for a fight; his mother was a Jersey woman, and he speaks French like a Frenchman", french: "fluent", skill: -1 },
  { role: "master", name: "Mr Josiah Penhallow", short: "Mr Penhallow",
    regard: 0, character: "a grey Cornishman who came up through the coasting trade, sure of his charts and of every port from Falmouth to the Downs, who owns he has never taken a ship in among the Breton rocks" },
  { role: "surgeon", name: "Mr Alexander Rennie", short: "Mr Rennie",
    regard: 0, character: "an Edinburgh man of twenty-eight, two years a surgeon in the King's ships and well thought of in the last of them, dry and exact, who asks how many hammocks she slings before he asks anything else", skill: 1 },
  { role: "purser", name: "Mr Samuel Grigg", short: "Mr Grigg",
    regard: 0, character: "anxious about his accounts, and about the cheese" },
  { role: "boatswain", name: "Mr Abel Coombe", short: "Mr Coombe",
    regard: 0, character: "broad, loud and proud of his rigging, who has been in her since she was launched" },
  { role: "gunner", name: "Mr Walter Tilley", short: "Mr Tilley",
    regard: 0, character: "careful of his powder, and not easy about the weight of her guns" },
  { role: "coxswain", name: "Joseph Brand", short: "Brand",
    regard: 0, character: "a quiet seaman of the forecastle who steered the last captain's gig and asks, without fuss, to steer this one's", follows: true },
];

/** An officer as a level names him (World.people): by his post, with his French. */
export type Officer = { role: string; name: string; short: string; french?: "fluent" | "poor" };
const asOfficer = ({ role, name, short, french }: Person): Officer => ({ role, name, short, ...(french ? { french } : {}) });

/**
 * Who is aboard her now, by the career: nobody killed or taken ashore, and each in the post he has (following.ts). Undefined when they are the
 * people she began with, whom a level names of itself.
 */
export function shipsOfficers(c: Career | null | undefined): Officer[] | undefined {
  const now = c?.people.filter((p) => !p.fate).map(asOfficer), first = PELICAN_PEOPLE.map(asOfficer);
  return now && JSON.stringify(now) !== JSON.stringify(first) ? now : undefined;
}

/** The commander-in-chief who gave him the first command: in every career. */
const CARROW: Acquaintance = { id: "carrow", name: "Admiral Sir Edmund Carrow", short: "Sir Edmund", who: "Commander-in-Chief of the ships in the Channel Soundings", regard: 0 };

/**
 * The backgrounds to choose from (the-career-frame.md, "Decided here" 6): invented people standing on real
 * mechanisms (docs/references/career-and-interest.md). Money is ESTIMATE.
 */
export const BACKGROUNDS: readonly {
  id: Background; title: string; line: string;
  social: number; private: number;
  ashore: Acquaintance[]; ledger: Omit<LedgerEntry, "when">[];
  /** His officers' first regard, by role. */
  officers: Partial<Record<Role, number>>;
}[] = [
  {
    id: "parson", title: "A parson's son",
    line: "your father a Somerset rector. No money, no interest, and no enemies; the service knows you by your record alone",
    social: 0, private: 0, ashore: [], ledger: [], officers: {},
  },
  {
    id: "peer", title: "A peer's younger son",
    line: "your father Viscount Harland. An allowance, a friend of your father's at the Admiralty, and your family's rivals",
    social: 2, private: 200,
    ashore: [
      { id: "hatherleigh", name: "Lord Hatherleigh", short: "Lord Hatherleigh", who: "a Lord of the Admiralty, and your father's friend", regard: 2 },
      { id: "thorpe", name: "Vice-Admiral Sir Rowland Thorpe", short: "Sir Rowland", who: "a flag officer of the Channel Fleet", regard: -2 },
    ],
    ledger: [{ who: "thorpe", kind: "grudge", cause: "your father took the county's seat from his brother at the last election" }],
    officers: { "second-lieutenant": 1, master: -1 },
  },
  {
    id: "merchant", title: "A merchant's son",
    line: "your father's house in Bristol, in the West India trade. Capital of your own, friends in the City, and your father's rivals",
    social: -1, private: 600,
    ashore: [
      { id: "fenwick", name: "Mr Nathaniel Fenwick, M.P.", short: "Mr Fenwick", who: "member for a Cornish borough, and your father's partner", regard: 2 },
      { id: "pratt", name: "Mr Daniel Pratt", short: "Mr Pratt", who: "a prize agent of Plymouth, who did business with your father", regard: 1 },
      { id: "van-hoorn", name: "Mr Pieter Van Hoorn", short: "Mr Van Hoorn", who: "of Messrs Van Hoorn of Rotterdam and London, who carry French goods under neutral flags", regard: -1 },
    ],
    ledger: [{ who: "van-hoorn", kind: "grudge", cause: "your father's house had one of his neutral cargoes condemned in the prize court" }],
    officers: { master: 1, "first-lieutenant": -1 },
  },
];

/** A new career: a commander of 1794, appointed in 1796 to the Pelican, of the background chosen. */
/**
 * The seed of the next level begun from the career (J6's UAT: a career's run is played again whole from one seed).
 * The first takes the seed `first` gives (the one named, or one drawn), and the career keeps it; each later one is
 * derived from it and the count of levels begun. Returns the career with the count advanced.
 */
export function nextCareerSeed(c: Career, first: () => number): { career: Career; seed: number } {
  if (c.seed === undefined) {
    const seed = first();
    return { career: { ...c, seed, days: 1 }, seed };
  }
  const days = c.days ?? 0;
  return { career: { ...c, days: days + 1 }, seed: days === 0 ? c.seed : derivedSeed(c.seed, days) };
}

/** A whole number from 1 to 99999 mixed from a career's seed and a count (an integer hash: the same on every machine). */
export function derivedSeed(seed: number, n: number): number {
  let h = (Math.imul(seed, 0x9e3779b1) ^ Math.imul(n + 1, 0x85ebca6b)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) % 99999 + 1;
}

export function newCareer(name: string, background: Background = "parson"): Career {
  const bg = BACKGROUNDS.find((b) => b.id === background)!;
  const c: Career = {
    version: CAREER_VERSION,
    name: name.trim() || DEFAULT_NAME,
    rank: "commander",
    seniority: "the 25th of June, 1794",
    ship: { name: "Pelican", cls: "albatross", armament: "sixteen 32-pounder carronades and two long 6-pounders" },
    people: PELICAN_PEOPLE.map((p) => ({ ...p })),
    money: { owed: 0, paid: 0, private: bg.private, debt: 0 },
    gazetted: [],
    stains: [],
    record: [],
    background,
    standing: { social: bg.social, seamanship: 0 },
    spirits: 0,
    yards: {},
    ashore: [{ ...CARROW }, ...bg.ashore.map((a) => ({ ...a, regard: 0 }))],
    ledger: bg.ledger.map((e) => ({ ...e, when: "background" })),
    log: emptyLog(),
    fittings: [],
    expended: [],
    letters: [],
    missions: {},
    path: ["first-command"],
  };
  // His birth, and what those it matters to think of it before they have met him.
  const birth = happened(c, { when: "background", kind: "birth", facts: { background } });
  for (const [role, by] of Object.entries(bg.officers)) moveRegard(c, role, by, birth, "heard");
  for (const a of bg.ashore) moveRegard(c, a.id, a.regard, birth, "heard");
  return c;
}

/** The day's expense book written into the career (the coordinator, 2026-12-17): the vessel's entries, with the level. */
export function withExpended(career: Career, entries: readonly Expended[], level: string): Career {
  return entries.length ? { ...career, expended: [...career.expended, ...entries.map((e) => ({ ...e, level }))] } : career;
}

/** That he has been taught how `next` waits for a boat (T178 part 4), kept in the career so that he is not told again. */
export function withTaught(career: Career, w: { nextTaught?: true }): Career {
  return !w.nextTaught || career.taught?.includes("next") ? career : { ...career, taught: [...(career.taught ?? []), "next"] };
}

/** That he has been told his officers may be asked what to do (T262). */
export const withAskTold = (career: Career): Career => (career.taught?.includes("ask") ? career : { ...career, taught: [...(career.taught ?? []), "ask"] });

/** What a level's end brings back to the career besides its outcome: the soundings on the chart, and what he was taught. */
export const broughtBack = (career: Career, w: Parameters<typeof withChartNotes>[1] & Parameters<typeof withTaught>[1]): Career => withTaught(withChartNotes(career, w), w);

/**
 * The soundings a level ended with, kept in the career under its coast's name (T103): they replace that coast's, the
 * level having begun from them. The career as it was on the open sea, or with nothing written there nor kept before.
 */
export function withChartNotes(career: Career, w: { coast?: { name: string }; chartNotes?: readonly ChartNote[] }): Career {
  const name = w.coast?.name;
  if (!name || (!w.chartNotes?.length && !career.charts?.[name])) return career;
  return { ...career, charts: { ...career.charts, [name]: structuredClone([...(w.chartNotes ?? [])]) } };
}

/** A person ashore, by id. */
export function acquaintance(c: Career, id: string): Acquaintance | undefined {
  return c.ashore.find((p) => p.id === id);
}

/** The person in a role, if the career keeps one. */
export function personIn(c: Career, role: Role): Person | undefined {
  return c.people.find((p) => p.role === role && !p.fate);
}

/** Version 2 brought up: the spirits ordinary and no yard's favour, its checkpoint likewise. */
function fromVersion2(c: Record<string, unknown>): Career {
  const up = (x: Record<string, unknown>) => ({ spirits: 0, yards: {}, ...x, version: CAREER_VERSION });
  const out = up(c) as unknown as Career;
  if (out.checkpoint) out.checkpoint = up(out.checkpoint as unknown as Record<string, unknown>) as unknown as Career;
  return out;
}

/**
 * Version 1 brought up to the present: the parson's son (it chose none), standing ordinary, and the first command
 * counted from what the save holds: a stain that ended the career, the action gazetted, or deeds done.
 */
function fromVersion1(c: Record<string, unknown>): Career {
  const { patrons: _patrons, ...rest } = c;
  const old = rest as unknown as Omit<Career, "money"> & { money?: { owed?: number; paid?: number } };
  const fresh = newCareer(old.name);
  const stains = old.stains ?? [], gazetted = old.gazetted ?? [], record = old.record ?? [];
  const outcome: Outcome | null = stains.some((s) => /dismissed/.test(s)) ? "dismissed"
    : stains.some((s) => /^fired under/.test(s)) ? "superseded"
    : stains.includes("lost his ship") ? "lost"
    : gazetted.some((g) => g.includes(" action with the ")) ? "gazetted"
    : record.some((d) => d.level === "first-command") ? "driven-off" : null;
  const career: Career = {
    ...fresh, ...old,
    version: CAREER_VERSION,
    people: old.people.map((p) => ({ ...p, regard: 0 })),
    money: { owed: old.money?.owed ?? 0, paid: old.money?.paid ?? 0, private: 0, debt: 0 },
  };
  if (!outcome) return career;
  career.missions = { "first-command": { attempts: 1, honest: true, outcome } };
  const route = MISSIONS["first-command"].route(outcome);
  career.path = route.next;
  if (route.ends) career.ended = route.ends;
  return career;
}

/** Until 2026-12-29 the dockyard gave him a boat beyond her establishment, which was never in the ship at sea (T279): a save that has one, or whose checkpoint has, goes on without it. */
const YARD_BOATS: readonly string[] = ["a launch", "a second cutter"];
function withoutBoat<C extends Partial<Career>>(c: C): C {
  const has = c.fittings?.some((x) => YARD_BOATS.includes(x));
  return { ...c, ...(has ? { fittings: c.fittings!.filter((x) => !YARD_BOATS.includes(x)) } : {}), ...(c.checkpoint ? { checkpoint: withoutBoat(c.checkpoint) } : {}) };
}

/** A save from before the expense book (2026-12-17), its checkpoint too, given an empty one. */
function withBook(c: Career): Career {
  const out = c.expended ? c : { ...c, expended: [] };
  return out.checkpoint && !out.checkpoint.expended ? { ...out, checkpoint: { ...out.checkpoint, expended: [] } } : out;
}

/** A save from before the event log (T214), its checkpoint too, brought up to version 4. */
function withLog(c: Career): Career {
  const { checkpoint, ...now } = c, up = <C extends Omit<Career, "checkpoint">>(x: C): C => ({ ...openLog(x), version: CAREER_VERSION });
  return { ...up(now), ...(checkpoint ? { checkpoint: up(checkpoint) } : {}) };
}

/** A saved career, checked and brought up to this version; throws on one it does not understand. */
export function migrateCareer(raw: unknown): Career {
  if (!raw || typeof raw !== "object") throw new Error("not a career save");
  const c = withoutBoat(raw as Partial<Career>); raw = c;
  if (typeof c.name !== "string" || !c.ship || !Array.isArray(c.people)) throw new Error("a career save missing its name, ship or people");
  if (c.version === 1) return withLog(withBook(fromVersion1(raw as Record<string, unknown>)));
  if (c.version === 2) return withLog(withBook(fromVersion2(raw as Record<string, unknown>)));
  if (c.version === 3) return withLog(withInn(withCarrowAnswer(withServiceScenes(withAdmiralFirst(withBook(c as Career))))));
  if (c.version !== CAREER_VERSION) throw new Error(`a career save of version ${String(c.version)}, not ${CAREER_VERSION}`);
  return withInn(withCarrowAnswer(withServiceScenes(withAdmiralFirst(withBook(c as Career)))));
}

/**
 * Mission 2's arrangements, made in the scenes at Jersey (tickets.md, T84), read by the mission's phases: the night by
 * the landing level (through `serviceNight`, agreed with night-and-boats), the rest as the odds ashore (phase 5).
 */
export interface Service {
  /** T84's choice of night, in saves before T170: read by `serviceHour` ("half-moon" as the flood, "dark" as the middle watch). */
  night?: "dark" | "half-moon";
  /** When the boat goes in (T170, the council): on the flood near high water, or in the full dark of the middle watch. */
  hour?: "flood" | "middle-watch";
  /** A Jersey smuggler shipped as pilot, or the master and the chart. */
  pilot?: "smuggler" | "master";
  /** Where the passengers berth: the captain's cabin, the gunroom, or the cable tier out of the people's sight. */
  berth?: "cabin" | "gunroom" | "cable-tier";
  /** What the count's nephew was told, who asked to stay in the ship and go in with her boats: `referred`, to his uncle, who has the direction of the party (T219). */
  nephew?: "promised" | "refused" | "put-off" | "referred";
  /** How much the captain told his first lieutenant. */
  told?: "all" | "some" | "none";
  /**
   * The part of the mission in hand (mission-2-joined.md, J1): the landing night, then the week; absent, the landing.
   * How the landing ended, and the week as it stands between days (plain data, kept in the save).
   */
  part?: "landing" | "week" | "pickup";
  /** The day at Jersey between the landing and the week (docs/design/the-wounded-first.md): the passage there still to be played (books/hurt.ts), or the day itself; or how he left it, to sea before light, or lying at Gorey till the 6th. Absent in a career whose night did not tell the hurt apart. */
  jersey?: "passage" | "due" | "sailed" | "lay";
  /** What he has given out of his own pocket for the jetty at Saint-Quay, in louis (week-jetty.ts): it has been taken from his money. */
  jettyPaid?: number;
  landed?: "landed" | "boat-out";
  week?: Week;
  /** A day of the week taken in hand and played as a level, until its end is written (J3: the raid, by day or night). */
  pending?: { choice: Extract<Choice, { kind: "raid" }> | Extract<Choice, { kind: "anchorage" }>; night: boolean };
  /** The evening's report of a day played as a level, shown once when the week is taken up again. */
  evening?: string;
  /** A night that ended with her aground, and on what (J7 1): told in d'Auvergne's letter. */
  stranded?: { landing?: "rock" | "ground"; pickup?: "rock" | "ground" };
  /** In saves before 2026-12-26: the 28th left on his officers' advice, the surf too rough for the boat (T178 part 2). */
  refused?: true;
  /** The night of the landing in hand, in November 1796 (T170): the 28th, the 29th or the 30th. */
  landingNight?: 28 | 29 | 30;
  /** The night of the pickup in hand, in December 1796 (T170): the 6th to the 9th. */
  pickupNight?: 6 | 7 | 8 | 9;
  /** The pickup itself was tried and lost, and is to be played again or skipped: an attempt at the landing is no attempt at this. */
  pickupLost?: true;
  /** The nights of December on which the four waited on the beach to be fetched, and had neither a boat nor two lights: told at the farewell (service-close.ts). */
  waited?: number[];
  /** The boat capsized on the 28th (T170), the captain yet to choose: the night again, or on without the gold. */
  capsized?: true;
  /** The friends left on the beach on the 28th with no word (T225): the beach is watched on the next night; and the count's nephew killed there, covering the landing. */
  unsignalled?: true;
  nephewKilled?: true;
  /** The landing night is the pilot's channel, and not the older cove (the-night-joined.md): off, till the user has played it. */
  channel?: true;
  /** Read by nothing now: of careers kept while the channel had three nights (until 2026-12-28), what an earlier one had left. */
  brought?: number;
  warned?: true;
  /** Gone on without the gold, lost when the boat capsized on the 28th (T170). */
  goldLost?: true;
}

/** What the career brings to a night at the cove (T225): the beach watched, because the friends were left there with no word; the count's nephew dead; and the Jersey pilot aboard (T219). */
export interface CoveNight { /** The 28th as it was until 2026-12-26, too rough for the boat (the user has it out of the game): for the tests of what the officers say of surf, and of a boat capsized. */ rough?: true; watched?: true; nephewKilled?: true; pilot?: true; /** The landing put off from an earlier night: she has been off this coast already, and is not come from Jersey. */ again?: true; }

/** That, for the night in hand; null if there is nothing out of the common. */
export function coveNightOf(c?: Career | null): CoveNight | null {
  const s = c?.service, landing = (s?.part ?? "landing") === "landing";
  const out: CoveNight = { ...(landing && s?.unsignalled && s.landingNight !== 28 ? { watched: true as const } : {}), ...(!landing && s?.nephewKilled ? { nephewKilled: true as const } : {}), ...pilotOf(c), ...(landing && !s?.channel && (s?.landingNight ?? 28) > 28 ? { again: true as const } : {}) };
  return Object.keys(out).length ? out : null;
}

/** The Jersey pilot aboard for the whole of the service (T219): as options, nothing at all without him, so that a day with none is written as it always was. */
export function pilotOf(c?: Pick<Career, "service"> | null): { pilot?: true } {
  return c?.service?.pilot === "smuggler" ? { pilot: true } : {};
}

/** The date of mission 2's night in hand (T170): the pickup's in December, else the landing's in November, of which the pilot's channel has one and no other. */
export function serviceDate(c?: Career | null): number {
  return c?.service?.part === "pickup" ? c.service.pickupNight ?? 6 : c?.service?.channel ? 28 : c?.service?.landingNight ?? 28;
}

/** When the boat goes in (T170): as chosen in the council; older saves' night read ("half-moon" the flood, "dark" the middle watch); else the flood. */
export function serviceHour(c?: Career | null): "flood" | "middle-watch" {
  const s = c?.service;
  return s?.hour ?? (s?.night === "dark" ? "middle-watch" : "flood");
}

/** A career saved waiting at mission 2's close before Sir Edmund's answer followed it (T110) is given it. */
function withCarrowAnswer(c: Career): Career {
  return c.path.length === 1 && c.path[0] === "service-close" ? { ...c, path: ["service-close", "carrow-answer"] } : c;
}

/** A career saved with the admiral after the yard (before 2026-12-24), none of those scenes yet come to: the admiral is first. */
function withAdmiralFirst(c: Career): Career {
  const [a, b, d, ...then] = c.path;
  return a === "letters" && b === "dockyard" && d === "flagship" && c.missions["first-command"]?.outcome !== "lost" ? { ...c, path: ["flagship", "letters", "dockyard", ...then] } : c;
}

/** A career saved waiting to see Sir Edmund before Mr Ashby came to the inn (T210) is given it, on the day before. */
function withInn(c: Career): Career {
  return c.path[0] === "flagship" && c.path[1] === "letters" && !c.ashby ? { ...c, path: ["inn", ...c.path] } : c;
}

/** A career saved waiting at mission 2 before its opening scenes were written (T84) is given them. */
function withServiceScenes(c: Career): Career {
  if (c.path[0] !== "a-particular-service" || c.service) return c;
  return { ...c, path: [...BEFORE_SERVICE, ...c.path] };
}
