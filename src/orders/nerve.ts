/**
 * Nerve in action (docs/design/the-ships-company-plan.md, K2; the research, docs/references/morale-in-action.md): with
 * nerve on (--nerve, `world.nerve`), our ship at quarters, and any other whose company has been set (K4: the French
 * crews' from their draw), has a nerve for each group that could leave its work (the gun crews, the sail trimmers, the
 * marines). The pure rules are in src/crew/company.ts.
 *
 * - **Worn down** by the share of the group's own men struck, and of the ship's, against how far its temper will bear
 *   (`breakShare`); by jolts that pass off (a shock, a group beside it breaking); by fatigue (men back from the sweeps).
 * - **Flagging** below FLAGGING: its guns served slower and laid worse.
 * - **Breaking** at a shock, by a roll set by the shock's kind and the group's temper, shaded by its wear (gunfire
 *   breaks only a worn group; the research's triggers may break a fresh one; `shockOdds`): over BREAKING_S its
 *   men go below, but for a core (CORE), and its guns fall silent. Never of itself, by losses alone: "the usual pattern
 *   is not a slow fade at the guns. A crew kept firing until a shock came" (the research's short answer).
 * - **Broken**: gone below. A guard at the hatchways (`NerveState.guard`, K3) holds its share at their quarters.
 * - **Rallied** when lifted (K3's remedies, `liftNerve`) back above RALLY: men coming back up, flagging again.
 *
 * Shocks are raised by `nerveShock` from anywhere (the captain struck down, ce's wounded.ts; the officers down and a
 * raking shot, here; a boarding, 4b's K4), and rolled by each ship's own dice, so the umpires' are not moved. With
 * nerve off nothing here runs, and nothing aboard has nerve.
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import { CABLE } from "../core/units.ts";
import {
  BREAKING_S, breakShare, CORE, FLAGGING, NERVE_KINDS, PAR_TEMPER, workShare,
  type GroupNerve, type NerveState, type NerveStateName, type ShockKind, type Temper,
} from "../crew/company.ts";
import { billFor, type GroupKind } from "../crew/quarter-bill.ts";
import { companyOf } from "./company.ts";
import { atQuarters } from "./quarters.ts";
import type { GameEvent } from "./types.ts";
import { seedFor, type Vessel, type World } from "./world.ts";

export { BREAKING_S, CORE, FLAGGING };

/**
 * How much a group's own losses weigh in its strain against the ship's (ESTIMATES): its own men fall around it, but a gun
 * crew is four to ten men, and the research's breaking points are the ship's losses (morale-in-action.md, section 6).
 */
export const OWN_WEIGHT = 0.35;
export const SHIP_WEIGHT = 0.65;
/** A jolt passes off over this long (s, ESTIMATE). */
export const JOLT_S = 300;
/** Every shock jolts the groups it reaches by this much (ESTIMATE). */
export const SHOCK_JOLT = 0.1;
/** A group breaking jolts the rest by this much: panic is "proverbially infectious" (James, vol. 2, p. 150; ESTIMATE). */
export const CONTAGION = 0.1;
/** Men back from the sweeps, tired, bear this much more strain (ESTIMATE; Diligent's 30 hours at the sweeps). */
export const FATIGUE = 0.05;
/** The officers' share struck down that is a shock (ESTIMATE): most of the officers down. */
export const OFFICERS_DOWN = 0.3;
/** A broken or breaking group lifted back above this rallies (ESTIMATE). */
export const RALLY = FLAGGING + 0.15;
/** An enemy beaten lifts every group of hers by about a shock's size, and rallies the broken (the coordinator's default, 2026-12-19). */
export const VICTORY_LIFT = 0.1;
/**
 * Disengaged this long (s), the strain of her losses begins to pass off: no man of hers struck, no shock, and no gun of
 * any ship within DISENGAGED_RANGE fired (T139 part 5, the user, 2026-12-20: "maybe when no cannons from any ship within
 * 5 cables has fired in the last 2 minutes"; it was ten minutes with no man struck and no shock, guns or none)...
 */
export const DISENGAGED_S = 120;
export const DISENGAGED_RANGE = 5 * CABLE;
/** ...and is gone over this (s): a crew rests between fights (the coordinator's default, 2026-12-19; ESTIMATES). */
export const RECOVER_S = 3600;
/** A flagging group lifted back above this holds again (ESTIMATE): a little above FLAGGING, so it does not flicker. */
export const STEADY = FLAGGING + 0.05;

/**
 * Each shock's odds of breaking a group at the end of its nerve (ESTIMATES; `shockOdds` weighs them by FRESH_ODDS and
 * the group's wear and temper). The research's section 4: the officers falling is the strongest single
 * driver, then boarding, then explosions, fire and burst guns; raking breaks the guns it sweeps.
 */
export const SHOCK_ODDS: Readonly<Record<ShockKind, number>> = {
  "captain-down": 0.7, "officers-down": 0.5, boarded: 0.6, "board-ordered": 0.5, fire: 0.5, "gun-burst": 0.4, raked: 0.3, "gun-struck": 0.3,
};

/**
 * The share of each shock's odds that holds against a group still at full nerve (ESTIMATES). The research's triggers
 * (the officers falling, being boarded or ordered to board, fire, a gun bursting) broke crews with most of their men
 * standing, the poor ones at the first of them; gunfire alone "rarely broke a sound crew" (morale-in-action.md), so a
 * raking shot or a gun struck breaks only a crew already worn.
 */
export const FRESH_ODDS: Readonly<Record<ShockKind, number>> = {
  "captain-down": 0.3, "officers-down": 0.3, boarded: 0.3, "board-ordered": 0.3, fire: 0.3, "gun-burst": 0.3, raked: 0, "gun-struck": 0,
};

/** One group at quarters, as K3 and K4 read it. */
export interface GroupAtQuarters {
  id: string;
  kind: GroupKind;
  men: number;
  nerve: number;
  state: NerveStateName;
}

/** Each ship's own dice for her nerve (seeded once from the world and her name), so nothing else's chance is moved. */
function dice(world: World, v: Vessel): Rng {
  return ((world.nerveDice ??= {})[v.id] ??= new Rng(seedFor(world.rng, `${v.id}:nerve`)));
}

/** Her nerve at quarters, begun fresh: every group that could leave its work, holding. */
function begin(world: World, v: Vessel): NerveState {
  const groups: Record<string, GroupNerve> = {};
  for (const g of billFor(v.cls).groups) if (NERVE_KINDS.includes(g.kind)) groups[g.id] = { nerve: 1, state: "holding", since: world.t };
  return { groups, shocks: [] };
}

/** A group's nerve now, from its losses, the ship's, its jolts, its fatigue and its lifts, against its temper. */
export function nerveNow(world: World, v: Vessel, id: string): number {
  const g = v.nerve?.groups[id];
  if (!g) return 1;
  const lift = (g.lifts ?? []).reduce((n, l) => n + (l.until === undefined || world.t < l.until ? l.amount : 0), 0);
  return Math.min(1, Math.max(0, 1 - wearOf(world, v, id) + lift));
}

/** What the fight has taken out of a group, unclamped: its strain over what it will bear, and the jolts not yet passed
 * off (K3's remedies halve its rise where an officer stands). 0 with no nerve aboard. */
export function wearOf(world: World, v: Vessel, id: string): number {
  const g = v.nerve?.groups[id];
  if (!g) return 0;
  const bill = billFor(v.cls), out = v.rulings?.out ?? {};
  const men = bill.groups.find((x) => x.id === id)?.men ?? 1;
  const own = Math.min(1, (out[id] ?? 0) / Math.max(1, men));
  const ship = Math.min(1, Object.values(out).reduce((n, x) => n + x, 0) / Math.max(1, v.cls.complement));
  const tired = v.sweeps?.tired?.[id] !== undefined && world.t < v.sweeps.tired[id]! ? FATIGUE : 0;
  // Disengaged a while, the losses weigh less and less (rest between fights, and in a lull of one).
  const quiet = v.felt ? world.t - v.felt.at - DISENGAGED_S : 0;
  const rested = Math.min(1, Math.max(0, quiet / RECOVER_S));
  const strain = (OWN_WEIGHT * own + SHIP_WEIGHT * ship) * (1 - rested) + tired;
  const temper = companyOf(v).groups[id] ?? { quality: 0, confidence: 0, belief: 0 };
  const jolt = (g.jolts ?? []).reduce((n, j) => n + j.amount * Math.max(0, 1 - (world.t - j.at) / JOLT_S), 0);
  return wearCurve(strain / breakShare(temper)) + jolt;
}

/**
 * The strain, as a share of what a group will bear, at which half its nerve is gone (ESTIMATE). Set so that it flags
 * (FLAGGING) at the same losses as when the wear ran straight to nothing at what it would bear (x = 0.55).
 */
export const HALF_WEAR = 0.45;

/**
 * How much of its nerve a group's strain has taken (strain over what it will bear in, 0 to 1 out): it saturates, so a
 * crew deep in its losses is badly shaken but never at nothing. Nerve measures fear, not the dead: a crew breaks at a
 * shock while it still has men (the coordinator's direction after ce's measure, 2026-12-19; morale-in-action.md).
 */
export function wearCurve(x: number): number {
  return x <= 0 ? 0 : x / (x + HALF_WEAR);
}

/** Her groups at quarters, with their nerve and state (K3's remedies and K4's striking read these); none with nerve off. */
export function groupsAtQuarters(world: World, v: Vessel): GroupAtQuarters[] {
  if (!v.nerve) return [];
  const bill = billFor(v.cls);
  return Object.entries(v.nerve.groups).map(([id, g]) => {
    const q = bill.groups.find((x) => x.id === id)!;
    return { id, kind: q.kind, men: q.men, nerve: nerveNow(world, v, id), state: g.state };
  });
}

/**
 * The share of her men at quarters in groups broken or breaking (K4: "have most of her groups broken?"), less the men a
 * guard at the hatches holds at their guns, who are standing (K3's hatches, `NerveState.guard`; the coordinator,
 * 2026-12-19). With no guard, as K2 and K4 were tuned: a broken group counts in full, its core with it.
 */
export function brokenShare(v: Vessel): number {
  if (!v.nerve) return 0;
  const bill = billFor(v.cls), held = (1 - CORE) * Math.min(1, Math.max(0, v.nerve.guard ?? 0));
  let all = 0, gone = 0;
  for (const [id, g] of Object.entries(v.nerve.groups)) {
    const men = bill.groups.find((x) => x.id === id)?.men ?? 0;
    all += men;
    if (g.state === "broken" || g.state === "breaking") gone += men * (1 - held);
  }
  return all ? gone / all : 0;
}

/**
 * Lift a group's nerve, or every group's ("all"), by `amount` (negative lowers), lapsing at `until` if given (K3's
 * remedies: an officer sent, a cheer, the colours declared). Felt at the next step. Nothing with nerve off.
 */
export function liftNerve(world: World, v: Vessel, group: string | "all", amount: number, until?: number): void {
  if (!v.nerve) return;
  for (const [id, g] of Object.entries(v.nerve.groups)) {
    if (group !== "all" && id !== group) continue;
    (g.lifts ??= []).push(until === undefined ? { amount } : { amount, until });
  }
}

/** A fight on deck is going on (boarding.ts): its parties feel its shocks, by the same odds, and these groups do not feel them twice. */
const handToHandNow = (world: World): boolean => !!world.handToHand && world.handToHand.guns === undefined && !world.handToHand.ended;

/**
 * A shock: each group it reaches (`groups`, or all) is jolted, and rolls by the ship's own dice whether it breaks, at
 * odds that rise as its nerve falls (shockOdds). A group that breaks jolts the rest. Nothing
 * with nerve off or the ship not at quarters. Returns the groups that broke.
 */
export function nerveShock(world: World, v: Vessel, kind: ShockKind, data: { groups?: string[]; by?: string; soften?: number } = {}): string[] {
  const n = v.nerve;
  if (!world.nerve || !n || handToHandNow(world)) return [];
  n.shocks.push(data.by ? { t: world.t, kind, by: data.by } : { t: world.t, kind });
  if (v.felt) v.felt.at = world.t;
  const rng = dice(world, v), broke: string[] = [];
  for (const [id, g] of Object.entries(n.groups)) {
    if (data.groups && !data.groups.includes(id)) continue;
    const nerve = nerveNow(world, v, id);
    (g.jolts ??= []).push({ amount: SHOCK_JOLT, at: world.t });
    if (g.state !== "holding" && g.state !== "flagging") continue;
    if (tooFewToBreak(v, id)) continue;
    if (rng.next() < groupShockOdds(world, v, id, kind, nerve) * (data.soften ?? 1)) { breakGroup(world, g); broke.push(id); }
  }
  for (const id of broke) for (const [other, g] of Object.entries(n.groups)) if (other !== id) (g.jolts ??= []).push({ amount: CONTAGION, at: world.t });
  return broke;
}

/**
 * The share of what wears a group, and of its odds of breaking at a shock, while an officer (or the captain) stands with
 * it (ESTIMATE: "say by half"; remedies.ts for the wear, T139 part 3 for the shock: the user's choice).
 */
export const OFFICER_SLOWS = 0.5;

/** A group's odds of breaking at a shock of `kind`: its nerve and temper, halved with an officer standing by it (T139, 3). */
export function groupShockOdds(world: World, v: Vessel, id: string, kind: ShockKind, nerve = nerveNow(world, v, id)): number {
  return shockOdds(kind, nerve, companyOf(v).groups[id] ?? PAR_TEMPER) * (v.nerve?.officerAt?.[id] ? OFFICER_SLOWS : 1);
}

/**
 * The odds that a shock breaks a group: SHOCK_ODDS, times how much less than an ordinary crew it can stand (an ordinary
 * crew's breakShare over its own), so a raw crew panics at a shock a seasoned one takes (the Spanish landmen at St
 * Vincent; morale-in-action.md), times its wear weighed lightly: FRESH_ODDS of the odds hold at full nerve, the rest
 * rise with (1 - nerve). So the shock is what breaks a crew, by its kind and the crew's temper, and the wear only
 * shades it (the coordinator's direction after ce's measure, 2026-12-19). ESTIMATES, not tuned to a figure.
 */
export function shockOdds(kind: ShockKind, nerve: number, temper: Temper): number {
  const fresh = FRESH_ODDS[kind];
  return Math.min(0.95, SHOCK_ODDS[kind] * (fresh + (1 - fresh) * (1 - nerve)) * (breakShare(PAR_TEMPER) / breakShare(temper)));
}

/** A gun crew with fewer than half its men left cannot work its gun (crewPace), and is not rolled for at a shock. */
function tooFewToBreak(v: Vessel, id: string): boolean {
  const g = billFor(v.cls).groups.find((x) => x.id === id);
  if (!g || g.kind !== "gun-crew") return false;
  return g.men - (v.rulings?.out?.[id] ?? 0) < Math.ceil(g.men / 2);
}

function breakGroup(world: World, g: GroupNerve): void {
  g.state = "breaking";
  g.since = world.t;
}

/** A change of state in a step, for the officers' words. */
interface Change { id: string; to: NerveStateName | "rallied" }

/**
 * Each step, with nerve on: every ship at quarters has her groups' nerve worn and their states moved; at the retreat
 * it ends. Our ship's changes are told by the first lieutenant.
 */
export function stepNerve(world: World): GameEvent[] {
  // Hand to hand, each party's nerve is the deck fight's (deck-fight.ts), and the people at the guns are the same people.
  if (!world.nerve || handToHandNow(world)) return [];
  const events: GameEvent[] = [];
  for (const v of world.ships) {
    // Ours, and any ship whose company has been set (K4 sets the French crews' from their draw): the rest as they were.
    if (v.cls.boat || (v !== world.ships[0] && !v.company)) continue;
    // When the fight last touched her: men struck (kept across the retreat, for her rest between fights).
    const out = Object.values(v.rulings?.out ?? {}).reduce((s, x) => s + x, 0);
    const felt = (v.felt ??= { out, at: world.t });
    if (out > felt.out) { felt.out = out; felt.at = world.t; }
    // A gun lately fired by any ship near her, hers included, keeps her engaged (T139 part 5).
    for (const x of world.ships) {
      const fired = x.guns?.lastFired;
      if (fired === undefined || fired <= felt.at || world.t - fired > DISENGAGED_S) continue;
      if (x === v || Maths.hypot(x.ship.x - v.ship.x, x.ship.y - v.ship.y) <= DISENGAGED_RANGE) felt.at = fired;
    }
    if (!atQuarters(world, v)) { delete v.nerve; continue; }
    const n = (v.nerve ??= begin(world, v));
    officersDown(world, v, n);
    victory(world, v, n);
    const changes: Change[] = [];
    for (const [id, g] of Object.entries(n.groups)) {
      // Lifts lapsed and jolts passed off are dropped.
      if (g.lifts) { g.lifts = g.lifts.filter((l) => l.until === undefined || world.t < l.until); if (!g.lifts.length) delete g.lifts; }
      if (g.jolts) { g.jolts = g.jolts.filter((j) => world.t - j.at < JOLT_S); if (!g.jolts.length) delete g.jolts; }
      const nerve = nerveNow(world, v, id), was = g.state;
      // K3's remedies may lower the bars (an officer with the group, men turned back at the hatches).
      const steady = g.steadyAt ?? STEADY, flags = g.steadyAt === undefined ? FLAGGING : g.steadyAt - (STEADY - FLAGGING), rally = g.rallyAt ?? RALLY;
      if (was === "holding" && nerve < flags) move(world, g, "flagging");
      else if (was === "flagging" && nerve >= steady) move(world, g, "holding");
      else if (was === "breaking" && nerve >= rally) move(world, g, "flagging");
      else if (was === "breaking" && world.t - g.since >= BREAKING_S) move(world, g, "broken");
      else if (was === "broken" && nerve >= rally) move(world, g, "flagging");
      // Told against what was last told, so a group a shock broke between steps is told too.
      const before = g.told ?? "holding";
      if (g.state !== before) {
        changes.push({ id, to: (before === "breaking" || before === "broken") && (g.state === "flagging" || g.state === "holding") ? "rallied" : g.state });
        if (g.state === "holding") delete g.told; else g.told = g.state;
      }
      // Ours broken: remembered for the court if she is lost (T139 part 1), each group once.
      if (v === world.ships[0] && g.state === "broken" && !world.ran?.some((r) => r.group === id)) (world.ran ??= []).push({ group: id, where: whereOf(v, [id]), t: world.t });
      const work = workShare(g, world.t, n.guard ?? 0);
      if (work < 1) g.work = work; else delete g.work;
    }
    if (v === world.ships[0] && changes.length) events.push(...told(world, v, changes));
  }
  return events;
}

/**
 * An enemy newly beaten (ruled beaten, or struck): every group lifted by VICTORY_LIFT, and the broken and breaking
 * rallied to flagging (told as "coming back up"). For ours, any other ship; for another ship, ours. Those already beaten
 * when she went to quarters do not count.
 */
function victory(world: World, v: Vessel, n: NerveState): void {
  const us = world.ships[0]!;
  const beaten = world.ships.filter((x) => x !== v && !x.cls.boat && (v === us || x === us) && x.rulings?.beaten).map((x) => x.id);
  if (!n.beaten) { n.beaten = beaten; return; }
  const fresh = beaten.filter((id) => !n.beaten!.includes(id));
  if (!fresh.length) return;
  n.beaten.push(...fresh);
  liftNerve(world, v, "all", VICTORY_LIFT * fresh.length);
  for (const g of Object.values(n.groups)) if (g.state === "broken" || g.state === "breaking") move(world, g, "flagging");
}

function move(world: World, g: GroupNerve, to: NerveStateName): void {
  g.state = to;
  g.since = world.t;
}

/** Most of her officers struck down: a shock, once. */
function officersDown(world: World, v: Vessel, n: NerveState): void {
  if (n.shocks.some((s) => s.kind === "officers-down")) return;
  const men = billFor(v.cls).groups.find((g) => g.kind === "officers")?.men ?? 0;
  if (men && (v.rulings?.out.officers ?? 0) / men >= OFFICERS_DOWN) nerveShock(world, v, "officers-down");
}

/**
 * The enemy's boarders coming aboard her (press.ts calls it, once for each boarding vessel): a shock to every group,
 * the commonest sign of a crew giving way in the record ("a rush below when the enemy came aboard": the *Chesapeake*,
 * the *Carnation*; morale-in-action.md, section 6).
 */
export function boardedShock(world: World, v: Vessel, by: string): void {
  if (!v.nerve || v.nerve.shocks.some((s) => s.kind === "boarded" && s.by === by)) return;
  nerveShock(world, v, "boarded", { by });
}

/** Most of her people at quarters broken (BOARD_REFUSED_AT of her men): boarders ordered away do not stir. */
export const BOARD_REFUSED_AT = 0.5;

/**
 * Boarders ordered away (grapnels.ts calls it): a shock to every group, and false if most of her people have broken and
 * none will follow ("They'll not board, sir"). True with nerve off.
 */
export function boardOrdered(world: World, v: Vessel): boolean {
  if (!world.nerve || !v.nerve) return true;
  nerveShock(world, v, "board-ordered");
  return brokenShare(v) < BOARD_REFUSED_AT;
}

/**
 * A gun dismounted with men struck about it: a shock to its own crew (rulings.ts calls it). The shock that comes with a
 * long fight, as a raking shot comes with a bad position: a crew that has seen its gun overturned and its mates struck.
 */
export function gunStruckShock(world: World, v: Vessel, guns: string[]): void {
  if (!v.nerve) return;
  const bill = billFor(v.cls), crews = [...new Set(guns.map((g) => bill.crewOf[g]).filter((c): c is string => !!c && !!v.nerve!.groups[c]))];
  if (crews.length) nerveShock(world, v, "gun-struck", { groups: crews });
}

/**
 * A raking shot that struck men: a shock to the guns at the end it came in at, the after guns and the quarterdeck's from
 * astern, the forward guns and the forecastle's from ahead (rulings.ts calls it).
 */
export function rakedShock(world: World, v: Vessel, from: "astern" | "ahead"): void {
  if (!v.nerve) return;
  const ids = Object.keys(v.nerve.groups).filter((id) => {
    if (!id.includes("-")) return false;
    const where = whereOf(v, [id]);
    return from === "astern" ? where === "the after guns" || where === "the quarterdeck guns" : where === "the forward guns" || where === "the forecastle guns";
  });
  if (ids.length) nerveShock(world, v, "raked", { groups: ids });
}

/** The changes told, one event for each state reached, naming the groups (NerveChanged; text.ts words them). */
function told(world: World, v: Vessel, changes: Change[]): GameEvent[] {
  const by = new Map<Change["to"], string[]>();
  for (const c of changes) by.set(c.to, [...(by.get(c.to) ?? []), c.id]);
  const out: GameEvent[] = [], said = (v.nerve!.said ??= {});
  for (const [to, ids] of by) {
    if (to === "holding") continue;
    const places = placesOf(v, ids), before = said[to] ?? [];
    // A place rallied may be told flagging or breaking afresh; a place told flagging is not told so again; a place told
    // breaking or broken before is "more men".
    if (to === "rallied") for (const k of Object.keys(said)) said[k] = said[k]!.filter((p) => !places.includes(p));
    // The marines' flagging does nothing (they serve no guns, work no braces): told only when they give way.
    const shown = to === "flagging" ? places.filter((p) => !before.includes(p) && p !== "the marines") : places;
    if (!shown.length) continue;
    const again = to !== "rallied" && to !== "flagging" && shown.every((p) => before.includes(p));
    if (to !== "rallied") said[to] = [...new Set([...before, ...places])];
    const significance = to === "flagging" || to === "rallied" ? 2 : 3;
    out.push({ t: world.t, type: "NerveChanged", significance, data: { state: to, groups: ids, where: joinPlaces(shown), places: shown, again, most: brokenShare(v) >= 0.5 } });
  }
  return out;
}

/**
 * Where the groups are, as an officer names them: "the after guns", "the forecastle guns", "the sail trimmers", "the
 * marines". Gun crews by their deck, and on the upper deck by thirds from forward.
 */
export function whereOf(v: Vessel, ids: string[]): string {
  return joinPlaces(placesOf(v, ids));
}

/** "the forward guns, the marines and the sail trimmers". */
export function joinPlaces(list: string[]): string {
  return list.length <= 1 ? (list[0] ?? "the people") : `${list.slice(0, -1).join(", ")} and ${list.at(-1)}`;
}

/** Each place the groups are at, once, in the order they are first named (whereOf joins them). */
export function placesOf(v: Vessel, ids: string[]): string[] {
  const bill = billFor(v.cls);
  const upper = bill.groups.filter((g) => g.kind === "gun-crew" && g.id.startsWith("upper-")).length;
  const names = new Set<string>();
  for (const id of ids) {
    if (id === "sail-trimmers") { names.add("the sail trimmers"); continue; }
    if (id === "marines") { names.add("the marines"); continue; }
    const [deck, num] = id.split("-");
    if (deck === "quarterdeck") names.add("the quarterdeck guns");
    else if (deck === "forecastle") names.add("the forecastle guns");
    else {
      const k = Number(num), third = upper ? (k - 1) / upper : 0;
      names.add(third < 1 / 3 ? "the forward guns" : third < 2 / 3 ? "the guns in the waist" : "the after guns");
    }
  }
  return [...names];
}

