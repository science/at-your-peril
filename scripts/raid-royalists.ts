/**
 * What royalist soldiers are worth in the raid on Erquy's battery (docs/design/the-royalists.md, R4): the party as the first lieutenant makes it up,
 * by day under French colours and by night, sent from a ship lying so far off the landing place.
 *
 *   npx tsx scripts/raid-royalists.ts [--seeds 400] [--miles 1] [--jobs 4] [--place strand,cove] [--work spike,destroy] [--men 0,16,30,50] [--real 0] [--coast quiet,sitting,warned] [--gun ship,bow]
 *
 * `--gun bow`: the launch goes with her carronade in the bow, in the room of eight men (docs/design/boat-guns.md, T292). While a party is ashore the boats are put where the game's own lie, so that their guns bear as they would.
 *
 * The raid's own rules are played as the game plays them (`stepRaid`), on its own dice; only the boats' passages are timed and not steered, from
 * passages rowed in the game itself first. `--real N` plays N seeds of each case with everything in it, the boats steered, to check the other by.
 */
import { fileURLToPath } from "node:url";
import { grantedWorkers, throughGate } from "../src/core/gate.ts";
import { inOrder, isWorker, serveTasks, shareTasks, WORKER_MB } from "../src/core/workers.ts";
import { Rng } from "../src/core/rng.ts";
import { NAUTICAL_MILE } from "../src/core/units.ts";
import { raidLevel } from "../src/cli/raid-level.ts";
import { hoistOut } from "../src/orders/boats.ts";
import { boatOfficerOf } from "../src/orders/boat-officer.ts";
import { showColours } from "../src/orders/colours.ts";
import { partyOf, PER_HEAD, placeOf } from "../src/orders/landing.ts";
import { carryOn, gunGoes, openCouncil } from "../src/orders/raid-council.ts";
import { raidResult, stepRaid, type RaidResult } from "../src/orders/raid-ashore.ts";
import type { RaidWork } from "../src/orders/raid.ts";
import { DT, ours, stepWorld, type World } from "../src/orders/world.ts";

type Coast = "quiet" | "sitting" | "warned";
/** `sitting`: up for her after another raid (raid-warned.ts). */
interface Case { men: number; night: boolean; coast: Coast; place: string; work: RaidWork; miles: number; seeds: number; real: boolean; gun: "ship" | "bow"; legs?: Legs }
interface Tally { n: number; state: Record<RaidResult["state"], number>; own: Fell; theirs: Fell; whole: number; seen: number; hours: number; /** Hit in an assault won, in one beaten off, and otherwise: by the picket, the troops or the powder. */ hit: { won: number; beaten: number; after: number } }
interface Fell { killed: number; wounded: number; taken: number }

/** The level, the ship lying `miles` out along the place's seaward line, kept where she is, and the cutter alongside. */
function lying(c: Case, seed: number): World {
  const w = raidLevel(seed, { royalists: c.men, ...(c.night ? { night: true } : {}), ...(c.coast === "warned" ? { warned: true as const } : c.coast === "sitting" ? { sitting: "Bréhat" } : {}) }), me = ours(w), p = placeOf(w, c.place)!, out = (p.seaward! * Math.PI) / 180;
  w.officers.enabled = false;
  if (c.night) me.lights = "darkened"; else showColours(me, "french");
  Object.assign(me.ship, { x: p.x + c.miles * NAUTICAL_MILE * Math.sin(out), y: p.y + c.miles * NAUTICAL_MILE * Math.cos(out), u: 0, v: 0 });
  delete w.reckoned;
  if (!hoistOut(w, "first-cutter").ok) throw new Error("no boat");
  const keep = { ...me.ship };
  for (let i = 0; i < 3600 && me.boats.boats["first-cutter"]?.stage !== "afloat"; i++) { stepWorld(w); hold(w, keep); }
  return w;
}
const hold = (w: World, at: { x: number; y: number; heading: number }): void => { Object.assign(ours(w).ship, { x: at.x, y: at.y, heading: at.heading, u: 0, v: 0, r: 0 }); };

/** The plan as the first lieutenant lays it, but for the place and the work of the case; and the party sent. */
function send(w: World, c: Case): void {
  openCouncil(w, { work: c.work, place: placeOf(w, c.place)!.name });
  w.council!.plan.place = c.place;
  gunGoes(w, c.gun === "bow");
  carryOn(w);
  if (!w.raid) throw new Error("not sent");
}

/** Six hours past the longest raid there is: beyond it something has gone wrong with the boats. */
const LONGEST = 16 * 3600;

function steered(c: Case, seed: number): { w: World; hours: number; inS: number; outS: number } {
  const w = lying(c, seed), at = { ...ours(w).ship }, t0 = w.t;
  send(w, c);
  let away = 0, landed = 0, back = 0, home = 0;
  while (w.raid!.stage !== "over" && w.t - t0 < LONGEST) {
    stepWorld(w); hold(w, at);
    const p = partyOf(w, w.raid!.party)!;
    if (!away && p.where === "boat") away = w.t;
    if (!landed && p.where === "ashore") landed = w.t;
    // The last passage home: from the beach with the party in her until they are aboard.
    if (landed && p.where === "boat" && !back) back = w.t;
    if (back && p.where === "ship" && !home) home = w.t;
  }
  return { w, hours: (w.t - t0) / 3600, inS: landed - away - partyOf(w, w.raid!.party)!.count * PER_HEAD.armed, outS: home - back };
}

/** How far (m) off the landing place the boats lie while they wait for the party: the middle of what they do when they are steered. */
const LIES_OFF: Record<string, number> = { strand: 45, cove: 75 };

/** The raid with the boats' passages timed: the same world again for every seed, its raid and its batteries as they were. */
function timed(w: World, c: Case, seed: number, legs: Legs): { hours: number } {
  const t0 = w.t, boat = w.ships.find((v) => v.id === "first-cutter")!, r = () => w.raid!;
  w.umpires = { raid: new Rng(seed * 7919 + 13), "raid:losses": new Rng(seed * 104729 + 7) };
  send(w, c);
  const p0 = placeOf(w, c.place)!, home = { x: boat.ship.x, y: boat.ship.y }, sea = (p0.seaward! * Math.PI) / 180, lies = { x: p0.x + (LIES_OFF[c.place] ?? 60) * Math.sin(sea), y: p0.y + (LIES_OFF[c.place] ?? 60) * Math.cos(sea) };
  let job: { stage: "embarking" | "in" | "landing" | "waiting" | "loading" | "home"; until: number; party: string; left?: boolean } | null = null;
  while (r().stage !== "over" && w.t - t0 < LONGEST) {
    w.t += DT;
    const l = boatOfficerOf(boat)?.landing;
    if (l && !job) job = l.how === "land" ? { stage: "embarking", until: l.until!, party: l.party } : { stage: "in", until: w.t + legs.in, party: l.party };
    if (job && !l && job.stage !== "home") {
      if (job.stage === "embarking") job = null; // stood down at the ship's side
      else job = { ...job, stage: "home", until: w.t + legs.out };
    }
    const p = job && partyOf(w, job.party)!, due = !!job && w.t >= job.until, down = () => p!.where === "ashore" && p!.place === c.place;
    if (job && p && l) {
      if (job.stage === "embarking" && due) { Object.assign(p, { where: "boat" }); ours(w).boatRope = null; job.stage = "in"; job.until = w.t + legs.in; }
      else if (job.stage === "in" && due) {
        ours(w).boatRope = null;
        if (l.how === "land") { job.stage = "landing"; job.until = w.t + p.count * PER_HEAD.armed; }
        else if (down()) { job.stage = "loading"; job.until = w.t + p.count * PER_HEAD.armed; }
      } else if (job.stage === "landing" && due) { Object.assign(p, { where: "ashore", place: c.place }); l.done = true; l.stage = "shoving-off"; job.stage = "waiting"; job.until = w.t + 2 * DT; }
      else if (job.stage === "waiting" && due) {
        if (!l.wait) { l.stage = "standing-out"; job.stage = "home"; job.until = w.t + legs.out; }
        else if (l.left || (job.left && down())) { job.stage = "loading"; job.until = w.t + 120 + p.count * PER_HEAD.armed; }
        else if (!down()) job.left = true;
      } else if (job.stage === "loading" && due) { Object.assign(p, { where: "boat" }); job.stage = "home"; job.until = w.t + legs.out; }
    }
    if (job?.stage === "home" && w.t >= job.until) {
      delete boat.officer; ours(w).boatRope = { vessel: "first-cutter" } as never;
      if (p!.where === "boat") p!.where = "ship";
      job = null;
    }
    Object.assign(boat.ship, job && (job.stage === "landing" || job.stage === "waiting" || job.stage === "loading") ? lies : home);
    stepRaid(w);
  }
  return { hours: (w.t - t0) / 3600 };
}

interface Legs { in: number; out: number }
function passages(c: Case): Legs {
  // How long the boats are over it: the middle of the passages of a party of thirty, rowed in and off in several games. One in which they never
  // came off tells nothing of the passage home (one alone was taken at first, and at the strand it gave a passage of no time at all).
  const rowed = [2, 3, 4, 5, 6].map((seed) => steered({ ...c, men: 0, work: "spike" }, seed)), middle = (xs: number[]) => xs.filter((x) => x > 60).sort((a, b) => a - b);
  const ins = middle(rowed.map((r) => r.inS)), outs = middle(rowed.map((r) => r.outS));
  if (!ins.length || !outs.length) throw new Error(`no party was rowed in and off at ${c.place}`);
  return { in: ins[ins.length >> 1]!, out: outs[outs.length >> 1]! };
}

const none = (): Fell => ({ killed: 0, wounded: 0, taken: 0 });
function play(c: Case): Tally {
  const out: Tally = { n: 0, state: { standing: 0, spiked: 0, destroyed: 0 }, own: none(), theirs: none(), whole: 0, seen: 0, hours: 0, hit: { won: 0, beaten: 0, after: 0 } };
  const count = (w: World, hours: number): void => {
    const r = raidResult(w)!, theirs = r.lost.royalists ?? none();
    out.n++; out.state[r.state]++; out.hours += hours;
    if (w.raid!.lostAll) out.whole++;
    if (w.raid!.discovered) out.seen++;
    const storm = w.raid!.beats.find((x) => x.beat === "assault")?.lost ?? 0;
    out.hit[w.raid!.taken ? "won" : "beaten"] += storm; out.hit.after += w.raid!.lost - storm;
    const all = { killed: r.killed, wounded: r.wounded, taken: r.missing };
    for (const k of ["killed", "wounded", "taken"] as const) { out.theirs[k] += theirs[k]; out.own[k] += all[k] - theirs[k]; }
  };
  if (c.real) { for (let s = 1; s <= c.seeds; s++) { const g = steered(c, s); count(g.w, g.hours); } return out; }
  const legs = c.legs!;
  const w = lying(c, 2), was = structuredClone({ batteries: w.batteries!, t: w.t, rope: ours(w).boatRope! });
  for (let s = 1; s <= c.seeds; s++) {
    w.batteries = structuredClone(was.batteries); w.t = was.t; ours(w).boatRope = structuredClone(was.rope);
    delete w.raid; delete w.shoreParties; delete w.raidDue; delete ours(w).boats.carronade;
    delete w.ships.find((v) => v.id === "first-cutter")!.officer;
    count(w, timed(w, c, s, legs).hours);
  }
  return out;
}

const said = (c: Case, t: Tally): string => {
  const pc = (n: number) => `${Math.round((100 * n) / t.n)}`.padStart(3), av = (n: number) => (n / t.n).toFixed(1).padStart(5), f = (x: Fell) => `${av(x.killed)} killed ${av(x.wounded)} wounded ${av(x.taken)} taken`;
  return `${c.coast === "quiet" ? "" : `${c.coast} `}${c.night ? "night" : "day  "} ${c.place.padEnd(6)} ${c.work.padEnd(7)} royalists ${String(c.men).padStart(3)}${c.gun === "bow" ? ", carronade" : ""}: destroyed ${pc(t.state.destroyed)}, spiked ${pc(t.state.spiked)}, standing ${pc(t.state.standing)} in 100; in all ${av(t.own.killed + t.theirs.killed)} killed ${av(t.own.wounded + t.theirs.wounded)} wounded ${av(t.own.taken + t.theirs.taken)} taken; ours ${f(t.own)}; theirs ${f(t.theirs)}; hit storming it and carrying it ${av(t.hit.won)}, beaten off ${av(t.hit.beaten)}, otherwise ${av(t.hit.after)}; seen ${pc(t.seen)}, all lost ${pc(t.whole)}; ${(t.hours / t.n).toFixed(1)} h${c.real ? ` (steered, ${t.n})` : ""}`;
};

if (isWorker()) serveTasks((c: Case) => (c.real || c.legs ? play(c) : passages(c)));
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name: string, or: string) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]!; }, list = (name: string, or: string) => arg(name, or).split(",");
  const real = Number(arg("--real", "0")), jobs = Number(arg("--jobs", "4"));
  const cases: Case[] = list("--coast", "quiet").map((x) => x as Coast).flatMap((coast) => [false, true].flatMap((night) => list("--place", "strand,cove").flatMap((place) => list("--work", "spike,destroy").flatMap((work) => list("--men", "0,16,30,50").flatMap((men) => list("--gun", "ship").map((gun) => ({ gun: gun as Case["gun"], men: Number(men), night, coast, place, work: work as RaidWork, miles: Number(arg("--miles", "1")), seeds: real || Number(arg("--seeds", "400")), real: real > 0 })))))));
  await throughGate({ mb: 300, cores: 0, workers: [1, jobs], mbEach: WORKER_MB, background: true, label: "raid with royalists" });
  const file = fileURLToPath(import.meta.url), most = grantedWorkers(jobs), where = (c: Case) => `${c.place} ${c.night}`;
  if (!real) {
    const each = cases.filter((c, i) => cases.findIndex((o) => where(o) === where(c)) === i), legs = new Map<string, Legs>();
    await shareTasks<Case, Legs>(file, each, Math.min(most, each.length), (i, l) => {
      legs.set(where(each[i]!), l);
      console.log(`${each[i]!.night ? "night" : "day"}, ${each[i]!.place}: the boats ${Math.round(l.in / 60)} minutes in, ${Math.round(l.out / 60)} home`);
    });
    for (const c of cases) c.legs = legs.get(where(c))!;
  }
  const put = inOrder<Tally>(cases.length, (i, t) => console.log(said(cases[i]!, t)));
  await shareTasks<Case, Tally>(file, cases, Math.min(most, cases.length), put);
}
