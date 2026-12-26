/**
 * Called on deck (docs/design/called-on-deck.md; a prototype, started by name, `called-on-deck`): a meeting at sea in the
 * middle of mission 2's week. HMS Pelican is standing in from the eastward to look into Binic, at eleven in the forenoon of the
 * 4th of December 1796, when a gun-brig, an armed lugger and a chasse-marée come out from under the battery to look at her.
 * It is in no menu and no career, and counts for nothing: the user decides whether the week has it.
 *
 * The bay, its tides and its batteries off Erquy are the game's own. What stands in for something else: the battery over the
 * road of Binic (none is known there: an ESTIMATE, two 24-pounders on the point, as at Erquy); the one on the Pointe du
 * Roselier, of the week's list, likewise two guns; the French vessels' names, which are invented; and the wind, drawn by the
 * week's rule.
 */
import { chartedDepth, type Coast } from "../coast/coast.ts";
import { placeAt } from "../coast/places.ts";
import { fromLatLon } from "../core/geo.ts";
import { norm360 } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { bearingTo } from "../core/relative.ts";
import { sparesBelow } from "../crew/bending.ts";
import { crewCompany } from "../crew/enemy-company.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { dayEpoch, MEAN_FROM, TWO_POINTS } from "../exercise/week.ts";
import { COVE_AT } from "../exercise/week-bay.ts";
import { tackleOf } from "../orders/anchors.ts";
import { knownPoint } from "../orders/dead-reckoning.ts";
import { placeBattery } from "../orders/battery.ts";
import { showColours } from "../orders/colours.ts";
import { createConvoy, type ConvoyVessel } from "../orders/convoy.ts";
import type { LevelOrders } from "../orders/level-orders.ts";
import { drawMaster } from "../orders/merchant-master.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { shipPilot } from "../orders/pilot-aboard.ts";
import { makeSortie, type Refuge, type SortieShip } from "../orders/sortie.ts";
import { addVessel, createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { CHASSE_MAREE } from "../ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../ship/classes/gun-brig.ts";
import { LUGGER } from "../ship/classes/lugger.ts";
import type { ShipClass } from "../ship/types.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import { windSea } from "../weather/sea-state.ts";
import { drawFrenchCrew } from "../ship/crews.ts";
import { loadCoast } from "./coast-file.ts";
import { COVE_FETCH } from "./landing-level.ts";

/** The fifth day of the week, at eleven in the forenoon (s after 08:00), and dusk, when they would go in anyhow. */
const DAY = 5, START = 3 * 3600, DUSK = 8.5 * 3600;
/** Where she is when he is called: four miles to the eastward of the road of Binic, in eight fathoms (the coast's plane, m). */
const AT = { x: -2500, y: -11000 };
/** Their berths, as far in under each battery as the brig will float this afternoon: the bay dries for a mile off Binic and half a mile off the Roselier, so the first is a mile from its guns and the second six cables. */
export const REFUGES: readonly Refuge[] = [
  { id: "binic", name: "Binic", battery: "binic", x: -10700, y: -11000 },
  { id: "roselier", name: "the Pointe du Roselier", battery: "roselier", x: -4500, y: -15200 },
  { id: "erquy", name: "Erquy", battery: "erquy-town", x: 11700, y: -8200 },
];

const FRENCH: readonly { id: string; name: string; cls: ShipClass; part: SortieShip["part"]; dx: number; dy: number }[] = [
  { id: "sentinelle", name: "Sentinelle", cls: GUN_BRIG, part: "commodore", dx: 5100, dy: 0 },
  { id: "bergeronnette", name: "Bergeronnette", cls: LUGGER, part: "consort", dx: 5500, dy: 300 },
  { id: "deux-soeurs", name: "Deux Sœurs", cls: CHASSE_MAREE, part: "scout", dx: 4700, dy: -250 },
];

/** The day's wind, by the week's rule (week.ts): mostly between south-west and west, a quarter of the days round from there; force 3 to 5, for in less nobody would come out to look, and in more they would lie snug. */
export function drawWind(seed: number): { from: number; kn: number } {
  const dice = new Rng(seedFor(new Rng(seed), "called-on-deck:wind")), quarter = dice.next() < 0.25 ? (dice.next() < 0.5 ? -90 : 90) : 0;
  return { from: Math.round(norm360(MEAN_FROM + dice.range(-TWO_POINTS, TWO_POINTS) + quarter)), kn: Math.round(forceToKnots(3) + dice.next() * (forceToKnots(5) - forceToKnots(3))) };
}

export function calledOnDeckLevel(seed = 1, wind = drawWind(seed), coast: Coast = loadCoast()): World {
  const origin = coast.origin, waves = Math.max(0.3, windSea(wind.kn, wind.from, COVE_FETCH));
  const lie = (cls: ShipClass) => estimateWeatherliness(cls, cls.sailLadder[0]!, wind.kn);
  const world = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 270, speedKn: 3, wind, seed, waveHeight: waves, weatherliness: lie(ALBATROSS), origin, coast, t: START - 300, epoch: dayEpoch(DAY) });
  const me = ours(world), binic = REFUGES[0]!;
  // Standing in for Binic, or as near it as she will lie.
  const want = bearingTo(AT, binic), close = me.crew.weatherliness.closeHauledTwa, off = ((want - wind.from + 540) % 360) - 180;
  const heading = Math.round(Math.abs(off) >= close ? want : norm360(wind.from + (off < 0 ? -close : close)));
  me.ship.x = AT.x; me.ship.y = AT.y; me.ship.heading = heading;
  issueOrder(world, { kind: "steer", heading });
  for (const a of tackleOf(me)) a.bent = true; // on this coast they are never unbent
  me.ship.roused = Object.fromEntries(sparesBelow(me.cls, me.ship, me.crew.bending).map((id) => [id, true])); // and her spare topsails are kept in the tops
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  world.damage = "real"; // a King's ship against the enemy: no umpires (real-damage.md)
  world.sea.fetch = COVE_FETCH;
  const site = (p: { x: number; y: number }, dx: number, dy: number) => ({ x: p.x + dx, y: p.y + dy, platform: Math.max(12, -chartedDepth(world, { x: p.x + dx, y: p.y + dy })) });
  const gun = (id: string, along: number) => ({ id, kind: "french-long-24", along });
  const point = placeAt({ origin }, "binic"), roselier = placeAt({ origin }, "roselier"), cape = placeAt({ origin }, "cap-erquy");
  placeBattery(world, { id: "binic", name: "the battery at Binic", aliases: ["the battery"], ...site(point, 150, 0), facing: 90, arc: 60, works: "earthwork", guns: [gun("g1", -5), gun("g2", 5)], gunners: 22, district: "saint-quay" });
  placeBattery(world, { id: "roselier", name: "the battery on the Pointe du Roselier", aliases: ["the roselier battery"], ...site(roselier, 0, 0), facing: 10, arc: 60, works: "earthwork", guns: [gun("g1", -5), gun("g2", 5)], gunners: 22, district: "saint-brieuc" });
  placeBattery(world, { id: "erquy", name: "the battery on the Cap d'Erquy", aliases: ["the cape battery"], ...site(cape, -100, 0), facing: 300, arc: 60, works: "earthwork", guns: [gun("g1", -5), gun("g2", 5)], gunners: 22, district: "erquy" });
  placeBattery(world, { id: "erquy-town", name: "the battery above Erquy", aliases: ["the town battery"], ...site(cape, -250, -400), facing: 250, arc: 60, works: "earthwork", guns: [gun("g1", 0)], gunners: 11, district: "erquy" });
  const vessels: ConvoyVessel[] = [];
  for (const f of FRENCH) {
    const p = { x: binic.x + f.dx, y: binic.y + f.dy }, h = bearingTo(p, me.ship);
    const v = addVessel(world, { id: f.id, cls: f.cls, name: f.name, preset: f.cls.presets.lugs ? "lugs" : "all plain sail", heading: h, speedKn: 3, x: p.x, y: p.y, weatherliness: lie(f.cls) });
    v.nation = "french";
    showColours(v, "own");
    issueOrder(world, { kind: "steer", heading: h }, v);
    if (f.part === "scout") { vessels.push({ id: f.id, role: "merchant", believes: "friend", state: "sheltering", master: drawMaster(new Rng(seedFor(world.rng, `${f.id}:master`))) }); continue; }
    v.ship.crew = { ...v.ship.crew, ...drawFrenchCrew(new Rng(seedFor(world.rng, `${f.id}:crew`))) };
    v.company = crewCompany(v.cls, v.ship.crew);
    vessels.push({ id: f.id, role: "escort", believes: "friend" });
  }
  // The Jersey pilot has seen them all at their moorings: they are known by name as soon as they are seen. They have been in sight from the deck some minutes when he is called, and their rig made out: her way and theirs run on, and all put back where the day begins.
  for (let i = 0; i < 600; i++) stepWorld(world);
  Object.assign(me.ship, AT);
  for (const f of FRENCH) Object.assign(world.ships.find((x) => x.id === f.id)!.ship, { x: binic.x + f.dx, y: binic.y + f.dy });
  world.t = START;
  delete world.sky; delete world.reckoned; delete world.tideSet;
  knownPoint(world, 185, { kind: "fix" }); // the land in sight all the forenoon, the master has his place within a cable
  world.convoy = { ...createConvoy(vessels, binic, DUSK), stranger: true };
  makeSortie(world, { ships: FRENCH.map((f) => ({ id: f.id, part: f.part })), refuges: REFUGES.map((r) => ({ ...r })), from: "binic", cove: fromLatLon(origin, COVE_AT) });
  world.aims = ["Settle with the three that have come out, or leave them", "Keep her fit to be off the cove on the night of the sixth"];
  shipPilot(world);
  world.officers = createOfficers(world);
  world.levelOrders = orders(world);
  return world;
}

function orders(world: World): LevelOrders {
  const cove = fromLatLon(world.origin!, COVE_AT);
  return {
    id: "called-on-deck",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The night of the sixth", "Until then", "Hazarding the ship", "About this level"],
    lines: [
      "You are to be off the cove below the Cap d'Erquy, dark, on the night of the 6th of December, to take off the passengers you landed there. Nothing that offers in the mean time is to be put before it.",
      "Until then you may show yourself upon any other part of that coast, and make what noise you please there. The troops go where the guns are heard, and every company drawn to the westward is one the less upon the cliffs at Erquy. Within hearing of the cove, which is five miles, you will be quiet.",
      "You are not to hazard His Majesty's sloop against a superior force, nor under a battery, without a reason you would be content to give afterwards. What colours you show until the first gun is fired is left to you. Hereof you are not to fail, as you will answer the contrary at your peril.",
      "(A prototype: this level is in no menu and no career, and counts for nothing. Ask what would you advise? at any time. Next runs on to the next thing worth stopping for.)",
    ],
    places: [...REFUGES.map((r) => ({ id: r.id, name: r.id === "binic" ? "the road of Binic" : r.name, x: r.x, y: r.y })), { id: "cove", name: "the cove", x: cove.x, y: cove.y }],
  };
}
