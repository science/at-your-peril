/**
 * Command logs: the scenario, seed and every command with its game time. The simulation is
 * deterministic, so replaying the commands at their times reproduces the game exactly. Written
 * by `record <file>` in the REPL, replayed by `npm start -- --replay <file>`.
 */
import { runTo, type AutoPause } from "../time/controller.ts";
import type { Reply } from "../command/reply.ts";
import { execute, tick, type Session } from "./session.ts";

/**
 * Version 2 adds the reply to an order a paid tier understood (Jev or the model), so replay
 * applies it without calling the service. Version 1 logs (lines only) replay unchanged.
 */
export const COMMAND_LOG_VERSION = 2;

export interface CommandLogHeader {
  type: "commands";
  v: number;
  scenario: string;
  seed: number;
  /** Older logs hold true or false: auto-pause as it then was (now "aggressive") or off. */
  autoPause: AutoPause;
}
export interface CommandEntry { t: number; line: string; reply?: Reply }
export interface CommandLog { header: CommandLogHeader; entries: CommandEntry[]; end: number | null }

export function readCommandLog(text: string): CommandLog {
  const rows = text.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l) as Record<string, unknown>);
  const header = rows[0] as unknown as CommandLogHeader | undefined;
  if (header?.type !== "commands") throw new Error("Not a command log (record <file> writes one)");
  const ap = header.autoPause as AutoPause | boolean;
  if (typeof ap === "boolean") header.autoPause = ap ? "aggressive" : "off";
  const entries: CommandEntry[] = [];
  let end: number | null = null;
  for (const r of rows.slice(1)) {
    if (r.type === "end") end = r.t as number;
    else entries.push(r.reply ? { t: r.t as number, line: r.line as string, reply: r.reply as Reply } : { t: r.t as number, line: r.line as string });
  }
  return { header, entries, end };
}

/** Re-run a log in a fresh session of the same scenario and seed. Returns what was printed. */
export function replayCommands(s: Session, log: CommandLog): string[] {
  const out: string[] = [];
  for (const e of log.entries) {
    runTo(s.clock, e.t);
    out.push(`> ${e.line}`, ...execute(s, e.line, e.reply));
  }
  if (log.end !== null) runTo(s.clock, log.end);
  out.push(...tick(s, 0));
  return out;
}
