/**
 * The false lights (docs/design/the-false-lights.md; a prototype, started by name, `false-lights`): HMS Pelican at six in the
 * evening of the 16th of December 1796, dark, on the weather quarter of a French fleet standing out before an easterly wind.
 * It tries one thing for the third mission: whether counterfeiting their night signals is worth playing. It is in no menu
 * and no career, and counts for nothing.
 *
 * What stands in for something else: open sea for the Iroise; eleven ships and the corvette for a fleet of forty-four; an
 * Apollo-class frigate for the flagship and the frigates, and the same made twice as heavy for the ships of the line; the
 * Albatross's own class for the Atalante; and the moon of the night after, which rises an hour and a half later than
 * the 16th's own.
 */
import * as Maths from "../core/maths.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { APOLLO } from "../ship/classes/apollo.ts";
import type { ShipClass } from "../ship/types.ts";
import { addVessel, createWorld, ours, seedFor, type World } from "../orders/world.ts";
import { estimateWeatherliness } from "../orders/orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { showColours } from "../orders/colours.ts";
import { beatToQuarters } from "../orders/quarters.ts";
import { sparesBelow } from "../crew/bending.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { Rng } from "../core/rng.ts";
import { risings } from "../core/sky.ts";
import { KNOT, NAUTICAL_MILE } from "../core/units.ts";
import { rangeTo, type Pt } from "../core/relative.ts";
import type { Meaning, NightShip } from "../orders/night-fleet.ts";
import type { NightHunter } from "../orders/night-hunter.ts";
import type { LevelOrders } from "../orders/level-orders.ts";

/** Six in the evening (s after 08:00). */
export const NIGHT_START = 10 * 3600;
/** Open water, some thirty miles west of Ushant's latitude: nothing under her but the soundings. */
const ORIGIN = { lat: 47.9, lon: -5.3 };
/** The 17th's sky under the 16th's date: the moon rises at about twenty minutes to eight and not at twenty-five past six. */
const EPOCH = Date.UTC(1796, 11, 17, 8, 21);
const COURSE = 225;

/** A two-decker, near enough: the frigate's hull and rig with near twice her weight, slow to turn and slower to gather way. */
export const TWO_DECKER: ShipClass = {
  ...APOLLO, name: "a ship of the line (the Apollo class made heavier)", guns: 74, complement: 700,
  hull: { ...APOLLO.hull, displacement: 2 * APOLLO.hull.displacement, resistanceCoeff: 1.35 * APOLLO.hull.resistanceCoeff, waveCoeff: 1.35 * APOLLO.hull.waveCoeff },
  rudder: { ...APOLLO.rudder, coeff: 1.5 * APOLLO.rudder.coeff, yawDamping: 3 * APOLLO.rudder.yawDamping, yawDampingQuad: 3 * APOLLO.rudder.yawDampingQuad },
};

/** The fleet as it lies at six: each ship by the name Mr Hext gives her lantern, how far ahead of the admiral and how far on his starboard side (nm). */
const FLEET: readonly { id: string; name: string; cls: ShipClass; ahead: number; right: number }[] = [
  { id: "lofty", name: "Lofty", cls: TWO_DECKER, ahead: 0.45, right: -0.35 },
  { id: "parson", name: "Parson", cls: TWO_DECKER, ahead: -0.4, right: 0.3 },
  { id: "twins", name: "Twins", cls: TWO_DECKER, ahead: -0.75, right: -0.45 },
  { id: "candle", name: "Candle", cls: APOLLO, ahead: -1.15, right: 0.35 },
  { id: "smoker", name: "Smoker", cls: TWO_DECKER, ahead: -1.4, right: -0.25 },
  { id: "winker", name: "Winker", cls: TWO_DECKER, ahead: -1.6, right: 0.75 },
  { id: "drunkard", name: "Drunkard", cls: TWO_DECKER, ahead: -1.85, right: -0.7 },
  { id: "penny", name: "Penny", cls: APOLLO, ahead: -2.05, right: 0.1 },
  { id: "goodwife", name: "Goodwife", cls: TWO_DECKER, ahead: -2.35, right: -0.35 },
  { id: "widow", name: "Widow", cls: TWO_DECKER, ahead: -2.5, right: 0.45 },
];

const rad = (d: number) => (d * Math.PI) / 180;
/** So far ahead and to the right (nm) of the admiral on his course, as a point (m). */
const at = (ahead: number, right: number): Pt => ({
  x: NAUTICAL_MILE * (ahead * Maths.sin(rad(COURSE)) + right * Maths.sin(rad(COURSE + 90))),
  y: NAUTICAL_MILE * (ahead * Maths.cos(rad(COURSE)) + right * Maths.cos(rad(COURSE + 90))),
});

export function falseLightsLevel(seed = 1): World {
  const dice = new Rng(seedFor(new Rng(seed), "false-lights")), wind = { from: Math.round(dice.range(70, 95)), kn: Math.round(dice.range(12, 15)) };
  const lie = (cls: ShipClass) => estimateWeatherliness(cls, "topsails", wind.kn);
  const me0 = at(-1.2, -1.05);
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: COURSE, speedKn: 5.5, wind, seed, weatherliness: lie(ALBATROSS),
    origin: ORIGIN, t: NIGHT_START, epoch: EPOCH,
  });
  const me = ours(world);
  me.ship.x = me0.x; me.ship.y = me0.y;
  me.lights = "darkened";
  world.people = [...PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(role === "surgeon" ? { french: "poor" as const } : french ? { french } : {}) })),
    { role: "signal-midshipman", name: "Mr Thomas Hext", short: "Mr Hext" }];
  const apollo = lie(APOLLO), brig = lie(ALBATROSS), speed = 4.5 * KNOT;
  const add = (id: string, name: string, cls: ShipClass, p: Pt) => {
    const v = addVessel(world, { id, cls, name, preset: id === "corvette" ? "topsails" : "close-reefed topsails", heading: COURSE, speedKn: 4.5, x: p.x, y: p.y, weatherliness: cls === ALBATROSS ? brig : apollo });
    v.nation = "french";
    v.lights = "shown";
    showColours(v, "own");
    return v;
  };
  const flag = add("admiral", "Admiral", APOLLO, { x: 0, y: 0 });
  const mind = (v: { x: number; y: number }, off: number, i: number): NightShip => ({
    kind: "night-ship", role: "ship", course: COURSE, place: { x: v.x, y: v.y },
    flag: { x: dice.normal() * off, y: dice.normal() * off, course: COURSE, speed, sure: 120 + 2 * off, seen: off ? NIGHT_START - 1200 : NIGHT_START },
    heard: [], lied: [], nextLook: NIGHT_START + (i % 10), nextRound: NIGHT_START + 120 + 23 * i,
  });
  flag.officer = { ...mind({ x: 0, y: 0 }, 0, 0), role: "admiral", plan: plan(dice) };
  FLEET.forEach((f, i) => {
    const p = at(f.ahead + dice.range(-0.12, 0.12), f.right + dice.range(-0.12, 0.12)), v = add(f.id, f.name, f.cls, p), far = rangeTo(p, flag.ship);
    v.officer = mind(p, far > NAUTICAL_MILE ? 0.06 * far : 0, i + 1);
  });
  const p = at(-0.9, 0), hunter = add("corvette", "Corvette", ALBATROSS, p);
  const hunt: NightHunter = { kind: "night-hunter", phase: "enforcing", since: NIGHT_START, flag: { x: 0, y: 0, course: COURSE, speed, sure: 80, seen: NIGHT_START }, heard: [], falses: 0, cheated: 0, nextLook: NIGHT_START + 5 };
  hunter.officer = hunt;
  const moonMs = risings("moon", EPOCH + NIGHT_START * 1000, EPOCH + (NIGHT_START + 6 * 3600) * 1000, ORIGIN).rise[0]!;
  world.nightFleet = {
    code: codeOf(dice), flagship: flag.id, corvette: hunter.id, making: [], flashes: [], rockets: 8, casks: [], casksLeft: 3,
    moonrise: Math.floor((moonMs - EPOCH) / 1000), sent: 0,
    watch: { slate: [], learned: {}, admiral: { x: 0, y: 0, course: COURSE, speed, seen: NIGHT_START }, hunter: { seen: true, band: 0, t: NIGHT_START }, moon: 0 },
  };
  world.aims = ["Draw off as many of their ships as you can before the moon rises", "Keep clear of the corvette"];
  // At quarters since dusk, the guns loaded with powder and no shot in them that matters: what they fire tonight is noise.
  // The corvette is as ready as we are: she is there to look for us.
  for (const v of [me, hunter]) { beatToQuarters(world, v); v.quarters!.readyAt = NIGHT_START; }
  me.quarters!.reported = true;
  me.quarters!.sailAsked = true; // no fight is meant, and the master has his orders about sail
  me.ship.roused = Object.fromEntries(sparesBelow(me.cls, me.ship, undefined).map((id) => [id, true])); // sent up at dusk
  world.damage = "real"; // no umpires aboard: a King's ship against the enemy (real-damage.md)
  world.officers = createOfficers(world);
  world.levelOrders = nightOrders(world);
  return world;
}

/** Which number of guns means which, tonight. */
function codeOf(dice: Rng): Record<Meaning, number> {
  const n = [1, 2, 3, 4];
  for (let i = 3; i > 0; i--) { const j = Math.floor(dice.next() * (i + 1)); [n[i], n[j]] = [n[j]!, n[i]!]; }
  return { hold: n[0]!, starboard: n[1]!, larboard: n[2]!, "bring-to": n[3]! };
}

/** What the admiral means to signal, and when: three or four alterations, never more than four points from where he began, and his "hold your course" between. */
function plan(dice: Rng): NonNullable<NightShip["plan"]> {
  const out: NonNullable<NightShip["plan"]> = [];
  let side = 0, t = NIGHT_START + dice.range(300, 480);
  while (t < NIGHT_START + 6600) {
    const turn = side !== 0 ? (side > 0 ? "larboard" : "starboard") : dice.next() < 0.5 ? "starboard" : "larboard";
    side += turn === "starboard" ? 1 : -1;
    out.push({ at: t, meaning: turn, call: "rocket" });
    const next = dice.range(1000, 1500);
    out.push({ at: t + next * dice.range(0.38, 0.55), meaning: "hold", call: "lanterns" });
    t += next;
  }
  return out;
}

function nightOrders(_world: World): LevelOrders {
  return {
    id: "false-lights",
    from: "Captain Sir Edward Pellew, of the Indefatigable, by word of mouth at dusk",
    heads: ["The French fleet", "Making their signals", "The corvette", "What may be ordered", "Rockets, powder and the slate"],
    lines: [
      "They are out of Brest, and coming down on us in the dark before this easterly wind: a flagship, ten sail that matter to you, and a corvette. Their admiral carries three lanterns, and steers for the present south-west. He turns the fleet, or holds it, by night signals: a rocket, or two lanterns hoisted together, and a number of guns after it. What the numbers mean we do not know. You will find out by watching what the ships do.",
      "A captain in the dark obeys the last plain signal that seems to come from where he thinks his admiral is. Make their signals back to them, from the right place, and send as many of them as you can the wrong way before the moon is up, at about twenty minutes to eight. Begin early: a ship that has turned out of the line wants the better part of an hour to be lost, and until then the corvette may fetch her back. One gun more, put in on the tail of a signal of his own, is a different number.",
      "Every gun and every light shows you to all who are near. He has a corvette in the middle of the fleet, with two lights one over the other, to make his signals good, and she will come to where a false one was made. Make it, and be somewhere else.",
      "(A prototype: this level is in no menu and no career, and counts for nothing. What does the slate say? Who would take us for the admiral? Put us between them and their admiral. Send up a rocket and fire two guns. Make their signal to turn to starboard. Fire another gun. Put a cask over with a lantern. Next runs on to the next report. The rest is by the orders you know.)",
      "You have eight rockets, powder for as many guns as you like, and three casks that will carry a lantern. Your midshipman keeps the slate, and has named every one of them by her light. Hereof you are not to fail, as you will answer the contrary at your peril.",
    ],
  };
}
