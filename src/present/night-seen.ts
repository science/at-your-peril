/**
 * What the pages are given of the false lights (docs/design/the-false-lights.md, "On the pages"): the signals made, as our deck
 * sees and hears them; the lamps that can be told apart; what each ship did after the last signal, and the slate, as our own
 * people have them (orders/night-fleet-watch.ts); our casks; and for the chart, which ships would take a light of ours for
 * their admiral's, by the first lieutenant's judgement. Nothing of a French captain's mind. It reads and draws no dice.
 */
import * as Maths from "../core/maths.ts";
import { bearingTo, rangeTo, type Pt } from "../core/relative.ts";
import { POINT } from "../core/angles.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";
import { eyeOf, lightClarity, LANTERN_RANGE, seeing, showsLights, vesselTarget } from "../orders/clarity.ts";
import { ALLOWS, FLASH_SEEN, GUN_HEARD, LANTERN_SIGNAL, ROCKET_SEEN, TELLS_ADMIRAL, type Call, type Meaning } from "../orders/night-fleet.ts";
import { TOO_FAR, TOO_NEAR, wouldBelieve, type SlateLine } from "../orders/night-fleet-watch.ts";
import { knownByLights } from "../orders/patrol-watch.ts";
import { ours, type World } from "../orders/world.ts";

/** What a ship was seen to do after the last signal. */
export type Did = "starboard" | "larboard" | "hove" | "light" | "asks";

/** A call, a gun or a blue light: where it was made from us (m east, m north), and when. Of a gun only heard, a bearing to the point and no true distance. */
export interface FlashSeen { what: Call | "gun" | "blue" | /** One lantern, shown and covered. */ "light"; t: number; dx: number; dy: number; of?: "admiral" | "ours"; heard?: true; /** What it is, as the watch say it; of a light alone. */ said?: string }

/** One signal on the slate: `added`, how many of its guns were ours put in on the tail of his; then how many ships did what. */
export interface SignalLine { t: number; by: "admiral" | "ours"; call: Call | null; guns: number; added: number; starboard: number; larboard: number; hove: number; lights: number; asked: number; on: number; done: boolean }

export interface NightSeen {
  flashes: FlashSeen[];
  /** Lamps that can be told apart at this distance, by ship: their admiral's three, the corvette's two one over the other. */
  lamps: Record<string, "three" | "two">;
  did: Record<string, Did>;
  /** The ships that have us and their admiral on much the same bearing, and could be taken in. */
  inLine: string[];
  casks: { id: number; dx: number; dy: number }[];
  /** In the fleet's level alone. */
  slate?: { numbers: { guns: number; means: Meaning | null }[]; signals: SignalLine[]; rockets: number; casks: number; minutes: number | null };
}

/**
 * For the chart: whose pencil mark is their admiral's and whose are the ships'; how near his bearing (deg) a light must be to pass for his, how
 * near her (m) it may not be, how far off (nm) she can tell his three lanterns and to what distance (nm) the first lieutenant reckons on it. And
 * where the master is taking her, from their admiral (m). The page works the rest out from the pencil, so that it is as old as the pencil is.
 */
export interface NightChart { admiral: string; ships: string[]; allows: number; near: number; tells: number; reach: number; place?: { east: number; north: number } }

/** A flash is kept for the pages so long (s): one made while the clock was run on is still to be shown. */
const KEPT = 60;
/** What was only heard is laid on the horizon, so far off (m). */
const HORIZON = 3000;

/** Whether our deck sees a light of this reach and height there. */
function deckSees(world: World, p: Pt, range: number, height: number): boolean {
  const me = ours(world);
  return lightClarity(world, { x: me.ship.x, y: me.ship.y, eye: eyeOf(me, "deck") }, { x: p.x, y: p.y, range, height }) > 0;
}

function flashes(world: World): FlashSeen[] {
  const n = world.nightFleet!, me = ours(world), out: FlashSeen[] = [];
  const from = (p: Pt) => ({ dx: p.x - me.ship.x, dy: p.y - me.ship.y });
  for (const f of n.flashes) {
    if (world.t - f.t > KEPT) continue;
    const us = f.by === me.id, of = us ? { of: "ours" as const } : f.by === n.flagship ? { of: "admiral" as const } : {};
    const sees = us || (f.what === "rocket" ? deckSees(world, f, ROCKET_SEEN, 90) : f.what === "lanterns" ? deckSees(world, f, LANTERN_SIGNAL * 1.6, 25) : deckSees(world, f, FLASH_SEEN, 4));
    if (sees) { out.push({ what: f.what, t: f.t, ...from(f), ...of }); continue; }
    if (f.what !== "gun" || rangeTo(me.ship, f) > GUN_HEARD) continue;
    out.push(gunHeard(me.ship, f, f.t));
  }
  const a = n.alarm, by = a && world.ships.find((v) => v.id === a.by);
  if (a && by && world.t - a.t <= KEPT && deckSees(world, by.ship, ROCKET_SEEN, 8)) out.push({ what: "blue", t: a.t, ...from(by.ship) });
  return out;
}

const line = (l: SlateLine): SignalLine => ({
  t: l.t, by: l.by, call: l.call, guns: l.guns, added: l.added, done: !!l.summed,
  starboard: l.saw.starboard.length, larboard: l.saw.larboard.length, hove: l.saw.hove.length, lights: l.saw.lights.length, asked: l.saw.asked.length, on: l.saw.on.length,
});

/** Her challenge, a light once, twice and once again (s after its beginning); and an alarm's gun, blue light and two rockets. */
const CHALLENGE = [0, 3, 4.4, 7.4], ALARM = [["gun", 0], ["blue", 3], ["rocket", 6], ["rocket", 9]] as const;

/** The patrol lugger's night (the-patrol-lugger.md): her two lights where they can be told apart, her challenge and her alarm, and our boat's lantern when she looks for us. */
function patrolSeen(world: World): NightSeen {
  const n = world.patrol!, me = ours(world), v = world.ships.find((x) => x.id === n.id), flashes: FlashSeen[] = [];
  const from = (p: Pt) => ({ dx: p.x - me.ship.x, dy: p.y - me.ship.y }), lately = (t: number) => world.t - t <= KEPT;
  for (const l of n.shown) if (l.from === "boat" && lately(l.t) && deckSees(world, l, LANTERN_RANGE, l.height)) flashes.push({ what: "light", t: l.t, ...from(l), said: "A lantern, low on the water" });
  const eye = v ? eyeOf(v, "deck") : 0, c = n.challenge, a = n.roused;
  if (v && c?.how === "lights" && lately(c.t) && deckSees(world, v.ship, LANTERN_RANGE, eye)) for (const s of CHALLENGE) flashes.push({ what: "light", t: c.t + s, ...from(v.ship), said: "A light, once, twice and once again" });
  if (v && a && a.by !== "shore" && !a.unheard && lately(a.t)) {
    const rockets = deckSees(world, v.ship, ROCKET_SEEN, 90), low = deckSees(world, v.ship, FLASH_SEEN, 4);
    for (const [what, s] of ALARM) if (what === "rocket" ? rockets : low) flashes.push({ what, t: a.t + s, ...from(v.ship) });
    if (!low) flashes.push(gunHeard(me.ship, v.ship, a.t));
  }
  // The watch tell the two apart as soon as they say whose they are.
  const apart = !!v && showsLights(v) && knownByLights(world, v.id) && seeing(world, me, "deck", vesselTarget(v)).light > 0;
  return { flashes, lamps: apart ? { [n.id]: "two" } : {}, did: {}, inLine: [], casks: [] };
}

/** A gun heard and not seen: on the horizon, on its bearing to the point. */
function gunHeard(me: Pt, at: Pt, t: number): FlashSeen {
  const b = (Math.round(bearingTo(me, at) / POINT) * POINT * Math.PI) / 180;
  return { what: "gun", t, dx: Maths.sin(b) * HORIZON, dy: Maths.cos(b) * HORIZON, heard: true };
}

/** A night on the cliff (the-cliff-path.md; the-pickup-watched.md): her officer's flashes from the sand and shots there, where the watch saw them. */
function cliffSeen(world: World): NightSeen {
  const me = ours(world).ship, seen = (world.cliff!.watch?.flashed ?? []).filter((f) => world.t - f.t <= KEPT);
  return { flashes: seen.flatMap((f) => Array.from({ length: f.count }, (_, i) => ({ what: "light" as const, t: f.t + 1.5 * i, dx: f.x - me.x, dy: f.y - me.y, said: f.said }))), lamps: {}, did: {}, inLine: [], casks: [] };
}

export function nightSeen(world: World): NightSeen | undefined {
  const n = world.nightFleet;
  if (!n) return world.patrol ? patrolSeen(world) : world.cliff ? cliffSeen(world) : undefined;
  const me = ours(world), w = n.watch, lamps: NightSeen["lamps"] = {}, did: NightSeen["did"] = {};
  for (const [id, as] of [[n.flagship, "three"], [n.corvette, "two"]] as const) {
    const v = world.ships.find((x) => x.id === id);
    if (v && showsLights(v) && rangeTo(me.ship, v.ship) <= TELLS_ADMIRAL && seeing(world, me, "deck", vesselTarget(v)).light > 0) lamps[id] = as;
  }
  // The last signal's: what a ship did after an earlier one is on the slate and no longer to be seen in her.
  const s = w.slate.at(-1)?.saw;
  if (s) for (const [k, as] of [["on", null], ["lights", "light"], ["asked", "asks"], ["hove", "hove"], ["larboard", "larboard"], ["starboard", "starboard"]] as const) if (as) for (const id of s[k]) did[id] = as;
  const known = new Set([...Object.keys(w.learned).map(Number), ...w.slate.filter((l) => l.call && l.guns > 0).map((l) => l.guns)]);
  return {
    flashes: flashes(world), lamps, did,
    inLine: n.ended ? [] : wouldBelieve(world, me.ship).map((v) => v.id),
    casks: n.casks.filter((k) => deckSees(world, k, LANTERN_RANGE, 1.5)).map((k) => ({ id: k.id, dx: k.x - me.ship.x, dy: k.y - me.ship.y })),
    slate: {
      numbers: [...known].sort((a, b) => a - b).map((guns) => ({ guns, means: w.learned[guns] ?? null })),
      signals: w.slate.filter((l) => l.call || l.guns > 0).map(line), rockets: n.rockets, casks: n.casksLeft,
      minutes: n.ended ? null : Math.max(0, Math.round((n.moonrise - world.t) / 60)),
    },
  };
}

/** What Mr Ashby would pencil on the chart to show who could be taken in, and from where. */
export function nightChart(world: World): NightChart | undefined {
  const n = world.nightFleet;
  if (!n || n.ended) return undefined;
  const spot = n.between?.spot;
  return {
    admiral: n.flagship, ships: world.ships.filter((v) => v !== ours(world) && v.id !== n.flagship && v.id !== n.corvette).map((v) => v.id),
    allows: ALLOWS, near: TOO_NEAR * CABLE, tells: TELLS_ADMIRAL / NAUTICAL_MILE, reach: TOO_FAR / NAUTICAL_MILE,
    ...(spot ? { place: { east: Math.round(spot.x), north: Math.round(spot.y) } } : {}),
  };
}
