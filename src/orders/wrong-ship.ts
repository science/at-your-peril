/**
 * Orders that stay on the wrong ship (T184). "Close the Furet", given before she is made out, goes to the sail our people
 * take for her (T144): the one of her rig in sight, or the one they suppose her to be. What the captain named and the sail
 * it went to are kept here (`World.namedFor`). When the name is later put to another sail, the officer of the watch says so
 * and offers to go for the right one; "yes" moves every order still held on the first: the course, the station and the
 * target of the guns. Told no, he does not ask again of that sail. An order turned away because no sail could be her is kept
 * (`World.awaited`), and offered again when she is made out.
 *
 * And the guns idle (T184, item 4): an enemy firing on us within our guns' reach, ours run out and none of them ordered to
 * fire at her. The first lieutenant says so once and offers to engage her. The slack sloop's warning (press.ts) says why
 * an escort bears down, and offers nothing.
 *
 * All of it is judged from our own book (known.ts): what has been made out, never the truth.
 */
import { describeRelative, relativeBearing } from "../core/angles.ts";
import { rangeTo } from "../core/relative.ts";
import { colours, nationOf } from "./colours.ts";
import { noticed } from "./findings.ts";
import { bears, setGunTarget } from "./firing.ts";
import { gunsOf } from "./guns.ts";
import { knownOf, spokenName, type Known } from "./known.ts";
import type { Seen } from "./officers.ts";
import { clearedForAction } from "./quarters.ts";
import { kindWord } from "./stages.ts";
import { reachOf } from "./tactics.ts";
import type { OrderSpec } from "./types.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** Under an enemy's fire with no gun of ours ordered to answer her, this long (s) before he speaks: two minutes (ESTIMATE). */
export const IDLE_S = 120;

/** An order that names a vessel by her id: closing, chasing, keeping station, laying aboard. */
type Named = Extract<OrderSpec, { target: string; name: string }>;
const names = (x: OrderSpec, id: string): x is Named => "target" in x && x.target === id;

/** The captain named these briefed ships in an order now given: the sail each went to is kept. */
export function noteBriefed(world: World, briefed: readonly string[]): void {
  const list = Object.values(ours(world).known?.list ?? {});
  for (const id of briefed) {
    const k = list.find((x) => x.named && x.id === id) ?? list.find((x) => !x.named && x.supposed === id);
    if (k) (world.namedFor ??= {})[id] = k.id;
    if (k && world.awaited) delete world.awaited[id];
  }
}

/** How many orders for a ship not made out are kept, the last given. */
const AWAITED = 3;

/** An order naming a briefed ship was turned away, she not being made out: it is kept as given, to be offered again. */
export function awaitBriefed(world: World, briefed: readonly string[], line: string): void {
  for (const id of briefed) {
    const kept = ((world.awaited ??= {})[id] ?? []).filter((x) => x !== line);
    world.awaited[id] = [...kept, line].slice(-AWAITED);
  }
}

/** The sail in sight known as the briefed ship, or supposed her. */
function sailOf(world: World, briefed: string): Known | undefined {
  return Object.values(ours(world).known?.list ?? {}).find((k) => (k.deck || k.masthead) && ((k.named && k.id === briefed) || (!k.named && k.supposed === briefed)));
}
const nameOfBriefed = (world: World, id: string): string => world.briefing?.names.find((n) => n.id === id)?.name ?? "her";
const whereLies = (world: World, k: Known): string => describeRelative(relativeBearing(ours(world).ship.heading, k.last.bearing));

/** What our ship still has in hand about a sail: the course or station, and the guns. */
function heldOn(world: World, id: string): { course: boolean; guns: boolean } {
  const me = ours(world);
  return {
    course: (!!me.order && names(me.order.spec, id)) || me.crew.station?.vessel === id || !!me.queue?.specs.some((x) => names(x, id)),
    guns: !!me.guns && gunsOf(me).target === id,
  };
}

/** Whether what has been made out of a sail shows she is not the ship briefed: another's name, or a force not hers. */
function knownNotToBe(world: World, k: Known, briefed: string): boolean {
  if (k.named) return k.id !== briefed;
  const escort = world.briefing?.escorts.find((e) => e.id === briefed), her = world.ships.find((v) => v.id === k.id);
  return !!escort && !!her && k.made?.force !== undefined && kindWord(her.cls) !== escort.kind;
}

/** The officer of the watch's question: the ship the captain named is another sail than the one his orders went to. */
export function wrongShipChecks(world: World): Seen[] {
  const list = ours(world).known?.list;
  if (!list) return [];
  // Asked for before she was made out, and made out now.
  for (const [briefed, lines] of Object.entries(world.awaited ?? {})) {
    const k = sailOf(world, briefed);
    if (!k) continue;
    const name = nameOfBriefed(world, briefed);
    return [noticed("wrong-ship", {
      due: world.t, matter: `wrong-ship:${briefed}:${k.id}`, facts: { name, where: whereLies(world, k), asked: "yes", ...(k.named ? {} : { supposed: "yes" }) },
      proposal: { kind: "go-for", target: k.id, name, briefed, lines },
    })];
  }
  for (const [briefed, sail] of Object.entries(world.namedFor ?? {})) {
    const right = sailOf(world, briefed);
    if (!right || right.id === sail) continue;
    // Only supposed her, he waits till he is sure, unless he knows already that the first sail is not.
    const first = list[sail];
    if (!right.named && !(first && knownNotToBe(world, first, briefed))) continue;
    const held = heldOn(world, sail);
    if (!held.course && !held.guns) continue;
    const name = nameOfBriefed(world, briefed);
    return [noticed("wrong-ship", {
      due: world.t, matter: `wrong-ship:${briefed}:${right.id}`,
      facts: { name, where: whereLies(world, right), ...(right.named ? {} : { supposed: "yes" }) },
      proposal: { kind: "go-for", target: right.id, name, from: sail, briefed },
    })];
  }
  return [];
}

/**
 * "Yes": every order that named her moves to her. The guns are laid on her at once, under the fire ordered; the orders for
 * the master are returned for the caller to give, none if the ship is not steered by the first sail.
 */
export function goForRightShip(world: World, p: Extract<OrderSpec, { kind: "go-for" }>): OrderSpec[] {
  const me = ours(world), from = p.from!, held = heldOn(world, from);
  if (p.briefed) (world.namedFor ??= {})[p.briefed] = p.target;
  if (held.guns) setGunTarget(world, p.target);
  if (!held.course) return [];
  const first = me.order && names(me.order.spec, from) ? me.order.spec : null;
  const st = me.crew.station;
  const specs: OrderSpec[] = first ? [first] : st?.vessel === from ? [{ kind: "keep-station", target: from, name: p.name, mode: st.mode, ...(st.at ? { at: st.at } : {}), ...(st.until !== undefined ? { until: st.until } : {}) }] : [];
  return [...specs, ...(me.queue?.specs ?? [])].map((x) => (names(x, from) ? { ...x, target: p.target, name: p.name } as OrderSpec : x));
}

/** The first lieutenant's: an enemy fires on us within our reach, and our guns, run out, have no order to fire at her. */
export function idleGunsChecks(world: World): Seen[] {
  const me = ours(world), c = world.convoy;
  if (!c || c.ended || !me.guns || !clearedForAction(world) || colours(me) !== nationOf(me)) return [];
  const st = gunsOf(me);
  if (st.fire === "held" || !Object.values(st.state).some((g) => g.want === "run-out")) return [];
  // Our guns are at work on somebody.
  if (c.lastShot !== undefined && world.t - c.lastShot < IDLE_S) return [];
  const reach = reachOf(me.cls).long;
  const foe = c.vessels.filter((x) => x.role === "escort" && x.state !== "struck" && x.state !== "taken" && x.firedAt !== undefined && world.t - x.firedAt <= IDLE_S && world.firedOnUs?.includes(x.id))
    .map((x) => world.ships.find((v) => v.id === x.id)!).filter((v) => {
      const k = v && knownOf(me, v.id);
      return !!k && k.lostAt === undefined && (k.deck || k.masthead) && !v.rulings?.beaten && rangeTo(me.ship, v.ship) <= reach && !(st.target === v.id && st.fire);
    }).sort((a, b) => rangeTo(me.ship, a.ship) - rangeTo(me.ship, b.ship))[0];
  if (!foe) return [];
  // The guns are laid on another within our reach: he asks only where a gun run out bears on this one, for otherwise a yes gains nothing
  // and he would be asking for the first again the next moment.
  const now = st.fire && st.target ? world.ships.find((v) => v.id === st.target) : undefined;
  const bearing = (v: Vessel) => (me.cls.armament ?? []).some((g) => st.state[g.id]?.want === "run-out" && !st.state[g.id]!.dismounted && bears(me, g, v.ship));
  if (now && rangeTo(me.ship, now.ship) <= reach && !now.rulings?.beaten && !bearing(foe)) return [];
  const name = spokenName(world, foe.id) ?? "the enemy";
  const laid = st.fire && st.target ? spokenName(world, st.target) : null;
  return [noticed("guns-idle", {
    grace: IDLE_S, matter: `guns-idle:${foe.id}`, facts: { name, ...(laid ? { laid } : {}) },
    proposal: { kind: "go-for", target: foe.id, name },
  })];
}
