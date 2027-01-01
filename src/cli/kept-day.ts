/**
 * A day at sea kept while it is played, and taken up again where it was left (docs/design/the-public-site.md, "The kept day"). On the site the game lives in the page,
 * and is gone when the page is closed or loaded again; the saves are written only as a day ends. So what the day began from and every order since is kept beside them
 * (`<save>.day.json`), and the next start begins the same day and gives the same orders at the same moments, as a replay does (record.ts). It is not a replay: the career
 * and the journal are written as they were the first time, and he goes on from there. With --keep-day only: at a terminal the game outlives its pages.
 */
import { existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { runTo } from "../time/controller.ts";
import { giveAgain, type CommandEntry } from "./record.ts";
import { SAVES_DIR } from "./saves.ts";
import { execute, tick, type Session } from "./session.ts";
import type { KeptPassage } from "../exercise/kept-passages.ts";
import type { RuledLeg } from "./viz-server.ts";
import { writeWhole } from "./write-whole.ts";

/** How the level was begun: what `begin` in main.ts was asked for, and the seed it drew. */
export interface DayBegun { level: string; seed: number; service: boolean; fromCareer: boolean; journal: string | null }
export interface KeptDay extends DayBegun {
  v: 1;
  /** Which making of the game it was played in: another may not play the same orders to the same end. */
  build: string | null;
  /** The saves' own files as they stood when it began; null, one that there was not. */
  saves: Record<string, string | null>;
  /** Every order, at its moment; and how far the clock has run. */
  entries: CommandEntry[];
  t: number;
  /** His own lines on the chart, which are no part of the game (viz-server.ts): none, if he has ruled none. */
  legs?: RuledLeg[];
  /** And his passages. */
  passages?: KeptPassage[];
}

const SAVED = [".json", ".levels.json", ".career.json"] as const;
const dayFile = (save: string, dir: string): string => join(dir, `${save}.day.json`);
const textOf = (file: string): string | null => (existsSync(file) ? readFileSync(file, "utf8") : null);

/** The day kept for this save; null, if there is none or it cannot be read. */
export function keptDay(save: string, dir = SAVES_DIR): KeptDay | null {
  try {
    const d = JSON.parse(textOf(dayFile(save, dir)) ?? "null") as KeptDay | null;
    return d?.v === 1 && typeof d.level === "string" && Array.isArray(d.entries) && Number.isFinite(d.t) ? d : null;
  } catch { return null; }
}
export function dropDay(save: string, dir = SAVES_DIR): void { rmSync(dayFile(save, dir), { force: true }); }

/** This many seconds of the game may be lost with no order given in them. */
const EVERY_S = 10;

/** Begun before the level is, so that it has the saves as they were: then told of the game many times a minute, and at its end. */
export function dayKeeper(save: string, begun: DayBegun, build: string | null, dir = SAVES_DIR): { keep(s: Session, legs?: readonly RuledLeg[], passages?: readonly KeptPassage[]): void; done(): void } {
  const saves = savesNow(save, dir);
  const none: readonly RuledLeg[] = []; // one list, so that no lines twice over is no change
  const unlaid: readonly KeptPassage[] = [];
  let orders = -1, t = -Infinity, lines = none, laid = unlaid;
  return {
    keep(s, legs = none, passages = unlaid) {
      const now = s.clock.world.t;
      if (s.history.length === orders && Math.abs(now - t) < EVERY_S && legs === lines && passages === laid) return;
      orders = s.history.length; t = now; lines = legs; laid = passages;
      mkdirSync(dir, { recursive: true });
      writeWhole(dayFile(save, dir), JSON.stringify({ v: 1, build, ...begun, saves, entries: s.history, t, ...(legs.length ? { legs: [...legs] } : {}), ...(passages.length ? { passages: [...passages] } : {}) } satisfies KeptDay) + "\n");
    },
    done: () => dropDay(save, dir),
  };
}

/** Every file of this save as it stands. */
export const savesNow = (save: string, dir = SAVES_DIR): KeptDay["saves"] => Object.fromEntries(SAVED.map((x) => [x, textOf(join(dir, save + x))]));
/** The saves put back as they were: when the day began, for what it wrote in them it will write again. */
export function putBack(save: string, saves: KeptDay["saves"], dir = SAVES_DIR): void {
  for (const x of SAVED) {
    const text = saves[x] ?? null, file = join(dir, save + x);
    if (text !== null) writeWhole(file, text); else rmSync(file, { force: true });
  }
}

/** Whatever else the program has to do is let in now and then. */
const breath = (): Promise<void> => new Promise((on) => setTimeout(on, 0));

/** The clock is run this far at a time, so that how far it has got can be told. */
const STRIDE_S = 60;

/** The day's orders given again to `s`, the same level begun afresh, up to the moment he left. The clock is then stopped. What was said comes back; `told` hears how much is done, from 0 to 1. */
export async function takeUp(s: Session, day: KeptDay, told: (part: number) => void = () => {}): Promise<string[]> {
  const out: string[] = [], end = Math.max(day.t, 1);
  const runOn = async (t: number): Promise<void> => {
    while (s.clock.world.t < t - 1e-9) { runTo(s.clock, Math.min(t, s.clock.world.t + STRIDE_S)); told(Math.min(1, s.clock.world.t / end)); await breath(); }
  };
  for (const e of day.entries) { await runOn(e.t); out.push(...giveAgain(s, e)); }
  await runOn(day.t);
  out.push(...tick(s, 0));
  execute(s, "pause");
  return out;
}
