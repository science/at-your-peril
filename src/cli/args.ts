import { randomInt } from "node:crypto";
import { ON_THE_BEACH } from "../exercise/royalists.ts";
import { MOST_SOLDIERS } from "../orders/soldiers.ts";
import { AUTO_PAUSE_MODES, type AutoPause } from "../time/controller.ts";

/** `npm run game [level] [--seed N] [--autopause normal|aggressive|off] [--no-autopause] [--dev] [--viz [port] | --no-viz] [--replay file] [--offline] [--no-journal] [--station exercise] [--save name] [--no-save] [--live-captain] [--officers-by-jev] [--damage umpires|real] [--escorts as-now|coordinated]` (npm start takes the same). With no level, the level menu. */
/** `boarders --repel` is the same fight with the French brig boarding us (boarding-while-fighting.md, B2): a level by its own name, so that a game kept of it needs nothing else. */
export function repelled(level: string | null): string {
  if (level !== "boarders") throw new Error("--repel goes with the level boarders alone");
  return "boarders-repel";
}

export interface Args {
  /** The level to start at once; null shows the level menu (docs/design/level-menu.md). */
  scenario: string | null;
  /** The seed every game in this run starts from (--seed); null draws a new one for each game (V1). */
  seed: number | null;
  autoPause: AutoPause;
  dev: boolean;
  viz: { port: number } | null;
  replay: string | null;
  /** Understand orders with the lexicon alone: no Jev or Claude calls, even with keys. */
  offline: boolean;
  /** Write the parse journal (journal.ts) under journal/: every line typed and what was made of it. */
  journal: boolean;
  /** Working up: start her at this exercise's start instead of the rendezvous (for UAT). */
  station: string | null;
  /** Working up: the save that keeps her progress, saves/<name>.json; null keeps none (--no-save). */
  save: string | null;
  /**
   * The sham fight: Jev, and Claude when Jev is unsure, command the other ship instead of the coded
   * rules (the-opposing-captain.md, P7). Paid, with keys; off by default until the captain's corpus
   * has been labelled and Jev found to agree (P7's gate).
   */
  liveCaptain: boolean;
  /** Jev judges the officers' choices where two of their rules pull apart (--officers-by-jev; T247, A7): needs his key; off by default. */
  officersByJev: boolean;
  /** The model reads the orders Jev cannot place (--model; jev-only-orders.md, T148): off by default, the model tier frozen. */
  model: boolean;
  /** Whose damage, overriding the level's: the umpires' rulings or real harm (real-damage.md); null, the level's own. */
  damage: "umpires" | "real" | null;
  /** How the first command's escorts fight (T71, the-escorts-together.md): together under the commodore's orders (the default since T72), or each alone as before. */
  escorts: "as-now" | "coordinated";
  /** A flat calm all day, the level's own breeze put off (--calm; sweeps.md): to try the sweeps. */
  calm: boolean;
  /** The ship's company in action (--nerve; T111, the-ships-company-plan.md): off by default. */
  nerve: boolean;
  /** The edition for players (--players; docs/design/learning-the-ropes.md): its own opening menu, and nothing of the terminal, of files or of what is there for testing. */
  players?: true;
  /** Boarding a ship that still fights, and ships that are solid (--boarding; boarding-while-fighting.md): off by default; it turns `nerve` on in the game. */
  boarding: boolean;
  /** Our company's quality and belief for UAT (--company q,b; T111); absent unless given. */
  company?: { quality: number; belief: number };
  /** Our officers' skills by role for UAT (--skills surgeon=1,second-lieutenant=-1; K6a); absent unless given. */
  skills?: Record<string, number>;
  /** Erquy's alarm as the week ends, 0 to 1 (--attention 0.2; the-pickup-watched.md): the level `pickup-watched` reads it, and the pickup for its rounds (cove-rounds.ts). */
  attention?: number;
  /** So many sound royalist soldiers are aboard (--royalists 50; the-royalists.md, the-wounded-first.md): the week by itself reads it (R3), and the raid on Erquy (R4). Absent unless given. */
  royalists?: number;
  /** Soldiers aboard in a fight, ours and theirs (--soldiers 60, --her-soldiers 30; boarding-while-fighting.md, B8): `hand-to-hand` and the boarders levels read them. Absent unless given. */
  soldiers?: number;
  herSoldiers?: number;
  /** The night of the pilot's channel (--night 28), which has no other: taken, and changing nothing. */
  night?: number;
  /** The week by itself, the raid or the pickup: the ship lay on the sand until daylight, and the coast was warned (--alarmed). Absent unless given. */
  alarmed?: true;
  /** The road home with the news: what came of the fight before it (--hurt, the ship hurt aloft; --hermine, the corvette taken). Absent unless given. */
  hurt?: true;
  hermine?: true;
  /** A day at sea is kept as it is played, and taken up again at the next start (--keep-day; kept-day.ts): the site's. Absent unless given. */
  keepDay?: true;
}

/** "28": the one night of the pilot's channel (--night). */
export function parseNight(s: string | undefined): number {
  const n = Number(s);
  if (n !== 28) throw new Error("--night takes 28 and no other: the pilot's channel has one night, the 28th of November");
  return n;
}
/** "50": the sound soldiers aboard (--royalists). */
export function parseRoyalists(s: string | undefined): number {
  const n = s?.trim() ? Number(s) : NaN;
  if (!Number.isInteger(n) || n < 0 || n > ON_THE_BEACH) throw new Error(`--royalists takes a whole number from 0 to ${ON_THE_BEACH} (the sound men aboard)`);
  return n;
}

/** "60": the soldiers aboard in a fight, ours or theirs (`--soldiers`, `--her-soldiers`; B8). */
export function parseSoldiers(option: string, s: string | undefined): number {
  const n = s?.trim() ? Number(s) : NaN;
  if (!Number.isInteger(n) || n < 0 || n > MOST_SOLDIERS) throw new Error(`${option} takes a whole number from 0 to ${MOST_SOLDIERS} (the soldiers aboard)`);
  return n;
}

/** Soldiers aboard as they are typed (B8), for the line that plays the same fight again. */
export const soldiersOptions = (a: Pick<Args, "soldiers" | "herSoldiers">): string => `${a.soldiers ? ` --soldiers ${a.soldiers}` : ""}${a.herSoldiers ? ` --her-soldiers ${a.herSoldiers}` : ""}`;

/** The week's own options as they are typed, for the line that plays the same week again. */
export const weekOptions = (a: Pick<Args, "royalists" | "alarmed">): string => `${a.royalists === undefined ? "" : ` --royalists ${a.royalists}`}${a.alarmed ? " --alarmed" : ""}`;

/** What came of the fight, as it is typed, for the line that plays the same road again. */
export const newsOptions = (a: Pick<Args, "hurt" | "hermine">): string => `${a.hurt ? " --hurt" : ""}${a.hermine ? " --hermine" : ""}`;

/** "0.2": Erquy's alarm (--attention). */
export function parseAttention(s: string | undefined): number {
  const n = s?.trim() ? Number(s) : NaN;
  if (!(n >= 0 && n <= 1)) throw new Error("--attention takes a number from 0 to 1 (0.2 is the ordinary watch)");
  return n;
}

export const DEFAULT_VIZ_PORT = 5174;

/** "surgeon=1,second-lieutenant=-1": officers' skills by role (--skills; K6a). Pairs that do not read are left out. */
export function parseSkills(s: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const pair of s.split(",")) {
    const [role, n] = pair.split("=");
    if (role?.trim() && Number.isFinite(Number(n))) out[role.trim()] = Number(n);
  }
  return out;
}

export function parseArgs(argv: string[]): Args {
  let repel = false;
  const args: Args = { scenario: null, seed: null, autoPause: "normal", dev: false, viz: { port: DEFAULT_VIZ_PORT }, replay: null, offline: false, journal: true, station: null, save: "captain", liveCaptain: false, officersByJev: false, model: false, damage: null, escorts: "coordinated", calm: false, nerve: false, boarding: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]!;
    if (a === "--seed") {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1) throw new Error("--seed takes a whole number from 1 up");
      args.seed = n;
    }
    else if (a === "--no-autopause") args.autoPause = "off";
    else if (a === "--autopause") {
      const mode = argv[++i] as AutoPause;
      if (!AUTO_PAUSE_MODES.includes(mode)) throw new Error("--autopause takes normal, aggressive or off");
      args.autoPause = mode;
    } else if (a === "--dev") args.dev = true;
    else if (a === "--offline") args.offline = true;
    else if (a === "--live-captain") args.liveCaptain = true;
    else if (a === "--officers-by-jev") args.officersByJev = true;
    else if (a === "--model") args.model = true;
    else if (a === "--damage") {
      const d = argv[++i];
      if (d !== "umpires" && d !== "real") throw new Error("--damage takes umpires or real");
      args.damage = d;
    }
    else if (a === "--escorts") {
      const e = argv[++i];
      if (e !== "as-now" && e !== "coordinated") throw new Error("--escorts takes as-now or coordinated");
      args.escorts = e;
    }
    else if (a === "--calm") args.calm = true;
    else if (a === "--nerve") args.nerve = true;
    else if (a === "--players") args.players = true;
    else if (a === "--boarding") args.boarding = true;
    else if (a === "--repel") repel = true;
    else if (a === "--attention") args.attention = parseAttention(argv[++i]);
    else if (a === "--royalists") args.royalists = parseRoyalists(argv[++i]);
    else if (a === "--soldiers") args.soldiers = parseSoldiers(a, argv[++i]);
    else if (a === "--her-soldiers") args.herSoldiers = parseSoldiers(a, argv[++i]);
    else if (a === "--alarmed") args.alarmed = true;
    else if (a === "--hurt") args.hurt = true;
    else if (a === "--hermine") args.hermine = true;
    else if (a === "--keep-day") args.keepDay = true;
    else if (a === "--night") args.night = parseNight(argv[++i]);
    else if (a === "--skills") args.skills = parseSkills(argv[++i] ?? "");
    else if (a === "--company") { const [q, b] = (argv[++i] ?? "").split(",").map(Number); if (Number.isFinite(q)) args.company = { quality: q!, belief: Number.isFinite(b) ? b! : 0 }; }
    else if (a === "--no-journal") args.journal = false;
    else if (a === "--replay") args.replay = argv[++i] ?? null;
    else if (a === "--station") args.station = argv[++i] ?? null;
    else if (a === "--save") args.save = argv[++i] ?? null;
    else if (a === "--no-save") args.save = null;
    else if (a === "--no-viz") args.viz = null; // the terminal alone (T112: both pages are served by default)
    else if (a === "--viz") {
      const next = argv[i + 1];
      args.viz = { port: next !== undefined && /^\d+$/.test(next) ? Number(argv[++i]) : DEFAULT_VIZ_PORT };
    } else if (!a.startsWith("--")) args.scenario = a;
  }
  if (repel) args.scenario = repelled(args.scenario);
  return args;
}

/**
 * The game's options npm took for itself (`npm start thick-weather --viz`: npm reads options before
 * `--` as its own, sets them as npm_config_* in the environment, and passes the game only the
 * rest), as a warning saying how to type it; null if none. Only options npm has no use for are
 * looked for, so a setting in the user's .npmrc (offline, save) is not mistaken for one.
 */
export function npmKept(env: Record<string, string | undefined>, scenario: string | null): string | null {
  const kept = ["viz", "seed", "autopause", "station", "replay", "live_captain", "officers_by_jev", "journal", "damage", "royalists", "soldiers", "her_soldiers", "alarmed", "night", "players", "hurt", "hermine"]
    .filter((k) => env[`npm_config_${k}`] !== undefined)
    // npm sets a --no-x option to the empty string, a --x one to "true".
    .map((k) => (k === "journal" || env[`npm_config_${k}`] === "" ? `--no-${k}` : `--${k.replaceAll("_", "-")}`));
  if (kept.length === 0) return null;
  const list = kept.length === 1 ? kept[0]! : `${kept.slice(0, -1).join(", ")} and ${kept.at(-1)}`;
  return `npm kept ${list} for itself, so the game did not get ${kept.length === 1 ? "it" : "them"}. Put -- before the game's options: npm start -- ${scenario ?? "<level>"} ${kept[0]}`;
}

/**
 * A new seed for every new game (captain-by-the-labels.md, V1; the user, 2026-12-08): for the player and
 * for UAT, each game the player starts draws its own, so the wind, the gusts and the other captain's dice
 * differ from game to game. This is the one place the game draws on anything but its own seeded `Rng`;
 * the tests, the corpus, the matches, the golden hashes and the benches always name their seed.
 */
export const SEED_MAX = 99_999;
export const drawSeed = (): number => randomInt(1, SEED_MAX + 1);

/** The seed a game starts from: the one given, or one drawn. */
export function gameSeed(fixed: number | null, draw: () => number = drawSeed): { seed: number; drawn: boolean } {
  return fixed !== null ? { seed: fixed, drawn: false } : { seed: draw(), drawn: true };
}

/** What is said of a drawn seed as the game opens, so that the game can be played again; `more`: the other options it was started with. */
export const seedLine = (level: string, seed: number, more = ""): string => `Seed ${seed}: npm start ${level} -- --seed ${seed}${more} plays this game again.`;
