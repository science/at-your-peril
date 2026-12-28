/**
 * The time controller: pause, any whole rate of time compression from x1 to x100, and "next"
 * (run until the order in force is done or something interrupts). The simulation always advances in fixed steps, so
 * the rate only changes how much wall-clock time a step takes: history is the same at any rate.
 *
 * Auto-pause has three settings. Normal: an event significant enough for the current rate stops
 * the clock and waits for the captain (stay the course or belay), except reports that things went
 * as ordered (sail set, a tack done: `isRoutine`). Aggressive: those stop it too. Off: events are
 * still reported but the clock runs on (orders completing still end a "next").
 */
import { decidesNow } from "../orders/stops.ts";
import { DT, isRoutine, stepWorld, type GameEvent, type World } from "../orders/world.ts";

export type AutoPause = "off" | "normal" | "aggressive";
export const AUTO_PAUSE_MODES: readonly AutoPause[] = ["normal", "aggressive", "off"];

/** true and false, from older callers and command logs, mean normal and off. */
export const autoPauseMode = (v: AutoPause | boolean | undefined): AutoPause => (v === undefined || v === true ? "normal" : v === false ? "off" : v);

/** The rates the captain may set: any whole number of game seconds per real second, x1 to x100. */
export const MIN_RATE = 1;
export const MAX_RATE = 100;
export const isRate = (n: number): boolean => Number.isInteger(n) && n >= MIN_RATE && n <= MAX_RATE;

export interface Clock {
  world: World;
  /** Game seconds per wall-clock second. */
  rate: number;
  paused: boolean;
  autoPause: AutoPause;
  /** The event that paused the game, until the captain resumes. */
  interrupt: GameEvent | null;
  /** Game time owed from fractional steps (s). */
  carry: number;
  /** Called with every event as it happens (for presentation and logs). */
  onEvent?: (e: GameEvent) => void;
  /** Called after every step with its events (for traces, progress reports and viewers). */
  onStep?: (world: World, events: GameEvent[]) => void;
  /**
   * True while game time must stand still for an answer not yet come (the opposing captain's
   * decision due, its live provider still thinking: the-opposing-captain.md, "Answers in time").
   * History depends on the game time alone, so the clock waits rather than run on without it.
   */
  waiting?: () => boolean;
}

export function createClock(world: World, opts: { rate?: number; autoPause?: AutoPause | boolean } = {}): Clock {
  return { world, rate: opts.rate ?? 1, paused: false, autoPause: autoPauseMode(opts.autoPause), interrupt: null, carry: 0 };
}

export function pause(clock: Clock): void {
  clock.paused = true;
}

/** Resume play (acknowledging any interrupt: stay the course). */
export function resume(clock: Clock): void {
  clock.paused = false;
  clock.interrupt = null;
}

/** The fastest rate that is still real-time play: the captain reads the reports as they come. */
const REAL_TIME = 5;

/** The significance an event needs to interrupt at this rate ("next" counts as fast). */
export function interruptThreshold(rate: number): number {
  return rate <= REAL_TIME ? 1 : 2;
}

export function interrupts(e: GameEvent, rate: number, autoPause: AutoPause | boolean): boolean {
  const mode = autoPauseMode(autoPause);
  if (mode === "off") return false;
  if (e.significance >= 3) return true;
  // Normal in real time (x1 to x5): only where the captain must decide now (T115, stops.ts); the rest is told as she
  // runs on, an officer's question staying open (⚑). Run on fast (next, wait, above x5) a report is gone in a blink,
  // so there it stops as it did: for whatever is no routine success.
  if (mode === "normal") return rate <= REAL_TIME ? decidesNow(e) : !isRoutine(e) && e.significance >= interruptThreshold(rate);
  return e.significance >= interruptThreshold(rate);
}

/** Advance by `wallSeconds` of real time at the current rate. Returns the events. */
export function advance(clock: Clock, wallSeconds: number): GameEvent[] {
  if (clock.paused) return [];
  const owed = wallSeconds * clock.rate + clock.carry;
  const steps = Math.floor(owed / DT + 1e-6);
  clock.carry = Math.max(0, owed - steps * DT);
  const events: GameEvent[] = [];
  for (let i = 0; i < steps; i++) {
    // Waiting for an answer: the time owed is dropped, so the game does not leap ahead once it comes.
    if (clock.waiting?.()) { clock.carry = 0; break; }
    const stop = stepAndCheck(clock, clock.rate, events);
    if (stop) {
      clock.carry = 0;
      break;
    }
  }
  return events;
}

/** "waiting": game time stands still for an answer (`Clock.waiting`); run on once it has come. */
export type RunUntilReason = "completed" | "interrupt" | "limit" | "waiting";

export interface RunUntilResult {
  reason: RunUntilReason;
  events: GameEvent[];
  /** The interrupting or completing event. */
  event?: GameEvent;
  /** Waiting: the game time still to run (s). */
  left?: number;
}

/**
 * "Next": run at full speed until the order in force (or the sail order) is done, an event
 * interrupts, or `maxSeconds` of game time pass.
 */
export function runUntil(
  clock: Clock,
  opts: { maxSeconds: number; stopOnCompletion?: boolean; until?: () => boolean; quiet?: (e: GameEvent) => boolean; stopAt?: (e: GameEvent) => boolean },
): RunUntilResult {
  resume(clock);
  const events: GameEvent[] = [];
  const steps = Math.round(opts.maxSeconds / DT);
  const stopOnCompletion = opts.stopOnCompletion ?? true;
  for (let i = 0; i < steps; i++) {
    if (clock.waiting?.()) return { reason: "waiting", events, left: opts.maxSeconds - i * DT };
    const from = events.length;
    const stop = stepAndCheck(clock, Infinity, events, opts.quiet);
    if (stop) return { reason: "interrupt", events, event: clock.interrupt! };
    const done = events.slice(from).find((e) => e.type === "OrderCompleted" && !opts.quiet?.(e));
    if (done && stopOnCompletion) return { reason: "completed", events, event: done };
    const at = opts.stopAt && events.slice(from).find(opts.stopAt);
    if (at) return { reason: "completed", events, event: at };
    if (opts.until?.()) return { reason: "completed", events, event: done };
  }
  return { reason: "limit", events };
}

/**
 * Replay: step to game time `t` (never backwards), through any interrupts, calling the hooks as
 * play would. Pausing never changes the world, so a command log replays by running to each
 * command's time and issuing it.
 */
export function runTo(clock: Clock, t: number): GameEvent[] {
  const events: GameEvent[] = [];
  while (clock.world.t < t - 1e-9) stepAndCheck(clock, Infinity, events);
  return events;
}

/** One step; true if an event interrupted (the clock is then paused). Events `quiet` names do not, short of trouble. */
function stepAndCheck(clock: Clock, rate: number, out: GameEvent[], quiet?: (e: GameEvent) => boolean): boolean {
  const events = stepWorld(clock.world);
  clock.onStep?.(clock.world, events);
  let stop = false;
  for (const e of events) {
    out.push(e);
    clock.onEvent?.(e);
    if (!stop && e.type !== "OrderCompleted" && interrupts(e, rate, clock.autoPause) && !(quiet?.(e) && e.significance < 3)) {
      clock.interrupt = e;
      clock.paused = true;
      stop = true;
    }
  }
  // In real time, an order completing is a decision point too.
  if (!stop && rate !== Infinity && clock.autoPause !== "off") {
    const done = events.find((e) => e.type === "OrderCompleted" && interrupts(e, rate, clock.autoPause));
    if (done) {
      clock.interrupt = done;
      clock.paused = true;
      stop = true;
    }
  }
  return stop;
}
