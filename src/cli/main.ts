/**
 * The text prototype: `npm start [scenario] [--seed N] [--autopause normal|aggressive|off] [--no-autopause] [--dev] [--viz [port]] [--replay file] [--offline] [--no-journal] [--station exercise] [--save name] [--no-save]`.
 * A readline loop for orders, and a timer that advances real time while the game runs. With
 * --viz, the dev visualizer's page is served at http://localhost:<port>/ and watches the game.
 *
 * Orders are understood offline by the lexicon. With keys (the environment, or the gitignored
 * credentials/env.production), lines it cannot place go to Jev and then Claude, unless --offline.
 * Every line typed goes in the parse journal, journal/<time>-<scenario>.jsonl (journal.ts), unless
 * --no-journal; `npx tsx src/cli/journal.ts` reports on them.
 */
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "./args.ts";
import { readCommandLog, replayCommands, type CommandLog } from "./record.ts";
import { JOURNAL_DIR } from "./journal.ts";
import { keepProgress, progressSource } from "./saves.ts";
import { SCENARIOS } from "./scenarios.ts";
import { findStation, partOfStation, placeAtStation } from "../exercise/board.ts";
import { ClaudeInterpreter } from "../command/model.ts";
import { TypeSafeClassifier } from "../command/jev.ts";
import { loadKeys } from "../command/keys.ts";
import type { Providers } from "../command/interpret.ts";
import { createSession, execute, submit, tick } from "./session.ts";
import { startVizServer, type VizServer } from "./viz-server.ts";

const TICK_MS = 200;
const PAGE_DIR = join(import.meta.dirname, "..", "..", "tools", "viz", "dist");

async function main(argv: string[]): Promise<void> {
  const args = parseArgs(argv);
  let log: CommandLog | null = null;
  if (args.replay) {
    log = readCommandLog(readFileSync(args.replay, "utf8"));
    args.scenario = log.header.scenario;
    args.seed = log.header.seed;
    args.autoPause = log.header.autoPause;
    args.station = log.header.station ?? null;
  }
  const scenario = SCENARIOS[args.scenario];
  if (!scenario) {
    console.error(`No scenario "${args.scenario}". Scenarios: ${Object.keys(SCENARIOS).join(", ")}`);
    process.exit(1);
  }

  const { providers, tiers } = paidTiers(args.offline);
  const journal = args.journal ? journalFile(args.scenario) : null;
  let source: ReturnType<typeof progressSource>;
  try {
    source = progressSource(args.scenario, args.save, log);
  } catch (err) {
    console.error(`${(err as Error).message}\nMove the file aside, or start with --save <another name> or --no-save.`);
    process.exit(1);
  }
  // --station: the board laid with the part of working up that holds it (the hoy is in the second).
  const part = args.station ? partOfStation(args.station) : null;
  const world = scenario.create(args.seed, { ...(source.progress ? { progress: source.progress } : {}), ...(part ? { part } : {}) });
  if (args.station) {
    const st = world.board ? findStation(world.board, args.station) : null;
    if (!st) {
      console.error(`--station needs an exercise on the working-up board (npm start working-up -- --station narrows).${world.board ? ` Exercises: ${world.board.stations.map((x) => x.id).join(", ")}` : ""}`);
      process.exit(1);
    }
    placeAtStation(world, st.id);
    args.station = st.id;
  }
  const session = createSession(world, {
    autoPause: args.autoPause, scenario: args.scenario, seed: args.seed, ...(args.station ? { station: args.station } : {}),
    ...(providers ? { providers } : {}), ...(journal ? { journal: { file: journal } } : {}),
  });
  if (source.store) keepProgress(session, source.store);
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: "captain> " });
  let viz: VizServer | null = null;
  let closed = false; // input ended (Ctrl-D, or the end of piped input): no more prompts
  const prompt = (preserve?: boolean) => { if (!closed) rl.prompt(preserve); };

  const print = (lines: string[]) => {
    if (!lines.length) return;
    if (process.stdout.isTTY) process.stdout.write("\r\x1b[K"); // clear the prompt line first
    for (const l of lines) console.log(l);
    viz?.log(lines);
    prompt(true);
  };

  if (args.viz) {
    if (!existsSync(join(PAGE_DIR, "index.html"))) console.log("(The visualizer page is not built yet: npm run viz:build)");
    viz = await startVizServer(session, {
      port: args.viz.port,
      staticDir: PAGE_DIR,
      onCommand: (line, out) => {
        if (process.stdout.isTTY) process.stdout.write("\r\x1b[K");
        for (const l of [`> ${line} (from the visualizer)`, ...out]) console.log(l);
        prompt(true);
      },
    });
  }

  console.log("At Your Peril: a ship that sails.\n");
  console.log(scenario.describe);
  if (session.clock.world.exercise || session.clock.world.board) console.log(["", ...execute(session, "orders"), ""].join("\n"));
  if (viz) console.log(`Dev visualizer: ${viz.url}`);
  console.log(tiers);
  if (journal) console.log(`Journal: ${journal} (every line typed; npx tsx src/cli/journal.ts reports on them)`);
  if (source.store) console.log(`Progress: ${source.store.where} (saved after each exercise; --no-save keeps none)`);
  else if (log && world.board) console.log("Progress: from the recording; a replay saves nothing.");
  if (log) {
    console.log(`Replaying ${log.entries.length} orders from ${args.replay} (seed ${args.seed})...`);
    print(replayCommands(session, log));
    execute(session, "pause");
    print([...execute(session, "status"), "", "Replay done. The game waits here: carry on with any order (or resume)."]);
  } else print([...execute(session, "status"), "", "Type help for the orders. The clock starts with your first order (or resume)."]);
  if (args.dev) print(execute(session, "dev on"));

  const timer = setInterval(() => print(tick(session, TICK_MS / 1000)), TICK_MS);

  rl.on("line", (line) => {
    if (line.trim() === "viz") {
      print([viz ? `Dev visualizer: ${viz.url}` : "The visualizer is off (start with --viz)."]);
      return;
    }
    viz?.log([`> ${line}`]);
    void submit(session, line).then((out) => {
      if (session.quit) {
        for (const l of out) console.log(l);
        if (!closed) rl.close();
      } else if (out.length) print(out);
      else prompt();
    });
  });
  rl.on("close", () => {
    closed = true;
    // Finish the lines already typed (one may be with Jev or Claude) before quitting.
    void session.line.then(async () => {
      clearInterval(timer);
      if (!session.quit) execute(session, "quit");
      await (viz?.close() ?? Promise.resolve());
      process.exit(0);
    });
  });
  rl.prompt();
}

/** A new journal file for this game, under journal/ in the project (gitignored). */
function journalFile(scenario: string): string {
  const dir = join(import.meta.dirname, "..", "..", JOURNAL_DIR);
  mkdirSync(dir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return join(dir, `${stamp}-${scenario}.jsonl`);
}

/** The paid tiers of the order parser, for the keys the player has; and a line saying which. */
function paidTiers(offline: boolean): { providers: Providers | null; tiers: string } {
  if (offline) return { providers: null, tiers: "Orders: understood offline (--offline)." };
  const keys = loadKeys();
  const providers: Providers = {};
  if (keys.typesafe) providers.jev = new TypeSafeClassifier();
  if (keys.anthropic) providers.model = new ClaudeInterpreter();
  const named = [keys.typesafe && "Jev", keys.anthropic && "Claude"].filter(Boolean).join(" and ");
  return named
    ? { providers, tiers: `Orders: in your own words; what the lexicon can't place goes to ${named}.` }
    : { providers: null, tiers: "Orders: understood offline (no keys for Jev or Claude)." };
}

void main(process.argv.slice(2));
