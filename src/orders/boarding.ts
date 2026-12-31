/**
 * A ship fast alongside, and the people going across (docs/design/boarding-while-fighting.md, B1): the fight on deck (deck-fight.ts) set in the world, with
 * what the captain may order and what is seen and heard of it from his own quarterdeck. Its level alone (`World.handToHand`).
 *
 * What stands in for later steps: the ships are fast when it begins, and are held as they lie until the lashings go (B2 and B3 give them bodies); neither
 * ship's guns fire but by this module, for the sides are touching.
 *
 * Mr Lisle, the second lieutenant, leads the first party; the boatswain the second. The captain leads neither (question 1 is the user's): `LEADS` is where he would be put.
 */
import { Rng, type RngState } from "../core/rng.ts";
import { PAR_TEMPER, type Temper } from "../crew/company.ts";
import {
  across, contested, createFight, hold, lash, menIn, nerveOf, partyBy, PART, recall, send, sideIn, standing, stepFight, waysTo,
  type DeckFight, type FightEvent, type Party, type Place, type Side, type Spot, type Way,
} from "./deck-fight.ts";
import type { GameEvent } from "./types.ts";
import { ours, seedFor, type World } from "./world.ts";

export type Band = "first" | "second";
export const LEADS: Readonly<Record<Band, string>> = { first: "Mr Lisle", second: "Mr Coombe" };

/** From the word to the men standing armed in the waist (s; ESTIMATE: they were told off by the quarter bill, and warned). */
export const MUSTER_S = 60;
/** A careful captain calls his people from the guns so long (s) after he sees our boarders formed; they go back so long after there is nothing to see. */
export const HE_CALLS_S = 40, HE_SENDS_BACK_S = 60;
/** Men taken from each gun's crew for the first party (Smyth, and Douglas), and the sail trimmers who go with them; the second party is of trimmers. */
export const FROM_THE_GUNS = 18, TRIMMERS_FIRST = 18, SECOND = 28;
/** News of her far end comes by a runner or by shouting, so long after (s). */
export const RUNNER_S = 15;
/** A party back from a rush and left standing so long (s) lies down. */
export const IDLE_S = 45;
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
  news: { at: number; data: Record<string, unknown>; significance: 1 | 2 | 3 }[];
  /** How far off his guess of her numbers is: one draw for the fight. */
  guess: number;
  ended?: { how: "carried" | "struck" | "parted" | "lost"; t: number };
}

/** The three ways across, as she lies in the level: she ran in on the enemy's larboard quarter and swung alongside, a third of a length astern of her. */
export const WAYS: readonly Way[] = [
  { id: "gangway", name: "the gangway", ours: "waist", hers: "quarterdeck", perMin: 25 },
  { id: "chains", name: "the fore chains", ours: "forecastle", hers: "waist", perMin: 10 },
  { id: "bowsprit", name: "the bowsprit", ours: "forecastle", hers: "forecastle", perMin: 8 },
];

export interface BoardingSetup {
  enemy: string;
  /** Our people: at quarters, and down already. */
  ours: { company: number; down: number; temper?: Temper; beam: number };
  hers: { company: number; down: number; temper: Temper; beam: number; soldiers: number };
  careful: boolean;
  lies: HandToHand["lies"];
}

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
  b.dice = rng.getState();
  return b;
}

/** Our people across, by party. */
export const overThere = (f: DeckFight): number => f.parties.reduce((n, p) => n + (p.side === "ours" ? across(p) : 0), 0);

export const bandOf = (b: HandToHand, id: Band): Party | undefined => partyBy(b.fight, id);

/** Whether a party of ours can be sent now, or why not. */
export type SendAnswer = { ok: true; band: Band; to: Place; calls?: true; from: Place } | { ok: false; why: "no-ship" | "none-left" | "over" | "gone" | "apart" | "broken"; band: Band };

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

/** The men of a party come up: taken from the guns and the trimmers, and formed in the waist. */
function forms(b: HandToHand, id: Band): Party {
  const f = b.fight, guns = partyBy(f, "guns"), fromGuns = id === "first" && guns && !guns.gone ? Math.min(FROM_THE_GUNS, Math.floor(guns.men / 2)) : 0, trims = Math.min(id === "first" ? TRIMMERS_FIRST : SECOND, b.trimmers);
  if (fromGuns) { guns!.men -= fromGuns; guns!.began -= fromGuns; }
  b.trimmers -= trims;
  const men = fromGuns + trims, p: Party = {
    id, side: "ours", name: `${LEADS[id]}'s party`, men, began: men, arms: "cutlass", muskets: Math.round(men / 4), loaded: true, temper: partyBy(f, "guns")?.temper ?? PAR_TEMPER,
    at: { deck: "ours", place: "waist" }, task: { kind: "hold" }, leader: { name: LEADS[id], up: true }, jolts: 0, tired: 0,
  };
  f.parties.push(p);
  return p;
}

/** "Boarders away": a party goes over, by the way to the place named. Not yet called, it is called, and goes as soon as it is formed. */
export function sendBand(world: World, id: Band, to: Place = "quarterdeck"): SendAnswer {
  const b = world.handToHand;
  if (!b || b.ended) return { ok: false, why: "no-ship", band: id };
  if (b.fight.apart || b.fight.parting !== undefined) return { ok: false, why: "apart", band: id };
  const p = bandOf(b, id), way = waysTo(b.fight, { deck: "hers", place: to })[0]!;
  if (!p) {
    if (callBand(world, id) === "none") return { ok: false, why: "none-left", band: id };
    b.band[id]!.up = true;
    b.told[`to:${id}`] = PLACE_NO[to];
    return { ok: true, band: id, to, from: way.ours, calls: true };
  }
  if (p.gone) return { ok: false, why: "gone", band: id };
  if (p.broken) return { ok: false, why: "broken", band: id };
  if (!p.leader?.up) p.leader = { name: "a master's mate", up: true };
  if (across(p) === p.men && !p.crossing) { send(p, { deck: "hers", place: to }, { on: true }); return { ok: true, band: id, to, from: way.ours }; }
  if (p.crossing) return { ok: false, why: "over", band: id };
  p.lying = false;
  send(p, { deck: "hers", place: to }, { on: true });
  return { ok: true, band: id, to, from: way.ours };
}

const PLACE_NO: Record<Place, number> = { forecastle: 0, waist: 1, quarterdeck: 2 };
const NO_PLACE: readonly Place[] = ["forecastle", "waist", "quarterdeck"];

/** The marines sent over after the boarders, or held to their muskets. */
export function sendMarines(world: World, to: Place = "quarterdeck"): SendAnswer {
  const b = world.handToHand, p = b && partyBy(b.fight, "marines");
  if (!b || b.ended || !p) return { ok: false, why: "no-ship", band: "first" };
  if (b.fight.apart || b.fight.parting !== undefined) return { ok: false, why: "apart", band: "first" };
  if (p.gone) return { ok: false, why: "gone", band: "first" };
  if (p.crossing || across(p)) return { ok: false, why: "over", band: "first" };
  send(p, { deck: "hers", place: to }, { on: true });
  return { ok: true, band: "first", to, from: "waist" };
}

/** Lie down behind the bulwark, or stand up. Those over there do neither. Returns how many it was said to. */
export function lieDown(world: World, down: boolean): number {
  const b = world.handToHand;
  if (!b) return 0;
  const who = b.fight.parties.filter((p) => p.side === "ours" && !p.gone && !p.guns && p.at.deck === "ours" && !p.crossing && (p.id === "first" || p.id === "second"));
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
  for (const id of ["first", "second", "marines"] as const) {
    const p = partyBy(b.fight, id);
    if (!p || p.gone) { if (id !== "marines" && b.band[id]?.up) { delete b.band[id]!.up; out.stayed++; } continue; }
    if (across(p) || p.crossing) { out.over += across(p); recall(p); } else if (p.task.kind === "take") { hold(p); out.stayed += p.men; }
  }
  return out;
}

export type GrapeAnswer = "aye" | "no-bear" | "own-people" | "no-crews" | "nobody" | "apart";
/** "Clear her quarterdeck with grape": what bears on that place, from now till it is told otherwise. None bears on her forecastle as she lies. */
export function grapeAt(world: World, at: Place | null): GrapeAnswer {
  const b = world.handToHand;
  if (!b) return "apart";
  const aim = (b.fight.aim.ours ??= {});
  if (at === null) { delete aim.grape; return "aye"; }
  if (b.fight.apart) return "apart";
  const gun = b.fight.guns.find((g) => g.side === "ours" && g.bears.place === at), p = partyBy(b.fight, "guns");
  if (!gun) return "no-bear";
  if (!p || p.gone || p.men < gun.need) return "no-crews";
  if (sideIn(b.fight, "ours", { deck: "hers", place: at })) return "own-people";
  aim.grape = at;
  return sideIn(b.fight, "hers", { deck: "hers", place: at }) ? "aye" : "nobody";
}

/** "Marines, fire at her quarterdeck": the muskets go for that place while they can see it clear of our own people. */
export function musketsAt(world: World, at: Place): void { if (world.handToHand) (world.handToHand.fight.aim.ours ??= {}).muskets = at; }

/** "Keep her fast": another lashing passed. */
export function keepFast(world: World): "passing" | "already" | "apart" | "enough" {
  const b = world.handToHand;
  if (!b || b.fight.apart) return "apart";
  if (b.fight.lashing) return "already";
  delete b.fight.axes;
  if (b.fight.lashings.length > 2) return "enough";
  return lash(b.fight, "ours") ? "passing" : "enough";
}

/** "Cut her clear": with men of ours over there it is asked once. */
export function cutClear(world: World): { how: "cutting" | "asks" | "apart"; over: number } {
  const b = world.handToHand, over = b ? overThere(b.fight) : 0;
  if (!b || b.fight.apart || b.fight.parting !== undefined) return { how: "apart", over };
  const going = b.fight.parties.some((p) => p.side === "ours" && !p.gone && !!p.crossing);
  if ((over || going) && b.told.leave === undefined) { b.told.leave = world.t; return { how: "asks", over }; }
  b.fight.axes ??= PART.axes;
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

/** What the first lieutenant makes of her before the boarders go: from the men he can see, and whether they stand to their guns or at the rail. */
export function assess(b: HandToHand): { seen: number; aft: number; formed: boolean; soon: boolean } {
  const f = b.fight, seen = PLACES_OF.reduce((n, place) => n + seenIn(b, { deck: "hers", place }), 0), aft = seenIn(b, { deck: "hers", place: "quarterdeck" });
  const one = partyBy(f, "first"), ready = one && !one.gone ? one.men : FROM_THE_GUNS + TRIMMERS_FIRST;
  const down = Math.round((f.decks.hers.down / f.decks.hers.company) * 100) / 100;
  return { seen, aft, formed: !!b.called, soon: aft >= 14 && (down * b.guess < 0.35 || aft > ready) };
}

/** What the first lieutenant would have the captain do now, by what he can see: `present/boarding-words.ts` says it. */
export type Counsel = "apart" | "lash" | "back-up" | "fight-on" | "no-more" | "soon" | "second" | "go";
export function counsel(b: HandToHand): Counsel {
  const f = b.fight, first = bandState(b, "first"), second = bandState(b, "second"), may = (x: string) => x !== "gone" && x !== "over";
  if (f.apart) return "apart";
  if (overThere(f)) return f.lashings.length < 2 && !f.lashing ? "lash" : may(second) ? "back-up" : "fight-on";
  const men = (x: Band, called: string, told: number) => (called === "stations" || called === "coming" ? told : called === "gone" ? 0 : partyBy(f, x)?.men ?? 0);
  const one = men("first", first, FROM_THE_GUNS + TRIMMERS_FIRST), two = men("second", second, SECOND), a = assess(b);
  // Two and a half to one is more than he would send anybody against.
  if (one + two < 10 || a.seen > 2.5 * (one + two)) return "no-more";
  if (a.soon) return "soon";
  return one < 24 && second === "stations" ? "second" : "go";
}

/** One step of it, and what is told. */
export function stepBoarding(world: World, dt: number): GameEvent[] {
  const b = world.handToHand;
  if (!b) return [];
  const f = b.fight, t = world.t, out: GameEvent[] = [];
  const tell = (data: Record<string, unknown>, significance: 1 | 2 | 3 = 1, stop = false, who = "first-lieutenant"): void => { if (stop || significance > 1) { b.told.last = t; if (data.what !== "lull") delete b.told.lulls; } out.push({ t, type: "DeckFight", significance, data: { who, ...data, ...(stop ? { stop } : {}) } }); };
  lieAlongside(world, b, dt);
  if (b.ended) return out;
  if (b.told.began === undefined) { b.told.began = t; tell({ what: "opening" }, 2, true); }
  for (const id of ["first", "second"] as const) {
    const w = b.band[id];
    if (!w || bandOf(b, id) || t < w.ready) continue;
    const p = forms(b, id), up = w.up;
    if (b.told.lie) p.lying = true;
    if (up) { send(p, { deck: "hers", place: NO_PLACE[b.told[`to:${id}`] ?? 2]! }, { on: true }); tell({ what: "goes", band: id, men: p.men }); }
    else { const a = assess(b); tell({ what: "formed", band: id, men: p.men, guns: partyBy(f, "guns")?.men ?? 0, ...a, first: b.told.opinion === undefined }, 2, id === "first"); b.told.opinion = t; }
  }
  // Back from a beaten rush and given nothing to do, they get down out of the fire without being told.
  for (const p of f.parties) if (p.side === "ours" && (p.id === "first" || p.id === "second")) {
    const key = `idle:${p.id}`;
    if (p.gone || p.lying || p.broken || p.crossing || p.task.kind !== "hold" || across(p) || b.told[`home:${p.id}`] === undefined) { delete b.told[key]; continue; }
    if (t - (b.told[key] ??= t) >= IDLE_S) p.lying = true;
  }
  herCaptain(world, b, tell);
  const rng = Rng.fromState(b.dice);
  for (const e of stepFight(f, dt, rng)) said(b, t, e, tell);
  b.dice = rng.getState();
  b.news = b.news.filter((n) => { if (t < n.at) return true; tell(n.data, n.significance, n.data.stop === true); return false; });
  const r = ours(world).rulings, c = boardingCost(b); // the surgeon's count is of all her people
  if (r) { const before = Math.round(c.before / 3); r.killed = before + c.killed; r.wounded = c.before - before + c.wounded; }
  // Nothing new these two minutes: how it stands, and what he would do.
  if (!f.over && t - (b.told.last ?? t) >= LULL_S * Math.min(3, 1 + (b.told.lulls ?? 0))) {
    const mind = counsel(b), again = b.mind === mind;
    b.mind = mind; b.told.lulls = (b.told.lulls ?? 0) + 1;
    tell({ what: "lull", ...(again ? { again } : {}) }, 2, true);
  }
  if (f.over && !b.ended) finish(world, b, tell);
  return out;
}

type Tell = (data: Record<string, unknown>, significance?: 1 | 2 | 3, stop?: boolean, who?: string) => void;

/** Her captain sees our boarders formed: a careful one calls his people from the guns to the rail, and sends them back when there is nothing to see. */
function herCaptain(world: World, b: HandToHand, tell: Tell): void {
  const f = b.fight, up = f.parties.some((p) => p.side === "ours" && (p.id === "first" || p.id === "second") && !p.gone && !p.lying && (p.at.deck === "ours" || p.crossing || across(p) > 0));
  const crews = f.parties.filter((p) => p.side === "hers" && !p.gone && (p.id === "their guns' crews" || p.id === "their forecastle men"));
  if (up) { b.sees ??= world.t; delete b.hides; } else { b.hides ??= world.t; delete b.sees; }
  if (!b.called && b.careful && b.sees !== undefined && world.t - b.sees >= HE_CALLS_S && f.decks.hers.captain.up) {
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

/** She lies where she lay while she is fast, and opens when she is clear. */
function lieAlongside(world: World, b: HandToHand, dt: number): void {
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy);
  if (!v) return;
  if (b.fight.apart && Math.abs(b.lies.y) < CLEAR) b.lies.y += Math.sign(b.lies.y || 1) * OPENS * dt;
  const h = (me.ship.heading * Math.PI) / 180, { x, y, dh } = b.lies; // x ahead, y to starboard
  v.ship.x = me.ship.x + x * Math.sin(h) + y * Math.cos(h);
  v.ship.y = me.ship.y + x * Math.cos(h) - y * Math.sin(h);
  v.ship.heading = (me.ship.heading + dh + 360) % 360;
  v.ship.u = me.ship.u; v.ship.v = me.ship.v;
}

/** An event of the fight as it reaches the quarterdeck: what is near is seen, and what is at her far end is heard of. */
function said(b: HandToHand, t: number, e: FightEvent, tell: Tell): void {
  const f = b.fight, p = "party" in e ? partyBy(f, e.party) : undefined, mine = p?.side === "ours", band = p?.id;
  const later = (data: Record<string, unknown>, significance: 1 | 2 | 3, stop = false): void => { b.news.push({ at: t + RUNNER_S, data: { ...data, ...(stop ? { stop } : {}) }, significance }); };
  switch (e.type) {
    case "over-first": if (mine) tell({ what: "over-first", band, way: e.way, at: e.to.place }, 2); return;
    case "over-all": if (mine) tell({ what: "over-all", band, men: p!.men }, 1); return;
    case "hang-back": if (mine) tell({ what: "hang-back", band, over: across(p!), leader: !!p!.leader?.up, bows: p!.at.place === "forecastle" || (p!.task.kind !== "home" && "to" in p!.task && p!.task.to.place === "forecastle") }, 2, true); return;
    case "contact": return;
    case "taken-place": {
      if (e.at.deck !== "hers") return;
      const had = `ours:${e.at.place}`;
      if (!mine) { delete b.told[had]; return tell({ what: "driven", at: e.at.place }, 1); }
      if (b.told[had]) return tell({ what: "held", at: e.at.place }, 1);
      b.told[had] = 1;
      return (e.at.place === "quarterdeck" ? tell : later)({ what: "taken", band, at: e.at.place, left: PLACES_OF.filter((x) => sideIn(f, "hers", { deck: "hers", place: x }) > 0) }, 2, true);
    }
    case "fell-back":
      if (!mine && t - (b.told[`back:${e.from.place}`] ?? -1e9) > (e.to ? 1e8 : 120)) { b.told[`back:${e.from.place}`] = t; (e.from.place === "forecastle" ? later : tell)({ what: "they-give", from: e.from.place, ...(e.to ? { to: e.to.place } : {}) }, 1); }
      return;
    case "broke": if (mine) tell({ what: "ours-break", band, at: e.at.place, over: across(p!) }, 2, true); else tell({ what: "they-break" }, 1); return;
    case "home": if (mine) b.told[`home:${band}`] = t; if (mine) tell({ what: "home", band, men: e.men, lost: e.lost }, 2, true); return;
    case "cut-off": if (mine) tell({ what: "cut-off", men: e.men }, 3, true); return;
    case "surrendered": if (mine) later({ what: "surrendered", men: e.men }, 2); return;
    case "leader-down": if (mine && e.name === LEADS.first) b.told.lisle = t; if (mine) (p!.at.deck === "ours" || sideIn(f, "ours", { deck: "hers", place: "quarterdeck" }) ? tell : later)({ what: "leader-down", band, name: e.name }, 2); return;
    case "captain-down": if (e.side === "hers") tell({ what: "captain-down" }, 2); return;
    case "grape":
      if (e.side === "ours") tell({ what: "grape-ours", at: e.at.place, struck: Math.round(e.struck * b.guess), left: seenIn(b, e.at) }, 2);
      else { const n = (b.told.hit ?? 0) + 1; b.told.hit = n; tell({ what: "grape-hers", at: e.at.place, struck: e.struck, formed: ["first", "second"].some((id) => { const q = partyBy(f, id); return !!q && !q.gone && !q.lying && !q.crossing && menIn(q, e.at) > 0; }) }, e.struck >= 4 ? 2 : 1); }
      return;
    case "colours-down": if (e.side === "hers") tell({ what: "colours" }, 2); return;
    case "lashing-parted": tell({ what: "lashing", left: e.left, over: overThere(f), aft: e.lashing === "after" }, 2, e.left === 0); return;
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

export interface Cost { killed: number; wounded: number; taken: number; hersDown: number; hersLeft: number; before: number }
/** What it cost: about one in three of those down is dead. */
export function boardingCost(b: HandToHand): Cost {
  const d = b.fight.decks, down = d.ours.down - d.ours.before, taken = b.fight.parties.reduce((n, p) => n + (p.side === "ours" ? p.taken ?? 0 : 0), 0);
  const killed = Math.round(down / 3);
  return { killed, wounded: down - killed, taken, hersDown: d.hers.down, hersLeft: standing(b.fight, "hers"), before: d.ours.before };
}

/** Why the ship cannot be steered or sailed: she is fast to the other. */
export const FAST_TO_HER = "We're fast to her, sir. She'll go where the pair of us go, till one of us is cut loose. (keep her fast; or cut her clear)";
export const heldFast = (world: World): boolean => !!world.handToHand && !world.handToHand.ended && !world.handToHand.fight.apart;
/** The enemy alongside, fast or just clear and going off: she lies against us by intent, and it is no collision. */
export const fastTo = (world: World, id: string): boolean => world.handToHand?.enemy === id;
/** The truth of one side's parties for the god view: how many, where, of what heart, and what they are about. Null when there is no such fight. */
export function partiesDoing(world: World, id: string): string | null {
  const b = world.handToHand, me = ours(world).id, side: Side | null = !b ? null : id === b.enemy ? "hers" : id === me ? "ours" : null;
  if (!b || !side) return null;
  return b.fight.parties.filter((p) => p.side === side && !p.gone && p.men > 0).map((p) => {
    const over = across(p), at = `${p.at.deck === side ? "own" : side === "ours" ? "her" : "our"} ${p.at.place}`;
    return `${LEADS[p.id as Band] ?? p.id} ${p.men}${over && over < p.men ? ` (${over} across)` : ""}, ${at}, nerve ${nerveOf(b.fight, p).toFixed(1)}${p.broken ? ", broken" : p.lying ? ", lying down" : p.guns ? ", at the guns" : ""}`;
  }).join("; ") || "nobody";
}
