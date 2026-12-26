/**
 * The council at the chart, in the cabin, before she sails from Gorey (T219; docs/design/the-jersey-scenes.md), as a book for the lightbox: the pilot come aboard, or the master and his chart alone; and
 * the tide, laid out as the master of a King's ship would have it. The hours of high and low water are certain, and in every book; what a stranger does not know is how fast the water leaves that
 * beach, which Renouf does (the user, 2026-12-25). His figures are the cove's own (src/coast/fixture-bay.ts, the 29th of November): 22 m of beach dry in the first hour of the ebb, 190 m in three
 * hours, 408 m and 8.2 m of water less at midnight. Penhallow and Renouf are invented.
 */
import { RENOUF } from "../jersey.ts";
import type { Book, Consequence, When } from "../lightbox.ts";

const pilot = (is: string): When => ({ fact: "pilot", is }), has: When = { count: "aboard", least: 1 }, hasNot: When = { count: "aboard", most: 0 };
const regard = (who: string, by: number): Consequence => ({ effect: { regard: who, by } }), meet: Consequence = { effect: { meet: RENOUF } };
const hour = (h: "flood" | "middle-watch"): Consequence => ({ effect: { service: { hour: h } } }), ships = (p: "smuggler" | "master"): Consequence => ({ effect: { service: { pilot: p } } });

export const council: Book = {
  id: "council", title: "The chart", place: "The {ship}'s cabin, Gorey roads, November 1796", enter: "Go down to the cabin", leave: "Go on deck",
  opens: "council-table", with: "master", names: { captain: "Darrow", ship: "Pelican", master: "Mr Penhallow" }, called: { master: { post: "master" } },
  gallery: { master: ["council-master", "council-table"], pilot: ["council-renouf", "council-both"], chart: ["council-chart", "council-table"] },
  /** `unsettled`: a career that was at Jersey before a pilot could be asked for there. */
  facts: { pilot: ["unsettled", "aboard", "declined"] },
  known: { pilot: [{ is: "aboard", when: { service: "pilot", is: "smuggler" } }, { is: "declined", when: { service: "pilot", is: "master" } }] },
  trials: [{ words: "With a pilot", facts: { pilot: "aboard" } }, { words: "Without a pilot", facts: { pilot: "declined" } }, { words: "With a pilot offered", facts: { pilot: "unsettled" } }],
  counts: { aboard: { from: [{ is: 1, when: pilot("aboard") }, { is: 0 }] }, agreed: { from: 0 }, evening: { from: 0 } },
  first: "chart",
  moments: {
    chart: {
      shows: "council-table",
      lines: [
        { words: "Jean Renouf comes aboard at noon, sober, in the boat that brings off the last of the water. He is a broad, slow man of fifty, with a gold ring in one ear, and looks about him in the cabin as if somebody had asked him to make an offer for it.", when: pilot("aboard"), shows: "council-renouf" },
        { words: `{master} has the chart out upon your table. Renouf studies it for some time, and asks who drew it. "A Frenchman," says {master}. "He never landed anything there," says Renouf, and asks for a pencil; and he puts in the rocks that it wants, and rubs out one that is not there, while {master}, who keeps that chart as other men keep a prayer book, stands by and watches him do it.`, when: pilot("aboard"), shows: "council-both" },
        { words: "They will both be on your quarterdeck when you stand in, in the dark, and somebody must know beforehand which of them is to be listened to.", when: pilot("aboard") },
        { words: `{master} has had the chart out upon your table since breakfast, with the sailing directions open on the top of it. "I know this chart, sir," he says, "and I know the coasting trade from the Lizard to the Forelands; but I have never been in that bay, and I will not tell you that I have. I can take her in by the lead and the chart, if we go slowly, and if the chart is right."`, when: pilot("declined"), shows: "council-master" },
        { words: `While {master} is laying out the chart a man comes off from the castle, with a note in his hat. "This is Renouf," writes Captain d'Auvergne, "who has run brandy into that bay for twenty years, and knows the rocks that are not on your chart. He is yours for the voyage, if you want him."`, when: pilot("unsettled"), shows: "council-renouf" },
        { words: `"I have never been in there, sir," says {master}, "and I will not tell you that I have. I can take her in by the lead and the chart, if the chart is right."`, when: pilot("unsettled"), shows: "council-master" },
      ],
      says: [
        { act: "shares", words: "Renouf will tell us where we are, {master}, and you will keep the lead going, and tell me if it does not agree with him.", when: pilot("aboard") },
        { act: "masterFirst", words: "{master} has the ship, Renouf. You will tell him what you know, and he will judge of it.", when: pilot("aboard") },
        { act: "pilotFirst", words: "Renouf has been taking cargoes in there for twenty years, {master}. Give him the chart.", when: pilot("aboard") },
        { act: "trusts", words: "I had rather have you and the lead than a stranger, {master}.", when: pilot("declined") }, { act: "slowly", words: "Then we will go slowly, and believe the lead before the chart.", when: pilot("declined") },
        { act: "ships", words: "I am glad of you, Renouf. Bring your chest aboard.", when: pilot("unsettled") }, { act: "sendsBack", words: "Give Captain d'Auvergne my thanks. We will go in by the lead and the chart.", when: pilot("unsettled") },
      ],
      next: [{ to: "tide" }],
    },
    tide: {
      shows: "chart",
      lines: [
        { words: `"Now for the tide, sir," says {master}. "The moon changes on the twenty-ninth, and at the change it is high water all along that coast at six o'clock, morning and evening, and low water at midnight. On our three nights it will not be half an hour out, and that much I can swear to, for it is in every book there is."` },
        { words: `"So the time for the boat is the evening. It will be dark before six. She goes in on the last of the flood, and floats up to the dry sand; she has slack water to land them in, and the first of the ebb to help her off. I would have her away from that beach by seven o'clock."`, shows: "council-master" },
        { words: `"Be off by seven, and you lose twelve fathoms of beach, which is nothing," says Renouf. "By nine it is a hundred. At midnight there is near a quarter of a mile of wet sand, as flat as this table, and seven-and-twenty feet less water than you came in with. The stream you need not think about. It runs outside, off the cape, and there is none in the cove."`, when: has, shows: "council-renouf" },
        { words: `"What I cannot tell you is how fast the water leaves it," he says. "They speak of five-and-twenty feet of tide in that bay, and of thirty, and I do not know how that sand lies, nor what the stream does about the cape. If the boat is late, sir, I cannot say how far they would have to carry her."`, when: hasNot },
        { words: `"There is another way, and I do not like it so well. We might let the evening go by, and send her in at one in the morning, on the first of the new flood. She cannot be left dry upon a making tide, and there will be nobody awake. But they would have all that sand to cross with the gold, and she must pull out again with the flood against her."`, shows: "council-chart" },
      ],
      says: [{ act: "evening", words: "The evening, then: in by six, and off by seven." }, { act: "night", words: "One in the morning. I had rather have the whole coast asleep." }],
      next: [{ to: "sails" }],
    },
    sails: {
      shows: "council-sails",
      lines: [{ words: "On the morning of the twenty-eighth the {ship} weighs from Gorey roads, with four passengers on her books as supernumeraries for victuals only, and stands away to the southward for the bay of Saint-Brieuc." }],
    },
  },
  acts: {
    shares: { answers: [{ words: `"That is fair, sir," says {master}, who had expected worse; and Renouf gives him back the pencil.`, shows: "council-both" }], changes: [{ count: "agreed", by: 1 }], effects: [meet] },
    masterFirst: { answers: [{ words: `"Aye aye, sir," says {master}, and takes the chart round to his own side of the table. Renouf says that it is the same rocks, whoever has the ship.`, shows: "council-both" }], effects: [meet, regard("master", 1), regard("renouf", -1)] },
    pilotFirst: { answers: [{ words: "Renouf draws it across to him. {master} says that he will be wanted on deck, to see to the leads, and goes there.", shows: "council-renouf" }], effects: [meet, regard("master", -1), regard("renouf", 1)] },
    trusts: { answers: [{ words: "He says nothing to that, but he sits up half the night with the chart and the directions, and the boatswain is told to have the leads armed and the lines new marked.", shows: "council-master" }], effects: [regard("master", 1)] },
    slowly: { answers: [{ words: `"I should wish it, sir," he says. "Five knots, and a man in each chains."`, shows: "council-master" }], changes: [{ count: "agreed", by: 1 }] },
    ships: { answers: [{ words: "Renouf's chest is alongside already, in the boat that brought him. He looks at the chart, and asks {master} for a pencil.", shows: "council-both" }], changes: [{ count: "aboard", by: 1 }, { count: "agreed", by: 1 }], effects: [ships("smuggler"), meet] },
    sendsBack: { answers: [{ words: "Renouf puts on his hat, and says that he hopes to see you again. {master} is obliged to you, and goes to look at his leads.", shows: "council-master" }], effects: [ships("master"), regard("master", 1)] },
    evening: { answers: [{ words: `"Thank you, sir," says {master}. "Then we will keep our offing until four, and stand in as the light goes."`, shows: "council-chart" }], changes: [{ count: "evening", by: 1 }], effects: [hour("flood"), regard("master", 1)] },
    night: { answers: [{ words: `"One o'clock it is, sir," says {master}, and rolls up the chart. "We will lie off until eleven, and go in with the young flood. The people had better sleep in the afternoon."`, shows: "council-chart" }], effects: [hour("middle-watch")] },
  },
  goals: [{ id: "agreed", words: "Everybody at the table of one mind.", when: { count: "agreed", least: 1 } }, { id: "tide", words: "The best of the tide.", when: { count: "evening", least: 1 } }],
  ends: [{ id: "sails", lines: [] }], after: [],
};
