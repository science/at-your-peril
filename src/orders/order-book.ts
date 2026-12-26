/**
 * The captain's orders, and how they stand (docs/design/the-chart-table.md, model 5): his orders
 * broken into their parts, and each part's state as he has been told it.
 *
 * - **The parts** come from the level: a trial's start, marks with their sides, finish and time
 *   allowed (or its station, the hoy, the boat, the guns, the sham fight); working up's exercises on
 *   the board; the first command's convoy and escorts; a level's briefing aims (`World.aims`), which
 *   stand and are not judged.
 * - **How each part stands** is not begun, in hand, done or failed, and changes **only on an event
 *   that tells the captain**: every change keeps the event, so its line and its time can be shown
 *   with it. The truth alone ticks nothing: a mark passed and not reported is not ticked.
 * - **The first lieutenant's warnings** about the orders (the time allowed at risk, no ground made)
 *   are kept against the part they are about, with their time.
 * - No par, here as everywhere (decisions.md, 2026-12-08).
 *
 * The chart page (CT7) and the `orders` command read the same record, so they cannot disagree.
 */
import { distanceWords, allowedWords } from "../exercise/orders.ts";
import type { GameEvent } from "./types.ts";
import { convoyCount } from "./convoy.ts";
import type { World } from "./world.ts";

export type PartState = "not begun" | "in hand" | "done" | "failed" | "standing";

/** The event that told the captain, kept so its line and time can be shown. */
export interface Told { t: number; event: GameEvent }

export interface OrderPart {
  id: string;
  /** In the captain's words, from his orders. */
  words: string;
  state: PartState;
  /** The latest report about this part, and when. */
  told: Told | null;
  /** The first lieutenant's warnings about it, the latest last (three at most). */
  warnings: Told[];
}

export interface OrderSection {
  /** "board", "trial:<id>", "convoy" or "aims". */
  key: string;
  parts: OrderPart[];
}

/** The order book: begun at the first step, as the reckoning is. */
export function orderBookOf(world: World): OrderSection[] {
  return world.orderBook ?? [];
}

/** The book as it stands, or as it will be begun: before the clock has run there is none kept yet, and the captain has his orders. */
export function orderBookNow(world: World): OrderSection[] {
  return world.orderBook ?? sync({ ...world, orderBook: [] });
}

const part = (id: string, words: string, state: PartState = "not begun"): OrderPart => ({ id, words, state, told: null, warnings: [] });

/** A trial's parts, in the captain's words. The first is in hand from the start. */
function trialParts(world: World): OrderPart[] {
  const ex = world.exercise!, name = (id: string) => world.objects.find((o) => o.id === id)?.name ?? id;
  const between = (ends: readonly [string, string]) => `between ${name(ends[0])} and ${name(ends[1])}`;
  const ps: OrderPart[] = [];
  if (ex.kind === "course") {
    ps.push(part("start", `Sail ${between(ex.course.start)}, the start`));
    ex.course.legs.forEach((l, i) => ps.push(part(`leg${i}`, l.kind === "mark" ? `Round ${name(l.mark)}, keeping it on your ${l.side} hand` : `Pass through the gate ${between(l.ends)}`)));
    ps.push(part("finish", `Finish ${between(ex.course.finish)}`));
  } else if (ex.kind === "station") {
    const s = ex.station;
    if (s.start) ps.push(part("start", `Sail ${between(s.start)}, the start`));
    ps.push(part("station", `Bring to within ${distanceWords(s.within)} of ${name(s.object)} and hold her there ${Math.round(s.hold / 60)} minutes`));
  } else if (ex.kind === "board") {
    ps.push(part("start", `Sail ${between(ex.boarding.start)}, the start`));
    ps.push(part("aboard", `Lay ${name(ex.boarding.vessel)} aboard, grapple her and board her`));
  } else if (ex.kind === "engage") {
    const her = world.ships.find((v) => v.id === ex.engage.enemy)?.ship.name ?? ex.engage.enemy;
    ps.push(part("start", `Sail ${between(ex.engage.start)}, the start`));
    ps.push(part("action", `Engage the ${her} until one ship or the other must strike`));
  } else if (ex.kind === "lead") {
    ps.push(part("away", "Hoist out the cutter and send her away"));
    ps.push(part("follow", "Follow her in her wake, answering her signals"));
    ps.push(part("recall", "Recall her and hoist her in"));
  } else if (ex.kind === "mark") {
    ps.push(part("fire", `Fire four rounds a gun at ${name(ex.mark.target)}`));
  }
  if (ex.limit !== null) ps.push(part("time", `Complete it in under ${allowedWords(ex.limit)}`));
  if (ps[0]) ps[0].state = "in hand";
  return ps;
}

/** The sections the world's orders call for now, keeping those already kept. */
function sync(world: World): OrderSection[] {
  const book = (world.orderBook ??= []);
  const has = (key: string) => book.some((s) => s.key === key);
  if (world.aims && !has("aims")) book.push({ key: "aims", parts: world.aims.map((a, i) => part(`aim${i}`, a, "standing")) });
  if (world.board && !has("board")) book.push({ key: "board", parts: world.board.stations.map((s) => part(s.id, s.title)) });
  // The anchorage's lone stranger is no convoy (anchoring.md, Decided here 26): the level's own aims speak of her.
  if (world.convoy && !world.convoy.stranger && !has("convoy")) book.push({ key: "convoy", parts: [part("prizes", "Take the convoy's merchantmen", "in hand"), part("escorts", "Beat off her escorts", "in hand")] });
  const ex = world.exercise;
  if (ex && !has(`trial:${ex.trial}`)) {
    const i = book.findIndex((s) => s.key.startsWith("trial:"));
    const section = { key: `trial:${ex.trial}`, parts: trialParts(world) };
    if (i >= 0) book[i] = section; else book.push(section);
  }
  return book;
}

const tell = (p: OrderPart | undefined, state: PartState, e: GameEvent) => { if (p) { p.state = state; p.told = { t: e.t, event: e }; } };

/** The next part not begun, the time allowed aside, is now in hand. */
function advance(parts: OrderPart[]): void {
  const next = parts.find((p) => p.state === "not begun" && p.id !== "time");
  if (next) next.state = "in hand";
}

/** The first lieutenant's warnings about the orders, and the part each is about. */
const WARNINGS: Record<string, (parts: OrderPart[]) => OrderPart | undefined> = {
  "time-at-risk": (ps) => ps.find((p) => p.id === "time"),
  "not-making-ground": (ps) => ps.find((p) => p.state === "in hand" && p.id !== "time"),
};

/** Each step, after everything aboard has been said: the reports that change how the orders stand. */
export function keepOrderBook(world: World, events: readonly GameEvent[]): void {
  const book = sync(world);
  const trial = book.find((s) => s.key.startsWith("trial:"))?.parts ?? [];
  const board = book.find((s) => s.key === "board")?.parts ?? [];
  const convoy = book.find((s) => s.key === "convoy")?.parts ?? [];
  const id = (ps: OrderPart[], x: string) => ps.find((p) => p.id === x);
  const station = world.exercise ? id(board, world.exercise.trial) : undefined;
  for (const e of events) {
    switch (e.type) {
      case "StartCrossed":
        tell(id(trial, "start"), "done", e); advance(trial);
        if (id(trial, "time")) id(trial, "time")!.state = "in hand";
        tell(station, "in hand", e);
        break;
      case "MarkRounded": case "GatePassed":
        tell(id(trial, `leg${e.data?.leg}`), "done", e); advance(trial);
        break;
      case "StationTaken": tell(id(trial, "station"), "in hand", e); break;
      case "FiringBegun": tell(id(trial, "fire"), "in hand", e); break;
      case "LeadBegun":
        tell(id(trial, "away"), "done", e); advance(trial);
        if (id(trial, "time")) id(trial, "time")!.state = "in hand";
        tell(station, "in hand", e);
        break;
      case "Finished": {
        for (const p of trial) if (p.id !== "time" && p.state !== "done") tell(p, "done", e);
        tell(id(trial, "time"), e.data?.withinLimit === false ? "failed" : "done", e);
        const ok = world.board?.results.some((r) => r.trial === world.exercise?.trial && r.accomplished);
        tell(station, ok || !world.board ? "done" : "failed", e);
        break;
      }
      case "TimeExpired": tell(id(trial, "time"), "failed", e); break;
      case "ExerciseFailed":
        for (const p of trial) if (p.state === "in hand") tell(p, "failed", e);
        tell(station, "failed", e);
        break;
      case "PrizeTaken": case "MerchantStruck": tell(id(convoy, "prizes"), "in hand", e); break;
      case "ConvoyEnded": tell(id(convoy, "prizes"), "done", e); break;
      case "RuledBeaten":
        if (world.convoy?.vessels.some((v) => v.id === e.data?.on && v.role === "escort")) {
          const n = convoyCount(world);
          tell(id(convoy, "escorts"), n.escortsBeaten >= n.escorts ? "done" : "in hand", e);
        }
        break;
      case "Remark": case "Inquiry": {
        if (e.data?.role !== "first-lieutenant") break;
        const p = WARNINGS[String(e.data?.kind)]?.(trial);
        if (p) p.warnings = [...p.warnings, { t: e.t, event: e }].slice(-3);
        break;
      }
    }
  }
}
