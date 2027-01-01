/**
 * The corvette that ran ahead of her fleet (docs/design/level-3-the-fight.md; a prototype, started by name, `picket`): daybreak, the 17th of December 1796,
 * thirty-five miles west of Ushant. HMS Pelican has come in the night between the French corvette Hermine and her friends. It is in no menu and no career.
 */
import * as Maths from "../core/maths.ts";
import { norm180, norm360 } from "../core/angles.ts";
import { Rng } from "../core/rng.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { sparesBelow } from "../crew/bending.ts";
import { crewCompany } from "../crew/enemy-company.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { createCaptain } from "../orders/captain.ts";
import { showColours } from "../orders/colours.ts";
import { createConvoy } from "../orders/convoy.ts";
import type { LevelOrders } from "../orders/level-orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { beatToQuarters } from "../orders/quarters.ts";
import { rulingsOf } from "../orders/rulings.ts";
import { embark } from "../orders/soldiers.ts";
import { addVessel, createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { BRIG_CORVETTE } from "../ship/classes/brig-corvette.ts";
import { THAMES } from "../ship/classes/thames.ts";
import { drawFrenchCrew } from "../ship/crews.ts";
import { forceToKnots } from "../weather/beaufort.ts";
import { soldiersNote, type SoldiersAboard } from "./hand-to-hand-level.ts";

/**
 * Five past seven, in the dark, and when it is too dark to see one another again. Counted from eight on the morning before: nothing in a game may begin
 * before its zero, where the page's clock stops and a captain takes his first look.
 */
const START = 86_400 - 3300, DUSK = 86_400 + 8.25 * 3600;
/** How far one sees (m): a clear winter's day in the chops of the Channel. ESTIMATE. */
export const CLEAR = 10 * NAUTICAL_MILE;
/** Her friends are to the south-south-west of her, where the fleet should be at daybreak (deg true). */
export const FRIENDS = 205;
/**
 * How we lie from the corvette when she is first seen, about eighteen minutes past seven. The placing is ours. Two ships that carry no lights come into sight of each other at two
 * miles and a half, which is what the last of the night lets them see (`clarity`). We are between her and her friends, and somewhat to windward of the line to them (deg): where an
 * officer keeps who waits for somebody on a road, since from there he can come down to her, and need not beat up to her.
 */
export const SEEN = { nm: 2.45, windward: 22 };
/** What each makes from the first minute to then (nautical miles). Measured. */
const MAKES = { ours: 1.06, hers: 1.43 };
/** Where the frigate is from us as the morning begins (deg true, nautical miles). */
export const FRIGATE = { bearing: 212, nm: 13.5 };

/** M. de Kergoat's men aboard, unless it is asked otherwise (--soldiers; the plan for mission 3). */
const SOLDIERS = 50;

export interface PicketOptions extends SoldiersAboard { wind?: { from: number; kn: number } }

/** The morning's wind: northerly, from north-west round to east-north-east as it was that week (the-brest-fleet-1796.md), force 4 to 5. */
export function picketWind(seed: number): { from: number; kn: number } {
  const dice = new Rng(seedFor(new Rng(seed), "picket:wind"));
  return { from: Math.round(norm360(dice.range(-45, 68))), kn: Math.round(dice.range(forceToKnots(4), forceToKnots(5))) };
}

const from = (bearing: number, nm: number) => ({ x: nm * NAUTICAL_MILE * Maths.sin((bearing * Math.PI) / 180), y: nm * NAUTICAL_MILE * Maths.cos((bearing * Math.PI) / 180) });

export function picketLevel(seed = 1, o: PicketOptions = {}): World {
  const soldiers = o.soldiers ?? SOLDIERS, wind = o.wind ?? picketWind(seed), dice = new Rng(seedFor(new Rng(seed), "picket"));
  const lie = (cls: typeof ALBATROSS) => estimateWeatherliness(cls, cls.sailLadder[0]!, wind.kn);
  const sails = (to: number, close: number) => { const off = norm180(to - wind.from); return Math.round(Math.abs(off) >= close ? to : norm360(wind.from + (off < 0 ? -close : close))); };
  const close = lie(ALBATROSS).closeHauledTwa + 4;
  const mine = sails(290, close), world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "close-reefed topsails", heading: mine, speedKn: 3, wind, seed, weatherliness: lie(ALBATROSS),
    origin: { lat: 48.45, lon: -6 }, t: START - 60, epoch: Date.UTC(1796, 11, 16, 8, 0),
  });
  world.visibility = { clear: CLEAR };
  const me = ours(world), course = sails(FRIENDS, close);
  const windward = norm180(wind.from - (FRIENDS + 180)) < 0 ? 1 : -1, [lies, ran, came] = [from(FRIENDS + windward * SEEN.windward, SEEN.nm), from(mine, MAKES.ours), from(course, MAKES.hers)];
  const hers = { x: ran.x - lies.x - came.x, y: ran.y - lies.y - came.y };
  const v = addVessel(world, { id: "hermine", cls: BRIG_CORVETTE, name: "Hermine", preset: "topsails", heading: course, speedKn: 4, ...hers, weatherliness: lie(BRIG_CORVETTE) });
  const north = sails(FRIENDS + 180, lie(THAMES).closeHauledTwa + 4);
  const f = addVessel(world, { id: "frigate", cls: THAMES, name: "Cocarde", preset: "reefed topsails", heading: north, speedKn: 3, ...from(FRIGATE.bearing, FRIGATE.nm), weatherliness: lie(THAMES) });
  for (const [s, h] of [[me, mine], [v, course], [f, north]] as const) issueOrder(world, { kind: "steer", heading: h }, s);
  for (const x of [v, f]) {
    x.nation = "french"; showColours(x, "own");
    x.ship.crew = { ...x.ship.crew, ...drawFrenchCrew(new Rng(seedFor(world.rng, `${x.id}:crew`))) };
    x.company = crewCompany(x.cls, x.ship.crew);
    rulingsOf(x).real = true;
  }
  showColours(me, "own"); rulingsOf(me).real = true;
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  world.damage = "real"; world.boarding = world.nerve = true;
  beatToQuarters(world, v); v.quarters!.readyAt = START - 60;
  me.ship.roused = Object.fromEntries(sparesBelow(me.cls, me.ship, me.crew.bending).map((id) => [id, true]));
  const careful = dice.next() < 0.6;
  v.officer = createCaptain(me.id, { temperament: careful ? "careful" : "eager" });
  embark(me, soldiers, o.ordinary ? {} : { stands: true }); embark(v, o.herSoldiers ?? 0);
  world.picket = {
    her: v.id, frigate: f.id, to: FRIENDS, mood: "running", since: START, next: START, guns: { next: 0, left: 6 },
    friend: { mood: "standing", since: START, next: START, temperament: dice.next() < 0.6 ? "careful" : "eager" },
  };
  world.convoy = { ...createConvoy([{ id: v.id, role: "escort", believes: "enemy" }, { id: f.id, role: "escort", believes: "enemy" }], from(FRIENDS, 40), DUSK), stranger: true };
  world.sailedOnly = true;
  for (let i = 0; i < 120; i++) stepWorld(world);
  delete world.sailedOnly;
  // Nobody of ours has seen either of them before.
  world.briefing = { escorts: [], strangers: [v.id, f.id], names: [] };
  world.aims = ["See M. de Kergoat and his men to Plymouth", "Take what you can master, and keep the ship"];
  world.officers = createOfficers(world);
  world.levelOrders = orders(soldiers);
  return world;
}

function orders(soldiers: number): LevelOrders {
  return {
    id: "picket",
    from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
    heads: ["The letters", "The passengers", "The enemy"],
    lines: [
      "You are to proceed with the letters that you will receive herewith to the rendezvous of Vice-Admiral Colpoys, which is eight leagues to the westward of Ushant, and to deliver them into his own hands. If when you have been there a night you have seen nothing of him, you are not to look for him any longer.",
      `You are then to make the best of your way to Plymouth, and to land there M. de Kergoat and ${soldiers ? `the ${numberWords(soldiers)} men of his that you carry, who` : "the officers that you carry with him, who"} are promised to another service and are waited for.`,
      "If you should fall in with any of the enemy's ships that you have force enough to master, you will do by her what a King's officer ought. But you are to remember whom you have on board, and what is done with them if they are taken. Hereof you are not to fail, as you will answer the contrary at your peril.",
    ],
    notes: [
      { head: "At five past seven in the morning", text: "It is the 17th of December 1796, with the sun not up. You have been a night at the rendezvous and ten miles beyond it, and have met with nobody. The *Pelican* has been jogging to the westward since midnight under close-reefed topsails, and in half an hour it will be light enough to see a ship a long way off.".replaceAll("*", "") },
      ...soldiersNote(soldiers, "Plymouth"),
      { head: "What may be ordered", text: "(A prototype: this level is in no menu and no career, and counts for nothing. Ask what would you advise? at any time. Next runs on to the next thing worth stopping for. Beat to quarters. Intercept the strange sail. Lay her aboard. Once she has struck: send the cutter to take possession of her; signal her to follow us.)" },
    ],
  };
}
