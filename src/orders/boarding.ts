/**
 * A ship fast alongside, and the people going across (docs/design/boarding-while-fighting.md, B1): the fight on deck (deck-fight.ts) set in the world, with
 * what the captain may order and what is seen and heard of it from his own quarterdeck. Its level alone (`World.handToHand`).
 *
 * What stands in for later steps: the ships are fast when it begins, and are held as they lie until the lashings go (B2 and B3 give them bodies); neither
 * ship's guns fire but by this module, for the sides are touching.
 *
 * Mr Lisle, the second lieutenant, leads the first party; the boatswain the second. The captain leads neither (question 1 is the user's): `LEADS` is where he would be put.
 */
import * as Maths from "../core/maths.ts";
import { Rng, type RngState } from "../core/rng.ts";
import { PAR_TEMPER, type Temper } from "../crew/company.ts";
import {
  across, aloft, callDown, contested, createFight, EMPTY, hold, join, lash, menIn, nerveOf, ownLoss, partyBy, PART, recall, send, sideIn, standing, stepFight, TOPS, waysTo,
  type DeckFight, type FightEvent, type Party, type Place, type Side, type Spot, type Way,
} from "./deck-fight.ts";
import {
  drawPlan, followers, SECOND_S, FOLLOWS_S, gathersAt, planned, standsStill, STILL_S, stepAttack, THEIR_BOARDERS, THEIR_SOLDIERS, type HerAttack,
} from "./her-boarders.ts";
import { BEATEN_MEN, menOut } from "./rulings.ts";
import { MOST_MEN, RESOLVE } from "./strike.ts";
import { GUNS_AT, gunsEnd, toTheGuns } from "./boarding-guns.ts";
import { cutHer, holdHer, makeFast, stepRopes, type Ropes } from "./boarding-ropes.ts";
import { woundCaptain } from "./wounded.ts";
import { lieutenantFights, mindsOf, passTheFirst, stepLayingOn, type OpenFight } from "./laying-on.ts";
import { gapBetween } from "./solids.ts";
import { countThem, joinTheFight, placeSoldiers, SOLDIERS, tallySoldiers, THEIR_TROOPS } from "./soldiers.ts";
import type { GameEvent } from "./types.ts";
import { ours, seedFor, type Vessel, type World } from "./world.ts";

export type Band = "first" | "second";
export const LEADS: Readonly<Record<Band, string>> = { first: "Mr Lisle", second: "Mr Coombe" };

/** From the word to the men standing armed in the waist (s; ESTIMATE: they were told off by the quarter bill, and warned). */
export const MUSTER_S = 60;
/** A careful captain calls his people from the guns so long (s) after he sees our boarders formed; they go back so long after there is nothing to see. */
export const HE_CALLS_S = 40, HE_SENDS_BACK_S = 60;
/** Having seen us come, he has them at the rail so soon (s) after we touch, and keeps them there so long though nobody comes. ESTIMATES. */
const AT_ONCE_S = 10, WAITED_S = 120;
/** Men taken from each gun's crew for the first party (Smyth, and Douglas), and the sail trimmers who go with them; the second party is of trimmers. */
export const FROM_THE_GUNS = 18, TRIMMERS_FIRST = 18, SECOND = 28;
/** News of her far end comes by a runner or by shouting, so long after (s). */
export const RUNNER_S = 15;
/** A party back from a rush and left standing so long (s) lies down. */
export const IDLE_S = 45;
/** Gunners back at their guns so long (s) after the last enemy has gone from among them. */
export const BACK_TO_GUNS_S = 30;
/** Nothing told for so long (s), the first lieutenant says how it stands. */
export const LULL_S = 120;
/** Clear of each other, she opens at this (m/s) till she is so far off. */
export const OPENS = 0.35, CLEAR = 60;

export interface HandToHand {
  /** The ship alongside. */
  enemy: string;
  fight: DeckFight;
  dice: RngState;
  /** Where she lies from us (our body axes, m), and her head from ours. */
  lies: { x: number; y: number; dh: number };
  /** Sail trimmers at their stations still, who may be called. */
  trimmers: number;
  band: Partial<Record<Band, { ready: number; up?: true }>>;
  /** Her captain calls his people from their guns when he sees boarders. */
  careful: boolean;
  sees?: number;
  hides?: number;
  called?: true;
  /** Told once. */
  told: Record<string, number>;
  /** News on its way to the quarterdeck. */
  /** What he last advised in a lull, so that he does not say it all again. */
  mind?: Counsel;
  /** She boards us (B2): what her captain has in hand. In B1 it is begun when he follows a beaten rush of ours. */
  attack?: HerAttack;
  /** She boards us, and the ships lie the other way about. */
  repels?: true;
  /** Not yet touching: seconds to go, and from where she comes. */
  closes?: { left: number; whole: number; from: { x: number; y: number }; look: boolean };
  /** When he sends his people after a beaten rush of ours (s of the fight). */
  follows?: number;
  /** Where on our own deck each party is to stand. */
  posts?: Partial<Record<Band, Place>>;
  news: { at: number; data: Record<string, unknown>; significance: 1 | 2 | 3 }[];
  /** How far off his guess of her numbers is: one draw for the fight. */
  guess: number;
  /** The boarders are being made up again: which party, when it is done, and who will lead. */
  rallies?: { id: Band; ready: number; leader: string };
  /** Held by real ropes, the ships free to move (boarding-ropes.ts). Absent, she is held as she lies and her lashings are the fight's own dice. */
  ropes?: Ropes;
  /** The ships are apart and at the great guns, since when. */
  guns?: number;
 /** It began at the guns, and may go back to them and come alongside again (laying-on.ts). */
  open?: OpenFight;
  ended?: { how: "carried" | "struck" | "parted" | "lost"; t: number };
}

/** The three ways across, as she lies in the level: she ran in on the enemy's larboard quarter and swung alongside, a third of a length astern of her. */
export const WAYS: readonly Way[] = [
  { id: "gangway", name: "the gangway", ours: "waist", hers: "quarterdeck", perMin: 25 },
  { id: "chains", name: "the fore chains", ours: "forecastle", hers: "waist", perMin: 10 },
  { id: "bowsprit", name: "the bowsprit", ours: "forecastle", hers: "forecastle", perMin: 8 },
];

/** The same, she lying as we lay: a third of a length astern of us on the larboard side (B2). */
export const HER_WAYS: readonly Way[] = [
  { id: "gangway", name: "the gangway", ours: "quarterdeck", hers: "waist", perMin: 25 },
  { id: "chains", name: "the fore chains", ours: "waist", hers: "forecastle", perMin: 10 },
  { id: "bowsprit", name: "the bowsprit", ours: "forecastle", hers: "forecastle", perMin: 8 },
];
/** She is so long (s) coming alongside; where they stand is seen at this; and with grape held for her our guns fire so soon after she touches, or else so late. */
export const CLOSES_S = 150, SEEN_S = 90, HELD_S = 5, UNHELD_S = 40;
/** Her people told off to board, of 150. */
const HER_BOARDERS = 45;

export interface BoardingSetup {
  /** She boards us: the ships the other way about, and she is not alongside yet. */
  repels?: true;
  enemy: string;
  /** Our people: at quarters, and down already. */
  ours: { company: number; down: number; temper?: Temper; beam: number };
  hers: { company: number; down: number; temper: Temper; beam: number; soldiers: number };
  careful: boolean;
  lies: HandToHand["lies"];
  /** The ways across, if she lies otherwise than in the two levels. */
  ways?: readonly Way[];
}

/** So many at the most, and never more than half her soldiers. */
const IN_HER_TOPS = 6;
/** Everybody at his station, the ships fast. */
export function beginBoarding(world: World, s: BoardingSetup): HandToHand {
  const rng = new Rng(seedFor(world.rng, "deck-fight")), temper = s.ours.temper ?? PAR_TEMPER, left = 1 - s.ours.down / s.ours.company;
  const gunners = Math.round(37 * left), marines = Math.round(18 * left), aft = Math.round(14 * left), fit = s.hers.company - s.hers.down;
  const soldiers = Math.round(s.hers.soldiers * (fit / s.hers.company)), rest = fit - soldiers;
  const q = Math.round(rest * 0.25), f = Math.round(rest * 0.25), w = rest - q - f;
  const mine = (id: string, name: string, men: number, place: Place, more: Partial<Party> = {}) => ({ id, side: "ours" as const, name, men, arms: "cutlass" as const, temper, at: { deck: "ours" as const, place }, ...more });
  const his = (id: string, men: number, place: Place, more: Partial<Party> = {}) => ({ id, side: "hers" as const, name: id, men, arms: "tools" as const, temper: s.hers.temper, at: { deck: "hers" as const, place }, muskets: Math.round(men * 0.15), ...more });
  const fight = createFight({
    decks: { ours: { beam: s.ours.beam, company: s.ours.company, before: s.ours.down, captain: false }, hers: { beam: s.hers.beam, company: s.hers.company, before: s.hers.down, captainName: "their captain" } },
    ways: WAYS.map((x) => ({ ...x })),
    parties: [
      mine("guns", "the guns' crews", gunners, "waist", { arms: "tools", guns: true }), mine("marines", "the marines", marines, "quarterdeck", { arms: "bayonet", muskets: marines }), mine("aft", "the quarterdeck", aft, "quarterdeck"),
      his("their officers and afterguard", q, "quarterdeck", { arms: "cutlass", leader: { name: "their lieutenant", up: true } }), his("their soldiers", soldiers, "quarterdeck", { arms: "bayonet", muskets: soldiers }),
      his("their guns' crews", w, "waist", { guns: true }), his("their forecastle men", f, "forecastle", { guns: true }),
    ],
    guns: [
      { id: "ours-waist", side: "ours", at: "waist", bears: { deck: "hers", place: "quarterdeck" }, party: "guns", need: 6, ready: 20, full: gunners },
      { id: "ours-fore", side: "ours", at: "forecastle", bears: { deck: "hers", place: "waist" }, party: "guns", need: 6, ready: 20, full: gunners },
      // Hers: the after guns on our waist, the midships guns on our forecastle.
      { id: "hers-aft", side: "hers", at: "waist", bears: { deck: "ours", place: "waist" }, party: "their guns' crews", need: 10, ready: 60, full: w },
      { id: "hers-fore", side: "hers", at: "waist", bears: { deck: "ours", place: "forecastle" }, party: "their guns' crews", need: 10, ready: 90, full: w },
    ],
  });
  const b: HandToHand = { enemy: s.enemy, fight, dice: rng.getState(), lies: { ...s.lies }, trimmers: Math.round(52 * left), band: {}, careful: s.careful, told: {}, news: [], guess: 0.8 + 0.4 * rng.next() };
  fight.onward = true;
  // What he will bear with nobody aboard him is what he will bear at the guns.
  fight.bears = { hers: Math.min(MOST_MEN, BEATEN_MEN * RESOLVE[s.careful ? "careful" : "eager"]) };
  if (s.repels) sheBoards(b, s, rng); else if (s.ways) laidOut(fight, s.ways);
  // Her soldiers in her tops from the first, if he is a careful man (B5).
  const soldiery = partyBy(fight, s.repels ? THEIR_SOLDIERS : "their soldiers");
  const up = s.careful && soldiery ? Math.min(IN_HER_TOPS, Math.floor(soldiery.men * TOPS.share)) : 0;
  if (up) { soldiery!.men -= up; soldiery!.began -= up; soldiery!.muskets -= up; fight.tops = { hers: { men: up, from: soldiery!.id } }; }
  b.dice = rng.getState();
  soldiersToo(world, b);
  return b;
}

/** Soldiers carried in either ship (B8): those on deck are where the widest way comes aboard, and hers go after her boarders when it is she who boards. */
function soldiersToo(world: World, b: HandToHand): void {
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy);
  if (!v || (!me.soldiers && !v.soldiers)) return;
  countThem(world, b.fight, { ours: me, hers: v });
  comeUp(world, b, me, v);
  const first = b.attack?.waves[0];
  if (v.soldiers && first && b.repels) b.attack!.waves.push({ party: THEIR_TROOPS, to: first.to, at: b.attack!.waves.at(-1)!.at + SECOND_S.together });
}
/** Those who are on deck by now join it. */
function comeUp(world: World, b: HandToHand, me: Vessel, v: Vessel): boolean {
  const w = b.fight.ways[0]!;
  const mine = joinTheFight(world, b.fight, me, "ours", { deck: "ours", place: w.ours });
  if (mine && b.told.lie) mine.lying = true;
  joinTheFight(world, b.fight, v, "hers", { deck: "hers", place: w.hers });
  return !!mine;
}

/** The ways across as she lies, and each ship's guns laid on what is before them: those in the waist at the first way, those further forward at the next. */
function laidOut(f: DeckFight, ways: readonly Way[]): void {
  f.ways = ways.map((x) => ({ ...x }));
  const [first, next] = [ways[0]!, ways[1] ?? ways[0]!];
  f.guns.forEach((g) => { const w = /-(?:waist|aft)$/.test(g.id) ? first : next; g.bears = g.side === "ours" ? { deck: "hers", place: w.hers } : { deck: "ours", place: w.ours }; });
}

/** Her decks and ours laid out for her attack: her boarders and soldiers where they gather, her guns and ours by how she will lie. */
function sheBoards(b: HandToHand, s: BoardingSetup, rng: Rng): void {
  const f = b.fight, plan = drawPlan(rng) as "together" | "two-ends" | "forward", fit = s.hers.company - s.hers.down, share = fit / s.hers.company;
  f.lashedAt = { fore: "forecastle", after: "waist" };
  f.cuts = "not";
  b.repels = true;
  const ways = s.ways ?? HER_WAYS;
  f.ways = ways.map((x) => ({ ...x }));
  b.attack = planned(plan, 0, f);
  b.closes = { left: CLOSES_S, whole: CLOSES_S, from: { x: -70, y: -55 }, look: rng.next() >= 1 / 6 };
  const soldiers = Math.round(s.hers.soldiers * share), boarders = Math.round(HER_BOARDERS * share * (s.hers.company / 150)), rest = fit - soldiers - boarders, aft = Math.round(rest * 0.25), fore = Math.round(rest * 0.15);
  const [one, two] = [gathersAt(f, b.attack.waves[0]!.to), gathersAt(f, b.attack.waves[1]!.to)];
  f.parties = f.parties.filter((p) => p.side === "ours");
  const his = (id: string, men: number, place: Place, more: Partial<Party> = {}): Party => ({
    id, side: "hers", name: id, men, began: men, lost: 1 - share, arms: "tools", temper: s.hers.temper, at: { deck: "hers", place }, muskets: Math.round(men * 0.15), loaded: true, task: { kind: "hold" }, jolts: 0, tired: 0, ...more,
  });
  f.parties.push(
    his(THEIR_BOARDERS, boarders, one, { arms: "cutlass", muskets: Math.round(boarders / 4), leader: { name: "their second captain", up: true } }), his(THEIR_SOLDIERS, soldiers, two, { arms: "bayonet", muskets: soldiers, leader: { name: "their sergeant", up: true } }),
    his("their officers and afterguard", aft, "quarterdeck", { arms: "cutlass" }), his("their guns' crews", rest - aft - fore, "waist", { guns: true }), his("their forecastle men", fore, "forecastle", { guns: true }),
  );
  const ours = partyBy(f, "guns")!.men, hers = rest - aft - fore;
  f.guns = [
    { id: "ours-waist", side: "ours", at: "waist", bears: { deck: "hers", place: "waist" }, party: "guns", need: 6, ready: UNHELD_S, full: ours },
    { id: "ours-fore", side: "ours", at: "forecastle", bears: { deck: "hers", place: "forecastle" }, party: "guns", need: 6, ready: UNHELD_S, full: ours },
    // Hers have grape in them, and are fired as she touches.
    { id: "hers-waist", side: "hers", at: "waist", bears: { deck: "ours", place: "quarterdeck" }, party: "their guns' crews", need: 10, ready: 3, full: hers },
    { id: "hers-fore", side: "hers", at: "waist", bears: { deck: "ours", place: "waist" }, party: "their guns' crews", need: 10, ready: 6, full: hers },
  ];
  laidOut(f, ways);
}

/** Our people across, by party. */
export const overThere = (f: DeckFight): number => f.parties.reduce((n, p) => n + (p.side === "ours" ? across(p) : 0), 0);

export const bandOf = (b: HandToHand, id: Band): Party | undefined => partyBy(b.fight, id);

/** Whether a party of ours can be sent now, or why not. */
export type SendAnswer = { ok: true; band: Band; to: Place; calls?: true; from: Place; by: string } | { ok: false; why: "no-ship" | "none-left" | "over" | "gone" | "apart" | "broken" | "closes"; band: Band };

export function bandState(b: HandToHand, id: Band): "stations" | "coming" | "ready" | "over" | "back" | "gone" {
  const p = bandOf(b, id);
  if (!p) return b.band[id] ? "coming" : "stations";
  if (p.gone) return "gone";
  if (across(p) > 0 || p.crossing) return "over";
  return p.task.kind === "take" || p.task.kind === "home" ? "over" : p.men < p.began ? "back" : "ready";
}

/** "Stand by to board": the first party called from its stations, or the second. Null when there is nobody to call. */
export function callBand(world: World, id: Band): "called" | "coming" | "ready" | "none" {
  const b = world.handToHand;
  if (!b) return "none";
  if (bandOf(b, id)) return bandOf(b, id)!.gone ? "none" : "ready";
  if (b.band[id]) return "coming";
  if (b.trimmers < 6) return "none";
  b.band[id] = { ready: world.t + MUSTER_S };
  return "called";
}

/** Whether they are at it hand to hand, or fast to each other: not before, and not once they are back at the guns. */
export const fighting = (world: World): boolean => !!world.handToHand && !world.handToHand.ended && world.handToHand.guns === undefined;

/** Of our people who fell in her and lie there, those who are alive: about two in three. */
export const hurtThere = (b: HandToHand): number => Math.round(b.fight.parties.reduce((n, p) => n + (p.side === "ours" ? p.fallen ?? 0 : 0), 0) * (2 / 3));

export type RallyAnswer = { how: "rallies"; leader: string; men: number } | { how: "calls" | "coming" | "over" | "nobody" | "broken" | "whole" };
/** "Rally the boarders": those who are home, of both parties, made up from the hands that are left to what the first party was, with somebody to lead them. */
export function rally(world: World): RallyAnswer {
  const b = world.handToHand!, f = b.fight, home = (["first", "second"] as const).filter((id) => { const p = bandOf(b, id); return p && !p.gone && !p.crossing && !across(p); });
  if (b.rallies) return { how: "coming" };
  if (!bandOf(b, "first") && !bandOf(b, "second")) { const c = callBand(world, "first"); return { how: c === "called" ? "calls" : c === "coming" ? "coming" : "nobody" }; }
  if (!home.length) return { how: (["first", "second"] as const).some((id) => bandState(b, id) === "over") ? "over" : "nobody" };
  if (home.some((id) => bandOf(b, id)!.broken)) return { how: "broken" };
  const men = home.reduce((n, id) => n + bandOf(b, id)!.men, 0), spare = spareHands(b), up = home.map((id) => bandOf(b, id)!.leader).find((l) => l?.up);
  if (men >= FULL && up) return { how: "whole" };
  if (men + spare < 6) return { how: "nobody" };
  // The boatswain, if he has not been across; and then whoever comes next.
  const leader = up?.name ?? (bandOf(b, "second") || b.band.second ? "a master's mate" : LEADS.second);
  b.rallies = { id: home[0]!, ready: world.t + MUSTER_S, leader };
  return { how: "rallies", leader, men: Math.min(FULL, men + spare) };
}
/** Who leads a party now: whoever has been put at its head, or the officer whose party it is. */
/** Who takes a party when it is called: its own officer, or the next to come if he fell the last time the ships were fast. */
const headBy = (b: HandToHand, id: Band): string => (b.open?.down?.[id] ? "a master's mate" : LEADS[id]);
export const leadOf = (b: HandToHand, id: Band): string => (bandOf(b, id)?.leader?.name ?? headBy(b, id)).replace(/^a /, "the ");
/** What a party is made up to. */
export const FULL = FROM_THE_GUNS + TRIMMERS_FIRST;
/** Hands who may be had yet: the trimmers, and half of what is at the guns. */
const spareHands = (b: HandToHand): number => b.trimmers + Math.floor((partyBy(b.fight, "guns")?.men ?? 0) / 2);

/** A minute later, those of them who have not been sent over meanwhile. */
function rallied(b: HandToHand, t: number, tell: Tell): void {
  const r = b.rallies!, f = b.fight, p = bandOf(b, r.id);
  if (t < r.ready) return;
  delete b.rallies;
  if (!p || p.gone || p.crossing || across(p) || p.broken) return;
  const q = bandOf(b, r.id === "first" ? "second" : "first");
  if (q && !q.gone && !q.crossing && !across(q) && !q.broken && p.men < FULL) {
    p.jolts = (p.jolts * p.men + q.jolts * q.men) / Math.max(1, p.men + q.men); p.tired = (p.tired * p.men + q.tired * q.men) / Math.max(1, p.men + q.men);
    join(p, q.men, ownLoss(q)); p.muskets += q.muskets; p.fallen = (p.fallen ?? 0) + (q.fallen ?? 0); q.fallen = 0; q.men = 0; q.gone = "home";
  }
  const guns = partyBy(f, "guns"), trims = Math.min(b.trimmers, Math.max(0, FULL - p.men)), more = Math.min(Math.floor((guns?.men ?? 0) / 2), Math.max(0, FULL - p.men - trims)), old = p.men;
  b.trimmers -= trims;
  if (guns && more) { guns.men -= more; guns.began -= more; }
  join(p, trims + more, f.decks.ours.before / Math.max(1, f.decks.ours.company));
  // The new men have not been across: the others are as tired and as shaken as they were.
  p.jolts *= old / Math.max(1, p.men); p.tired *= old / Math.max(1, p.men);
  p.leader = { name: r.leader, up: true };
  tell({ what: "rallied", band: r.id, men: p.men, leader: r.leader, guns: guns?.men ?? 0 }, 2, true);
}

/** The men of a party come up: taken from the guns and the trimmers, and formed in the waist. */
function forms(b: HandToHand, id: Band): Party {
  const f = b.fight, guns = partyBy(f, "guns"), fromGuns = id === "first" && guns && !guns.gone ? Math.min(FROM_THE_GUNS, Math.floor(guns.men / 2)) : 0, trims = Math.min(id === "first" ? TRIMMERS_FIRST : SECOND, b.trimmers);
  if (fromGuns) { guns!.men -= fromGuns; guns!.began -= fromGuns; }
  b.trimmers -= trims;
  const men = fromGuns + trims, p: Party = {
    id, side: "ours", name: `${headBy(b, id)}'s party`, men, began: men, lost: f.decks.ours.before / Math.max(1, f.decks.ours.company), arms: "cutlass", muskets: Math.round(men / 4), loaded: true, temper: partyBy(f, "guns")?.temper ?? PAR_TEMPER,
    at: { deck: "ours", place: "waist" }, task: { kind: "hold" }, leader: { name: headBy(b, id), up: true }, jolts: 0, tired: 0,
  };
  f.parties.push(p);
  return p;
}

/** The part of her at the end of the widest way over: her quarterdeck, as she lies in the first level. */
export const widest = (b: HandToHand): Place => b.fight.ways[0]!.hers;
/** Where they go over to: the place named, or where the gangway meets her; and where no way leads, the place beside it, from which they go on. */
function overTo(b: HandToHand | null | undefined, at?: Place): Place {
  const first = b ? widest(b) : "quarterdeck", to = at ?? first;
  return b && !waysTo(b.fight, { deck: "hers", place: to }).length ? first : to;
}

/** "Boarders away": a party goes over, by the way to the place named. Not yet called, it is called, and goes as soon as it is formed. */
export function sendBand(world: World, id: Band, at?: Place): SendAnswer {
  const b = world.handToHand, to = overTo(b, at);
  if (!b || b.ended) return { ok: false, why: "no-ship", band: id };
  if (b.closes) return { ok: false, why: "closes", band: id };
  if (b.fight.apart || b.fight.parting !== undefined) return { ok: false, why: "apart", band: id };
  const p = bandOf(b, id), way = waysTo(b.fight, { deck: "hers", place: to })[0]!;
  if (!p) {
    if (callBand(world, id) === "none") return { ok: false, why: "none-left", band: id };
    b.band[id]!.up = true;
    b.told[`to:${id}`] = PLACE_NO[to];
    return { ok: true, band: id, to, from: way.ours, by: way.id, calls: true };
  }
  if (p.gone) return { ok: false, why: "gone", band: id };
  if (p.broken) return { ok: false, why: "broken", band: id };
  if (!p.leader?.up) p.leader = { name: "a master's mate", up: true };
  if (across(p) === p.men && !p.crossing) { send(p, { deck: "hers", place: to }, { on: true }); return { ok: true, band: id, to, from: way.ours, by: way.id }; }
  if (p.crossing) return { ok: false, why: "over", band: id };
  p.lying = false;
  send(p, { deck: "hers", place: to }, { on: true });
  return { ok: true, band: id, to, from: way.ours, by: way.id };
}

const PLACE_NO: Record<Place, number> = { forecastle: 0, waist: 1, quarterdeck: 2 };
const NO_PLACE: readonly Place[] = ["forecastle", "waist", "quarterdeck"];

export type PostAnswer = "going" | "calls" | "there" | "over" | "gone" | "broken";
/** "Repel boarders", "marines to the waist": a party of ours sent to a place on our own deck, to stand there and fight whoever comes. Not yet called, it is called. */
export function post(world: World, who: Band | "marines" | "soldiers", at: Place): PostAnswer {
  const b = world.handToHand!, p = partyBy(b.fight, who), s: Spot = { deck: "ours", place: at };
  if (!p) {
    if (who === "marines" || who === "soldiers") return "gone";
    const c = callBand(world, who);
    if (c === "none") return "gone";
    (b.posts ??= {})[who] = at;
    delete b.band[who]!.up;
    return "calls";
  }
  if (p.gone) return "gone";
  if (p.broken) return "broken";
  if (p.crossing || across(p)) return "over";
  if (p.at.place === at && !p.moving) { hold(p); return "there"; }
  if (b.closes) { p.at = s; hold(p); } else send(p, s);
  return "going";
}

/** Our people to be had for a place on our own deck: those who stand elsewhere and are not at work, then those not called. */
export function toSend(b: HandToHand, at: Place): (Band | "marines" | "soldiers")[] {
  return (["soldiers", "first", "second", "marines"] as const).filter((id) => {
    const p = partyBy(b.fight, id);
    if (id === "soldiers" && !p) return false;
    return p ? !p.gone && !p.broken && !p.crossing && !across(p) && p.at.place !== at && !contested(b.fight, p.at) : id !== "marines" && id !== "soldiers" && !b.band[id] && b.trimmers >= 6;
  });
}

/** "Strike": asked once, and then it is done. */
export function strikeToHer(world: World): "asks" | "struck" {
  const b = world.handToHand!;
  if (b.told.strike === undefined) { b.told.strike = world.t; return "asks"; }
  b.fight.over = { how: "struck", side: "ours" };
  return "struck";
}

/** The soldiers sent over (B8): after whoever was sent before them, if it is by the same way. */
export const sendSoldiers = (world: World, at?: Place): SendAnswer => sendMarines(world, at, SOLDIERS);

/** The marines sent over after the boarders, or held to their muskets. */
export function sendMarines(world: World, at?: Place, who = "marines"): SendAnswer {
  const b = world.handToHand, to = overTo(b, at), p = b && partyBy(b.fight, who);
  if (!b || b.ended || !p) return { ok: false, why: "no-ship", band: "first" };
  if (b.closes) return { ok: false, why: "closes", band: "first" };
  if (b.fight.apart || b.fight.parting !== undefined) return { ok: false, why: "apart", band: "first" };
  if (p.gone) return { ok: false, why: "gone", band: "first" };
  if (p.crossing || across(p)) return { ok: false, why: "over", band: "first" };
  if (p.broken) return { ok: false, why: "broken", band: "first" };
  send(p, { deck: "hers", place: to }, { on: true });
  return { ok: true, band: "first", to, from: "waist", by: waysTo(b.fight, { deck: "hers", place: to })[0]!.id };
}

/** Lie down behind the bulwark, or stand up. Those over there do neither. Returns how many it was said to. */
export function lieDown(world: World, down: boolean): number {
  const b = world.handToHand;
  if (!b) return 0;
  const who = b.fight.parties.filter((p) => p.side === "ours" && !p.gone && !p.guns && p.at.deck === "ours" && !p.crossing && (p.id === "first" || p.id === "second" || p.id === SOLDIERS));
  for (const p of who) p.lying = down;
  b.told.lie = down ? 1 : 0;
  return who.reduce((n, p) => n + p.men, 0);
}

/** "Hold what you have": those across go no further. */
export function holdOn(world: World): number {
  const b = world.handToHand;
  let n = 0;
  for (const p of b?.fight.parties ?? []) if (p.side === "ours" && across(p) && !p.broken && p.task.kind !== "home") { if (!p.crossing) hold(p); else p.task = { kind: "take", to: p.crossing.to }; n += across(p); }
  return n;
}

/** "Recall the boarders": those over there come back, by the way they went, fighting. Those not gone stay. */
export function recallAll(world: World): { over: number; stayed: number } {
  const b = world.handToHand, out = { over: 0, stayed: 0 };
  if (!b) return out;
  for (const id of ["first", "second", "marines", SOLDIERS] as const) {
    const p = partyBy(b.fight, id);
    if (!p || p.gone) { if (id !== "marines" && id !== SOLDIERS && b.band[id]?.up) { delete b.band[id]!.up; out.stayed++; } continue; }
    if (across(p) || p.crossing) { out.over += across(p); recall(p); } else if (p.task.kind === "take") { hold(p); out.stayed += p.men; }
  }
  return out;
}

export type GrapeAnswer = "aye" | "held" | "no-bear" | "own-people" | "regardless" | "no-crews" | "nobody" | "apart";
/** Where our guns had best be laid when no place is named: the fullest that one of them bears on. */
export function bestGrape(b: HandToHand): Place {
  if (!b.repels) return widest(b);
  return b.fight.guns.filter((g) => g.side === "ours").map((g) => g.bears).sort((x, y) => sideIn(b.fight, "hers", y) - sideIn(b.fight, "hers", x))[0]!.place;
}
/** "Clear her quarterdeck with grape": what bears on that place, from now till it is told otherwise. None bears on her forecastle as she lies. */
export function grapeAt(world: World, at: Place | null): GrapeAnswer {
  const b = world.handToHand;
  if (!b) return "apart";
  const aim = (b.fight.aim.ours ??= {});
  if (at === null) { delete aim.grape; delete aim.regardless; return "aye"; }
  if (b.fight.apart) return "apart";
  const gun = b.fight.guns.find((g) => g.side === "ours" && g.bears.place === at), p = partyBy(b.fight, "guns");
  if (!gun) return "no-bear";
  if (!p || p.gone || p.men < gun.need) return "no-crews";
  delete aim.regardless;
  if (sideIn(b.fight, "ours", { deck: "hers", place: at })) {
    if (b.told.among === undefined) { b.told.among = world.t; return "own-people"; }
    delete b.told.among;
    aim.grape = at; aim.regardless = true;
    return "regardless";
  }
  delete b.told.among;
  aim.grape = at;
  if (b.closes) return "held";
  return sideIn(b.fight, "hers", { deck: "hers", place: at }) ? "aye" : "nobody";
}

/** "Marines, fire at her quarterdeck": the muskets go for that place while they can see it clear of our own people; or wait for her officers there. */
export function musketsAt(world: World, at: Place, officers = false): void {
  if (!world.handToHand) return;
  const aim = (world.handToHand.fight.aim.ours ??= {});
  aim.muskets = at;
  if (officers) aim.officers = true; else delete aim.officers;
}

export type AloftAnswer = { how: "going" | "coming-down"; men: number; left: number } | { how: "there" | "none-up" | "nobody" | "apart" };
/** "Marines into the tops", and down from them. */
export function marinesAloft(world: World, down = false): AloftAnswer {
  const b = world.handToHand;
  if (!b || b.fight.apart) return { how: "apart" };
  const p = partyBy(b.fight, "marines"), up = b.fight.tops?.ours;
  if (down) { const men = callDown(b.fight, { side: "ours" }); return men ? { how: "coming-down", men, left: p?.men ?? 0 } : { how: "none-up" }; }
  if (up) return { how: "there" };
  const men = p ? aloft(b.fight, p) : 0;
  return men ? { how: "going", men, left: p!.men } : { how: "nobody" };
}

/** Grape is wasted when it has gone where nobody stands for so long (s), with so many of them in reach of it elsewhere. */
const WASTED_S = 60, CROWD = 10;

/** "Keep her fast": another lashing passed. */
export function keepFast(world: World): "passing" | "already" | "apart" | "enough" | "grapnels" | "no-hands" {
  const b = world.handToHand;
  if (b?.ropes && b.guns === undefined) return holdHer(world, b);
  if (!b || b.fight.apart) return "apart";
  if (b.fight.lashing) return "already";
  delete b.fight.axes;
  if (b.fight.lashings.length > 2) return "enough";
  return lash(b.fight, "ours") ? "passing" : "enough";
}

/** "Cut her clear": with men of ours over there it is asked once. */
export function cutClear(world: World): { how: "cutting" | "asks" | "apart"; over: number; hurt?: number } {
  const b = world.handToHand, over = b ? overThere(b.fight) : 0;
  if (!b || b.fight.apart || b.fight.parting !== undefined) return { how: "apart", over };
  const going = b.fight.parties.some((p) => p.side === "ours" && !p.gone && !!p.crossing);
  const hurt = hurtThere(b);
  if ((over || going || hurt) && b.told.leave === undefined) { b.told.leave = world.t; return { how: "asks", over, ...(hurt && !over && !going ? { hurt } : {}) }; }
  if (b.ropes) cutHer(world, b); else b.fight.axes ??= PART.axes;
  return { how: "cutting", over };
}

/** What a man on our quarterdeck can tell of her people in a place: none, few, some, many; with his error of the day in it. */
export function seenIn(b: HandToHand, s: Spot): number { return Math.round(sideIn(b.fight, "hers", s) * b.guess); }

export interface HowGoes { band: string; over: number; at: Place; fighting: boolean; worn: boolean; leader: boolean; back: boolean; crossing: number; }
/** How our people over there do, as it looks from here. */
export function howGoes(b: HandToHand): HowGoes[] {
  return b.fight.parties.filter((p) => p.side === "ours" && !p.gone && (across(p) > 0 || p.crossing)).map((p) => {
    const at = p.crossing ? (p.crossing.to.deck === "hers" ? p.crossing.to : p.crossing.from) : p.at;
    return { band: p.id, over: across(p), at: at.place, fighting: contested(b.fight, at), worn: nerveOf(b.fight, p) < 0.45, leader: !!p.leader?.up, back: p.task.kind === "home", crossing: p.crossing && p.crossing.to.deck === "hers" ? p.crossing.left : 0 };
  });
}

const PLACES_OF: readonly Place[] = ["quarterdeck", "waist", "forecastle"];

/** Our soldiers who are on our own deck and may be sent over (B8). */
export const soldiersToGo = (b: HandToHand): number => { const p = partyBy(b.fight, SOLDIERS); return p && !p.gone && !p.broken && !p.crossing && !across(p) ? p.men : 0; };
/** With soldiers aboard: half as many again of ours, sailors and all, as he makes of hers. It is what he goes by before she is fast, too (laying-on.ts, `ENOUGH_MORE`). */
const manyMore = (b: HandToHand, seen: number): boolean => soldiersToGo(b) > 0 && standing(b.fight, "ours") + b.trimmers >= 1.5 * seen;

/** What the first lieutenant makes of her before the boarders go: from the men he can see, and whether they stand to their guns or at the rail. */
export function assess(b: HandToHand): { seen: number; aft: number; formed: boolean; soon: boolean } {
  const f = b.fight, seen = PLACES_OF.reduce((n, place) => n + seenIn(b, { deck: "hers", place }), 0), aft = seenIn(b, { deck: "hers", place: b.open ? widest(b) : "quarterdeck" });
  const one = partyBy(f, "first"), ready = (one && !one.gone ? one.men : FROM_THE_GUNS + TRIMMERS_FIRST) + soldiersToGo(b);
  const down = Math.round((f.decks.hers.down / f.decks.hers.company) * 100) / 100;
  return { seen, aft, formed: !!b.called, soon: aft >= 14 && ((down * b.guess < 0.35 && !manyMore(b, seen)) || aft > ready) };
}

/** The place of ours where they are, and where they are most; null when there are none of them aboard. */
export function pressedAt(b: HandToHand): Place | null {
  const at = PLACES_OF.map((place) => ({ place, n: sideIn(b.fight, "hers", { deck: "ours", place }) })).filter((x) => x.n > 0).sort((x, y) => y.n - x.n)[0];
  return at?.place ?? null;
}
/** Her people are aboard us or on their way: "the waist" is our own waist. */
export const ourDeckIsTheirs = (world: World): boolean => { const b = world.handToHand; return !!b && (pressedAt(b) !== null || b.fight.parties.some((p) => p.side === "hers" && !p.gone && p.task.kind === "take" && p.task.to.deck === "ours")); };
/** Our people in the two parties who could go over now, or be called. */
function fitToGo(b: HandToHand): number {
  return (["first", "second"] as const).reduce((n, id) => { const p = partyBy(b.fight, id); return n + (p ? (p.gone || p.broken ? 0 : p.men) : b.band[id] ? 0 : Math.min(SECOND, b.trimmers)); }, soldiersToGo(b));
}

/** What the first lieutenant would have the captain do now, by what he can see: `present/boarding-words.ts` says it. */
export type Counsel = "prepare" | "help" | "follow-up" | "stand" | "apart" | "lash" | "back-up" | "fight-on" | "hopeless" | "no-more" | "soon" | "second" | "go";
export function counsel(b: HandToHand): Counsel {
  const f = b.fight, first = bandState(b, "first"), second = bandState(b, "second"), may = (x: string) => x !== "gone" && x !== "over";
  if (b.closes) return "prepare";
  if (f.apart) return "apart";
  if (pressedAt(b)) return "help";
  if (overThere(f)) return f.lashings.length < 2 && !f.lashing ? "lash" : may(second) || soldiersToGo(b) ? "back-up" : "fight-on";
  // She has been beaten back: while her people are out of breath is the time to follow them; until then ours stand where they are.
  if (b.repels) return b.attack?.beaten !== undefined && fitToGo(b) >= 20 ? "follow-up" : "stand";
  const men = (x: Band, called: string, told: number) => (called === "stations" || called === "coming" ? told : called === "gone" ? 0 : partyBy(f, x)?.men ?? 0);
  const one = men("first", first, FROM_THE_GUNS + TRIMMERS_FIRST), two = men("second", second, SECOND), more = soldiersToGo(b), a = assess(b);
  // So few on our deck that they might walk over to it (deck-fight.ts, EMPTY).
  if (EMPTY.odds * (standing(f, "ours") + b.trimmers) < a.seen) return "hopeless";
  // Two and a half to one is more than he would send anybody against.
  if (one + two + more < 10 || a.seen > 2.5 * (one + two + more)) return "no-more";
  if (a.soon) return "soon";
  return one + more < 24 && second === "stations" ? "second" : "go";
}

/** One step of it, and what is told. */
export function stepBoarding(world: World, dt: number): GameEvent[] {
  const b = world.handToHand;
  if (!b) return [];
  const f = b.fight, t = world.t, out: GameEvent[] = [];
  const tell = (data: Record<string, unknown>, significance: 1 | 2 | 3 = 1, stop = false, who = "first-lieutenant"): void => { if (stop || significance > 1) { b.told.last = t; if (data.what !== "lull" && data.what !== "still") delete b.told.lulls; } out.push({ t, type: "DeckFight", significance, data: { who, ...data, ...(stop ? { stop } : {}) } }); };
  if (b.guns !== undefined) {
    const how = b.ended ? null : gunsEnd(world, b);
    if (how) { b.ended = { how, t }; tell({ what: "ended", how, guns: true, ...boardingCost(b) }, 3, true); }
    else if (!b.ended && b.open) { mindsOf(world, b, tell); stepLayingOn(world, b); }
    return out;
  }
  lieAlongside(world, b, dt);
  if (b.ended) return out;
  if (b.closes && b.fight.over) delete b.closes;
  if (b.told.began === undefined) { b.told.began = t; tell({ what: "opening" }, 2, true); }
  for (const id of ["first", "second"] as const) {
    const w = b.band[id];
    if (!w || bandOf(b, id) || t < w.ready) continue;
    const p = forms(b, id), up = w.up, at = b.posts?.[id];
    if (at) { if (b.closes) p.at = { deck: "ours", place: at }; else send(p, { deck: "ours", place: at }); }
    if (b.told.lie) p.lying = true;
    if (up) { send(p, { deck: "hers", place: NO_PLACE[b.told[`to:${id}`] ?? 2]! }, { on: true }); tell({ what: "goes", band: id, men: p.men }); }
    else { const a = assess(b); tell({ what: "formed", ...(b.repels ? { repels: true, at: at ?? "waist" } : {}), band: id, men: p.men, guns: partyBy(f, "guns")?.men ?? 0, ...a, first: b.told.opinion === undefined }, 2, id === "first"); b.told.opinion = t; }
  }
  if (b.rallies) rallied(b, t, tell);
  // Back from a beaten rush, or having hung back from it, and given nothing to do, they get down out of the fire without being told.
  for (const p of f.parties) if (p.side === "ours" && (p.id === "first" || p.id === "second" || p.id === SOLDIERS)) {
    const key = `idle:${p.id}`;
    if (p.gone || p.lying || p.broken || p.crossing || p.task.kind !== "hold" || across(p) || (b.told[`home:${p.id}`] === undefined && b.told[`hung:${p.id}`] === undefined && b.attack?.beaten === undefined)) { delete b.told[key]; continue; }
    if (t - (b.told[key] ??= t) >= IDLE_S) p.lying = true;
  }
  if (b.closes) { closing(b, dt, tell); if (!b.closes) makeFast(world, b); return out; }
  f.hands = { ours: b.trimmers };
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy)!;
  if (me.soldiers || v.soldiers) { if (v.soldiers?.at === "below" && !v.soldiers.going) placeSoldiers(world, v, "rail"); if (comeUp(world, b, me, v)) tell({ what: "soldiers-up", at: me.soldiers!.at }, 2, true); }
  herCaptain(world, b, tell);
  herPeople(b, tell);
  const rng = Rng.fromState(b.dice);
  passTheFirst(world, b);
  if (b.open && world.wounded) lieutenantFights(world, b, tell);
  if (b.ropes) for (const e of stepRopes(world, b, dt, rng)) said(b, t, e, tell);
  if (b.open?.hers?.cuts && b.told.heCuts === undefined && world.holds?.work.some((w) => w.by === b.enemy && w.what === "cut")) { b.told.heCuts = t; tell({ what: "he-cuts", over: overThere(f) }, 2, true); }
  for (const e of stepFight(f, dt, rng)) said(b, t, e, tell);
  b.dice = rng.getState();
  if (b.told.captain === t && !world.wounded) out.push(woundCaptain(world, b.enemy));
  b.news = b.news.filter((n) => { if (t < n.at) return true; tell(n.data, n.significance, n.data.stop === true); return false; });
  if (me.soldiers) tallySoldiers(f, me, "ours");
  if (v.soldiers) tallySoldiers(f, v, "hers");
  const r = ours(world).rulings, c = boardingCost(b); // the surgeon's count is of all her people
  if (r && b.open?.base) { r.killed = b.open.base.killed + c.killed; r.wounded = b.open.base.wounded + c.wounded; }
  else if (r) { const before = Math.round(c.before / 3); r.killed = before + c.killed; r.wounded = c.before - before + c.wounded; }
  // The guns still at a part of her where nobody stands, and her people in plain sight of others of them: he says it once of each place.
  const aim = f.aim.ours?.grape, others = f.guns.filter((g) => g.side === "ours" && g.bears.deck === "hers" && g.bears.place !== aim).sort((x, y) => sideIn(f, "hers", y.bears) - sideIn(f, "hers", x.bears))[0];
  if (aim && !f.over && !f.apart && others && sideIn(f, "hers", { deck: "hers", place: aim }) <= 3 && sideIn(f, "hers", others.bears) >= CROWD && sideIn(f, "ours", others.bears) === 0) {
    if (t - (b.told.wasted ??= t) >= WASTED_S && b.told[`empty:${aim}`] === undefined) { b.told[`empty:${aim}`] = t; tell({ what: "nobody-there", at: aim, to: others.bears.place, seen: seenIn(b, others.bears) }, 2, true); }
  } else delete b.told.wasted;
  // It has stood still half as long as her captain will bear: he says that it cannot last, once for each time.
  if (f.still === undefined || f.apart) delete b.told.stood;
  else if (!f.over && !b.attack && f.cuts !== "hard" && f.t - f.still >= STILL_S / 2 && b.told.stood === undefined) { b.told.stood = t; tell({ what: "still" }, 2, true); }
  // Nothing new these two minutes: how it stands, and what he would do.
  if (!f.over && t - (b.told.last ?? t) >= LULL_S * Math.min(3, 1 + (b.told.lulls ?? 0))) {
    const mind = counsel(b), again = b.mind === mind;
    b.mind = mind; b.told.lulls = (b.told.lulls ?? 0) + 1;
    // Told once: while nothing has changed the game runs on (the plan, "The clock").
    if (again && b.told.lulls > 1) b.told.last = t; else {
      const standOff = b.told.back !== undefined && b.told.standOff === undefined && !overThere(f) && !f.apart && !b.repels && mind !== "go";
      if (standOff) b.told.standOff = t;
      // Named once: marines who stand by the quarterdeck rail would do more from above.
      const m = partyBy(f, "marines"), tops = b.told.tops === undefined && !again && !f.tops?.ours && !!m && !m.gone && m.at.deck === "ours" && Math.min(m.men, m.muskets) >= 8;
      if (tops) b.told.tops = t;
      tell({ what: "lull", ...(again ? { again } : {}), ...(standOff ? { standOff } : {}), ...(tops ? { tops } : {}) }, 2, true);
    }
  }
  if (f.over && !b.ended) finish(world, b, tell);
  // Nobody of either is in the other, and there is water between them.
  else if (f.apart && (b.ropes ? gapBetween(ours(world), world.ships.find((x) => x.id === b.enemy)!) : Math.abs(b.lies.y)) >= GUNS_AT && !f.parties.some((p) => across(p) > 0)) { toTheGuns(world, b); tell({ what: "guns" }, 2, true); }
  return out;
}

type Tell = (data: Record<string, unknown>, significance?: 1 | 2 | 3, stop?: boolean, who?: string) => void;

/** Her captain sees our boarders formed: a careful one calls his people from the guns to the rail, and sends them back when there is nothing to see. */
function herCaptain(world: World, b: HandToHand, tell: Tell): void {
  // Seen coming, and waited for: they are at the rail as soon as the grape in his guns has gone (boarding-mind.ts).
  const waits = !!b.open?.hers?.waits && world.t - b.told.began! < WAITED_S;
  const f = b.fight, up = waits || f.parties.some((p) => p.side === "ours" && (p.id === "first" || p.id === "second" || p.id === SOLDIERS) && !p.gone && !p.lying && (b.repels ? !!p.crossing || across(p) > 0 : p.at.deck === "ours" || p.crossing || across(p) > 0));
  const crews = f.parties.filter((p) => p.side === "hers" && !p.gone && (p.id === "their guns' crews" || p.id === "their forecastle men"));
  if (up) { b.sees ??= world.t; delete b.hides; } else { b.hides ??= world.t; delete b.sees; }
  if (!b.called && (b.careful || waits) && b.sees !== undefined && world.t - b.sees >= (waits ? AT_ONCE_S : HE_CALLS_S) && f.decks.hers.captain.up) {
    b.called = true;
    for (const p of crews) { p.guns = false; p.arms = "cutlass"; }
    tell({ what: "he-calls", over: overThere(f), seen: crews.reduce((n, p) => n + Math.round(p.men * b.guess), 0) }, 2, b.told.calls === undefined);
    b.told.calls = world.t;
  } else if (b.called && b.hides !== undefined && world.t - b.hides >= HE_SENDS_BACK_S && !overThere(f)) {
    delete b.called;
    for (const p of crews) if (!contested(f, p.at)) { p.guns = true; p.arms = "tools"; }
    tell({ what: "he-sends-back" }, 1);
  }
}

/** She is coming: where her people stand is seen on the way, and at the end of it she touches. */
function closing(b: HandToHand, dt: number, tell: Tell): void {
  const c = b.closes!, f = b.fight, before = c.left;
  c.left -= dt;
  if (before > SEEN_S && c.left <= SEEN_S) tell({ what: "gather", ...(c.look ? { plan: b.attack!.plan } : {}) }, 2, true);
  if (c.left > 0) return;
  delete b.closes;
  const held = f.aim.ours?.grape;
  for (const g of f.guns) if (g.side === "ours") g.ready = held ? HELD_S : UNHELD_S;
  tell({ what: "touches" }, 3, true);
}

/** What her captain has in hand against us; and gunners who go back to their guns when nobody is upon them. */
function herPeople(b: HandToHand, tell: Tell): void {
  const f = b.fight;
  if (b.follows !== undefined && f.t >= b.follows) {
    delete b.follows;
    const w = f.apart || f.parting !== undefined ? null : followers(f);
    if (w) b.attack = { plan: "after-them", tries: 2, waves: [{ ...w, at: f.t }] };
  }
  const did = b.attack && stepAttack(f, b.attack);
  // It has stood still, and he has nothing in hand: he comes, or he goes.
  if (f.coded.includes("hers") && (!b.attack || b.attack.over)) {
    const x = standsStill(f, b.careful, b.told.stillTried !== undefined);
    if (x === "leaves") { if (f.lashings.length) tell({ what: "leaves" }, 2, true); } else if (x) { b.told.stillTried = f.t; b.attack = { plan: "after-them", tries: 2, waves: [x] }; }
  }
  if (did === "again") tell({ what: "again", at: b.attack!.waves[0]!.to }, 2, true); else if (did === "leaves" && f.lashings.length) tell({ what: "leaves" }, 2, true);
  for (const id of ["guns", "their guns' crews"]) {
    const p = partyBy(f, id), key = `calm:${id}`;
    if (!p || p.gone || (p.guns && p.at.place === "waist") || p.broken || p.crossing || p.moving || p.task.kind !== "hold" || p.at.deck !== p.side || contested(f, p.at) || sideIn(f, p.side === "ours" ? "hers" : "ours", { deck: p.side, place: "waist" }) > 0 || (p.side === "hers" && (b.called || b.attack?.waves.some((w) => w.party === id)))) { delete b.told[key]; continue; }
    if (f.t - (b.told[key] ??= f.t) < BACK_TO_GUNS_S) continue;
    // Driven to another part of their own deck, they come back to the waist first: on her forecastle there is no gun of theirs, and they stood there for good.
    if (p.at.place !== "waist") send(p, { deck: p.side, place: "waist" }); else { p.guns = true; p.arms = "tools"; }
  }
}

/** The level begins with the ships fast: she is laid against us once, and then both are free, with real ropes between them. */
export function layFast(world: World): void {
  lieAlongside(world, world.handToHand!, 0);
  makeFast(world, world.handToHand!);
}

/** The fight is on deck, and the guns of both are the deck fight's: the ordinary gunnery waits till there is water between them. */
export const gunsWait = (world: World): boolean => !!world.handToHand && world.handToHand.guns === undefined && !world.handToHand.ended;

/** She lies where she lay while she is fast, and opens when she is clear. */
function lieAlongside(world: World, b: HandToHand, dt: number): void {
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy);
  if (!v || (b.ropes && !b.closes)) return;
  if (b.fight.apart && Math.abs(b.lies.y) < CLEAR) b.lies.y += Math.sign(b.lies.y || 1) * OPENS * dt;
  const c = b.closes, k = c ? c.left / c.whole : 0, h = (me.ship.heading * Math.PI) / 180, dh = b.lies.dh, x = b.lies.x + (c ? (c.from.x - b.lies.x) * k : 0), y = b.lies.y + (c ? (c.from.y - b.lies.y) * k : 0); // x ahead, y to starboard
  v.ship.x = me.ship.x + x * Maths.sin(h) + y * Maths.cos(h);
  v.ship.y = me.ship.y + x * Maths.cos(h) - y * Maths.sin(h);
  v.ship.heading = (me.ship.heading + dh + 360) % 360;
  v.ship.u = me.ship.u; v.ship.v = me.ship.v; v.ship.r = me.ship.r;
}

/** An event of the fight as it reaches the quarterdeck: what is near is seen, and what is at her far end is heard of. */
function said(b: HandToHand, t: number, e: FightEvent, tell: Tell): void {
  const f = b.fight, p = "party" in e ? partyBy(f, e.party) : undefined, mine = p?.side === "ours", band = p?.id;
  const later = (data: Record<string, unknown>, significance: 1 | 2 | 3, stop = false): void => { b.news.push({ at: t + RUNNER_S, data: { ...data, ...(stop ? { stop } : {}) }, significance }); };
  switch (e.type) {
    case "over-first": if (mine) tell({ what: "over-first", band, way: e.way, at: e.to.place }, 2); else tell({ what: "they-come", way: e.way, at: e.to.place, ...(p?.walks ? { walks: true } : {}), who: "first-lieutenant" }, 3, true); return;
    case "over-all": if (mine) tell({ what: "over-all", band, men: p!.men }, 1); return;
    case "hang-back": if (!mine) tell({ what: "they-hang", at: e.party }, 1); else { b.told[`hung:${band}`] = t; tell({ what: "hang-back", band, over: across(p!), leader: !!p!.leader?.up, bows: p!.at.place === "forecastle" || (p!.task.kind !== "home" && "to" in p!.task && p!.task.to.place === "forecastle") }, 2, true); } return;
    case "contact": return;
    case "taken-place": {
      if (e.at.deck === "ours") return tell({ what: mine ? "cleared" : "lost-place", at: e.at.place }, 3, true);
      const had = `ours:${e.at.place}`;
      if (!mine) { delete b.told[had]; return tell({ what: "driven", at: e.at.place }, 1); }
      if (b.told[had]) return tell({ what: "held", at: e.at.place }, 1);
      b.told[had] = 1;
      return (e.at.place === "quarterdeck" ? tell : later)({ what: "taken", band, at: e.at.place, left: PLACES_OF.filter((x) => sideIn(f, "hers", { deck: "hers", place: x }) > 0) }, 2, true);
    }
    case "fell-back":
      if (mine) return tell({ what: "we-give", band, from: e.from.place, ...(e.to ? { to: e.to.place } : {}) }, 1);
      if (!mine && t - (b.told[`back:${e.from.place}`] ?? -1e9) > (e.to ? 1e8 : 120)) { b.told[`back:${e.from.place}`] = t; (e.from.place === "forecastle" ? later : tell)({ what: "they-give", from: e.from.place, ...(e.to ? { to: e.to.place } : {}) }, 1); }
      return;
    case "broke": if (mine) tell({ what: "ours-break", band, at: e.at.place, over: across(p!) }, 2, true); else tell({ what: "they-break", at: e.at.place, ...(b.told.theyBroke !== undefined && t - b.told.theyBroke < 120 ? { again: true } : {}) }, 2, b.told.theyBroke === undefined); if (!mine) b.told.theyBroke = t; else if (!b.careful && !b.repels && b.attack === undefined && b.follows === undefined) b.follows = f.t + FOLLOWS_S; return;
    case "home": if (mine) b.told[`home:${band}`] = t; if (mine) { const hurt = hurtThere(b) > 0 && b.told.hurt === undefined; if (hurt) b.told.hurt = t; b.told.back = t; tell({ what: "home", band, men: e.men, lost: e.lost, ...(hurt ? { hurt } : {}) }, 2, true); } return;
    case "cut-off": tell({ what: mine ? "cut-off" : "they-are-cut-off", men: e.men }, 3, true); return;
    case "surrendered": if (mine) later({ what: "surrendered", men: e.men }, 2); else tell({ what: "they-surrender", men: e.men }, 2); return;
    case "leader-down": if (mine && e.name === LEADS.first) b.told.lisle = t; if (mine) (p!.at.deck === "ours" || sideIn(f, "ours", { deck: "hers", place: "quarterdeck" }) ? tell : later)({ what: "leader-down", band, name: e.name, ...(p!.at.deck === "ours" && !p!.crossing ? { here: true } : {}) }, 2); return;
    case "captain-down": if (e.side === "hers") tell({ what: "captain-down" }, 2); else b.told.captain = t; return;
    case "grape":
      if (e.own && e.side === "ours") delete f.aim.ours!.regardless; // one round for each time it is said
      if (e.side === "ours") tell({ what: "grape-ours", at: e.at.place, struck: Math.round((e.struck - (e.own ?? 0)) * b.guess), left: seenIn(b, e.at), ...(e.own ? { own: e.own } : {}) }, 2);
      else { const n = (b.told.hit ?? 0) + 1; b.told.hit = n; tell({ what: "grape-hers", at: e.at.place, struck: e.struck, formed: ["first", "second"].some((id) => { const q = partyBy(f, id); return !!q && !q.gone && !q.lying && !q.crossing && menIn(q, e.at) > 0; }) }, e.struck >= 4 ? 2 : 1); }
      return;
    case "aloft": if (e.side === "ours") tell({ what: "aloft" }, 1); return;
    case "from-aloft": if (e.side === "ours" && !f.apart) tell({ what: "from-aloft" }, 1); return;
    case "colours-down": if (e.side === "hers") tell({ what: "colours" }, 2); return;
    case "lashing-parted": tell({ what: "lashing", left: e.left, ...(e.fast ? { fast: true } : {}), over: overThere(f), aft: e.lashing === "after", ...(e.left === 1 ? { holds: f.lashings[0] } : {}) }, e.left > 1 ? 1 : 2, e.left === 0); return;
    case "lashed": tell({ what: "lashed" }, 1); return;
    case "apart": tell({ what: "apart", over: e.across }, 2, false); return;
    case "over": return;
  }
}

/** It is settled: told with what it cost. */
function finish(world: World, b: HandToHand, tell: Tell): void {
  const f = b.fight, o = f.over!, how = o.side === "hers" ? (o.how === "carried" ? "carried" : "struck") : o.side === "ours" ? "lost" : "parted";
  b.ended = { how, t: world.t };
  tell({ what: "ended", how, ...boardingCost(b) }, 3, true);
}

/** What this time alongside has cost us that is not counted by the head: prisoners, and the officers who led. */
export function partyLost(b: HandToHand): { taken: number; leaders: Partial<Record<Band, true>> } {
  const fell = (["first", "second"] as const).filter((id) => bandOf(b, id)?.leader?.up === false);
  return { taken: boardingCost(b).taken, leaders: Object.fromEntries(fell.map((id) => [id, true])) };
}

export interface Cost { killed: number; wounded: number; taken: number; hersDown: number; hersLeft: number; before: number }
/** What it cost: about one in three of those down is dead. */
export function boardingCost(b: HandToHand): Cost {
  const d = b.fight.decks, down = d.ours.down - d.ours.before, taken = b.fight.parties.reduce((n, p) => n + (p.side === "ours" && !p.embarked ? p.taken ?? 0 : 0), 0);
  const killed = Math.round(down / 3);
  return { killed, wounded: down - killed, taken, hersDown: d.hers.down, hersLeft: standing(b.fight, "hers"), before: d.ours.before };
}

/** The same with what the guns have done since the ships parted, for the end of it. */
export function wholeCost(world: World, b: HandToHand): Cost {
  const c = boardingCost(b), r = ours(world).rulings, h = world.ships.find((v) => v.id === b.enemy)?.rulings;
  if (b.open && r) return { killed: r.killed ?? 0, wounded: r.wounded ?? 0, taken: (b.open.taken ?? 0) + c.taken, hersDown: b.guns === undefined ? c.hersDown : h ? menOut(world.ships.find((v) => v.id === b.enemy)!) : 0, hersLeft: c.hersLeft, before: 0 };
  if (b.guns === undefined || !r) return c;
  const killedBefore = Math.round(c.before / 3), out = (x: Record<string, number>) => Object.values(x).reduce((n, m) => n + m, 0);
  return { ...c, killed: Math.max(c.killed, (r.killed ?? 0) - killedBefore), wounded: Math.max(c.wounded, (r.wounded ?? 0) - (c.before - killedBefore)), hersDown: Math.max(c.hersDown, h ? out(h.out) : 0) };
}

/** Why the ship cannot be steered or sailed: she is fast to the other. */
export const FAST_TO_HER = "We're fast to her, sir. She'll go where the pair of us go, till one of us is cut loose. (keep her fast; or cut her clear)";
export const heldFast = (world: World): boolean => !!world.handToHand && !world.handToHand.ended && !world.handToHand.fight.apart;
/** The enemy alongside, fast or just clear and going off: she lies against us by intent, and it is no collision. */
export const fastTo = (world: World, id: string): boolean => world.handToHand?.enemy === id && world.handToHand.guns === undefined;
/** The truth of one side's parties for the god view: how many, where, of what heart, and what they are about. Null when there is no such fight. */
export function partiesDoing(world: World, id: string): string | null {
  const b = world.handToHand, me = ours(world).id, side: Side | null = !b ? null : id === b.enemy ? "hers" : id === me ? "ours" : null;
  const s = b?.guns !== undefined ? world.ships.find((v) => v.id === id)?.soldiers : undefined;
  if (s) return `${s.began - s.killed - s.wounded - s.taken} soldiers ${s.going ? `going ${s.going.to === "below" ? "below" : "up"}` : s.at === "below" ? "below" : s.at === "lying" ? "lying down on deck" : "at the rail"}`;
  if (!b || !side || b.guns !== undefined) return null;
  const up = b.fight.tops?.[side];
  return [...b.fight.parties.filter((p) => p.side === side && !p.gone && p.men > 0).map((p) => {
    const over = across(p), at = `${p.at.deck === side ? "own" : side === "ours" ? "her" : "our"} ${p.at.place}`;
    return `${LEADS[p.id as Band] ? leadOf(b, p.id as Band) : p.id} ${p.men}${over && over < p.men ? ` (${over} across)` : ""}, ${at}, nerve ${nerveOf(b.fight, p).toFixed(1)}${p.broken ? ", broken" : p.lying ? ", lying down" : p.guns ? ", at the guns" : ""}`;
  }), ...(up ? [`${up.men} in the tops${up.climbing ? `, ${up.climbing.men} going ${up.climbing.down ? "down" : "up"}` : ""}`] : [])].join("; ") || "nobody";
}
