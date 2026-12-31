/**
 * An open-sea fight in which either ship may be laid aboard while she still fights (docs/design/boarding-while-fighting.md, B6): what comes before the fight on
 * deck, and after it. The two ships fight with their guns by the ordinary rules of the game. When one means to board, and comes within a grapnel's throw, the
 * grapnels are thrown; when the ships are held and their sides touch, the fight on deck begins, laid out by how they lie. When there is water between them again
 * they go back to their guns, and either may try it again.
 *
 * `World.handToHand` stands the whole time: with `guns` set it is the great guns, and with it unset the fight on deck. Its level alone (`hand-to-hand`).
 */
import * as Maths from "../core/maths.ts";
import { pointInPolygon } from "../core/shapes.ts";
import { placeAlong, sparsOf } from "../contact/bowsprit.ts";
import { PAR_TEMPER, type Temper } from "../crew/company.ts";
import { crewQuality } from "../crew/enemy-company.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { bodyToWorld, hullPolygon, worldToBody } from "../ship/outline.ts";
import { shapeOf } from "../ship/shape.ts";
import { beginBoarding, callBand, HELD_S, partyLost, UNHELD_S, type Band, type HandToHand } from "./boarding.ts";
import { adopt, JUMP } from "./boarding-ropes.ts";
import { captainOf, type Captain } from "./captain.ts";
import type { Way } from "./deck-fight.ts";
import { ensureGuns } from "./guns.ts";
import { GRAPPLE } from "./grapnels.ts";
import { halfBreadth, holdsOf, lash, madeFast, nearestSide, throwGrapnels } from "./holds.ts";
import { menOut } from "./rulings.ts";
import { gapBetween, near } from "./solids.ts";
// world.ts imports boarding.ts, and it this; each uses the other only inside functions, so the cycle is safe.
import { ours, type Vessel, type World } from "./world.ts";

/** An open-sea fight: what is kept from one time alongside to the next. */
export interface OpenFight {
  careful: boolean;
  /** How often the ships have been fast. */
  times: number;
  /** Her captain, while the fight is on deck and he sails her no longer by the rules of the guns. */
  captain?: Captain;
  /** Told off to repel boarders: they go where she comes. */
  repel?: true;
  /** The officers of ours who have fallen leading. */
  down?: Partial<Record<Band, true>>;
  /** The ship whose people have the first lashing to pass, till they are at it. */
  lash?: string;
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
  return (world.handToHand = atTheGuns(world, world.ships.find((x) => x.id === enemy)!, { careful: o.careful, times: 0, from: world.t }));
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

/** Whether a ship is being laid aboard the other by whoever commands her. */
function meansTo(v: Vessel, other: Vessel): boolean {
  const t = v.crew.task;
  return t?.kind === "alongside" && t.vessel === other.id;
}

/** The ships at their guns: grapnels thrown by whoever means to board, and the fight on deck begun when they are held side to side. True when it is. */
export function stepLayingOn(world: World, b: HandToHand): boolean {
  const me = ours(world), v = world.ships.find((x) => x.id === b.enemy)!;
  if (!near(me, v, GRAPPLE.reach + 1)) return false;
  const gap = gapBetween(me, v), fast = madeFast(world, me.id, v.id), by = [me, v].filter((x) => meansTo(x, x === me ? v : me));
  for (const x of by) {
    const other = x === me ? v : me, working = world.holds?.work.some((w) => w.by === x.id);
    if (working || holdsOf(world, me.id, v.id).some((h) => h.kind === "grapnel" || h.kind === "lashing")) continue;
    // Held by her gear alone, with the sides together: a lashing at once. Else grapnels, as soon as they will reach.
    if (fast && gap <= JUMP) lash(world, x, other, { what: "side" }); else if (gap <= GRAPPLE.reach) throwGrapnels(world, x, other);
  }
  if (!fast || gap > JUMP) return false;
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
  const c = captainOf(v);
  if (c) { b.open.captain = c; delete v.officer; if (c.down) b.fight.decks.hers.captain.up = false; }
  world.handToHand = b;
  b.open.lash = repels ? v.id : me.id;
  adopt(world, b);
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
    if (!b.fight.decks.hers.captain.up) c.down ??= { t: world.t, by: ours(world).id };
    c.plan = null; c.pending = null; c.nextLook = 0;
    v.officer = c;
  }
  const n = atTheGuns(world, v, { ...open, taken: (open.taken ?? 0) + lost.taken, down: { ...open.down, ...lost.leaders } });
  n.guess = b.guess;
  world.handToHand = n;
}
