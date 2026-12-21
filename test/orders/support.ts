/** Shared world fixtures for orders and time tests. */
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { THAMES } from "../../src/ship/classes/thames.ts";
import { RAW_CREW } from "../../src/ship/types.ts";
import { createCaptain, type Captain } from "../../src/orders/captain.ts";
import { addVessel, createWorld, ours, stepWorld, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { beatToQuarters, CLEAR_FOR_ACTION } from "../../src/orders/quarters.ts";
import { setGunTarget } from "../../src/orders/firing.ts";
import { KNOT } from "../../src/core/units.ts";
import { createObject, type SeaObject } from "../../src/objects/objects.ts";
import { underWay } from "../../src/objects/motion.ts";
import { awayBoat } from "../../src/orders/boat-officer.ts";
import { boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { keepKnown, knownOf } from "../../src/orders/known.ts";
import { colours } from "../../src/orders/colours.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { estimateWeatherliness, issueOrder } from "../../src/orders/orders.ts";
import { toRad } from "../../src/core/angles.ts";
import { idlersLeft } from "../../src/orders/parties.ts";

/**
 * The cutter at the end of her course, lying to, and the frigate (bare poles, heading east, the wind from the
 * north: her lee side the starboard) moved so that the boat lies at (`along`, `out`) in her body axes (m:
 * ahead, to starboard). Recalling the boat (recalling-the-boat.md).
 */
export function cutterLyingBy(along: number, out: number): World {
  const w = frigateAtSea({ preset: "bare poles", speedKn: 0, windKn: 8.5, heading: 90, seed: 1 });
  if (!hoistOut(w).ok) throw new Error("the cutter would not hoist out");
  sail(w, 2400, (t) => t.includes("BoatHoistedOut"));
  if (!awayBoat(w).ok) throw new Error("the cutter would not go away");
  sail(w, 2 * 3600, (t) => t.includes("BoatLyingTo"));
  const me = ours(w).ship, b = boatVessel(w)!.ship;
  const at = bodyToWorld({ x: 0, y: 0, heading: me.heading }, along, out);
  me.x = b.x - at.x;
  me.y = b.y - at.y;
  // She lies under bare poles on purpose: the master's question about more sail, asked while she waited, is put
  // by; so is any signal of the cutter's that cannot be read from where the frigate is put.
  w.officers.inquiry = null;
  w.officers.silenced.push("could-carry-more");
  for (const s of w.officers.midshipman.sightings) s.done = true;
  return w;
}

/**
 * A dockyard hoy under way near the frigate (keeping station, K2): `x`, `y` metres from where the
 * frigate starts, on `course` at `kn` knots.
 */
export function hoyUnderWay(world: World, opts: { x: number; y: number; course: number; kn: number; id?: string }): SeaObject {
  const o = createObject("hoy", { id: opts.id ?? "hoy", name: "the hoy", x: opts.x, y: opts.y, heading: opts.course, aliases: ["hoy"] });
  underWay(o, opts.course, opts.kn * KNOT);
  world.objects.push(o);
  return o;
}

/** Apollo's weatherliness in force 5 under plain sail (npm run trials), to skip the polar. */
export const F5_WEATHERLINESS = { closeHauledTwa: 61.875, madeGoodTwa: 68 };

/** A frigate at sea, wind from the north, heading east on a beam reach unless told otherwise. */
export function frigateAtSea(opts: { preset?: string; heading?: number; speedKn?: number; windKn?: number; windFrom?: number; seed?: number } = {}): World {
  return createWorld({
    cls: APOLLO,
    name: "Apollo",
    preset: opts.preset ?? "plain sail",
    heading: opts.heading ?? 90,
    speedKn: opts.speedKn ?? 8,
    wind: { from: opts.windFrom ?? 0, kn: opts.windKn ?? 19 },
    seed: opts.seed ?? 1,
    weatherliness: F5_WEATHERLINESS,
  });
}

/**
 * The brig of the user's UAT of 2026-12-19 (T128): the Albatross under all plain sail in a light breeze from 200°
 * (7.4 kn), her fore braces cut with the fore yards squared as for a run (`foreBrace`, degrees), griping up into the
 * wind with the helm hard a-weather and no way left on her: her head `off` degrees off the wind on the larboard tack
 * (the wind on her larboard side), still swinging toward it at `swing` degrees a second.
 */
export function brigInTheWind(opts: { off?: number; seed?: number; foreBrace?: number; speedKn?: number; swing?: number } = {}): World {
  const off = opts.off ?? 12;
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "all plain sail", heading: 200 + off, speedKn: opts.speedKn ?? 0, wind: { from: 200, kn: 7.4 },
    seed: opts.seed ?? 1, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 7.4),
  });
  const s = ours(w).ship;
  s.trim.fore.brace = opts.foreBrace ?? 104;
  s.fouled = { fore: true };
  s.r = toRad(-(opts.swing ?? 0.7)); // her head still coming up toward the wind (deg/s), at the rate she griped up at
  s.rudder = 35;
  return w;
}

/**
 * The same brig with way on her (T128, part 2), as she was before she griped up: on a reach, W by N (twa 101° on her
 * larboard side) at 3.9 knots, her fore braces cut with the fore yards braced as they were (`foreBrace`, degrees: 104
 * squared as for a run, 146 sharp up for this tack).
 */
export function brigBracesCut(opts: { seed?: number; foreBrace?: number } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "all plain sail", heading: 301, speedKn: 3.9, wind: { from: 200, kn: 7.4 },
    seed: opts.seed ?? 1, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 7.4),
  });
  const s = ours(w).ship;
  s.trim.fore.brace = opts.foreBrace ?? 104;
  s.fouled = { fore: true };
  return w;
}

/** Step the world for `seconds`, collecting events. */
export function sail(world: World, seconds: number, until?: (types: string[]) => boolean) {
  const events: GameEvent[] = [];
  for (const end = world.t + seconds; world.t < end - 1e-9;) {
    const ev = stepWorld(world);
    events.push(...ev);
    if (until?.(ev.map((e) => e.type))) break;
  }
  return events;
}

/** Our frigate lying with no way on, heading east, at quarters and cleared, a target `south` m to the south (her starboard beam) and `east` m east. */
export function engaged(opts: { south?: number; east?: number; gunnery?: number; seed?: number; preset?: string } = {}): World {
  const w = frigateAtSea({ preset: opts.preset ?? "bare poles", windKn: 10, speedKn: 0, heading: 90, ...(opts.seed !== undefined ? { seed: opts.seed } : {}) });
  if (opts.gunnery !== undefined) ours(w).ship.crew = { ...ours(w).ship.crew, gunnery: opts.gunnery };
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  const me = ours(w).ship;
  addVessel(w, { id: "target", cls: APOLLO, name: "Target", preset: "bare poles", heading: 90, speedKn: 0, x: me.x + (opts.east ?? 0), y: me.y - (opts.south ?? 900), weatherliness: F5_WEATHERLINESS });
  // She is there from the start, as in a level: each ship's book begins again at the next look, knowing what is in sight.
  for (const v of w.ships) delete v.known;
  setGunTarget(w, "target");
  return w;
}

/**
 * Our frigate lying as `engaged` leaves her, with Broke's mark (D6) `south` m off her starboard beam,
 * its canvas toward her, named as the guns' target.
 */
export function atTheMark(opts: { south?: number; gunnery?: number; seed?: number } = {}): World {
  const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0, heading: 90, seed: opts.seed ?? 1 });
  if (opts.gunnery !== undefined) ours(w).ship.crew = { ...ours(w).ship.crew, gunnery: opts.gunnery };
  beatToQuarters(w);
  sail(w, CLEAR_FOR_ACTION + 1);
  const me = ours(w).ship;
  w.objects.push(createObject("cask", { id: "cask", name: "the cask", x: me.x, y: me.y - (opts.south ?? 320), heading: 0, aliases: ["mark"] }));
  setGunTarget(w, "cask");
  return w;
}

/** Sail on, holding the sea and (if given) her heel as they are. */
export function hold(w: World, seconds: number, o: { sea?: number; heel?: number } = {}): GameEvent[] {
  const events: GameEvent[] = [];
  for (let t = 0; t < seconds; t += 0.5) {
    w.sea.waveHeight = o.sea ?? 0;
    if (o.heel !== undefined) ours(w).ship.heel = o.heel;
    events.push(...sail(w, 0.5));
  }
  return events;
}

/**
 * Two frigates for the sham fight (the-opposing-captain.md): the Apollo (ours) heading east under
 * topsails at quarters, cleared, and the Circe, a Thames with a raw company, `x`, `y` metres off
 * (two miles to windward unless told), heading `heading`, commanded by the coded captain. The wind
 * from the north, force 4 unless told. Neither ship has orders.
 */
export function shamFight(opts: { seed?: number; x?: number; y?: number; heading?: number; speedKn?: number; windKn?: number; captain?: Partial<Pick<Captain, "temperament" | "believes" | "character">> } = {}): { w: World; circe: Vessel; captain: Captain } {
  const w = createWorld({ cls: APOLLO, name: "Apollo", preset: "topsails", heading: 90, speedKn: 6, wind: { from: 0, kn: opts.windKn ?? 13.5 }, seed: opts.seed ?? 1, weatherliness: F5_WEATHERLINESS });
  const circe = addVessel(w, { id: "circe", cls: THAMES, name: "Circe", preset: "topsails", heading: opts.heading ?? 180, speedKn: opts.speedKn ?? 4, x: opts.x ?? 1500, y: opts.y ?? 3700, weatherliness: F5_WEATHERLINESS });
  circe.ship.crew = { ...RAW_CREW };
  const captain = createCaptain("apollo", { believes: "smart", ...opts.captain });
  circe.officer = captain;
  for (const v of [ours(w), circe]) { beatToQuarters(w, v); v.quarters!.readyAt = 0; }
  return { w, circe, captain };
}

/**
 * Her people have read our colours as we fly them now, ten minutes since (her book, known.ts; T114): for a test of
 * what a French vessel does once she knows them, not of how she reads them. She must have us in sight.
 */
export function readOurColours(w: World, ...ids: string[]): void {
  const us = ours(w);
  for (const id of ids) {
    const v = w.ships.find((x) => x.id === id)!;
    keepKnown(w, v);
    const k = knownOf(v, us.id);
    if (!k) throw new Error(`${id} has not seen us`);
    (k.made ??= {}).colours = { nation: colours(us), t: w.t - 600 };
  }
}

/**
 * The brig with the wind on her quarter (T128, part 3): NNW in a light breeze from SSW (twa 135° on her larboard side)
 * at 4 knots, under all plain sail, the captain's order "all the sail she can carry" given: the master sets the
 * studding sails.
 */
export function brigCarrying(opts: { seed?: number } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "all plain sail", heading: 335, speedKn: 4, wind: { from: 200, kn: 7.4 },
    seed: opts.seed ?? 1, weatherliness: estimateWeatherliness(ALBATROSS, "plain sail", 7.4),
  });
  issueOrder(w, { kind: "carry-sail" });
  return w;
}

/**
 * Her idlers at other work and none left to make up the guns (T138), for a test of the guns thinned as T131 and T19
 * built it: a party holding them.
 */
export function idlersElsewhere(w: World, v: Vessel = ours(w)): void {
  (v.parties ??= []).push({ id: "idlers-elsewhere", from: { idlers: idlersLeft(v) }, since: w.t });
}
