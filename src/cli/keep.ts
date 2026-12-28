/**
 * A game kept as it stands, so the play harness's next move need not replay it from 08:00 (tickets.md, T31).
 *
 * - **What is kept:** the world whole, and the session's and the clock's own state (the reports said, the
 *   questions open, the command log, the auto-pause), in one structured clone (`node:v8`), so that what
 *   they share stays shared. The world is plain data but for its dice (`Rng`), whose class is put back on
 *   restoring. Anything else the clone would not give back exactly (a function, another class, a part that
 *   points back at the world itself) and nothing is kept: the move is replayed, as before.
 * - **When it is used:** only for the log it was kept for, by the code it was kept by. Its key is the log's
 *   text, the source of the game and the version of Node; any change to one, and the game is replayed. So a
 *   move from a kept game is the same game, printed the same, as the move replayed from the start
 *   (`test/cli/play-harness.test.ts` proves it on the sham fight and the first command).
 * - **What is not kept:** the session's links to the world outside (the observers, the journal, the parser's
 *   paid tiers, the opposing captain's desk): those are the fresh session's, made by starting the level.
 */
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { deserialize, serialize } from "node:v8";
import { Rng } from "../core/rng.ts";
import type { Session } from "./session.ts";

/** The session's links to the world outside: the fresh session's own, never kept. */
const LINKS = new Set(["clock", "trace", "observers", "record", "providers", "line", "journal", "note", "saveProgress", "desk", "officerDesk"]);
/** The clock's: the world, kept apart, and its links to the session. */
const CLOCK_LINKS = new Set(["world", "onEvent", "onStep"]);
/** Objects the structured clone gives back whole. */
const CLONED = [Array.prototype, Object.prototype, Map.prototype, Set.prototype, Date.prototype, null];

function ownState(o: object, links: Set<string>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !links.has(k)));
}

/**
 * The dice anywhere in `root`, or null if it holds something the clone would not give back exactly: a
 * function, an object of another class, or the world itself (it is put back into the session's own world).
 */
function diceIn(root: unknown, world: object): Rng[] | null {
  const dice: Rng[] = [];
  const seen = new Set<object>();
  const stack: unknown[] = [root];
  let first = true;
  while (stack.length) {
    const o = stack.pop();
    if (o === world && !first) return null;
    first = false;
    if (typeof o === "function") return null;
    if (o === null || typeof o !== "object" || seen.has(o)) continue;
    seen.add(o);
    if (o instanceof Rng) { dice.push(o); continue; }
    if (ArrayBuffer.isView(o)) continue;
    if (!CLONED.includes(Object.getPrototypeOf(o))) return null;
    if (o instanceof Map) { for (const [k, v] of o) stack.push(k, v); continue; }
    if (o instanceof Set) { for (const v of o) stack.push(v); continue; }
    for (const v of Object.values(o)) stack.push(v);
  }
  return dice;
}

/** The session as it stands, kept; null if it holds what could not be given back exactly. */
export function keepSession(s: Session): Buffer | null {
  const world = s.clock.world;
  const kept = { world, session: ownState(s, LINKS), clock: ownState(s.clock, CLOCK_LINKS) };
  const worldDice = diceIn(world, world);
  const restDice = diceIn({ session: kept.session, clock: kept.clock }, world);
  if (!worldDice || !restDice) return null;
  try {
    return serialize({ ...kept, dice: [...worldDice, ...restDice] });
  } catch {
    return null;
  }
}

/**
 * A kept session put back into `s`, a fresh session of the same level: its world emptied and filled from the
 * kept one (the session's own links hold it), the session's and clock's state set as it was.
 */
export function restoreSession(s: Session, kept: Buffer): void {
  const k = deserialize(kept) as { world: Record<string, unknown>; session: Record<string, unknown>; clock: Record<string, unknown>; dice: object[] };
  for (const d of k.dice) Object.setPrototypeOf(d, Rng.prototype);
  const world = s.clock.world as unknown as Record<string, unknown>;
  for (const key of Object.keys(world)) delete world[key];
  Object.assign(world, k.world);
  Object.assign(s, k.session);
  Object.assign(s.clock, k.clock);
}

/** The game's source, read whole: the key of a kept game changes with any change to it (some 30 ms). */
function sourceHash(): string {
  const h = createHash("sha1");
  const root = join(import.meta.dirname, "..");
  const walk = (dir: string): void => {
    for (const e of readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = join(dir, e.name);
      if (e.isDirectory()) walk(p);
      else if (p.endsWith(".ts") || p.endsWith(".json")) { h.update(p.slice(root.length)); h.update(readFileSync(p)); }
    }
  };
  walk(root);
  return h.digest("hex");
}

/** The key a game kept for the log written as `logText` is used under: that text, the game's source and Node's version. */
export function keepKey(logText: string): string {
  return createHash("sha1").update(sourceHash()).update(process.version).update(logText).digest("hex");
}
