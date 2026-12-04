/**
 * The REPL's command interpreter, kept free of terminal I/O so it can be driven by tests.
 * `execute` runs one command line; `tick` advances real time. Both return lines to print.
 */
import { appendFileSync, writeFileSync } from "node:fs";
import { compassName, parseCompass } from "../core/angles.ts";
import { distanceWords, parseDistance } from "../core/distance.ts";
import { knots, toKnots } from "../core/units.ts";
import { orderHelm } from "../crew/master.ts";
import { belay, estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import type { GameEvent, World } from "../orders/world.ts";
import type { OrderSpec } from "../orders/types.ts";
import { describeEvent, duration, progressReport, shipsTime, statusLine } from "../present/text.ts";
import { findObject } from "../objects/objects.ts";
import { trialOrders } from "../exercise/orders.ts";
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
  steer <course> [distance]    e.g. steer SW by W, steer 225, steer ESE 9.3 cables, steer 330 for 2 miles
  full and by [starboard|larboard]
  come about | tack            wear | wear ship            heave to
  make sail <plan>             sails (list the sail plans)
  beat to <bearing> <distance> e.g. beat to NE 5 (miles), beat to NE 5 cables
  belay
Sea trials:
  orders                       read the trial's written orders again
  marks                        the buoys and boats in sight     course   the trial and progress
  round <mark> [to larboard|starboard]    make for <mark>    bring to by <mark>
  sail the course              (the master sails the rest of it; par is his time)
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
    if (cmd === "marks") return marks(s);
    if (cmd === "orders") return s.clock.world.exercise ? trialOrders(s.clock.world).flatMap((p, i) => (i ? ["", p] : [p])) : ["There are no written orders, sir."];
    if (cmd === "course") return course(s);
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
    if (["beat-to", "full-and-by", "tack", "sail-course", "round", "make-for", "bring-to"].includes(spec.kind)) refreshWeatherliness(world);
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
    // "steer ESE", or with a distance to run: "steer ESE 9.3 cables", "steer 330 for 2 miles".
    const run = /^(.+?) (?:for )?((?:[\d.]+|half an?|an?|one) (?:cables?|miles?|nm))$/i.exec(arg);
    const h = parseCompass(run ? run[1]! : arg);
    const nm = run ? parseDistance(run[2]!) : null;
    if (h === null) return `Steer what course, sir? (${arg})`;
    if (run && nm === null) return `How far, sir? (${run[2]})`;
    return nm === null ? { kind: "steer", heading: h } : { kind: "steer", heading: h, distanceNm: nm };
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
  // "beat to NE 5" (miles), "beat to NE 5 cables", "beat to NE 2 miles".
  const beat = /^beat to (.+?) ([\d.]+)( (?:cables?|miles?|nm))?$/.exec(lower);
  if (beat && parseCompass(beat[1]!) !== null) {
    const nm = beat[3] ? parseDistance(beat[2]! + beat[3]) : Number(beat[2]);
    if (nm) return { kind: "beat-to", bearing: parseCompass(beat[1]!)!, distanceNm: nm };
  }
  // Sea trials: orders about buoys and boats.
  if (/^sail (the )?course$/.test(lower)) return world.exercise ? { kind: "sail-course" } : "There's no course laid out, sir.";
  const round = /^round (.+?)(?: to (larboard|port|starboard))?$/.exec(lower);
  if (round) {
    const o = findObject(world.objects, round[1]!);
    if (!o) return `I see no ${round[1]} hereabouts, sir.`;
    const side = round[2] === "starboard" ? "starboard" : round[2] ? "larboard" : undefined;
    return side ? { kind: "round", mark: o.id, name: o.name, side } : { kind: "round", mark: o.id, name: o.name };
  }
  const makeFor = /^(?:make|steer|stand|beat) (?:for|to) (.+)$/.exec(lower);
  if (makeFor) {
    const o = findObject(world.objects, makeFor[1]!);
    return o ? { kind: "make-for", target: o.id, name: o.name } : `I see no ${makeFor[1]} hereabouts, sir.`;
  }
  const bring = /^(?:bring to|heave to) (?:by|at|near|close to) (.+)$/.exec(lower);
  if (bring) {
    const o = findObject(world.objects, bring[1]!);
    return o ? { kind: "bring-to", target: o.id, name: o.name } : `I see no ${bring[1]} hereabouts, sir.`;
  }
  return `I don't understand, sir. (help lists the orders)`;
}

/** `marks`: the buoys and boats in sight, nearest first. */
function marks(s: Session): string[] {
  const v = perceive(s.clock.world);
  if (!v.marks.length) return ["Nothing in sight, sir."];
  return v.marks.map((m) => `${m.name} (${m.describe}): ${m.bearingName}, ${m.relative}, ${m.rangeCables} cables`);
}

/** `course`: the trial, its legs and how far she has got. */
function course(s: Session): string[] {
  const w = s.clock.world, ex = w.exercise;
  if (!ex) return ["There's no course laid out, sir."];
  const name = (id: string) => w.objects.find((o) => o.id === id)?.name ?? id;
  const v = perceive(w).trial!;
  const out = [`${ex.title}.`];
  if (ex.kind === "course") {
    const p = ex.progress;
    out.push(`  start: between ${name(ex.course.start[0])} and ${name(ex.course.start[1])}${p.started ? " (crossed)" : ""}`);
    ex.course.legs.forEach((l, i) => {
      const what = l.kind === "mark" ? `${name(l.mark)}, to ${l.side}` : `the gate between ${name(l.ends[0])} and ${name(l.ends[1])}`;
      const split = p.splits.find((x) => x.leg === i);
      out.push(`  ${i + 1}. ${what}${split ? ` (${duration(split.elapsed)})` : i === p.leg && p.started ? " (next)" : ""}`);
    });
    out.push(`  finish: between ${name(ex.course.finish[0])} and ${name(ex.course.finish[1])}${p.finished ? " (finished)" : ""}`);
  } else {
    out.push(`  heave to within ${Math.round(ex.station.within / 185.2 * 10) / 10} cables of ${name(ex.station.object)} and hold her there ${duration(ex.station.hold)}`);
  }
  if (v.elapsed !== null) out.push(`  time: ${duration(v.elapsed)}${v.penalties ? `, ${duration(v.penalties)} in penalties` : ""}`);
  out.push(`  par: ${v.par !== null ? duration(v.par) : "not worked out"}`);
  return out;
}

function acknowledge(spec: OrderSpec): string {
  switch (spec.kind) {
    case "steer": return spec.distanceNm === undefined ? "Aye aye, sir." : `Aye aye, sir: ${compassName(spec.heading)} for ${distanceWords(spec.distanceNm)}.`;
    case "full-and-by": return "Full and by, sir.";
    case "tack": return "Ready about, sir. Aye aye.";
    case "wear": return "Wear ship, aye aye, sir.";
    case "heave-to": return "Heave to, aye aye, sir.";
    case "make-sail": return `Aye aye, sir: ${spec.preset}. All hands to make sail.`;
    case "beat-to": return `Aye aye, sir. We'll work up to it.`;
    case "sail-course": return "Sail the course, aye aye, sir.";
    case "round": return `Round ${spec.name}${spec.side ? `, leaving it to ${spec.side}` : ""}. Aye aye, sir.`;
    case "make-for": return `Make for ${spec.name}, aye aye, sir.`;
    case "bring-to": return `Bring to by ${spec.name}, aye aye, sir.`;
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
