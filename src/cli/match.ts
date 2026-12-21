/**
 * Matches between the captains (the-opposing-captain.md, "Calibration: the AIs against each other",
 * P8): one sham fight on one seed, each ship commanded by the coded rules or by a live mind (Jev, and
 * Claude when Jev is unsure). The coded pairing is par, and costs nothing: it runs in the suite as a
 * check. A live pairing is paid and needs the user's approval (P10).
 *
 *   npx tsx src/cli/match.ts [--pairing coded|swapped] [--seeds 1-8] [--jobs N] [--write]
 *     (coded matches are shared among worker processes, as many as the gate has room for: T173 part 4)
 *   LIVE_JEV=1 npx tsx src/cli/match.ts --pairing jev-circe|jev-both ...   paid: the user's approval
 *
 * - **coded:** coded Apollo against coded Circe, each with her own people. The Apollo should win.
 * - **swapped:** the same with the crews swapped, a raw Apollo against a smart Circe. The result
 *   should turn over; if it does not, the crews' skill matters less than it should.
 * - **jev-circe**, **jev-both:** Jev's Circe against the coded Apollo; Jev in both.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { fileURLToPath } from "node:url";
import { grantedWorkers, throughGate } from "../core/gate.ts";
import { inOrder, isWorker, serveTasks, shareTasks, type ShareOptions } from "../core/workers.ts";
import { AnthropicCaptain, LiveCaptainMind, TypeSafeCaptain } from "../command/captain-mind.ts";
import { loadKeys } from "../command/keys.ts";
import { engageOrders } from "../exercise/par.ts";
import { createTrial } from "../exercise/trials.ts";
import { captainOf, type Captain } from "../orders/captain.ts";
import { gunsOf } from "../orders/guns.ts";
import { menOut, rulingsOf } from "../orders/rulings.ts";
import { ours, stepWorld, type GameEvent, type Vessel, type World } from "../orders/world.ts";
import { shipsTime } from "../present/text.ts";
import type { CaptainMind } from "./captain-desk.ts";
import { createSession, tick } from "./session.ts";

export type Commander = "coded" | "live";

export interface MatchSetup {
  seed: number;
  apollo?: Commander;
  circe?: Commander;
  /** The raw crew in the Apollo and the smart one in the Circe. */
  swapped?: boolean;
  /** Stop after this much game time, finished or not (default: the exercise's own end). */
  seconds?: number;
  /**
   * The officers on, noticing and reckoning (default off: nobody hears them in a match, and the first
   * lieutenant's reckoning was four fifths of a match's time; the fight comes out the same either way).
   */
  officers?: boolean;
}

export interface SideReport {
  id: string;
  name: string;
  commander: Commander;
  menOut: number;
  complement: number;
  dismounted: number;
  powderSpent: number;
  /** Each plan he took, in order, and how long it ran (s). */
  plans: { kind: string; seconds: number }[];
  /** How often he took a plan other than the one in hand. */
  changes: number;
  /** His routine reviews: how many kept the plan in hand, and how many changed it (captain-by-the-labels.md, V3). */
  reviews: { held: number; changed: number };
  decisions: number;
  by: { rules: number; jev: number; claude: number };
  /** Looks inside the half cable his routines made (the foul guard). */
  insideLooks: number;
}

export interface MatchReport {
  seed: number;
  pairing: string;
  /** How it ended, and when (game seconds from the start of the world). */
  ended: "apollo beaten" | "circe beaten" | "powder spent" | "time" | "unfinished";
  t: number;
  /** Closer than half a cable, counted once each time (the exercise's own count). */
  fouls: number;
  /** The two ships touching. */
  touches: number;
  sides: SideReport[];
  /** Wall time the clock stood waiting for an answer (ms), and each answer's latency, for a live match. */
  waitedMs?: number;
  latencyMs?: number[];
}

/** A mind that answers only for the ships named; the coded rules take the rest. */
export function onlyFor(mind: CaptainMind, ids: string[]): CaptainMind {
  return { decide: (req, notify) => (ids.includes(req.vessel.id) ? mind.decide(req, notify) : Promise.resolve(null)) };
}

const pairingOf = (s: MatchSetup) => `${s.apollo ?? "coded"} Apollo v ${s.circe ?? "coded"} Circe${s.swapped ? ", crews swapped" : ""}`;

/** The sham fight a match is fought in, before the first step. */
export function matchWorld(s: MatchSetup): World {
  const w = createTrial("sham-fight", s.seed, { par: false });
  w.officers.enabled = s.officers ?? false;
  if (s.swapped) {
    const apollo = ours(w), circe = w.ships.find((v) => v.id === "circe")!;
    [apollo.ship.crew, circe.ship.crew] = [{ ...circe.ship.crew }, { ...apollo.ship.crew }];
  }
  return w;
}

const done = (w: World, s: MatchSetup, t0: number) => !!w.exercise?.progress.finished || !!w.exercise?.result || (s.seconds !== undefined && w.t - t0 >= s.seconds);

/** Count the ships touching: a contact begun between them. */
const touchesIn = (events: GameEvent[]) => events.filter((e) => e.type === "ContactStarted" && (e.data?.object === "circe" || e.data?.object === "apollo")).length;

function sideOf(w: World, v: Vessel, commander: Commander, end: number): SideReport {
  const c = captainOf(v);
  const powder = gunsOf(v).powder;
  const plans: SideReport["plans"] = [];
  let changes = 0;
  const decided = c?.decided ?? [];
  const planned = decided.filter((d) => d.about === "plan");
  for (let i = 0; i < planned.length; i++) {
    const d = planned[i]!, next = planned[i + 1];
    const from = d.due, to = next ? next.due : end;
    if (plans.length && plans[plans.length - 1]!.kind === d.chosen) plans[plans.length - 1]!.seconds += to - from;
    else { if (plans.length) changes++; plans.push({ kind: d.chosen, seconds: to - from }); }
  }
  const reviews = { held: 0, changed: 0 };
  planned.forEach((d, i) => { if (d.why === "review") reviews[i > 0 && planned[i - 1]!.chosen !== d.chosen ? "changed" : "held"]++; });
  const by = { rules: 0, jev: 0, claude: 0 };
  for (const d of decided) by[d.by]++;
  return {
    id: v.id, name: v.ship.name, commander, menOut: menOut(v), complement: v.cls.complement, dismounted: rulingsOf(v).dismounted.length,
    powderSpent: powder ? powder.issued - powder.left : 0, plans: plans.map((p) => ({ ...p, seconds: Math.round(p.seconds) })), changes, reviews, decisions: decided.length, by,
    insideLooks: (c as Captain | null)?.fouls ?? 0,
  };
}

function reportOf(w: World, s: MatchSetup, touches: number): MatchReport {
  const apollo = ours(w), circe = w.ships.find((v) => v.id === "circe")!;
  const ex = w.exercise!;
  const ended: MatchReport["ended"] = rulingsOf(circe).beaten ? "circe beaten" : rulingsOf(apollo).beaten ? "apollo beaten"
    : ex.result?.reason === "powder spent" ? "powder spent" : ex.result || (ex.limit !== null && ex.progress.startT !== null && w.t - ex.progress.startT >= ex.limit) ? "time" : "unfinished";
  return {
    seed: s.seed, pairing: pairingOf(s), ended, t: w.t, fouls: ex.kind === "engage" ? ex.progress.fouls : 0, touches,
    sides: [sideOf(w, apollo, s.apollo ?? "coded", w.t), sideOf(w, circe, s.circe ?? "coded", w.t)],
  };
}

/** The upper bound on a match: the exercise's time allowed, from the start crossed, and its approach. */
const MATCH_LIMIT = 3 * 3600;

/** A match with both ships coded: the world stepped as par steps it. */
export function codedMatch(s: MatchSetup): MatchReport {
  const w = matchWorld(s), t0 = w.t;
  let touches = 0;
  engageOrders(w);
  while (!done(w, s, t0) && w.t - t0 < MATCH_LIMIT) {
    touches += touchesIn(stepWorld(w));
    engageOrders(w);
  }
  return reportOf(w, s, touches);
}

/** A match with a live mind for the ships it answers for (wrap it in `onlyFor`); the clock waits for its answers. */
export async function liveMatch(s: MatchSetup, mind: CaptainMind, now: () => number = Date.now): Promise<MatchReport> {
  const w = matchWorld(s), t0 = w.t;
  const latency: number[] = [];
  const timed: CaptainMind = { decide: async (req, n) => { const a = await mind.decide(req, n); if (a?.ms !== undefined) latency.push(a.ms); return a; } };
  const session = createSession(w, { autoPause: "off", captainMind: timed });
  session.clock.paused = false;
  let touches = 0, waited = 0;
  session.observers.push((world, events) => { touches += touchesIn(events); engageOrders(world); });
  engageOrders(w);
  while (!done(session.clock.world, s, t0) && session.clock.world.t - t0 < MATCH_LIMIT) {
    const before = session.clock.world.t, start = now();
    tick(session, 0.5);
    await new Promise((r) => setTimeout(r, 0));
    if (session.clock.world.t === before) waited += now() - start;
  }
  return { ...reportOf(session.clock.world, s, touches), waitedMs: Math.round(waited), latencyMs: latency };
}

/** A match in lines, for the console and the review. */
export function matchLines(r: MatchReport): string[] {
  const out = [`Seed ${r.seed}: ${r.pairing}: ${r.ended} at ${shipsTime(r.t).slice(0, 5)}; fouls ${r.fouls}, touches ${r.touches}`];
  for (const s of r.sides) {
    const plans = s.plans.map((p) => `${p.kind} ${Math.round(p.seconds / 60)}m`).join(", ");
    out.push(`  ${s.name}: ${s.menOut} of ${s.complement} men out of action, ${s.dismounted} guns dismounted, ${s.powderSpent} rounds fired; ${s.decisions} decisions (rules ${s.by.rules}, Jev ${s.by.jev}, Claude ${s.by.claude}), ${s.changes} changes of plan`);
    out.push(`    plans: ${plans || "none"}`);
  }
  if (r.waitedMs !== undefined) out.push(`  the clock waited ${(r.waitedMs / 1000).toFixed(1)} s; answers took ${r.latencyMs?.length ? `${Math.round(r.latencyMs.reduce((a, b) => a + b, 0) / r.latencyMs.length)} ms on average` : "no time"}`);
  return out;
}

/** A set of matches summed up: who won how often, the mean losses, the fouls. */
export function summaryLines(rs: MatchReport[]): string[] {
  const n = rs.length, count = (e: MatchReport["ended"]) => rs.filter((r) => r.ended === e).length;
  const mean = (id: string) => (rs.reduce((t, r) => t + r.sides.find((s) => s.id === id)!.menOut, 0) / Math.max(1, n)).toFixed(0);
  return [
    `${n} matches: the Circe ruled beaten ${count("circe beaten")}, the Apollo ${count("apollo beaten")}; time ${count("time")}, powder spent ${count("powder spent")}, unfinished ${count("unfinished")}`,
    `men out of action on average: the Apollo ${mean("apollo")}, the Circe ${mean("circe")}; fouls ${rs.reduce((t, r) => t + r.fouls, 0)}, touches ${rs.reduce((t, r) => t + r.touches, 0)}`,
  ];
}

const PAIRINGS: Record<string, Omit<MatchSetup, "seed">> = {
  coded: {}, swapped: { swapped: true }, "jev-circe": { circe: "live" }, "jev-both": { apollo: "live", circe: "live" },
};

function seedsOf(arg: string | undefined): number[] {
  if (!arg) return [1, 2, 3, 4, 5, 6, 7, 8];
  const m = arg.match(/^(\d+)-(\d+)$/);
  return m ? Array.from({ length: Number(m[2]) - Number(m[1]) + 1 }, (_, i) => Number(m[1]) + i) : arg.split(",").map(Number);
}

/**
 * Play coded matches, in this process with one job, or shared among `jobs` worker processes (this file run again with
 * `--worker`; T173 part 4). A match is its seed's, so it is the same whichever process plays it. `done` is called with
 * each match's index and report, in whatever order they finish.
 */
export async function playMatches(setups: readonly MatchSetup[], jobs: number, done: (i: number, r: MatchReport) => void, opts: ShareOptions = {}): Promise<void> {
  if (jobs <= 1) { setups.forEach((s, i) => done(i, codedMatch(s))); return; }
  await shareTasks<MatchSetup, MatchReport>(fileURLToPath(import.meta.url), setups, jobs, done, opts);
}

/**
 * What the gate is asked for each worker playing matches, in megabytes, and for the processes that only wait for
 * them: the fight measure's figures (scripts/escorts.ts), whose games are longer and hold more ships.
 */
const MATCH_WORKER_MB = 300, WAITING_MB = 400;

async function main(argv: string[]): Promise<void> {
  const flag = (f: string) => { const i = argv.indexOf(f); return i >= 0 ? argv[i + 1] : undefined; };
  const name = flag("--pairing") ?? "coded";
  const pairing = PAIRINGS[name];
  if (!pairing) { console.log(`usage: npx tsx src/cli/match.ts [--pairing ${Object.keys(PAIRINGS).join("|")}] [--seeds 1-8] [--jobs N] [--write]`); return; }
  const live = pairing.apollo === "live" || pairing.circe === "live";
  let mind: CaptainMind | null = null;
  if (live) {
    if (process.env.LIVE_JEV !== "1") throw new Error("A live match costs money: run with LIVE_JEV=1, and only with the user's approval.");
    const keys = loadKeys();
    if (!keys.typesafe) throw new Error("No TypeSafe key: set TYPESAFE_API_KEY or put it in credentials/env.production.");
    const ids = [pairing.apollo === "live" ? "apollo" : null, pairing.circe === "live" ? "circe" : null].filter((x): x is string => !!x);
    mind = onlyFor(new LiveCaptainMind(new TypeSafeCaptain(), keys.anthropic && process.env.LIVE_GM === "1" ? new AnthropicCaptain() : null), ids);
  }
  const reports: MatchReport[] = [];
  const lines: string[] = [];
  const seeds = seedsOf(flag("--seeds"));
  const tell = (r: MatchReport) => {
    reports.push(r);
    const l = matchLines(r);
    lines.push(...l);
    console.log(l.join("\n"));
  };
  // Through the gate (scripts/gate.sh, T173 parts 1 and 4). Coded matches are shared among worker processes: as many
  // as the gate has room for, up to --jobs or all the processors but one, and no more than there are matches, as
  // background work, which leaves room for the suite. Each is printed in its seed's turn. A live match waits on a
  // paid service and they are played in turn, in this process.
  const most = mind ? 1 : Math.max(1, Math.min(seeds.length, Number(flag("--jobs")) || availableParallelism() - 1));
  const label = `matches ${argv.join(" ")}`.trim();
  await throughGate(most === 1 ? { mb: 640, label } : { mb: WAITING_MB, cores: 0, workers: [1, most], mbEach: MATCH_WORKER_MB, background: true, label });
  if (mind) for (const seed of seeds) tell(await liveMatch({ seed, ...pairing }, mind));
  else await playMatches(seeds.map((seed) => ({ seed, ...pairing })), most === 1 ? 1 : grantedWorkers(most), inOrder<MatchReport>(seeds.length, (_, r) => tell(r)));
  const sum = summaryLines(reports);
  console.log(sum.join("\n"));
  if (argv.includes("--write")) {
    mkdirSync("docs/review", { recursive: true });
    const file = `docs/review/matches-${name}.txt`;
    writeFileSync(file, [`MATCHES: ${pairingOf({ seed: 0, ...pairing })}`, "", ...sum, "", ...lines, ""].join("\n"));
    console.log(`wrote ${file}`);
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (isWorker()) serveTasks(codedMatch);
  else await main(process.argv.slice(2));
}
