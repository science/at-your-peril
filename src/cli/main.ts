/**
 * The text prototype: `npm start [scenario] [--seed N] [--no-autopause] [--dev]`.
 * A readline loop for orders, and a timer that advances real time while the game runs.
 */
import { createInterface } from "node:readline";
import { SCENARIOS } from "./scenarios.ts";
import { createSession, execute, tick } from "./session.ts";

const TICK_MS = 200;

function main(argv: string[]): void {
  const flag = (name: string) => argv.includes(name);
  const seedAt = argv.indexOf("--seed");
  const seed = seedAt >= 0 ? Number(argv[seedAt + 1]) : 1;
  const name = argv.find((a, i) => !a.startsWith("--") && argv[i - 1] !== "--seed") ?? "demo";
  const scenario = SCENARIOS[name];
  if (!scenario) {
    console.error(`No scenario "${name}". Scenarios: ${Object.keys(SCENARIOS).join(", ")}`);
    process.exit(1);
  }

  const session = createSession(scenario.create(seed), { autoPause: !flag("--no-autopause") });
  const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: "captain> " });

  const print = (lines: string[]) => {
    if (!lines.length) return;
    if (process.stdout.isTTY) process.stdout.write("\r\x1b[K"); // clear the prompt line first
    for (const l of lines) console.log(l);
    rl.prompt(true);
  };

  console.log("At Your Peril: a ship that sails.\n");
  console.log(scenario.describe);
  print([...execute(session, "status"), "", "Type help for the orders. The clock starts with your first order (or resume)."]);
  if (flag("--dev")) print(execute(session, "dev on"));

  const timer = setInterval(() => print(tick(session, TICK_MS / 1000)), TICK_MS);

  rl.on("line", (line) => {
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
    process.exit(0);
  });
  rl.prompt();
}

main(process.argv.slice(2));
