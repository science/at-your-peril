/**
 * The talk with Sir Edmund in his cabin (docs/design/the-admirals-cabin.md, T213), as a book for the lightbox: PROPOSALS, for its trial (`scene.html?book=flagship`); the
 * career opens it after the summons (../interlude.ts, `flagship`), as its log says it was come to. The narration follows docs/references/narrator-style-guide.md, and nothing is taken from Patrick O'Brian.
 */
import { LENT_MARINES } from "../interlude.ts";
import type { Book, Change, Known, Line, When } from "../lightbox.ts";
import type { Outcome } from "../missions.ts";

/** How he is disposed to the captain: well, civil at the least, or else displeased. */
const WELL: When = { count: "opinion", least: 1 }, CIVIL: When = { count: "opinion", least: 0 };
/** He has not yet given two things, which is the most he gives. */
const FREE: When = { count: "gifts", most: 1 }, NOTHING: When = { count: "gifts", most: 0 };
const after = (...is: string[]): When => ({ fact: "day", is }), of = (is: string): When => ({ fact: "ashby", is }), born = (is: string): When => ({ fact: "birth", is });
const both = (...all: When[]): When => ({ all }), GOOD = after("notable", "creditable"), SAID = (fact: string, is: string): When => ({ fact, is });
/** What was settled with Mr Ashby at the inn the night before (inn.ts). */
const INN = (...is: string[]): When => ({ fact: "inn", is }), atInn = (end: string): Known => ({ event: "inn", has: { end } });
/** He has said that he would put the letter right with Sir Edmund, and has not yet. */
const OWED: When = { all: [{ fact: "amends", is: "owed" }, { count: "amended", most: 0 }] };
const came = (...o: Outcome[]): Known => ({ mission: "first-command", came: o });
const kept = (of: string): Known => ({ given: "carrow", of, how: ["leftout", "denied"] });
/** What a letter may keep back (letter-log.ts). */
const KEPT = ["prize-retaken", "escort-got-away", "escort-not-possessed", "prize-ran"];
/** What he gives is by what he thought of the captain when he was asked. */
const gives = (what: string, when: When): Change[] => { const w: When = { all: [when, FREE, { count: what, most: 0 }] }; return [{ count: what, by: 1, when: w }, { count: "gifts", by: 1, when: w }]; };
/** He turns from his windows, once, as he first answers; and he is shown over his papers when he is told of as writing. */
const TURNS = ["carrow-turning"], LOOKS: Record<string, readonly string[]> = {
  bent: ["carrow-reading", "carrow-wide"], up: ["carrow-close-plain", "carrow-wide"], plain: ["carrow-close-plain", "carrow-wide"], dry: ["carrow-close-dry", "carrow-close-plain"],
  no: ["carrow-close-no", "carrow-close-weighing"], weighing: ["carrow-close-weighing", "carrow-wide"], reading: ["carrow-reading", "carrow-wide"], chart: ["carrow-chart", "carrow-wide"],
}, writing = (look: string) => ["carrow-reading", ...LOOKS[look]!];
/** From the packet on the table up to Sir Edmund, who has gone back to his windows. */
const TO_THE_WINDOWS = { x: 0.41, y: 0.61, z: 1.40, seconds: 7 };
const WENT_WELL: When = { all: [{ count: "opinion", least: 2 }, { count: "gifts", least: 1 }] }, FOR_WANT: When = { all: [{ count: "opinion", most: -1 }, NOTHING] };

/** He is not told to sit down who took the chair before he was asked (the newcomer's play, 2026-12-28): each line that opens so is told without it to him. */
const seatedOr = (lines: readonly Line[]): Line[] => lines.flatMap((l) => {
  const rest = /^"Sit down(?:, Captain \{captain\})?\.(" )?/.exec(l.words);
  if (!rest) return [l];
  const inChair = (is: boolean): When => ({ all: [...(l.when ? [l.when] : []), { count: "chair", ...(is ? { least: 1 } : { most: 0 }) }] }), after = l.words.slice(rest[0].length);
  return [{ ...l, when: inChair(false) }, { ...l, words: rest[1] ? after : `"${after.trimStart()}`, when: inChair(true) }];
});

export const flagship: Book = {
  id: "flagship", title: "Aboard the flagship", place: "The Cambridge, in the Hamoaze, the autumn of 1796", enter: "Go aft", leave: "Go down to your boat",
  opens: "carrow-cabin", gallery: LOOKS, with: "carrow", names: { captain: "Darrow", ship: "Pelican", other: "Furet", struck: "eleven o'clock in the forenoon" },
  facts: {
    /** `half`: one of the escort struck, and the other got away. `prizes`: prizes taken, and the escort let alone. `skipped`: a day not played, for which a letter stands that he did not write. */
    day: ["creditable", "notable", "half", "poor", "prizes", "lost", "skipped"],
    /** How the letter spoke of the first lieutenant. */ ashby: ["named", "leftout", "blamed"],
    /** Whether he is to go to the Mediterranean, or was asked to stay and is going, or stays of his own will, or was ordered to stay and has got it by another man's word (T210). */ inn: ["nothing", "goes", "asked", "stays", "slipped"],
    /** Whether he gave Mr Ashby his word to put the letter right with Sir Edmund (promises.ts, `amends`). */ amends: ["nothing", "owed"],
    /** Whether it told of the escort that got away; and whether the hour is known at which the first of them struck, and was late enough to ask about. */ other: ["unsaid", "told"], struck: ["unsaid", "known"],
    /** The worst thing that the letter did not tell him of, or denied: he does not know of it, and he asks whether there is anything. */ hidden: ["nothing", "retaken", "escort", "unboarded", "ran"],
    birth: ["parson", "merchant", "peer"],
  },
  known: {
    day: [
      { is: "lost", when: came("lost") }, { is: "skipped", when: came("skipped") }, { is: "notable", when: came("distinguished") },
      { is: "poor", when: came("driven-off") }, { is: "prizes", when: came("prize-hunter") },
      // One got away, and he has not been told of it: he has a letter about a day on which an escort struck.
      { is: "creditable", when: kept("escort-got-away") }, { is: "half", when: came("gazetted-below") },
    ],
    ashby: [
      { is: "blamed", when: { event: "letter-sent", has: { scolded: "first-lieutenant" } } }, { is: "blamed", when: { event: "letter-sent", has: { blamed: "first-lieutenant" } } },
      { is: "named", when: { event: "letter-sent", has: { named: "first-lieutenant" } } }, { is: "leftout", when: { event: "letter-sent" } },
    ],
    inn: [{ is: "goes", when: atInn("flag") }, { is: "goes", when: atInn("cool") }, { is: "asked", when: atInn("parts") }, { is: "stays", when: atInn("stay") }, { is: "slipped", when: atInn("slips") }, { is: "slipped", when: atInn("hurt") }],
    amends: [{ is: "owed", when: { event: "promised", has: { what: "amends" } } }],
    other: [{ is: "told", when: { given: "carrow", of: "escort-got-away", how: ["told", "owned", "excused", "blamed"] } }],
    struck: [{ is: "known", when: { event: "escort-struck", after: 2 * 3600 } }],
    hidden: [{ is: "retaken", when: kept("prize-retaken") }, { is: "escort", when: kept("escort-got-away") }, { is: "unboarded", when: kept("escort-not-possessed") }, { is: "ran", when: kept("prize-ran") }],
    birth: [{ is: "merchant", when: { born: "merchant" } }, { is: "peer", when: { born: "peer" } }],
  },
  called: { other: { event: "escort-got-away", fact: "vessel" }, struck: { event: "escort-struck" } },
  trials: [
    { words: "After a notable day", facts: { day: "notable" } }, { words: "After a creditable day", facts: { day: "creditable" } }, { words: "After one of the two got away", facts: { day: "half" } }, { words: "After a poor day", facts: { day: "poor" } }, { words: "After prizes and no fight", facts: { day: "prizes" } },
    { words: "After a letter that kept something back", facts: { hidden: "escort" } }, { words: "After a ship lost", facts: { day: "lost" } }, { words: "After a day skipped", facts: { day: "skipped" } },
  ],
  counts: {
    opinion: { from: [{ is: 2, when: after("notable") }, { is: 1, when: after("creditable", "half", "skipped") }, { is: -1, when: after("poor", "prizes") }, { is: 0 }], least: -3, most: 3 },
    patience: { from: 5 }, owned: { from: 0 }, gifts: { from: 0 }, marines: { from: 0 }, yard: { from: 0 }, regard: { from: 0 }, amended: { from: 0 }, chair: { from: 0 },
  },
  first: "page",
  moments: {
    page: {
      shows: "carrow-cabin",
      lines: [
        { words: "The first lieutenant of the flagship takes you aft, and a clerk goes out past you with his arms full of papers as you come in. Sir Edmund Carrow is on his feet at the stern windows, on the far side of a broad table, with his back to you and his hands behind him; and as he does not turn round, you have time to find your own letter, which has been opened, and lies on the top of the pile on his table." },
      ],
      says: [{ act: "waits", words: "(Wait until he turns round.)", told: "You wait until he turns round." }, { act: "speaks", words: "Captain {captain}, sir, of the {ship}. You sent for me." }, { act: "sits", words: "(Take the chair.)", told: "You take the chair." }],
      next: [{ to: "letter" }],
    },
    letter: {
      shows: "reading",
      lines: seatedOr([
        { words: `"Sit down, Captain {captain}. I have read this twice, which I do not do for pleasure. It is a good letter about a good day, and there is one thing in it I do not find." He turns it round and puts his finger on the place.`, when: after("notable") },
        { words: `"Sit down, Captain {captain}. You did what you were sent to do, and have told me so in a page, for which I am obliged to you." He turns the page round, and puts his finger on a place in it.`, when: after("creditable") },
        { words: `"The first of them did not strike until about {struck}. What were you waiting for?"`, when: both(GOOD, SAID("struck", "known")) },
        { words: `"You do not say why you did not close with them sooner. Why was it?"`, when: both(GOOD, SAID("struck", "unsaid")) },
        { words: `"Sit down, Captain {captain}. One of the escort struck to you, and you have told me so in a page, for which I am obliged to you. There were two of them. What of the other?"`, when: both(after("half"), SAID("other", "unsaid")) },
        { words: `"Sit down, Captain {captain}. One of the escort struck to you, for which I am obliged to you; and the other, the {other}, did not, as you tell me yourself. How did he get away?"`, when: both(after("half"), SAID("other", "told")) },
        { words: `"Sit down." He puts his hand flat on the letter. "I should not have chosen you upon this account alone. I say so now, that you may not be at the trouble of wondering. What would you do differently?"`, when: after("poor", "prizes") },
        { words: `"Sit down, Captain {captain}. The court has said what it has to say, and I shall not add to it. You have a ship again. What did you learn in the last one?"`, when: after("lost"), shows: "weighing" },
        { words: `"Sit down, Captain {captain}. I have read your letter, and have nothing to ask you about it, which is as much as I can say for any letter. What is she like, the {ship}?"`, when: after("skipped"), shows: "plain" },
      ]),
      says: [
        { act: "owns", words: "I was too slow in closing, sir. It might have been over sooner, and at less cost.", when: GOOD }, { act: "reasons", words: "To be sure of the first broadside, sir. The people were new to it.", when: GOOD }, { act: "excuses", words: "The wind had backed two points, sir, and the merchantmen lay across me, and I could not well have done it sooner.", when: GOOD },
        { act: "owns", words: "He got away from me, sir. I might have had him, and I stayed for the prize.", when: after("half") }, { act: "reasons", words: "I could have one of them or neither, sir. I took the one that was near.", when: after("half") }, { act: "excuses", words: "The fog came down, sir, and I had half my people out of the ship, and no other vessel to send after him.", when: after("half") },
        { act: "owns", words: "I should have closed at once, sir. I stood off and waited for a better chance than the one I had.", when: after("poor", "prizes") }, { act: "reasons", words: "Keep to windward of them, sir, and leave the merchantmen until the escorts were beaten.", when: after("poor", "prizes") }, { act: "excuses", words: "With another pair of long guns, sir, and a crew that had been more than a fortnight together, I believe it would have gone very differently.", when: after("poor", "prizes") },
        { act: "owns", words: "That I should have hauled off an hour sooner than I did, sir.", when: after("lost") }, { act: "reasons", words: "To keep an offing on that coast, sir, whatever is to be had inshore.", when: after("lost") }, { act: "excuses", words: "That a sloop is not a frigate, sir, as I believe several officers have found before me.", when: after("lost") },
        { act: "owns", words: "Slower than I made her out to be when I asked for her, sir. The fault is in how I have stowed her, and I am mending it.", when: after("skipped") }, { act: "reasons", words: "Dry and handy, sir, and crank if she is pressed.", when: after("skipped") }, { act: "excuses", words: "She would do very well, sir, if the yard had given me the masts I asked for.", when: after("skipped") },
      ],
      next: [{ to: "unsaid", when: { not: SAID("hidden", "nothing") } }, { to: "ashby", when: { not: INN("nothing") } }, { to: "service", when: after("skipped", "lost") }, { to: "ashby" }],
    },
    unsaid: {
      shows: "weighing",
      lines: [{ words: `He squares your letter on the table in front of him, and keeps his hand on it. "Is there anything that ought to be in this, and is not?"` }],
      says: [
        { act: "tells", words: "There is, sir. The {other} got away from me, and I did not write it.", when: SAID("hidden", "escort") }, { act: "tells", words: "There is, sir. The enemy had one of my prizes back, and my people in her.", when: SAID("hidden", "retaken") },
        { act: "tells", words: "There is, sir. Not all that struck to us was taken possession of, and I ought to have said so.", when: SAID("hidden", "unboarded") }, { act: "tells", words: "There is, sir. A merchantman struck to us, and made sail again when my back was turned.", when: SAID("hidden", "ran") },
        { act: "hedges", words: "Nothing that would alter it, sir." }, { act: "lies", words: "No, sir. It is all there." },
      ],
      next: [{ to: "ashby", when: { not: INN("nothing") } }, { to: "service", when: after("skipped", "lost") }, { to: "ashby" }],
    },
    ashby: {
      shows: "reading",
      lines: [
        { words: `He turns over the leaf. "You are hard upon your first lieutenant. Do you want another?"`, when: both(INN("nothing"), of("blamed")) },
        { words: `He turns over the leaf. "You do not name your first lieutenant. I looked for it on the other side. Is he not a good one?"`, when: both(INN("nothing"), of("leftout")) },
        { words: `He turns over the leaf. "You name your first lieutenant. A great many letters name the first lieutenant. What kind of officer is he?"`, when: both(INN("nothing"), of("named")) },
        { words: `He turns over the leaf. "There is a rear-admiral here who goes out to Sir John Jervis next month, and has no flag lieutenant. Captain Pendarves would like him to have yours. I have heard what Pendarves thinks of the man, and I should like to hear it from the officer who has had the use of him."`, when: both(INN("goes", "asked"), { not: of("blamed") }) },
        { words: `He turns over the leaf. "There is a rear-admiral here who goes out to Sir John Jervis next month, and has no flag lieutenant. Captain Pendarves would like him to have yours, and thinks a great deal of the man. You do not seem to, in this. Is he to have the place?"`, when: both(INN("goes", "asked"), of("blamed")) },
        { words: `He turns over the leaf. "Captain Pendarves wanted your first lieutenant for his admiral, and has had a note this morning to say that he is wanted where he is. I do not often hear of a man's refusing the Mediterranean. What have you promised him?"`, when: INN("stays") },
        { words: `He turns over the leaf. "Captain Pendarves was here at eight o'clock this morning, and has your first lieutenant for his admiral. I asked him why I did not have it from you." He looks at you over the top of the page. "He thought that you might not have had time to mention it."`, when: INN("slipped") },
      ],
      says: [
        { act: "amends", words: "What I wrote of him in that letter was not just, sir. I told him that I should say so to your face.", when: both(OWED, of("blamed")) }, { act: "amends", words: "There is no word of him in that letter, sir, and there ought to be. I told him that I should say so to your face.", when: both(OWED, { not: of("blamed") }) },
        { act: "credits", words: "The best I have sailed with, sir, and I should be very sorry to lose him.", when: INN("nothing") }, { act: "forward", words: "He is ready for a ship of his own, sir, and he does not know it.", when: INN("nothing") }, { act: "holds", words: "A sound officer, sir. He wants another year.", when: INN("nothing") },
        { act: "recommends", words: "He is the best I have sailed with, sir. I recommend him with all my heart, and I shall be very sorry to lose him.", when: INN("goes", "asked") }, { act: "recommends", words: "He is worth a good deal more than that, sir. But it is what he wants, and I ask it for him.", when: INN("goes", "asked") }, { act: "recommends", words: "I asked him to stay, sir, and he would not. He was right, and I recommend him to you.", when: INN("asked") }, { act: "vouches", words: "He asked me to speak for him, sir, and I said that I would. He will do it well.", when: INN("goes") },
        { act: "keeps", words: "Nothing, sir. I left it to him.", when: INN("stays") }, { act: "keeps", words: "That I would speak for him to you, sir, if he wished to go.", when: INN("stays") }, { act: "forward", words: "That he will be fit for a ship of his own, sir, and that I should say so to you.", when: INN("stays") },
        { act: "spares", words: "I had time, sir. I did not want to lose him.", when: INN("slipped") }, { act: "belated", words: "He will do it very well, sir. I ought to have told him so last night.", when: INN("slipped") }, { act: "pleads", words: "He might have had the goodness to tell me of it, sir.", when: INN("slipped") },
      ],
      next: [{ to: "service" }],
    },
    service: {
      shows: "chart",
      lines: [{ words: `He draws the chart across to him, and turns it so that it is the right way up for you.` }, { words: `"I have been asked for a sloop of small draught, a captain who can hold his tongue, an officer who speaks French, and a master who knows his charts; and you have all of them. You will refit her here. Then you will go to Jersey, and put yourself under Captain d'Auvergne, who is a prince in his own country, and does not insist upon it. You will be at anchor in Gorey roads by the twenty-fourth of November. What he wants of you he will tell you himself, and you will not write it down."` },
        { words: `"Understand me plainly, Captain. On this service there is to be no prize-taking whatever."`, when: after("prizes") },
        { words: `"They tell me that your father's house knows the trade of that coast. So much the better, if you can keep your own counsel."`, when: born("merchant") }],
      says: [{ act: "little", words: "I shall be there, sir." }, { act: "curious", words: "May I ask what the service is, sir?" }, { act: "yard", words: "The yard has not looked at her yet, sir, and I do not know that she will be ready." }],
      next: [{ to: "wants" }],
    },
    wants: {
      shows: "up",
      lines: [{ words: `"Lord Hatherleigh has written to me about you," says Sir Edmund. "I do not hold it against you."`, when: born("peer") }, { words: `"Now," says Sir Edmund. "There is something every captain wants when he has got as far as that chair. What is it?"` }],
      says: [{ act: "ship", words: "Marines, sir, and a boat's crew who can pull quietly." }, { act: "nothing", words: "Nothing, sir. I have what I need." }, { act: "himself", words: "I had hoped there might be a chance of prizes, sir, for the people's sake." }],
      next: [{ to: "orders" }],
    },
    orders: {
      shows: "up",
      enters: [...gives("regard", { count: "opinion", least: 3 })],
      lines: [
        { words: "He takes a packet from the drawer, and looks at the seal, and sets it down before you himself, which he might have left to the clerk.", shows: ["carrow-orders"] },
        { words: `"You will read that aboard. And do not leave the yard to itself. It has three ships in hand before yours, and will finish the one whose captain it sees oftenest."` },
      ],
    },
  },
  acts: {
    waits: { answers: [
      { words: "He watches a boat the whole way in to the flagship's side, and then he turns round, and sits down, and looks at you.", shows: TURNS, when: CIVIL },
      { words: "He watches a boat the whole way in to the flagship's side, and another the whole way out from it, before he turns round and sits down.", shows: TURNS },
    ] },
    speaks: { answers: [
      { words: `"I did," says Sir Edmund, to the window, and it is some time before he turns round and sits down.`, shows: TURNS, when: CIVIL },
      { words: `"I know who you are, Captain," says Sir Edmund, to the window, and it is some time before he turns round and sits down.`, shows: TURNS },
    ], changes: [{ count: "patience", by: -1 }] },
    sits: { answers: [
      { words: `"Do sit down," says Sir Edmund, to the window; and he comes and does so himself.`, shows: TURNS, when: CIVIL },
      { words: "He turns round at the noise of the chair, and looks at it, and at you, and sits down in his own without a word.", shows: TURNS },
    ], changes: [{ count: "opinion", by: -1 }, { count: "chair", by: 1 }] },
    owns: { answers: [
      { words: `"So I had supposed," he says. "I had not supposed you would tell me."`, shows: "dry", when: WELL },
      { words: `"Good. I have forty officers on this station who could not have got through that sentence."`, shows: "dry", when: CIVIL },
      { words: `He looks at you for some time. "That is the first thing I have heard from you that I had not to find out for myself."`, shows: "plain" },
    ], changes: [{ count: "opinion", by: 1, when: { count: "owned", most: 0 } }, { count: "owned", by: 1 }, { count: "patience", by: -1 }] },
    reasons: { answers: [
      { words: `"That is an answer," he says, and nods to himself.`, shows: "plain", when: WELL },
      { words: `"Just so." He is a good deal less stiff with you than he was.`, shows: "plain", when: CIVIL },
      { words: `"It is a reason. I will not say it is a good one."`, shows: "weighing" },
    ], changes: [{ count: "patience", by: -1 }] },
    excuses: { answers: [
      { words: `"I dare say. The French had the same weather, I believe."`, shows: "weighing", when: WELL },
      { words: `"You need not explain it to me, Captain. I have been to sea."`, shows: "no", when: CIVIL },
      { words: `"I did not send for you to be told whose fault it was."`, shows: "no" },
    ], changes: [{ count: "opinion", by: -1 }, { count: "patience", by: -2 }] },
    tells: { answers: [
      { words: `He takes up his pen, and writes a line at the foot of your letter himself. "Now it is a good letter," he says.`, shows: writing("plain"), when: CIVIL },
      { words: `He takes up his pen, and writes a line at the foot of your letter himself. "I had rather have had that on Wednesday, with the rest. But I had rather have it from you than from somebody else."`, shows: writing("weighing") },
    ], changes: [{ count: "opinion", by: 1 }], accounts: { of: KEPT, how: "owned" } },
    hedges: { answers: [{ words: `"Everybody tells me that," says Sir Edmund, and looks at you for a little longer than you like.`, shows: "weighing" }], changes: [{ count: "patience", by: -1 }] },
    lies: { answers: [{ words: `"Good," says Sir Edmund, and he puts it on the pile with the others.`, shows: "plain" }], accounts: { of: KEPT, how: "denied" } },
    credits: { answers: [
      { words: `"I like to find an officer and his letter in the same story. Sir John Jervis is asking for lieutenants in the Mediterranean. I shall give him that name, and you will have only yourself to thank."`, shows: "dry", when: WELL },
      { words: `"Then see that he hears it from you. He will not hear it from the Admiralty." He makes a note of the name.`, shows: writing("plain"), when: CIVIL },
      { words: `"And what did you do, while he was doing it?" But he makes a note of the name.`, shows: writing("weighing") },
    ], changes: [{ count: "opinion", by: 1 }, { count: "patience", by: -1 }], effects: [{ effect: { regard: "first-lieutenant", by: 1 } }] },
    forward: { answers: [
      { words: `"They never do. I will write to the First Lord, and you need not tell him of that either, for it may come to nothing."`, shows: "dry", when: WELL },
      { words: `"Indeed. I will bear it in mind." He makes a short note of it, in his own hand.`, shows: writing("plain"), when: CIVIL },
      { words: `"You are free with my interest, Captain."`, shows: "weighing" },
    ], changes: [{ count: "patience", by: -1 }], effects: [{ effect: { ledger: { who: "first-lieutenant", kind: "owes-him", cause: "you told Sir Edmund Carrow that he was ready for a ship of his own" } } }] },
    recommends: { answers: [
      { words: `"Then he shall have it," says Sir Edmund, "and you will have only yourself to thank."`, shows: "dry", when: WELL },
      { words: `"He shall have it. I do not ask what it will cost you, for I can see that." He writes down the name.`, shows: writing("plain"), when: CIVIL },
      { words: `"You speak better for him than your letter did for you." But he writes down the name. "He shall have it."`, shows: writing("weighing") },
    ], changes: [{ count: "opinion", by: 1 }] },
    vouches: { answers: [
      { words: `"That is a small recommendation. It is as well for him that I had the large one from Captain Pendarves." He writes down the name. "He shall have it."`, shows: writing("dry"), when: CIVIL },
      { words: `"I see," says Sir Edmund; and one has the feeling that he does. He writes down the name. "He shall have it."`, shows: writing("weighing") },
    ] },
    keeps: { answers: [
      { words: `"And he chose the sloop." He considers you for a moment. "I do not know that anybody has ever refused an admiral for me."`, shows: "dry", when: CIVIL },
      { words: `"Then you have the better of the bargain, Captain. See that he does not find it out."`, shows: "weighing" },
    ], changes: [{ count: "opinion", by: 1 }] },
    spares: { answers: [
      { words: `"That is honest, at any rate. And now you have lost him, and he has not been thanked."`, shows: "weighing", when: WELL },
      { words: `"I was kept so myself once, for two years," says Sir Edmund. "I can tell you the captain's name still."`, shows: "no" },
    ], changes: [{ count: "opinion", by: -1 }] },
    belated: { answers: [
      { words: `"So you ought," says Sir Edmund. "I will see that he hears it." He makes a note of it, in his own hand.`, shows: writing("plain"), when: CIVIL },
      { words: `"Then I will tell him that you said it. I expect that he will be surprised."`, shows: "weighing" },
    ], effects: [{ effect: { regard: "first-lieutenant", by: 1 } }] },
    // Said, it leaves him where he was: what is to be done with Mr Ashby has still to be answered.
    amends: { stays: true, answers: [
      { words: `He turns the letter round, and holds out his own pen to you across the table. "Then write it there, at the foot, and put your name to it. I will see that he has the reading of it."`, shows: "plain", when: WELL },
      { words: `"It would have come better in the letter," says Sir Edmund. But he takes up his pen, and writes a line of it in the margin. "He shall hear that you said it."`, shows: writing("plain"), when: CIVIL },
      { words: `"When I have a letter from you, Captain, I should like to be able to believe it." But he takes up his pen, and writes a line of it in the margin. "He shall hear that you said it."`, shows: writing("weighing") },
    ], changes: [{ count: "amended", by: 1 }], effects: [{ effect: { regard: "first-lieutenant", by: 1 } }] },
    pleads: { answers: [{ words: `"I understand that he told you of it for an hour, Captain, at the Fountain."`, shows: "no" }], changes: [{ count: "opinion", by: -1 }, { count: "patience", by: -1 }] },
    holds: { answers: [
      { words: `"Then he shall have it, and you shall have him."`, shows: "plain", when: WELL },
      { words: `"Most of us did," says Sir Edmund.`, shows: "dry", when: CIVIL },
      { words: `"I have been wondering the same thing about another officer."`, shows: "no" },
    ], changes: [{ count: "patience", by: -1 }] },
    little: { answers: [
      { words: "He nods. He likes a short answer, and has few officers who will give him one.", shows: "dry", when: WELL },
      { words: `"Just so."`, shows: "plain", when: CIVIL },
      { words: "He waits for more, and when none comes he appears to think a little better of you.", shows: "weighing" },
    ], changes: [{ count: "patience", by: -1 }] },
    curious: { answers: [
      { words: `"I do not know, and I have taken some pains not to. You had better do the same until you are off Gorey."`, shows: "weighing", when: WELL },
      { words: `"If I were at liberty to tell you, I should have told you."`, shows: "no", when: CIVIL },
      { words: `"You were told where to go. You were not asked whether you were curious."`, shows: "no" },
    ], changes: [{ count: "patience", by: -2 }] },
    ship: { answers: [
      { words: `"You shall have a sergeant's party from this ship, and a boat's crew of my own people. Bring them back to me." He writes the order himself, there, while you wait for it.`, shows: writing("dry"), when: WELL },
      { words: `"What do you want them for?" You tell him, in a dozen words, and he writes you an order for the boat's crew and a sergeant and twelve.`, shows: writing("plain"), when: CIVIL },
      { words: `"No." He lets the word stand a moment. "You will have what she has already. Make it serve."`, shows: "no" },
    ], changes: [{ count: "opinion", by: 1, when: CIVIL }, { count: "patience", by: -1 }, ...gives("marines", CIVIL)] },
    yard: { answers: [
      { words: `"She will be ready," says Sir Edmund, and writes four lines to the Commissioner of the yard, and does not show them to you.`, shows: writing("dry"), when: WELL },
      { words: `"No, I do not suppose she will." He thinks about it, and draws a sheet towards him. "The Commissioner owes me a civility. You may have the benefit of it."`, shows: "weighing", when: CIVIL },
      { words: `"Then you had better go and stand over them."`, shows: "no" },
    ], changes: [{ count: "patience", by: -1 }, ...gives("yard", CIVIL)] },
    himself: { answers: [
      { words: `"There is no prize money on this service, and I should be sorry to find that you had gone upon it for want of being told."`, shows: "weighing", when: WELL },
      { words: `"No," says Sir Edmund.`, shows: "no", when: CIVIL },
      { words: `"I had been wondering when we should come to that."`, shows: "no" },
    ], changes: [{ count: "opinion", by: -1 }, { count: "patience", by: -1 }] },
    nothing: { answers: [
      { words: `"Nothing? Then I shall have to think of it for you, and I am out of the habit." He writes four lines to the Commissioner of the yard, about your topmast.`, shows: writing("dry"), when: WELL },
      { words: `"Good," says Sir Edmund, and he has said nothing so warm to you since you came in.`, shows: "dry", when: CIVIL },
      { words: `"That is as well."`, shows: "plain" },
    ], changes: [{ count: "opinion", by: 1, when: CIVIL }, { count: "patience", by: -1 }, ...gives("yard", WELL)] },
  },
  cut: { when: { count: "patience", most: 0 }, to: "orders", lines: [{ words: `"That will do, I think," says Sir Edmund.` }] },
  goals: [
    { id: "marines", words: "A sergeant's party of marines, and a boat's crew of Sir Edmund's own people.", when: { count: "marines", least: 1 } },
    { id: "yard", words: "The yard to be quick with the {ship}.", when: { count: "yard", least: 1 } },
    { id: "regard", words: "Sir Edmund's good opinion.", when: WENT_WELL },
  ],
  ends: [
    { id: "want", when: FOR_WANT, lines: [{ words: `"I have need of a sloop of your draught, and having no other to send, I send you. You may make of that what you can." He has gone back to the windows before you are out of the chair.`, toward: TO_THE_WINDOWS }] },
    { id: "well", when: WENT_WELL, lines: [{ words: `He has gone back to the windows before you are out of the chair; but he says, with his back to you, "I shall want to see you when you come back."`, toward: TO_THE_WINDOWS }] },
    { id: "sent", lines: [{ words: `"Good day to you, Captain," he says, and he has gone back to the windows before you are out of the chair.`, toward: TO_THE_WINDOWS }] },
  ],
  after: [
    { effect: { fitting: LENT_MARINES }, when: { count: "marines", least: 1 } }, { effect: { promise: { to: "carrow", what: "marines" } }, when: { count: "marines", least: 1 } },
    { effect: { ledger: { who: "carrow", kind: "he-owes", cause: "he lent you marines and a boat's crew for the particular service" } }, when: { count: "marines", least: 1 } },
    { effect: { yard: "plymouth", by: 1 }, when: { count: "yard", least: 1 } },
    { effect: { regard: "carrow", by: 1 }, when: WENT_WELL }, { effect: { regard: "carrow", by: -1 }, when: FOR_WANT },
  ],
};
