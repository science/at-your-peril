/**
 * Hand to hand (docs/design/boarding-while-fighting.md, B6; a prototype, started by name, `hand-to-hand`): an open-sea fight against a brig of our own size, in
 * which either ship may be laid aboard while she still fights. It begins at half a mile with nobody hurt. It is in no menu and no career, and counts for nothing.
 */
import { Rng } from "../core/rng.ts";
import { numberWords } from "../core/words.ts";
import { sparesBelow } from "../crew/bending.ts";
import { crewCompany } from "../crew/enemy-company.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { createCaptain } from "../orders/captain.ts";
import { showColours } from "../orders/colours.ts";
import { beginOpen } from "../orders/laying-on.ts";
import type { LevelOrders } from "../orders/level-orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness } from "../orders/orders.ts";
import { beatToQuarters } from "../orders/quarters.ts";
import { rulingsOf } from "../orders/rulings.ts";
import { embark } from "../orders/soldiers.ts";
import { addVessel, createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { drawFrenchCrew } from "../ship/crews.ts";

/** Half past nine in the forenoon (s after 08:00). */
const START = 1.5 * 3600;
/** Where she lies from us (m, east and north): to leeward, before our starboard beam. */
const HERS = { x: 640, y: 420 };

/** `soldiers`: so many royalist soldiers in our ship, and `herSoldiers` so many troops in hers (B8). `ordinary`: ours are men whose nerve breaks as anybody's does (the measure). */
export interface SoldiersAboard { soldiers?: number; herSoldiers?: number; ordinary?: true; /** Her marines fire on us between the ships, as they do whenever there are soldiers (musketry.ts). */ fireBack?: true }

export function handToHandLevel(seed = 1, o: SoldiersAboard = {}): World {
  const dice = new Rng(seedFor(new Rng(seed), "hand-to-hand")), wind = { from: 300, kn: 12 }, lie = estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, wind.kn);
  const world = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 40, speedKn: 4, wind, seed, weatherliness: lie, origin: { lat: 48.95, lon: -4.1 }, t: START - 60, epoch: Date.UTC(1796, 9, 3, 8, 0) });
  const me = ours(world), v = addVessel(world, { id: "hermine", cls: ALBATROSS, name: "Hermine", preset: "topsails", heading: 40, speedKn: 4, ...HERS, weatherliness: lie });
  v.nation = "french";
  showColours(v, "own"); showColours(me, "own");
  v.ship.crew = { ...v.ship.crew, ...drawFrenchCrew(new Rng(seedFor(world.rng, "hermine:crew"))) };
  v.company = crewCompany(v.cls, v.ship.crew);
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  world.damage = "real"; world.boarding = world.nerve = true;
  for (const s of [me, v]) { beatToQuarters(world, s); s.quarters!.readyAt = START - 60; rulingsOf(s).real = true; }
  me.quarters!.reported = true; me.quarters!.sailAsked = true;
  me.ship.roused = Object.fromEntries(sparesBelow(me.cls, me.ship, me.crew.bending).map((id) => [id, true]));
  world.sailedOnly = true;
  for (let i = 0; i < 120; i++) stepWorld(world);
  delete world.sailedOnly;
  // As he is: six in ten are careful men, by the same draw as in the boarders levels.
  const careful = dice.next() < 0.6;
  v.officer = createCaptain(me.id, { temperament: careful ? "careful" : "eager" });
  embark(me, o.soldiers ?? 0, o.ordinary ? {} : { stands: true }); embark(v, o.herSoldiers ?? 0);
  if (me.soldiers || v.soldiers || o.fireBack) world.marinesFireBack = true;
  beginOpen(world, v.id, { careful });
  world.aims = ["Take the Hermine"];
  world.officers = createOfficers(world);
  world.levelOrders = orders();
  world.levelOrders.notes!.splice(1, 0, ...soldiersNote(o.soldiers));
  return world;
}

/** What the paper says of soldiers aboard (B8); nothing, where there are none. */
export function soldiersNote(soldiers = 0): { head: string; text: string }[] {
  if (!soldiers) return [];
  const many = numberWords(soldiers);
  return [{ head: "The soldiers", text: `You have ${many} soldiers aboard besides your own people: French royalists, on passage to Jersey, with an officer of their own. They were beaten ashore a month ago, and they know what is done with such men if they are taken. They are no seamen, and will not serve a gun or haul on a brace to any purpose; on deck they are in the way of those who do. They are below at present, where she cannot count them. (Soldiers on deck. Soldiers lie down. Soldiers to the rail. Soldiers, fire at her waist. Soldiers over. Soldiers to the quarterdeck. Soldiers below. How are the soldiers?)` }];
}

function orders(): LevelOrders {
  return {
    id: "hand-to-hand",
    from: "Admiral Sir Edmund Carrow, Commander-in-Chief of the ships in the Channel Soundings",
    heads: ["The Hermine"],
    lines: [
      "The French brig Hermine, of sixteen guns and about 120 men, has been taking the Jersey packets. You are to find her and take her, and to bring her in if she will swim; and you are not to lose His Majesty's sloop in the attempt. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    notes: [
      { head: "At half past nine in the forenoon", text: "You have found her, twelve miles north of the Isle of Batz. She is half a mile to leeward, before your starboard beam, under her topsails, and she is not running. She is your own size, with as many guns and as many people. Both ships are at quarters, and nobody has fired yet." },
      { head: "How it may go", text: "You may beat her with the guns, or lay her aboard. A ship laid aboard while her people are whole beats back more boarders than she lets in: they go over a few at a time, and she has everybody standing ready. After some broadsides at close range it is another matter. And her captain can count too. If he likes the look of it he will lay you aboard." },
      { head: "What may be ordered", text: "(A prototype: this level is in no menu and no career, and counts for nothing. Fire as they bear. Load with grape. Lay her aboard. Board her on the quarter. Stand by to board. Prepare to repel boarders. Once she is fast alongside: boarders away, clear her waist with grape, hold what you have, recall the boarders, keep her fast, cut her clear. What would you advise? How goes it?)" },
    ],
  };
}
