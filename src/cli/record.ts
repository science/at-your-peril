/**
 * Command logs: the scenario, seed and every command with its game time. The simulation is
 * deterministic, so replaying the commands at their times reproduces the game exactly. Written
 * by `record <file>` in the REPL, replayed by `npm start -- --replay <file>`.
 */
import type { CoveNight, Officer } from "../exercise/career.ts";
import type { RaidDay } from "./raid-level.ts";
import type { AnchorageDay } from "./anchorage-level.ts";
import type { LookDay } from "./look-in-level.ts";
import type { CoveDay } from "./landing-level.ts";
import type { ChartNote } from "../coast/coast.ts";
import { runTo, type AutoPause } from "../time/controller.ts";
import type { Progress } from "../exercise/progress.ts";
import type { Reply } from "../command/reply.ts";
import type { ReplyKind } from "../orders/officers.ts";
import { answerDecision } from "../orders/captain.ts";
import { answerJudgement } from "../orders/judged.ts";
import type { DecisionEntry } from "./captain-desk.ts";
import type { JudgedEntry } from "./officer-desk.ts";
import { execute, tick, type Session } from "./session.ts";

/**
 * Version 2 adds the reply to an order a paid tier understood (Jev or the model), so replay
 * applies it without calling the service. Version 3 adds the captain's answer to an officer's
 * question when Jev read it from his own words. Older logs replay unchanged.
 */
export const COMMAND_LOG_VERSION = 3;

export interface CommandLogHeader {
  type: "commands";
  v: number;
  scenario: string;
  seed: number;
  /** Older logs hold true or false: auto-pause as it then was (now "aggressive") or off. */
  autoPause: AutoPause;
  /** Working up: the exercise whose start she began at (--station), if not the rendezvous. */
  station?: string;
  /** Working up: the saved progress the day began from, so a replay sails the same day. */
  progress?: Progress;
  /** Whose damage, when the game was begun with it other than the level's own (--damage; real-damage.md). */
  damage?: "umpires" | "real";
  /** The landing's night as the career chose it at Jersey, when it was not the dark of the moon (mission-2-joined.md). */
  night?: number;
  /** When the landing's boat went in, as the career chose in the council (T170), when it was the middle watch. */
  hour?: "flood" | "middle-watch";
  /** What the career brought to the cove (T225): the beach watched, the nephew dead. */
  cove?: CoveNight;
  /** The marines lent for a raid played from the career (mission-2-joined.md, J3). */
  marines?: number;
  /** The royalist soldiers aboard for the raid (--royalists, or the career's; the-royalists.md, R4). A log without it has none. */
  royalists?: number;
  /** Soldiers aboard in a fight, ours and theirs (--soldiers, --her-soldiers; boarding-while-fighting.md, B8). A log without them has none. */
  soldiers?: number;
  herSoldiers?: number;
  /** The anchorage played from the career's week (J4): the day's blow, and no stranger. */
  blow?: { from: number; kn: number };
  /** The raid played from the career's week (J6, finding 4): her name, the day, the orders, the day's wind and sea, Erquy roused. */
  raid?: RaidDay;
  /** The pickup played from the career's week: the week's last morning's wind (J6). */
  pickup?: CoveDay;
  /** The anchorage played from the career's week (J6): her name and the week's day. */
  anchorage?: AnchorageDay;
  /** A harbour looked into by the captain from the career's week (T312): the day, the wind and what is there. */
  look?: LookDay;
  /** The captain's own soundings on this coast's chart from the career, as the level began with them (T103). */
  chartNotes?: ChartNote[];
  /** He had been taught before how `next` waits for a boat (T178 part 4), so he is not told again. */
  nextTaught?: true;
  /** Her officers, where the career has changed them (shipsOfficers). Absent, those she began with. */
  people?: Officer[];
  stranger?: false;
  /** How the first command's escorts fight (--escorts; T71, T72). A log without it plays the default, together. */
  escorts?: "as-now" | "coordinated";
  /** Played in a flat calm all day (--calm; sweeps.md). A log without it plays the level's own weather. */
  calm?: true;
  /** Played with the ship's company's nerve (--nerve; T111). A log without it plays without. */
  nerve?: true;
  /** Played with boarding under fire and solid ships (--boarding; boarding-while-fighting.md). A log without it plays without. */
  boarding?: true;
  /** Our officers' choices were put to a judge (--officers-by-jev; T247, A7): his answers are among the entries. */
  judged?: true;
  /** Our officers' skills by role (K6a; World.skills). Absent, every officer at par. */
  skills?: Partial<Record<string, number>>;
  /** Why the people feel as they do, told by the first lieutenant (K5d; World.mood). Absent, nothing said. */
  mood?: { cause: string; by: number };
  /** The career's company spirits the level began with (T111, K1): our people's belief in the captain. Absent, ordinary. */
  spirits?: number;
  /** Our company's quality and belief set for UAT (--company q,b; T111): absent, the career's or ordinary. */
  company?: { quality: number; belief: number };
}
/**
 * One command, or (`decision`) an answer the opposing captain's provider gave, at the game time it
 * arrived: a replay puts it on the same decision and calls nothing (the-opposing-captain.md, P4).
 */
export interface CommandEntry { t: number; line: string; reply?: Reply; answer?: ReplyKind; decision?: DecisionEntry; /** A judge's answer to an officer's choice (officer-desk.ts). */ judged?: JudgedEntry }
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
    else {
      const e: CommandEntry = { t: r.t as number, line: r.line as string };
      if (r.reply) e.reply = r.reply as Reply;
      if (r.answer) e.answer = r.answer as ReplyKind;
      if (r.decision) e.decision = r.decision as DecisionEntry;
      if (r.judged) e.judged = r.judged as JudgedEntry;
      entries.push(e);
    }
  }
  return { header, entries, end };
}

/** One entry of a log given again, its moment having come: what was printed. */
export function giveAgain(s: Session, e: CommandEntry): string[] {
  if (e.decision) { answerDecision(s.clock.world, e.decision.vessel, e.decision.id, e.decision.answer); s.history.push(e); return []; }
  if (e.judged) { answerJudgement(s.clock.world, e.judged.id, e.judged.answer); s.history.push(e); return []; }
  return [`> ${e.line}`, ...execute(s, e.line, e.reply, e.answer)];
}

/** Re-run a log in a fresh session of the same scenario and seed. Returns what was printed. */
export function replayCommands(s: Session, log: CommandLog): string[] {
  const out: string[] = [];
  for (const e of log.entries) {
    runTo(s.clock, e.t);
    out.push(...giveAgain(s, e));
  }
  if (log.end !== null) runTo(s.clock, log.end);
  out.push(...tick(s, 0));
  return out;
}
