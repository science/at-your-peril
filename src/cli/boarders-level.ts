/**
 * Boarders (docs/design/boarding-while-fighting.md, B1; a prototype, started by name, `boarders`): HMS Pelican lies fast alongside a French brig of her own size
 * after twenty minutes' firing, and the captain has to decide who goes across, where and when. It is in no menu and no career, and counts for nothing.
 *
 * What stands in for something else: the *Hermine* is the Albatross's own hull; the twenty minutes before are told and not fought, their losses drawn; and
 * the ships are held as they lie (boarding.ts). Open sea, off the Isle of Batz.
 */
import { Rng } from "../core/rng.ts";
import { PAR_TEMPER } from "../crew/company.ts";
import { sparesBelow } from "../crew/bending.ts";
import { crewCompany, crewQuality } from "../crew/enemy-company.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { beginBoarding, layFast } from "../orders/boarding.ts";
import { showColours } from "../orders/colours.ts";
import type { LevelOrders } from "../orders/level-orders.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { beatToQuarters } from "../orders/quarters.ts";
import { rulingsOf } from "../orders/rulings.ts";
import { embark } from "../orders/soldiers.ts";
import { soldiersNote } from "./hand-to-hand-level.ts";
import { addVessel, createWorld, ours, seedFor, stepWorld, type World } from "../orders/world.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { drawFrenchCrew } from "../ship/crews.ts";

/** Half past ten in the forenoon (s after 08:00). */
const START = 2.5 * 3600;
/** The Hermine's people, and the soldiers among them. */
const HERS = { company: 130, soldiers: 14 };

/** And when it is she who boards: a captain with more men, and a part of a company of soldiers. */
const HERS_BOARDING = { company: 150, soldiers: 30 };

export function boardersLevel(seed = 1, o: { repel?: true; soldiers?: number; herSoldiers?: number } = {}): World {
  const dice = new Rng(seedFor(new Rng(seed), "boarders")), wind = { from: 300, kn: 12 };
  const lie = estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, wind.kn);
  const world = createWorld({ cls: ALBATROSS, name: "Pelican", preset: "topsails", heading: 20, speedKn: 1, wind, seed, weatherliness: lie, origin: { lat: 48.95, lon: -4.1 }, t: START - 600, epoch: Date.UTC(1796, 9, 3, 8, 0) });
  const me = ours(world);
  issueOrder(world, { kind: "heave-to" });
  const v = addVessel(world, { id: "hermine", cls: ALBATROSS, name: "Hermine", preset: "topsails", heading: 20, speedKn: 1, x: 1500, y: 1500, weatherliness: lie });
  v.nation = "french";
  showColours(v, "own"); showColours(me, "own");
  v.ship.crew = { ...v.ship.crew, ...drawFrenchCrew(new Rng(seedFor(world.rng, "hermine:crew"))) };
  v.company = crewCompany(v.cls, v.ship.crew);
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  world.damage = "real";
  for (const s of [me, v]) { beatToQuarters(world, s); s.quarters!.readyAt = START - 600; }
  me.quarters!.reported = true; me.quarters!.sailAsked = true;
  world.sailedOnly = true; // these ten minutes are only sailed
  issueOrder(world, { kind: "heave-to" }, v); // she lies to as we do: with her topsails drawing she would tear loose in two minutes
  // The spare topsails are in the tops, and she has lain with her main topsail to the mast these ten minutes.
  me.ship.roused = Object.fromEntries(sparesBelow(me.cls, me.ship, me.crew.bending).map((id) => [id, true]));
  for (let i = 0; i < 1200; i++) stepWorld(world);
  delete world.sailedOnly; world.boarding = true;
  world.t = START; me.quarters!.readyAt = v.quarters!.readyAt = START;
  delete world.reckoned;
  // The twenty minutes before: a dozen of ours down, and of hers from fifteen to thirty-five.
  const ourDown = Math.round(dice.range(8, 16)), herDown = Math.round(o.repel ? dice.range(20, 35) : dice.range(15, 35));
  // Soldiers in either (B8): lying down on deck when it begins.
  embark(me, o.soldiers ?? 0, { stands: true }); embark(v, o.herSoldiers ?? 0);
  for (const x of [me, v]) if (x.soldiers) x.soldiers.at = x === me ? "lying" : "rail";
  world.handToHand = beginBoarding(world, {
    enemy: v.id, careful: dice.next() < 0.6, ...(o.repel ? { repels: true as const, lies: { x: -10, y: -9.3, dh: 0 } } : { lies: { x: 10, y: 9.3, dh: 0 } }),
    ours: { company: 121, down: ourDown, temper: PAR_TEMPER, beam: ALBATROSS.hull.beam },
    hers: { ...(o.repel ? HERS_BOARDING : HERS), down: herDown, temper: { ...PAR_TEMPER, quality: crewQuality(v.ship.crew) }, beam: ALBATROSS.hull.beam },
  });
  if (!o.repel) layFast(world);
  const r = rulingsOf(me);
  r.real = true; r.killed = Math.round(ourDown / 3); r.wounded = ourDown - r.killed;
  world.aims = [o.repel ? "Keep the ship" : "Take the Hermine"];
  world.officers = createOfficers(world);
  world.levelOrders = o.repel ? repelOrders() : orders();
  world.levelOrders.notes!.splice(2, 0, ...soldiersNote(o.soldiers).map((x) => ({ ...x, text: x.text.replace("They are below at present, where she cannot count them.", "They are on deck now, lying down behind the hammocks.") })));
  return world;
}

function orders(): LevelOrders {
  return {
    id: "boarders",
    from: "Admiral Sir Edmund Carrow, Commander-in-Chief of the ships in the Channel Soundings",
    heads: ["The Hermine"],
    lines: [
      "The French brig Hermine, of sixteen guns and about 130 men, has been taking the Jersey packets. You are to find her and take her, and to bring her in if she will swim; and you are not to lose His Majesty's sloop in the attempt. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    notes: [
      { head: "At half past ten in the forenoon", text: "You have found her: for twenty minutes you have fired into each other at half a cable, and now you have run your bows in upon her larboard quarter, and the ships have swung together." },
      { head: "How she lies", text: "She lies along our starboard side, a third of her length ahead of us. Two lashings hold her. Our gangway is against her quarterdeck, our fore chains against her waist, and our bowsprit over her forecastle. The swell works at the lashings, and her people will cut them if they are let alone." },
      { head: "Your people", text: "Mr Lisle leads the boarders: two men from every gun and a party of topmen, six and thirty in all, and while they are gone from the guns the guns are slow. The boatswain can find eight and twenty more. The marines are on the quarterdeck with their muskets, and are worth more there than you may think." },
      { head: "What may be ordered", text: "(A prototype: this level is in no menu and no career, and counts for nothing. Stand by to board. Boarders lie down. Clear her quarterdeck with grape. Marines, fire at her waist. Boarders away. Second party after him. Take her forecastle. Hold what you have. How does Mr Lisle do? Keep her fast. Recall the boarders. Cut her clear. Ask what would you advise? at any time.)" },
    ],
  };
}

function repelOrders(): LevelOrders {
  return {
    ...orders(), id: "boarders-repel",
    lines: [
      "The French brig Hermine, of sixteen guns, has been taking the Jersey packets. You are to find her and take her; and you are not to lose His Majesty's sloop in the attempt. Hereof nor you nor any of you may fail, as you will answer the contrary at your peril.",
    ],
    notes: [
      { head: "At half past ten in the forenoon", text: "You have found her, and for twenty minutes you have fired into each other at half a cable. She has some 150 people, and a good many of them are soldiers. She is now coming at your larboard quarter, and it is not to fire at you." },
      { head: "How she will lie", text: "She will lie along your larboard side, a third of her length astern. Her gangway will be against your quarterdeck, which is the widest way over; her fore chains against your waist; and her bowsprit over your forecastle. You have between two minutes and three." },
      { head: "Your people", text: "Mr Lisle can have six and thirty men with pikes and cutlasses in a minute, two from every gun and the rest from the braces, and while they are gone the guns are slow. The boatswain can find eight and twenty more. The marines and the afterguard are on the quarterdeck. Your guns have round shot in them until you say otherwise." },
      { head: "What may be ordered", text: "(A prototype: this level is in no menu and no career, and counts for nothing. Repel boarders. Second party to the waist. Marines to the quarterdeck. Load with grape and hold it. Clear her waist with grape. Boarders lie down. How goes it? And when she is beaten back: boarders away. Keep her fast. Cut her clear. Strike. Ask what would you advise? at any time.)" },
    ],
  };
}
