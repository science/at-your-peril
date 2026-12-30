/**
 * The council at the chart, in the cabin, before she sails from Gorey (T219; docs/design/the-jersey-scenes.md), as a book for the lightbox: the pilot come aboard, or the master and his chart alone; and
 * the tide, laid out as the master of a King's ship would have it. The hours of high and low water are certain, and in every book; what a stranger does not know is how fast the water leaves that
 * beach, which Renouf does (the user, 2026-12-25). His figures are the cove's own (src/coast/fixture-bay.ts, the 29th of November): 22 m of beach dry in the first hour of the ebb, 190 m in three
 * hours, 408 m and 8.2 m of water less at midnight; the stream outside it runs a knot and a half along the shore, east on the flood and west on the ebb from about seven that evening, and is in no book
 * (FIXTURE_STREAMS, T224). Renouf asks for his money beforehand, and that and the hour may be answered in the captain's own words (T219). Penhallow and Renouf are invented.
 */
import { RENOUF } from "../jersey.ts";
import type { Book, Consequence, Known, When } from "../lightbox.ts";

const pilot = (is: string): When => ({ fact: "pilot", is }), has: When = { count: "aboard", least: 1 }, hasNot: When = { count: "aboard", most: 0 };
/** Which landing night the career has: the older cove, or the pilot's channel (docs/design/the-night-joined.md, J3), for which Renouf is always aboard. */
const COVE: When = { fact: "night", is: "cove" }, CHANNEL: When = { fact: "night", is: "channel" }, all = (...w: When[]): When => ({ all: w });
const regard = (who: string, by: number): Consequence => ({ effect: { regard: who, by } }), meet: Consequence = { effect: { meet: RENOUF } };
const hour = (h: "flood" | "middle-watch"): Consequence => ({ effect: { service: { hour: h } } }), ships = (p: "smuggler" | "master"): Consequence => ({ effect: { service: { pilot: p } } });
/** What was said of it in an earlier scene. */
const said = (act: string): Known => ({ event: "said", has: { act } });
const MATTER = "Captain {captain}, of the King's sloop {ship}, is to land four people and some gold in a cove on the coast of Brittany, by night, and sits at the chart in his cabin.";

export const council: Book = {
  id: "council", title: "The chart", place: "The {ship}'s cabin, Gorey roads, November 1796", enter: "Go down to the cabin", leave: "Go on deck",
  opens: "council-table", with: "master", names: { captain: "Darrow", ship: "Pelican", master: "Mr Penhallow", ashby: "Mr Ashby" }, called: { master: { post: "master" }, ashby: { post: "first-lieutenant" } },
  gallery: { master: ["council-master", "council-table"], pilot: ["council-renouf", "council-both"], chart: ["council-chart", "council-table"] },
  /** `unsettled`: a career that was at Jersey before a pilot could be asked for there. */
  facts: { pilot: ["unsettled", "aboard", "declined"], fee: ["unheard", "heard"], night: ["cove", "channel"], ashby: ["unasked", "all", "muffled", "none"] },
  known: { night: [{ is: "channel", when: { service: "channel", is: "true" } }], fee: [{ is: "heard", when: said("asksFee") }], ashby: [{ is: "muffled", when: said("passesOn") }, { is: "all", when: { service: "told", is: "all" } }, { is: "none", when: { service: "told", is: "none" } }], pilot: [{ is: "aboard", when: { service: "pilot", is: "smuggler" } }, { is: "declined", when: { service: "pilot", is: "master" } }] },
  trials: [{ words: "With a pilot", facts: { pilot: "aboard" } }, { words: "Without a pilot", facts: { pilot: "declined" } }, { words: "With a pilot offered", facts: { pilot: "unsettled" } }, { words: "Before the pilot's channel", facts: { pilot: "aboard", night: "channel" } }],
  counts: { aboard: { from: [{ is: 1, when: pilot("aboard") }, { is: 0 }] }, agreed: { from: 0 }, evening: { from: 0 }, night: { from: 0 } },
  first: "chart",
  moments: {
    chart: {
      shows: "council-table",
      lines: [
        { words: "Jean Renouf comes aboard at noon, sober, in the boat that brings off the last of the water. He is a broad, slow man of fifty, with a gold ring in one ear, and looks about him in the cabin as if somebody had asked him to make an offer for it.", when: pilot("aboard"), shows: "council-renouf" },
        { words: `{master} has the chart out upon your table. Renouf studies it for some time, and asks who drew it. "A Frenchman," says {master}. "He never landed anything there," says Renouf, and asks for a pencil; and he puts in the rocks that it wants, and rubs out one that is not there, while {master}, who keeps that chart as other men keep a prayer book, stands by and watches him do it.`, when: all(pilot("aboard"), COVE), shows: "council-both" },
        { words: `{master} has the chart out upon your table. Renouf studies it for some time, and asks who drew it. "A Frenchman," says {master}. "He never took a ship in there," says Renouf, and asks for a pencil; and he puts in four small crosses along the shore, for a spire, a tree, a rock and a mill, while {master}, who keeps that chart as other men keep a prayer book, stands by and watches him do it.`, when: all(pilot("aboard"), CHANNEL), shows: "council-both" },
        { words: "They will both be on your quarterdeck when you stand in, in the dark, and somebody must know beforehand which of them is to be listened to.", when: all(pilot("aboard"), COVE) },
        { words: "They will both be on your quarterdeck when you stand in between the sands, and somebody must know beforehand which of them is to be listened to.", when: all(pilot("aboard"), CHANNEL) },
        { words: `{master} has had the chart out upon your table since breakfast, with the sailing directions open on the top of it. "I know this chart, sir," he says, "and I know the coasting trade from the Lizard to the Forelands; but I have never been in that bay, and I will not tell you that I have. I can take her in by the lead and the chart, if we go slowly, and if the chart is right."`, when: pilot("declined"), shows: "council-master" },
        { words: `While {master} is laying out the chart a man comes off from the castle, with a note in his hat. "This is Renouf," writes Captain d'Auvergne, "who has run brandy into that bay for twenty years, and knows the rocks that are not on your chart. He is yours for the voyage, if you want him."`, when: pilot("unsettled"), shows: "council-renouf" },
        { words: `"I have never been in there, sir," says {master}, "and I will not tell you that I have. I can take her in by the lead and the chart, if the chart is right."`, when: pilot("unsettled"), shows: "council-master" },
      ],
      says: [
        { act: "shares", words: "Renouf will tell us where we are, {master}, and you will keep the lead going, and tell me if it does not agree with him.", when: pilot("aboard") },
        { act: "masterFirst", words: "{master} has the ship, Renouf. You will tell him what you know, and he will judge of it.", when: pilot("aboard") },
        { act: "pilotFirst", words: "Renouf has been taking cargoes in there for twenty years, {master}. Give him the chart.", when: all(pilot("aboard"), COVE) },
        { act: "pilotFirst", words: "Renouf has been running cargoes into that bay for twenty years, {master}, and has been between those sands himself. Give him the chart.", when: all(pilot("aboard"), CHANNEL) },
        { act: "trusts", words: "I had rather have you and the lead than a stranger, {master}.", when: pilot("declined") }, { act: "slowly", words: "Then we will go slowly, and believe the lead before the chart.", when: pilot("declined") },
        { act: "ships", words: "I am glad of you, Renouf. Bring your chest aboard.", when: pilot("unsettled") }, { act: "sendsBack", words: "Give Captain d'Auvergne my thanks. We will go in by the lead and the chart.", when: pilot("unsettled") },
      ],
      next: [{ to: "fee", when: has }, { to: "channel", when: CHANNEL }, { to: "tide" }],
    },
    fee: {
      shows: "council-renouf",
      lines: [
        { words: `{master} goes out to see to his leads, and Renouf stays where he is. "There is the matter of my money," he says. "It is always twenty guineas in the hand, for that bay, before I say anything about the sand. Captain d'Auvergne will have forgotten to tell you."` },
        { words: "He says it to the lamp. You have two hours of the tide to talk about with him, and a week of his company to come, and he is the best pilot for that coast whom you are likely to meet with." },
      ],
      says: [
        { act: "kings", words: "The King pays you, Renouf, by Captain d'Auvergne, when you come home.", when: { fact: "fee", is: "unheard" } },
        { act: "kings", words: "Captain d'Auvergne told me forty, when you come home; and that you would tell me something else.", when: { fact: "fee", is: "heard" } },
        { act: "owes", words: "You shall have twenty guineas of me when the {ship} is back in this road, and not before." },
        { act: "pays", words: "(Count him out twenty guineas of your own.)", told: "You count him out twenty guineas of your own." },
      ],
      own: {
        matter: `${MATTER} Renouf, a smuggler shipped as pilot, asks the captain for twenty guineas in the hand. The King is to pay him already, through Captain d'Auvergne, when they come home.`,
        means: [
          { act: "kings", meant: "Refusing to pay him anything himself: no, or the King or Captain d'Auvergne pays him.", check: { words: `"You will give me nothing yourself?" says Renouf.`, shows: "council-renouf" } },
          { act: "owes", meant: "Promising to pay him later: when they are back, or when the work is done, or if he does it well.", check: { words: `"Twenty of your own, when we are home," says Renouf. "Is that your word upon it?"`, shows: "council-renouf" } },
          { act: "pays", meant: "Agreeing to pay him the twenty guineas now.", check: { words: `"You will give it me now?" says Renouf.`, shows: "council-renouf" } },
          { act: "haggles", meant: "Offering him less than twenty guineas, or something other than money, or asking him to take less." },
          { act: "asksFor", meant: "Asking him a question about it: what the money is for, why he wants it now, what the captain will get for it, or whether he is telling the truth." },
          { act: "sendsAshore", meant: "Telling him to leave the ship, or that the captain will do without him.", check: { words: `"You are sending me on shore?" says Renouf.`, shows: "council-renouf" } },
          { act: "insults", meant: "Insulting, cursing or threatening him." },
        ],
        unsure: [{ words: `"Is that yes?" says Renouf.`, shows: "council-renouf" }, { words: `"Yes, or no, Captain," says Renouf. "I am a plain man."`, shows: "council-renouf" }],
        beside: [{ words: `Renouf agrees with you. "And the twenty guineas?" he says.`, shows: "council-renouf" }, { words: `"I dare say, Captain," says Renouf, who has not moved.`, shows: "council-renouf" }],
      },
      next: [{ to: "channel", when: CHANNEL }, { to: "tide" }],
    },
    channel: {
      shows: "chart",
      lines: [
        { words: `"You put the spire on the one hand and the lone tree on the other, and there is the door," says Renouf. He lays down the pencil without having drawn any door. "You will find it better if you have laid it off yourself. Then it is the white rock under the mill, and you keep him there. It is less than a cable from side to side, and the tide goes across it, so you will want to be looking at that rock, Captain, and not at me. At the end of it is the pool, and there is no other. If you let go short of it she will be sitting upon the sand by supper."` },
        { words: `"The marks must be seen, sir," says {master}, "and by a quarter to five there will not be the light to see them. On the twenty-eighth there is water for us on that bar from a quarter to four until a quarter past seven, so that we have an hour in which to find the way in, and if we miss it there is no other night to try it in."`, shows: "council-master" },
        { words: `He has been some time in coming to the rest of it. "I must say this once, sir, and then I have done. That is to put a King's ship among sands that are upon no chart, on a falling light, by the word of a man who was in there once. If she is not out again by a quarter past seven she will be there all night, and they will have counted her guns by breakfast. We might lie outside, in good water, and send in the boats. It is two hours, there and back. They would bring you about twenty men, and she would be in no danger at all."`, shows: "council-master" },
        { words: `"Twenty," says Renouf. "I have seen the wood that they are sleeping in."`, shows: "council-renouf" },
        { words: "Neither of them can tell you today what wind there will be, or what light under it, and so that must be left until you are off the bay with the shore in front of you. You have settled that both boats are to be in the water before the friends show their light, and that nobody is to go on looking for the marks when they have once been lost." },
      ],
      says: [
        { act: "hears", words: "You do right to say it, {master}, and you will say it to me again if I need it when we are off the bar." },
        { act: "silences", words: "You have said it, {master}. There are a hundred and twenty men in that wood, and I mean to fetch them." },
      ],
      next: [{ to: "sails" }],
    },
    tide: {
      shows: "chart",
      lines: [
        { words: `"Now for the tide, sir," says {master}. "The moon changes on the twenty-ninth, and at the change it is high water all along that coast at six o'clock, morning and evening, and low water at midnight. On our three nights it will not be half an hour out, and that much I can swear to, for it is in every book there is."` },
        { words: `"So the time for the boat is the evening. It will be dark before six. She goes in on the last of the flood, and floats up to the dry sand; she has slack water to land them in, and the first of the ebb to help her off. I would have her away from that beach by seven o'clock."`, shows: "council-master" },
        { words: `"Be off by seven, and you lose twelve fathoms of beach, which is nothing," says Renouf. "By nine it is a hundred. At midnight there is near a quarter of a mile of wet sand, as flat as this table, and seven-and-twenty feet less water than you came in with. In the cove it lies as still as a pond. But outside of it the tide runs along that shore a knot and a half, to the eastward until seven or so and to the westward after, and you will not find it in any book, for nobody who knows it can write. Come to an anchor while you wait for your boat, or she will come back to where you were."`, when: has, shows: "council-renouf" },
        { words: `"What I cannot tell you is how fast the water leaves it," he says. "They speak of five-and-twenty feet of tide in that bay, and of thirty, and I do not know how that sand lies, nor what the stream does outside it. If the boat is late, sir, I cannot say how far they would have to carry her."`, when: hasNot },
        { words: `"There is another way, and I do not like it so well. We might let the evening go by, and send her in at one in the morning, on the first of the new flood. She cannot be left dry upon a making tide, and there will be nobody awake. But they would have all that sand to cross with the gold, and she must pull out again with the flood against her; and we should have to be in there by nine all the same, to show them one light, or they would go home."`, shows: "council-chart" },
      ],
      says: [{ act: "evening", words: "The evening, then: in by six, and off by seven." }, { act: "night", words: "One in the morning. I had rather have the whole coast asleep." }],
      own: {
        matter: `${MATTER} The master has told him that the boat may go in on the evening's high water, about six, or at one in the morning on the first of the new flood, and waits to hear which.`,
        means: [
          { act: "evening", meant: "Choosing the evening: about six o'clock, at high water, as it grows dark.", check: { words: `"The evening, sir?" says {master}.`, shows: "council-master" } },
          { act: "night", meant: "Choosing the night: about one in the morning, on the first of the new flood.", check: { words: `"One in the morning, sir?" says {master}.`, shows: "council-master" } },
          { act: "asksWhich", meant: "Asking what the master or the pilot advises, or which of the two he would choose himself." },
          { act: "asksDry", meant: "Asking about the low water: going in at midnight, how much sand there is, or what happens if the boat is late or left dry." },
          { act: "asksSurf", meant: "Asking about bad weather: what is to be done if the wind, the sea or the surf is too great that night." },
          { act: "asksSeen", meant: "Asking about being seen or heard by the French at the one hour or the other." },
          { act: "byDay", meant: "Wishing to go in by daylight, in the morning or the afternoon." },
          { act: "elsewhere", meant: "Wishing to land them at another place." },
          { act: "insults", meant: "Insulting or cursing the master or the pilot." },
        ],
        unsure: [{ words: `"I beg your pardon, sir," says {master}. "Is it to be the evening, or one in the morning?"`, shows: "council-master" }, { words: `{master} looks at the chart, and at you. "Six o'clock, sir, or one?" he says.`, shows: "council-master" }],
        beside: [{ words: `"Yes, sir," says {master}, and waits for a moment, in case there should be more. "And the boat, sir? The evening, or one in the morning?"`, shows: "council-master" }, { words: `"I had not thought of that, sir," says {master}, and by his face he does not mean to think of it now.`, shows: "council-master" }],
      },
      next: [{ to: "sails" }],
    },
    sails: {
      shows: "council-sails",
      lines: [
        { words: "{ashby} has chosen his boat's crew, and has had them pulling round the ship after dark two nights together, with the oars muffled, and himself upon the quarterdeck to hear whether he could hear them.", when: { fact: "ashby", is: "all" } },
        { words: "{ashby} has had the cutter pulled round the ship after dark, with the oars muffled, and Mademoiselle Corlay upon the quarterdeck beside him with her back turned. She held up her hand twice, and it was done over again; and the third time she had to be told that the boat was alongside.", when: { fact: "ashby", is: "muffled" } },
        { words: "{ashby} asks you, for the second time, whether there is any boat in particular that you will be wanting, and for what; and is told that he shall know when the land is out of sight.", when: { fact: "ashby", is: "none" } },
        { words: "On the morning of the twenty-eighth the {ship} weighs from Gorey roads, with four passengers on her books as supernumeraries for victuals only, and stands away to the southward for the bay of Saint-Brieuc.", when: COVE },
        { words: "At four in the morning of the twenty-eighth the {ship} weighs from Gorey roads, with four passengers on her books as supernumeraries for victuals only, and a hundred and twenty muskets in the hold which are not on her books at all, and stands away to the southward for the bay of Saint-Brieuc.", when: CHANNEL },
      ],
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
    kings: { answers: [{ words: `Renouf looks at you for the first time with real attention. "He told you forty?" he says. "He never told a captain that before." He puts the pencil behind his ear, and seems to think the better of you.`, shows: "council-renouf", when: { fact: "fee", is: "heard" } }, { words: `"When I come home," says Renouf. "That is what they always say, the ones who are paid by the month." But he does not get up; and when {master} comes in again he is quite ready to talk about the sand, in a general way, and to the ceiling.`, shows: "council-renouf" }], effects: [{ ...regard("renouf", -1), when: { fact: "fee", is: "unheard" } }, { ...regard("renouf", 1), when: { fact: "fee", is: "heard" } }] },
    owes: { answers: [{ words: `He considers it. "In this road," he says. "I shall know the place." He holds out no hand upon it, but he moves his chair in to the table.`, shows: "council-renouf" }], effects: [{ effect: { ledger: { who: "renouf", kind: "he-owes", cause: "you promised him twenty guineas when the {ship} was back at Gorey" } } }] },
    pays: { answers: [{ words: `Renouf counts them after you, and bites one, and they go away into some part of his clothes. "Captain d'Auvergne would only have worried about it," he says, and draws his chair in to the table.`, shows: "council-renouf" }], effects: [{ effect: { spent: 21 } }, regard("renouf", 1)] },
    haggles: { stays: true, answers: [{ words: `"Twenty," says Renouf. "I do not sell it by the yard, Captain. You may land your people on the half of a beach if you like."`, shows: "council-renouf" }], again: { words: `"It was twenty when I came in," says Renouf, "and it is twenty now."`, shows: "council-renouf" } },
    asksFor: { stays: true, answers: [{ words: `"It is for my wife," says Renouf, "if I do not come home. If I do, it is for me." It may be true. He has said it before, by the sound of it.`, shows: "council-renouf" }], again: { words: `"I have told you what it is for," says Renouf.`, shows: "council-renouf" } },
    sendsAshore: { stays: true, answers: [{ words: `"The boat that brought me has gone in, Captain," says Renouf, "and I have seen your chart, with the cove marked upon it. I do not think that you want me drinking on shore tonight." He is quite right, and settles himself in his chair.`, shows: "council-renouf" }], again: { words: `"I am here now," says Renouf. "It is only the money."`, shows: "council-renouf" } },
    insults: { stays: true, answers: [{ words: `Nothing is said for some time. The cabin has very thin bulkheads, and everybody in it knows that whatever is said there is known on the forecastle by four bells.`, shows: "council-table" }], again: { words: "Nobody answers that. Somebody's feet are heard going away from the skylight.", shows: "council-table" }, effects: [regard("master", -1), { ...regard("renouf", -1), when: has }] },
    asksWhich: { stays: true, answers: [{ words: `"The evening, sir," says {master}, without waiting to be asked twice. "One in the morning," says Renouf. "In twenty years I never went in there at any other time." {master} says that Mr Renouf was not landing ladies.`, shows: "council-both", when: has }, { words: `"The evening, sir," says {master}. "If I must take a boat to a beach that I do not know, I had rather that there was some water on it."`, shows: "council-master" }], again: { words: `"I have given you my opinion, sir," says {master}. "It is your order that I want."`, shows: "council-master" } },
    asksDry: { stays: true, answers: [{ words: `"You get out and walk," says Renouf. "Six men can launch a cutter down twenty yards of that sand, and not down two hundred. If she takes the ground there at eight o'clock she is there until the flood comes for her, at four; and by four somebody will have seen her."`, shows: "council-renouf", when: has }, { words: `"Then she must lie there until the flood comes back for her, sir," says {master}, "in the small hours; and the boat's crew with her. That is why I say the evening, and to be quick about it."`, shows: "council-master" }], again: { words: `"The less we have to do with low water the better, sir," says {master}.`, shows: "council-master" } },
    asksSurf: { stays: true, answers: [{ words: `"With any northing in the wind it breaks upon that beach, sir," says {master}, "and there is no lee in the whole of the bay. Then we show them the two lights, and come again the next night. We have three of them; and I should not call it any shame to use the second."`, shows: "council-master" }], again: { words: `"The two lights, sir, and come again," says {master}.`, shows: "council-master" } },
    asksSeen: { stays: true, answers: [{ words: `"At six there will be people about," says {master}. "They have their supper to get, and their beasts to put up. At one there will be nobody but the man at the signal post, sir, and he is not paid to be awake."`, shows: "council-chart" }], again: { words: `"There is more risk of eyes at six, and more of the sand at one," says {master}. "That is the whole of it, sir."`, shows: "council-chart" } },
    byDay: { stays: true, answers: [{ words: `"Their friends will not be there, sir," says {master}. "They come down at dusk, and are gone before it is light. We should be landing four people to talk to the signal post."`, shows: "council-master" }], again: { words: `"It must be in the dark, sir," says {master}.`, shows: "council-master" } },
    elsewhere: { stays: true, answers: [{ words: `"There are better beaches, sir," says {master}, "but nobody is standing on them with a lantern. It was all settled for that cove, and we have no means of telling them anything else."`, shows: "council-chart" }], again: { words: `"It is that cove or none, sir," says {master}.`, shows: "council-chart" } },
    hears: { answers: [{ words: `"I shall, sir," says {master}, and he takes the chart to his own side of the table, and begins to copy on to a clean sheet what Renouf has put in, with what he said of it.`, shows: "council-master" }], changes: [{ count: "agreed", by: 1 }], effects: [regard("master", 1)] },
    silences: { answers: [{ words: `"Aye aye, sir," says {master}. Renouf puts his pencil behind his ear, and says that he will show you the wood when you are in there.`, shows: "council-both" }], effects: [regard("master", -1), regard("renouf", 1)] },
    evening: { answers: [{ words: `"Thank you, sir," says {master}. "Then we will keep our offing until four, and stand in as the light goes."`, shows: "council-chart" }], changes: [{ count: "evening", by: 1 }], effects: [hour("flood"), regard("master", 1)] },
    night: { answers: [{ words: `"That is my hour," says Renouf. "One o'clock it is, sir," says {master}, who would have been better pleased if somebody else had liked it. "We will show them their light at eight, lie off until eleven, and go in with the young flood. The people had better sleep in the afternoon."`, shows: "council-chart", when: has }, { words: `"One o'clock it is, sir," says {master}, and rolls up the chart. "We will show them their light at eight, lie off until eleven, and go in with the young flood. The people had better sleep in the afternoon."`, shows: "council-chart" }], changes: [{ count: "night", by: 1 }], effects: [hour("middle-watch"), regard("master", -1), { ...regard("renouf", 1), when: has }] },
  },
  goals: [{ id: "agreed", words: "Everybody at the table of one mind.", when: { count: "agreed", least: 1 } }, { id: "tide", words: "The best of the tide.", when: { count: "evening", least: 1 }, only: COVE }, { id: "asleep", words: "The coast asleep.", when: { count: "night", least: 1 }, only: COVE }],
  ends: [{ id: "sails", lines: [] }], after: [],
};
