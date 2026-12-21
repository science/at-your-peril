/**
 * A tool asking the gate before it does heavy work (scripts/gate.sh; docs/design/tickets.md, T173 part 1).
 *
 * The gate is one machine-wide count of memory and cores: a job says what it needs and waits its turn if that does
 * not fit beside what the other sessions are running. The shell scripts ask it directly. A tool written in
 * TypeScript (the sail table script, the fight measures) asks by running itself again under the gate, so that it is
 * gated however it was started. Nothing in the game calls this: only the tools' own command lines.
 */
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/** What a tool asks of the gate. */
export interface GateNeeds {
  /** Megabytes the tool needs whatever its workers. */
  mb: number;
  /** Cores it needs besides its workers' (1 by default; 0 where the tool only waits for its workers). */
  cores?: number;
  /** The fewest and the most worker processes it can use; the gate grants as many as fit (`grantedWorkers`). */
  workers?: [min: number, max: number];
  /** Megabytes each worker needs; each also takes a core. */
  mbEach?: number;
  /** Work that can wait (a sail table, a fight measure): it takes only the workers that leave room for the suite. */
  background?: boolean;
  /** What to call the job in a waiting line and in `scripts/gate.sh status`. */
  label: string;
}

type Env = Record<string, string | undefined>;

/** The gate's options for these needs; null when there is nothing to ask (the gate is held already, or switched off). */
export function gateArgs(needs: GateNeeds, env: Env): string[] | null {
  if (env.AYP_GATE_HELD || env.AYP_GATE === "off") return null;
  return [
    ...(needs.background ? ["--background"] : []),
    "--mb", String(needs.mb), "--cores", String(needs.cores ?? 1),
    ...(needs.workers ? ["--workers", `${needs.workers[0]}-${needs.workers[1]}`, "--mb-each", String(needs.mbEach ?? 0)] : []),
    "--label", needs.label,
  ];
}

/**
 * The number of workers this process may start, given the `most` it can use. The gate's grant, where this tool asked
 * for workers; never more than it can use. One, where the gate is held by a job that started this tool and asked for
 * no workers: the tool has leave for none of its own. Its own figure where there is no gate (switched off).
 */
export function grantedWorkers(most: number, env: Env = process.env): number {
  const granted = Number(env.AYP_GATE_WORKERS);
  if (granted) return Math.min(granted, most);
  return env.AYP_GATE_HELD ? 1 : most;
}

/**
 * Call first in a tool's command line. If the gate is already held (the tool was started by a gated script, or this
 * is the second run), it returns and the tool goes on. Otherwise it runs this same command again under the gate,
 * waits for it, and ends this process with its exit status: it does not return.
 */
export async function throughGate(needs: GateNeeds): Promise<void> {
  const args = gateArgs(needs, process.env);
  if (!args) return;
  const gate = fileURLToPath(new URL("../../scripts/gate.sh", import.meta.url));
  const child = spawn(gate, [...args, "--", process.execPath, ...process.execArgv, ...process.argv.slice(1)], { stdio: "inherit" });
  // A signal sent to this process alone is passed on, so the job under the gate does not outlive it.
  for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(signal, () => child.kill(signal));
  const status = await new Promise<number>((resolve, reject) => {
    child.on("error", reject);
    child.on("exit", (code, signal) => resolve(code ?? (signal ? 1 : 0)));
  });
  process.exit(status);
}
