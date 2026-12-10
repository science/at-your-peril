/**
 * The career (the-first-command.md, K): the player's name, rank, ship and people, the money owed him,
 * the actions gazetted, the stains on his name and the record of who did what. Kept as facts, never as
 * a number. The save is `saves/<name>.career.json` (cli/saves.ts, careerStore).
 *
 * Every person here is invented (the plan's "Originality": no character of O'Brian's). The sloop and
 * the year are historical: HMS Pelican, an Albatross-class brig-sloop, in 1796, her real year rewritten
 * (the user's choice, the plan's open question 1).
 */

export const CAREER_VERSION = 1;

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
}

/** One thing done, and by whom (ships-company.md, KR "a record of who did the work"). */
export interface Deed {
  /** The level, and the game time (s) within it. */
  level: string;
  t: number;
  who: Role | "captain";
  what: string;
}

export interface Career {
  version: number;
  name: string;
  rank: "commander";
  /** The date of his commission as commander. */
  seniority: string;
  ship: { name: string; cls: string; armament: string };
  people: Person[];
  /** Head and prize money (pounds): owed him and not yet paid, and paid. */
  money: { owed: number; paid: number };
  /** Actions printed in the Gazette. */
  gazetted: string[];
  /** Stains on his name, until a gazetted action washes one out ("the prize-hunter"). */
  stains: string[];
  /** Patrons at the Admiralty who have taken an interest in him. */
  patrons: string[];
  record: Deed[];
}

/** The sloop's people as he finds them (invented; each line his first sight of the man). */
export const PELICAN_PEOPLE: readonly Person[] = [
  { role: "first-lieutenant", name: "Mr Robert Ashby", short: "Mr Ashby",
    character: "a Devon man of thirty, eleven years at sea, who kept her in order under her last commander and plainly means to go on doing so" },
  { role: "second-lieutenant", name: "Mr Henry Lisle", short: "Mr Lisle",
    character: "twenty-two and newly made, eager for a fight; his mother was a Jersey woman, and he speaks French like a Frenchman" },
  { role: "master", name: "Mr Josiah Penhallow", short: "Mr Penhallow",
    character: "a grey Cornishman who came up through the coasting trade and knows the Breton shore as well as his own parish" },
  { role: "surgeon", name: "Mr Alexander Rennie", short: "Mr Rennie",
    character: "an Edinburgh man, dry and exact, who asks how many hammocks she slings before he asks anything else" },
  { role: "purser", name: "Mr Samuel Grigg", short: "Mr Grigg",
    character: "anxious about his accounts, and about the cheese" },
  { role: "boatswain", name: "Mr Abel Coombe", short: "Mr Coombe",
    character: "broad, loud and proud of his rigging, who has been in her since she was launched" },
  { role: "gunner", name: "Mr Walter Tilley", short: "Mr Tilley",
    character: "careful of his powder, and not easy about the weight of her guns" },
  { role: "coxswain", name: "Joseph Brand", short: "Brand",
    character: "a quiet seaman of the forecastle who steered the last captain's gig and asks, without fuss, to steer this one's", follows: true },
];

/** A new career: a commander of 1794, appointed in 1796 to the Pelican. */
export function newCareer(name: string): Career {
  return {
    version: CAREER_VERSION,
    name: name.trim() || DEFAULT_NAME,
    rank: "commander",
    seniority: "the 25th of June, 1794",
    ship: { name: "Pelican", cls: "albatross", armament: "sixteen 32-pounder carronades and two long 6-pounders" },
    people: PELICAN_PEOPLE.map((p) => ({ ...p })),
    money: { owed: 0, paid: 0 },
    gazetted: [],
    stains: [],
    patrons: [],
    record: [],
  };
}

/** The person in a role, if the career keeps one. */
export function personIn(c: Career, role: Role): Person | undefined {
  return c.people.find((p) => p.role === role);
}

/** A saved career, checked; throws on one it does not understand. */
export function migrateCareer(raw: unknown): Career {
  if (!raw || typeof raw !== "object") throw new Error("not a career save");
  const c = raw as Partial<Career>;
  if (c.version !== CAREER_VERSION) throw new Error(`a career save of version ${String(c.version)}, not ${CAREER_VERSION}`);
  if (typeof c.name !== "string" || !c.ship || !Array.isArray(c.people)) throw new Error("a career save missing its name, ship or people");
  return c as Career;
}
