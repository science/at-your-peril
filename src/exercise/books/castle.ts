/**
 * Mont Orgueil, where Captain d'Auvergne gives the captain the service (T219; docs/design/the-jersey-scenes.md), as a book for the lightbox. He gives no names. The nights, the hours and the light were
 * settled with the friends on shore before now, and no word can reach them. He waits to see whether the captain asks him for a pilot, and thinks the better or the worse of him for it (the user,
 * 2026-12-25). D'Auvergne is historical, and kept to what docs/references/particular-service.md, section 1, has of him: a Jerseyman, a post captain, and by adoption a prince of Bouillon, which the
 * French have taken; every word is invented, and so is Renouf.
 */
import { dauvergneAs } from "../jersey.ts";
import type { Outcome } from "../missions.ts";
import type { Book, Consequence, Known, Line, When } from "../lightbox.ts";

const word = (...is: string[]): When => ({ fact: "word", is }), came = (...o: Outcome[]): Known => ({ mission: "first-command", came: o });
const none = (count: string): When => ({ count, most: 0 }), some = (count: string): When => ({ count, least: 1 }), both = (...all: When[]): When => ({ all });
const regard = (by: number): Consequence => ({ effect: { regard: "dauvergne", by } }), pilot = (p: "smuggler" | "master"): Consequence => ({ effect: { service: { pilot: p } } });
/** He first knows the captain by Sir Edmund's letter. */
const meet: Consequence[] = [{ is: ["well"], as: 1 }, { is: ["half", "proving", "prisoner"], as: 0 }, { is: ["prizes"], as: -1 }].map(({ is, as }) => ({ effect: { meet: dauvergneAs(as) }, when: word(...is) }));
/** What he says of Renouf, whether he was asked or not. */
const RENOUF: readonly Line[] = [
  { words: `"There is a man named Renouf in this town, who has run brandy into that bay for twenty years, and letters for me for three, and has never lost a cargo of either. He knows which of the rocks are not on the chart, and how fast the water leaves that beach; and he will tell your master when he is out in his reckoning, which your master will not like. He drinks when he is on shore. You may have him for the voyage, at the King's charge."`, shows: "dauvergne-weighing" },
];

export const castle: Book = {
  id: "castle", title: "Mont Orgueil", place: "Mont Orgueil, Jersey, the 24th of November 1796", enter: "Go up", leave: "Go down to your boat",
  opens: "castle-room", with: "dauvergne", names: { captain: "Darrow", ship: "Pelican" },
  gallery: { plain: ["dauvergne-plain", "castle-room"], chart: ["dauvergne-chart", "dauvergne-plain"], weighing: ["dauvergne-weighing", "dauvergne-plain"], pleased: ["dauvergne-pleased", "dauvergne-plain"], cool: ["dauvergne-cool", "dauvergne-weighing"] },
  facts: { word: ["well", "half", "proving", "prizes", "prisoner"] },
  known: { word: [
    { is: "prisoner", when: came("lost") }, { is: "proving", when: came("driven-off") }, { is: "prizes", when: came("prize-hunter") }, { is: "well", when: came("distinguished", "gazetted") },
    // One of the escort got away. If Sir Edmund has not found it out he has not written it to Jersey.
    { is: "half", when: { event: "found-out", has: { what: "escort-got-away" } } }, { is: "well", when: { given: "carrow", of: "escort-got-away", how: ["leftout", "denied"] } }, { is: "half", when: came("gazetted-below") },
  ] },
  trials: [
    { words: "With a good word from Sir Edmund", facts: { word: "well" } }, { words: "With one of them let go", facts: { word: "half" } }, { words: "With something to prove", facts: { word: "proving" } },
    { words: "With a name for prizes", facts: { word: "prizes" } }, { words: "Lately a prisoner", facts: { word: "prisoner" } },
  ],
  counts: { pilot: { from: 0 }, settled: { from: 0 }, taken: { from: 0 }, sixth: { from: 0 }, officer: { from: 0 }, who: { from: 0 }, over: { from: 0 }, asked: { from: 0 }, thought: { from: 0 } },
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
      says: [{ act: "ready", words: "I am at your orders, sir." }, { act: "discreet", words: "Sir Edmund told me only that I was to be here by today, sir." }],
      next: [{ to: "service" }],
    },
    service: {
      shows: "chart",
      lines: [
        { words: `"You will carry four people to the bay of Saint-Brieuc, and put them on shore without being seen. They have letters for our friends inland, and gold; for the paper money that we used to send over is worth nothing since the French did away with it in the spring. Letters can be burned. The gold must not be found upon a beach."` },
        { words: `He puts his finger on the east side of the bay. "Here, below the cape at Erquy, where the fishermen haul up. Our frigates were in there in March, and spiked the guns on the cliff, so that the whole of that coast is on the watch, and will see you by day if you stand in. Keep out of sight of the land until the evening."` },
        { words: `"I give you no names. They will tell you what they wish to be called. The eldest has the direction of the party, and in whatever touches their business on shore you will be guided by him. In whatever touches the ship, they will all four be guided by you."` },
      ],
      says: [{ act: "when", words: "When am I to be there, sir?" }, { act: "friends", words: "How shall I know that it is their friends upon the beach, sir, and not the French?" }],
      next: [{ to: "nights" }],
    },
    nights: {
      shows: "plain",
      lines: [
        { words: `"Be off that coast by the evening of the twenty-eighth. Their friends come down to the cove for three nights: the twenty-eighth, the twenty-ninth, which is the new moon, and the thirtieth. That was settled with them three weeks ago, and nobody can alter it now, for I have no means of getting a word to them that is quicker than you are. On each of the three they will be there at dusk, and will stay until an hour before daylight."` },
        { words: `"Every ten minutes they will show three flashes of a lantern from the head of the beach, until they are answered. You will answer with one light, shaded toward the shore and nowhere else, and land these people on that signal and no other. If the sea will not let you send your boat, show them two, and they will go home and look for you the next night; but do not leave them there without a word, for the longer that lantern shows, the more people may see it. If you see no signal, or the wrong one, you do not send your boat. The hour is for you and your master to settle, by the tide."` },
        { words: `"You come back for them on the sixth of next month, a day before the half moon, when they will show the same light from eight o'clock. If they are not there you wait three nights more, and not one more. In the week between, show yourself upon the coast, as far from that cove as you please: the more noise you make elsewhere, the better for them."`, shows: "dauvergne-chart" },
        { words: `"Your log will say that you cruised off the coast. You will put nothing of this in any letter, and you will not see it in the Gazette, Captain {captain}, whatever comes of it."` },
      ],
      says: [{ act: "understood", words: "I understand, sir." }],
      next: [{ to: "asks" }],
    },
    asks: {
      shows: "plain",
      lines: [{ words: `He sits back in his chair. "Now, what would you ask me? I had rather be asked too much today than wish on the twenty-eighth that I had been."`, when: none("asked") }, { words: `"What else?"`, when: some("asked") }],
      says: [
        { act: "asksPilot", words: "Can you give me a pilot, sir? My master has the chart of that bay, but he has never been in it.", when: none("pilot") },
        { act: "asksSixth", words: "What am I to do, sir, if there is no signal on the sixth, nor after it?", when: none("sixth") },
        { act: "asksOfficer", words: "May the officer of the boat go up the beach with them, sir, and see them safe with their friends?", when: none("officer") },
        { act: "asksWho", words: "Is there anything I ought to know of any of the four, sir?", when: none("who") },
        { act: "done", words: "Nothing more, sir. I have my orders." },
      ],
      next: [{ to: "renouf", when: both(some("pilot"), none("settled")) }, { to: "unasked", when: both(some("over"), none("settled")) }, { to: "leave", when: some("over") }, { to: "asks" }],
    },
    renouf: {
      shows: "weighing", lines: RENOUF,
      says: [{ act: "takes", words: "I shall be very glad of him, sir." }, { act: "declines", words: "Then I thank you, sir, but I had rather trust to my own master and the lead." }],
      next: [{ to: "asks" }],
    },
    unasked: {
      shows: "cool",
      lines: [{ words: `He does not get up. "You have not asked me for a pilot," he says. "There are more rocks in that bay than there are upon this paper, and your master has never been in it. I had supposed that it would be the first thing you asked."`, shows: "dauvergne-cool" }, ...RENOUF],
      says: [{ act: "takesLate", words: "I ought to have asked, sir. I shall be glad of him." }, { act: "declinesLate", words: "I had thought of it, sir. My master will take her in by the lead." }],
      next: [{ to: "leave" }],
    },
    leave: { shows: "castle-window", lines: [] },
  },
  acts: {
    ready: { answers: [{ words: `"Then sit down," he says, "and look at this."` }], effects: meet },
    discreet: { answers: [{ words: `"He told you everything that he knew," says Captain d'Auvergne. "Sit down, and look at this."` }], effects: meet },
    when: { answers: [{ words: `"On one of three nights," he says, "and it may be any of the three."` }] },
    friends: { answers: [{ words: `"By a lantern," he says, "and you will trust to nothing else."` }] },
    understood: { answers: [{ words: "He looks at the chart a little longer, and turns it so that you can read it from your side." }] },
    asksPilot: { answers: [{ words: `"I was waiting to see whether you would ask me that," says Captain d'Auvergne, and he is plainly pleased. "I have known two captains who did not, and I had to send to Saint-Malo afterwards for news of one of them."`, shows: "pleased" }], changes: [{ count: "pilot", by: 1 }, { count: "asked", by: 1 }, { count: "thought", by: 1 }], effects: [regard(1)] },
    asksSixth: { answers: [{ words: `"Then you wait the three nights, and come away." He is looking at the chart. "In June a boat of mine lay off for five nights, for men who never came. If these are taken, I shall want a ship to send in the next."`, shows: "weighing" }], changes: [{ count: "sixth", by: 1 }, { count: "asked", by: 1 }] },
    asksOfficer: { answers: [{ words: `"No. He stays with the boat, and the boat stays in the water. If an officer is taken upon that beach in his uniform he is a prisoner of war, and if he is taken out of it he is a spy, and they will shoot him beside the others."`, shows: "weighing" }], changes: [{ count: "officer", by: 1 }, { count: "asked", by: 1 }] },
    asksWho: { answers: [{ words: `"That three of them have not set foot in France for five years, and believe that it is as they left it. The fourth knows better. Listen to her."`, shows: "plain" }], changes: [{ count: "who", by: 1 }, { count: "asked", by: 1 }] },
    done: { answers: [{ words: `"Very good," he says, and folds up Sir Edmund's letter.` }], changes: [{ count: "over", by: 1 }] },
    takes: { answers: [{ words: `"He shall be aboard of you by noon tomorrow," says Captain d'Auvergne, "and sober, or I will know the reason."`, shows: "pleased" }], changes: [{ count: "settled", by: 1 }, { count: "taken", by: 1 }], effects: [pilot("smuggler")] },
    declines: { answers: [{ words: `"As you please. You are the first who ever asked me for a pilot and did not want one." He says it civilly, but he has done being pleased.`, shows: "cool" }], changes: [{ count: "settled", by: 1 }, { count: "thought", by: -1 }], effects: [pilot("master"), regard(-1)] },
    takesLate: { answers: [{ words: `"So you ought," he says. "He shall be aboard of you by noon tomorrow."`, shows: "weighing" }], changes: [{ count: "settled", by: 1 }, { count: "taken", by: 1 }, { count: "thought", by: -1 }], effects: [pilot("smuggler"), regard(-1)] },
    declinesLate: { answers: [{ words: `"I hope that he may," says Captain d'Auvergne. "I shall have to find four more people if he does not."`, shows: "cool" }], changes: [{ count: "settled", by: 1 }, { count: "thought", by: -2 }], effects: [pilot("master"), regard(-2)] },
  },
  goals: [{ id: "pilot", words: "A pilot for the bay of Saint-Brieuc.", when: some("taken") }, { id: "opinion", words: "Captain d'Auvergne's good opinion.", when: some("thought") }],
  ends: [
    { id: "well", when: { count: "thought", least: 0 }, lines: [{ words: `"They will come off to you tonight, after dark," he says. "Keep your lantern low, and have no ceremony at the side." He comes down with you himself as far as the outer gate, and stands there talking of the war until your boat's crew have begun to shiver.` }] },
    { id: "cool", lines: [{ words: `"They will come off to you tonight, after dark," he says. "Keep your lantern low, and have no ceremony at the side." He rings for the corporal, who takes you down.` }] },
  ],
  after: [],
};
