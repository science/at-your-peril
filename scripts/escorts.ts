/**
 * The escorts together, measured (tickets.md, T71; docs/design/the-escorts-together.md, E7): the first command played by
 * the sloop's scripted plans, with the escorts as now and under the commodore's orders, in umpires' and real damage,
 * seed by seed; what came of each game, and each group summed.
 *
 *   ./scripts/test.sh escorts [plan...] [--seeds 1-20] [--damage umpires,real] [--escorts as-now,coordinated] [--lugger-whole] [--calm] [--nerve] [--quality N] [--belief N] [--armament 32s|24s] [--jobs N] [--limit minutes]
 *
 * The games are shared among worker processes (T173 part 4): as many as the gate has room for (`scripts/gate.sh`), no
 * more than `--jobs`, and no more than there are games. Every game is its seed's, so its line is the same whichever
 * process plays it; the lines are printed in the same order as when the games were played in turn. `--jobs 1` plays
 * them in this process. `--limit` ends each game after so many minutes (a quick look; the measure's own is LIMIT).
 *
 * `--remedies` (with `--nerve`) plays the captain's remedies (the-remedies.md): the hatches and the colours at quarters,
 * a cheer and an officer for each crew said to be flagging.
 * `--nerve` also lets the captain be struck down (the-captain-wounded.md, W4): once he is, the plan gives no more orders,
 * and the first lieutenant fights her; each game says when he fell.
 *
 * `--lugger-whole` gives the lugger her mainmast (sprung in the level): an experiment for the user's question.
 * `--calm` takes the wind away and flattens the sea from the start (sweeps.md, the measure): the sloop orders "out sweeps"
 * before anything else and relieves the men when the first lieutenant asks; the French sweep by their own rule (S7).
 * Every game says which ships ever had their sweeps out: in one where none did, nothing of the sweeps ran.
 * `--nerve` plays with our people's nerve (the-ships-company-plan.md, K2): each game says how many of our groups flagged
 * and broke, and the shocks; `--quality N` and `--belief N` set our company's temper (0 ordinary, about -3 to +3). And
 * the escorts' (K4): how many of each one's groups ever broke, sampled each minute (a group that broke in the minute she
 * struck, her nerve cleared with her colours, is not counted), and why she struck ("nerve" for her people gone below).
 *
 * Every game says how the lugger supported the brig and what she did once he struck (T171): the minutes he fought with
 * her within SUPPORT_RANGE of him, and after, her minutes to windward of the sloop and to leeward, and her end.
 *
 * The French are strangers when first seen (T144): the ruse closes "the nearest strange sail" (the Marie-Jeanne), and
 * an escort is stood towards until she is made out before she is named.
 *
 * Plans: `ruse` (the demo script: the Marie-Jeanne taken under French colours, then the brig and the lugger on their
 * beams), `straight` (our colours, firing as they bear, the brig then the lugger on their beams), `lugger-first` (the
 * same, the lugger first: the counter of beating them one at a time). T171's three share the demo's own opening (the
 * Marie-Jeanne closed to half a cable under French colours, ours hoisted once the master is on station, struck and
 * taken before the escorts are engaged; `ruse` never hoists ours until she strikes, and often loses her): `demo` (then the brig, then
 * the lugger), `hunt` (then the lugger a cable off with round shot, then the brig) and `hunt-chain` (the same, the
 * lugger first fired on with chain until a sail or a mast of hers is said to be gone, then with round).
 * A game ends when both escorts are beaten, the sloop is beaten or taken, or at LIMIT minutes. No service is called; every game is its seed's.
 */
import { firstCommandOutcome } from "../src/exercise/first-command.ts";
import { startLevel } from "../src/cli/game.ts";
import type { SloopArmament } from "../src/exercise/first-command.ts";
import { execute, type Session } from "../src/cli/session.ts";
import { relativeBearing, windwardOf } from "../src/core/relative.ts";
import { CABLE } from "../src/core/units.ts";
import { parMet } from "../src/orders/convoy.ts";
import { sloopBeaten } from "../src/orders/press.ts";
import { clearedForAction } from "../src/orders/quarters.ts";
import { menOut } from "../src/orders/rulings.ts";
import { hoistsOf } from "../src/orders/signals.ts";
import { rakeOf, reachOf } from "../src/orders/tactics.ts";
import { ours, type World } from "../src/orders/world.ts";
import { knownByName, likeliestFor } from "../src/orders/known.ts";
import { compassName } from "../src/core/angles.ts";
import { fileURLToPath } from "node:url";
import { availableParallelism } from "node:os";
import { grantedWorkers, throughGate } from "../src/core/gate.ts";
import { inOrder, isWorker, serveTasks, shareTasks, WORKER_MB, type ShareOptions } from "../src/core/workers.ts";
import { flatCalm } from "../src/weather/wind.ts";
import { companyFor } from "../src/crew/company.ts";
import { captainDown } from "../src/orders/wounded.ts";
import { captainOf } from "../src/orders/captain.ts";
import { seedsOf } from "./ways.ts";

export const PLANS = ["ruse", "straight", "lugger-first", "demo", "hunt", "hunt-chain"] as const;
export type PlanName = (typeof PLANS)[number];
/** A game is called unfinished this long after it began (game minutes). */
export const LIMIT = 360;
/** The lugger supports the brig within this of him (m; T171, the ticket's figure). */
export const SUPPORT_RANGE = 4 * CABLE;

/** On station: within this of the place ordered (m: half a cable). */
export const ON_STATION = CABLE / 2;

/** How a measure's games are played: the experiments, the company's temper, and `limit`, minutes a game where not LIMIT. */
export interface GameOptions { luggerWhole?: boolean; calm?: boolean; nerve?: boolean; quality?: number; belief?: number; remedies?: boolean; armament?: SloopArmament; limit?: number }

export interface Game {
  plan: PlanName; seed: number; damage: "umpires" | "real"; escorts: "as-now" | "coordinated";
  outcome: "won" | "lost" | "unfinished";
  /** The career's outcome of the day (firstCommandOutcome): what the letter and the Admiral make of it (T149). */
  career: string;
  /** Lost: how the sloop was beaten (press.ts `sloopBeaten`; "nerve" for her people half below, K4), or "taken". */
  lostBy?: string;
  /** Which escorts were beaten, in order. */
  beaten: string[];
  /** The sloop's men out of action at the end, and the escorts'. */
  ourMen: number; theirMen: Record<string, number>;
  /** The merchants at the end: taken, struck and not taken, escaped, and those that ran after striking (T151). */
  merchants: { taken: number; struck: number; escaped: number; ranAfter: number };
  /** From the first gun either way to the end (minutes); null if no gun was fired. */
  fight: number | null;
  par: boolean;
  /** Minutes the lugger lay on the sloop's quarter within her reach, and in a raking place, while both escorts fought. */
  quarter: number; raking: number;
  /** Minutes the brig fought the sloop, both escorts still fighting, and of those the minutes the lugger lay within SUPPORT_RANGE of him (T171). */
  support: { within: number; of: number };
  /** The brig struck and the lugger not: her minutes to windward of the sloop, and to leeward (T171). */
  after: { windward: number; leeward: number };
  /** The lugger's end: beaten; got away (the brig struck and she not, the sloop out of her long reach); or fighting still. */
  lugger: "beaten" | "away" | "fighting";
  /** The brig's signals to the lugger, and how long each took to be answered (s); null, not answered. */
  signals: (number | null)[];
  /** The ships that ever had their sweeps out, and how many of the sloop's were shot away. */
  swept: string[]; sweepsBroken: number;
  /** The sloop's guns dismounted at the end. */
  gunsLost?: number;
  /**
   * How the master kept the station ordered on an escort (T222): the minutes she fought with it in force, of those the
   * minutes she lay within ON_STATION of the place, and how often she was there and then was not.
   */
  station?: { on: number; of: number; left: number };
  /** With --nerve: our groups that ever flagged, and ever broke (breaking or broken), and the shocks she had. */
  nerve?: { flagged: number; broke: number; shocks: string[] };
  /** With --nerve: each escort's groups that ever broke (K4), and why each struck. */
  hers?: Record<string, { broke: number; why: string | null; down?: true; officer?: true }>;
  /** With --nerve: minutes after the first gun that the captain was struck down; absent if he was not. */
  wounded?: number;
}

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const apart = (w: World, id: string) => { const a = ours(w).ship, b = ship(w, id).ship; return Math.hypot(a.x - b.x, a.y - b.y); };
const beaten = (w: World, id: string) => !!ship(w, id).rulings?.beaten;
const over = (w: World) => (beaten(w, "vigilante") && beaten(w, "furet")) || !!sloopBeaten(w) || !!w.convoy?.ended;
const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;

/**
 * The lugger's support of the brig now (T171): null when he is not fighting the sloop (either escort struck, he not yet
 * told to fight, or the sloop out of his long reach); else whether she lies within SUPPORT_RANGE of him.
 */
export function supportNow(w: World): "within" | "beyond" | null {
  const brig = ship(w, "vigilante"), f = ship(w, "furet");
  if (beaten(w, "vigilante") || beaten(w, "furet") || !captainOf(brig)?.fighting || apart(w, "vigilante") > reachOf(brig.cls).long) return null;
  return Math.hypot(brig.ship.x - f.ship.x, brig.ship.y - f.ship.y) <= SUPPORT_RANGE ? "within" : "beyond";
}

/** The brig struck and the lugger not: whether she lies to windward of the sloop or to leeward; else null (T171). */
export function windwardNow(w: World): "windward" | "leeward" | null {
  if (!beaten(w, "vigilante") || beaten(w, "furet")) return null;
  return windwardOf(ship(w, "furet").ship, ours(w).ship, w.wind.meanDir) >= 0 ? "windward" : "leeward";
}

/** Whether `lines` tell of a sail or a mast of the `name`'s gone: what a captain firing chain at her rigging waits to hear. */
export function rigSaid(name: string, lines: readonly string[]): boolean {
  return lines.some((l) => l.includes(`${name}'s`) && /is shot away, sir!|is gone by the board, sir!/.test(l));
}

/** Play one game: the plan's lines, a minute at a time, watching the lugger and the guns. */
export function playGame(plan: PlanName, seed: number, damage: "umpires" | "real", escorts: "as-now" | "coordinated", tell?: (line: string, said: string[]) => void, o: GameOptions = {}): Game {
  const limit = o.limit ?? LIMIT;
  /** Everything the player has been told, in order. */
  const heard: string[] = [];
  const swept = new Set<string>(), flagged = new Set<string>(), broke = new Set<string>(), shocks: string[] = [];
  const herBroke: Record<string, Set<string>> = { vigilante: new Set(), furet: new Set() };
  const run = (line: string) => {
    const said = execute(s, line);
    tell?.(line, said);
    heard.push(...said);
    for (const v of w.ships) if (v.sweeps) swept.add(v.id);
    for (const [id, g] of Object.entries(ours(w).nerve?.groups ?? {})) {
      if (g.state !== "holding") flagged.add(id);
      if (g.state === "breaking" || g.state === "broken") broke.add(id);
    }
    for (const id of Object.keys(herBroke)) for (const [g, n] of Object.entries(ship(w, id).nerve?.groups ?? {})) if (n.state === "breaking" || n.state === "broken") herBroke[id]!.add(g);
    for (const x of ours(w).nerve?.shocks ?? []) if (!shocks.includes(`${x.kind}@${Math.round(x.t / 60)}`)) shocks.push(`${x.kind}@${Math.round(x.t / 60)}`);
    // In a calm, the men at the sweeps relieved when the first lieutenant asks, as a player would.
    if (!captainDown(w) && said.some((l) => l.includes("The men at the sweeps are tiring"))) { const y = execute(s, "yes"); tell?.("yes", y); }
    // The remedies (--remedies, the-remedies.md): the hatches and the colours once at quarters; a cheer and an officer
    // for a crew the first lieutenant says is flagging, as a player would.
    if (o.remedies && !captainDown(w)) {
      // Each order given first, then told: inside `tell?.(...)` it would not be given at all with no tell (the measure's
      // own loop passes none; every --remedies figure before 2026-12-19 night was a second run without them).
      const give = (x: string) => { const y = execute(s, x); tell?.(x, y); };
      if (ours(w).nerve && !ours(w).remedies?.hatches) for (const x of ["lay the hatches", "nail the colours to the mast"]) give(x);
      // The first lieutenant's offer of an officer to the guns she will rake (T139, 3): taken, as a player would.
      if (said.some((l) => /Shall I send .* as well\?/.test(l)) && w.officers.inquiry?.kind === "rake-officer") give("yes");
      for (const l of said) {
        const m = /The men at (the [a-z ]+?) are flagging/.exec(l);
        if (!m) continue;
        // A cheer, and an officer to each place named (the order names one place), while there are officers to send.
        give("give them a cheer");
        for (const place of m[1]!.split(/, | and /)) give(`send an officer to ${place}`);
      }
    }
    return said;
  };
  const r = startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null, escorts, ...(o.armament ? { armament: o.armament } : {}) });
  if ("error" in r) throw new Error(r.error);
  const s: Session = r.session, w = s.clock.world;
  w.damage = damage;
  // An experiment, for the user's question whether she should sail whole (the-escorts-together.md): her mainmast not sprung.
  if (o.luggerWhole) for (const sail of Object.values(ship(w, "furet").ship.sails)) if (sail) sail.lost = false;
  // A flat calm all day: the level's breeze, which rises from half an hour in, put off.
  if (o.calm) flatCalm(w);
  // Our people's nerve (K2), and their temper.
  if (o.nerve) w.nerve = true;
  if (o.quality || o.belief) ours(w).company = companyFor(ours(w).cls, { quality: o.quality ?? 0, belief: o.belief ?? 0 });
  const end = w.t + limit * 60, order: string[] = [];
  let firstGun: number | null = null, quarter = 0, raking = 0;
  const station = { on: 0, of: 0, left: 0 };
  let holding = false, wasOn = false;
  const support = { within: 0, of: 0 }, after = { windward: 0, leeward: 0 };
  const minute = () => {
    run("wait 1");
    const shot = w.convoy?.lastShot ?? Infinity, theirs = Math.min(...(w.convoy?.vessels.map((x) => x.firedAt ?? Infinity) ?? [Infinity]));
    if (firstGun === null && Math.min(shot, theirs) < Infinity) firstGun = Math.min(shot, theirs);
    for (const id of ["vigilante", "furet"]) if (beaten(w, id) && !order.includes(id)) order.push(id);
    const task = holding ? ours(w).crew.station : null;
    if (task?.view.point) {
      const me = ours(w).ship, on = Math.hypot(me.x - task.view.point.x, me.y - task.view.point.y) <= ON_STATION;
      station.of++;
      if (on) station.on++;
      else if (wasOn) station.left++;
      wasOn = on;
    } else wasOn = false;
    const near = supportNow(w), side = windwardNow(w);
    if (near) { support.of++; if (near === "within") support.within++; }
    if (side) after[side]++;
    if (!beaten(w, "vigilante") && !beaten(w, "furet")) {
      const us = ours(w), f = ship(w, "furet"), d = apart(w, "furet"), reach = reachOf(f.cls).long;
      if (d <= reach && Math.abs(relativeBearing(us.ship, f.ship)) >= 135) quarter++;
      if (d <= reach && rakeOf(f.ship, us.ship)) raking++;
    }
  };
  const until = (done: () => boolean, limit: number) => { const stop = Math.min(end, w.t + limit * 60); while (!done() && !over(w) && w.t < stop) minute(); };
  // Struck down (--nerve), the captain's plan is done: the first lieutenant fights her.
  const say = (line: string) => { if (!over(w) && w.t < end && !captainDown(w)) run(line); };
  // A stranger until she is made out (T144): stood towards, by the bearing the lookout gives, until she is supposed,
  // known, or the only sail of her rig in sight.
  const madeOut = (id: string) => {
    const me = ours(w);
    return knownByName(w, me, id) || Object.values(me.known?.list ?? {}).some((k) => k.supposed === id) || !!likeliestFor(w, me, id);
  };
  const standTowards = (id: string) => {
    for (let i = 0; i < 12 && !madeOut(id) && !over(w) && w.t < end; i++) {
      const me = ours(w).ship, her = ship(w, id).ship;
      say(`steer ${compassName((Math.atan2(her.x - me.x, her.y - me.y) * 180) / Math.PI)}`);
      until(() => madeOut(id), 5);
    }
  };
  const engage = (name: string, gap = "half a cable", chain = false) => {
    const id = name.toLowerCase();
    if (beaten(w, id)) return;
    standTowards(id);
    say(`close the ${name}`);
    // Her guns run out, and firing as they bear, once she is cleared for action: a sloop that holds her fire while the
    // escorts fire on her is taken for beaten (press.ts).
    until(() => clearedForAction(w), 15);
    // Chain at her rigging: the round in the guns drawn while she is far off.
    if (chain) { say("load with chain shot"); if (w.officers.inquiry?.kind === "draw-shot") say("yes"); }
    say("run out the guns");
    say(`fire at the ${name} as they bear`);
    // The sail our people took for her ("is likeliest her, sir") proves another, and she is made out further off: the
    // officer of the watch asks whether to go for her (T184), and the yes moves the course and the guns.
    const asked = () => w.officers.inquiry?.kind === "wrong-ship";
    until(() => apart(w, id) < 600 || beaten(w, id) || asked(), 120);
    if (asked()) {
      say("yes");
      until(() => apart(w, id) < 600 || beaten(w, id), 120);
    }
    say(`keep station on the ${name}'s larboard beam, ${gap} off`);
    holding = true;
    if (chain) {
      // Until our officers say a sail or a mast of hers is gone; then round, each gun as it has fired its chain.
      const from = heard.length;
      until(() => beaten(w, id) || rigSaid(name, heard.slice(from)), 90);
      say("load with round shot");
      if (w.officers.inquiry?.kind === "draw-shot") say("no");
    }
    until(() => beaten(w, id), 150);
    holding = false;
  };

  if (o.calm) say("out sweeps");
  if (plan === "ruse") {
    for (const line of ["hoist French colours", "beat to quarters", "close the nearest strange sail", "next 20", "run out the guns", "keep station on her larboard beam, half a cable off"]) say(line);
    until(() => state(w, "marie-jeanne") === "struck", 60);
    say("yes");
    say("send the cutter to take possession of the Marie-Jeanne");
    until(() => state(w, "marie-jeanne") === "taken", 30);
    until(() => false, 2);
    say("hoist our colours");
    engage("Vigilante");
    engage("Furet");
  } else if (plan === "demo" || plan === "hunt" || plan === "hunt-chain") {
    // The demo script's opening (first-command-demo.test.ts).
    for (const line of ["hoist French colours", "beat to quarters", "close the nearest strange sail", "next 20", "run out the guns", "keep station on her larboard beam, half a cable off"]) say(line);
    const from = heard.length;
    until(() => heard.slice(from).some((l) => l.includes("On station, sir")) || state(w, "marie-jeanne") === "struck", 60);
    say("hoist our colours");
    until(() => state(w, "marie-jeanne") === "struck", 30);
    if (state(w, "marie-jeanne") === "struck") say("send the cutter to take possession of the Marie-Jeanne");
    until(() => state(w, "marie-jeanne") === "taken", 30);
    until(() => false, 3);
    if (plan === "demo") { engage("Vigilante"); engage("Furet"); }
    else { engage("Furet", "a cable", plan === "hunt-chain"); engage("Vigilante"); }
  } else {
    for (const line of ["hoist our colours", "beat to quarters"]) say(line);
    for (const name of plan === "straight" ? ["Vigilante", "Furet"] : ["Furet", "Vigilante"]) engage(name);
  }
  until(() => false, limit); // to the end, if the plan's lines ran out first
  const brig = ship(w, "vigilante"), furet = ship(w, "furet");
  const signals = hoistsOf(brig).filter((h) => h.kind === "consort").map((h) => {
    const a = hoistsOf(furet).find((x) => x.answers?.serial === h.serial && x.answers.vessel === brig.id);
    return a ? a.up - h.up : null;
  });
  const won = beaten(w, "vigilante") && beaten(w, "furet"), lost = !!sloopBeaten(w) || w.convoy?.ended === "taken";
  return {
    plan, seed, damage, escorts, outcome: won ? "won" : lost ? "lost" : "unfinished", beaten: order, career: firstCommandOutcome(w),
    ...(!won && lost ? { lostBy: sloopBeaten(w) ?? "taken" } : {}),
    gunsLost: ours(w).rulings?.dismounted.length ?? 0, station,
    ourMen: menOut(ours(w)), theirMen: { vigilante: menOut(brig), furet: menOut(furet) },
    merchants: merchantsAtEnd(w),
    fight: firstGun === null ? null : (w.t - firstGun) / 60, par: parMet(w), quarter, raking, signals, support, after,
    lugger: beaten(w, "furet") ? "beaten" : beaten(w, "vigilante") && apart(w, "furet") > reachOf(furet.cls).long ? "away" : "fighting",
    swept: [...swept], sweepsBroken: ours(w).sweeps?.broken ?? 0,
    ...(o.nerve ? { nerve: { flagged: flagged.size, broke: broke.size, shocks } } : {}),
    ...(o.nerve ? { hers: Object.fromEntries(Object.entries(herBroke).map(([id, b]) => [id, { broke: b.size, why: ship(w, id).rulings?.beaten?.why ?? null,
      ...(captainOf(ship(w, id))?.down ? { down: true as const } : {}), ...(Object.keys(ship(w, id).remedies?.placed ?? {}).length ? { officer: true as const } : {}) }])) } : {}),
    ...(w.wounded ? { wounded: (w.wounded.t - (firstGun ?? w.wounded.t)) / 60 } : {}),
  };
}

/** The merchants at the end (T151): taken, struck, escaped, and those that ran after striking. */
function merchantsAtEnd(w: World): Game["merchants"] {
  const ms = (w.convoy?.vessels ?? []).filter((x) => x.role === "merchant");
  const n = (s: string) => ms.filter((x) => x.state === s).length;
  return { taken: n("taken"), struck: n("struck"), escaped: n("escaped"), ranAfter: ms.filter((x) => (x as { ranAfterStriking?: true }).ranAfterStriking).length };
}

const median = (xs: number[]) => { if (!xs.length) return NaN; const a = [...xs].sort((p, q) => p - q), m = a.length >> 1; return a.length % 2 ? a[m]! : (a[m - 1]! + a[m]!) / 2; };
const mean = (xs: number[]) => (xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : NaN);
const f1 = (x: number) => (Number.isNaN(x) ? "-" : x.toFixed(1));

/** The lugger's support of the brig, and what she did once he struck (T171). */
function supportLine(g: Game): string {
  const struck = g.after.windward + g.after.leeward ? `; he struck, to windward ${g.after.windward} min, to leeward ${g.after.leeward}` : "";
  return `; lugger within 4 cables of the brig ${g.support.within} of his ${g.support.of} min fighting${struck}${g.lugger === "away" ? "; she got away" : ""}`;
}

/** One game in a line. */
export function gameLine(g: Game): string {
  const sig = g.signals.length ? ` signals ${g.signals.map((x) => (x === null ? "unread" : `${Math.round(x)}s`)).join(",")}` : "";
  const hurt = g.wounded !== undefined ? `; captain struck down ${g.wounded.toFixed(0)} min into the fight` : "";
  const sw = g.swept.length ? `; swept: ${g.swept.join(", ")}${g.sweepsBroken ? ` (${g.sweepsBroken} of ours shot away)` : ""}` : "";
  const hv = g.hers ? `; hers: ${Object.entries(g.hers).map(([id, h]) => `${id} ${h.broke} broke${h.why ? `, struck (${h.why})` : ""}${h.down ? ", her captain down" : ""}${h.officer ? ", an officer to the rake" : ""}`).join("; ")}` : "";
  const nv = (g.nerve ? `; nerve: ${g.nerve.flagged} flagged, ${g.nerve.broke} broke${g.nerve.shocks.length ? ` (shocks ${g.nerve.shocks.join(", ")})` : ""}` : "") + hv;
  return `  seed ${String(g.seed).padStart(2)}: ${(g.lostBy ? `${g.outcome} (${g.lostBy})` : g.outcome).padEnd(10)} beaten [${g.beaten.join(", ")}] our men ${g.ourMen}, brig ${g.theirMen.vigilante}, lugger ${g.theirMen.furet}; merchants taken ${g.merchants.taken}, struck ${g.merchants.struck}, escaped ${g.merchants.escaped}${g.merchants.ranAfter ? `, ran after striking ${g.merchants.ranAfter}` : ""}; our guns lost ${g.gunsLost ?? 0}${g.station ? `; on station ${g.station.on} of ${g.station.of} min, left it ${g.station.left} times` : ""}; fight ${g.fight === null ? "-" : `${g.fight.toFixed(0)} min`}${g.par ? "; par" : ""}; lugger on quarter ${g.quarter} min, raking ${g.raking} min${supportLine(g)}${sig}${sw}${nv}${hurt}; outcome ${g.career}`;
}

/** The share of the minutes a station was in force that she lay on it, over the group, and how often in an hour she left it. */
function stationShare(gs: Game[]): string {
  const of = gs.reduce((t, g) => t + (g.station?.of ?? 0), 0), on = gs.reduce((t, g) => t + (g.station?.on ?? 0), 0), left = gs.reduce((t, g) => t + (g.station?.left ?? 0), 0);
  return of ? `${Math.round((100 * on) / of)}% of ${of} min, left it ${f1((60 * left) / of)} times an hour` : "-";
}

/** A group summed: wins, losses, unfinished, our men, the fights' length, par, the lugger's work. */
export function summary(gs: Game[]): string {
  const won = gs.filter((g) => g.outcome === "won"), lost = gs.filter((g) => g.outcome === "lost");
  const fights = won.map((g) => g.fight).filter((x): x is number => x !== null);
  const lugFirst = won.filter((g) => g.beaten[0] === "furet").length;
  const swept = gs.filter((g) => g.swept.length).length, hurt = gs.filter((g) => g.wounded !== undefined);
  const hers = gs.flatMap((g) => Object.values(g.hers ?? {}));
  const fr = hers.length ? `; French: groups broke ${hers.reduce((n, h) => n + h.broke, 0)}, struck for nerve ${hers.filter((h) => h.why === "nerve").length} of ${hers.filter((h) => h.why).length} strikes, captains down ${hers.filter((h) => h.down).length}, officers to the rake ${hers.filter((h) => h.officer).length}` : "";
  const nv = (gs.some((g) => g.nerve) ? `; nerve: a group broke in ${gs.filter((g) => (g.nerve?.broke ?? 0) > 0).length} of ${gs.length}, flagged in ${gs.filter((g) => (g.nerve?.flagged ?? 0) > 0).length}` : "") + fr;
  const sum = (k: keyof Game["merchants"]) => gs.reduce((t, g) => t + g.merchants[k], 0);
  const mv = `; merchants taken ${sum("taken")}, struck not taken ${sum("struck")}, escaped ${sum("escaped")}, ran after striking ${sum("ranAfter")}`;
  // Of the minutes the brig fought, over the group, not a mean of each game's share: a short fight weighs little.
  const of = gs.reduce((t, g) => t + g.support.of, 0), within = gs.reduce((t, g) => t + g.support.within, 0);
  const sup = `; lugger supporting ${of ? `${Math.round((100 * within) / of)}%` : "-"} of the brig's fighting; got away in ${gs.filter((g) => g.lugger === "away").length}`;
  return `  swept in ${swept} of ${gs.length}${nv}${mv}; won ${won.length}, lost ${lost.length} (${lost.map((g) => g.seed).join(", ") || "none"}), unfinished ${gs.length - won.length - lost.length}; our men out mean ${f1(mean(gs.map((g) => g.ourMen)))}; our guns lost mean ${f1(mean(gs.map((g) => g.gunsLost ?? 0)))}; on station ${stationShare(gs)}; won fights median ${f1(median(fights))} min, mean ${f1(mean(fights))}; par ${gs.filter((g) => g.par).length}; lugger beaten first in ${lugFirst} of the wins; lugger on quarter mean ${f1(mean(gs.map((g) => g.quarter)))} min (reached in ${gs.filter((g) => g.quarter > 0).length}), raking mean ${f1(mean(gs.map((g) => g.raking)))} min${sup}${hurt.length ? `; captain struck down in ${hurt.length} (won ${hurt.filter((g) => g.outcome === "won").length}, lost ${hurt.filter((g) => g.outcome === "lost").length})` : ""}; outcomes ${[...new Set(gs.map((g) => g.career))].sort().map((o) => `${o} ${gs.filter((g) => g.career === o).length}`).join(", ")}`;
}

/** One game of a measure, as it is handed to whichever process plays it. */
export interface GameTask { plan: PlanName; seed: number; damage: Game["damage"]; escorts: Game["escorts"]; o: GameOptions }

/** A measure's games in the order their lines are printed: by plan, damage and escorts, then by seed. */
export function gameTasks(plans: readonly PlanName[], seeds: readonly number[], damages: readonly Game["damage"][], modes: readonly Game["escorts"][], o: GameOptions = {}): GameTask[] {
  return plans.flatMap((plan) => damages.flatMap((damage) => modes.flatMap((escorts) => seeds.map((seed) => ({ plan, seed, damage, escorts, o })))));
}

export const playTask = (k: GameTask): Game => playGame(k.plan, k.seed, k.damage, k.escorts, undefined, k.o);

/**
 * Play the games, in this process with one job, or shared among `jobs` worker processes (this file run again with
 * `--worker`). `done` is called with each game's index and result, in whatever order they finish.
 */
export async function playGames(tasks: readonly GameTask[], jobs: number, done: (i: number, g: Game) => void, opts: ShareOptions = {}): Promise<void> {
  if (jobs <= 1) { tasks.forEach((k, i) => done(i, playTask(k))); return; }
  await shareTasks<GameTask, Game>(fileURLToPath(import.meta.url), tasks, jobs, done, opts);
}

/** What the gate is asked for the processes that only wait for the workers, in megabytes. A worker asks `WORKER_MB`. */
const WAITING_MB = 400;

if (import.meta.url === `file://${process.argv[1]}` && isWorker()) {
  serveTasks(playTask);
} else if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const opt = (name: string, dflt: string) => { const i = args.indexOf(name); return i >= 0 ? args.splice(i, 2)[1]! : dflt; };
  const seeds = seedsOf(opt("--seeds", "1-20"));
  const damages = opt("--damage", "umpires,real").split(",") as Game["damage"][];
  const modes = opt("--escorts", "as-now,coordinated").split(",") as Game["escorts"][];
  const armament = opt("--armament", "32s") as SloopArmament;
  const whole = args.includes("--lugger-whole");
  if (whole) args.splice(args.indexOf("--lugger-whole"), 1);
  const calm = args.includes("--calm");
  if (calm) args.splice(args.indexOf("--calm"), 1);
  const nerve = args.includes("--nerve");
  if (nerve) args.splice(args.indexOf("--nerve"), 1);
  const remedies = args.includes("--remedies");
  if (remedies) args.splice(args.indexOf("--remedies"), 1);
  const quality = Number(opt("--quality", "0")), belief = Number(opt("--belief", "0"));
  const jobsAsked = Number(opt("--jobs", "0")), limit = Number(opt("--limit", "0"));
  const plans = (args.length ? args : [...PLANS]) as PlanName[];
  const o: GameOptions = { luggerWhole: whole, calm, nerve, quality, belief, remedies, ...(armament !== "32s" ? { armament } : {}), ...(limit ? { limit } : {}) };
  const tasks = gameTasks(plans, seeds, damages, modes, o);
  // Through the gate (scripts/gate.sh, T173 parts 1 and 4). With workers this process only waits for them: it asks
  // for as many as it has games, up to --jobs or all the processors but one, as background work, which leaves room
  // for the suite. With one job it plays the games itself.
  const most = Math.max(1, Math.min(tasks.length, jobsAsked || availableParallelism() - 1));
  const label = `the fight measure ${process.argv.slice(2).join(" ")}`.trim();
  await throughGate(most === 1 ? { mb: 640, label } : { mb: WAITING_MB, cores: 0, workers: [1, most], mbEach: WORKER_MB, background: true, label });
  const jobs = most === 1 ? 1 : grantedWorkers(most);
  // A group is one plan, damage and escorts over every seed: its heading before its first game, its sum after its last.
  const games: Game[] = [];
  const print = inOrder<Game>(tasks.length, (i, g) => {
    const k = tasks[i]!;
    if (i % seeds.length === 0) console.log(`${k.plan}, ${k.damage} damage, escorts ${k.escorts}${whole ? ", the lugger's mainmast whole" : ""}${calm ? ", a flat calm" : ""}${nerve ? `, nerve (quality ${quality}, belief ${belief})${remedies ? ", the remedies" : ""}` : ""}${armament === "24s" ? ", the sloop with 24-pounder carronades" : ""}:`);
    games[i] = g;
    console.log(gameLine(g));
    if (i % seeds.length === seeds.length - 1) console.log(summary(games.slice(i + 1 - seeds.length, i + 1)));
  });
  await playGames(tasks, jobs, print);
}
