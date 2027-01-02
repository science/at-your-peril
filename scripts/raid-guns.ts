/**
 * The raid on Erquy's battery with the guns of the coast able to fire (docs/design/batteries.md, beside R4's figures): is the first lieutenant right to
 * propose the strand, because the cove lies under the gun above the town? Played whole on the game's own rules, the boats steered and the ship at her anchor.
 *
 *   npx tsx scripts/raid-guns.ts [--seeds 30] [--jobs 6] [--only cove] [--men 0,50] [--wake falls,town,boats,heard] [--all]
 *   npx tsx scripts/raid-guns.ts --fight [--party 0,20,30,40] [--men 0,47] [--metres 600]
 *
 * `--fight` (T302): what a party away costs her guns. She is at quarters off the gun on the point, held where she is with her broadside to it, and fires on it as her guns
 * bear from the time the party is in at the battery (till then under French colours, and nobody alarmed by her) until it is aboard again, or for half an hour if that is less; with a party of
 * none, for half an hour. By day, the party by the cove.
 *
 * Where she lies, for each place: off the cove in reach of the gun (a mile off) or out of every gun's reach (a mile and a half); off the strand out of every
 * arc (half a mile) or a mile off, in the arc of the gun above the town. By day she is under French colours, by night darkened.
 * The gun above the town: "falls", it is called out by what happens in the raid; "town", its gunners are at their gun from the start; "boats", the same, and it
 * fires on our boats too, with no ship to fire on. In the game no battery fires on a boat (`enemyOfWar`, battery-commander.ts): that case is this script's own.
 * "heard", its gunners up, and the troops in the village march when it opens fire: in the game only the guns of the battery being stormed bring them
 * (`stepRaid`, raid-ashore.ts), so that this too is the script's own.
 */
import { fileURLToPath } from "node:url";
import { grantedWorkers, throughGate } from "../src/core/gate.ts";
import { inOrder, isWorker, serveTasks, shareTasks, WORKER_MB } from "../src/core/workers.ts";
import { Rng } from "../src/core/rng.ts";
import { NAUTICAL_MILE } from "../src/core/units.ts";
import { raidLevel } from "../src/cli/raid-level.ts";
import { comeTo, tackleOf } from "../src/orders/anchors.ts";
import { batteryBears, canServe, fireBatteryGun } from "../src/orders/battery.ts";
import { batterySees, raiseAlarm, REACH, RELOAD_S } from "../src/orders/battery-commander.ts";
import { hoistOut } from "../src/orders/boats.ts";
import { showColours } from "../src/orders/colours.ts";
import { placeOf } from "../src/orders/landing.ts";
import { raidResult } from "../src/orders/raid-ashore.ts";
import { carryOn, openCouncil } from "../src/orders/raid-council.ts";
import { runOutAndFire, setGunTarget, sideToFight } from "../src/orders/firing.ts";
import { beatToQuarters, clearedForAction } from "../src/orders/quarters.ts";
import { cloneWorld, ours, stepWorld, type World } from "../src/orders/world.ts";

type Wake = "falls" | "town" | "boats" | "heard";
interface Berth { place: "cove" | "strand"; miles: number; bearing: number; said: string }
interface Case { berth: Berth; night: boolean; men: number; wake: Wake; seeds: number }
/** One raid: the battery carried; killed, wounded and taken of the party; balls into the ship and her killed and wounded; balls into the boats; shot fired by the gun above the town. */
interface Raid { carried: boolean; killed: number; wounded: number; taken: number; ship: number; hurt: number; boats: number; fired: number; hours: number }

const BERTHS: Berth[] = [
  { place: "cove", miles: 1, bearing: 230, said: "a mile off, in reach" },
  { place: "cove", miles: 1.5, bearing: 230, said: "a mile and a half off, out of reach" },
  { place: "strand", miles: 0.5, bearing: 230, said: "half a mile off, out of every arc" },
  { place: "strand", miles: 1, bearing: 230, said: "a mile off, in the arc" },
];
const TOWN = "erquy-town", LONGEST = 16 * 3600;

/** At her anchor at the berth, the cutter alongside. */
function lying(c: Case): World {
  const w = raidLevel(1, { ...(c.men ? { royalists: c.men } : {}), ...(c.night ? { night: true } : {}) }), me = ours(w), p = placeOf(w, c.berth.place)!, a = (c.berth.bearing * Math.PI) / 180;
  const at = { x: p.x + c.berth.miles * NAUTICAL_MILE * Math.sin(a), y: p.y + c.berth.miles * NAUTICAL_MILE * Math.cos(a) };
  w.officers.enabled = false;
  if (c.night) me.lights = "darkened"; else showColours(me, "french");
  for (const x of tackleOf(me)) x.bent = true;
  Object.assign(me.ship, at);
  delete w.reckoned;
  if (!comeTo(w, me, {}).ok) throw new Error("she cannot anchor there");
  for (let i = 0; i < 7200 && !me.crew.moored; i++) stepWorld(w);
  const dx = at.x - me.ship.x, dy = at.y - me.ship.y;
  Object.assign(me.ship, at);
  for (const x of tackleOf(me)) for (const q of [x.at, x.pencilled, x.buoy, x.dragFrom]) if (q) { q.x += dx; q.y += dy; }
  if (!hoistOut(w, "first-cutter").ok) throw new Error("no boat");
  for (let i = 0; i < 3600 && (me.boats.boats["first-cutter"]?.stage !== "afloat" || me.boats.work); i++) stepWorld(w);
  if (me.ship.aground || !me.crew.moored) throw new Error(`${c.berth.said}: not at her anchor`);
  return w;
}

/** The gun above the town laid on our boats, as the commander lays it on a ship: this script's, and not the game's. */
function atBoats(w: World, dice: Rng): number {
  const b = w.batteries!.find((x) => x.id === TOWN)!, g = b.guns[0]!;
  if (!b.alarm || w.t < b.mannedAt! || !canServe(b) || b.slackUntil! > w.t || (g.readyAt ?? 0) > w.t) return 0;
  const boat = w.ships.slice(1).filter((v) => v.cls.boat && ours(w).boatRope?.vessel !== v.id && batteryBears(b, v.ship) && Math.hypot(v.ship.x - b.x, v.ship.y - b.y) <= REACH && batterySees(w, b, v))[0];
  if (!boat || !fireBatteryGun(w, b, g.id, boat.id, "round", dice)) return 0;
  g.readyAt = w.t + RELOAD_S * (0.85 + 0.3 * dice.next());
  return 1;
}

function raid(from: World, c: Case, seed: number): Raid {
  const w = cloneWorld(from), me = ours(w), t0 = w.t, dice = new Rng(seed * 31 + 5);
  w.rng = new Rng(seed * 7919 + 13);
  w.umpires = {};
  if (c.wake !== "falls") raiseAlarm(w, w.batteries!.find((b) => b.id === TOWN)!, "roused");
  openCouncil(w, { work: "spike", place: placeOf(w, c.berth.place)!.name });
  if (w.council!.plan.place !== c.berth.place) throw new Error("the wrong place");
  carryOn(w);
  let ship = 0, boats = 0, fired = 0;
  // A strike is not among the step's events: it is what has been written in the struck vessel's own log since the last step.
  const seen = new Map<string, number>();
  while (w.raid!.stage !== "over" && w.t - t0 < LONGEST) {
    for (const e of stepWorld(w)) if (e.type === "BatteryFired" && e.data!.battery === TOWN) fired++;
    for (const v of w.ships) {
      const n = v.rulings?.log.length ?? 0, was = seen.get(v.id) ?? 0;
      if (n > was) { if (v === me) ship += n - was; else boats += n - was; }
      seen.set(v.id, n);
    }
    if (c.wake === "heard" && w.raid!.alarmAt === undefined) w.raid!.alarmAt = w.batteries!.find((b) => b.id === TOWN)!.opened;
    if (c.wake === "boats") fired += atBoats(w, dice);
  }
  const r = raidResult(w)!, x = aboard(w);
  return { carried: r.state !== "standing", killed: r.killed, wounded: r.wounded, taken: r.missing, ship, hurt: x.killed + x.wounded, boats, fired, hours: (w.t - t0) / 3600 };
}

/**
 * The cases that differ (`--all` plays every one). Out of every gun's arc or reach it is no matter whether the gunners are up; and by night they never saw the ship at
 * these distances, so that how she lies and when they were called made no difference. The boats are fired on only off the cove, and it is asked with none of the royalists.
 */
function telling(c: Case): boolean {
  const inReach = c.berth.miles === 1, first = c.berth.miles === (c.berth.place === "cove" ? 1 : 0.5);
  if (c.wake === "boats") return c.berth.place === "cove" && inReach && c.men === 0;
  if (c.night) return first && c.wake === "town";
  return c.wake === "falls" || inReach;
}

/** The mean, and how far it may be out (twice its standard error). */
const mean = (xs: number[]): string => {
  const m = xs.reduce((a, b) => a + b, 0) / xs.length, sd = Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, xs.length - 1));
  return `${m.toFixed(1)} (${((2 * sd) / Math.sqrt(xs.length)).toFixed(1)})`;
};
/** A raid with the ship engaged (`--fight`): `party` of our own, and so many royalists. */
interface Duel { party: number; men: number; metres: number; seeds: number; fight: true }
/** The minutes of our fire, the half hour at the most; our rounds a minute; the share of them in which the gun on the point was quiet, in a hundred, and whether it was silenced; its own shot a minute; the gun crews short of men as we open. */
interface Fought { carried: boolean; lost: number; taken: number; hurt: number; killed: number; minutes: number; rounds: number; quiet: number; silenced: number; fired: number; short: number }
const POINT = "erquy-point", HALF_HOUR = 1800;

/** Her own killed and wounded, but for those of the party who are counted with them (raid-hands.ts). */
const aboard = (w: World): { killed: number; wounded: number } => {
  const x = ours(w).rulings, r = (w.raid as { reckoned?: { killed: number; wounded: number } } | undefined)?.reckoned;
  return { killed: (x?.killed ?? 0) - (r?.killed ?? 0), wounded: (x?.wounded ?? 0) - (r?.wounded ?? 0) };
};

function duel(c: Duel, seed: number): Fought {
  const w = raidLevel(seed, c.men ? { royalists: c.men } : {}), me = ours(w), p = w.batteries!.find((b) => b.id === POINT)!, off = (315 * Math.PI) / 180;
  const at = { x: p.x + c.metres * Math.sin(off), y: p.y + c.metres * Math.cos(off), heading: 45, u: 0, v: 0, r: 0 };
  const step = () => { const es = stepWorld(w); Object.assign(me.ship, at); return es; };
  w.officers.enabled = false;
  w.umpires = {};
  Object.assign(me.ship, at);
  delete w.reckoned;
  showColours(me, "french");
  // With nobody to send she hoists out nothing: a boat alongside lies in the way of the guns on that side.
  if (c.party && !hoistOut(w, "first-cutter").ok) throw new Error("no boat");
  for (let i = 0; c.party && i < 3600 && (me.boats.boats["first-cutter"]?.stage !== "afloat" || me.boats.work); i++) step();
  beatToQuarters(w);
  for (let i = 0, more = 1200; i < 7200 && more > 0; i++) { step(); if (clearedForAction(w)) more--; } // and ten minutes, for the guns to be cast loose and loaded
  setGunTarget(w, POINT);
  if (c.party) {
    openCouncil(w, { work: "spike", place: placeOf(w, "cove")!.name });
    w.council!.plan.men = c.party;
    carryOn(w);
  }
  const t0 = w.t, out: Fought = { carried: false, lost: 0, taken: 0, hurt: 0, killed: 0, minutes: 0, rounds: 0, quiet: 0, silenced: 0, fired: 0, short: 0 };
  let from: number | undefined;
  while (w.t - t0 < LONGEST && (c.party ? w.raid!.stage !== "over" : w.t - t0 < HALF_HOUR)) {
    const es = step();
    if (from === undefined && (!c.party || !["boats", "climbing", "assault"].includes(w.raid!.stage))) {
      from = w.t; showColours(me, "british"); runOutAndFire(w, sideToFight(w), "as-they-bear");
      out.short = Object.keys(me.guns?.men ?? {}).length;
    }
    if (from === undefined || w.t - from > HALF_HOUR) continue;
    out.minutes += 0.5 / 60;
    for (const e of es) {
      if (e.type === "ShotsFired") out.rounds += (e.data!.shots as unknown[]).length;
      if (e.type === "BatteryFired" && e.data!.battery === POINT) out.fired++;
    }
    if (p.silenced !== undefined || (p.slackUntil ?? 0) > w.t) out.quiet += 0.5 / 60;
    if (p.silenced !== undefined) out.silenced = 100;
  }
  const m = Math.max(out.minutes, 1 / 60);
  Object.assign(out, { rounds: out.rounds / m, fired: out.fired / m, quiet: (100 * out.quiet) / m });
  const r = raidResult(w), x = aboard(w);
  return { ...out, carried: !!r && r.state !== "standing", lost: (r?.killed ?? 0) + (r?.wounded ?? 0), taken: r?.missing ?? 0, hurt: x.killed + x.wounded, killed: x.killed };
}
const fought = (c: Duel, rs: Fought[]): string => {
  const of = (k: Exclude<keyof Fought, "carried">) => mean(rs.map((r) => r[k]));
  return `party ${c.party} of ours${c.men ? ` and royalists (${c.men} aboard)` : ""}: ${of("short")} crews short as she opens; ${of("minutes")} minutes of fire, ${of("rounds")} rounds a minute; the gun quiet ${of("quiet")} of them in 100, silenced in ${of("silenced")} raids of 100, its shot ${of("fired")} a minute; `
    + `aboard ${of("hurt")} hurt, ${of("killed")} of them killed; carried ${rs.filter((r) => r.carried).length} of ${rs.length}, party lost ${of("lost")} and ${of("taken")} taken`;
};

const said = (c: Case, rs: Raid[]): string => {
  const of = (k: Exclude<keyof Raid, "carried">) => mean(rs.map((r) => r[k]));
  return `${c.night ? "night" : "day  "} ${c.berth.place.padEnd(6)} ${c.berth.said}, royalists ${c.men}, ${c.wake}: carried ${Math.round((100 * rs.filter((r) => r.carried).length) / rs.length)} in 100; party ${of("killed")} killed ${of("wounded")} wounded ${of("taken")} taken; `
    + `the gun above the town fired ${of("fired")}; ship struck ${of("ship")}, hurt aboard ${of("hurt")}; boats struck ${of("boats")}; ${of("hours")} h (${rs.length} raids)`;
};

if (isWorker()) serveTasks((c: Case | Duel) => { if ("fight" in c) return Array.from({ length: c.seeds }, (_, i) => duel(c, i + 1)); const w = lying(c); return Array.from({ length: c.seeds }, (_, i) => raid(w, c, i + 1)); });
else if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const arg = (name: string, or: string) => { const i = process.argv.indexOf(name); return i < 0 ? or : process.argv[i + 1]!; };
  const seeds = Number(arg("--seeds", "30")), jobs = Number(arg("--jobs", "6")), only = arg("--only", "");
  const men = arg("--men", "0,50").split(",").map(Number), wakes = arg("--wake", "falls,town,boats,heard").split(",") as Wake[];
  if (process.argv.includes("--fight")) {
    const duels: Duel[] = arg("--party", "0,20,30,40").split(",").map(Number).flatMap((party) => (party ? arg("--men", "0").split(",").map(Number) : [0]).map((m) => ({ party, men: m, metres: Number(arg("--metres", "600")), seeds, fight: true as const })));
    await throughGate({ mb: 300, cores: 0, workers: [1, jobs], mbEach: WORKER_MB, background: true, label: "raid with the ship engaged" });
    const put = inOrder<Fought[]>(duels.length, (i, rs) => console.log(fought(duels[i]!, rs)));
    await shareTasks<Duel, Fought[]>(fileURLToPath(import.meta.url), duels, Math.min(grantedWorkers(jobs), duels.length), put);
    process.exit(0);
  }
  const cases: Case[] = [false, true].flatMap((night) => BERTHS.filter((b) => !only || b.place === only).flatMap((berth) => wakes.flatMap((wake) => men.map((m) => ({ berth, night, men: m, wake, seeds })))))
    .filter((c) => process.argv.includes("--all") || telling(c));
  await throughGate({ mb: 300, cores: 0, workers: [1, jobs], mbEach: WORKER_MB, background: true, label: "raid under the guns" });
  const put = inOrder<Raid[]>(cases.length, (i, rs) => console.log(said(cases[i]!, rs)));
  await shareTasks<Case, Raid[]>(fileURLToPath(import.meta.url), cases, Math.min(grantedWorkers(jobs), cases.length), put);
}
