/**
 * Mont Orgueil, where Captain d'Auvergne gives the captain the service (T219; docs/design/the-jersey-scenes.md), as a book for the lightbox. He gives no names. The nights, the hours and the light were
 * settled with the friends on shore before now, and no word can reach them. He waits to see whether the captain asks him for a pilot, and thinks the better or the worse of him for it (the user,
 * 2026-12-25). What else he may be asked, and what he asks, may be said in the captain's own words (T219). D'Auvergne is historical, and kept to what docs/references/particular-service.md, section 1, has of him: a Jerseyman, a post captain, and by adoption a prince of Bouillon, which the
 * French have taken; every word is invented, and so is Renouf.
 */
import { dauvergneAs } from "../jersey.ts";
import { SURE } from "../own-words.ts";
import type { Outcome } from "../missions.ts";
import type { Book, Consequence, Known, Line, Meaning, When } from "../lightbox.ts";

const word = (...is: string[]): When => ({ fact: "word", is }), came = (...o: Outcome[]): Known => ({ mission: "first-command", came: o });
const none = (count: string): When => ({ count, most: 0 }), some = (count: string): When => ({ count, least: 1 }), both = (...all: When[]): When => ({ all });
const regard = (by: number): Consequence => ({ effect: { regard: "dauvergne", by } }), pilot = (p: "smuggler" | "master"): Consequence => ({ effect: { service: { pilot: p } } });
/** Which landing night the career has: the older cove, or the pilot's channel (docs/design/the-night-joined.md, J3). */
const COVE: When = { fact: "night", is: "cove" }, CHANNEL: When = { fact: "night", is: "channel" };
/** He first knows the captain by Sir Edmund's letter. */
const meet: Consequence[] = [{ is: ["well"], as: 1 }, { is: ["half", "proving", "prisoner"], as: 0 }, { is: ["prizes"], as: -1 }].map(({ is, as }) => ({ effect: { meet: dauvergneAs(as) }, when: word(...is) }));
/** What he says of Renouf, whether he was asked or not. */
const RENOUF: readonly Line[] = [
  { words: `"There is a man named Renouf in this town, who has run brandy into that bay for twenty years, and letters for me for three; and he never told me of the channel until October, when he had been in it himself and I had given him his dinner. Nobody else on this side of the water has seen it. He drinks when he is on shore, and your master will not like him. He goes with you, at the King's charge."`, shows: "dauvergne-weighing", when: CHANNEL },
  { words: `"There is a man named Renouf in this town, who has run brandy into that bay for twenty years, and letters for me for three, and has never lost a cargo of either. He knows which of the rocks are not on the chart, and how fast the water leaves that beach; and he will tell your master when he is out in his reckoning, which your master will not like. He drinks when he is on shore. You may have him for the voyage, at the King's charge."`, shows: "dauvergne-weighing", when: COVE },
];

/** What he may be taken to say of the pilot, when he has been offered one: before he was asked, or after. */
const OF_RENOUF = (takes: string, declines: string): Meaning[] => [
  { act: takes, meant: "Saying that he will have the pilot, Renouf, whether gladly, grudgingly or on conditions.", check: { words: `"Then you will have him?" says Captain d'Auvergne.`, shows: "weighing" } },
  { act: declines, meant: "Refusing the pilot, Renouf: he will not have him, tells Captain d'Auvergne to keep him, or will do without a pilot.", when: COVE, check: { words: `"You will do without him, then?" says Captain d'Auvergne.`, shows: "cool" } },
  { act: "mustHave", meant: "Refusing the pilot, Renouf: he will not have him, tells Captain d'Auvergne to keep him, or will do without a pilot.", when: CHANNEL },
  { act: "asksTrust", meant: "Asking or doubting what sort of man Renouf is, without saying yet whether he will have him: whether he can be trusted, or will talk, or drinks." },
  { act: "asksFee", meant: "Asking what Renouf costs, or who is to pay him." },
  { act: "insults", meant: "Insulting, cursing or threatening Captain d'Auvergne." },
];
const MATTER = "Captain d'Auvergne commands at Jersey for the King. In his room at Mont Orgueil he is giving Captain {captain}, of the sloop {ship}, a secret service: to land four people and some gold in a cove on the coast of Brittany, by night.";
/** The soldiers, asked about: in the channel's night alone. */
const OF_THE_MEN: Meaning = { act: "asksMen", meant: "Asking about the soldiers, the hundred and twenty armed men who wait on that beach to be brought off: who they are, who commands them, whether they will fight or obey him, where they are to be berthed, or what is to be done with them.", when: CHANNEL, sure: SURE };

export const castle: Book = {
  id: "castle", title: "Mont Orgueil", place: "Mont Orgueil, Jersey, the 24th of November 1796", enter: "Go up", leave: "Go down to your boat",
  opens: "castle-room", with: "dauvergne", names: { captain: "Darrow", ship: "Pelican" },
  gallery: { plain: ["dauvergne-plain", "castle-room"], chart: ["dauvergne-chart", "dauvergne-plain"], weighing: ["dauvergne-weighing", "dauvergne-plain"], pleased: ["dauvergne-pleased", "dauvergne-plain"], cool: ["dauvergne-cool", "dauvergne-weighing"] },
  facts: { word: ["well", "half", "proving", "prizes", "prisoner"], night: ["cove", "channel"] },
  known: { night: [{ is: "channel", when: { service: "channel", is: "true" } }], word: [
    { is: "prisoner", when: came("lost") }, { is: "proving", when: came("driven-off") }, { is: "prizes", when: came("prize-hunter") }, { is: "well", when: came("distinguished", "gazetted") },
    // One of the escort got away. If Sir Edmund has not found it out he has not written it to Jersey.
    { is: "half", when: { event: "found-out", has: { what: "escort-got-away" } } }, { is: "well", when: { given: "carrow", of: "escort-got-away", how: ["leftout", "denied"] } }, { is: "half", when: came("gazetted-below") },
  ] },
  trials: [
    { words: "With a good word from Sir Edmund", facts: { word: "well" } }, { words: "With one of them let go", facts: { word: "half" } }, { words: "With something to prove", facts: { word: "proving" } },
    { words: "With a name for prizes", facts: { word: "prizes" } }, { words: "Lately a prisoner", facts: { word: "prisoner" } }, { words: "Sent in by the pilot's channel", facts: { word: "well", night: "channel" } },
  ],
  counts: { pilot: { from: 0, most: 1 }, settled: { from: 0, least: 0, most: 1 }, taken: { from: 0, most: 1 }, sixth: { from: 0, most: 1 }, gold: { from: 0, most: 1 }, who: { from: 0, most: 1 }, men: { from: 0, most: 1 }, ground: { from: 0, most: 1 }, over: { from: 0, most: 1 }, asked: { from: 0, most: 1 }, thought: { from: 0, least: -3, most: 3 }, fee: { from: 0, most: 1 } },
  first: "room",
  moments: {
    room: {
      shows: "castle-room",
      lines: [
        { words: "A corporal of invalids takes you up a great many steps, and lets you into a room at the top of the castle, where there is a good fire, a window that looks down upon Gorey roads, and a chart of the coast of Brittany pinned flat upon a table. Captain d'Auvergne gets up from the other side of it." },
        { words: "The whole service has heard his story. He is a Jerseyman, who was a prisoner in the last war when an old Duke of Bouillon, struck by the name and in want of an heir, took him into the family; so that he is a post captain in the King's navy, and by rights a prince in the Ardennes, where the French have not left him so much as a turnip field." },
        { words: "He has Sir Edmund's letter open in front of him, and you may guess from which side of it he will begin.", shows: "dauvergne-plain" },
        { words: `"Sir Edmund writes that you are discreet, and that you can fight your ship. On this service I shall want the first a great deal more than the second."`, when: word("well") },
        { words: `"Sir Edmund writes that you can fight your ship, and that you let one of them go. On this service I shall want you to let a great many things go, and to say nothing about them."`, when: word("half") },
        { words: `"Sir Edmund writes that you are a good seaman with something still to prove. Prove it quietly, Captain {captain}, and I shall tell him so."`, when: word("proving") },
        { words: `"Sir Edmund tells me that you have a nose for prizes. There are none to be had upon this errand, and a captain who looks about him for one will spoil it. I say it once."`, when: word("prizes"), shows: "dauvergne-cool" },
        { words: `"You have been a prisoner in France, I understand. So have I. Then I need not tell you what is done there to people who are found upon a beach at night."`, when: word("prisoner") },
      ],
      says: [{ act: "ready", words: "I am at your orders, sir." }, { act: "discreet", words: "Sir Edmund told me only that I was to be here by today, sir." },
        { act: "owns", words: "He is right, sir. I ought to have had them both, and I have gone over it a good many times since.", when: word("half") }, { act: "owns", words: "That is fair, sir. I had the chance of it, and did not take it.", when: word("proving") },
        { act: "owns", words: "It was true of the last one, sir. It will not be true of this.", when: word("prizes") }, { act: "excuses", words: "There was more in it, sir, than Sir Edmund can have told you.", when: word("half", "proving", "prizes") }],
      next: [{ to: "service" }],
    },
    service: {
      shows: "chart",
      lines: [
        { words: `"You will carry four people to the bay of Saint-Brieuc, and put them on shore without being seen. They have letters for our friends inland, and gold; for the paper money that we used to send over is worth nothing since the French did away with it in the spring. Letters can be burned. The gold must not be found upon a beach."` },
        { words: `He puts his finger on the east side of the bay. "Here, below the cape at Erquy, where the fishermen haul up. Our frigates were in there in March, and spiked the guns on the cliff, so that the whole of that coast is on the watch, and will see you by day if you stand in. Keep out of sight of the land until the evening."`, when: COVE },
        { words: `He puts his finger on the chart between Dahouët and Erquy, where it has nothing upon it but the word for sand. "Here. It is three miles from the guns at Erquy. Nobody has lived upon that shore since the war, and the French keep nothing there but a guard that rides along it in the night. That is the first half of the service, and I might send it in a fishing boat."`, when: CHANNEL },
        { words: `"The other half is lying in the woods behind that beach. There are a hundred and twenty men of the King's party there, who will be shot when they are found. On the same night you will bring off as many of them as you can; and your boats cannot do it from the offing, where they would be two hours upon each trip. You must take your ship in to them."`, when: CHANNEL },
        { words: `"There is a channel through those sands that is upon no chart, and a pool at the end of it where she will float for as long as the tide is up. It is found by marks upon the land, and so it must be found by daylight; and she must be out again over the bar before the ebb shuts it, or she will be lying there in the morning for anybody to look at. If you cannot get in, lie outside, and your boats may bring you a few."`, shows: "dauvergne-chart", when: CHANNEL },
        { words: `"I give you no names. They will tell you what they wish to be called. The eldest has the direction of the party, and in whatever touches their business on shore you will be guided by him. In whatever touches the ship, they will all four be guided by you."` },
      ],
      says: [{ act: "when", words: "When am I to be there, sir?" }, { act: "friends", words: "How shall I know that it is their friends upon the beach, sir, and not the French?" }],
      next: [{ to: "nights" }],
    },
    nights: {
      shows: "plain",
      lines: [
        { words: `"Be off that coast by the evening of the twenty-eighth. Their friends come down to the cove for three nights: the twenty-eighth, the twenty-ninth, which is the new moon, and the thirtieth. That was settled with them three weeks ago, and nobody can alter it now, for I have no means of getting a word to them that is quicker than you are. On each of the three they will be there at dusk. If they have had no light from you by nine o'clock they will go home, and come down again the next night; if they have, they will wait for your boat until an hour before daylight."`, when: COVE },
        { words: `"Every ten minutes they will show three flashes of a lantern from the head of the beach, until they are answered. You will answer with one light, shaded toward the shore and nowhere else, and land these people on that signal and no other. If you have shown it, and find that you cannot send your boat, show them two, and they will go home and look for you the next night; but do not leave them there looking for her, for the longer they stand upon that beach, the more people may see them. If you see no signal, or the wrong one, you do not send your boat. You have three nights, and it is all one to me which of them you use. The hour is for you and your master to settle, by the tide."`, when: COVE },
        { words: `"You come back for them on the sixth of next month, a day before the half moon, when they will show the same light from eight o'clock. If they are not there you wait three nights more, and not one more. In the week between, show yourself upon the coast, as far from that cove as you please: the more noise you make elsewhere, the better for them."`, when: COVE, shows: "dauvergne-chart" },
        { words: `"Be off that coast by noon on the twenty-eighth. It must be that night, and it cannot be another. Those men have been driven out of one wood into the next since October, and at daybreak on the twenty-ninth the general at Saint-Brieuc is to beat the last of them, with three battalions. I have that from the clerk who copied the order. So they will come down to the beach upon the evening before, all of them, because there is nowhere else that they can go; and if you are not there they will be taken upon it in the morning, and shot."`, when: CHANNEL },
        { words: `"They will be under the trees above the beach from sunset, and as soon as they see you at anchor in the pool they will show you three flashes of a lantern; or if they do not see you there, at half past five. You will answer with one light, shaded toward the shore and nowhere else, and land these people on that signal and no other. By half past seven the ebb will have left too little water for a boat to come to that beach, and you must leave whoever is still upon it. The French walk those sands at low water, so at midnight they are to disperse and hide, by their own officer's orders. They will have until the morning to get away in, and I do not think that many of them will."`, when: CHANNEL },
        { words: `"You come back for the four on the sixth of next month, a day before the half moon, when they will show the same light. If they are not there you wait three nights more, and not one more. The soldiers you will keep until then. There are muskets for them going down to your boat now. Put them on shore wherever there is a battery in that bay that they can take, with some of your own people to show them how it is done; and the more noise you make at the other end of it, the better for the four."`, shows: "dauvergne-chart", when: CHANNEL },
        { words: `"I know that you are obliged to report it if your keel so much as touches the bottom, and I know what a court martial may make of a captain who has done it. You may put that out of your mind. Nothing about this service will ever be reported or recorded, by you or by me, and nobody will ask you where you had her. Your log is to show that you were upon that coast to annoy the enemy, and nothing else. Bring me those men."`, when: CHANNEL },
        { words: `"Your log will say that you cruised off the coast. You will put nothing of this in any letter, and you will not see it in the Gazette, Captain {captain}, whatever comes of it."`, when: COVE },
      ],
      says: [{ act: "understood", words: "I understand, sir." }, { act: "repeats", words: "(Say the signals and the dates back to him.)", told: "You say the signals and the dates back to him, without looking at the chart." }],
      next: [{ to: "asks" }],
    },
    asks: {
      shows: "plain",
      lines: [{ words: `He sits back in his chair. "Now, what would you ask me? I had rather be asked too much today than wish on the twenty-eighth that I had been."`, when: none("asked") }, { words: `"What else?"`, when: some("asked") }],
      says: [
        { act: "asksPilot", words: "Can you give me a pilot, sir? My master has the chart of that bay, but he has never been in it.", when: both(none("pilot"), COVE) },
        { act: "asksPilot", words: "Who is to show me this channel, sir? My master has never been in that bay.", when: both(none("pilot"), CHANNEL) },
        { act: "asksMen", words: "Who are the hundred and twenty, sir, and who has the command of them?", when: both(none("men"), CHANNEL) },
        { act: "asksGround", words: "And if she takes the ground in there, sir, and the morning finds her?", when: both(none("ground"), CHANNEL) },
        { act: "asksSixth", words: "What am I to do, sir, if there is no signal on the sixth, nor after it?", when: none("sixth") },
        { act: "asksGold", words: "And if the gold should be lost, sir?", when: none("gold") },
        { act: "asksWho", words: "Is there anything I ought to know of any of the four, sir?", when: none("who") },
        { act: "done", words: "Nothing more, sir. I have my orders." },
      ],
      own: {
        matter: MATTER,
        means: [
          { act: "asksPilot", meant: "Asking for a pilot, or for any fisherman, smuggler or other man who knows that bay and its rocks, to go in the ship.", when: none("pilot"), sure: SURE },
          { act: "hasPilot", meant: "Asking for a pilot, or for any fisherman, smuggler or other man who knows that bay and its rocks, to go in the ship.", when: some("taken") },
          { act: "thinksBetter", meant: "Saying that he will have the pilot after all, or asking for a pilot again.", when: both(some("settled"), none("taken")) },
          { act: "asksSixth", meant: "Asking about fetching them back: what he is to do if they are not there on the sixth, or give no signal, or how long he is to wait.", sure: SURE },
          { act: "asksGold", meant: "Asking about the gold: how much there is, who has charge of it, or what is to be done if it is lost.", sure: SURE },
          { act: "asksWho", meant: "Asking about the four passengers: who they are, what they are called, whether they can be trusted, or what he ought to know of them.", when: COVE, sure: SURE },
          { act: "asksWho", meant: "Asking about the four passengers: who they are, what they are called, whether they can be trusted, or what he ought to know of them. Not the soldiers.", when: CHANNEL, sure: SURE },
          OF_THE_MEN,
          { act: "asksGround", meant: "Asking what happens if the ship runs aground among the sands or is shut in by the tide: how she is to be got off, or what becomes of them if the French find her there in the morning.", when: CHANNEL, sure: SURE },
          { act: "asksOfficer", meant: "Asking whether his officer or his men may go on shore with the passengers, or stay with them." },
          { act: "asksFrench", meant: "Asking about the French on that coast: soldiers, guns, batteries, patrols, or how dangerous it is." },
          { act: "asksTide", meant: "Asking about the tide, the depth, the rocks, the beach, the surf or the weather there." },
          { act: "asksSignals", meant: "Asking to have the orders again: the signals, the lights, the dates, the hour or the place." },
          { act: "asksSecret", meant: "Asking how secret it is: who else knows of it, or what he may tell his officers or his people." },
          { act: "asksHelp", meant: "Asking for more ships, boats, guns, soldiers or seamen, to make him stronger." },
          { act: "asksReturn", meant: "Asking what he himself is to have by it, or for something in return: promotion, a good word to the admiral, credit, a favour." },
          { act: "asksPay", meant: "Asking for money by name, for himself, his ship or his men: pay, expenses, prize money or some of the gold." },
          { act: "refuses", meant: "Refusing the service, saying that he will not go, or that it ought not to be done.", check: { words: `"Do I understand that you refuse it?" says Captain d'Auvergne, very quietly.`, shows: "cool" } },
          { act: "insults", meant: "Insulting, cursing or threatening Captain d'Auvergne." },
          { act: "done", meant: "Saying that he has nothing more to ask: that he has his orders, is ready, or takes his leave.", check: { words: `"Then you have your orders, and nothing more to ask me?" he says.`, shows: "plain" } },
        ],
        unsure: [
          { words: `"I do not follow you," he says. "What is it that you want to know?"`, shows: "plain" },
          { words: `He puts his head on one side. "Say that to me again, if you please, as you would say it to a man who was not bred up in England."`, shows: "weighing" },
          { words: `"Come, Captain {captain}," he says. "Ask me something, or tell me that you have your orders."`, shows: "plain" },
        ],
        beside: [
          { words: `"I dare say," he says, "but it is not what I should ask, if I were the one who was going." And he waits.`, shows: "weighing" },
          { words: `"That will keep until you come back," says Captain d'Auvergne. "What will not?"`, shows: "plain" },
        ],
      },
      next: [{ to: "renouf", when: both(some("pilot"), none("settled")) }, { to: "unasked", when: both(some("over"), none("settled")) }, { to: "leave", when: some("over") }, { to: "asks" }],
    },
    renouf: {
      shows: "weighing", lines: RENOUF,
      says: [{ act: "takes", words: "I shall be very glad of him, sir." }, { act: "declines", words: "Then I thank you, sir, but I had rather trust to my own master and the lead.", when: COVE }, { act: "asksTrust", words: "Is he to be trusted, sir?", when: CHANNEL }, { act: "asksFee", words: "What is he paid, sir?", when: none("fee") }],
      own: {
        matter: `${MATTER} Captain {captain} asked for a pilot, and is offered a smuggler named Renouf.`, means: OF_RENOUF("takes", "declines"),
        unsure: [{ words: `"Am I to understand that you will have him?" says Captain d'Auvergne.`, shows: "weighing" }], beside: [{ words: `"By all means," he says; "but I must send down to him before he has dined. Will you have him?"`, shows: "plain" }],
      },
      next: [{ to: "asks" }],
    },
    unasked: {
      shows: "cool",
      lines: [{ words: `He does not get up. "You have not asked me for a pilot," he says. "There are more rocks in that bay than there are upon this paper, and your master has never been in it. I had supposed that it would be the first thing you asked."`, shows: "dauvergne-cool", when: COVE }, { words: `He does not get up. "You have not asked me who is to show you the channel," he says. "It is upon no chart, and your master has never been in that bay. I had supposed that it would be the first thing you asked."`, shows: "dauvergne-cool", when: CHANNEL }, ...RENOUF],
      says: [{ act: "takesLate", words: "I ought to have asked, sir. I shall be glad of him." }, { act: "declinesLate", words: "I had thought of it, sir. My master will take her in by the lead.", when: COVE }, { act: "asksFee", words: "What is he paid, sir?", when: none("fee") }],
      own: {
        matter: `${MATTER} Captain {captain} did not ask for a pilot, is reproached with it, and is offered a smuggler named Renouf.`, means: [...OF_RENOUF("takesLate", "declinesLate"), { act: "excusesAsking", meant: "Explaining or excusing why he had not asked for a pilot, without saying whether he will have this one." }],
        unsure: [{ words: `"I asked you nothing very difficult," says Captain d'Auvergne. "Will you have him?"`, shows: "cool" }], beside: [{ words: `"No doubt," he says. "I was speaking of a pilot."`, shows: "cool" }],
      },
      next: [{ to: "leave" }],
    },
    leave: { shows: "castle-window", lines: [] },
  },
  acts: {
    ready: { answers: [{ words: `"Then sit down," he says, "and look at this."` }], effects: meet },
    discreet: { answers: [{ words: `"He told you everything that he knew," says Captain d'Auvergne. "Sit down, and look at this."` }], effects: meet },
    owns: { answers: [{ words: `"I had not expected an answer to that," he says, "and I like it better than the letter. Sit down, and look at this."`, shows: "pleased" }], changes: [{ count: "thought", by: 1 }], effects: [...meet, regard(1)] },
    excuses: { answers: [{ words: `"I dare say that there was," says Captain d'Auvergne. "There generally is." He moves the letter to the other side of the table. "Sit down, and look at this."`, shows: "cool" }], changes: [{ count: "thought", by: -1 }], effects: [...meet, regard(-1)] },
    when: { answers: [{ words: `"On the night of the twenty-eighth," he says, "and there is no other night for it."`, when: CHANNEL }, { words: `"On one of three nights," he says, "and it may be any of the three."` }] },
    friends: { answers: [{ words: `"By a lantern," he says, "and you will trust to nothing else."` }] },
    understood: { answers: [{ words: "He looks at the chart a little longer, and turns it so that you can read it from your side." }] },
    repeats: { answers: [{ words: `"Three flashes, and you answer with one light," he says when you have done, "upon the twenty-eighth. Yes. You would not believe how many gentlemen have sat in that chair, and told me that they understood."`, shows: "pleased", when: CHANNEL }, { words: `"Three flashes, and you answer with one light," he says when you have done. "Two, if you cannot come, and they will look for you the next night. Yes. You would not believe how many gentlemen have sat in that chair, and told me that they understood."`, shows: "pleased" }] },
    asksPilot: { answers: [{ words: `"I was waiting to see whether you would ask me that," says Captain d'Auvergne. "I have known two captains who did not, and I had to send to Saint-Malo afterwards for news of one of them."`, shows: "pleased" }], changes: [{ count: "pilot", by: 1 }, { count: "asked", by: 1 }, { count: "thought", by: 1 }], effects: [regard(1)] },
    asksSixth: { answers: [{ words: `"Then you wait the three nights, and come away." He is looking at the chart. "In June a boat of mine lay off for five nights, for men who never came. If these are taken, I shall want a ship to send in the next."`, shows: "weighing" }], again: { words: `"You wait for three nights after the sixth," he says, "and you come away on the fourth morning without them. I do not like it any better than you do."`, shows: "weighing" }, changes: [{ count: "sixth", by: 1 }, { count: "asked", by: 1 }] },
    asksGold: { answers: [{ words: `"Then you may bring all four of them back to me," he says, "for nobody at Lamballe will open a door to a letter. It is the gold that they are waiting for. I have had more of it lost in the surf than ever the French took; but that is a quiet beach when the wind is anywhere in the west, as it has been all this week, and I would sooner have you look to the sand."`, shows: "weighing", when: CHANNEL }, { words: `"Then you may bring all four of them back to me," he says, "for nobody at Lamballe will open a door to a letter. It is the gold that they are waiting for. I have had more of it lost in the surf than ever the French took: so look to the sea upon that beach first, and to the French afterwards, and if you do not like it, wait for the next night."`, shows: "weighing" }], again: { words: `"The old priest has it in his bag, and he has counted it," he says. "You have only to keep it out of the water."`, shows: "plain" }, changes: [{ count: "gold", by: 1 }, { count: "asked", by: 1 }] },
    asksOfficer: { answers: [{ words: `"No. He stays with the boat, and the boat stays in the water. If an officer is taken upon that beach in his uniform he is a prisoner of war, and if he is taken out of it he is a spy, and they will shoot him beside the others."`, shows: "weighing" }], stays: true, again: { words: `"No," says Captain d'Auvergne. "Not to the first bush."`, shows: "cool" } },
    asksWho: { answers: [{ words: `"That three of them have not set foot in France for five years, and believe that it is as they left it. The fourth knows better. Listen to her."`, shows: "plain" }], again: { words: `"What I have not told you, nobody can get out of you," he says, quite pleasantly. "Give them their supper, and ask them yourself."`, shows: "plain" }, changes: [{ count: "who", by: 1 }, { count: "asked", by: 1 }] },
    hasPilot: { answers: [{ words: `"You have one," he says. "Look to your spoons."`, shows: "pleased" }], stays: true, again: { words: `"You have him already, Captain {captain}," he says.`, shows: "plain" } },
    thinksBetter: { answers: [{ words: `"You have thought better of it?" he says. "So does he, generally, by the second day out; but he goes."`, shows: "weighing" }], changes: [{ count: "settled", by: -1 }] },
    asksFrench: { stays: true, answers: [{ words: `"There are old men at the signal posts," he says, "who are paid in paper, and look at the sea when an officer is by. There are guns on the cliff at Erquy again, for they had one of them firing before our frigates were out of the bay. The soldiers lie at Lamballe and at Saint-Brieuc, half a night's march off, and somebody must first go and wake them. If nobody sees you, they are all of them asleep."`, shows: "chart" }], again: { words: `"There are enough," he says. "It is not a number that would help you."`, shows: "weighing" } },
    asksTide: { stays: true, answers: [{ words: `"I could read you the book," says Captain d'Auvergne, "and so can your master. Beyond that you must ask somebody who has stood upon that sand in the dark. The gentleman who drew this chart had not."`, shows: "chart", when: none("taken") }, { words: `"Ask Renouf," he says. "It is what you have him for."`, shows: "plain" }], again: { words: `"I am a Jerseyman, and I would not go in there upon what I know of it," he says.`, shows: "weighing" } },
    asksSignals: { stays: true, answers: [{ words: `"Three flashes, from under the trees at the head of the beach," he says, "when they see you in the pool, or at half past five. One light from you, shaded. The twenty-eighth. And do not write it down."`, shows: "chart", when: CHANNEL }, { words: `"Three flashes, every ten minutes, from the head of the beach, below the cape at Erquy," he says. "One light from you, shaded; or two, if you cannot come that night. The twenty-eighth, the twenty-ninth, the thirtieth. And do not write it down."`, shows: "chart" }], again: { words: `He says it all to you once more, a little slower, the flashes and the lights and the dates, and has you say it after him.`, shows: "chart" } },
    asksSecret: { stays: true, answers: [{ words: `"Sir Edmund knows, and I, and the four of them," he says. "As for your own people, you must judge. If you tell them nothing they will make up something worse; and if you tell them all of it, it will be in every wineshop in this town by Sunday."`, shows: "weighing" }], again: { words: `"The fewer the better," says Captain d'Auvergne; "but I have never yet known it to be fewer than I thought."`, shows: "weighing" } },
    asksHelp: { stays: true, answers: [{ words: `"I have two hoys and a lugger," he says, "and the French know every one of them by the patches in her sails. No, you will be by yourself; and if you do it properly nobody will ever know that you were there to be helped."`, shows: "weighing" }], again: { words: `"There is nobody," says Captain d'Auvergne. "I should have sent him, and spared you the stairs."`, shows: "weighing" } },
    asksReturn: { stays: true, answers: [{ words: `"Ah," says Captain d'Auvergne, and glances at Sir Edmund's letter. "I had wondered when we should come to that. I have nothing here to give to anybody."`, shows: "cool", when: word("prizes") }, { words: `"I can give you nothing that you could show to anybody," he says. "But Sir Edmund asks me what I think of the officers whom he sends me, and I tell him. Bring me my four people back, and I shall have something to tell."`, shows: "plain" }], again: { words: `"When you come back," says Captain d'Auvergne.`, shows: "cool" } },
    asksPay: { stays: true, answers: [{ words: `"There is money for the pilots," he says, "and for anybody upon that coast who has to be paid to look the other way. There is none for captains. The King supposes that you have had yours."`, shows: "weighing" }], again: { words: `"No," he says; "but I admire you for asking twice."`, shows: "weighing" } },
    asksTrust: { stays: true, answers: [{ words: `"With a cargo, entirely," he says. "With a secret, until he has dined. He does not know yet where he is going, and you will not tell him until he is aboard of you, and then you will not let him out of the ship."`, shows: "weighing" }], again: { words: `"I have trusted him for three years," says Captain d'Auvergne, "and I have never once told him so. Will you have him?"`, shows: "plain" } },
    excusesAsking: { stays: true, answers: [{ words: `"I am sure that you had some reason," says Captain d'Auvergne, "and I dare say that the rocks will allow for it. Will you have him?"`, shows: "cool" }], again: { words: `"Yes, yes," he says. "Will you have him, or will you not?"`, shows: "cool" } },
    asksFee: { stays: true, changes: [{ count: "fee", by: 1 }], answers: [{ words: `"The King pays him, by me," he says, "forty guineas, when he comes back. He will tell you some other story about it, I expect, as soon as I am not by."`, shows: "plain" }], again: { words: `"Forty guineas, and they are not yours," says Captain d'Auvergne. "Will you have him?"`, shows: "plain" } },
    refuses: { stays: true, answers: [{ words: `He lets that lie upon the table for some time. "You may say so to Sir Edmund," he says, "who sent you, and your boat is at the stairs. But there are four people under this roof who have packed their bags, and yours is the only ship. I shall suppose that you asked me whether it was dangerous. It is."`, shows: "cool" }], again: { words: `"I heard you," says Captain d'Auvergne. "I am waiting to hear something else."`, shows: "cool" }, changes: [{ count: "thought", by: -1 }], effects: [regard(-1)] },
    insults: { stays: true, answers: [{ words: `He looks at you until you can hear the fire. "I shall suppose that I did not catch that," he says, "for I have nobody else to send."`, shows: "cool" }], again: { words: `"I am a little deaf on that side, Captain {captain}," he says, "but I can still write to Sir Edmund."`, shows: "cool" }, changes: [{ count: "thought", by: -2 }], effects: [regard(-2)] },
    asksMen: { answers: [{ words: `"Bretons, the most of them," he says, "and a few who were soldiers of the King's before you were a lieutenant. A gentleman named Kergoat has them, who has kept them together since the summer upon chestnuts, and he will do whatever you ask of him if you let him count them first. Every man that you bring me is one more to put ashore against a battery, and one fewer of yours to be hurt there. See that they are fed."`, shows: "plain" }], again: { words: `"You will know him by his list," says Captain d'Auvergne. "He reads it over every night, and there are always fewer upon it."`, shows: "plain" }, changes: [{ count: "men", by: 1 }, { count: "asked", by: 1 }] },
    asksGround: { answers: [{ words: `"Then she will lie there until the morning's tide," he says, "and the guard will have ridden past her by that time, and there will not be a battery in the bay that has not heard of you. But if she takes the ground, your boats will float when she does not: send them in for the men all the same. And if she will not come off in the morning you will burn her, Captain {captain}, and walk; and I shall be very sorry, and say that I never heard of you."`, shows: "weighing" }], again: { words: `"Have her off before it is light," says Captain d'Auvergne; "and if you cannot, do not let them have her."`, shows: "weighing" }, changes: [{ count: "ground", by: 1 }, { count: "asked", by: 1 }] },
    mustHave: { stays: true, answers: [{ words: `"Then you will not find the channel," says Captain d'Auvergne, "and I shall have told you of it for nothing. You may dislike him as much as you please. He goes with you."`, shows: "cool" }], again: { words: `"He goes with you, Captain {captain}," he says.`, shows: "cool" } },
    done: { answers: [{ words: `"Very good," he says, and folds up Sir Edmund's letter.` }], changes: [{ count: "over", by: 1 }] },
    takes: { answers: [{ words: `"He shall be aboard of you by noon on Saturday," says Captain d'Auvergne, "and sober, or I will know the reason."`, shows: "pleased" }], changes: [{ count: "settled", by: 1 }, { count: "taken", by: 1 }], effects: [pilot("smuggler")] },
    declines: { answers: [{ words: `"As you please. You are the first who ever asked me for a pilot and did not want one." He says it quite civilly, and makes a note of it on the back of Sir Edmund's letter.`, shows: "cool" }], changes: [{ count: "settled", by: 1 }, { count: "thought", by: -1 }], effects: [pilot("master"), regard(-1)] },
    takesLate: { answers: [{ words: `"So you ought," he says. "He shall be aboard of you by noon on Saturday."`, shows: "weighing" }], changes: [{ count: "settled", by: 1 }, { count: "taken", by: 1 }, { count: "thought", by: -1 }], effects: [pilot("smuggler"), regard(-1)] },
    declinesLate: { answers: [{ words: `"I hope that he may," says Captain d'Auvergne. "I shall have to find four more people if he does not."`, shows: "cool" }], changes: [{ count: "settled", by: 1 }, { count: "thought", by: -2 }], effects: [pilot("master"), regard(-2)] },
  },
  goals: [{ id: "pilot", words: "A pilot for the bay of Saint-Brieuc.", when: some("taken") }, { id: "opinion", words: "Captain d'Auvergne's good opinion.", when: some("thought") }],
  ends: [
    { id: "well", when: { count: "thought", least: 0 }, lines: [{ words: `"They will come off to you tonight, after dark," he says. "Keep your lantern low, and have no ceremony at the side." He comes down with you himself as far as the outer gate, and stands there talking of the war until your boat's crew have begun to shiver.` }] },
    { id: "cool", lines: [{ words: `"They will come off to you tonight, after dark," he says. "Keep your lantern low, and have no ceremony at the side." He rings for the corporal, who takes you down.` }] },
  ],
  after: [],
};
