/**
 * From the beach to Jersey (docs/design/the-wounded-first.md; the user, 2026-12-30: "This can be poignant in how it is relayed in the story of the men loading the comrades into the boat ahead of themselves"), as a book for the lightbox: what the
 * officer who had the cutter saw upon that beach, which the captain could not see; the ship with those whom she has in her; and the morning, in which he is told that one of them has died ("Yes, one, told plainly"). It is played between the night
 * in the pilot's channel and Gorey (gorey.ts), and is told by what the night left in the log (`at-gorey`, service.ts). What the captain has been told in the night already (present/wounded-words.ts, night-out-words.ts) is not told here again. Nothing
 * that he says here changes anything. The narration follows docs/references/narrator-style-guide.md; everybody in it is invented, and nothing is taken from Patrick O'Brian.
 */
import type { Book, Known, Line, When } from "../lightbox.ts";

const came = (...is: string[]): When => ({ fact: "came", is }), both = (...all: When[]): When => ({ all }), at = (has: Record<string, string>): Known => ({ event: "at-gorey", has }), yes = (fact: string): When => ({ fact, is: "yes" });
const EARLY: When = { fact: "hour", is: "morning" }, LATE: When = { fact: "hour", is: "afternoon" }, SOMEBODY = came("hurt", "some", "all"), SOUND = came("some", "all"), NOBODY = came("none"), LEFT: When = { all: [SOMEBODY, { fact: "leader", is: "ashore" }] }, CROWDED = both(SOMEBODY, yes("crowded")), ROOM = both(SOMEBODY, { not: yes("crowded") });

/** Jersey in sight, with those whom she has brought. */
const MORNING: readonly Line[] = [
  { words: "The sun comes up over the coast of Normandy a little before eight, with Jersey a league ahead.", when: EARLY },
  { words: "At two in the afternoon you have Jersey two leagues ahead, and the sun is already low.", when: LATE },
  { words: "The youngest of the three sisters is sitting against the slide of a carronade with one of the people's jackets round her shoulders, winding into bandages the cloth that the cook has boiled for her. Her eyes are all but shut, and her hands go on without them. {ashby} has not had the decks washed today, which you never knew him leave undone before." },
];

/** What he saw of them who brought none of them off. */
const TREES: readonly Line[] = [{ words: `"There were men under the trees, sir, when we put the four on shore," he says. "There were a great many of them, and I saw that some were being held up by the others. They stood back to let our people go through. One of them came down into the water and held her bow for us while it was done, and then he pushed us off."` }];

export const hurt: Book = {
  id: "hurt", title: "From the beach to Jersey", place: "The {ship}, at sea, the 28th and 29th of November 1796", enter: "Go on deck", leave: "Go on",
  opens: "wounded-deck", with: "second-lieutenant", names: { captain: "Darrow", ship: "Pelican", ashby: "Mr Ashby", cutter: "Mr Lisle", aboard: "a hundred and forty-three" },
  called: { ashby: { post: "first-lieutenant" }, cutter: { event: "at-gorey", fact: "cutter" }, aboard: { event: "at-gorey", fact: "aboard" } },
  gallery: {},
  facts: { came: ["some", "all", "hurt", "none"], hour: ["morning", "afternoon"], crowded: ["yes", "no"], launch: ["no", "yes"], died: ["yes", "no"], fetched: ["yes", "no"], refused: ["no", "yes"], leader: ["aboard", "ashore"] },
  known: {
    came: (["all", "hurt", "none"] as const).map((is) => ({ is, when: at({ came: is }) })), hour: [{ is: "afternoon", when: at({ hour: "afternoon" }) }],
    crowded: [{ is: "no", when: at({ crowded: "no" }) }], launch: [{ is: "yes", when: at({ launch: "yes" }) }], died: [{ is: "no", when: at({ died: "no" }) }], fetched: [{ is: "no", when: at({ fetched: "no" }) }], refused: [{ is: "yes", when: at({ refused: "yes" }) }], leader: [{ is: "ashore", when: at({ leader: "ashore" }) }],
  },
  trials: [
    { words: "With all the hurt and some sound men", facts: { came: "some" } }, { words: "With every one of them, and the launch full astern", facts: { came: "all", launch: "yes" } }, { words: "With the hurt alone, and few of them", facts: { came: "hurt", crowded: "no" } },
    { words: "With nobody", facts: { came: "none", crowded: "no", died: "no" } }, { words: "With nobody, the captain having refused the hurt", facts: { came: "none", crowded: "no", died: "no", refused: "yes" } }, { words: "By day, after a night among the sands", facts: { came: "some", hour: "afternoon" } }, { words: "With the hurt, and the cutter never sent for them", facts: { came: "hurt", fetched: "no" } }, { words: "With some sound men, and M. de Kergoat left ashore", facts: { came: "some", leader: "ashore" } },
  ],
  counts: {}, first: "deck",
  moments: {
    deck: {
      shows: "wounded-deck",
      lines: [
        { words: "By ten o'clock that night the land has been out of sight for an hour, and the {ship} is standing for Jersey under her topsails, because Mr Rennie has asked that she be kept as quiet as she can be.", when: both(EARLY, CROWDED), shows: ["wounded-deck"] },
        { words: "By ten o'clock that night the land has been out of sight for an hour, and the {ship} is standing for Jersey under her topsails, because Mr Rennie has asked that she be kept as quiet as she can be.", when: both(EARLY, ROOM), shows: ["wounded-boat"] },
        { words: "By ten o'clock that night the land has been out of sight for an hour, and the {ship} is standing for Jersey, with nobody in her but her own people.", when: both(EARLY, NOBODY), shows: ["cutting-dark"] },
        { words: "By ten in the forenoon of the 29th the sands are out of sight astern, and the {ship} is standing for Jersey under her topsails, because Mr Rennie has asked that she be kept as quiet as she can be.", when: both(LATE, SOMEBODY), shows: ["council-sails"] },
        { words: "By ten in the forenoon of the 29th the sands are out of sight astern, and the {ship} is standing for Jersey, with nobody in her but her own people.", when: both(LATE, NOBODY), shows: ["council-sails"] },
        { words: "She has {aboard} men in her who are not her own. Mr Rennie has had those who can bear the cold brought up on deck, so that he can come at the others, and they are lying between the guns from the wheel to the forecastle, under blankets and the old main topsail. {ashby} has had to consider which of the ropes he can do without until she is in.", when: CROWDED },
        { words: "Every man of them who could not climb had been got in at the gangway in a chair from the gunroom, slung from a tackle, with one of the people to take the weight of it as it came over the edge of the deck and another to see that nothing touched him where he was hurt; and it had been slow work, because there was only the one chair.", when: both(EARLY, SOMEBODY), shows: ["wounded-side"] },
        // With so many of them more than one boat went in, and he had said that he would go back in the next (wounded-words.ts, `kergoatWords`).
        { words: "M. de Kergoat is somewhere among them. When he had told you how many they were he might have stayed aboard, and you had seen him go down the side again into the empty boat instead, slowly, with both hands on the ropes, while her six men got their oars out and one of them looked up to see that he found the steps.", when: both(EARLY, CROWDED, { not: LEFT }), shows: ["kergoat-down"] },
        { words: "Their own doctor has come up again from below to go round those on the deck, and is on his knees with a man's heel in his two hands, listening to what he says of it. The three sisters are with him. One of them has found a bucket and the water-cask without asking anybody, and the eldest, who has no English, has stopped {ashby} in the middle of an order and made him understand that she must have his lantern.", when: both(EARLY, CROWDED), shows: ["doctor-sisters"] },
        { words: "Those who came off that beach, {aboard} in all, are below, where there was room for them, and the deck is clear.", when: ROOM },
        // Left in France (the user, 2027-01-01), he is in no picture.
        { words: "When M. de Kergoat had told you how many they were he might have stayed aboard, and you had seen him go down the side again into the empty boat instead, slowly, with both hands on the ropes, while her six men got their oars out and one of them looked up to see that he found the steps. He is upon that beach still. Not all of his men have heard of it, and when one of them asks for M. de Kergoat {ashby} leaves it to their doctor to tell him.", when: LEFT },
        { words: "Every hour the launch is hauled up under the stern, and some of the men in her come aboard so stiff that they have to be helped over the rail, and others get up from between the guns and go down into their places. Nobody has ordered them to do it.", when: both(SOUND, yes("launch")) },
        { words: "Presently {cutter} comes aft to report that the cutter is hoisted in. He had her at the beach, and he has not changed his clothes, and there is a wet place on the deck where he is standing. He says that one of her oars is sprung, and that her bottom boards must come out to be scrubbed; and when he has said it he stays where he is.", when: both(EARLY, SOMEBODY) },
        { words: "Presently {cutter} comes aft to report upon the cutter. He had her at the beach, and he has not been to bed since, and the salt has dried white upon his coat as high as the armpits. He says that one of her oars is sprung, and that her bottom boards must come out to be scrubbed; and when he has said it he stays where he is.", when: both(LATE, SOMEBODY) },
        { words: "Presently {cutter} comes aft to report upon the cutter, which he had at the beach. He says that one of her oars is sprung; and when he has said it he stays where he is.", when: NOBODY },
      ],
      says: [{ act: "asks", words: "How did you find it upon the beach?" }, { act: "sends", words: "Very well. Go below, and get some sleep." }],
      next: [{ to: "trees", when: NOBODY }, { to: "saw", when: { fact: "fetched", is: "no" } }, { to: "beach" }],
    },
    beach: {
      shows: "wounded-gunwale",
      lines: [
        { words: `"There was a time when I had room for one more in her, sir," he says. "A man had hold of the bow for us, up to his chest in it, and I told him to get in himself, for he was shaking so that he could hardly hold her. He nodded, and went away up the beach, and I took it that he had gone for his things."` },
        { words: `"He came back with another of them upon his back, and put him in where I had made room. Then he set his shoulder to her with the rest of them, and shoved us off."`, shows: ["wounded-sand"] },
        { words: `"When it came to the turn of the sound men we had to lift them in like the others, for by then they couldn't close their hands," he says. "I've been to look for him, sir. He's under the fore shrouds, asleep."`, when: came("all"), shows: ["wounded-back"] },
        { words: `"When it came to the turn of the sound men we had to lift them in like the others, for by then they couldn't close their hands," he says. "I've looked for him wherever we have put them, sir. He isn't here."`, when: came("some") },
        { words: `"He was in the water yet when we shoved off, sir," he says. "I looked for him."`, when: came("hurt") },
        // The captain saw them himself, from the ship (the user, 2026-12-31: "Seen from the night glass, these are the men left, as the ship pulls away").
        { words: "You had looked for them yourself in the night glass, while the {ship} was getting under way. One lantern was still burning at the edge of the sand, and those for whom there had been no more time were about it, some of them sitting and some holding one another up, and nobody waved or called out; and you kept them in the glass until you could no longer tell their light from the water.", when: both(EARLY, came("some", "hurt")), shows: ["beach-last"] },
        { words: "You had looked for them yourself in the night glass, when the last of the boats was coming off to you. One lantern was still burning at the edge of the sand, and those for whom there had been no more time were about it, some of them sitting and some holding one another up, and nobody waved or called out; and you kept them in the glass until somebody took up the lantern and they went back with it under the trees.", when: both(LATE, came("some", "hurt")), shows: ["beach-last"] },
        { words: "One man among them was upon his feet with a paper in his hand, and you took him for M. de Kergoat.", when: LEFT },
      ],
      says: [{ act: "below", words: "(Send him below, and go down yourself.)", told: "You tell him to go and lie down, and when you have seen him go you follow him below." }],
      next: [{ to: "below" }],
    },
    trees: {
      shows: "wounded-wood",
      // Refused, they were taken back (orders/kergoat-leave.ts): by which boats he does not say.
      lines: [...TREES, { words: `"And when we took them back to it, sir, the sound men came down again for the hurt and carried them up, and not a word was said to any of us," he says. "M. de Kergoat was the last of them, and he took off his hat to the boat."`, when: yes("refused") }],
      // He does not go below himself: there is nobody there (the user, 2026-12-31, T313: "Cut that moment").
      says: [{ act: "stays", words: "(Send him below.)", told: "You tell him to go and lie down, and he goes; and you stay on deck." }],
      next: [{ to: "light" }],
    },
    // The launch and the jolly boat had them all, and the cutter nobody but the four: he saw them as he landed those.
    saw: {
      shows: "wounded-wood",
      lines: TREES,
      says: [{ act: "below", words: "(Send him below, and go down yourself.)", told: "You tell him to go and lie down, and when you have seen him go you follow him below." }],
      next: [{ to: "below" }],
    },
    below: {
      shows: "surgeon-below",
      lines: [
        { words: "Mr Rennie and the doctor are on either side of the same man, under the lantern. Mr Rennie has very little French, and the doctor has no English, and each of them asks in his own language for what he wants, and is given it." },
        { words: "The eldest of the three sisters is going from one man to the next with a tin cup, and has one of the boatswain's mates behind her to carry the can. She has spoken to him twice about the noise that he makes, and he is now in his stockings.", shows: ["sister-cup"] },
        { words: "There are men laid in a row upon the floor of your cabin, and a boy is asleep in your cot. You take your boat-cloak from its hook, and shut the door again as quietly as you can.", when: CROWDED },
      ],
      says: [{ act: "up", words: "(Go on deck again.)", told: "You go on deck again, and stay there." }],
      next: [{ to: "died", when: yes("died") }, { to: "morning" }],
    },
    died: {
      shows: "sister-asleep",
      lines: [
        ...MORNING,
        { words: `Mr Rennie comes up the ladder in his shirt, and looks about for you. "One of them has died, sir," he says. "It was at about two in the morning. He was shot through the body ten days ago, and there was nothing that either of us could do for him but keep him warm."`, when: EARLY },
        { words: `Mr Rennie comes up the ladder in his shirt, and looks about for you. "One of them has died, sir," he says. "It was a little before noon. He was shot through the body ten days ago, and there was nothing that either of us could do for him but keep him warm."`, when: LATE },
      ],
      says: [{ act: "name", words: "What was his name?" }, { act: "kergoat", words: "Does M. de Kergoat know of it?", when: { not: LEFT } }, { act: "whom", words: "Who is to be told of it?", when: LEFT }],
      next: [{ to: "sewn" }],
    },
    sewn: { shows: "sister-asleep", lines: [{ words: "The sailmaker goes below with his needle and a hammock, and comes up again without them, for the eldest of the sisters has taken them from him and is doing it herself. The man is to be carried on shore with the others, and buried there." }] },
    morning: { shows: "sister-asleep", lines: MORNING },
    light: {
      shows: "council-sails",
      lines: [...MORNING.slice(0, 2), { words: "{ashby} has had the straw brought up that was laid along the lower deck for the soldiers, and thrown over the side, and it goes away astern of her in a long yellow line. When that is done he has the decks washed." }],
    },
  },
  acts: {
    asks: { answers: [{ words: "He looks round to see who else can hear him." }] },
    sends: { answers: [{ words: `"Aye aye, sir," he says, and does not go.` }] },
    below: { answers: [{ words: "The ladder is full of men sitting one above another, and they draw in their knees for you to go by.", when: yes("crowded") }, { words: "You can hear Mr Rennie before you are at the foot of the ladder, asking for more light." }] },
    up: { answers: [{ words: "{ashby} has kept a space for you beside the wheel, four paces long, and you walk in it until Jersey is in sight.", when: yes("crowded") }, { words: "You walk the quarterdeck until Jersey is in sight." }] },
    stays: { answers: [{ words: "You walk the quarterdeck until Jersey is in sight." }] },
    name: { with: "surgeon", answers: [{ words: `"Le Goff, sir, by what the doctor tells me," he says. "He was a weaver, from Plouha."`, when: LEFT }, { words: `"Le Goff, sir, by M. de Kergoat's list," he says. "He was a weaver, from Plouha."` }] },
    whom: { with: "surgeon", answers: [{ words: `"There's nobody but their doctor, sir, and he was with him," he says. "M. de Kergoat has the list of them, and he has it upon that beach."` }] },
    kergoat: { with: "surgeon", answers: [{ words: `"He was with him, sir," he says. "He has written the hour against his name."` }] },
  },
  goals: [], ends: [{ id: "over", lines: [] }], after: [{ effect: { service: { jersey: "due" } } }],
};
