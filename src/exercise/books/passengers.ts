/**
 * The four passengers come aboard at Gorey (T219; docs/design/the-jersey-scenes.md), as a book for the lightbox. Captain d'Auvergne has given the captain no names (castle.ts), so he sees four
 * strangers by a lantern on the deck, and it is told only what can be seen of them; who they are they tell him themselves, at a cold supper, if he asks. Next morning the nephew asks to stay in
 * the ship and go in with her boats, and is answered in the captain's own words if he has any (T219); and that evening the first lieutenant asks what he may tell the gunroom.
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

/** Which landing night the career has (docs/design/the-night-joined.md, J3): with the channel, a hundred and twenty men are to be brought off as well. */
const COVE: When = { fact: "landing", is: "cove" }, CHANNEL: When = { fact: "landing", is: "channel" };
const ASHBY: When = { fact: "mate", is: "ashby" }, WAITS = "That evening {ashby} waits until the quarterdeck is clear, and comes over to your side of it.";

export const passengers: Book = {
  id: "passengers", title: "The passengers", place: "The {ship}, Gorey roads, November 1796", enter: "Go on deck", leave: "Go below",
  opens: "gangway-lantern", with: "kerhallec", names: { captain: "Darrow", ship: "Pelican", ashby: "Mr Ashby" }, called: { ashby: { post: "first-lieutenant" } },
  cast: { post: "first-lieutenant", painted: "Mr Ashby", as: { "Mr Lisle": { "gangway-lantern": "gangway-lantern-lisle", "supper-table": "supper-table-lisle" } }, else: { "gangway-lantern": "gangway-count", "supper-table": "supper-count" } },
  gallery: { supper: ["supper-table", "supper-count"], morning: ["deck-morning", "deck-armand"], evening: ["ashby-evening", "deck-evening"] },
  facts: { night: ["first"], mate: ["ashby", "new"], landing: ["cove", "channel"] }, known: { landing: [{ is: "channel", when: { service: "channel", is: "true" } }], mate: [{ is: "new", when: { post: "first-lieutenant", not: "Mr Ashby" } }] }, trials: [{ words: "As they come aboard", facts: {} }, { words: "With another man in Mr Ashby's place", facts: { mate: "new" } }, { words: "Before the pilot's channel", facts: { mate: "new", landing: "channel" } }],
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
        { words: `"I am called Kerhallec," says the old gentleman, when the steward has gone out. "This is my nephew, Armand; and Monsieur Le Moal; and Mademoiselle Corlay, who will have the charge of us in the boat."`, when: asked(0), shows: "supper-count" },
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
        { words: `"I ask you to leave me out of your boat, Captain," he says. "Let the others go to their friends. I would stay in this ship, and go in with your people when they land to fight. I am a soldier, and I speak the language, and all that I am to do for my uncle is to carry his bag."`, shows: "deck-armand", when: COVE },
        { words: `"I ask you to leave me out of your boat, Captain," he says. "There are a hundred and twenty men of my own country coming into this ship, to fight along that coast, and I am to go the other way with my uncle's bag. I am a soldier, and I speak to them in their own tongue, and they would follow me."`, shows: "deck-armand", when: CHANNEL },
        { words: "The old gentleman has heard every word of it, and looks at you. Captain d'Auvergne told you that he has the direction of the party; and your orders are to land all four.", shows: "deck-count" },
      ],
      says: [
        { act: "refers", words: "My orders are to land your whole party, monsieur, and your uncle has the direction of it. If he would have you stay with me instead, he must tell me so himself; and then you would be under the Articles of War, and under my officers, like any other man in the ship." },
        { act: "refuses", words: "You will go on shore with your uncle, monsieur, and I will hear no more about it." },
        { act: "promises", words: "I could use you. There is a place for you in the boats, under my officers." },
        { act: "putsOff", words: "We shall see, monsieur, when the time comes." },
      ],
      own: {
        matter: "Captain {captain}, of the King's sloop {ship}, has orders to land four French passengers on the coast of Brittany by night. The old Comte de Kerhallec has the direction of the party. His nephew Armand, a young man who was a soldier, asks to be left in the ship instead, and to fight with her boats.",
        means: [
          { act: "refers", meant: "Leaving it to the uncle, or to the orders: they are to land them all, the uncle directs the party and must say if he wishes otherwise, or asking the uncle what he says.", check: { words: `"You leave it to me, Captain?" says the old gentleman.`, shows: "deck-count" } },
          { act: "refuses", meant: "A plain no: he is not to stay in the ship, and must go on shore with the others.", check: { words: `"Then it is no, monsieur?" says the young man.`, shows: "deck-armand" } },
          { act: "promises", meant: "A plain yes: he may stay in the ship, and fight with her people.", check: { words: `"Then I may stay, monsieur?" says the young man.`, shows: "deck-armand" } },
          { act: "putsOff", meant: "Neither yes nor no for the present: he will think about it, or decide later.", check: { words: `"You will tell me later, monsieur?" says the young man.`, shows: "deck-armand" } },
          { act: "afterwards", meant: "He must land with the others now, but may come with the ship or fight in her boats afterwards, when that is done.", check: { words: `"When I come back, monsieur?" says the young man. "Is that what you say?"`, shows: "deck-armand" } },
          { act: "asksWhy", meant: "Asking the young man something about himself: why he wants it, what he can do, whether he has fought, or whether he is afraid." },
          { act: "warns", meant: "Telling him what it would be like, without saying yes or no: the danger, the hard life, the discipline, that he would be under orders like the others." },
          { act: "insults", meant: "Insulting, mocking or threatening him or his uncle." },
        ],
        unsure: [
          { words: `The young man looks at his uncle, and at you. "Forgive me, Captain," he says. "I have my English from schoolboys. May I stay?"`, shows: "deck-armand" },
          { words: `"He asks whether he is to stay in your ship, Captain," says the old gentleman, very civilly, as if it were the English that was at fault.`, shows: "deck-count" },
        ],
        beside: [
          { words: `He hears you out, for he has been well brought up. "Yes, monsieur," he says. "And may I stay?"`, shows: "deck-armand" },
          { words: `"That is very true," says the old gentleman, "and my nephew is still waiting for his answer."`, shows: "deck-count" },
        ],
      },
      next: [{ to: "gunroom" }],
    },
    gunroom: {
      shows: "deck-evening",
      lines: [
        { words: WAITS, when: ASHBY, shows: "evening" }, { words: WAITS, when: { not: ASHBY } },
        { words: `"The gunroom has been asking me who they are, sir," he says, "and so has the boatswain. He tells me that half the people have them down for spies, and the other half believe that you are running a cargo on your own account. I said that I had no orders to know. I should be glad to have something to tell them."` },
      ],
      says: [
        { act: "tellsAll", words: "(Tell him all of it.)", told: "You tell him all of it: the cove, the three nights, the signals, the week along the coast, and what they carry.", when: COVE },
        { act: "tellsAll", words: "(Tell him all of it.)", told: "You tell him all of it: the channel, the one night that there is for it, the men who are to be fetched, the week along the coast, and what the four of them carry.", when: CHANNEL },
        { act: "tellsSome", words: "(Tell him the place and the night, and that there is more which you may not tell him.)", told: "You tell him the place and the night, and that there is more which you may not tell him." },
        { act: "passesOn", words: "(Tell him the place and the night, and what Mademoiselle Corlay says of the last boat.)", told: "You tell him the place and the night, and what Mademoiselle Corlay says went wrong with the last boat.", when: { count: "corlay", least: 1 } },
        { act: "tellsNone", words: "They are passengers, {ashby}, and nobody need know more than that." },
      ],
      next: [{ to: "end" }],
    },
    end: { shows: "deck-evening", lines: [{ words: "{ashby} goes forward with a slate, to find out where a hundred and twenty men are to be put, in a sloop where her own people have fourteen inches to a hammock, and you hear him in talk with the carpenter about the cable tier until past ten.", when: { all: [CHANNEL, { count: "open", least: 1 }] } }, { words: "The boats are hoisted in, and the lights in the town go out one after another." }] },
  },
  acts: {
    cabin: { answers: [{ words: "The old gentleman protests for as long as politeness requires of him, and then thanks you. You will sleep in a cot slung outside your own door; and your steward, who has the moving of your things, lets it be heard that he has served with captains who kept their cabins. The young woman says nothing until the others have gone in, and then asks you whether many of your people will know which cabin it is.", shows: "gangway-count" }], effects: [...meet, berth("cabin"), regard("kerhallec", 1), regard("corlay", -1)] },
    gunroom: { answers: [{ words: "{ashby} gives up his cabin to the old gentleman, and the others shift as they can, and until these people are landed the gunroom will eat its dinner off its knees. The young man is very well pleased with his company, and by midnight he has been told about the convoy twice.", shows: "gangway-lantern" }], effects: [...meet, berth("gunroom"), regard("first-lieutenant", -1), regard("armand", 1)] },
    tier: { answers: [{ words: "The old gentleman says that he is obliged to you, as one says it to a landlord. The young woman says that it is drier than the last boat she came over in. Nobody will see them down there, though it will not keep the people from talking.", shows: "gangway-count" }], effects: [...meet, berth("cable-tier"), regard("kerhallec", -1), regard("corlay", 1)] },
    asksCount: { answers: [{ words: `"I lived upon it until the year 1791, Captain. Between Paimpol and Lamballe there may be five hundred people who would know me if they met me in the road, and I believe that four hundred and ninety of them would be glad to." He helps himself to some more of the ham. "Mademoiselle Corlay would like me to think more about the other ten."`, shows: "supper-count" }], changes: asks("count") },
    asksArmand: { answers: [{ words: `"I was a lieutenant in the regiment of Penthièvre, at nineteen," says the nephew, "for one year, until they broke the regiment. Since then I have been five years in Jersey, Captain, and I have taught fencing." He has coloured up, and does not say any more.`, shows: "supper-armand" }], changes: asks("armand") },
    asksAbbe: { answers: [{ words: `"I had one, for eleven years," says Monsieur Le Moal. "Then they desired me to take an oath, and I could not take it, and there is another man there now. They write to me that he is a good man, and has mended the roof." He has his bag between his feet, and when he moves them it chinks.`, shows: "supper-abbe" }], changes: asks("abbe") },
    asksCorlay: { answers: [{ words: `"I have been over twice, monsieur, and back twice." She has been wanting to be asked. "Which side of the ship will your boat put off from? And will the oars be wrapped? The last time they were not, and we heard them ourselves, from the farm. And when we are on the sand, let the officer wait until I show him my hand. The last one did not wait."`, shows: "supper-corlay" }], changes: asks("corlay"), effects: [regard("corlay", 1)] },
    goodnight: { answers: [{ words: "They get up, and the old gentleman thanks you for the supper; and Mademoiselle Corlay asks {ashby} to show her the boat by daylight. When they have gone {ashby} tells you that the men who rowed them off from the town had another name for each of them. The old gentleman was Monsieur le Comte, and his nephew the chevalier, and the small man in black Monsieur l'Abbé, and since nobody had asked those men to keep it to themselves the whole ship has it by now.", shows: "supper-table" }], changes: [{ count: "over", by: 1 }] },
    refers: { answers: [{ words: `The nephew turns to his uncle. "You hear the Captain, Armand," says the old gentleman. "There is a man at Lamballe who served with your father, and who will not open his door to me at night unless he hears your voice. You will come with me." He thanks you for having put it to him; and the young man, when he has got over it, says that he would have liked to serve under you.`, shows: "deck-count" }], changes: [{ count: "trust", by: 1 }], effects: [nephew("referred"), regard("kerhallec", 1)] },
    refuses: { answers: [{ words: "He turns red, and bows, and does not speak to you again that day. His uncle does, at dinner, about partridges, and fills your glass himself.", shows: "deck-armand" }], effects: [nephew("refused"), regard("armand", -1), regard("kerhallec", 1)] },
    promises: { answers: [{ words: `The young man thanks you with all his heart, and the old gentleman waits until he has done. "You are very good, Captain," he says. "But I have the direction of this party, and my nephew lands with me."`, shows: "deck-count" }], effects: [nephew("promised"), regard("armand", 1), regard("kerhallec", -1)] },
    putsOff: { answers: [{ words: "He takes it for a yes, and goes forward to look at the boats. His uncle says nothing to you; but before dinner you hear him by the taffrail, telling the young man in French that he will land with the rest.", shows: "deck-armand" }], effects: [nephew("put-off")] },
    afterwards: { answers: [{ words: `He looks at his uncle, who has begun to smile. "It is a bargain, Armand," says the old gentleman. "You will take me to Lamballe, and bring me back; and then the Captain may see what he can do with you." The young man bows to you, and goes away counting upon his fingers, and you judge that he has got as far as the sixth of December.`, shows: "deck-count" }], changes: [{ count: "trust", by: 1 }], effects: [nephew("put-off"), regard("armand", 1)] },
    asksWhy: { stays: true, answers: [{ words: `"Because I was a soldier for one year, monsieur," he says, "and a fencing master for five; and because my father was killed at Quiberon, and I was in Jersey that day, with a boy who could not keep his wrist up." The old gentleman looks at the sea.`, shows: "deck-armand" }], again: { words: `"I have told you, monsieur," he says. "I do not think that I can say it any better in English."`, shows: "deck-armand" } },
    warns: { stays: true, answers: [{ words: `"I do not ask to be comfortable, monsieur," he says. "I was a soldier, and I can do what I am told to do. May I stay?"`, shows: "deck-armand" }], again: { words: `"Yes, monsieur," he says. "I have understood. May I stay?"`, shows: "deck-armand" } },
    insults: { stays: true, answers: [{ words: `The young man goes quite white, and his hand goes to his side, where he had a sword when he came aboard. "Armand," says the old gentleman; and then, to you, "We are your guests, Captain, and shall not forget it. My nephew asked you a question."`, shows: "deck-count" }], again: { words: `Neither of them says anything. The hands at the water casks have stopped to listen.`, shows: "deck-count" }, effects: [regard("armand", -1), regard("kerhallec", -1)] },
    tellsAll: { with: "first-lieutenant", answers: [{ words: `"Thank you, sir," he says. "Then I should like to choose the boat's crew tonight, and see the oars muffled myself." When you go below he has posted a marine outside the abbé's door, and the whole ship can see by it that the little priest has something to guard.` }], changes: [{ count: "open", by: 1 }], effects: [told("all"), regard("first-lieutenant", 1), regard("le-moal", -1)] },
    passesOn: { with: "first-lieutenant", answers: [{ words: `"She heard the oars from the farm?" he says. "Then I will muffle them myself, sir; and I had better take a turn in the boat with her, by daylight, and learn what it is that she does with her hand."` }], changes: [{ count: "open", by: 1 }], effects: [told("some"), regard("first-lieutenant", 1)] },
    tellsSome: { with: "first-lieutenant", answers: [{ words: `"Aye aye, sir. That will do for the gunroom," he says; "and I will think of something for the boatswain."` }], effects: [told("some")] },
    tellsNone: { with: "first-lieutenant", answers: [{ words: `"Aye aye, sir," he says, and goes forward to tell the boatswain that he knows nothing; which the boatswain, who has sailed with him for two years, will not believe. The abbé, who was behind the mizzen mast with his breviary, takes off his hat to you as he goes below.`, when: ASHBY }, { words: `"Aye aye, sir," he says, and goes forward to tell the boatswain that he knows nothing; which the boatswain will not believe. The abbé, who was behind the mizzen mast with his breviary, takes off his hat to you as he goes below.` }], effects: [told("none"), regard("first-lieutenant", -1), regard("le-moal", 1)] },
  },
  goals: [
    { id: "corlay", words: "To know how the boat may go wrong.", when: { count: "corlay", least: 1 } }, { id: "uncle", words: "The old gentleman's trust.", when: { count: "trust", least: 1 } },
    { id: "ashby", words: "A first lieutenant who knows what he is about.", when: { count: "open", least: 1 } },
  ],
  ends: [{ id: "aboard", lines: [] }], after: [],
};
