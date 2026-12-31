/**
 * Replaying a parse journal (docs/design/alongside-by-hand.md, A0): the captain's lines at their
 * recorded game times, played into the game as it is now, with what it says to each and a line
 * of the ship's true state between them. For UAT: it shows what happened in a session of play,
 * and what the same lines get after a change.
 *
 *   npx tsx src/cli/journal.ts replay <file> [--every 30] [--from 0] [--extra 0]
 *
 * A line a paid tier understood carries its reply in the journal, and that is applied, so a
 * replay calls no service; unless the lexicon reads the line now, when it is read again. The clock's own commands (x5, pause, resume, next, quit) are left
 * out: the journal's times are the clock. Lines that would have stopped the game in normal
 * auto-pause are marked ■. The game is replayed, not the session: if the code has changed since
 * the journal was written, what follows the first difference is what the lines get now.
 */
import * as Maths from "../core/maths.ts";
import { flatCalm } from "../weather/wind.ts";
import { contextFor } from "../command/context.ts";
import { interpretOffline } from "../command/interpret.ts";
import { norm360 } from "../core/angles.ts";
import { toKnots } from "../core/units.ts";
import { trackedVessel } from "../orders/tracked.ts";
import { setEscorts } from "../orders/consort.ts";
import { ours, type World } from "../orders/world.ts";
import { describeEvent } from "../present/text.ts";
import { spillOf } from "../crew/speed-keeper.ts";
import { describeOrder } from "../present/view.ts";
import { interrupts, runTo } from "../time/controller.ts";
import type { JournalRow } from "./journal.ts";
import { startLevel } from "./game.ts";
import type { CommandLogHeader } from "./record.ts";
import { SCENARIOS } from "./scenarios.ts";
import { createSession, execute, tick, type Session } from "./session.ts";

export interface ReplayOptions {
  /** Seconds of game time between lines of state (default 30). */
  every?: number;
  /** Print nothing before this game time (the game is still played from the start). */
  from?: number;
  /** Seconds to run on after the last line. */
  extra?: number;
  /** More lines of state at each interval, for a probe of some other vessel or system (UAT). */
  observe?: (w: World) => string[];
  /**
   * How the journal's game was played (its start record, journal-record.ts): whose damage, and how the first command's
   * escorts fought. Each is applied, and said in the first line, when given; the game is not the same game without them.
   */
  damage?: "umpires" | "real";
  escorts?: "as-now" | "coordinated";
  /** Played in a flat calm all day (--calm). */
  calm?: true;
  /** Played with the ship's company's nerve (--nerve; T111). */
  nerve?: true;
  /** Played with boarding under fire and solid ships (--boarding). */
  boarding?: true;
  /** All the game was begun with (the start record's `game`, T223): the level is laid from it, the career's night and the rest. Older journals have none, and are laid from the four above. */
  game?: CommandLogHeader;
}

/** The journal's level laid as it was begun: from its header as a command log's is (game.ts), or for older journals from the scenario and seed. */
function layGame(name: string, seed: number, opts: ReplayOptions): Session {
  if (opts.game) {
    const r = startLevel(name, { seed, autoPause: "off", station: opts.game.station ?? null, save: null, replay: { header: opts.game, entries: [], end: null } });
    if ("error" in r) throw new Error(r.error);
    return r.session;
  }
  // As startLevel lays the game: the level, then its damage, escorts and calm.
  const world = SCENARIOS[name]!.create(seed);
  if (opts.damage) world.damage = opts.damage;
  if (opts.escorts) setEscorts(world, opts.escorts);
  if (opts.calm) flatCalm(world);
  if (opts.nerve) world.nerve = true;
  if (opts.boarding) world.boarding = world.nerve = true;
  return createSession(world, {
    autoPause: "off", scenario: name, seed, ...(opts.damage ? { damage: opts.damage } : {}), ...(world.escorts ? { escorts: world.escorts } : {}), ...(opts.calm ? { calm: true as const } : {}),
  });
}

export interface Replay {
  lines: string[];
  /** What would have stopped the game in normal auto-pause at ×1. */
  stops: { t: number; type: string; text: string }[];
  /** The game time it ended at. */
  end: number;
}

/** The clock's own commands: the journal's times stand for them. */
const CLOCK = /^(x\d+|pause|resume|go|quit|exit|next( .*)?|wait( .*)?|autopause( .*)?)$/;

export function replayJournal(rows: JournalRow[], opts: ReplayOptions = {}): Replay {
  const first = rows[0];
  if (!first) return { lines: [], stops: [], end: 0 };
  checkRows(rows);
  const scenario = first.scenario ? SCENARIOS[first.scenario] : undefined;
  if (!scenario) throw new Error(`The journal names no scenario this game has (${first.scenario ?? "none"}).`);
  const every = opts.every ?? 30, from = opts.from ?? 0;
  const s = layGame(first.scenario!, first.seed ?? 1, opts);
  const w = s.clock.world;
  const lines: string[] = [], stops: Replay["stops"] = [];
  const under = [opts.damage ? `${opts.damage} damage` : null, opts.escorts ? (opts.escorts === "coordinated" ? "the escorts together" : "each escort alone") : null, opts.calm ? "a flat calm" : null, opts.nerve ? "the ship's company's nerve" : null, opts.boarding ? "boarding under fire" : null, opts.game?.night ? `the night of the ${opts.game.night}th` : null].filter(Boolean);
  if (under.length) lines.push(`(Played under ${under.join(", ")}, as the journal's game was.)`);
  const say = (text: string) => { if (w.t >= from - 1e-9) lines.push(text); };
  let next = Math.ceil(from / every) * every;
  const runOn = (t: number) => {
    for (;;) {
      if (w.t >= next - 1e-9) { say(stateLine(w)); say(sailLine(w)); for (const l of opts.observe?.(w) ?? []) say(`        ${l}`); next += every; }
      if (w.t >= t - 1e-9) break;
      const events = runTo(s.clock, Math.min(t, next));
      const stopped = new Set<string>();
      for (const e of events) {
        if (e.type === "OrderCompleted" || !interrupts(e, 1, "normal")) continue;
        const text = describeEvent(e, w) ?? e.type;
        stops.push({ t: e.t, type: e.type, text });
        stopped.add(text);
      }
      for (const l of tick(s, 0)) say(`      ${[...stopped].some((text) => l.includes(text)) ? "■ " : ""}${l}`);
      for (const text of stopped) if (!lines.some((l) => l.includes("■") && l.includes(text))) say(`      ■ ${text}`);
    }
  };
  for (const r of rows) {
    runOn(r.t);
    if (CLOCK.test(r.line.trim().toLowerCase())) continue;
    // A paid tier's stored reply stands only for words the lexicon still cannot place: a line it reads now is read again.
    const reply = r.reply && interpretOffline(r.line, contextFor(w)).unresolved ? r.reply : undefined;
    const out = execute(s, r.line, reply, r.answer);
    say(`${r.t} > ${r.line}`);
    for (const l of out) say(`      ${l}`);
  }
  runOn(w.t + (opts.extra ?? 0));
  return { lines, stops, end: w.t };
}

/**
 * Every row must have a game time and a line (T102). A row without a time would be run to forever: the clock never
 * reaches NaN, and runTo takes no step towards it. A play.ts game log or a `record` log has a header with no time, and
 * a command log's header can hold the night, the marines and the day the game was laid with, which a replay from the
 * level's start would not have; so it is sent to the tools that play one back.
 */
function checkRows(rows: JournalRow[]): void {
  if ((rows[0] as { type?: unknown }).type === "commands")
    throw new Error("This is a command log, not a parse journal (journal/*.jsonl). Play it back with `npx tsx src/cli/play.ts look <game>` or `npm start -- --replay <file>`.");
  rows.forEach((r, i) => {
    if (!Number.isFinite(r.t)) throw new Error(`The journal's line ${i + 1} has no game time: ${JSON.stringify(r).slice(0, 120)}`);
    if (typeof r.line !== "string") throw new Error(`The journal's line ${i + 1} has no line typed: ${JSON.stringify(r).slice(0, 120)}`);
  });
}

const metres = (n: number) => `${Math.round(Math.abs(n))} m`;

/** Heading and speed, the orders and tasks in hand, and where she lies from each vessel, in that vessel's own frame. */
function stateLine(w: World): string {
  const me = ours(w), sh = me.ship, crew = me.crew;
  const parts = [`hdg ${Math.round(norm360(sh.heading))}° ${toKnots(Maths.hypot(sh.u, sh.v)).toFixed(1)} kn`];
  const orders = [`helm: ${me.order ? describeOrder(me.order.spec) : "none"}`];
  if (me.sailOrder) orders.push(`sail: ${describeOrder(me.sailOrder.spec)}`);
  parts.push(orders.join("; "));
  const tasks: string[] = [];
  if (crew.manoeuvre) tasks.push(`${crew.manoeuvre.kind} (${crew.manoeuvre.phase})`);
  if (crew.task) tasks.push(crew.task.kind);
  if (crew.station) tasks.push(`station ${crew.station.mode}, spill ${spillOf(crew.station.keeper).step} of ${spillOf(crew.station.keeper).of}`);
  if (crew.herCourse) tasks.push("her course");
  if (crew.sails.plan) tasks.push("sail work in hand");
  if (w.grapple) tasks.push("grapnels");
  if (tasks.length) parts.push(`master: ${tasks.join(", ")}`);
  const others = [...w.objects.filter((o) => o.motion).map((o) => ({ id: o.id, state: o.motion!.state })),
    ...w.ships.filter((v) => v !== me).map((v) => ({ id: v.id, state: null as string | null }))];
  for (const o of others) {
    const her = trackedVessel(w, o.id);
    if (!her) continue;
    const dx = sh.x - her.x, dy = sh.y - her.y, h = (her.heading * Math.PI) / 180;
    const ahead = dx * Maths.sin(h) + dy * Maths.cos(h), stbd = dx * Maths.cos(h) - dy * Maths.sin(h);
    const way = toKnots(Maths.hypot(her.east, her.north));
    const how = o.state && o.state !== "under way" ? o.state : `${Math.round(norm360(her.heading))}° ${way.toFixed(1)} kn`;
    const fore = Math.abs(ahead) < 5 ? `${metres(ahead)} abeam` : `${metres(ahead)} ${ahead > 0 ? "ahead" : "astern"} of her`;
    parts.push(`${her.name} (${how}): ${fore}, ${metres(stbd)} to ${stbd >= 0 ? "starboard" : "larboard"} of her, range ${metres(Maths.hypot(dx, dy))}`);
  }
  return `   [t=${Math.round(w.t)}] ${parts.join(" | ")}`;
}

/** Every sail out of its stowed place: reefs, its stage when not set, and its yards' trim when not drawing. */
function sailLine(w: World): string {
  const me = ours(w), sh = me.ship;
  const out: string[] = [];
  for (const spec of me.cls.sails) {
    const st = sh.sails[spec.id];
    if (!st || st.stage === "furled" || st.lost) continue;
    const mode = sh.trim[spec.trim]?.mode;
    const notes = [st.reef ? `${st.reef} reef${st.reef > 1 ? "s" : ""}` : "", st.stage !== "set" ? st.stage : "", st.split ? "split" : "",
      mode && mode !== "auto" ? mode : ""].filter(Boolean);
    out.push(`${spec.id}${notes.length ? ` (${notes.join(", ")})` : ""}`);
  }
  return `        sails: ${out.join(", ") || "none"}`;
}
