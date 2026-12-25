/**
 * Mission 2's opening scenes (tickets.md, T84; a-particular-service.md, "The interlude before it", items 4 to 7):
 * Jersey, where Captain d'Auvergne gives the captain the cove, the nights and the signals; the four passengers
 * coming aboard by night; and the council where he takes a pilot or trusts the chart, and chooses the dark of the
 * moon or the half moon. What he chooses is written to `Career.service`: the night for the landing level
 * (`serviceNight`), the rest for the odds ashore (phase 5).
 *
 * D'Auvergne is historical, and kept to what the sources say of him (docs/references/particular-service.md,
 * section 1): a Jerseyman and a Royal Navy captain styled Prince de Bouillon, at Mont Orgueil, acting on a Secretary
 * of State's instructions and keeping up the communications with the royalists ashore. The passengers, the pilot and
 * their words are invented. The dates are the research note's (section 8): new moon 29 November 1796, full moon
 * 14 December, so the half moon (first quarter) about 7 December.
 */
import { acquaintance, personIn, type Acquaintance, type Career } from "./career.ts";
import { frenchSpeaker } from "./following.ts";
import { keptFrom } from "./hooks.ts";
import { paragraphs } from "./intro.ts";
import type { Outcome } from "./missions.ts";
import { grudgesAt, yardFavour } from "./yards.ts";
import type { Effect, SceneScript } from "./scenes.ts";

/** How the first command came out: skipped is told as par (the-full-game.md, decided 7). */
function firstOutcome(c: Career): Outcome {
  const o = c.missions["first-command"]?.outcome ?? "gazetted";
  return o === "skipped" ? "gazetted" : o;
}

/** How d'Auvergne first stands with him, by Sir Edmund's letter: by the first command's outcome. */
export function dauvergne(c: Career): Acquaintance {
  const o = firstOutcome(c);
  const regard = o === "distinguished" || o === "gazetted" ? 1 : o === "prize-hunter" ? -1 : 0;
  return { id: "dauvergne", name: "Captain Philippe d'Auvergne, Prince de Bouillon", short: "Captain d'Auvergne", who: "commanding the armed vessels at Jersey, on a Secretary of State's instructions", regard };
}

/** The four passengers (invented; decided 7: a risk, not a traitor). */
export const PASSENGERS: Acquaintance[] = [
  { id: "kerhallec", name: "the Comte de Kerhallec", short: "the count", who: "a passenger: out of France since 1791, and too well known on the coast", regard: 0 },
  { id: "armand", name: "the Chevalier Armand de Kerhallec", short: "the chevalier", who: "a passenger: the count's nephew, once a lieutenant of the old army, who wants to see a fight", regard: 0 },
  { id: "le-moal", name: "the Abbé Le Moal", short: "the abbé", who: "a passenger: a priest who would not take the oath, quiet and exact", regard: 0 },
  { id: "corlay", name: "Mademoiselle Jeanne Corlay", short: "Mademoiselle Corlay", who: "a passenger: she has made the crossing twice before", regard: 0 },
];

/** The Jersey pilot offered (invented). */
export const RENOUF: Acquaintance = { id: "renouf", name: "Jean Renouf", short: "Renouf", who: "a Gorey smuggler, shipped as pilot for the bay of Saint-Brieuc", regard: 0 };

/** Mont Orgueil: d'Auvergne gives him the service, coloured by Sir Edmund's letter. */
export function jersey(c: Career): SceneScript {
  const o = firstOutcome(c), ship = c.ship.name, surname = c.name.split(" ").at(-1);
  const him = dauvergne(c), lisle = frenchSpeaker(c);
  const meet: Effect = { meet: him };
  // What Sir Edmund has not been told he has not written to Jersey.
  const unknown = c.log.events.some((e) => e.kind === "escort-got-away" && keptFrom(c, "carrow", e));
  const greeting: Record<string, string> = {
    distinguished: `"Sir Edmund writes that you are discreet, and that you can fight your ship. On this service I shall want the first a great deal more than the second."`,
    gazetted: `"Sir Edmund writes that you are discreet, and that you can fight your ship. On this service I shall want the first a great deal more than the second."`,
    "gazetted-below": `"Sir Edmund writes that you can fight your ship, and that you let one of them go. On this service I shall want you to let a great many things go, and to say nothing of them."`,
    "driven-off": `"Sir Edmund writes that you are a good seaman with something still to prove. Prove it quietly, ${surname}, and I shall tell him so."`,
    "prize-hunter": `"Sir Edmund tells me you have a nose for prizes. There are none to be had on this errand, and a captain who looks for one will spoil it. I say it once."`,
    lost: `"You have been a prisoner in France, I understand. Then you know what is done there to men who come ashore by night, and I need not tell you to be careful."`,
  };
  const favour = yardFavour(c, "plymouth"), enemies = grudgesAt(c, "plymouth").map((p) => p.short);
  const yard = favour < 0
    ? [`The yard has been slow with the ${ship}.${enemies.length ? ` ${enemies.join(" and ")} ${enemies.length > 1 ? "have" : "has"} friends in it.` : ""} Her stores came down a fortnight after they were promised, and you have had to carry sail all the way to be here by the day.`]
    : favour > 0 ? [`The yard has been quick with the ${ship}. Her stores came down the day they were asked for, and she lay a week in Cawsand Bay with nothing to do but exercise her guns.`] : [];
  return {
    id: "jersey", place: "Mont Orgueil, Jersey, November 1796",
    beats: [
      { title: "Gorey", lines: paragraphs(
          ...yard,
          `The ${ship} comes to an anchor in Gorey roads under the castle on the 24th, which is the day she was ordered for. The boats that lie about her are not the Navy's: two Dutch hoys with a gun apiece, a lugger with her name painted out, a fishing boat that nobody hails.`,
          `A note is waiting: Captain d'Auvergne will see the commander of the ${ship} at the castle, alone.`,
          `He receives you in a room high in Mont Orgueil, with a fire and a chart of the Breton coast pinned flat on the table. A Jerseyman, a post captain in the King's service, and a prince of a house in France that the Revolution has put out of doors. He has your admiral's letter open beside the chart.`,
          greeting[o === "gazetted-below" && unknown ? "gazetted" : o] ?? greeting.gazetted!) },
      { title: "The service", lines: paragraphs(
          `"You will carry four people to the bay of Saint-Brieuc and put them ashore unseen. They carry gold and letters for our friends inland. The paper money we used to send over is worth nothing now: they abolished it in the spring. So it is gold, and it must not be found on a beach."`,
          `His finger goes to the east side of the bay. "Here, below the cape at Erquy, where the fishermen haul up. Our frigates were in there in March and spiked the battery on the cliff, so the coast is watchful, and you will be seen by day if you stand in. Keep out of sight of the land until the evening."`,
          `"Be on the coast, out of sight of the land, by the evening of the twenty-eighth: the night before the new moon. Our friends will come down to the cove for three nights, the twenty-eighth, the twenty-ninth and the thirtieth, and the first of next month if they can manage it. They will show three flashes of a lantern from the beach, and again every ten minutes until they are answered. You answer with one light, shaded toward the shore and nowhere else, and you land them on that signal and no other: if there is no signal, or the wrong one, you do not send your boat."`,
          `"You come back for them on the sixth of next month, a day before the half moon, and if they are late you wait three nights more, and not one more. Your master will tell you the tides are against you at the landing, and he will be right; the dark is still the dark. Between, you will show yourself on the coast as far from that cove as you please: the more noise elsewhere, the better."`,
          `"Your log will say that you cruised off the coast. Nothing of this goes in any letter you write, nor in the Gazette, ${surname}, whatever comes of it."`),
        question: "What do you ask him?",
        choices: [
          { label: "What becomes of them, if no signal is made on the sixth.",
            reply: paragraphs(`"Then you wait the three nights after, and not one more, and you come away." He looks at the chart, not at you. "In June a boat lay off for five nights for men who never came. Do not do the same. If they are taken, the next people we send will need a ship to send them in."`),
            effects: [meet, { regard: "dauvergne", by: 1 }] },
          { label: `Whether ${lisle?.short ?? "your second lieutenant"} may go ashore with them, to see them off the beach.`,
            reply: paragraphs(`"No. He is to stay in the boat, and the boat is to stay in the water. A King's officer taken on that beach in a blue coat is a prisoner of war. Taken out of it, he is a spy, and so are they." He lets that be understood. "I am told he speaks French like a Breton. Let him do it from the boat."`),
            effects: [meet] },
          { label: "Nothing: you have your orders, and you understand them.",
            reply: paragraphs(`"Good." He folds Sir Edmund's letter. "Then go and fetch your passengers. They will come off to you after dark."`),
            effects: [meet] },
        ] },
    ],
  };
}

/** The passengers come aboard by night: where they berth, the nephew's wish, and what the gunroom is told. */
export function passengers(c: Career): SceneScript {
  const ship = c.ship.name, first = personIn(c, "first-lieutenant"), ashby = first?.short ?? "your first lieutenant";
  const meet: Effect[] = PASSENGERS.map((p) => ({ meet: p }));
  return {
    id: "passengers", place: "Gorey roads, a night in November 1796",
    beats: [
      { title: "They come aboard", lines: paragraphs(
          `A little after ten a boat comes out of the dark without a light and hooks on at the ${ship}'s side. Four people come up it.`,
          `First an old gentleman in a brown coat too large for him, who stops at the gangway to get his breath and thanks the side boy in good English: the Comte de Kerhallec, out of France since 1791. Behind him the coast between Paimpol and Lamballe knew his face for forty years, and may know it still.`,
          `Then his nephew, the chevalier, perhaps five and twenty, who looks at the carronades before he looks at you; he held a lieutenancy in the old army, and lets you know it. Then the Abbé Le Moal, who would not take the oath, small and quiet, who asks where he is to stand and stands there.`,
          `Last a young woman in a fisherman's cloak, Mademoiselle Jeanne Corlay, who has made this crossing twice before. Before she is fairly on deck she asks which side the boat will put off from, and how long the oars will be in the water.`),
        question: "Where do you berth them?",
        choices: [
          { label: "Give the count and Mademoiselle Corlay your own cabin, and the others the gunroom's spare berths.",
            reply: paragraphs(`The count protests, and is glad to be overruled. You sleep in a cot slung in the coach, and the steward's face says what the steward thinks of it.`),
            effects: [...meet, { service: { berth: "cabin" } }, { regard: "kerhallec", by: 1 }] },
          { label: "Put all four in the gunroom, your officers doubling up.",
            reply: paragraphs(`${ashby} gives up his cabin to the count without a word, and the gunroom eats its dinner off its knees for a week. The passengers are kept among the officers, and the lower deck sees little of them.`),
            effects: [...meet, { service: { berth: "gunroom" } }, { regard: "first-lieutenant", by: -1 }] },
          { label: "Sling their hammocks in the cable tier, out of the people's sight.",
            reply: paragraphs(`The count says nothing at all, which is worse than anything he could say. Mademoiselle Corlay says it is drier than the boat she came over in last time. Nobody forward sees them, and the lower deck talks of them the more for it.`),
            effects: [...meet, { service: { berth: "cable-tier" } }, { regard: "kerhallec", by: -1 }] },
        ] },
      { title: "The chevalier", lines: paragraphs(
          `At breakfast the next morning the chevalier asks whether it is true that the ${ship} will be raiding the coast while his uncle is ashore. He would very much like to go with the boats. He has been five years an exile with a sword he has never drawn.`,
          `His uncle looks at his plate. Mademoiselle Corlay looks at you.`),
        question: "What do you tell him?",
        choices: [
          { label: "That he may go in with the boats, under your officer's orders.",
            reply: paragraphs(`He thanks you with real feeling. His uncle says, later and privately, that the boy has never been able to keep a thing to himself in his life, and that he hopes you know what you have promised.`),
            effects: [{ service: { nephew: "promised" } }, { regard: "armand", by: 1 }, { regard: "kerhallec", by: -1 }] },
          { label: "That he goes ashore with his uncle, and nowhere else.",
            reply: paragraphs(`He takes it badly, and stiffly, and does not speak to you again that day. The count thanks you with his eyes.`),
            effects: [{ service: { nephew: "refused" } }, { regard: "armand", by: -1 }, { regard: "kerhallec", by: 1 }] },
          { label: "That you will see.",
            reply: paragraphs(`He takes it for a yes. You can see him take it for a yes.`),
            effects: [{ service: { nephew: "put-off" } }] },
        ] },
      { title: "The gunroom", lines: paragraphs(
          `That evening ${ashby} finds a reason to be alone with you on the quarterdeck. There are four French passengers in the ship, and the gunroom has no notion why; the people forward have a notion, and it is not a good one. He does not ask outright. He waits.`),
        question: "What do you tell him?",
        choices: [
          { label: "Everything: the cove, the night, the signals and what they carry.",
            reply: paragraphs(`He hears it out and says only, "Thank you, sir." From that day the passengers are his charge as much as yours, and the gunroom stops wondering aloud.`),
            effects: [{ service: { told: "all" } }, { regard: "first-lieutenant", by: 1 }] },
          { label: "The cove and the night, and no more.",
            reply: paragraphs(`"Aye aye, sir." It is enough for him to do his duty by, and he knows it is not all.`),
            effects: [{ service: { told: "some" } }] },
          { label: "That they are passengers, and that is all he needs.",
            reply: paragraphs(`"Aye aye, sir." He goes forward. The gunroom goes on wondering, and so does the lower deck.`),
            effects: [{ service: { told: "none" } }, { regard: "first-lieutenant", by: -1 }] },
        ] },
    ],
  };
}

/** The council in the cabin: a Jersey pilot or the master and his chart, and when the boat goes in (T170). */
export function council(c: Career): SceneScript {
  const ship = c.ship.name, master = personIn(c, "master"), penhallow = master?.short ?? "your master";
  const lisle = frenchSpeaker(c)?.short ?? "your second lieutenant";
  const known = acquaintance(c, "dauvergne") ? "Captain d'Auvergne" : "the castle";
  return {
    id: "council", place: `The ${ship}'s cabin, Gorey roads, November 1796`,
    beats: [
      { title: "The pilot", lines: paragraphs(
          `A man comes off from ${known} with a note in his hat: Jean Renouf of Gorey, who has run brandy and letters into the bay of Saint-Brieuc for twenty years and will run them into it again when the war is over. He knows the cove below the cape, the rocks off it that are on no chart, and the hours the customs boat keeps. He will come as pilot, for the voyage, at the King's charge.`,
          `He also likes a glass, and Gorey's taverns know him well.`,
          `${penhallow} hears him out with his hat on his knee. "I know the chart of that bay, sir, and the coasting trade from the Lizard to the Forelands. I'll not pretend to know those rocks. I'll take her in by the lead and the chart, and the chart may be wrong."`),
        question: "Do you take the pilot?",
        choices: [
          { label: "Ship Renouf as pilot.",
            reply: paragraphs(`Renouf's chest comes aboard that evening, and Renouf with it, smelling of the tavern. ${penhallow} shows him the chart. Renouf laughs at it, and borrows a pencil.`),
            effects: [{ service: { pilot: "smuggler" } }, { meet: RENOUF }, { regard: "master", by: -1 }] },
          { label: `Trust ${penhallow}, the chart and the lead.`,
            reply: paragraphs(`${penhallow} says nothing, but he sits up half the night with the chart and the sailing directions, and the boatswain is told to see the leads armed and the lines new marked.`),
            effects: [{ service: { pilot: "master" } }, { regard: "master", by: 1 }] },
        ] },
      { title: "The tide", lines: paragraphs(
          `${penhallow} lays it out on the table. The new moon is the twenty-ninth, and the tides are springs: high water at the cove about six in the evening, then a fall of near forty feet, the beach a quarter of a mile of sand at low water, the streams off the cape running hard, and a boat that touches on a falling tide left high and dry.`,
          `"We could send her in on the flood, sir, near high water, with the last of the dusk on the water: the boat floats all the way to the sand and off again, and they'll see us come. Or we send her in the middle watch, in the full dark, whatever the tide is doing, and the people haul her down to the water after." ${lisle} says the moon is no help to anyone either way: it sets with the sun.`),
        question: "When does the boat go in?",
        choices: [
          { label: "On the flood, near high water, in the last of the dusk.",
            reply: paragraphs(`"Thank you, sir." ${penhallow} looks easier than you have seen him since Plymouth. "Then we'll be off the cove by four, and stand in as the light goes." Word goes over the water to their friends that night: they will show their light from half past five.`),
            effects: [{ service: { hour: "flood" } }, { regard: "master", by: 1 }] },
          { label: "In the middle watch, in the full dark, whatever the tide.",
            reply: paragraphs(`"The dark it is, sir." ${penhallow} rolls up the chart. "Then we'll lie off till eleven, and the boat must be off the beach before the ebb leaves her." Word goes over the water to their friends that night: they will show their light from eleven.`),
            effects: [{ service: { hour: "middle-watch" } }] },
        ] },
      { title: "The run in", lines: paragraphs(
          `On the morning of the twenty-eighth the ${ship} weighs from Gorey roads with four passengers below, borne on her books as supernumeraries for victuals, and stands out to the southward for the bay of Saint-Brieuc.`) },
    ],
  };
}
