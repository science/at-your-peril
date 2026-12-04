/**
 * The text prototype: `npm start [scenario] [--seed N] [--no-autopause] [--dev] [--viz [port]] [--replay file]`.
 * A readline loop for orders, and a timer that advances real time while the game runs. With
 * --viz, the dev visualizer's page is served at http://localhost:<port>/ and watches the game.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { parseArgs } from "./args.ts";
import { readCommandLog, replayCommands, type CommandLog } from "./record.ts";
import { SCENARIOS } from "./scenarios.ts";
import { createSession, execute, tick } from "./session.ts";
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
  }
  const scenario = SCENARIOS[args.scenario];
  if (!scenario) {
    console.error(`No scenario "${args.scenario}". Scenarios: ${Object.keys(SCENARIOS).join(", ")}`);
    process.exit(1);
  }

  const session = createSession(scenario.create(args.seed), { autoPause: args.autoPause, scenario: args.scenario, seed: args.seed });
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: "captain> " });
  let viz: VizServer | null = null;

  const print = (lines: string[]) => {
    if (!lines.length) return;
    if (process.stdout.isTTY) process.stdout.write("\r\x1b[K"); // clear the prompt line first
    for (const l of lines) console.log(l);
    viz?.log(lines);
    rl.prompt(true);
  };

  if (args.viz) {
    if (!existsSync(join(PAGE_DIR, "index.html"))) console.log("(The visualizer page is not built yet: npm run viz:build)");
    viz = await startVizServer(session, {
      port: args.viz.port,
      staticDir: PAGE_DIR,
      onCommand: (line, out) => {
        if (process.stdout.isTTY) process.stdout.write("\r\x1b[K");
        for (const l of [`> ${line} (from the visualizer)`, ...out]) console.log(l);
        rl.prompt(true);
      },
    });
  }

  console.log("At Your Peril: a ship that sails.\n");
  console.log(scenario.describe);
  if (session.clock.world.exercise) console.log(["", ...execute(session, "orders"), ""].join("\n"));
  if (viz) console.log(`Dev visualizer: ${viz.url}`);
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
    const out = execute(session, line);
    if (session.quit) {
      for (const l of out) console.log(l);
      rl.close();
    } else if (out.length) print(out);
    else rl.prompt();
  });
  rl.on("close", () => {
    clearInterval(timer);
    if (!session.quit) execute(session, "quit");
    void (viz?.close() ?? Promise.resolve()).then(() => process.exit(0));
  });
  rl.prompt();
}

void main(process.argv.slice(2));
