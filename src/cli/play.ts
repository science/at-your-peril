/**
 * The play harness (docs/design/the-opposing-captain.md, P5): a game kept in a file and played one
 * move at a time from the command line, so that an agent (or anyone) can play without the REPL.
 *
 *   npx tsx src/cli/play.ts new sham-fight [--seed 3] [--game games/mine.jsonl]   (with no --seed, one is drawn)
 *   npx tsx src/cli/play.ts move <game> "keep station on her lee beam, three cables off" [--for 6] [--no-picture]
 *   npx tsx src/cli/play.ts look <game>
 *
 * - **The game is its command log** (record.ts): `new` writes one; each `move` replays it exactly, as
 *   `--replay` does, gives the orders at the present game time, runs on (`next`, at most `--for`
 *   game minutes, default 10, stopping for anything the auto-pause stops for), prints `status`, and
 *   writes the log again with the time reached as its end.
 * - **The player's view only:** what the REPL would have printed, and nothing else. Nothing of the
 *   enemy's commander (his plan, his tripwires, his decisions) is printed: that is the god view's,
 *   for afterwards.
 * - **A picture with each move** (picture.ts): the god view at the move's end under the captain's eye,
 *   saved beside the game as `<game>.<time>.png`, with the frames as `<game>.frames.jsonl` for the god
 *   view afterwards. It needs Playwright and a built page; without them the move says so and goes on.
 * - **A move starts where the last ended** (tickets.md, T31): the game as it stood is kept beside it
 *   (`<game>.snap`, keep.ts), and the next move starts from it instead of replaying from 08:00, when it was
 *   kept for exactly that log by exactly this code; else the game is replayed, as before.
 * - **The damage mode** (`new <level> --damage umpires|real`) is kept in the game's header, and every move
 *   is played under it; so is how the escorts fight (together by default, `--escorts as-now` each alone; T71, T72),
 *   `--calm`, a flat calm all day (sweeps.md), and `--nerve`, the ship's company in action (T111).
 * - **The career** (`play.ts career ...`, play-career.ts, ticket T78): a career played a step at a time in the same way.
 * - **Offline:** orders are read by the lexicon alone, and the opposing captain is the coded one.
 *   The same log and seed give the same game, so a match can be replayed and looked at afterwards
 *   (`npm start -- --replay <game> --viz`).
 */
import type { CoveNight, Officer } from "../exercise/career.ts";
import type { Ask } from "../core/questions.ts";
import type { RaidDay } from "./raid-level.ts";
import type { AnchorageDay } from "./anchorage-level.ts";
import type { LookDay } from "./look-in-level.ts";
import { roundsFor, type CoveDay } from "./landing-level.ts";
import type { ChartNote } from "../coast/coast.ts";
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { drawSeed, gameSeed, parseAttention, repelled, parseNight, parseRoyalists, parseSoldiers, seedLine } from "./args.ts";
import { startLevel } from "./game.ts";
import { COMMAND_LOG_VERSION, readCommandLog, replayCommands, type CommandLog } from "./record.ts";
import { execute, inquiryKey, interruptPrompt, type Session } from "./session.ts";
import { named } from "../present/speaker.ts";
import { atTheChart, capture, captureDeck, DECK_DIR, keepFrames, keepFramesTo, pictureRecording } from "./picture.ts";
import { keepKey, keepSession, restoreSession } from "./keep.ts";
import { deserialize, serialize } from "node:v8";
import type { Frame } from "../inspect/frame.ts";
import { writeWhole } from "./write-whole.ts";

/** Where games are kept unless named (gitignored). */
export const GAMES_DIR = "games";
/** A move runs on at most this long (game minutes) unless told. */
export const MOVE_MINUTES = 10;

export interface PlayOptions {
  /** Tests may skip working out par; a game must be resumed as it was begun. */
  par?: boolean;
  /** Who reads what the captain writes himself in a letter; absent, nobody: it goes as he wrote it, read by the clerk's nearest wording. */
  ask?: Ask;
}

/** The session for a level and seed: no save is kept, and nothing is journalled. */
function start(level: string, seed: number, o: PlayOptions, replay: CommandLog | null, damage: "umpires" | "real" | null = null, escorts: "as-now" | "coordinated" = "coordinated", night?: number, marines?: number, day: { royalists?: number; soldiers?: number; herSoldiers?: number; calm?: true; nerve?: true; boarding?: true; hour?: "flood" | "middle-watch"; cove?: CoveNight; company?: { quality: number; belief: number }; blow?: { from: number; kn: number }; stranger?: false; raid?: RaidDay; pickup?: CoveDay; anchorage?: AnchorageDay; look?: LookDay; nextTaught?: true; askTold?: true; people?: Officer[] } = {}, charts?: Record<string, ChartNote[]>): { session: Session; lines: string[] } {
  const r = startLevel(level, { seed, autoPause: replay?.header.autoPause ?? "normal", station: replay?.header.station ?? null, save: null, replay, damage, escorts, ...(night ? { night } : {}), ...(marines ? { marines } : {}), ...day, ...(charts ? { charts } : {}), ...(o.par === false ? { par: false } : {}) });
  if ("error" in r) throw new Error(r.error);
  r.session.history = []; // the opening ("orders") is the game's, not a move: kept out of the log
  return r;
}

/** "-2,-3": our company's quality and belief (--company; T111, for UAT). */
export function parseCompany(s: string): { quality: number; belief: number } {
  const [q, b] = s.split(",").map(Number);
  if (!Number.isFinite(q) || !Number.isFinite(b ?? 0)) throw new Error(`--company wants quality,belief (e.g. -2,-3), not "${s}"`);
  return { quality: q!, belief: b ?? 0 };
}

/** The log of a session as it stands, ending at its present game time. */
function logOf(s: Session, header: CommandLog["header"]): CommandLog {
  return { header, entries: [...s.history], end: s.clock.world.t };
}

/** A new game of a level: its log, and the lines that open it. */
export function newGame(level: string, seed: number, o: PlayOptions & { damage?: "umpires" | "real"; escorts?: "as-now" | "coordinated"; calm?: true; nerve?: true; boarding?: true; company?: { quality: number; belief: number }; night?: number; hour?: "flood" | "middle-watch"; cove?: CoveNight; marines?: number; royalists?: number; soldiers?: number; herSoldiers?: number; blow?: { from: number; kn: number }; stranger?: false; raid?: RaidDay; pickup?: CoveDay; anchorage?: AnchorageDay; look?: LookDay; nextTaught?: true; askTold?: true; people?: Officer[]; charts?: Record<string, ChartNote[]> } = {}): { log: CommandLog; lines: string[] } {
  const day = { ...(o.royalists ? { royalists: o.royalists } : {}), ...(o.soldiers ? { soldiers: o.soldiers } : {}), ...(o.herSoldiers ? { herSoldiers: o.herSoldiers } : {}), ...(o.hour ? { hour: o.hour } : {}), ...(o.cove ? { cove: o.cove } : {}), ...(o.calm ? { calm: true as const } : {}), ...(o.nerve ? { nerve: true as const } : {}), ...(o.boarding ? { boarding: true as const } : {}), ...(o.company ? { company: o.company } : {}), ...(o.blow ? { blow: o.blow } : {}), ...(o.stranger === false ? { stranger: false as const } : {}), ...(o.raid ? { raid: o.raid } : {}), ...(o.pickup ? { pickup: o.pickup } : {}), ...(o.anchorage ? { anchorage: o.anchorage } : {}), ...(o.look ? { look: o.look } : {}), ...(o.nextTaught ? { nextTaught: true as const } : {}), ...(o.people ? { people: o.people } : {}) };
  const { session, lines } = start(level, seed, o, null, o.damage ?? null, o.escorts ?? "coordinated", o.night, o.marines, o.askTold ? { ...day, askTold: true } : day, o.charts);
  const escorts = session.clock.world.escorts, chartNotes = session.meta.chartNotes;
  const header: CommandLog["header"] = { type: "commands", v: COMMAND_LOG_VERSION, scenario: level, seed, autoPause: session.clock.autoPause, ...(o.damage ? { damage: o.damage } : {}), ...(escorts ? { escorts } : {}), ...(o.night !== undefined ? { night: o.night } : {}), ...(o.marines ? { marines: o.marines } : {}), ...day, ...(chartNotes ? { chartNotes } : {}) };
  return { log: logOf(session, header), lines };
}

/** A game played again to where its log ends: the session, and what was printed on the way (not for the player). */
export function resumeGame(log: CommandLog, o: PlayOptions = {}, before?: (s: Session) => void): { session: Session; lines: string[] } {
  const { session } = start(log.header.scenario, log.header.seed, o, log);
  before?.(session);
  const lines = replayCommands(session, log);
  return { session, lines };
}

/** The game where its log ends, from a kept session if one is given and can be put back, else played again. */
function standing(log: CommandLog, o: PlayOptions, from: Buffer | undefined, before?: (s: Session, append: boolean) => void): { session: Session; from: "snapshot" | "replay" } {
  if (from) {
    // A fresh session of the level to put it into: its world is replaced whole, so par need not be worked out.
    const { session } = start(log.header.scenario, log.header.seed, { par: false }, log);
    try {
      restoreSession(session, from);
      before?.(session, true);
      return { session, from: "snapshot" };
    } catch { /* not to be had: played again */ }
  }
  return { session: resumeGame(log, o, before ? (s) => before(s, false) : undefined).session, from: "replay" };
}

/**
 * One move: the game played again to where it stands (or put back from `from`, a session kept by `keep` at
 * the end of the last move on this log), the orders given in turn, then time run on for at most `minutes`
 * (stopping for anything the auto-pause stops for), then the status. Returns the log with the move in it, and
 * what the player would have read. `frames`: true keeps the god view's frames in `frames`; a file name writes
 * them there, from the start of the game (or, from a kept session, after those the file holds).
 */
export function moveGame(log: CommandLog, orders: string[], o: PlayOptions & { minutes?: number; frames?: boolean | string; keep?: boolean; from?: Buffer } = {}): { log: CommandLog; lines: string[]; frames: Frame[]; session: Session; from: "snapshot" | "replay"; snapshot: Buffer | null } {
  let frames: Frame[] = [];
  let close = () => {};
  const meta = { scenario: log.header.scenario, seed: log.header.seed };
  const watch = o.frames === true ? (s: Session) => { frames = keepFrames(s); } : typeof o.frames === "string" ? (s: Session, append: boolean) => { close = keepFramesTo(s, o.frames as string, append, meta); } : undefined;
  const { session, from } = standing(log, o, o.from, watch);
  try {
    return { ...played(session, log, orders, o.minutes ?? MOVE_MINUTES), frames, from, snapshot: o.keep ? keepSession(session) : null };
  } finally {
    close();
  }
}

/** The orders given and the time run on, in a session standing where `log` ends: the new log, and what was printed. */
function played(session: Session, log: CommandLog, orders: string[], minutes: number): { log: CommandLog; lines: string[]; session: Session } {
  const lines: string[] = [];
  const before = inquiryKey(session.clock.world.officers.inquiry);
  for (const order of orders) lines.push(`> ${order}`, ...execute(session, order));
  // A question his orders raised waits on the captain, as the REPL would: the clock does not run on past it.
  // Asked in this move's lines, the call says only whom to answer; standing from before, it puts it again.
  if (session.clock.world.officers.inquiry) {
    // A wait cut short by the question has made the call already (T87: it was printed twice).
    if (!lines.at(-1)?.startsWith("⚑")) lines.push(named(session.naming, interruptPrompt(session, lines, before)));
  }
  // While the raid's council sits the clock stands still, and every line would be an answer to it (T90).
  else if (minutes > 0 && !session.quit && !session.clock.world.council) lines.push(...execute(session, `next ${minutes}`));
  // Looking changes nothing, and is kept out of the log: and a question just put ("Run on until something turns up?") still waits for its yes, here and when the log is played again.
  const asked = session.askedNext, status = execute(session, "status");
  session.askedNext = asked;
  session.history = session.history.filter((e) => e.line !== "status");
  lines.push("", ...status);
  return { log: logOf(session, log.header), lines, session };
}

/** The status, without moving: what the player sees on deck now. */
export function lookGame(log: CommandLog, o: PlayOptions & { from?: Buffer } = {}): string[] {
  return execute(standing(log, o, o.from).session, "status");
}

/** A kept game as its file holds it: the key it is good for, the session, and whether the frames file runs to where it stands. */
interface KeptGame { key: string; session: Buffer; frames: boolean }

/** The session kept beside a game, if it was kept for this log by this code. */
function keptFor(file: string, log: CommandLog): KeptGame | null {
  if (!existsSync(file)) return null;
  try {
    const k = deserialize(readFileSync(file)) as KeptGame;
    return k.key === keepKey(writeGame(log)) ? k : null;
  } catch {
    return null;
  }
}

/** A game's log as the file keeps it. */
export function writeGame(log: CommandLog): string {
  const rows: object[] = [log.header, ...log.entries];
  if (log.end !== null) rows.push({ type: "end", t: log.end });
  return rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
}

/** A game's log read from the file's text. */
export const readGame = readCommandLog;

const USAGE = `Usage:
  npx tsx src/cli/play.ts new <level> [--seed N] [--game <file>] [--damage umpires|real] [--escorts as-now|coordinated] [--calm] [--nerve] [--boarding] [--repel] [--company q,b] [--attention 0..1] [--royalists N] [--soldiers N] [--her-soldiers N] [--alarmed]
  npx tsx src/cli/play.ts move <game> "<order>" ["<order>" ...] [--for <minutes>] [--no-picture]
  npx tsx src/cli/play.ts look <game>
  npx tsx src/cli/play.ts career new|say|move|look|papers|inspect <name> ...   (the career: play-career.ts)`;

function flag(args: string[], name: string): string | null {
  const i = args.indexOf(name);
  if (i < 0) return null;
  const v = args[i + 1] ?? null;
  args.splice(i, 2);
  return v;
}

export function save(file: string, log: CommandLog): void {
  mkdirSync(dirname(file), { recursive: true });
  writeWhole(file, writeGame(log));
}

/** "08:23" for a game time, as a file name allows. */
const stamp = (t: number) => `${String(Math.floor(t / 3600) + 8).padStart(2, "0")}${String(Math.floor(t / 60) % 60).padStart(2, "0")}${String(Math.floor(t) % 60).padStart(2, "0")}`;

/** The command line: `new`, `move` and `look`. Returns the lines to print. */
export async function main(argv: string[], root = process.cwd(), draw: () => number = drawSeed): Promise<string[]> {
  const args = [...argv];
  const cmd = args.shift();
  if (cmd === "new") {
    const given = flag(args, "--seed");
    const named = flag(args, "--game");
    const damage = flag(args, "--damage");
    const escorts = flag(args, "--escorts");
    const calm = args.includes("--calm");
    if (calm) args.splice(args.indexOf("--calm"), 1);
    const alarmed = args.includes("--alarmed");
    if (alarmed) args.splice(args.indexOf("--alarmed"), 1);
    const nerve = args.includes("--nerve");
    if (nerve) args.splice(args.indexOf("--nerve"), 1);
    const boarding = args.includes("--boarding");
    if (boarding) args.splice(args.indexOf("--boarding"), 1);
    const companyArg = flag(args, "--company"), company = companyArg ? parseCompany(companyArg) : undefined;
    const alarm = flag(args, "--attention"), attention = alarm === null ? undefined : parseAttention(alarm);
    const men = flag(args, "--royalists"), royalists = men === null ? 0 : parseRoyalists(men);
    const our = flag(args, "--soldiers"), soldiers = our === null ? 0 : parseSoldiers("--soldiers", our), her = flag(args, "--her-soldiers"), herSoldiers = her === null ? 0 : parseSoldiers("--her-soldiers", her);
    const which = flag(args, "--night"), night = which === null ? undefined : parseNight(which);
    const repel = args.includes("--repel");
    if (repel) args.splice(args.indexOf("--repel"), 1);
    const level = repel ? repelled(args[0] ?? null) : args[0];
    const fixed = given === null ? null : Number(given);
    if (!level || (fixed !== null && (!Number.isInteger(fixed) || fixed < 1))) return [USAGE];
    if (damage !== null && damage !== "umpires" && damage !== "real") return [USAGE];
    if (escorts !== null && escorts !== "as-now" && escorts !== "coordinated") return [USAGE];
    const { seed, drawn } = gameSeed(fixed, draw), rounds = roundsFor(level, { alarmed, ...(attention === undefined ? {} : { attention }) });
    const file = named ?? join(root, GAMES_DIR, `${level}-${seed}.jsonl`);
    const g = newGame(level, seed, { ...(damage ? { damage } : {}), ...(escorts ? { escorts } : {}), ...(calm ? { calm: true as const } : {}), ...(nerve ? { nerve: true as const } : {}), ...(boarding ? { boarding: true as const } : {}), ...(company ? { company } : {}), ...(attention !== undefined ? { pickup: { attention } } : {}), ...(royalists ? { royalists } : {}), ...(soldiers ? { soldiers } : {}), ...(herSoldiers ? { herSoldiers } : {}), ...(alarmed && level.startsWith("raid") ? { raid: { warned: true as const } } : {}), ...(rounds ? { pickup: { rounds } } : {}), ...(night ? { night } : {}) });
    save(file, g.log);
    return [...g.lines, "", ...(drawn ? [seedLine(level, seed)] : []), `Game saved to ${file}. Next: npx tsx src/cli/play.ts move ${file} "<order>"`];
  }
  if (cmd === "move" || cmd === "look") {
    const minutes = flag(args, "--for");
    const noPicture = args.includes("--no-picture");
    if (noPicture) args.splice(args.indexOf("--no-picture"), 1);
    const file = args.shift();
    if (!file || !existsSync(file)) return [file ? `No game at ${file}.` : USAGE];
    if (cmd === "look") return lookFile(file);
    return (await moveFile(file, args, { minutes: minutes === null ? null : Number(minutes), noPicture })).lines;
  }
  if (cmd === "career") return (await import("./play-career.ts")).careerMain(args, root, draw);
  return [USAGE];
}

/** The status of the game kept in `file`, without moving. */
export function lookFile(file: string, o: PlayOptions = {}): string[] {
  const log = readGame(readFileSync(file, "utf8"));
  const kept = keptFor(`${file.replace(/\.jsonl$/, "")}.snap`, log);
  return lookGame(log, { ...o, ...(kept ? { from: kept.session } : {}) });
}

/**
 * One move of the game kept in `file` (the command line's `move`): the game stood where it was left, the orders
 * given, time run on, the log and the kept session written back, and with a picture the god view's and the deck's.
 * Returns what the player would have read, and the session as the move left it.
 */
export async function moveFile(file: string, orders: string[], m0: { minutes?: number | null; noPicture?: boolean }, o: PlayOptions = {}): Promise<{ lines: string[]; session: Session }> {
  const noPicture = !!m0.noPicture;
  const log = readGame(readFileSync(file, "utf8"));
  const base = file.replace(/\.jsonl$/, "");
  const snap = `${base}.snap`, framesFile = `${base}.frames.jsonl`;
  const kept = keptFor(snap, log);
  // With a picture the frames are written too: from the kept game only if its frames file runs to where it stands.
  const from = kept && (noPicture || (kept.frames && existsSync(framesFile))) ? kept.session : undefined;
  const m = moveGame(log, orders, { ...o, ...(m0.minutes != null ? { minutes: m0.minutes } : {}), ...(noPicture ? {} : { frames: framesFile }), keep: true, ...(from ? { from } : {}) });
  save(file, m.log);
  if (m.snapshot) writeWhole(snap, serialize({ key: keepKey(writeGame(m.log)), session: m.snapshot, frames: !noPicture } satisfies KeptGame)); // a move with no picture writes no frames (the agent's UAT, 2026-12-19)
  else rmSync(snap, { force: true });
  if (noPicture) return { lines: m.lines, session: m.session };
  const recording = pictureRecording(framesFile);
  const png = `${base}.${stamp(m.log.end ?? 0)}.png`;
  const why = await capture(recording, png);
  // And the same moment from the quarterdeck, when the captain's view is built (the-captains-view.md, CV12).
  // Below at the table it is the chart (the-chart-table.md, CT9).
  const chart = atTheChart(m.session);
  const deckPng = `${base}.${stamp(m.log.end ?? 0)}.${chart ? "chart" : "deck"}.png`;
  const deckWhy = existsSync(join(DECK_DIR, "index.html")) ? await captureDeck(m.session, deckPng) : null;
  return { lines: [...m.lines, "", why ?? `Picture: ${png}`, ...(existsSync(join(DECK_DIR, "index.html")) ? [deckWhy ?? `${chart ? "At the chart" : "From the deck"}: ${deckPng}`] : [])], session: m.session };
}

// Not awaited at the top: `career` imports play-career.ts, which imports this module, and a top-level await here
// would leave that import waiting on itself (T78).
if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv.slice(2)).then((lines) => console.log(lines.join("\n")), (err: unknown) => {
    console.error((err as Error).message);
    process.exit(1);
  });
}
