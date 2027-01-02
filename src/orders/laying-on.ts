/**
 * An open-sea fight in which either ship may be laid aboard while she still fights (docs/design/boarding-while-fighting.md, B6): what comes before the fight on
 * deck, and after it. The two ships fight with their guns by the ordinary rules of the game. When one means to board, and comes within a grapnel's throw, the
 * grapnels are thrown; when the ships are held and their sides touch, or a bowsprit lies foul over the other's deck, the fight on deck begins, laid out by how they lie. When there is water between them again
 * they go back to their guns, and either may try it again.
 *
 * `World.handToHand` stands the whole time: with `guns` set it is the great guns, and with it unset the fight on deck. Its level alone (`hand-to-hand`).
 */
import * as Maths from "../core/maths.ts";
import { Rng } from "../core/rng.ts";
import { pointInPolygon } from "../core/shapes.ts";
import { CABLE } from "../core/units.ts";
import { placeAlong, sparsOf } from "../contact/bowsprit.ts";
import { PAR_TEMPER, type Temper } from "../crew/company.ts";
import { crewQuality } from "../crew/enemy-company.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { bodyToWorld, hullPolygon, worldToBody } from "../ship/outline.ts";
import { shapeOf } from "../ship/shape.ts";
import { bandState, beginBoarding, bestGrape, callBand, counsel, grapeAt, HELD_S, keepFast, lieDown, partyLost, post, pressedAt, sendBand, sendSoldiers, soldiersToGo, toSend, UNHELD_S, type Band, type HandToHand } from "./boarding.ts";
import { adopt, JUMP } from "./boarding-ropes.ts";
import { callBoarders, createMind, crippled, factsFor, lookOver, seenAt, sendBack, settle, SHAKEN, THINKS_S, turnsBack, weigh, type BoardMind, type GaveUp } from "./boarding-mind.ts";
import { captainOf, type Captain } from "./captain.ts";
import { partyBy, type Way } from "./deck-fight.ts";
import { ensureGuns } from "./guns.ts";
import { GRAPPLE } from "./grapnels.ts";
import { halfBreadth, holding, holdsOf, lash, madeFast, nearestSide, throwGrapnels } from "./holds.ts";
import { MUSKET_REACH } from "./musketry.ts";
import { menOut } from "./rulings.ts";
import { fitSoldiers, placeByRange, placeSoldiers, settleSoldiers, SOLDIERS, soldiersSeen } from "./soldiers.ts";
import { gapBetween, near } from "./solids.ts";
// world.ts imports boarding.ts, and it this; each uses the other only inside functions, so the cycle is safe.
import { DT, ours, seedFor, type Vessel, type World } from "./world.ts";

/** An open-sea fight: what is kept from one time alongside to the next. */
export interface OpenFight {
  careful: boolean;
  /** How often the ships have been fast. */
  times: number;
  /** Her captain, while the fight is on deck and he sails her no longer by the rules of the guns. */
  captain?: Captain;
  /** How far off her captain is in counting our people, and our first lieutenant in judging how many of hers are hurt: one draw each, 1 being right. */
  eye: number;
  judge: number;
  /** Her captain, boarded: he keeps us fast, or has everything cut; and whether his people were at the rail for us. As he weighed it before we touched. */
  hers?: { keeps?: true; cuts?: true; waits?: true };
  /** What the first lieutenant has said, once: that it was too soon, or that there was a chance. */
  said?: { soon?: true; ripe?: true };
  /** Told off to repel boarders: they go where she comes. */
  repel?: true;
  /** The officers of ours who have fallen leading. */
  down?: Partial<Record<Band, true>>;
  /** The ship whose people have the first lashing to pass, till they are at it. */
  lash?: string;
  /** Some of ours have been in her: the lesson's last page reads it (learn/boarding.ts). */
  went?: true;
  /** Of ours, left in her: prisoners. */
  taken?: number;
  /** When the first gun might have been fired (s): the length of the whole of it. */
  from: number;
  /** Our killed and wounded before this time alongside. */
  base?: { killed: number; wounded: number };
}

/** A place of one ship is a way across while the other's side is within so far of it (m): the grapnelled ships work, and nobody goes at the widest of it. ESTIMATE. */
const WITHIN = 3;
/** Forward the sides fall away, but the catheads and the anchors at them stand out: so much further. And the bowsprit is got on to where its yard crosses it, two thirds of the way out. ESTIMATES. */
const CATHEAD = 1, YARD_OUT = 2 / 3;

/**
 * The ways across, by how the two ships lie (`boarding.ts` has the two the levels begin with, and this gives them back). The ship whose middle lies further aft
 * brings her gangway, her fore chains and her bowsprit against the other, each where it comes; a bowsprit's yard stands out as far as her own side.
 */
export function waysAsSheLies(me: Vessel, v: Vessel): Way[] {
  const [a, b] = worldToBody(me.ship, { x: v.ship.x, y: v.ship.y }).x >= 0 ? [me, v] : [v, me];
  const spar = sparsOf(a.cls, a.ship.sectionsLost), fore = shapeOf(a.cls).masts.find((m) => m.id === "fore")?.x ?? a.cls.hull.lwl / 4;
  const B = hullPolygon(b.cls.hull.lwl, b.cls.hull.beam, b.ship);
  // The other's side nearest to so far along this one, and how far off.
  const against = (x: number, half: number) => [half, -half].map((y) => {
    const p = bodyToWorld(a.ship, x, y), s = nearestSide(b, p);
    return { far: pointInPolygon(p, B) ? 0 : s.far, on: worldToBody(b.ship, s.at).x };
  }).sort((p, q) => p.far - q.far)[0]!;
  const ways: Way[] = [], add = (id: string, name: string, x: number, on: number, perMin: number): void => {
    const from = placeAlong(a.cls, x), to = placeAlong(b.cls, on), pair = a === me ? { ours: from, hers: to } : { ours: to, hers: from };
    if (!ways.some((w) => w.ours === pair.ours && w.hers === pair.hers)) ways.push({ id, name, ...pair, perMin });
  };
  const gangway = against(0, halfBreadth(a, 0)), chains = against(fore, halfBreadth(a, fore)), out = spar ? spar.from + (spar.bowspritEnd - spar.from) * YARD_OUT : 0, head = spar && against(out, a.cls.hull.beam / 2);
  if (gangway.far <= WITHIN) add("gangway", "the gangway", 0, gangway.on, 25);
  if (chains.far <= WITHIN + CATHEAD) add("chains", "the fore chains", fore, chains.on, 10);
  if (head && head.far <= WITHIN && Math.abs(head.on) < b.cls.hull.lwl / 2 - 0.5) add("bowsprit", "the bowsprit", out, head.on, 8);
  if (ways.length || gapBetween(me, v) > WITHIN) return ways;
  // They touch, and at none of those: over the rail where they are nearest, a few at a time.
  const P = hullPolygon(a.cls.hull.lwl, a.cls.hull.beam, a.ship).map((p) => ({ p, ...nearestSide(b, p) })).sort((p, q) => p.far - q.far)[0]!;
  add("chains", "the rail", worldToBody(a.ship, P.p).x, worldToBody(b.ship, P.at).x, 10);
  return ways;
}

/** An open-sea fight begins, with the guns. */
export function beginOpen(world: World, enemy: string, o: { careful: boolean }): HandToHand {
  ensureGuns(ours(world)).target = enemy; // there is one enemy, and the guns are laid on her
  const dice = new Rng(seedFor(world.rng, "laying-on"));
  const v = world.ships.find((x) => x.id === enemy)!, open: OpenFight = { careful: o.careful, times: 0, from: world.t, eye: 0.8 + 0.4 * dice.next(), judge: 0.7 + 0.6 * dice.next() }, c = captainOf(v);
  if (c) c.mind = createMind(open.eye, menOut(ours(world)));
  return (world.handToHand = atTheGuns(world, v, open));
}
/** Both ships at their guns, with the people each has. */
function atTheGuns(world: World, v: Vessel, open: OpenFight): HandToHand {
  const b = beginBoarding(world, setup(world, v, open.careful));
  b.fight.apart = true; b.fight.lashings = [];
  b.guns = world.t; b.open = open;
  return b;
}

/** "Prepare to repel boarders", before she has touched: Mr Lisle's people told off for it, who go where she comes aboard. */
export function tellOffToRepel(world: World): ReturnType<typeof callBand> {
  world.handToHand!.open!.repel = true;
  return callBand(world, "first");
}

/** Her people and ours as the guns have left them. */
function setup(world: World, v: Vessel, careful: boolean) {
  const me = ours(world), temper: Temper = { ...PAR_TEMPER, quality: crewQuality(v.ship.crew) }, soldiers = billFor(v.cls).groups.find((g) => g.kind === "marines")?.men ?? 0;
  return {
    enemy: v.id, careful, lies: { x: 0, y: 0, dh: 0 },
    ours: { company: me.cls.complement, down: menOut(me), temper: PAR_TEMPER, beam: me.cls.hull.beam },
    hers: { company: v.cls.complement, down: menOut(v), temper, beam: v.cls.hull.beam, soldiers },
  };
}

/** Either ship of an open-sea fight, for the other: she may be laid aboard though she fights. */
export const openEnemy = (world: World, id: string): Vessel | undefined => {
  const b = world.handToHand;
  return b?.open && !b.ended && (id === b.enemy || id === ours(world).id) ? world.ships.find((v) => v.id === id) : undefined;
};

/** He comes from no further than this (m), and gives it up after so long (s), unless he is as near as `NEARLY`; tries again no sooner than `AGAIN_S`; and so many times. His boarders are called so near her (m), and so long after it (s) our first lieutenant says that he can't get hold of us. ESTIMATES. */
const COMES_FROM = 2 * CABLE, GIVES_UP_S = 900, MOST_TRIES = 2, NEARLY = 100, AGAIN_S = 600, CALLS_AT = 150, BAFFLED_S = 180;
/** So many people for one of hers, and she is boarded with a good chance though she is whole: our first lieutenant's rule. ESTIMATE. */
const ENOUGH_MORE = 1.5;
/** Hers are counted when they have been seen. */
const fitIn = (v: Vessel): number => v.cls.complement - menOut(v) + (v.soldiers && !(captainOf(v) && !v.soldiers.seen) ? fitSoldiers(v) : 0);
const lostOf = (v: Vessel): number => menOut(v) / v.cls.complement;

/** The first lieutenant's eye for it: he goes by how many of hers he thinks are down, and by her masts. */
function shaken(world: World, v: Vessel, o: OpenFight): number { return crippled(v) ? 1 : lostOf(v) * o.judge; }

/** What he would do about boarding her now: too soon, or she may be had. */
export function chance(world: World): boolean {
  const b = world.handToHand!, v = world.ships.find((x) => x.id === b.enemy)!;
  return shaken(world, v, b.open!) >= RIPE && fitIn(ours(world)) >= 0.8 * fitIn(v);
}
/** Whether, by his eye, we are getting much the worst of it. */
export function worsted(world: World): boolean {
  const b = world.handToHand!, v = world.ships.find((x) => x.id === b.enemy)!, mine = lostOf(ours(world));
  return mine >= RIPE && mine >= 2 * shaken(world, v, b.open!);
}

type Tell = (data: Record<string, unknown>, significance?: 1 | 2 | 3, stop?: boolean) => void;
/** What each of them makes of it while the ships are at their guns: her captain, who may come at us; and our first lieutenant, who says his mind once. */
export function mindsOf(world: World, b: HandToHand, tell: Tell): void {
  const o = b.open!, me = ours(world), v = world.ships.find((x) => x.id === b.enemy)!, c = captainOf(v), said = (o.said ??= {}), range = Maths.hypot(v.ship.x - me.ship.x, v.ship.y - me.ship.y);
  if (me.soldiers || v.soldiers) soldiersAtTheGuns(world, me, v, tell);
  // Ordered to lay her aboard: once, whatever comes of it.
  if (meansTo(me, v) && !said.soon) {
    said.soon = true;
    if (shaken(world, v, o) < SHAKEN && fitIn(me) < ENOUGH_MORE * fitIn(v)) tell({ what: "too-soon", whole: lostOf(v) * o.judge < SHAKEN / 2 }, 2, true); else said.ripe = true;
  }
  if (Math.floor(world.t / LOOKS_EVERY) === Math.floor((world.t - DT) / LOOKS_EVERY)) return;
  if (!said.ripe && !meansTo(me, v) && range <= COMES_FROM && shaken(world, v, o) >= RIPE && fitIn(me) >= 0.8 * fitIn(v)) { said.ripe = true; tell({ what: "ripe", mast: crippled(v) }, 2, true); }
  if (c?.mind) minds(world, v, me, c, c.mind, tell, b);
  // A coded captain of ours who has been given a mind for it (the measures): nothing is told of him.
  const mine = captainOf(me);
  if (mine?.mind) minds(world, me, v, mine, mine.mind, () => {}, b);
}

/** So many of ours struck are told together, no more often than so (s). */
const SEVERAL = 3, SOLDIERS_TOLD_S = 180;
/** The soldiers of either ship while the ships are at their guns (B8): up and down their ladders, placed by an officer where no captain of ours says; and what is told of them. */
function soldiersAtTheGuns(world: World, me: Vessel, v: Vessel, tell: Tell): void {
  settleSoldiers(world, v);
  if (settleSoldiers(world, me)) tell({ what: "soldiers-up", at: me.soldiers!.at }, 1);
  const hers = seenAt(world, v, me), his = seenAt(world, me, v);
  if (v.soldiers && captainOf(v)) placeByRange(world, v, hers ?? Infinity, MUSKET_REACH);
  // Our captain is below wounded and has sent up nothing, or the measures have put a coded captain in his place.
  if (me.soldiers && ((world.wounded && !world.wounded.held) || captainOf(me))) placeByRange(world, me, his ?? Infinity, MUSKET_REACH);
  if (v.soldiers && !v.soldiers.seen && his !== null && soldiersSeen(v, his).people) { v.soldiers.seen = true; tell({ what: "her-soldiers", men: fitSoldiers(v), lying: v.soldiers.at === "lying" }, 2, true); }
  const s = me.soldiers, down = s ? s.killed + s.wounded : 0;
  if (s && down - s.told >= SEVERAL && world.t - (s.toldAt ?? -1e9) >= SOLDIERS_TOLD_S) { tell({ what: "soldiers-hit", men: down - s.told, at: s.at }, 2); s.told = down; s.toldAt = world.t; }
}

/** One captain's look at the other, for boarding her and being boarded (boarding-mind.ts). */
function minds(world: World, v: Vessel, her: Vessel, c: Captain, m: BoardMind, tell: Tell, b: HandToHand): void {
  lookOver(world, v, her, m);
  if (!c.fighting) return;
  // Where he sees her, and not where she is: nowhere, when he has lost her.
  const seen = seenAt(world, v, her), range = seen ?? Infinity;
  const f = factsFor(world, v, her, m, c.temperament === "careful"), w = (m.weighed = weigh(f));
  settle(m, f);
  // What he sees he thinks over before he acts on it (boarding-mind.ts): he has seen it at two looks running.
  const sure = (it: boolean): boolean => { if (!it) { delete m.thinks; return false; } return world.t - (m.thinks ??= world.t) >= THINKS_S - DT; };
  if (c.boarding) {
    m.began ??= { odds: w.odds, below: f.mine.below };
    const back = seen === null ? "lost to sight" : turnsBack(m.began, f), why: GaveUp | null = sure(!!back) ? back : world.t - m.comes! >= GIVES_UP_S ? "time" : seen !== null && range >= 3 * COMES_FROM ? "too far" : null;
    // With a rope's length between them he does not think better of it, whatever the watch says or he sees.
    if (!why || range < NEARLY) {
      if (m.called !== undefined && !m.baffled && world.t - m.called >= BAFFLED_S) { m.baffled = true; tell({ what: "cannot-reach" }, 2); }
      if (range > CALLS_AT) return;
      m.called ??= world.t;
      if (v === ours(world)) callBand(world, "first"); else if (callBoarders(world, v)) tell({ what: "they-muster", told: !!b.band.first || !!b.open?.repel }, 2, true);
      return;
    }
    delete c.boarding; delete m.comes; delete m.began; delete m.thinks; delete m.called; delete m.baffled; m.gave = world.t; m.why = why;
    sendBack(v);
    tell({ what: "sheers-off", why }, 2);
  } else if (m.tries < MOST_TRIES && world.t - (m.gave ?? -1e9) >= AGAIN_S && sure(range <= COMES_FROM && w.goes)) {
    c.boarding = true; m.comes = world.t; m.tries++; m.began = { odds: w.odds, below: f.mine.below }; delete m.thinks;
    tell({ what: "means-to-board", told: !!b.band.first || !!b.open?.repel }, 3, true);
  } else if (m.fears && c.plan?.kind === "haul-off" && !m.said.shies) { m.said.shies = true; tell({ what: "shies" }, 2); }
  else if (m.stands && !m.said.waits) { m.said.waits = true; tell({ what: "waits" }, 2); }
}
/** They look at each other so often (s); and as many of hers down as in the ships that were carried, he says there is a chance. */
const LOOKS_EVERY = 10;
export const RIPE = 0.25;

/** Whether a ship is being laid aboard the other by whoever commands her. */
function meansTo(v: Vessel, other: Vessel): boolean {
  const t = v.crew.task;
  return (t?.kind === "alongside" && t.vessel === other.id) || (!!captainOf(v)?.boarding && captainOf(v)!.enemy === other.id);
}

/** The ships at their guns: grapnels thrown by whoever means to board, and the fight on deck begun when they are held side to side. True when it is. */
export function stepLayingOn(world: World, b: HandToHand): boolean {
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy)!;
  if (!near(me, v, GRAPPLE.reach + 1)) return false;
  const gap = gapBetween(me, v), fast = madeFast(world, me.id, v.id), by = [me, v].filter((x) => meansTo(x, x === me ? v : me));
  // Or one ship's bowsprit is foul of the other and lies over her deck: a bridge, though there is water between the sides (B7; the record has many).
  const over = fast && holdsOf(world, me.id, v.id).some((h) => h.kind === "bowsprit" && holding(h)) && waysAsSheLies(me, v).some((w) => w.id === "bowsprit");
  for (const x of by) {
    const other = x === me ? v : me, working = world.holds?.work.some((w) => w.by === x.id);
    if (working || holdsOf(world, me.id, v.id).some((h) => h.kind === "grapnel" || h.kind === "lashing")) continue;
    // Held by her gear alone, with the sides together: a lashing at once. Else grapnels, as soon as they will reach.
    if (fast && gap <= JUMP) lash(world, x, other, { what: "side" }); else if (over) lash(world, x, other, { what: "bowsprit" }); else if (gap <= GRAPPLE.reach) throwGrapnels(world, x, other);
  }
  if (!fast || (gap > JUMP && !over)) return false;
  begins(world, b, by.length === 1 && by[0] === v);
  return true;
}

/** Held, and side to side. The guns fall silent but for what the fight on deck fires, and her captain has other things to do than sail her. */
function begins(world: World, was: HandToHand, repels: boolean): void {
  const me = ours(world), v = world.ships.find((x) => x.id === was.enemy)!, open = was.open!, r = me.rulings;
  const b = beginBoarding(world, { ...setup(world, v, open.careful), ways: waysAsSheLies(me, v), ...(repels ? { repels: true as const } : {}) });
  delete b.closes; // she is alongside already
  b.open = { ...open, times: open.times + 1, base: { killed: r?.killed ?? 0, wounded: r?.wounded ?? 0 } };
  // What was told off before she touched is told off still, and what he makes of her numbers is the same man's guess.
  b.band = was.band; b.guess = was.guess;
  if (open.repel && repels) b.posts = { first: b.fight.ways[0]!.ours };
  delete b.open.repel;
  // What is in the guns goes off as she touches, if it is grape; round shot must be fired and grape loaded.
  const side = worldToBody(me.ship, { x: v.ship.x, y: v.ship.y }).y > 0 ? "starboard" as const : "larboard" as const;
  const held = (x: Vessel, s: "starboard" | "larboard"): boolean => { const gs = (x.cls.armament ?? []).filter((g) => g.side === s); return 2 * gs.filter((g) => x.guns?.state[g.id]?.loaded?.shot === "grape").length >= gs.length; };
  const ourGrape = held(me, side), hers = worldToBody(v.ship, { x: me.ship.x, y: me.ship.y }).y > 0 ? "starboard" as const : "larboard" as const;
  for (const g of b.fight.guns) g.ready = held(g.side === "ours" ? me : v, g.side === "ours" ? side : hers) ? HELD_S : UNHELD_S;
  if (ourGrape) b.fight.aim.ours = { grape: b.fight.ways[0]!.hers };
  const c = captainOf(v), m = c?.mind;
  sendBack(v);
  delete b.open.hers;
  if (m && !repels) {
    b.open.hers = { ...(m.lets ? { keeps: true as const } : { cuts: true as const }), ...(m.lets || m.stands ? { waits: true as const } : {}) };
    if (m.lets) b.fight.cuts = "not";
  }
  if (m) { delete m.fears; delete m.stands; }
  if (c) { b.open.captain = c; delete v.officer; if (c.down) b.fight.decks.hers.captain.up = false; }
  // Our captain is on his own quarterdeck and may be struck there, unless he is below already.
  if (world.nerve && !world.wounded) b.fight.decks.ours.captain.up = true;
  // Fast, there is no sailing her by the coded captain's rules: the first lieutenant has the fight on deck.
  if (captainOf(me)) me.officer = null;
  // The master keeps with her at her speed, as he is doing: to back a topsail while she has way on tears the grapnels out (tried, 2026-12-31).
  delete world.wounded?.held;
  world.handToHand = b;
  b.open.lash = repels ? v.id : me.id;
  adopt(world, b);
}

/** So often the first lieutenant looks about him (s). */
const HE_ACTS_S = 5;
/** The captain is below wounded and has sent up no order: the first lieutenant does what he would have advised. */
export function lieutenantFights(world: World, b: HandToHand, tell: Tell): void {
  if (world.wounded?.held || Math.floor(world.t / HE_ACTS_S) === Math.floor((world.t - DT) / HE_ACTS_S)) return;
  if (b.told.takesOver === undefined) { b.told.takesOver = world.t; tell({ what: "takes-over" }, 2); }
  const me = ours(world), s = me.soldiers;
  // The soldiers up, and at the rail to fire, unless they are wanted lying down or are over there (B8).
  if (s?.at === "below" && !s.going) placeSoldiers(world, me, "rail");
  const f = b.fight, troops = partyBy(f, SOLDIERS), grape = (): void => { if (!f.aim.ours?.grape) grapeAt(world, bestGrape(b)); };
  // The captain's last order before he fell was to cut her clear: it stands, and nobody is sent over or puts a lashing on again.
  if (world.holds?.work.some((x) => x.by === ours(world).id && x.what === "cut") && !pressedAt(b)) return;
  const what = counsel(b);
  if (troops?.lying && what !== "no-more" && what !== "hopeless") troops.lying = false;
  switch (what) {
    case "help": { const at = pressedAt(b)!; for (const who of toSend(b, at).slice(0, 1)) post(world, who, at); break; }
    case "soon": if (bandState(b, "first") === "stations") callBand(world, "first"); grape(); break;
    case "second": callBand(world, "second"); break;
    case "go": case "follow-up": sendBand(world, "first"); if (bandState(b, "first") !== "coming" && bandState(b, "first") !== "ready" && soldiersToGo(b)) sendSoldiers(world); break;
    case "back-up": if (soldiersToGo(b)) sendSoldiers(world); else sendBand(world, "second"); break;
    case "lash": keepFast(world); break;
    case "no-more": case "hopeless": lieDown(world, true); grape(); break;
  }
}

/** The grapnels hold her for the moment: whoever brought the ships together has men standing by with a lashing, who pass it as soon as the sides are near enough. */
export function passTheFirst(world: World, b: HandToHand): void {
  const id = b.open?.lash, me = ours(world), v = world.ships.find((x) => x.id === b.enemy)!;
  if (id && lash(world, id === me.id ? me : v, id === me.id ? v : me, { what: "side" }).ok) delete b.open!.lash;
}

/** There is water between them again, and each has lost whom it has lost: her captain has his ship back and thinks afresh, and either may try it again. */
export function gunsAgain(world: World, v: Vessel, b: HandToHand): void {
  const { captain: c, base: _, lash: __, ...open } = b.open!, lost = partyLost(b);
  if (c) {
    delete c.boarding;
    // Thrown back, or rid of us, he does not come again for a while.
    if (c.mind) { delete c.mind.comes; delete c.mind.began; delete c.mind.called; delete c.mind.baffled; c.mind.gave = world.t; }
    if (!b.fight.decks.hers.captain.up) c.down ??= { t: world.t, by: ours(world).id };
    c.plan = null; c.pending = null; c.nextLook = 0;
    v.officer = c;
  }
  const n = atTheGuns(world, v, { ...open, taken: (open.taken ?? 0) + lost.taken, down: { ...open.down, ...lost.leaders } });
  n.guess = b.guess;
  world.handToHand = n;
}
