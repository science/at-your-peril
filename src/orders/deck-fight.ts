/**
 * The fight on deck when two ships lie fast together (docs/design/boarding-while-fighting.md, B1): parties of men, with
 * numbers, arms, a leader and nerve, who cross by the ways there are and fight for one place after another. Nobody
 * rolls for the ship: she is lost when no party of hers holds a place on her own deck, or when her captain strikes.
 *
 * Pure: it knows two decks, the ways between them, and its own dice. It knows nothing of the world, of sailing or of
 * where the ships lie. Every figure is an ESTIMATE written down with its reason in the plan ("B1's figures") before the
 * first measure, and is not moved for the player's comfort. The history is docs/references/boarding-cases.md.
 */
import * as Maths from "../core/maths.ts";
import type { Rng } from "../core/rng.ts";
import { BREAKING_S, breakShare, FLAGGING, type ShockKind, type Temper } from "../crew/company.ts";
import { CONTAGION, JOLT_S, OWN_WEIGHT, SHIP_WEIGHT, shockOdds, wearCurve } from "./nerve.ts";

export type Side = "ours" | "hers";
/** From the bow aft. */
export type Place = "forecastle" | "waist" | "quarterdeck";
export const PLACES: readonly Place[] = ["forecastle", "waist", "quarterdeck"];
export interface Spot { deck: Side; place: Place }

export const other = (s: Side): Side => (s === "ours" ? "hers" : "ours");
export const same = (a: Spot, b: Spot): boolean => a.deck === b.deck && a.place === b.place;

/** Men abreast to each metre of beam: a man wants a metre to use a cutlass, and the boats and guns take the middle of the waist. */
export const FRONT: Readonly<Record<Place, number>> = { forecastle: 0.8, waist: 0.65, quarterdeck: 0.9 };
/** As many as can set upon one man at once. */
export const UPON_ONE = 2;
/** Men put out of the fight by each man in the front, a minute. */
export const CUT_DOWN = 0.25;
/** By arms: cutlass and pistol; bayonet, drilled; a gun's crew with rammers and handspikes, not called to arms. */
export const ARMS = { cutlass: 1, bayonet: 1.2, tools: 0.5 } as const;
export type Arms = keyof typeof ARMS;
/** Men not called to arms have snatched up something better after so long hand to hand (s). */
export const SNATCH_S = 30;
/** Struck as he comes over a bulwark that is fully manned; and lost between the ships in a moderate swell. */
export const AT_THE_SIDE = 0.2, BETWEEN = 0.02;
/** The share of loaded muskets that hit, once, as men first close. */
export const VOLLEY = 0.15;
/** Musketry from men not engaged: rounds a minute, and hits a round on men behind a bulwark, in the open, and lying down. */
export const ROUNDS = 1.5, SHOT_HITS = { bulwark: 0.03, open: 0.06, lying: 0.01 } as const;
/**
 * Men in the tops (B5): so many to a top and tops to a ship, and never more than such a share of the party they come from; a minute to go up or down; rounds a minute, for loading
 * is awkward there; hits a round on anybody on the other's deck, for they look down behind the bulwark, and on men lying down; and the share of loose musketry that goes at them, and its hits.
 */
export const TOPS = { men: 5, tops: 2, share: 0.5, climbS: 60, rounds: 1, hits: 0.06, lying: 0.03, drawn: 0.2, hit: 0.02 } as const;
/** "Fire at her officers": they wait for a clear mark, so the hits are so much of what they were; and so many of them are an officer. */
export const PICKED = { hits: 0.3, officer: 1 / 3 } as const;
/** One round of grape: the share struck of men crowded, spread out at their guns, and lying down; the most it can strike; the time to serve a gun with the sides touching (s). */
export const GRAPE = { crowded: 0.2, spread: 0.08, lying: 0.04 } as const, GRAPE_MOST = 24, SERVE_S = 100;
/** How much the odds of the numbers in the place press on nerve, least and most. */
export const PRESS = { least: 0.4, most: 2.5 } as const;
/** `nerve.ts`'s odds of breaking when boarded are those of the whole of it, which by the record lasts about ten minutes: hand to hand they are spread over so long (s). */
export const BOARDED_S = 600;
/** What a moment does to nerve. */
export const JOLT = { placeLost: 0.15, leaderDown: 0.15, coloursDown: 0.2 } as const, LIFT = { leader: 0.1, placeTaken: 0.1 } as const;
/** Each minute hand to hand tires men by this much of their nerve. */
export const TIRES = 0.04;
/** Men cross at the full rate at the upper nerve, and not at all at the lower; by half of that with their leader down. */
export const FOLLOW = { none: 0.2, all: 0.8, leaderless: 0.5 } as const;
/** To go from one place to the next, and form (s). */
export const FORM_S = 15;
/** The leader is struck at so many times the rate of the men about him. Written down first as 3: at that he fell in 9 fights of 10, and in the odd cases it was 4 (the plan, "What the measure changed"). */
export const LEADER_FALLS = 1;
/** A few of his own people keep by him: he is never reckoned as standing there with fewer. Without it the first man struck, when one or two were over, was always he. */
export const ABOUT_HIM = 6;
/** Her quarterdeck held so long (s) unopposed, somebody has her colours down. */
export const COLOURS_S = 60;
/** The next party goes to help of one attacked after so long (s). */
export const HELP_S = 25;
/** A lashing parts by the swell, and by men cutting it whom nobody stops, a minute; with none left they are apart in so long; a new one takes so long and so many hands. Men cutting under our muskets do so much of it; and our own people with axes have her clear in `axes` seconds. */
export const PART = { swell: 0.03, cut: 0.1, apartS: 60, lashS: 75, lashMen: 4, covered: 0.3, axes: 20, leaves: 0.5 } as const;
/** No captain fights on past this share of her people down or below (strike.ts, MOST_MEN): it holds alone while the enemy is aboard her; otherwise what he will bear (`bears`). */
export const STRIKES = 0.6;

/**
 * A gun with nobody left before it is trained on the near end of the next place: round to 30 degrees either way, across eleven metres of deck, the gun nearest that end
 * sweeps from nothing at the rail to six metres at the far bulwark, a third of the ten metres of the place. From the ships' measures, and not from a fight.
 */
export const REACH = 1 / 3;
/**
 * A crew too shaken to rush goes over at a walk to a deck with hardly anybody on it (the plan, "A deck with hardly anybody on it"; the Carnation, case 30): fewer than one
 * on the whole of it to `odds` of them, and nobody has fired on them for so long (s). ESTIMATES. Without the call of `walkOver` in stepFight nothing of it is left.
 */
export const EMPTY = { odds: 4, quietS: 180 } as const;

/** Soldiers carried in a ship (B8): so many at the rail in each part of a deck, a man to a metre in two ranks; and her guns and braces are left so much of their pace with so many of them about the deck. ESTIMATES. */
export const RAIL = 20, IN_THE_WAY = 0.3;
export const roomLeft = (soldiers: number, company: number): number => 1 - Math.min(0.5, (IN_THE_WAY * soldiers) / Math.max(1, company));

export type Task =
  /** Take this place, and then every other of hers in turn (`on`), or hold it. */
  | { kind: "take"; to: Spot; way?: string; on?: true }
  | { kind: "hold" }
  /** Home by the way they came. */
  | { kind: "home" };

export interface Leader { name: string; up: boolean }

export interface Party {
  id: string;
  side: Side;
  /** "the marines", "Mr Lisle's party". */
  name: string;
  /** Fit men in it, wherever they are. */
  men: number;
  /** With how many it began. */
  began: number;
  /** Going over at a walk to a deck they see nobody ready on: they are not the rush that asks for nerve, till somebody meets them. */
  walks?: true;
  /** When it was last fired on (s of the fight). */
  shotAt?: number;
  /** The share of its own people struck before the ships were fast (nerve.ts counts from the first gun). */
  lost?: number;
  arms: Arms;
  /** Muskets in it. */
  muskets: number;
  loaded: boolean;
  temper: Temper;
  at: Spot;
  /** Where it entered this place from: attackers from two sides fight on two fronts. */
  came?: Spot;
  task: Task;
  /** Going over: `left` men are still at `from`, the others at `to`. */
  crossing?: { way: string; from: Spot; to: Spot; left: number; due: number; stalled: number; over: number; /** When it was sent, where there are soldiers: who goes first over a way is who was sent first. */ since?: number };
  moving?: { to: Place; left: number };
  leader?: Leader;
  lying?: boolean;
  /** Seconds it has been hand to hand. */
  hand?: number;
  /** Serving guns (its men are spread out along them). */
  guns?: boolean;
  jolts: number;
  tired: number;
  /** Those of it who fell on the other's deck, and lie there. */
  fallen?: number;
  /** Has fallen back once. */
  fell?: true;
  /** Broken and making for home. */
  broken?: true;
  gone?: "below" | "taken" | "down" | "home";
  taken?: number;
  /** Soldiers carried in the ship and no part of her company (soldiers.ts, B8): their losses are kept apart from hers, and they line the rail to fire. */
  embarked?: true;
  /** They will not break: they flag, and go on (B8). */
  stands?: true;
  /** What is left of a landsman's shooting, bayonet and pace over a rail in this sea; absent, 1. */
  legs?: number;
}

export interface Way { id: string; name: string; ours: Place; hers: Place; perMin: number }

/** A gun that bears on a place of the other's deck (or of its own), and the party that serves it. */
export interface DeckGun { id: string; side: Side; at: Place; bears: Spot; party: string; need: number; ready: number; /** The hands it is served by when they are all there. */ full?: number }

export interface Deck {
  beam: number;
  /** All her people at quarters when the day began, and those down before the ships were fast. */
  company: number;
  before: number;
  down: number;
  /** Soldiers carried in her when the day began, and those of them down (B8): never among her own. */
  troops?: number;
  troopsDown?: number;
  troopsBefore?: number;
  captain: Leader;
  colours: boolean;
  /** How long the other side has held her quarterdeck unopposed (s). */
  held: number;
}

export interface Tops { men: number; from: string; climbing?: { men: number; left: number; down?: true } }

export interface DeckFight {
  t: number;
  decks: Record<Side, Deck>;
  ways: Way[];
  parties: Party[];
  guns: DeckGun[];
  /** What holds the ships is seen to outside (boarding-ropes.ts): no dice for the lashings here, and `parting` is set there. */
  roped?: true;
  /** The lashings that hold. */
  lashings: string[];
  lashing?: { side: Side; left: number };
  /** Where on her deck each lashing is made fast, and may be cut. Her waist and her quarterdeck, unless it is said. */
  lashedAt?: Record<string, Place>;
  /** Whether her people cut the lashings: absent, those who stand by them do; "not", she means to board; "hard", she has had enough, and it is what they are told to do. */
  cuts?: "not" | "hard";
  /** Our people are cutting her clear: seconds left. */
  axes?: number;
  /** Coming apart: seconds left; and apart. */
  parting?: number;
  apart?: true;
  /** It is not over because the ships are apart: whoever set it up says when it is. */
  onward?: true;
  /** What each side's guns and muskets are told to fire at; absent, nothing for guns and the nearest for muskets. */
  aim: Partial<Record<Side, { grape?: Place; /** Though our own people stand there. */ regardless?: true; muskets?: Place; /** The muskets wait for her officers. */ officers?: true }>>;
  /** Men in the tops: those up there, the party they came from, and those on their way up or down. */
  tops?: Partial<Record<Side, Tops>>;
  /** Sides that fight by the coded rules of this module (`think`). */
  coded: Side[];
  helpAt: Record<string, number>;
  /** The share of her people down or below at which each side's captain strikes with no enemy aboard (strike.ts); absent, STRIKES. What he had borne when the last of them left her. */
  bears?: Partial<Record<Side, number>>;
  borne?: Partial<Record<Side, number>>;
  /** Hands on deck who are in no party: at the braces. */
  hands?: Partial<Record<Side, number>>;
  /** Since when nobody of either side has been in the other's ship or on the way (s of the fight). */
  still?: number;
  over?: { how: "carried" | "struck" | "parted"; side?: Side };
}

export type FightEvent =
  | { type: "over-first"; party: string; to: Spot; way: string }
  | { type: "over-all"; party: string; to: Spot }
  | { type: "hang-back"; party: string }
  | { type: "contact"; at: Spot }
  | { type: "taken-place"; party: string; at: Spot }
  | { type: "fell-back"; party: string; from: Spot; to?: Spot }
  | { type: "broke"; party: string; at: Spot }
  | { type: "home"; party: string; men: number; lost: number }
  | { type: "cut-off"; party: string; men: number }
  | { type: "surrendered"; party: string; men: number }
  | { type: "leader-down"; party: string; name: string }
  | { type: "captain-down"; side: Side }
  /** `own`: how many of the gunners' own people were among them. */
  | { type: "grape"; side: Side; at: Spot; struck: number; own?: number }
  | { type: "aloft"; side: Side; men: number }
  | { type: "from-aloft"; side: Side; men: number }
  | { type: "colours-down"; side: Side }
  | { type: "lashing-parted"; lashing: string; left: number; /** Something else holds her yet. */ fast?: boolean }
  | { type: "lashed"; side: Side }
  | { type: "apart"; across: number }
  | { type: "over"; how: "carried" | "struck" | "parted"; side?: Side };

/** So many may fight abreast in a place. */
export const frontOf = (f: DeckFight, s: Spot): number => Math.max(2, Math.round(FRONT[s.place] * f.decks[s.deck].beam));

/** Men of a party who stand in a place now. */
export function menIn(p: Party, s: Spot): number {
  if (p.gone) return 0;
  if (p.crossing) return (same(p.crossing.from, s) ? p.crossing.left : 0) + (same(p.crossing.to, s) ? p.men - p.crossing.left : 0);
  return same(p.at, s) && !p.moving ? p.men : 0;
}

/** Fit men of a side in a place. */
export const sideIn = (f: DeckFight, side: Side, s: Spot): number => f.parties.reduce((n, p) => n + (p.side === side ? menIn(p, s) : 0), 0);

export const partyBy = (f: DeckFight, id: string): Party | undefined => f.parties.find((p) => p.id === id);

/** The share of a party's own people struck since the action began: at the guns, and since the ships were fast. */
export const ownLoss = (p: Party): number => 1 - (1 - (p.lost ?? 0)) * (p.began ? Math.min(1, p.men / p.began) : 1);

/** So many men join a party, who have lost such a share of those about them: it is made up, and its past is theirs and its own by their numbers. */
export function join(p: Party, men: number, theirLoss: number): void {
  const own = ownLoss(p), all = p.men + men;
  p.lost = all ? (own * p.men + theirLoss * men) / all : own;
  p.men = p.began = all;
}

/** Everybody aboard her when the day began, and all who are down, soldiers with the rest. */
const aboardHer = (d: Deck): number => d.company + (d.troops ?? 0), allDown = (d: Deck): number => d.down + (d.troopsDown ?? 0);

/** What the fight and the ship's losses have left of a party's nerve, 1 fresh. */
export function nerveOf(f: DeckFight, p: Party): number {
  const d = f.decks[p.side], ship = Math.min(1, allDown(d) / Math.max(1, aboardHer(d))), own = ownLoss(p);
  const wear = wearCurve((OWN_WEIGHT * own + SHIP_WEIGHT * ship) / breakShare(p.temper));
  const nerve = Math.min(1, Math.max(0, 1 - wear - p.jolts - p.tired + (p.leader?.up ? LIFT.leader : 0)));
  return p.walks || p.stands ? Math.max(FLAGGING, nerve) : nerve;
}

/** Whether both sides stand in a place. */
export const contested = (f: DeckFight, s: Spot): boolean => sideIn(f, "ours", s) > 0 && sideIn(f, "hers", s) > 0;

/** Any of the party hand to hand. */
export const engaged = (f: DeckFight, p: Party): boolean => (p.crossing ? [p.crossing.from, p.crossing.to] : [p.at]).some((s) => menIn(p, s) > 0 && contested(f, s));

/** Men of a party on the other's deck. */
export const across = (p: Party): number => (p.gone ? 0 : p.crossing ? (p.crossing.to.deck !== p.side ? p.men - p.crossing.left : 0) + (p.crossing.from.deck !== p.side ? p.crossing.left : 0) : p.at.deck !== p.side ? p.men : 0);

const spotOf = (w: Way, deck: Side): Spot => ({ deck, place: w[deck] });

/** The ways from one deck to a place of the other. */
export const waysTo = (f: DeckFight, to: Spot): Way[] => f.ways.filter((w) => w[to.deck] === to.place);

/** Send a party to take a place: `on`, and the rest of her after it. By the way named, or the quickest there. */
export function send(p: Party, to: Spot, opts: { way?: string; on?: boolean } = {}): void {
  p.task = { kind: "take", to, ...(opts.way ? { way: opts.way } : {}), ...(opts.on ? { on: true } : {}) };
  p.lying = false;
}

/** Call a party home. In good order: they fight as they go. */
export function recall(p: Party): void { p.task = { kind: "home" }; }

/** Say to a party: hold where you are. */
export function hold(p: Party): void { p.task = { kind: "hold" }; }

/** Begin a new lashing, if there are hands for it. */
export function lash(f: DeckFight, side: Side): boolean {
  if (f.apart || f.lashing || f.lashings.length > 2) return false;
  f.lashing = { side, left: PART.lashS };
  return true;
}

/** One step of the fight, of `dt` seconds. */
export function stepFight(f: DeckFight, dt: number, rng: Rng): FightEvent[] {
  if (f.over) return [];
  const ev: FightEvent[] = [];
  f.t += dt;
  for (const side of f.coded) { think(f, side); walkOver(f, side); }
  if (f.parties.some((p) => !p.gone && (p.crossing || across(p) > 0))) delete f.still; else f.still ??= f.t;
  // What a moment did to them passes off, and men who are let alone get their breath again, both over JOLT_S.
  for (const p of f.parties) { p.jolts -= (p.jolts * dt) / JOLT_S; if (p.tired && !engaged(f, p)) p.tired -= (p.tired * dt) / JOLT_S; }
  move(f, dt, rng, ev);
  cross(f, dt, rng, ev);
  fire(f, dt, rng, ev);
  if (f.tops) tops(f, dt, rng, ev);
  melee(f, dt, rng, ev);
  holdFast(f, dt, rng, ev);
  colours(f, dt, rng, ev);
  finish(f, ev);
  return ev;
}

/** Struck down: so many of a party, in that place. */
function strike(f: DeckFight, p: Party, s: Spot, n: number, rng: Rng, ev: FightEvent[], front = 1): void {
  const here = menIn(p, s), k = Math.min(n, here);
  if (k <= 0) return;
  const leads = p.leader?.up && (!p.crossing || same(p.crossing.to, s) || p.crossing.left === p.men);
  if (p.crossing && same(p.crossing.from, s)) p.crossing.left -= k;
  p.men -= k;
  if (s.deck !== p.side) p.fallen = (p.fallen ?? 0) + k;
  if (p.embarked) f.decks[p.side].troopsDown = (f.decks[p.side].troopsDown ?? 0) + k; else f.decks[p.side].down += k;
  if (leads && rng.next() < 1 - Maths.pow(1 - Math.min(1, (LEADER_FALLS * front) / Math.max(here, ABOUT_HIM)), k)) {
    leaderFalls(p, ev);
  }
  const d = f.decks[p.side];
  if (d.captain.up && s.deck === p.side && s.place === "quarterdeck" && rng.next() < 1 - Maths.pow(1 - Math.min(1, LEADER_FALLS / (here + 1)), k)) {
    captainFalls(f, p.side, rng, ev);
  }
  if (p.men <= 0) { p.gone = "down"; delete p.crossing; delete p.moving; }
}

function leaderFalls(p: Party, ev: FightEvent[]): void {
  p.leader!.up = false;
  p.jolts += JOLT.leaderDown;
  ev.push({ type: "leader-down", party: p.id, name: p.leader!.name });
}

function captainFalls(f: DeckFight, side: Side, rng: Rng, ev: FightEvent[]): void {
  f.decks[side].captain.up = false;
  ev.push({ type: "captain-down", side });
  shock(f, side, "captain-down", rng, ev);
}

/** Muskets from men not engaged: so many hits, or, told to wait for her officers, fewer, and some of them on an officer. */
function musketry(f: DeckFight, by: Side, s: Spot, hits: number, rng: Rng, ev: FightEvent[]): void {
  const enemy = other(by);
  if (!f.aim[by]?.officers) { strikeSide(f, enemy, s, about(hits, rng), rng, ev); return; }
  for (let i = about(hits * PICKED.hits, rng); i > 0; i--) {
    const led = f.parties.filter((p) => p.side === enemy && p.leader?.up && menIn(p, s) > 0), captain = s.deck === enemy && s.place === "quarterdeck" && f.decks[enemy].captain.up, k = led.length + (captain ? 1 : 0);
    if (!k || rng.next() >= PICKED.officer) { strikeSide(f, enemy, s, 1, rng, ev); continue; }
    const one = led[Math.floor(rng.next() * k)];
    if (one) { strike(f, one, s, 1, rng, ev, 0); if (one.leader!.up) leaderFalls(one, ev); } else { f.decks[enemy].down += 1; captainFalls(f, enemy, rng, ev); }
  }
}

/** Men of a party sent into the tops with their muskets: how many go; none when there are some there already, or none to send. */
export function aloft(f: DeckFight, p: Party): number {
  if (f.tops?.[p.side] || f.apart || p.gone || p.crossing || p.broken || p.at.deck !== p.side) return 0;
  const n = Math.min(TOPS.men * TOPS.tops, Math.floor(Math.min(p.men, p.muskets) * TOPS.share));
  if (n < 1) return 0;
  p.men -= n; p.began -= n; p.muskets -= n;
  (f.tops ??= {})[p.side] = { men: 0, from: p.id, climbing: { men: n, left: TOPS.climbS } };
  return n;
}

/** Called down: how many come. */
export function callDown(f: DeckFight, p: Pick<Party, "side">): number {
  const up = f.tops?.[p.side];
  if (!up || up.climbing?.down) return 0;
  const n = up.men + (up.climbing?.men ?? 0);
  up.climbing = { men: n, left: TOPS.climbS, down: true }; up.men = 0;
  return n;
}

/** The tops: men climbing, firing down on her deck, and struck there; down again when the ships are apart. */
function tops(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  for (const side of ["ours", "hers"] as const) {
    const up = f.tops![side];
    if (!up) continue;
    if (f.apart) callDown(f, { side });
    const c = up.climbing;
    if (c && (c.left -= dt) <= 0) {
      delete up.climbing;
      if (c.down) {
        const p = partyBy(f, up.from);
        if (p && !p.gone) { p.men += c.men; p.began += c.men; p.muskets += c.men; }
        delete f.tops![side];
        ev.push({ type: "from-aloft", side, men: c.men });
        continue;
      }
      up.men += c.men;
      ev.push({ type: "aloft", side, men: up.men });
    }
    if (up.men < 1) continue;
    const enemy = other(side), told = f.aim[side]?.muskets, clear = PLACES.map((place): Spot => ({ deck: enemy, place })).filter((s) => sideIn(f, enemy, s) > 0 && sideIn(f, side, s) === 0);
    const s = clear.find((x) => x.place === told) ?? clear.sort((a, b) => sideIn(f, enemy, b) - sideIn(f, enemy, a))[0];
    if (!s) continue;
    const lying = f.parties.filter((q) => q.side === enemy && menIn(q, s) > 0).every((q) => q.lying);
    musketry(f, side, s, (up.men * TOPS.rounds * (lying ? TOPS.lying : TOPS.hits) * dt) / 60, rng, ev);
  }
}

/** So many of a side in a place, taken from its parties there by their numbers. */
function strikeSide(f: DeckFight, side: Side, s: Spot, n: number, rng: Rng, ev: FightEvent[], front = 1): void {
  for (let i = 0; i < n; i++) {
    const here = f.parties.filter((p) => p.side === side && menIn(p, s) > 0);
    if (!here.length) return;
    strike(f, here[rng.weighted(here.map((p) => menIn(p, s)))]!, s, 1, rng, ev, front);
  }
}

/** A whole number about an expectation, by one draw. */
const about = (x: number, rng: Rng): number => Math.floor(x) + (rng.next() < x - Math.floor(x) ? 1 : 0);

/** A shock to every party of a side still in the fight (or to those named): a roll by each party's nerve and temper. */
function shock(f: DeckFight, side: Side, kind: ShockKind, rng: Rng, ev: FightEvent[], who: (p: Party) => boolean = () => true): void {
  for (const p of f.parties) if (p.side === side && !p.gone && !p.broken && who(p) && rng.next() < shockOdds(kind, nerveOf(f, p), p.temper)) breaks(f, p, ev);
}

/** A party gives way: boarders make for home; those who defend go back one place, once, and after that below. */
function breaks(f: DeckFight, p: Party, ev: FightEvent[]): void {
  if (p.gone || p.broken || p.stands) return;
  for (const q of f.parties) if (q !== p && q.side === p.side && !q.gone && PLACES.some((place) => (["ours", "hers"] as const).some((deck) => menIn(p, { deck, place }) > 0 && menIn(q, { deck, place }) > 0))) q.jolts += CONTAGION;
  if (across(p) > 0 || p.at.deck !== p.side) {
    p.broken = true;
    p.task = { kind: "home" };
    ev.push({ type: "broke", party: p.id, at: p.crossing && p.crossing.to.deck !== p.side ? p.crossing.to : p.at });
    return;
  }
  // Not yet over, and on their own deck with nobody upon them: they will not go, and that is all.
  if (p.crossing && !contested(f, p.at)) { delete p.crossing; p.task = { kind: "hold" }; p.jolts += JOLT.placeLost; ev.push({ type: "hang-back", party: p.id }); return; }
  const from = p.at, back = p.fell ? undefined : behind(f, p);
  delete p.crossing;
  p.jolts += JOLT.placeLost;
  if (!back) { p.gone = "below"; ev.push({ type: "fell-back", party: p.id, from }); return; }
  p.fell = true;
  p.guns = false;
  p.at = back; p.came = from; p.task = { kind: "hold" };
  delete p.moving;
  ev.push({ type: "fell-back", party: p.id, from, to: back });
}

/** The next place of her own deck that no enemy stands in; else the next where friends still fight; or none. */
function behind(f: DeckFight, p: Party): Spot | undefined {
  const i = PLACES.indexOf(p.at.place);
  return [i - 1, i + 1].filter((j) => j >= 0 && j < PLACES.length).map((j): Spot => ({ deck: p.at.deck, place: PLACES[j]! })).filter((s) => sideIn(f, other(p.side), s) === 0 || sideIn(f, p.side, s) > 0)
    .sort((a, b) => Math.sign(sideIn(f, other(p.side), a)) - Math.sign(sideIn(f, other(p.side), b)) || sideIn(f, p.side, b) - sideIn(f, p.side, a))[0];
}

/** Parties going along a deck, or setting out over a way. */
function move(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  for (const p of f.parties) {
    if (p.gone) continue;
    if (p.moving) {
      p.moving.left -= dt;
      if (p.moving.left > 0) continue;
      const from = p.at, to: Spot = { deck: p.at.deck, place: p.moving.to };
      delete p.moving;
      arrive(f, p, from, to, rng, ev);
      continue;
    }
    if (p.crossing || p.task.kind === "hold") continue;
    if (p.task.kind === "home") {
      if (p.at.deck === p.side) { done(f, p, ev); continue; }
      go(f, p, homeWay(f, p), p.side);
      continue;
    }
    const to = p.task.to;
    if (same(p.at, to)) {
      if (contested(f, p.at)) continue;
      if (!p.task.on) { p.task = { kind: "hold" }; continue; }
      const next = nextOf(f, p);
      if (next) { p.task = { ...p.task, to: next }; delete (p.task as { way?: string }).way; }
      continue;
    }
    if (p.at.deck === to.deck) { if (!contested(f, p.at)) step(p, to.place); continue; }
    const named = p.task.way, ways = waysTo(f, to).filter((w) => !named || w.id === named), way = ways.sort((a, b) => b.perMin - a.perMin)[0];
    go(f, p, way, to.deck);
  }
}

/** One place nearer, along the deck he is on. */
function step(p: Party, to: Place): void {
  const i = PLACES.indexOf(p.at.place), j = PLACES.indexOf(to);
  if (i === j) return;
  p.guns = false;
  p.moving = { to: PLACES[i + Math.sign(j - i)]!, left: FORM_S };
}

/** To the near end of a way, and over it. */
function go(f: DeckFight, p: Party, way: Way | undefined, deck: Side): void {
  if (!way || f.apart) return;
  const from = spotOf(way, other(deck)), to = spotOf(way, deck);
  if (!same(p.at, from)) { if (!contested(f, p.at) || p.broken) step(p, from.place); return; }
  p.guns = false;
  p.crossing = { way: way.id, from, to, left: p.men, due: 0, stalled: 0, over: 0, ...(f.parties.some((q) => q.embarked) ? { since: f.t } : {}) };
}

/** The way home that is nearest along her deck. */
const homeWay = (f: DeckFight, p: Party): Way | undefined => [...f.ways].sort((a, b) => Math.abs(PLACES.indexOf(a[p.at.deck]) - PLACES.indexOf(p.at.place)) - Math.abs(PLACES.indexOf(b[p.at.deck]) - PLACES.indexOf(p.at.place)) || b.perMin - a.perMin)[0];

/** The nearest place of the deck he is on where enemies stand. */
function nextOf(f: DeckFight, p: Party): Spot | undefined {
  const i = PLACES.indexOf(p.at.place);
  return PLACES.map((place, j) => ({ s: { deck: p.at.deck, place } as Spot, d: Math.abs(i - j) })).filter((x) => x.d > 0 && sideIn(f, other(p.side), x.s) > 0).sort((a, b) => a.d - b.d)[0]?.s;
}

function arrive(f: DeckFight, p: Party, from: Spot, to: Spot, rng: Rng, ev: FightEvent[]): void {
  const enemy = sideIn(f, other(p.side), to), friends = sideIn(f, p.side, to);
  p.at = to; p.came = from;
  if (enemy && !friends) { ev.push({ type: "contact", at: to }); close(f, to, rng, ev); }
}

/** Men first closing in a place: every loaded musket there is fired once. */
function close(f: DeckFight, s: Spot, rng: Rng, ev: FightEvent[]): void {
  const hits: Record<Side, number> = { ours: 0, hers: 0 };
  for (const p of f.parties) {
    if (!p.loaded || !p.muskets || !menIn(p, s)) continue;
    hits[p.side] += Math.min(p.muskets, menIn(p, s), 2 * frontOf(f, s)) * VOLLEY * (p.legs ?? 1);
    p.loaded = false;
  }
  strikeSide(f, "hers", s, about(hits.ours, rng), rng, ev);
  strikeSide(f, "ours", s, about(hits.hers, rng), rng, ev);
}

/** The share of a party who follow, by their nerve and whether they are led. */
export function follow(f: DeckFight, p: Party): number {
  if (p.broken) return 1;
  const x = Math.min(1, Math.max(0, (nerveOf(f, p) - FOLLOW.none) / (FOLLOW.all - FOLLOW.none)));
  return p.leader && !p.leader.up ? x * FOLLOW.leaderless : x;
}

/** Men of a side in a place who stand and fight: by the same rule as those who follow over a rail. The rest hang back. */
export const standIn = (f: DeckFight, side: Side, s: Spot): number => f.parties.reduce((n, p) => n + (p.side === side ? menIn(p, s) * follow(f, p) : 0), 0);

function cross(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  for (const p of f.parties) {
    const c = p.crossing;
    if (!c || p.gone) continue;
    // Called home, or going the other way after all: those over turn about.
    const homeward = c.to.deck === p.side;
    if (p.task.kind === "home" && !homeward) { p.crossing = { ...c, from: c.to, to: c.from, left: p.men - c.left, due: 0, stalled: 0 }; if (p.crossing.left === 0) { p.at = c.from; delete p.crossing; } continue; }
    const before = (q: Party): boolean => (q.crossing!.since ?? 0) !== (c.since ?? 0) ? (q.crossing!.since ?? 0) < (c.since ?? 0) : f.parties.indexOf(q) < f.parties.indexOf(p);
    const way = f.ways.find((w) => w.id === c.way)!, others = f.parties.filter((q) => q !== p && q.crossing?.way === c.way && !q.gone && q.side === p.side && before(q)).length;
    if (others) continue; // one party at a time over a way
    const will = homeward ? 1 : follow(f, p);
    if (will <= 0.05) {
      if (c.stalled >= 0) { c.stalled += dt; if (c.stalled >= 20) {
        ev.push({ type: "hang-back", party: p.id });
        c.stalled = -1;
      } }
      if (c.stalled < 0 && c.left === p.men) { delete p.crossing; hold(p); } // not a man of them will go, or those who went are all down: the way is clear for others
      continue;
    }
    c.due += (way.perMin * will * (p.legs ?? 1) * dt) / 60;
    while (c.due >= 1 && c.left > 0 && !p.gone) {
      c.due -= 1;
      const manned = homeward ? 0 : Math.min(1, standIn(f, other(p.side), c.to) / frontOf(f, c.to));
      const struck = rng.next() < BETWEEN * (p.embarked ? 2 : 1) + AT_THE_SIDE * manned;
      if (struck) { strike(f, p, c.from, 1, rng, ev, c.over === 0 ? 0.34 : 0); if (p.gone) break; continue; }
      const first = c.over === 0, enemy = sideIn(f, other(p.side), c.to), friends = sideIn(f, p.side, c.to);
      c.left -= 1; c.over += 1;
      if (first && !homeward) {
        p.came = c.from;
        ev.push({ type: "over-first", party: p.id, to: c.to, way: c.way });
        if (enemy) {
          if (!friends) { ev.push({ type: "contact", at: c.to }); close(f, c.to, rng, ev); }
          // All at once for those who were not looking for it; a crew formed to meet them has it spread over the fight (melee).
          shock(f, other(p.side), "boarded", rng, ev, (q) => menIn(q, c.to) > 0 && (q.arms === "tools" || !!q.guns));
        }
      }
    }
    if (p.gone || p.crossing !== c || c.left > 0) continue;
    p.at = c.to; p.came = c.from;
    delete p.crossing;
    if (homeward) done(f, p, ev); else ev.push({ type: "over-all", party: p.id, to: p.at });
  }
}

/** A party back on its own deck. */
function done(f: DeckFight, p: Party, ev: FightEvent[]): void {
  p.task = { kind: "hold" };
  if (p.broken) { p.jolts += JOLT.placeLost; delete p.broken; } else p.fallen = 0; // in order, they bring their hurt with them
  ev.push({ type: "home", party: p.id, men: p.men, lost: p.began - p.men });
}

/** Musketry from men not engaged, and the guns that bear. */
function fire(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  for (const p of f.parties) {
    if (p.gone || !p.muskets || p.crossing || p.moving || p.lying || p.broken || contested(f, p.at)) continue;
    const s = targetOf(f, p);
    if (!s) continue;
    if (!p.loaded) { p.loaded = true; continue; }
    const enemy = other(p.side), lying = f.parties.filter((q) => q.side === enemy && menIn(q, s) > 0).every((q) => q.lying);
    const hits = lying ? SHOT_HITS.lying : s.deck !== p.at.deck && s.deck === enemy ? SHOT_HITS.bulwark : SHOT_HITS.open;
    const rounds = (Math.min(p.muskets, p.men, p.embarked && s.deck !== p.at.deck ? alongTheRail(f, p) : 2 * frontOf(f, p.at)) * (p.legs ?? 1) * ROUNDS * dt) / 60, up = f.tops?.[enemy];
    if (up && up.men > 0) {
      const n = Math.min(up.men, about(rounds * TOPS.drawn * TOPS.hit, rng));
      up.men -= n; f.decks[enemy].down += n;
    }
    firedOn(f, enemy, s);
    musketry(f, p.side, s, rounds * hits * (up && up.men > 0 ? 1 - TOPS.drawn : 1), rng, ev);
  }
  for (const g of f.guns) {
    if (f.t < g.ready || f.apart) continue;
    const p = partyBy(f, g.party);
    if (!p || p.gone || !p.guns || p.men < g.need || contested(f, { deck: g.side, place: g.at })) continue;
    const told = f.aim[g.side]?.grape;
    if (told !== g.bears.place) continue;
    // Never into their own people, but by order.
    if (sideIn(f, g.side, g.bears) > 0 && !f.aim[g.side]!.regardless) continue;
    const at = sideIn(f, other(g.side), g.bears) ? g.bears : besideIt(f, g);
    if (!at) continue;
    g.ready = f.t + SERVE_S * (Math.max(1, (g.full ?? 0) / p.men) / roomLeft(f.parties.reduce((n, q) => n + (q.embarked && !q.gone && q.at.deck === g.side && !q.crossing ? q.men : 0), 0), f.decks[g.side].company)); // fewer hands, slower; and soldiers about the deck
    firedOn(f, other(g.side), at);
    grape(f, g.side, at, rng, ev, at === g.bears ? 1 : REACH);
  }
}

/** Soldiers fire from as much of their own ship's rail as lies against the other. */
const alongTheRail = (f: DeckFight, p: Party): number => RAIL * Math.max(1, new Set(f.ways.map((w) => w[p.at.deck])).size);

const firedOn = (f: DeckFight, side: Side, s: Spot): void => { for (const p of f.parties) if (p.side === side && menIn(p, s) > 0) p.shotAt = f.t; };

/** The fullest place beside the one a gun bears on, with none of its own people there. */
function besideIt(f: DeckFight, g: DeckGun): Spot | undefined {
  const i = PLACES.indexOf(g.bears.place), enemy = other(g.side);
  return [i - 1, i + 1].filter((j) => j >= 0 && j < PLACES.length).map((j): Spot => ({ deck: g.bears.deck, place: PLACES[j]! })).filter((s) => sideIn(f, enemy, s) > 0 && sideIn(f, g.side, s) === 0).sort((a, b) => sideIn(f, enemy, b) - sideIn(f, enemy, a))[0];
}

/** One round of grape into a place, or into so much of it as the gun can reach: whoever stands there. */
export function grape(f: DeckFight, by: Side, s: Spot, rng: Rng, ev: FightEvent[], reach = 1): number {
  let struck = 0, own = 0;
  const came: FightEvent[] = []; // what it did is told after it
  for (const p of f.parties) {
    const here = menIn(p, s);
    if (!here) continue;
    const share = p.lying ? GRAPE.lying : p.guns ? GRAPE.spread : GRAPE.crowded, n = Math.min(GRAPE_MOST - struck, about(here * share * reach * (0.5 + rng.next()), rng));
    strike(f, p, s, n, rng, came);
    struck += n; if (p.side === by) own += n;
  }
  ev.push({ type: "grape", side: by, at: s, struck, ...(own ? { own } : {}) }, ...came);
  shock(f, other(by), "raked", rng, ev, (p) => menIn(p, s) > 0);
  if (sideIn(f, by, s) > 0) shock(f, by, "raked", rng, ev, (p) => menIn(p, s) > 0);
  return struck;
}

/** What a party's muskets fire at: the place told, if they can see it; else the nearest with enemies and none of their own. */
function targetOf(f: DeckFight, p: Party): Spot | undefined {
  const enemy = other(p.side), i = PLACES.indexOf(p.at.place), told = f.aim[p.side]?.muskets;
  const clear = (s: Spot) => sideIn(f, enemy, s) > 0 && sideIn(f, p.side, s) === 0;
  const near: Spot[] = [i - 1, i + 1].filter((j) => j >= 0 && j < 3).map((j) => ({ deck: p.at.deck, place: PLACES[j]! }));
  const over: Spot[] = f.apart ? [] : f.ways.filter((w) => Math.abs(PLACES.indexOf(w[p.at.deck]) - i) <= 1).map((w) => spotOf(w, other(p.at.deck)));
  const all = [...near, ...over].filter(clear);
  return all.find((s) => s.place === told) ?? all[0];
}

/** Men of a side in a place, and those who are coming over into it behind them: these press on, and both sides see them. */
const coming = (f: DeckFight, side: Side, s: Spot): number => f.parties.reduce((n, p) => n + (p.side !== side || p.gone ? 0 : p.crossing && same(p.crossing.to, s) && p.crossing.to.deck !== side ? p.men : menIn(p, s)), 0);

function melee(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  for (const deck of ["ours", "hers"] as const) for (const place of PLACES) {
    const s: Spot = { deck, place };
    if (!contested(f, s)) continue;
    const here = f.parties.filter((p) => menIn(p, s) > 0), n = { ours: sideIn(f, "ours", s), hers: sideIn(f, "hers", s) };
    const sides = new Set(here.filter((p) => p.side !== deck && p.came).map((p) => `${p.came!.deck}:${p.came!.place}`)).size, front = frontOf(f, s) * Math.max(1, sides);
    const stand = { ours: standIn(f, "ours", s), hers: standIn(f, "hers", s) };
    const fight = { ours: Math.min(stand.ours, front, UPON_ONE * n.hers), hers: Math.min(stand.hers, front, UPON_ONE * n.ours) };
    const arms = (side: Side) => here.filter((p) => p.side === side).reduce((x, p) => x + ((p.broken ? 0 : ARMS[p.arms] * (p.legs ?? 1)) * menIn(p, s)) / n[side], 0);
    const a = { ours: arms("ours"), hers: arms("hers") };
    // Men take turns at the front: a body tires by the share of it that fights at once, and three who will not give way do not wear out a hundred (B8, "Found").
    const turn = (side: Side): number => (stand[side] > 0 ? Math.min(1, fight[side] / stand[side]) : 1), turns = { ours: turn("ours"), hers: turn("hers") };
    strikeSide(f, "hers", s, about((CUT_DOWN * a.ours * fight.ours * dt) / 60, rng), rng, ev);
    strikeSide(f, "ours", s, about((CUT_DOWN * a.hers * fight.hers * dt) / 60, rng), rng, ev);
    for (const p of here) {
      if (p.gone) continue;
      p.guns = false;
      p.lying = false; // nobody is boarded lying down
      p.tired += (TIRES * turns[p.side] * dt) / 60;
      p.hand = (p.hand ?? 0) + dt;
      if (p.arms === "tools" && p.hand >= SNATCH_S) p.arms = "cutlass"; // they have snatched up something better by now
      if (p.broken) continue;
      const press = Math.min(PRESS.most, Math.max(PRESS.least, coming(f, other(p.side), s) / Math.max(1, coming(f, p.side, s))));
      // Fresh men stand for the length of a fight; flagging ones are gone in a minute, as at the guns (nerve.ts).
      const nerve = nerveOf(f, p), over = nerve < FLAGGING ? BREAKING_S : BOARDED_S;
      if (rng.next() < 1 - Maths.exp((-shockOdds("boarded", nerve, p.temper) * press * dt) / over)) breaks(f, p, ev);
    }
    // The place is won: those who hold it are the better for it.
    if (contested(f, s)) continue;
    const won: Side = sideIn(f, "ours", s) > 0 ? "ours" : "hers";
    if (sideIn(f, won, s) === 0) continue;
    const by = f.parties.find((p) => p.side === won && menIn(p, s) > 0)!;
    for (const p of f.parties) if (p.side === won && menIn(p, s) > 0) p.jolts = Math.max(-0.2, p.jolts - LIFT.placeTaken);
    ev.push({ type: "taken-place", party: by.id, at: s });
  }
}

function holdFast(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  if (f.apart) { cutOff(f, ev); return; }
  if (f.lashing && !f.roped) {
    f.lashing.left -= dt;
    if (f.lashing.left <= 0) { f.lashings.push(f.lashings.includes("fore") ? "after" : "fore"); ev.push({ type: "lashed", side: f.lashing.side }); delete f.lashing; delete f.parting; }
  }
  if (f.axes !== undefined) {
    f.axes -= dt;
    if (f.axes <= 0) { delete f.axes; delete f.lashing; f.lashings = []; f.parting ??= PART.apartS; }
  }
  if (f.parting !== undefined) {
    if (!f.roped) f.parting -= dt;
    if (f.parting > 0) return;
    f.apart = true;
    ev.push({ type: "apart", across: f.parties.reduce((n, p) => n + across(p), 0) });
    for (const p of f.parties) {
      if (!p.crossing || p.gone) continue;
      // Those on either side stay there: a party cut in two is counted with those who are over, and the rest go back to their stations.
      const over = across(p), home = p.men - over, far = p.crossing.to.deck === p.side ? p.crossing.from : p.crossing.to;
      delete p.crossing;
      if (!over) { p.at = { deck: p.side, place: p.at.place }; hold(p); continue; }
      if (home) f.parties.push({ ...p, id: `${p.id}:home`, men: home, began: home, at: { deck: p.side, place: "waist" }, task: { kind: "hold" }, jolts: p.jolts, ...(p.leader ? { leader: undefined } : {}) } as Party);
      p.men = over; p.at = far;
    }
    cutOff(f, ev);
    return;
  }
  if (f.roped) return;
  for (const id of [...f.lashings]) {
    const s: Spot = { deck: "hers", place: f.lashedAt?.[id] ?? (id === "fore" ? "waist" : "quarterdeck") }, cutting = f.cuts !== "not" && f.coded.includes("hers") && !boardsUs(f) && sideIn(f, "hers", s) >= PART.lashMen && sideIn(f, "ours", s) === 0;
    const covered = f.aim.ours?.muskets === s.place ? PART.covered : 1; // men cutting are what our muskets are told to fire at
    if (rng.next() < 1 - Maths.exp((-(PART.swell + (cutting ? (f.cuts === "hard" ? PART.leaves : PART.cut) * covered : 0)) * dt) / 60)) {
      f.lashings.splice(f.lashings.indexOf(id), 1);
      ev.push({ type: "lashing-parted", lashing: id, left: f.lashings.length });
      if (!f.lashings.length) f.parting = PART.apartS;
    }
  }
}

/** She wants the ships together: her own people are over, or told to go. */
const boardsUs = (f: DeckFight): boolean => f.parties.some((p) => p.side === "hers" && !p.gone && p.task.kind === "take" && p.task.to.deck === "ours");

/** With no way back, broken men give themselves up; the others are told of once. */
function cutOff(f: DeckFight, ev: FightEvent[]): void {
  for (const p of f.parties) {
    if (p.gone || !across(p)) continue;
    if (p.broken) { p.gone = "taken"; p.taken = p.men; ev.push({ type: "surrendered", party: p.id, men: p.men }); continue; }
    if (p.task.kind === "home") { p.task = { kind: "take", to: p.at, on: true }; }
    if (!f.helpAt[`cut:${p.id}`]) { f.helpAt[`cut:${p.id}`] = f.t; ev.push({ type: "cut-off", party: p.id, men: p.men }); }
  }
}

function colours(f: DeckFight, dt: number, rng: Rng, ev: FightEvent[]): void {
  for (const side of ["ours", "hers"] as const) {
    const d = f.decks[side], s: Spot = { deck: side, place: "quarterdeck" };
    d.held = sideIn(f, other(side), s) > 0 && sideIn(f, side, s) === 0 ? d.held + dt : 0;
    if (!d.colours || d.held < COLOURS_S) continue;
    d.colours = false;
    ev.push({ type: "colours-down", side });
    for (const p of f.parties) if (p.side === side && !p.gone) p.jolts += JOLT.coloursDown;
    shock(f, side, "captain-down", rng, ev);
  }
}

/** Men of a side who still stand on their own deck. */
export const standing = (f: DeckFight, side: Side): number => PLACES.reduce((n, place) => n + sideIn(f, side, { deck: side, place }), 0) + f.parties.reduce((n, p) => n + (p.side === side && !p.gone && p.moving && p.at.deck === side ? p.men : 0), 0);

function finish(f: DeckFight, ev: FightEvent[]): void {
  for (const side of ["hers", "ours"] as const) {
    const d = f.decks[side], theirs = PLACES.some((place) => sideIn(f, other(side), { deck: side, place }) > 0);
    if (theirs && standing(f, side) === 0) return end(f, ev, "carried", side);
    const below = f.parties.reduce((n, p) => n + (p.side === side && p.gone === "below" ? p.men : 0), 0);
    if (!f.coded.includes(side)) continue;
    // With us aboard her or coming he fights to the last that anybody does; and what he has borne then, he has borne: he thinks of striking when more fall.
    const all = aboardHer(d), lost = allDown(d) + below, beset = theirs || f.parties.some((p) => p.side !== side && !p.gone && p.crossing?.to.deck === side), borne = f.borne?.[side] ?? d.before + (d.troopsBefore ?? 0);
    if (lost >= STRIKES * all) return end(f, ev, theirs ? "carried" : "struck", side);
    if (beset) (f.borne ??= {})[side] = lost;
    else if (f.bears?.[side] !== undefined && lost > borne && lost >= f.bears[side]! * all) return end(f, ev, "struck", side);
  }
  if (f.apart && !f.onward && !f.parties.some((p) => across(p) > 0)) end(f, ev, "parted");
}

function end(f: DeckFight, ev: FightEvent[], how: "carried" | "struck" | "parted", side?: Side): void {
  f.over = side ? { how, side } : { how };
  ev.push({ type: "over", how, ...(side ? { side } : {}) });
}

/** A body that sees hardly anybody on the deck across a way from it, and has not been fired on for some time, goes over to it at a walk; and is a body like another once it is met. */
function walkOver(f: DeckFight, side: Side): void {
  for (const p of f.parties) if (p.walks && (p.gone || p.broken || engaged(f, p) || p.at.deck !== side || (!p.crossing && p.task.kind === "hold"))) delete p.walks;
  if (f.apart || f.t < EMPTY.quietS || f.parties.some((p) => p.side === side && !p.gone && (p.crossing || across(p) > 0))) return;
  const enemy = other(side);
  if (EMPTY.odds * (standing(f, enemy) + (f.hands?.[enemy] ?? 0)) >= standing(f, side)) return;
  for (const p of f.parties) {
    if (p.side !== side || p.gone || p.broken || p.moving || p.lying || p.at.deck !== side || p.task.kind !== "hold" || contested(f, p.at) || f.t - (p.shotAt ?? 0) < EMPTY.quietS) continue;
    const way = f.ways.filter((w) => w[side] === p.at.place).sort((a, b) => b.perMin - a.perMin)[0];
    if (!way) continue;
    p.walks = true; p.guns = false;
    if (p.arms === "tools") p.arms = "cutlass";
    send(p, { deck: enemy, place: way[enemy] }, { way: way.id, on: true });
    return;
  }
}

/**
 * What a side does of itself, for a captain who is coded: a party goes to the help of the next one that is attacked,
 * after HELP_S, but somebody is kept where another way lies open; and her guns fire on a crowd of ours that she can bear on.
 */
function think(f: DeckFight, side: Side): void {
  for (const place of PLACES) {
    const s: Spot = { deck: side, place }, key = `${side}:${place}`;
    if (sideIn(f, other(side), s) === 0) { delete f.helpAt[key]; continue; }
    const since = (f.helpAt[key] ??= f.t);
    if (f.t - since < HELP_S) continue;
    const i = PLACES.indexOf(place);
    const free = f.parties.filter((p) => p.side === side && !p.gone && !p.moving && !p.crossing && !p.broken && p.at.deck === side && p.at.place !== place && p.task.kind === "hold" && !contested(f, p.at))
      .sort((a, b) => Math.abs(PLACES.indexOf(a.at.place) - i) - Math.abs(PLACES.indexOf(b.at.place) - i));
    // One party stays forward while our people could still come over there.
    const forward = f.parties.filter((p) => p.side === side && !p.gone && p.at.deck === side && p.at.place === "forecastle");
    const p = free.find((x) => x.at.place !== "forecastle" || forward.length > 1 || place === "waist" || f.apart);
    if (!p) continue;
    send(p, s);
    if (p.arms === "tools") p.arms = "cutlass";
    f.helpAt[key] = f.t;
  }
  // Nobody leaves a quarterdeck empty for long: a party driven off it by fire goes back when its nerve has.
  for (const p of f.parties) if (p.side === side && !p.gone && !p.moving && !p.crossing && !p.broken && p.task.kind === "hold" && p.fell && p.came && p.came.deck === side && !contested(f, p.at)
    && sideIn(f, other(side), p.came) === 0 && nerveOf(f, p) >= FLAGGING + 0.1) { const back = p.came; delete p.fell; send(p, back); }
  // Her guns: at the fullest place of ours that one of them bears on.
  const best = f.guns.filter((g) => g.side === side).map((g) => ({ g, n: sideIn(f, other(side), g.bears) })).filter((x) => sideIn(f, side, x.g.bears) === 0).sort((a, b) => b.n - a.n)[0];
  if (best && best.n > 0) (f.aim[side] ??= {}).grape = best.g.bears.place;
}

/** A fight about to begin: the ships fast, everybody at his place. */
export function createFight(o: Pick<DeckFight, "ways"> & Partial<Pick<DeckFight, "guns" | "lashings" | "lashedAt" | "coded" | "aim">> & {
  decks: Record<Side, { beam: number; company: number; before: number; captain?: boolean; captainName?: string }>;
  parties: (Omit<Party, "began" | "jolts" | "tired" | "task" | "loaded" | "muskets"> & Partial<Pick<Party, "muskets" | "loaded" | "task" | "began">>)[];
}): DeckFight {
  const deck = (d: { beam: number; company: number; before: number; captain?: boolean; captainName?: string }): Deck => ({ beam: d.beam, company: d.company, before: d.before, down: d.before, captain: { name: d.captainName ?? "the captain", up: d.captain ?? true }, colours: true, held: 0 });
  return {
    t: 0, decks: { ours: deck(o.decks.ours), hers: deck(o.decks.hers) }, ways: o.ways, guns: o.guns ?? [], lashings: o.lashings ?? ["fore", "after"], ...(o.lashedAt ? { lashedAt: o.lashedAt } : {}), aim: o.aim ?? {}, coded: o.coded ?? ["hers"], helpAt: {},
    parties: o.parties.map((p) => ({ task: { kind: "hold" }, muskets: 0, loaded: true, began: p.men, lost: Math.min(1, o.decks[p.side].before / Math.max(1, o.decks[p.side].company)), ...p, jolts: 0, tired: 0 })),
  };
}
