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
 * - **Offline:** orders are read by the lexicon alone, and the opposing captain is the coded one.
 *   The same log and seed give the same game, so a match can be replayed and looked at afterwards
 *   (`npm start -- --replay <game> --viz`).
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { drawSeed, gameSeed, seedLine } from "./args.ts";
import { startLevel } from "./game.ts";
import { COMMAND_LOG_VERSION, readCommandLog, replayCommands, type CommandLog } from "./record.ts";
import { execute, interruptPrompt, type Session } from "./session.ts";
import { atTheChart, capture, captureDeck, DECK_DIR, keepFrames, recordingOf } from "./picture.ts";
import type { Frame } from "../inspect/frame.ts";

/** Where games are kept unless named (gitignored). */
export const GAMES_DIR = "games";
/** A move runs on at most this long (game minutes) unless told. */
export const MOVE_MINUTES = 10;

export interface PlayOptions {
  /** Tests may skip working out par; a game must be resumed as it was begun. */
  par?: boolean;
}

/** The session for a level and seed: no save is kept, and nothing is journalled. */
function start(level: string, seed: number, o: PlayOptions, replay: CommandLog | null): { session: Session; lines: string[] } {
  const r = startLevel(level, { seed, autoPause: replay?.header.autoPause ?? "normal", station: replay?.header.station ?? null, save: null, replay, ...(o.par === false ? { par: false } : {}) });
  if ("error" in r) throw new Error(r.error);
  r.session.history = []; // the opening ("orders") is the game's, not a move: kept out of the log
  return r;
}

/** The log of a session as it stands, ending at its present game time. */
function logOf(s: Session, header: CommandLog["header"]): CommandLog {
  return { header, entries: [...s.history], end: s.clock.world.t };
}

/** A new game of a level: its log, and the lines that open it. */
export function newGame(level: string, seed: number, o: PlayOptions = {}): { log: CommandLog; lines: string[] } {
  const { session, lines } = start(level, seed, o, null);
  const header: CommandLog["header"] = { type: "commands", v: COMMAND_LOG_VERSION, scenario: level, seed, autoPause: session.clock.autoPause };
  return { log: logOf(session, header), lines };
}

/** A game played again to where its log ends: the session, and what was printed on the way (not for the player). */
export function resumeGame(log: CommandLog, o: PlayOptions = {}, before?: (s: Session) => void): { session: Session; lines: string[] } {
  const { session } = start(log.header.scenario, log.header.seed, o, log);
  before?.(session);
  const lines = replayCommands(session, log);
  return { session, lines };
}

/**
 * One move: the game played again to where it stands, the orders given in turn, then time run on for
 * at most `minutes` (stopping for anything the auto-pause stops for), then the status. Returns the log
 * with the move in it, and what the player would have read.
 */
export function moveGame(log: CommandLog, orders: string[], o: PlayOptions & { minutes?: number; frames?: boolean } = {}): { log: CommandLog; lines: string[]; frames: Frame[]; session: Session } {
  let frames: Frame[] = [];
  const { session } = resumeGame(log, o, o.frames ? (s) => { frames = keepFrames(s); } : undefined);
  const lines: string[] = [];
  for (const order of orders) lines.push(`> ${order}`, ...execute(session, order));
  const minutes = o.minutes ?? MOVE_MINUTES;
  // A question his orders raised waits on the captain, as the REPL would: the clock does not run on past it.
  if (session.clock.world.officers.inquiry) lines.push(interruptPrompt(session));
  else if (minutes > 0 && !session.quit) lines.push(...execute(session, `next ${minutes}`));
  const status = execute(session, "status");
  session.history = session.history.filter((e) => e.line !== "status"); // looking changes nothing: kept out of the log
  lines.push("", ...status);
  return { log: logOf(session, log.header), lines, frames, session };
}

/** The status, without moving: what the player sees on deck now. */
export function lookGame(log: CommandLog, o: PlayOptions = {}): string[] {
  return execute(resumeGame(log, o).session, "status");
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
  npx tsx src/cli/play.ts new <level> [--seed N] [--game <file>]
  npx tsx src/cli/play.ts move <game> "<order>" ["<order>" ...] [--for <minutes>] [--no-picture]
  npx tsx src/cli/play.ts look <game>`;

function flag(args: string[], name: string): string | null {
  const i = args.indexOf(name);
  if (i < 0) return null;
  const v = args[i + 1] ?? null;
  args.splice(i, 2);
  return v;
}

function save(file: string, log: CommandLog): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, writeGame(log));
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
    const level = args[0];
    const fixed = given === null ? null : Number(given);
    if (!level || (fixed !== null && (!Number.isInteger(fixed) || fixed < 1))) return [USAGE];
    const { seed, drawn } = gameSeed(fixed, draw);
    const file = named ?? join(root, GAMES_DIR, `${level}-${seed}.jsonl`);
    const g = newGame(level, seed);
    save(file, g.log);
    return [...g.lines, "", ...(drawn ? [seedLine(level, seed)] : []), `Game saved to ${file}. Next: npx tsx src/cli/play.ts move ${file} "<order>"`];
  }
  if (cmd === "move" || cmd === "look") {
    const minutes = flag(args, "--for");
    const noPicture = args.includes("--no-picture");
    if (noPicture) args.splice(args.indexOf("--no-picture"), 1);
    const file = args.shift();
    if (!file || !existsSync(file)) return [file ? `No game at ${file}.` : USAGE];
    const log = readGame(readFileSync(file, "utf8"));
    if (cmd === "look") return lookGame(log);
    const m = moveGame(log, args, { ...(minutes !== null ? { minutes: Number(minutes) } : {}), frames: !noPicture });
    save(file, m.log);
    if (noPicture) return m.lines;
    const base = file.replace(/\.jsonl$/, "");
    const recording = recordingOf(m.frames, { scenario: log.header.scenario, seed: log.header.seed });
    writeFileSync(`${base}.frames.jsonl`, recording);
    const png = `${base}.${stamp(m.log.end ?? 0)}.png`;
    const why = await capture(recording, png);
    // And the same moment from the quarterdeck, when the captain's view is built (the-captains-view.md, CV12).
    // Below at the table it is the chart (the-chart-table.md, CT9).
    const chart = atTheChart(m.session);
    const deckPng = `${base}.${stamp(m.log.end ?? 0)}.${chart ? "chart" : "deck"}.png`;
    const deckWhy = existsSync(join(DECK_DIR, "index.html")) ? await captureDeck(m.session, deckPng) : null;
    return [...m.lines, "", why ?? `Picture: ${png}`, ...(existsSync(join(DECK_DIR, "index.html")) ? [deckWhy ?? `${chart ? "At the chart" : "From the deck"}: ${deckPng}`] : [])];
  }
  return [USAGE];
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    console.log((await main(process.argv.slice(2))).join("\n"));
  } catch (err) {
    console.error((err as Error).message);
    process.exit(1);
  }
}
