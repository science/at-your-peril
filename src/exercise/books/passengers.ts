/**
 * The four passengers come aboard at Gorey (T219; docs/design/the-jersey-scenes.md), as a book for the lightbox. Captain d'Auvergne has given the captain no names (castle.ts), so he sees four
 * strangers by a lantern on the deck, and it is told only what can be seen of them; who they are they tell him themselves, at a cold supper, if he asks. Next morning the nephew asks to stay in
 * the ship and go in with her boats, and that evening the first lieutenant asks what he may tell the gunroom.
 * The narration follows docs/references/narrator-style-guide.md. All of them are invented, and nothing is taken from Patrick O'Brian.
 */
import { PASSENGERS } from "../jersey.ts";
import type { Book, Consequence, When } from "../lightbox.ts";

const meet: Consequence[] = PASSENGERS.map((p) => ({ effect: { meet: p } }));
const berth = (b: "cabin" | "gunroom" | "cable-tier"): Consequence => ({ effect: { service: { berth: b } } });
const nephew = (n: "referred" | "refused" | "promised" | "put-off"): Consequence => ({ effect: { service: { nephew: n } } });
const told = (t: "all" | "some" | "none"): Consequence => ({ effect: { service: { told: t } } });
const regard = (who: string, by: number): Consequence => ({ effect: { regard: who, by } });
/** So many of them asked about themselves; and whether this one has been. */
const asked = (n: number): When => ({ count: "asked", least: n, most: n }), not = (who: string): When => ({ count: who, most: 0 });
const asks = (who: string) => [{ count: who, by: 1 }, { count: "asked", by: 1 }];

export const passengers: Book = {
  id: "passengers", title: "The passengers", place: "The {ship}, Gorey roads, November 1796", enter: "Go on deck", leave: "Go below",
  opens: "gangway-lantern", with: "kerhallec", names: { captain: "Darrow", ship: "Pelican", ashby: "Mr Ashby" }, called: { ashby: { post: "first-lieutenant" } },
  gallery: { supper: ["supper-table", "supper-count"], morning: ["deck-morning", "deck-armand"], evening: ["ashby-evening", "deck-evening"] },
  facts: { night: ["first"] }, trials: [{ words: "As they come aboard", facts: {} }],
  counts: { asked: { from: 0 }, count: { from: 0 }, armand: { from: 0 }, abbe: { from: 0 }, corlay: { from: 0 }, over: { from: 0 }, trust: { from: 0 }, open: { from: 0 } },
  first: "gangway",
  moments: {
    gangway: {
      shows: "gangway-lantern",
      lines: [
        { words: "A little after ten a boat pulls out from the town without a light in her, and answers the sentry's hail in the English of the island. {ashby} has had the lantern set down upon the deck, so that nothing shall be seen of it from the shore, and the four people who come up the side are lit from their shoes to about the waist, and have to be made out above that as well as they can be." },
        { words: "An old gentleman comes first, in a brown coat that was cut for a stouter man, and stands holding by the hammock netting until he has his breath. Then he takes off his hat to the quarterdeck, and thanks the hand who helped him, in very good English.", shows: "gangway-count" },
        { words: "The young man behind him will not be helped. He is five-and-twenty or so, and carries himself like a soldier, and by the time that the rest are out of the boat he has been round the nearest carronade and looked along it.", shows: "gangway-armand" },
        { words: "Next is a small man in black, with a bag that he will not give up to anybody, who asks {ashby} where he will be least in the way.", shows: "gangway-abbe" },
        { words: "The last is a young woman in a fisherman's cloak. She comes up the side as the hands do, by the battens and without looking for them, and turns about at the top to see how the bowman is holding on.", shows: "gangway-corlay" },
        { words: "You have to find a berth for each of them, in a sloop with none to spare, and to keep them in it until the twenty-eighth at the least. Whatever you do with them the whole ship will know of by breakfast." },
      ],
      says: [
        { act: "cabin", words: "You will take my cabin, sir, you and the lady. The gunroom will find room for these gentlemen." },
        { act: "gunroom", words: "The gunroom must make room for all four, {ashby}." },
        { act: "tier", words: "Sling four hammocks in the cable tier, {ashby}, and a screen for the lady. I do not want them seen." },
      ],
      next: [{ to: "supper" }],
    },
    supper: {
      shows: "supper",
      lines: [
        { words: "Your steward has laid a cold supper in the cabin, and at eleven o'clock you sit down to it with {ashby} and the four of them, with the deadlights shipped, so that nobody on shore shall see that you keep late hours.", when: asked(0) },
        { words: `"I am called Kerhallec," says the old gentleman, when the steward has gone out. "This is my nephew, Armand; and Monsieur Le Moal; and Mademoiselle Corlay, who is the only one of us that knows what she is doing."`, when: asked(0), shows: "supper-count" },
        { words: "In a few nights your own people will be in a boat with them, under the French coast. If there is anything about any of the four that may bring trouble upon that boat, you had better learn it now, while there is time to provide for it.", when: asked(0) },
        { words: "The steward comes in with a cheese, and they talk about the weather until he has gone out again.", when: asked(1) },
        { words: "{ashby} fills the glasses, and the old gentleman drinks the King's health, and then, after a moment, his own King's.", when: asked(2) },
        { words: "The ship swings to the tide, and you hear the cable grumble in the hawse. The old gentleman has begun to nod.", when: asked(3) },
        { words: "Seven bells are struck on deck, and the steward puts his head in to see whether he may clear away.", when: asked(4) },
      ],
      says: [
        { act: "asksCount", words: "Are you known upon that coast, sir?", when: not("count") },
        { act: "asksArmand", words: "You have been a soldier, monsieur, I think.", when: not("armand") },
        { act: "asksAbbe", words: "And you, Monsieur Le Moal? Had you a parish there?", when: not("abbe") },
        { act: "asksCorlay", words: "You have been in and out of boats before now, mademoiselle.", when: not("corlay") },
        { act: "goodnight", words: "I will not keep you from your beds. Good night to you all." },
      ],
      next: [{ to: "wish", when: { count: "over", least: 1 } }, { to: "supper" }],
    },
    wish: {
      shows: "morning",
      lines: [
        { words: "In the morning, while the {ship} is getting in her water, the nephew comes up to you on the quarterdeck, with his uncle a little way behind him. He has heard that when his party has been put on shore you are to go along the coast for a week, and land men by night against the batteries and the signal posts." },
        { words: `"I ask you to leave me out of your boat, Captain," he says. "Let the others go to their friends. I would stay in this ship, and go in with your people when they land to fight. I am a soldier, and I speak the language, and all that I am to do for my uncle is to carry his bag."`, shows: "deck-armand" },
        { words: "The old gentleman has heard every word of it, and looks at you. Captain d'Auvergne told you that he has the direction of the party; and your orders are to land all four.", shows: "deck-count" },
      ],
      says: [
        { act: "refers", words: "My orders are to land your whole party, monsieur, and your uncle has the direction of it. If he would have you stay with me instead, he must tell me so himself; and then you would be under the Articles of War, and under my officers, like any other man in the ship." },
        { act: "refuses", words: "You will go on shore with your uncle, monsieur, and I will hear no more about it." },
        { act: "promises", words: "I could use you. There is a place for you in the boats, under my officers." },
        { act: "putsOff", words: "We shall see, monsieur, when the time comes." },
      ],
      next: [{ to: "gunroom" }],
    },
    gunroom: {
      shows: "evening",
      lines: [
        { words: "That evening {ashby} waits until the quarterdeck is clear, and comes over to your side of it." },
        { words: `"The gunroom has been asking me who they are, sir," he says, "and so has the boatswain. He tells me that half the people have them down for spies, and the other half believe that you are running a cargo on your own account. I said that I had no orders to know. I should be glad to have something to tell them."` },
      ],
      says: [
        { act: "tellsAll", words: "(Tell him all of it.)", told: "You tell him all of it: the cove, the three nights, the signals, the week along the coast, and what they carry." },
        { act: "tellsSome", words: "(Tell him the place and the night, and that there is more which you may not tell him.)", told: "You tell him the place and the night, and that there is more which you may not tell him." },
        { act: "tellsNone", words: "They are passengers, {ashby}, and nobody need know more than that." },
      ],
      next: [{ to: "end" }],
    },
    end: { shows: "evening", lines: [{ words: "The boats are hoisted in, and the lights in the town go out one after another." }] },
  },
  acts: {
    cabin: { answers: [{ words: "The old gentleman protests for as long as politeness requires of him, and looks thankful when he has done. You will sleep in a cot slung outside your own door; and your steward, who has the moving of your things, lets it be heard that he has served with captains who kept their cabins.", shows: "gangway-count" }], effects: [...meet, berth("cabin"), regard("kerhallec", 1)] },
    gunroom: { answers: [{ words: "{ashby} gives up his cabin to the old gentleman, and the others shift as they can, and until these people are landed the gunroom will eat its dinner off its knees. But the lower deck will see little of them.", shows: "gangway-lantern" }], effects: [...meet, berth("gunroom"), regard("first-lieutenant", -1)] },
    tier: { answers: [{ words: "The old gentleman says that he is obliged to you, as one says it to a landlord. The young woman says that it is drier than the last boat she came over in. Nobody will see them down there; and the people, who can see nothing, will talk of nothing else.", shows: "gangway-count" }], effects: [...meet, berth("cable-tier"), regard("kerhallec", -1)] },
    asksCount: { answers: [{ words: `"I lived upon it until the year 1791, Captain. Between Paimpol and Lamballe there may be five hundred people who would know me if they met me in the road, and I believe that four hundred and ninety of them would be glad to." He helps himself to some more of the ham. "Mademoiselle Corlay would like me to think more about the other ten."`, shows: "supper-count" }], changes: asks("count") },
    asksArmand: { answers: [{ words: `"I was a lieutenant in the regiment of Penthièvre, at nineteen," says the nephew, "and for one year. After that there was no regiment. I have been five years in Jersey, Captain, teaching the sons of attorneys to fence."`, shows: "supper-armand" }], changes: asks("armand") },
    asksAbbe: { answers: [{ words: `"I had one, for eleven years," says Monsieur Le Moal. "Then they desired me to take an oath, and I could not take it, and there is another man there now. They write to me that he is a good man, and has mended the roof." He has his bag between his feet, and when he moves them it chinks; and you know where the gold is.`, shows: "supper-abbe" }], changes: asks("abbe") },
    asksCorlay: { answers: [{ words: `"I have been over twice, monsieur, and back twice." She has been wanting to be asked. "Which side of the ship will your boat put off from? And will the oars be wrapped? The last time they were not, and we heard them ourselves, from the farm. And when we are on the sand, let the officer wait until I show him my hand. The last one did not wait."`, shows: "supper-corlay" }], changes: asks("corlay"), effects: [regard("corlay", 1)] },
    goodnight: { answers: [{ words: "They get up, and the old gentleman thanks you for the supper; and Mademoiselle Corlay asks {ashby} to show her the boat by daylight.", shows: "supper-table" }], changes: [{ count: "over", by: 1 }] },
    refers: { answers: [{ words: `The nephew turns to his uncle. "You hear the Captain, Armand," says the old gentleman. "There is a man at Lamballe who served with your father, and who will not open his door to me at night unless he hears your voice. You will come with me." He thanks you for having put it to him; and the young man, when he has got over it, says that he would have liked to serve under you.`, shows: "deck-count" }], changes: [{ count: "trust", by: 1 }], effects: [nephew("referred"), regard("kerhallec", 1)] },
    refuses: { answers: [{ words: "He turns red, and bows, and does not speak to you again that day. His uncle does, at dinner, about partridges, and fills your glass himself.", shows: "deck-armand" }], effects: [nephew("refused"), regard("armand", -1), regard("kerhallec", 1)] },
    promises: { answers: [{ words: `The young man thanks you with all his heart, and the old gentleman waits until he has done. "You are very good, Captain," he says. "But my nephew is mine to dispose of, and he lands with me." You have made the young man a present of what belonged to his uncle, and you will have to meet the two of them at dinner.`, shows: "deck-count" }], effects: [nephew("promised"), regard("armand", 1), regard("kerhallec", -1)] },
    putsOff: { answers: [{ words: "He takes it for a yes, and goes forward to look at the boats. His uncle says nothing to you; but that night you hear him through the bulkhead, telling the young man in French that he will land with the rest.", shows: "deck-armand" }], effects: [nephew("put-off")] },
    tellsAll: { with: "first-lieutenant", answers: [{ words: `"Thank you, sir," he says, and considers it for a turn or two of the deck. "Then I should like to choose the boat's crew tonight, and see the oars muffled myself."` }], changes: [{ count: "open", by: 1 }], effects: [told("all"), regard("first-lieutenant", 1)] },
    tellsSome: { with: "first-lieutenant", answers: [{ words: `"Aye aye, sir. That will do for the gunroom," he says; "and I will think of something for the boatswain."` }], effects: [told("some")] },
    tellsNone: { with: "first-lieutenant", answers: [{ words: `"Aye aye, sir," he says, and goes forward to tell the boatswain that he knows nothing; which the boatswain, who has sailed with him for two years, will not believe.` }], effects: [told("none"), regard("first-lieutenant", -1)] },
  },
  goals: [
    { id: "corlay", words: "To know how the boat may go wrong.", when: { count: "corlay", least: 1 } }, { id: "uncle", words: "The old gentleman's trust.", when: { count: "trust", least: 1 } },
    { id: "ashby", words: "A first lieutenant who knows what he is about.", when: { count: "open", least: 1 } },
  ],
  ends: [{ id: "aboard", lines: [] }], after: [],
};
