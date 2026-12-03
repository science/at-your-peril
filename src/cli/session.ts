/**
 * The REPL's command interpreter, kept free of terminal I/O so it can be driven by tests.
 * `execute` runs one command line; `tick` advances real time. Both return lines to print.
 */
import { appendFileSync, writeFileSync } from "node:fs";
import { parseCompass } from "../core/angles.ts";
import { knots, toKnots } from "../core/units.ts";
import { orderHelm } from "../crew/master.ts";
import { belay, estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import type { GameEvent, World } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";
import { describeEvent, progressReport, shipsTime, statusLine } from "../present/text.ts";
import { perceive, type CaptainView } from "../present/view.ts";
import { RATES, advance, createClock, pause, resume, runUntil, type Clock } from "../time/controller.ts";
import { scheduleWindChange } from "../weather/wind.ts";
import { COMMAND_LOG_VERSION, type CommandLogHeader } from "./record.ts";

const PROGRESS_EVERY = 15 * 60; // game seconds between progress reports while compressing

interface Trace { file: string; rows: string[] }

export interface Session {
  clock: Clock;
  dev: boolean;
  quit: boolean;
  trace: Trace | null;
  /** Lines produced by events and reports, drained by execute/tick. */
  pending: string[];
  lastReport: CaptainView | null;
  lastReportT: number;
  compressing: boolean;
  /** Watchers called after every step with that step's events (the dev visualizer, recorders). */
  observers: ((world: World, events: GameEvent[]) => void)[];
  /** What is being played, for viewers and recordings. */
  meta: { scenario: string | null; seed: number | null };
  /** Every command from the start of the game, with its game time (the command log). */
  history: { t: number; line: string }[];
  /** Auto-pause as the game began, for the command log's header. */
  startAutoPause: boolean;
  /** The file the command log is being written to, if any. */
  record: string | null;
}

export function createSession(world: World, opts: { autoPause?: boolean; scenario?: string; seed?: number } = {}): Session {
  const clock = createClock(world, { rate: 1, autoPause: opts.autoPause ?? true });
  clock.paused = true; // the captain comes on deck; the game waits for the first order
  const s: Session = { clock, dev: false, quit: false, trace: null, pending: [], lastReport: null, lastReportT: 0, compressing: false, observers: [],
    meta: { scenario: opts.scenario ?? null, seed: opts.seed ?? null }, history: [], startAutoPause: clock.autoPause, record: null };
  clock.onEvent = (e) => onEvent(s, e);
  clock.onStep = (w, events) => onStep(s, w, events);
  return s;
}

function onEvent(s: Session, e: GameEvent): void {
  const text = describeEvent(e, s.clock.world);
  if (text) s.pending.push(`[${shipsTime(e.t).slice(0, 5)}] ${text}`);
}

function onStep(s: Session, w: World, events: GameEvent[]): void {
  for (const watch of s.observers) watch(w, events);
  if (s.trace) {
    const sh = w.ship, tel = w.tel!;
    s.trace.rows.push([w.t, sh.x, sh.y, sh.heading, sh.u, sh.v, sh.r, sh.rudder, sh.heel, tel.awa, tel.aws, tel.twa, tel.tws, tel.drive, tel.side]
      .map((n) => Number(n.toFixed(4))).join(","));
    if (s.trace.rows.length >= 500) flushTrace(s.trace);
  }
  if (s.compressing && w.t - s.lastReportT >= PROGRESS_EVERY) {
    const v = perceive(w);
    s.pending.push(progressReport(v, s.lastReport));
    s.lastReport = v;
    s.lastReportT = w.t;
  }
}

function flushTrace(trace: Trace): void {
  if (trace.rows.length) appendFileSync(trace.file, trace.rows.join("\n") + "\n");
  trace.rows = [];
}

function drain(s: Session, extra: string[] = []): string[] {
  const out = [...s.pending, ...extra];
  s.pending = [];
  return out;
}

/** Advance real time by `wallSeconds` (call from a timer). */
export function tick(s: Session, wallSeconds: number): string[] {
  const wasPaused = s.clock.paused;
  advance(s.clock, wallSeconds);
  const extra = !wasPaused && s.clock.paused && s.clock.interrupt ? [interruptPrompt()] : [];
  return drain(s, extra);
}

const interruptPrompt = () => "⚑ Your orders, sir? (resume or next to stay the course; belay; or a new order)";

const HELP = `Orders:
  steer <course>               e.g. steer SW by W, steer 225
  full and by [starboard|larboard]
  come about | tack            wear | wear ship            heave to
  make sail <plan>             sails (list the sail plans)
  beat to <bearing> <miles>    e.g. beat to NE 5
  belay
Time:
  pause | resume | x1 x5 x20 x100 (rate)   next [minutes]   wait <minutes>
  autopause on|off   status   help   quit
  record <file> | record off   (the orders so far and from now on, to replay)
Dev mode (dev on|off):
  rudder <deg>   set <sail>   furl <sail>   wind <dir> <kn> [minutes]   trace <file>|trace off`;

/** Run one command line. */
export function execute(s: Session, line: string): string[] {
  const text = line.trim().replace(/\s+/g, " ");
  const lower = text.toLowerCase();
  const world = s.clock.world;
  const [cmd, ...rest] = lower.split(" ");
  const arg = text.slice(cmd ? cmd.length : 0).trim();

  try {
    if (!cmd) return [];
    if (cmd === "record") return record(s, rest[0] === "off" ? null : arg);
    if (cmd === "quit" || cmd === "exit") {
      s.quit = true;
      if (s.trace) flushTrace(s.trace);
      if (s.record) record(s, null);
      return ["Very good, sir."];
    }
    s.history.push({ t: world.t, line: text });
    if (s.record) appendFileSync(s.record, JSON.stringify({ t: world.t, line: text }) + "\n");
    if (cmd === "help" || cmd === "?") return [HELP];
    if (cmd === "status" || cmd === "s") return status(s);
    if (cmd === "sails") return [Object.keys(world.cls.presets).join("; ")];
    if (cmd === "pause") { pause(s.clock); return ["Paused."]; }
    if (cmd === "resume" || cmd === "go") { resume(s.clock); return [`Carry on (×${s.clock.rate}).`]; }
    if (/^x\d+$/.test(cmd)) {
      const rate = Number(cmd.slice(1));
      if (!(RATES as readonly number[]).includes(rate)) return [`Rates: ${RATES.map((r) => `x${r}`).join(" ")}`];
      s.clock.rate = rate;
      resume(s.clock);
      return [`Time ×${rate}.`];
    }
    if (cmd === "autopause") {
      s.clock.autoPause = rest[0] !== "off";
      return [`Auto-pause ${s.clock.autoPause ? "on" : "off"}.`];
    }
    if (cmd === "next") return compress(s, Number(rest[0] ?? 240) * 60, true);
    if (cmd === "wait") return compress(s, Number(rest[0] ?? 10) * 60, false);
    if (cmd === "belay") { belay(world); resume(s.clock); return drain(s, ["Belay that. Steady as she goes."]); }
    if (cmd === "dev") { s.dev = rest[0] !== "off"; return [`Dev mode ${s.dev ? "on" : "off"}.`]; }
    if (s.dev) {
      const out = devCommand(s, cmd, rest, arg);
      if (out) return out;
    }
    const spec = parseOrder(lower, arg, s);
    if (typeof spec === "string") return [spec];
    if (spec.kind === "beat-to" || spec.kind === "full-and-by" || spec.kind === "tack") refreshWeatherliness(world);
    issueOrder(world, spec);
    resume(s.clock); // an order answers the call for orders
    return drain(s, [acknowledge(spec)]);
  } catch (err) {
    return [`I don't understand, sir: ${(err as Error).message}`];
  }
}

/** `record <file>`: write the command log so far and keep it up; `record off` ends it. */
function record(s: Session, file: string | null): string[] {
  if (!file) {
    if (!s.record) return ["Not recording."];
    appendFileSync(s.record, JSON.stringify({ type: "end", t: s.clock.world.t }) + "\n");
    const was = s.record;
    s.record = null;
    return [`Recording to ${was} ended.`];
  }
  const header: CommandLogHeader = {
    type: "commands", v: COMMAND_LOG_VERSION, scenario: s.meta.scenario ?? "demo", seed: s.meta.seed ?? 1, autoPause: s.startAutoPause,
  };
  writeFileSync(file, [header, ...s.history].map((r) => JSON.stringify(r)).join("\n") + "\n");
  s.record = file;
  return [`Recording orders to ${file} (${s.history.length} so far). Replay with npm start -- --replay ${file}`];
}

function status(s: Session): string[] {
  const v = perceive(s.clock.world);
  const lines = [statusLine(v)];
  const orders = [v.order, v.sailOrder].filter(Boolean).join("; ");
  lines.push(`Orders: ${orders || "none"}${v.activity ? ` | crew: ${v.activity}` : ""}${v.mark ? ` | mark ${v.mark.bearingName}, ${v.mark.distanceNm} mi` : ""}`);
  lines.push(`${s.clock.paused ? "Paused" : `Time ×${s.clock.rate}`}, auto-pause ${s.clock.autoPause ? "on" : "off"}.`);
  return lines;
}

/** Run time compressed: "next" stops when an order completes; both stop on interrupts. */
function compress(s: Session, maxSeconds: number, stopOnCompletion: boolean): string[] {
  s.compressing = true;
  s.lastReport = perceive(s.clock.world);
  s.lastReportT = s.clock.world.t;
  const r = runUntil(s.clock, { maxSeconds, stopOnCompletion });
  s.compressing = false;
  const tail = [statusLine(perceive(s.clock.world))];
  if (r.reason === "interrupt") tail.push(interruptPrompt());
  else pause(s.clock);
  return drain(s, tail);
}

function parseOrder(lower: string, arg: string, s: Session): OrderSpec | string {
  const world = s.clock.world;
  if (lower.startsWith("steer ")) {
    const h = parseCompass(arg);
    return h === null ? `Steer what course, sir? (${arg})` : { kind: "steer", heading: h };
  }
  if (lower.startsWith("full and by")) {
    const t = lower.includes("starboard") ? "starboard" : lower.includes("larboard") || lower.includes("port") ? "larboard" : undefined;
    return t ? { kind: "full-and-by", tack: t } : { kind: "full-and-by" };
  }
  if (lower === "come about" || lower === "tack" || lower === "ready about") return { kind: "tack" };
  if (lower === "wear" || lower === "wear ship") return { kind: "wear" };
  if (lower === "heave to") return { kind: "heave-to" };
  const sail = /^(make|shorten) sail (.+)$/.exec(lower);
  if (sail) {
    const preset = Object.keys(world.cls.presets).find((p) => p.toLowerCase() === sail[2]);
    return preset ? { kind: "make-sail", preset } : `No such sail plan, sir. Try: ${Object.keys(world.cls.presets).join("; ")}`;
  }
  const beat = /^beat to (.+) ([\d.]+)$/.exec(lower);
  if (beat) {
    const b = parseCompass(beat[1]!);
    return b === null ? `Beat to what bearing, sir?` : { kind: "beat-to", bearing: b, distanceNm: Number(beat[2]) };
  }
  return `I don't understand, sir. (help lists the orders)`;
}

function acknowledge(spec: OrderSpec): string {
  switch (spec.kind) {
    case "steer": return "Aye aye, sir.";
    case "full-and-by": return "Full and by, sir.";
    case "tack": return "Ready about, sir. Aye aye.";
    case "wear": return "Wear ship, aye aye, sir.";
    case "heave-to": return "Heave to, aye aye, sir.";
    case "make-sail": return `Aye aye, sir: ${spec.preset}. All hands to make sail.`;
    case "beat-to": return `Aye aye, sir. We'll work up to it.`;
  }
}

/** The master's figures for how close she lies, for the sail she has set and the wind. */
function refreshWeatherliness(world: World): void {
  const sails = perceive(world).sails;
  if (!world.cls.presets[sails]) return;
  world.crew.weatherliness = estimateWeatherliness(world.cls, sails, Math.max(6, Math.round(toKnots(world.wind.meanSpeed))));
}

function devCommand(s: Session, cmd: string, rest: string[], arg: string): string[] | null {
  const world = s.clock.world;
  if (cmd === "rudder") {
    world.order = null;
    orderHelm(world.crew, { kind: "rudder", angle: Number(rest[0]) });
    return [`Rudder ${Number(rest[0])}°.`];
  }
  if (cmd === "set" || cmd === "furl") {
    const sail = world.cls.sails.find((x) => x.id === arg || x.name === arg.toLowerCase());
    if (!sail) return [`No sail "${arg}". Sails: ${world.cls.sails.map((x) => x.id).join(", ")}`];
    world.ship.sails[sail.id]!.set = cmd === "set";
    return [`${sail.name} ${cmd === "set" ? "set" : "furled"}.`];
  }
  if (cmd === "wind") {
    const dir = parseCompass(rest[0] ?? "");
    const kn = Number(rest[1]);
    const over = Number(rest[2] ?? 5) * 60;
    if (dir === null || !Number.isFinite(kn)) return ["wind <dir> <kn> [minutes]"];
    scheduleWindChange(world.wind, { at: world.t, over, toDir: dir, toSpeed: knots(kn) });
    return [`The wind will go to ${rest[0]!.toUpperCase()} ${kn} kn over ${over / 60} minutes.`];
  }
  if (cmd === "trace") {
    if (rest[0] === "off" || !rest[0]) {
      if (s.trace) flushTrace(s.trace);
      s.trace = null;
      return ["Trace off."];
    }
    const file = arg;
    writeFileSync(file, "t,x,y,heading,u,v,r,rudder,heel,awa,aws,twa,tws,drive,side\n");
    s.trace = { file, rows: [] };
    return [`Tracing to ${file}.`];
  }
  return null;
}
