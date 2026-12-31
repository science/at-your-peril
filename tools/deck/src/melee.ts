/**
 * The men of a fight on deck (docs/design/boarding-while-fighting.md, B9). The frame says how many of each body he sees, where, and what they are about
 * (`PovFrame.fight`, src/present/deck-seen.ts); here each of them is a man, kept from one frame to the next, with a place of his own to stand in (ground.ts), a way
 * to go, somebody before him, and a deck to lie on when he falls. Both views draw the same men (band.ts, fine/). Pure: no Three.js, no chance but a hash of
 * who he is, and the clock is the game's, so that they stand still when it does (test/deck/melee.test.ts).
 *
 * In a disorder, as it was: nobody is drawn up. The places nearest where they came over are the boarders', the next beyond them the others', and the line
 * between them is wherever that leaves it.
 */
import type { ShipShape } from "../../../src/ship/shape.ts";
import type { DeckSeen, SeenBody } from "../../../src/present/deck-seen.ts";
import { deckAt } from "./crew.ts";
import { crossingAt, groundOf, gunsBetween, inHers, inOurs, outOfThings, placeOf, railAt, waistBlock, type At, type Crossing, type Ground, type Lie, type Place } from "./ground.ts";
import { railTopAt } from "./rail.ts";
import { levelsOf, mastAt, sideAt } from "./rigging.ts";

export type Side = "ours" | "hers";
/**
 * Decided for now, and each to be changed here (B9; the user's to settle). The fallen lie where they fell till it is over ("stay"), or are carried below
 * after so many seconds. When more lie on a deck than are drawn there (LIMITS), those who fell first are carried below in any case. The captain's view keeps to his own quarterdeck: nothing here moves it.
 */
export const DECIDED: { fallen: "stay" | number } = { fallen: "stay" };
/** The most men drawn on their feet, and the most lying on a deck: on the plain view's weak machine, and in the new one. */
export const LIMITS = { plain: { most: 200, fallen: 24 }, fine: { most: 220, fallen: 30 } } as const;

export type Act = "stand" | "gun" | "guard" | "fight" | "aim" | "load" | "run" | "over" | "lie" | "kneel" | "fallen" | "yield" | "sit" | "haul" | "axe" | "aloft" | "climb" | "bear" | "lend" | "carried" | "helped";
export type Arms = "none" | "cutlass" | "pike" | "pistol" | "musket" | "handspike" | "axe";
export interface Fighter {
  id: string; side: Side; look: SeenBody["look"]; officer: boolean; name?: string;
  /** Where his feet are (body m of the deck he is on), and the way he faces (rad off her bow, + to starboard). */
  x: number; y: number; z: number; facing: number;
  act: Act; arms: Arms;
  /** A number of his own, 0 to 1. */
  seed: number;
  /** How fast he goes (m/s), and how far he has gone in all (m): his paces. */
  speed: number; gone: number;
  /** How far down he is, 0 on his feet to 1 on the deck. */
  down: number;
  /** Through his stroke (0 to 1), and how far through his loading. */
  beat: number;
}
export interface Noise { kind: "gun" | "musket" | "pistol" | "steel" | "shout" | "fall"; side: Side; deck: Side; x: number; y: number; z: number; /** The way it points (rad). */ toward: number }

interface Man extends Fighter {
  body: string | null; deck: Side; way: (At & { deck: Side; z: number; up?: true })[]; goal: At | null; pace: number; fell: number; leaves?: true; since: number; shot: number; fired?: true; loose: At | null; last: number; /** Only now come into sight, and to be put in his place at once. */ fresh?: true; /** The hurt man he has hold of, or goes to. */ load?: Load; /** Hurt, and on his way below. */ hurt?: "carried" | "helped"; /** At a rope, by its place in the frame. */ rope?: string; /** Lying down: which way his head is. */ head?: number | undefined;
}
/** A hurt man taken below, by two of his mates who carry him or by one who has him by the arm; `home`: over the rail first, with a party that comes back. */
interface Load { hurt: Man; men: Man[]; how: "carried" | "helped"; stage: "fetch" | "lift" | "go"; since: number; home?: Side }
/** What a body does with the ground: how it chooses its places. */
interface Group { men: Man[]; body: SeenBody; place: Place; over: boolean }

const hash = (s: string): number => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const spot = (p: At, k: number): number => { const v = Math.sin(p.x * 91.7 + p.y * 47.3 + k * 13.1) * 43758.5453; return v - Math.floor(v); };
const other = (s: Side): Side => (s === "ours" ? "hers" : "ours");
const off = (a: At, b: At): number => Math.hypot(a.x - b.x, a.y - b.y);
const turnTo = (from: number, to: number, by: number): number => { const d = Math.atan2(Math.sin(to - from), Math.cos(to - from)); return from + Math.sign(d) * Math.min(Math.abs(d), by); };

/** How fast men go (m/s of the game's clock). */
const PACE = { shift: 1.1, walk: 1.7, over: 2.1, run: 3.2 } as const;
/** A jump of the clock greater than this (s), and they are put where they would be. */
const JUMP = 5;
/** A man fires his musket every so many seconds, and shoulders it so long before; within reach of a cutlass at so many metres, and on his guard at so many. */
const ROUND_S = 21, AIMS_S = 2.5, REACH = 1.75, WARY = 6;
/** Where he falls he is down in so long (s). */
const FALLS_S = 0.7;
/** What is hidden for so long by a round's smoke is drawn as it was last seen (s). */
const HIDDEN_S = 16;
/** The hurt: so many are seen to at a time on a deck; so long to get one up (s); men carry one at such a pace, and help one along at another (m/s); a man at his head and one at his feet are so far apart (m). */
const AT_A_TIME = 3, LIFTS_S = 2.5, BEARS = 1, HELPS = 1.15, SPAN = 2.05;
/** How far out from the boats men go by them (m). They leave a hurt man whom they cannot come at in so long (s), and try again after so long. So many more than the limit may lie waiting for hands. */
const LANE = 0.7, TRIES_S = 15, BRINGS_S = 60, AGAIN_S = 6, WAITING = 12;
/** So many go to a rope. */
const AT_ROPE = 3;
/** Those who can leave what they are about to see to one. */
const FREE: readonly SeenBody["doing"][] = ["standing", "guns", "ready"];
/** So many of our own afterguard are the officers and helmsmen, whom the ship's own people show (crew.ts). */
export const KEPT = 5;

const ropeId = (r: DeckSeen["ropes"][number]): string => `${r.side}:${r.what}:${r.at.place}`;
/** What `send` asks of a body, for a man who goes home by himself with a hurt mate. */
const HOMEWARD: SeenBody = { id: "homeward", side: "ours", look: "seamen", arms: "cutlass", at: { deck: "ours", place: "waist" }, men: 1, doing: "back" };

const middles = new WeakMap<ShipShape, Partial<Record<Place, number>>>();

export class Melee {
  private men: Man[] = []; private t = -1; private lie: Lie = { ahead: 0, right: 0, turned: 0 }; private made = 0; private noise: Noise[] = [];
  private readonly downs = new Map<string, number>(); private readonly owed = new Map<string, { n: number; t: number }>(); private readonly fires = new Map<string, number>();
  private readonly gone = new Map<string, number>(); private readonly shouted = new Map<string, number>(); private loads: Load[] = []; private stale = true; private allotted = -9; private key = ""; private ways: { id: string; ours: Place; hers: Place; c: Crossing }[] = [];
  constructor(private readonly ships: Record<Side, ShipShape>, private readonly o: { most: number; fallen: number } = LIMITS.plain) {}

  /** The men on a deck. */
  on(deck: Side): readonly Fighter[] { return this.men.filter((m) => m.deck === deck); }
  /** What was heard since it was last asked. */
  /** The enemy has our quarterdeck, or had it last: those at our wheel are driven from it, and are among the rest of our people. */
  wheelLost = false;
  noises(): Noise[] { const n = this.noise; this.noise = []; return n; }

  /**
   * Bring them on to the moment `t` of the game. `eye`: where the captain stands on our deck, whom nobody crowds; `kept`: the places of those of our own people
   * whom the ship's crew shows (the helmsmen, the officers), which nobody else takes.
   */
  step(seen: DeckSeen, lie: Lie, t: number, eye: At | null = null, kept: readonly At[] = []): void {
    const dt = this.t < 0 ? 0 : t - this.t, first = this.t < 0 || dt < -0.5;
    if (first) { this.men = []; this.loads = []; this.downs.clear(); this.owed.clear(); this.fires.clear(); this.gone.clear(); }
    if (dt < 0 && !first) return;
    const jump = first || dt > JUMP; this.t = t; this.lie = lie;
    this.ways = seen.ways.map((w) => ({ ...w, c: crossingAt(this.ships.ours, this.ships.hers, lie, w) }));
    if (jump) this.allBelow();
    this.count(seen, jump, first);
    const key = seen.bodies.map((b) => `${b.id}:${b.doing}:${b.at.deck}${b.at.place}${b.to?.place ?? ""}`).join() + seen.ropes.map((r) => `${r.side}${r.what}${r.x?.toFixed(0)}`).join() + `${seen.over}${eye ? `${eye.x.toFixed(0)},${eye.y.toFixed(0)}` : ""}`;
    if (key !== this.key) { this.key = key; this.stale = true; }
    const aft = seen.bodies.filter((b) => b.at.deck === "ours" && b.at.place === "quarterdeck" && b.men - (b.crossing?.over ?? 0) > 0);
    if (aft.some((b) => b.side === "ours")) this.wheelLost = false; else if (aft.some((b) => b.side === "hers")) this.wheelLost = true;
    this.seeToHurt(seen);
    if (this.stale || t - this.allotted > 0.8) this.allot(seen, eye, kept);
    for (const m of this.men) { if (jump || m.fresh) this.put(m); delete m.fresh; }
    this.move(jump ? 0 : dt, eye);
    this.bring();
    this.act(seen, jump ? 0 : dt);
    this.guns(seen, jump);
    this.tops(seen, dt);
  }

  // --- How many of each, and who falls ---------------------------------------------------------------------------------------------------------------------
  private count(seen: DeckSeen, jump: boolean, first: boolean): void {
    const all = seen.bodies.reduce((n, b) => n + b.men, 0), share = Math.min(1, this.o.most / Math.max(1, all)), fewer = (n: number) => (share === 1 ? n : Math.round(n * share));
    // Those who fell since the last frame, by side and deck. Of those who come back to their own ship with their hurt, nobody falls again there.
    for (const side of ["ours", "hers"] as const) {
      const now = (deck: Side) => seen.down.find((d) => d.side === side && d.deck === deck)?.men ?? 0, was = (deck: Side) => this.downs.get(`${side}:${deck}`) ?? 0;
      const abroad = now(other(side)) - was(other(side)), home = now(side) - was(side);
      if (abroad < 0) for (const m of this.men.filter((x) => x.act === "fallen" && !x.load && x.side === side && x.deck !== side).slice(0, -abroad)) this.men.splice(this.men.indexOf(m), 1);
      for (const [deck, n] of [[other(side), abroad], [side, abroad < 0 ? home + abroad : home]] as const) if (n > 0) { const k = `${side}:${deck}`; this.owed.set(k, { n: (this.owed.get(k)?.n ?? 0) + n, t: this.t }); }
      for (const deck of ["ours", "hers"] as const) this.downs.set(`${side}:${deck}`, now(deck));
    }
    // Each body's men, on this deck and over the side.
    const known = new Set(this.men.map((m) => `${m.side}:${m.deck}`)), pool: Man[] = [], wants: { b: SeenBody; deck: Side; short: number }[] = [], ids = new Set(seen.bodies.map((b) => b.id));
    for (const m of this.men) if (m.body && !ids.has(m.body)) {
      // A place hidden by smoke is not an empty one: they are there yet, as he last saw them.
      const hid = seen.unseen.some((s) => s.deck === m.deck && s.place === placeOf(this.ships[m.deck], m.x)), since = this.gone.get(m.body) ?? this.gone.set(m.body, this.t).get(m.body)!;
      if (hid && this.t - since < HIDDEN_S) continue;
      if (hid) { this.men = this.men.filter((x) => x !== m); continue; }
      pool.push(m);
    }
    for (const b of seen.bodies) {
      this.gone.delete(b.id);
      const mine = this.men.filter((m) => m.body === b.id), base = b.id === "aft" && b.side === "ours" && !this.wheelLost ? Math.max(0, b.men - KEPT) : b.men;
      const over = b.crossing ? fewer(b.crossing.over) : 0, here = Math.max(0, fewer(base - (b.crossing?.over ?? 0))), to = b.crossing?.to.deck ?? other(b.at.deck);
      const bound = (m: Man): Side => m.load?.home ?? m.way[m.way.length - 1]?.deck ?? m.deck, there = mine.filter((m) => bound(m) === to), at = mine.filter((m) => bound(m) === b.at.deck);
      // Fewer in all: they have fallen, or gone to another body, or below.
      let less = mine.length - (here + over);
      if (b.rough && Math.abs(less) <= 3 && mine.length) less = 0;
      const from = there.length > over ? there : at;
      if (less > 0) for (const m of this.foremost(from, less)) { pool.push(m); from.splice(from.indexOf(m), 1); }
      // So many of them are to be over there: the next go, and those who are to come back come.
      for (let n = over - there.length; n > 0 && at.length; n--) { const m = this.nearest(at, this.over(b, to).c, b.at.deck); at.splice(at.indexOf(m), 1); there.push(m); if (b.doing !== "back" || to !== b.side || !this.takesHome(m, to)) this.send(m, to, b); }
      for (let n = there.length - over; n > 0 && there.length && less <= 0; n--) { const m = this.nearest(there, this.over(b, b.at.deck).c, to); there.splice(there.indexOf(m), 1); at.push(m); this.send(m, b.at.deck, b); }
      if (less < 0) { if (over > there.length) wants.push({ b, deck: to, short: over - there.length }); const n = here - at.length; if (n > 0) wants.push({ b, deck: b.at.deck, short: Math.min(n, -less) }); }
    }
    // Men taken from one body are the next body's, before anybody new comes up from below.
    for (const w of wants) for (let n = w.short; n > 0; n--) {
      const near = pool.filter((m) => m.side === w.b.side && m.deck === w.deck), m = near[0];
      if (m) { pool.splice(pool.indexOf(m), 1); this.join(m, w.b); } else this.make(w.b, w.deck, first || jump || !known.has(`${w.b.side}:${w.deck}`));
    }
    for (const m of pool) {
      const o = this.owed.get(`${m.side}:${m.deck}`);
      if (o && o.n > 0) { o.n--; this.fall(m); } else if (jump) this.men.splice(this.men.indexOf(m), 1); else { m.body = null; m.leaves = true; m.goal = null; m.pace = PACE.run; delete m.name; }
      this.stale = true;
    }
    // Some fell whom he did not see fall: they lie there when it clears.
    for (const [k, o] of this.owed) if (o.n > 0 && (jump || this.t - o.t > 4)) { const [side, deck] = k.split(":") as [Side, Side]; while (o.n-- > 0) this.found(seen, side, deck); o.n = 0; }
    for (const deck of ["ours", "hers"] as const) { const l = this.men.filter((m) => m.deck === deck && m.act === "fallen"); for (const m of l.filter((x) => !x.load).slice(0, Math.max(0, l.length - this.o.fallen - (jump ? 0 : WAITING)))) this.men.splice(this.men.indexOf(m), 1); }
  }

  /** Those of them who stand nearest to an enemy: they are the likeliest to have fallen. */
  private foremost(l: Man[], n: number): Man[] {
    const near = (m: Man) => this.men.reduce((d, e) => (e.side !== m.side && e.deck === m.deck && e.act !== "fallen" ? Math.min(d, off(e, m)) : d), 99) + 2 * hash(`${m.id}:${Math.floor(this.t)}`);
    return l.map((m) => ({ m, k: near(m) })).sort((a, b) => a.k - b.k).slice(0, n).map((x) => x.m);
  }
  private nearest(l: Man[], c: Crossing, deck: Side): Man { const p = c[deck]; return l.reduce((a, b) => (off(b, p) < off(a, p) ? b : a)); }

  private make(b: SeenBody, deck: Side, there: boolean): void {
    const id = `${b.id}-${this.made++}`, seed = hash(id), hatch = this.hatch(deck);
    const m: Man = { id, side: b.side, look: b.look, officer: false, x: hatch.x, y: hatch.y, z: 0, facing: 0, act: "stand", arms: "none", seed, speed: 0, gone: seed * 3, down: 0, beat: 0, body: b.id, deck, way: [], goal: null, pace: PACE.walk, fell: 0, since: this.t, shot: Math.floor((this.t + seed * ROUND_S) / ROUND_S), loose: null, last: -1 };
    m.z = deckAt(this.ships[deck], m.x); if (there) { m.since = -1; m.fresh = true; } this.join(m, b); this.men.push(m); this.stale = true;
  }
  private join(m: Man, b: SeenBody): void { m.body = b.id; m.look = b.look; delete m.leaves; m.goal = null; this.stale = true; }
  private hatch(deck: Side): At { const s = this.ships[deck], b = waistBlock(s); return outOfThings(s, b ? b.x0 - 0.1 : 0, 1); }

  private fall(m: Man): void {
    const s = this.ships[m.deck], at = outOfThings(s, m.x, m.y); m.x = at.x; m.y = at.y; m.z = deckAt(s, at.x); m.way = []; m.goal = null; m.loose = null; m.body = null; m.act = "fallen"; m.fell = this.t; m.speed = 0; m.last = m.facing;
    m.facing = this.lies(m, m.facing + Math.PI + (m.seed - 0.5) * 1.6); this.noise.push({ kind: "fall", side: m.side, deck: m.deck, x: m.x, y: m.y, z: m.z, toward: 0 });
  }
  /** The way a man's head lies, as near `to` as leaves him all on the deck: not in a gun, nor through her side. */
  private lies(m: At & { deck: Side }, to: number): number {
    const s = this.ships[m.deck];
    for (let k = 0; k < 16; k++) { const a = to + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (Math.PI / 8), clear = [0.5, 1, 1.6].every((d) => { const x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d, o = outOfThings(s, x, y); return Math.hypot(o.x - x, o.y - y) < 0.12; }); if (clear) return a; }
    return m.y > 0 ? Math.PI : 0;
  }
  /** One who lies there already when he looks. */
  private found(seen: DeckSeen, side: Side, deck: Side): void {
    const at = seen.bodies.filter((b) => b.doing === "fighting" && b.at.deck === deck).map((b) => b.at.place), w = this.ways[0], here = at[0] ?? (w ? w[deck] : "waist"), l = this.men.filter((m) => m.act === "fallen" && m.deck === deck), g = groundOf(this.ships[deck]).filter((p) => p.place === here && l.every((m) => off(m, p) > 0.9)), p = g[Math.floor(hash(`${side}${deck}${this.made}`) * g.length)];
    if (!p) return;
    const b = seen.bodies.find((x) => x.side === side && x.look === "seamen") ?? seen.bodies.find((x) => x.side === side); if (!b) return;
    this.make(b, deck, true); const m = this.men[this.men.length - 1]!; m.x = p.x; m.y = p.y; m.facing = m.seed * 6.28; this.fall(m); m.fell = this.t - FALLS_S; m.down = 1; this.noise.pop();
  }

  // --- The hurt taken below --------------------------------------------------------------------------------------------------------------------------------
  /** Those who came home with a party in good order bring their hurt with them: the next to go over takes one, if any lies near. */
  private takesHome(m: Man, home: Side): boolean {
    const h = this.men.filter((x) => x.act === "fallen" && !x.load && x.side === m.side && x.deck === m.deck && off(x, m) < 14).sort((a, b) => off(a, m) - off(b, m))[0];
    if (!h || m.load) return false;
    this.take(h, [m], "helped", home); return true;
  }
  private take(hurt: Man, men: Man[], how: Load["how"], home?: Side): void {
    const l: Load = { hurt, men, how, stage: "fetch", since: this.t, ...(home ? { home } : {}) }; hurt.load = l; for (const m of men) { m.load = l; m.goal = null; delete m.rope; } this.loads.push(l); this.stale = true;
  }
  /** They let go of him: he is below, or is laid down where they are. */
  private letGo(l: Load, below: boolean): void {
    this.loads.splice(this.loads.indexOf(l), 1); delete l.hurt.load; for (const m of l.men) { delete m.load; m.goal = null; } this.stale = true;
    const h = l.hurt; if (below) { this.men.splice(this.men.indexOf(h), 1); return; }
    h.since = this.t; if (!h.hurt) return;
    const s = this.ships[h.deck], at = outOfThings(s, h.x, h.y); delete h.hurt; h.x = at.x; h.y = at.y; h.z = deckAt(s, at.x); h.act = "fallen"; h.down = 1; h.facing = this.lies(h, h.facing);
  }
  /** The clock has been run on: those who were being taken below are there. */
  private allBelow(): void { for (const l of [...this.loads]) { for (const m of l.men) if (l.home && m.deck !== l.home) m.deck = l.home; this.letGo(l, true); } }

  /** Who is to be taken below, and by whom; and what each of those is to do next who are at it. */
  private seeToHurt(seen: DeckSeen): void {
    const by = new Map(seen.bodies.map((b) => [b.id, b])), t = this.t, feet = this.men.filter((m) => m.act !== "fallen" && !m.hurt);
    const beset = (m: Man) => feet.some((e) => e.side !== m.side && e.deck === m.deck && e.arms !== "none" && off(e, m) < WARY * 0.7);
    const free = (m: Man, h: Man): boolean => { const b = m.body ? by.get(m.body) : undefined; return !!b && !m.leaves && (FREE.includes(b.doing) || (!!seen.over && b.doing === "given-up" && m.side === h.side)); };
    for (const l of [...this.loads]) {
      const there = l.men.every((m) => m.load === l && !m.leaves && !!m.body && m.act !== "fallen" && this.men.includes(m));
      if (!there || (!l.home && l.men.some((m) => m.way.length > 0 || !free(m, l.hurt) || beset(m))) || (t - l.since > (l.stage === "fetch" ? TRIES_S : BRINGS_S))) this.letGo(l, false);
    }
    for (const deck of ["ours", "hers"] as const) {
      const lying = this.men.filter((m) => m.deck === deck && m.act === "fallen"), idle = lying.filter((m) => !m.load).sort((a, b) => a.fell - b.fell), s = DECIDED.fallen;
      const due = seen.over ? idle : typeof s === "number" ? idle.filter((m) => t - m.fell >= s) : idle.slice(0, Math.max(0, lying.length - this.o.fallen - lying.filter((m) => m.load).length));
      let busy = this.loads.filter((l) => !l.home && l.hurt.deck === deck).length;
      for (const h of due) {
        if (busy >= AT_A_TIME) break;
        // Once laid down again, or not come at, he waits a little.
        if (t - h.fell < 2 || (h.since > h.fell && t - h.since < AGAIN_S)) continue;
        const near = feet.filter((m) => m.deck === deck && !m.load && !m.officer && !m.way.length && !["haul", "axe", "aloft", "climb", "over", "fight"].includes(m.act) && free(m, h) && !beset(m)).map((m) => ({ m, k: off(m, h) + (m.side === h.side ? 0 : 30) })).sort((a, b) => a.k - b.k), how = h.seed < 0.4 || near.length < 2 ? "helped" as const : "carried" as const;
        if (!near.length) break;
        this.take(h, near.slice(0, how === "carried" ? 2 : 1).map((x) => x.m), how); busy++;
      }
    }
    for (const l of [...this.loads]) this.carry(l);
  }
  private carry(l: Load): void {
    const { hurt: h, men } = l, lead = men[0]!, tail = men[1], s = this.ships[h.deck], u = { x: Math.cos(h.facing), y: Math.sin(h.facing) }, to = (m: Man, x: number, y: number, pace: number) => { m.goal = outOfThings(this.ships[m.deck], x, y); m.pace = pace; };
    if (l.stage === "fetch") {
      if (l.how === "carried") { to(lead, h.x - 0.35 * u.x, h.y - 0.35 * u.y, PACE.walk); to(tail!, h.x + (SPAN - 0.35) * u.x, h.y + (SPAN - 0.35) * u.y, PACE.walk); } else to(lead, h.x + 0.8 * u.x - 0.45 * u.y, h.y + 0.8 * u.y + 0.45 * u.x, l.home ? PACE.over : PACE.walk);
      if (men.every((m) => off(m, m.goal!) < 0.55)) { l.stage = "lift"; l.since = this.t; }
    } else if (l.stage === "lift") {
      if (this.t - l.since < LIFTS_S * (l.home ? 0.5 : 1)) return;
      l.stage = "go"; l.since = this.t; h.act = h.hurt = l.how; if (l.home) { this.send(lead, l.home, { ...HOMEWARD, side: h.side, at: { deck: l.home, place: "waist" }, crossing: { way: "", to: { deck: h.deck, place: placeOf(s, lead.x) }, over: 0 } }); }
    } else {
      if (lead.way.length) { lead.pace = HELPS; return; }
      const below = this.hatch(lead.deck); if (off(lead, below) < 0.6) { this.letGo(l, true); return; }
      const gap = tail ? off(lead, tail) : 0; to(lead, below.x, below.y, tail ? (gap > SPAN + 0.5 ? 0.25 : BEARS) : HELPS);
      if (tail) { const k = SPAN / Math.max(gap, 0.1); if (gap > SPAN) to(tail, lead.x + (tail.x - lead.x) * k, lead.y + (tail.y - lead.y) * k, BEARS * 1.5); else tail.goal = { x: tail.x, y: tail.y }; }
    }
  }
  /** Where those are who are being carried and helped: with those who have them. */
  private bring(): void {
    for (const l of this.loads) {
      const { hurt: h } = l, [m, tail] = l.men as [Man, Man?]; if (!h.hurt) continue;
      h.deck = m.deck; h.goal = null;
      if (tail) { const a = Math.atan2(tail.y - m.y, tail.x - m.x); h.x = m.x + 0.35 * Math.cos(a); h.y = m.y + 0.35 * Math.sin(a); h.z = m.z + 0.55; h.facing = a; continue; }
      const up = m.z > deckAt(this.ships[m.deck], m.x) + 0.05, x = m.x + 0.42 * Math.sin(m.facing), y = m.y - 0.42 * Math.cos(m.facing), at = up ? { x, y } : outOfThings(this.ships[m.deck], x, y); h.x = at.x; h.y = at.y; h.z = m.z; h.facing = m.facing;
    }
  }

  // --- Where each is to stand ------------------------------------------------------------------------------------------------------------------------------
  private over(b: SeenBody, to: Side): { c: Crossing; id: string } {
    const from = other(to), here = b.at.deck === from ? b.at.place : b.crossing?.to.place, there = b.at.deck === to ? b.at.place : (b.crossing?.to.place ?? b.to?.place);
    const w = this.ways.find((x) => x.id === b.crossing?.way) ?? this.ways.find((x) => x[from] === here && x[to] === there) ?? this.ways.find((x) => x[from] === here) ?? this.ways.find((x) => x[to] === there) ?? this.ways[0];
    if (w) return { c: w.c, id: w.id };
    return { id: "side", c: crossingAt(this.ships.ours, this.ships.hers, this.lie, { ours: b.at.place, hers: b.at.place }) };
  }
  /** Over the side: to our rail, up on it, across, and down on the other deck. */
  private send(m: Man, to: Side, b: SeenBody): void {
    const from = other(to), { c } = this.over(b, to), S = this.ships, wide = (hash(`${m.id}:${to}`) - 0.5) * 1.6;
    const rail = (deck: Side, p: At, up: boolean) => { const s = S[deck], x = p.x + wide, half = Math.sign(p.y) * (railAt(s, x) + (up ? 0.4 : 0)), at = up ? { x, y: half } : outOfThings(s, x, half); return { ...at, deck, z: up ? railTopAt(s.hull, x) : deckAt(s, x), ...(up ? { up: true as const } : {}) }; };
    m.way = [];
    if (m.deck === from) { if (c.along && c.alongIn === from) m.way.push(rail(from, c.along, false), rail(from, c.along, true)); else m.way.push(rail(from, c[from], false)); m.way.push(rail(from, c[from], true)); }
    m.way.push(rail(to, c[to], true)); if (c.along && c.alongIn === to) m.way.push(rail(to, c.along, true), rail(to, c.along, false)); else m.way.push(rail(to, c[to], false));
    m.pace = PACE.over; m.goal = null; this.stale = true;
  }

  private allot(seen: DeckSeen, eye: At | null, kept: readonly At[]): void {
    this.stale = false; this.allotted = this.t; this.toRopes(seen);
    for (const deck of ["ours", "hers"] as const) {
      const shape = this.ships[deck], lying = this.men.filter((m) => m.deck === deck && m.act === "fallen"), taken: At[] = [];
      const free = groundOf(shape).filter((p) => lying.every((m) => off(m, p) > 0.45) && (deck !== "ours" || (kept.every((k) => off(k, p) > 0.6) && (!eye || off(eye, p) > 1.5))));
      const used = new Set<Ground>(), groups: Group[] = [];
      for (const b of seen.bodies) for (const over of [false, true]) {
        const s = over ? b.crossing?.to : b.at; if (!s || s.deck !== deck) continue;
        const men = this.men.filter((m) => m.body === b.id && !m.load && !m.rope && (m.way[m.way.length - 1]?.deck ?? m.deck) === deck); if (men.length) groups.push({ men, body: b, place: !over && b.to?.deck === deck && b.doing === "going" ? b.to.place : s.place, over });
      }
      const give = (men: Man[], key: (p: Ground) => number, apart = 0) => {
        const ranked = free.filter((p) => !used.has(p)).map((p) => ({ p, k: key(p) })).sort((a, b) => a.k - b.k), set: Ground[] = [];
        for (const r of ranked) { if (set.length >= men.length) break; if (apart && set.some((q) => Math.abs(q.x - r.p.x) < 1.75 && Math.abs(q.y - r.p.y) < 0.55)) continue; set.push(r.p); }
        // A man whose place is still among them keeps it; the rest take the nearest that are left.
        const left = new Set(set), want = men.filter((m) => { const g = m.goal as Ground | null; if (g && left.has(g)) { left.delete(g); used.add(g); taken.push(g); return false; } return true; });
        for (const m of want) { let best: Ground | null = null, least = Infinity; for (const p of left) { const d = off(m, p); if (d < least) { least = d; best = p; } } if (best) { left.delete(best); used.add(best); taken.push(best); m.goal = best; } else m.goal = null; }
      };
      for (const r of seen.ropes) if (r.at.deck === deck && r.x !== undefined && r.y !== undefined) {
        const at = outOfThings(shape, r.x, r.y), id = ropeId(r), l = this.men.filter((m) => m.rope === id); give(l, (p) => off(p, at));
      }
      const facing = Math.sign(deck === "ours" ? this.lie.right : inHers(this.lie, { x: 0, y: 0 }).y) || 1;
      const entry = (g: Group): At => { const b = g.body, w = this.ways.find((x) => x.id === b.crossing?.way) ?? this.ways.find((x) => x[deck] === g.place && (!b.to || b.to.deck === deck || x[other(deck)] === b.to.place)) ?? this.ways.find((x) => x[deck] === g.place); return w ? w.c.alongIn === deck && w.c.along && g.over ? w.c.along : w.c[deck] : { x: this.middle(shape, g.place), y: facing * 3 }; };
      const away = (p: Ground, place: Place) => (p.place === place ? 0 : 40 + 4 * Math.abs(p.x - this.middle(shape, place)));
      // The captain has his elbow room, and nobody who can as well stand elsewhere stands between him and what he is looking at; the marines at the rail only when they are at his very shoulder.
      const across = deck === "ours" && eye ? [-1, 0, 1].map((k) => { const s = this.ships.hers, q = inOurs(this.lie, { x: k * s.hull.lwl * 0.42, y: 0 }); return Math.atan2(q.y - eye.y, q.x - eye.x); }) : null;
      const inWay = (p: Ground, busy: boolean): number => {
        if (!eye || !across) return 0;
        const d = off(p, eye); if (d < 2.4) return 30; if (d > (busy ? 3.6 : 9)) return 0;
        const a = Math.atan2(p.y - eye.y, p.x - eye.x), k = across.map((q) => Math.atan2(Math.sin(q - a), Math.cos(q - a))); return Math.min(...k) < 0.12 && Math.max(...k) > -0.12 && Math.abs(k[1]!) < 1.8 ? 14 : 0;
      };
      const places = [...new Set(groups.map((g) => g.place))], fought = new Set<Place>();
      for (const place of places) {
        // Both sides are in it: the ground nearest where they came in is theirs who came, and the rest the others'.
        const here = groups.filter((g) => g.place === place && g.body.doing !== "given-up"), came = here.filter((g) => g.body.side !== deck), hold = here.filter((g) => g.body.side === deck);
        if (!came.length || !hold.length || seen.over) continue;
        fought.add(place);
        const g = came.reduce((a, b) => (b.men.length > a.men.length ? b : a)), from = g.body.came?.deck === deck && g.body.came.place !== place ? { x: this.edge(shape, place, g.body.came.place), y: 0 } : entry({ ...g, over: true });
        give(came.flatMap((x) => x.men), (p) => off(p, from) + 0.9 * spot(p, 1) + away(p, place));
        const front = came.flatMap((x) => x.men).flatMap((m) => (m.goal ? [m.goal] : []));
        give(hold.flatMap((x) => x.men), (p) => { const d = front.reduce((n, q) => Math.min(n, off(p, q)), 99); return off(p, from) + 0.9 * spot(p, 2) + (d < 0.95 ? 6 : 0) + away(p, place); });
      }
      const order: SeenBody["doing"][] = ["fighting", "massing", "crossing", "guns", "running", "back", "lying", "ready", "going", "standing", "given-up"];
      for (const g of groups.filter((x) => !fought.has(x.place) || x.body.doing === "given-up").sort((a, b) => order.indexOf(a.body.doing) - order.indexOf(b.body.doing))) {
        const { place, body: b } = g, e = entry(g), n = g.men.reduce((s, m) => s + m.seed, 0) % 1, clump = [0, 1, 2].map((k) => ({ x: this.middle(shape, place) + 3 * (spot({ x: n, y: k }, 3) - 0.5) * 2, y: 5 * (spot({ x: n, y: k }, 4) - 0.5) }));
        const key = (p: Ground): number => {
          const urgent = b.doing === "massing" || b.doing === "crossing" || b.doing === "running" || b.doing === "back" || b.doing === "guns", far = away(p, place) + (urgent ? 0 : inWay(p, !!b.fires || b.look === "marines")), rail = railAt(shape, p.x) - p.y * facing;
          switch (b.doing) {
            case "massing": case "crossing": case "running": case "back": return off(p, e) + 0.6 * spot(p, 5) + far;
            case "guns": return shape.guns.reduce((d, q) => (Math.abs(q.y) < 0.8 ? d : Math.min(d, Math.hypot(p.x - q.x, p.y - Math.sign(q.y) * (Math.abs(q.y) - q.length * 0.6 - 0.5)) + (Math.sign(q.y) === facing ? 0 : 1.6))), 99) + 0.7 * spot(p, 6) + far * 0.4;
            case "ready": return off(p, { x: e.x - 1.5, y: e.y - facing * 1.6 }) + 2.2 * spot(p, 7) + far;
            case "lying": return 0.7 * rail + 2.5 * spot(p, 8) + far;
            case "given-up": return off(p, clump[0]!) + 1.2 * spot(p, 9) + far;
            default: return (b.fires || b.look === "marines" ? 1.5 * rail : Math.min(...clump.map((c) => off(p, c)))) + 3 * spot(p, 10) + far;
          }
        };
        give(g.men, key, b.doing === "lying" ? 1 : 0);
      }
    }
  }
  /** The nearest who can be spared go to a rope that is being cut or passed, and stay by it. */
  private toRopes(seen: DeckSeen): void {
    const by = new Map(seen.bodies.map((b) => [b.id, b])), can = (m: Man) => { const b = m.body ? by.get(m.body) : undefined; return !!b && FREE.includes(b.doing) && !m.load && !m.leaves && !m.officer && !m.way.length && m.act !== "fallen"; }, ids = new Set(seen.ropes.map(ropeId));
    for (const m of this.men) if (m.rope && (!ids.has(m.rope) || !can(m))) { delete m.rope; m.goal = null; }
    for (const r of seen.ropes) if (r.x !== undefined && r.y !== undefined) {
      const at = { x: r.x, y: r.y }, id = ropeId(r), have = this.men.filter((m) => m.rope === id).length;
      for (const m of this.men.filter((x) => x.side === r.side && x.deck === r.at.deck && !x.rope && can(x)).sort((a, b) => off(a, at) - off(b, at)).slice(0, Math.max(0, AT_ROPE - have))) { m.rope = id; m.goal = null; }
    }
  }
  private middle(shape: ShipShape, place: Place): number {
    let had = middles.get(shape); if (!had) middles.set(shape, (had = {}));
    return (had[place] ??= (() => { const g = groundOf(shape).filter((p) => p.place === place); return g.reduce((n, p) => n + p.x, 0) / Math.max(1, g.length); })());
  }
  /** Where one part of her meets the next. */
  private edge(shape: ShipShape, place: Place, from: Place): number { const xs = groundOf(shape).filter((p) => p.place === place).map((p) => p.x); return this.middle(shape, from) > this.middle(shape, place) ? Math.max(...xs) : Math.min(...xs); }

  /** Put at once where he would be. */
  private put(m: Man): void {
    if (m.act === "fallen") { m.down = 1; m.fell = Math.min(m.fell, this.t - FALLS_S); return; }
    if (m.way.length) { m.deck = m.way[m.way.length - 1]!.deck; const w = m.way[m.way.length - 1]!; m.x = w.x; m.y = w.y; m.way = []; }
    if (m.goal) { m.x = m.goal.x; m.y = m.goal.y; }
    const at = outOfThings(this.ships[m.deck], m.x, m.y); m.x = at.x; m.y = at.y; m.z = deckAt(this.ships[m.deck], m.x);
  }

  // --- Going there -----------------------------------------------------------------------------------------------------------------------------------------
  private move(dt: number, eye: At | null): void {
    for (const m of [...this.men]) {
      if (m.act === "fallen" || m.hurt || dt <= 0) continue;
      let go = m.pace * dt;
      while (go > 1e-6 && m.way.length) {
        const w = m.way[0]!;
        if (w.deck !== m.deck) {
          // In the air between the two rails: half the way he is on this ship's side of it, and then on the other's.
          const to = m.deck === "ours" ? inOurs(this.lie, w) : inHers(this.lie, w), d = Math.max(0.05, off(m, to)), k = Math.min(1, go / d), start = m.last < 0 ? (m.last = d) : m.last;
          m.x += (to.x - m.x) * k; m.y += (to.y - m.y) * k; m.z += (w.z - m.z) * k; go -= Math.min(go, d);
          if (k >= 1 || d * (1 - k) < start / 2) { const at = m.deck === "ours" ? inHers(this.lie, m) : inOurs(this.lie, m); m.x = at.x; m.y = at.y; m.facing += ((m.deck === "ours" ? -1 : 1) * this.lie.turned * Math.PI) / 180; m.deck = w.deck; m.last = -1; }
          continue;
        }
        // Up on the rail he climbs, and along the deck he goes round what is in his way.
        const to = w.up || m.z > deckAt(this.ships[m.deck], m.x) + 0.05 ? w : this.round(m, w), d = Math.hypot(to.x - m.x, to.y - m.y, to === w ? w.z - m.z : 0);
        if (d <= go) { m.x = to.x; m.y = to.y; if (to === w) { m.z = w.z; m.way.shift(); } go -= Math.max(d, 1e-3); } else { const k = go / d; m.x += (to.x - m.x) * k; m.y += (to.y - m.y) * k; if (to === w) m.z += (w.z - m.z) * k; go = 0; }
      }
      if (m.way.length) continue;
      if (m.leaves) m.goal = this.hatch(m.deck);
      if (!m.goal) continue;
      const to = this.round(m, m.goal), d = off(m, to), k = d < 1e-6 ? 1 : Math.min(1, go / d); m.x += (to.x - m.x) * k; m.y += (to.y - m.y) * k; m.z = deckAt(this.ships[m.deck], m.x);
      if (m.leaves && off(m, m.goal) < 0.4) this.men.splice(this.men.indexOf(m), 1);
    }
    // Nobody walks through another, nor through the captain.
    const walking = (m: Man) => m.act !== "fallen" && !m.hurt && m.act !== "aloft" && m.act !== "climb" && !(m.way[0]?.up || m.z > deckAt(this.ships[m.deck], m.x) + 0.05);
    for (const deck of ["ours", "hers"] as const) {
      const l = this.men.filter((m) => m.deck === deck && walking(m)), s = this.ships[deck];
      for (let turn = 0; turn < 2; turn++) for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) {
        const a = l[i]!, b = l[j]!, dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) continue;
        const d = Math.sqrt(dx * dx + dy * dy); if (d >= 0.48) continue;
        const u = d > 1e-4 ? { x: dx / d, y: dy / d } : { x: Math.cos(a.seed * 6.3), y: Math.sin(a.seed * 6.3) }, p = 0.48 - d, way = !a.load === !b.load ? 0.5 : a.load ? 0 : 1; // whoever has a hurt man is made way for
        a.x -= u.x * p * way; a.y -= u.y * p * way; b.x += u.x * p * (1 - way); b.y += u.y * p * (1 - way);
      }
      for (const m of l) { if (deck === "ours" && eye) { const d = off(m, eye); if (d < 1.2) { const k = d < 1e-3 ? 0 : 1.2 / d; m.x = eye.x + (k ? (m.x - eye.x) * k : 1.2); m.y = eye.y + (m.y - eye.y) * (k || 1); } } const at = outOfThings(s, m.x, m.y); m.x = at.x; m.y = at.y; m.z = deckAt(s, m.x); }
    }
    if (dt > 0) for (const m of this.men) { const p = m.loose, d = p ? off(m, p) : 0, v = Math.min(4, d / dt); m.speed += (v - m.speed) * Math.min(1, dt * 6); if (m.speed < 0.05) m.speed = 0; m.gone += Math.min(d, 4 * dt); m.loose = { x: m.x, y: m.y }; } else for (const m of this.men) m.loose ??= { x: m.x, y: m.y };
  }
  /** The next place to make for, going round the guns along her side, and round the boats in her waist. */
  private round(m: Man, to: At): At {
    const s = this.ships[m.deck], here = Math.sign(m.y), there = Math.sign(to.y), out = here && gunsBetween(s, here, m.x, to.x), in_ = there && gunsBetween(s, there, m.x, to.x);
    if (out && Math.abs(m.y) > out - 0.05) return { x: m.x, y: here * (out - 0.12) };
    return this.roundBoats(m, in_ && Math.abs(to.y) > in_ - 0.05 ? { x: to.x, y: there * (in_ - 0.12) } : to);
  }
  private roundBoats(m: Man, to: At): At {
    const b = waistBlock(this.ships[m.deck]); if (!b) return to;
    const inWay = (y: number) => y > b.y0 && y < b.y1, x0 = Math.min(m.x, to.x), x1 = Math.max(m.x, to.x);
    // Whether the straight way there goes through them.
    if (x1 <= b.x0 || x0 >= b.x1 || (m.y <= b.y0 && to.y <= b.y0) || (m.y >= b.y1 && to.y >= b.y1)) return to;
    let through = false; for (let k = 0; k <= 10; k++) { const x = m.x + ((to.x - m.x) * k) / 10, y = m.y + ((to.y - m.y) * k) / 10; if (x > b.x0 + 0.02 && x < b.x1 - 0.02 && inWay(y)) through = true; }
    if (!through) return to;
    // Along the side he is on to the nearer end, or in by the end to the side he is bound for.
    const end = Math.abs(m.x - b.x0) + Math.abs(to.x - b.x0) < Math.abs(m.x - b.x1) + Math.abs(to.x - b.x1) ? b.x0 - 0.25 : b.x1 + 0.25;
    // Between them and the guns, and not along the guns' own places.
    if (m.x > b.x0 - 0.2 && m.x < b.x1 + 0.2) return { x: end, y: Math.sign(m.y) * Math.min(Math.abs(m.y), b.y1 + LANE) };
    return { x: end, y: Math.sign(to.y || 1) * (b.y1 + 0.2) };
  }

  // --- What each is about ----------------------------------------------------------------------------------------------------------------------------------
  private act(seen: DeckSeen, dt: number): void {
    const by = new Map(seen.bodies.map((b) => [b.id, b])), t = this.t, afoot = { ours: this.men.filter((m) => m.deck === "ours" && m.act !== "fallen"), hers: this.men.filter((m) => m.deck === "hers" && m.act !== "fallen") };
    const led = new Map<string, number>();
    for (const m of this.men) {
      if (m.act === "fallen") { m.down = Math.min(1, Math.max(m.down, (t - m.fell) / FALLS_S)); continue; }
      if (m.hurt) { m.act = m.hurt; m.arms = "none"; m.down = m.hurt === "carried" ? 1 : 0; continue; }
      const b = m.body ? by.get(m.body) : undefined, shape = this.ships[m.deck], aloft = m.z > deckAt(shape, m.x) + 0.05;
      if (m.act === "aloft" || m.act === "climb") continue;
      if (m.load && !aloft && !m.way[0]?.up) {
        const { stage, how, hurt: h, men } = m.load, to = stage === "lift" ? h : stage === "go" && m === men[1] ? men[0]! : m.goal; m.arms = "none"; m.officer = false; m.act = stage === "lift" ? "kneel" : stage === "go" ? (how === "carried" ? "bear" : "lend") : m.speed > 0.3 ? "run" : "stand";
        if (to && off(to, m) > 0.05) m.facing = turnTo(m.facing, Math.atan2(to.y - m.y, to.x - m.x), dt > 0 ? dt * 5 : 9); continue;
      }
      if (b && !m.load) {
        // One of the officers at the head of a party, and the after guard's own.
        const k = led.get(b.id) ?? 0; led.set(b.id, k + 1); m.officer = k < (b.look === "afterguard" ? (b.side === "hers" ? 3 : 0) : b.lead || b.led ? 1 : 0);
        if (k === 0 && b.lead) m.name = b.lead; else delete m.name;
        m.arms = b.doing === "given-up" ? "none" : b.look === "marines" || b.look === "soldiers" ? (m.officer ? "cutlass" : "musket") : b.arms === "tools" ? (b.doing === "fighting" ? "handspike" : "none") : m.officer ? "cutlass" : m.seed < 0.24 ? "pike" : m.seed < 0.42 && !m.fired ? "pistol" : "cutlass";
        m.pace = m.way.length ? PACE.over : b.doing === "running" ? PACE.run : b.doing === "fighting" ? PACE.shift : b.doing === "back" ? PACE.over : PACE.walk;
        if (b.doing === "crossing" && b.crossing && !this.shouted.has(b.id)) { this.shouted.set(b.id, t); if (dt > 0 || seen.bodies.length === 1) this.noise.push({ kind: "shout", side: b.side, deck: m.deck, x: m.x, y: m.y, z: m.z + 1.6, toward: 0 }); } else if (b.doing === "ready" || b.doing === "standing") this.shouted.delete(b.id);
      }
      if (aloft || m.way[0]?.up) { m.act = "over"; const w = m.way[0]; if (w) { const to = w.deck === m.deck ? w : m.deck === "ours" ? inOurs(this.lie, w) : inHers(this.lie, w); if (off(to, m) > 0.05) m.facing = turnTo(m.facing, Math.atan2(to.y - m.y, to.x - m.x), dt * 7); } continue; }
      const going = m.speed > 0.7, out = Math.sign(m.deck === "ours" ? this.lie.right : inHers(this.lie, { x: 0, y: 0 }).y) || 1;
      // The nearest of the others who is on his feet and has not given in.
      let foe: Man | null = null, near = WARY; if (b && b.doing !== "given-up") for (const e of afoot[m.deck]) if (e.side !== m.side && e.arms !== "none") { const dx = e.x - m.x, dy = e.y - m.y, d = dx * dx + dy * dy; if (d < near * near) { near = Math.sqrt(d); foe = e; } }
      const face = (a: number, quick = 6) => { m.facing = dt > 0 ? turnTo(m.facing, a, dt * quick) : a; };
      if (!b || m.leaves) { m.act = "run"; m.arms = "none"; if (m.goal) face(Math.atan2(m.goal.y - m.y, m.goal.x - m.x)); continue; }
      if (b.doing === "given-up") { m.act = m.seed < 0.45 ? "sit" : "yield"; face(Math.atan2(-m.y, 0.3) + (m.seed - 0.5) * 2); continue; }
      if (foe && !seen.over && b.doing !== "running") {
        face(Math.atan2(foe.y - m.y, foe.x - m.x), 8);
        if (near < REACH) {
          m.act = "fight"; const long = 1.15 + 0.9 * m.seed, was = m.beat; m.beat = (((t + m.seed * 7) / long) % 1 + 1) % 1;
          if (dt > 0 && m.beat < was) { if (m.arms === "pistol" && !m.fired) { m.fired = true; this.noise.push({ kind: "pistol", side: m.side, deck: m.deck, x: m.x, y: m.y, z: m.z + 1.35, toward: m.facing }); } else if (hash(`${m.id}${Math.floor(t / long)}`) < 0.5) this.noise.push({ kind: "steel", side: m.side, deck: m.deck, x: m.x, y: m.y, z: m.z + 1.3, toward: 0 }); }
        } else m.act = m.arms === "musket" || m.arms === "pistol" ? "aim" : "guard";
        continue;
      }
      if (going) { m.act = "run"; if (m.loose && m.goal) face(Math.atan2(m.goal.y - m.y, m.goal.x - m.x)); continue; }
      switch (b.doing) {
        case "lying": m.act = m.goal && off(m, m.goal) < 0.3 ? "lie" : "kneel"; { const a = m.seed < 0.5 ? 0 : Math.PI; if (m.act !== "lie") m.head = undefined; face(m.act === "lie" ? (m.head ??= this.lies(m, a + (m.seed - 0.5) * 0.5)) : (out * Math.PI) / 2, 5); } break;
        case "massing": case "crossing": m.act = "guard"; face((out * Math.PI) / 2 + (m.seed - 0.5) * 0.8); break;
        case "guns": m.act = "gun"; face((out * Math.PI) / 2 + (m.seed - 0.5) * 0.7); break;
        case "running": case "back": m.act = "run"; break;
        default: {
          const to = b.fires; m.act = "stand";
          if (to && m.arms === "musket") {
            const s = this.ships[to.deck], p = { x: this.middle(s, to.place), y: 0 }, q = to.deck === m.deck ? p : m.deck === "ours" ? inOurs(this.lie, p) : inHers(this.lie, p); face(Math.atan2(q.y - m.y, q.x - m.x) + (m.seed - 0.5) * 0.4);
            this.musket(m, dt);
          } else face((out * Math.PI) / 2 + (m.seed - 0.5) * 2.4, 2);
        }
      }
      m.down = m.act === "lie" ? Math.min(1, m.down + dt * 1.5 + (dt === 0 ? 1 : 0)) : 0;
    }
    for (const m of this.men) if (m.act !== "lie" && m.act !== "fallen" && m.act !== "carried") m.down = 0;
    // The few nearest to a rope that is being cut or passed.
    for (const r of seen.ropes) {
      const deck = r.at.deck, w = this.ways.find((x) => x[deck] === r.at.place) ?? this.ways[0], known = r.x !== undefined && r.y !== undefined, c = known ? { x: r.x!, y: r.y! } : w?.c[deck]; if (!c) continue;
      const by_ = known ? afoot[deck].filter((x) => x.rope === ropeId(r) && off(x, outOfThings(this.ships[deck], c.x, c.y)) < 1.8) : afoot[deck].filter((x) => !x.load && !x.hurt);
      for (const m of by_.filter((x) => x.side === r.side && !x.way.length && x.act !== "fight" && x.act !== "aloft" && x.act !== "climb" && x.act !== "lie").sort((a, b) => off(a, c) - off(b, c)).slice(0, AT_ROPE)) { m.act = r.what === "axes" ? "axe" : "haul"; if (r.what === "axes") m.arms = "axe"; m.beat = (((t + m.seed * 3) / 1.3) % 1 + 1) % 1; m.facing = turnTo(m.facing, Math.atan2(c.y - m.y, c.x - m.x), dt > 0 ? dt * 6 : 9); }
    }
  }
  /** Loading, aiming and firing by his own clock. */
  private musket(m: Man, dt: number): void {
    const c = (this.t + m.seed * ROUND_S * 7) / ROUND_S, n = Math.floor(c), k = c - n; m.beat = k;
    m.act = k > 1 - AIMS_S / ROUND_S || k < 0.03 ? "aim" : "load";
    if (n !== m.shot) { if (dt > 0) this.noise.push({ kind: "musket", side: m.side, deck: m.deck, x: m.x, y: m.y, z: m.z + 1.45, toward: m.facing }); m.shot = n; }
  }

  /** A round of grape: from the two guns of that part of her that bear. */
  private guns(seen: DeckSeen, jump: boolean): void {
    for (const g of seen.guns) {
      const at = this.t - g.ago, had = this.fires.get(g.id); if (had !== undefined && at - had < 40) continue;
      this.fires.set(g.id, at); if (jump && g.ago > 2) continue;
      const s = this.ships[g.side], out = Math.sign(g.side === "ours" ? this.lie.right : inHers(this.lie, { x: 0, y: 0 }).y) || 1, to = { x: this.middle(this.ships[g.bears.deck], g.bears.place), y: 0 }, aim = g.bears.deck === g.side ? to : g.side === "ours" ? inOurs(this.lie, to) : inHers(this.lie, to);
      const l = s.guns.filter((q) => Math.sign(q.y) === out && Math.abs(q.y) > 0.8), own = l.filter((q) => placeOf(s, q.x) === g.at), two = (own.length ? own : l).sort((a, b) => Math.abs(a.x - aim.x) - Math.abs(b.x - aim.x)).slice(0, 2);
      for (const q of two) this.noise.push({ kind: "gun", side: g.side, deck: g.side, x: q.x, y: q.y + (out * q.length) / 2, z: q.z, toward: Math.atan2(aim.y - q.y, aim.x - q.x) });
    }
  }

  /** The men in the tops, and those on their way up the shrouds. */
  private tops(seen: DeckSeen, dt: number): void {
    for (const side of ["ours", "hers"] as const) {
      const w = seen.tops.find((x) => x.side === side), shape = this.ships[side], masts = ["main", "fore"].flatMap((id) => { const m = shape.masts.find((x) => x.id === id), L = m && levelsOf(shape, m); return m && L && L.top !== null ? [{ m, top: L.top, half: L.topHalf }] : []; });
      const have = this.men.filter((m) => m.side === side && (m.act === "aloft" || m.act === "climb")), n = masts.length && w ? w.men + w.climbing : 0;
      for (const m of have.slice(n)) this.men.splice(this.men.indexOf(m), 1);
      if (!n || !w) continue;
      const out = Math.sign(side === "ours" ? this.lie.right : inHers(this.lie, { x: 0, y: 0 }).y) || 1, enemy = side === "ours" ? inOurs(this.lie, { x: -6, y: 0 }) : inHers(this.lie, { x: -6, y: 0 });
      for (let i = have.length; i < n; i++) { const b = { id: `tops-${side}`, side, look: side === "ours" ? "marines" : "soldiers", arms: "bayonet", at: { deck: side, place: "waist" }, men: n, doing: "standing" } as SeenBody; this.make(b, side, false); const m = this.men[this.men.length - 1]!; m.body = null; m.act = "climb"; m.arms = "musket"; have.push(m); }
      have.slice(0, n).forEach((m, i) => {
        // Four to a top, the main top filled first; the rest stand where there is room.
        const at = masts[Math.min(masts.length - 1, Math.floor(i / 5))]!, k = i % 5, x = mastAt(shape, at.m, at.top) + [-0.55, 0.35, -0.95, -0.1, -0.75][k]! * at.half * 0.75, y = out * [0.75, 0.68, 0.2, 0.92, -0.45][k]! * at.half;
        if (i < w.men) { m.act = "aloft"; m.x = x; m.y = y; m.z = at.top + 0.07; m.speed = 0; const a = Math.atan2(enemy.y - y, enemy.x - x) + (m.seed - 0.5) * 0.3; m.facing = a; this.musket(m, dt); m.act = "aloft"; return; }
        // Up the weather side of the shrouds, a minute from the rail to the top.
        const up = Math.min(0.97, ((this.t - m.since) / 60) * (0.8 + 0.3 * m.seed) + 0.03 * (i % 4)), z0 = railTopAt(shape.hull, at.m.x), x0 = at.m.x - 0.6 - 0.7 * (i % 3), y0 = out * sideAt(shape, x0); m.act = "climb"; m.x = x0 + (x - x0) * up; m.y = y0 + (out * 0.5 - y0) * up; m.z = z0 + (at.top - 1.4 - z0) * up; m.facing = Math.atan2(-m.y, 0); m.gone += dt * 0.4;
      });
    }
  }
}
