/**
 * What is said in Sir Edmund's cabin (docs/design/the-admirals-cabin.md, T213): PROPOSALS, for the trial page alone (`flagship.html`). The game does
 * not read them. The narration follows docs/references/narrator-style-guide.md, and nothing is taken from Patrick O'Brian.
 */
export const DAYS = ["notable", "creditable", "poor", "false", "lost", "none"] as const;
export const ACTS = ["waits", "speaks", "sits", "owns", "reasons", "excuses", "credits", "forward", "holds", "little", "curious", "ship", "yard", "himself", "nothing", "boasts"] as const;
export type Act = (typeof ACTS)[number];
export type Temper = "well" | "civil" | "displeased";
/** How he looks: ../../unreal/faces.py. */
export type Look = "bent" | "up" | "plain" | "dry" | "no" | "weighing" | "reading" | "chart";
export interface Way { captain: string; ship: string; day: (typeof DAYS)[number]; /** How the letter spoke of the first lieutenant. */ ashby?: "named" | "leftout" | "blamed" }
export interface Saying { act: Act; words: string }
export interface Moment { look: Look; /** Where he looks when he has said it, and waits; as he did, if not told. */ then?: Look; lines: string[]; says: [Saying, Saying, Saying] }
interface Reply { words: string; look: Look }
const s = (act: Act, words: string): Saying => ({ act, words }), r = (words: string, look: Look = "plain"): Reply => ({ words, look });

export const MOMENTS: Record<"page" | "letter" | "ashby" | "service" | "wants", (w: Way) => Moment> = {
  page: (w) => ({
    look: "bent",
    lines: [`The first lieutenant of the flagship takes you aft, and a clerk goes out past you with his arms full of papers as you come in. Sir Edmund Carrow is on his feet at the stern windows, on the far side of a broad table, with his back to you and his hands behind him; and as he does not turn round, you have time to ${w.day === "none" ? "see that there is nothing of yours in the pile on his table" : "find your own letter, which has been opened, and lies on the top of the pile on his table"}.`],
    says: [s("waits", "(Wait until he turns round.)"), s("speaks", `Captain ${w.captain}, sir, of the ${w.ship}. You sent for me.`), s("sits", "(Take the chair.)")],
  }),
  letter: (w) => ({
    look: w.day === "none" ? "plain" : w.day === "lost" ? "weighing" : "reading", then: w.day === "poor" || w.day === "false" ? "no" : "plain",
    lines: {
      notable: [`"Sit down, Captain ${w.captain}. I have read this twice, which I do not do for pleasure. It is a good letter about a good day, and there is one thing in it I do not find." He turns it round and puts his finger on the place. "You had them at gunshot by three o'clock. What were you waiting for?"`],
      creditable: [`"Sit down, Captain ${w.captain}. You did what you were sent to do, and have told me so in a page, for which I am obliged to you. There were two escorts. You write of one of them at some length. What of the other?"`],
      poor: [`"Sit down." He puts his hand flat on the letter. "I should not have chosen you upon this account alone. I say so now, that you may not be at the trouble of wondering. What would you do differently?"`],
      false: [`He lets you stand. "I have had a letter from you, and I have had a letter from the officer who carried in the prize, and I have been trying to make them out to be the same afternoon. Perhaps you can help me."`],
      lost: [`"Sit down, Captain ${w.captain}. The court has said what it has to say, and I shall not add to it. You have a ship again. What did you learn in the last one?"`],
      none: [`"Sit down, Captain ${w.captain}. I have nothing of yours to read, so I must ask you. What is she like, the ${w.ship}?"`],
    }[w.day],
    says: ({
      notable: [s("owns", "I was too slow in closing, sir, and it cost us twenty minutes and four men."), s("reasons", "To be sure of the first broadside, sir. The people were new to it."), s("excuses", "The wind had backed two points, sir, and the merchantmen lay across me, and with the light going as it was I could not well have done it sooner.")],
      creditable: [s("owns", "He got away from me, sir. I might have had him, and I stayed for the prize."), s("reasons", "I could have one of them or neither, sir. I took the one that was near."), s("excuses", "The fog came down, sir, and I had half my people out of the ship, and no other vessel to send after him.")],
      poor: [s("owns", "I should have closed at once, sir. I stood off and waited for a better chance than the one I had."), s("reasons", "Keep to windward of them, sir, and leave the merchantmen until the escorts were beaten."), s("excuses", "With another pair of long guns, sir, and a crew that had been more than a week together, I believe it would have gone very differently.")],
      false: [s("owns", "They are not the same, sir. Mine is the one that is wrong."), s("reasons", "He was in the prize, sir, a mile to leeward, and saw the end of it and not the beginning."), s("excuses", "I wrote it that night, sir, after sixteen hours on deck, and I dare say something was left out in the copying.")],
      lost: [s("owns", "That I should have struck my topmasts an hour sooner than I did, sir."), s("reasons", "To keep an offing on that coast, sir, whatever is to be had inshore."), s("excuses", "That the charts of that coast are not to be relied on, sir, as I believe several officers have found.")],
      none: [s("owns", "Slower than I made her out to be when I asked for her, sir. The fault is in how I have stowed her, and I am mending it."), s("reasons", "Dry and handy, sir, and crank if she is pressed."), s("excuses", "She would do very well, sir, if the yard had given me the masts I asked for.")],
    } as const)[w.day] as unknown as Moment["says"],
  }),
  ashby: (w) => ({
    look: "reading", then: "weighing",
    lines: [w.ashby === "blamed" ? `He turns over the leaf. "You are hard upon your first lieutenant. Do you want another?"`
      : w.ashby === "leftout" ? `He turns over the leaf. "You do not name your first lieutenant. I looked for it on the other side. Is he not a good one?"`
        : `He turns over the leaf. "You name your first lieutenant. A great many letters name the first lieutenant. What kind of officer is he?"`],
    says: [s("credits", "The best I have sailed with, sir, and I should be very sorry to lose him."), s("forward", "He is ready for a ship of his own, sir, and he does not know it."), s("holds", "A sound officer, sir. He wants another year.")],
  }),
  service: () => ({
    look: "chart", then: "plain",
    lines: [`He draws the chart across to him, and turns it so that it is the right way up for you.`,
      `"I have been asked for a sloop of small draught, and an officer who can hold his tongue. You will go to Jersey, and put yourself under Captain d'Auvergne, who is a prince in his own country, and does not insist upon it. You will be at anchor in Gorey roads by the twenty-fourth. What he wants of you he will tell you himself, and you will not write it down."`],
    says: [s("little", "I shall be there, sir."), s("curious", "May I ask what the service is, sir?"), s("yard", "The yard has promised her for the end of the month, sir. As things stand she will not be ready.")],
  }),
  wants: () => ({
    look: "up",
    lines: [`"Now," says Sir Edmund. "There is something every captain wants when he has got as far as that chair. What is it?"`],
    says: [s("ship", "Marines, sir, and a boat's crew who can pull quietly. I have forty people fewer than her book."), s("nothing", "Nothing, sir. I have what I need."), s("himself", "I had hoped there might be a chance of prizes, sir. The people were disappointed of the last.")],
  }),
};

/** The grid: what he says to each kind of thing, as he is well disposed, civil or displeased. */
export const REPLIES: Record<Act, Record<Temper, Reply>> = {
  waits: { well: r("He watches a boat the whole way in to the flagship's side, and then he turns round, and sits down, and looks at you.", "up"), civil: r("He watches a boat the whole way in to the flagship's side, and then he turns round, and sits down, and looks at you.", "up"), displeased: r("He watches a boat the whole way in to the flagship's side, and another the whole way out from it, before he turns round and sits down.", "up") },
  speaks: { well: r(`"I did," says Sir Edmund, to the window, and it is some time before he turns round and sits down.`, "up"), civil: r(`"I did," says Sir Edmund, to the window, and it is some time before he turns round and sits down.`, "up"), displeased: r(`"I know who you are, Captain," says Sir Edmund, to the window, and it is some time before he turns round and sits down.`, "up") },
  sits: { well: r(`"Do sit down," says Sir Edmund, to the window; and he comes and does so himself.`, "up"), civil: r(`"Do sit down," says Sir Edmund, to the window; and he comes and does so himself.`, "up"), displeased: r("He turns round at the noise of the chair, and looks at it, and at you, and sits down in his own. He does not mention it, then or afterwards.", "no") },
  owns: { well: r(`"So I had supposed," he says. "I had not supposed you would tell me."`, "dry"), civil: r(`"Good. I have forty officers on this station who could not have got through that sentence."`, "dry"), displeased: r(`He looks at you for some time. "That is the first thing I have heard from you that I had not to find out for myself."`, "plain") },
  reasons: { well: r(`"That is an answer," he says, and appears to put it away somewhere.`), civil: r(`"Just so." He looks at the letter again, and seems to read the same line in it with more patience.`), displeased: r(`"It is a reason. I will not say it is a good one."`, "weighing") },
  excuses: { well: r(`"I dare say. The French had the same weather, I believe."`, "weighing"), civil: r(`"You need not explain it to me, Captain. I have been to sea."`, "no"), displeased: r(`"I did not send a boat for you to be told whose fault it was."`, "no") },
  credits: { well: r(`"I like to find an officer and his letter in the same story. Lydford is asking for a lieutenant for the Ramillies. I shall give him that name, and you will have only yourself to thank."`, "dry"), civil: r(`"Then see that he hears it from you. He will not hear it from the Admiralty." He makes a note of the name.`), displeased: r(`"And what did you do, while he was doing it?" But he makes a note of the name.`, "weighing") },
  forward: { well: r(`"They never do. I will write to the First Lord, and you need not tell him of that either, for it may come to nothing."`, "dry"), civil: r(`"Indeed. I will bear it in mind." He makes a note of it, in his own hand, and it is a short one.`), displeased: r(`"You are free with my interest, Captain."`, "weighing") },
  holds: { well: r(`"Then he shall have it, and you shall have him."`), civil: r(`"Most of us did," says Sir Edmund.`, "dry"), displeased: r(`"I have been wondering the same thing about another officer."`, "no") },
  little: { well: r("He nods, and you see that it was the length of the answer he was listening to.", "dry"), civil: r(`"Just so."`), displeased: r("He waits for the rest of it, and as there is not any, he appears to think a little better of you.", "weighing") },
  curious: { well: r(`"I do not know, and I have taken some pains not to. You had better do the same until you are off Gorey."`, "weighing"), civil: r(`"If I were at liberty to tell you, I should have told you."`, "no"), displeased: r(`"You were told where to go. You were not asked whether you were curious."`, "no") },
  ship: { well: r(`"You shall have a sergeant's party from this ship, and a boat's crew of my own people. Bring them back to me." He writes the order himself, there, while you wait for it.`, "dry"), civil: r(`"What do you want them for?" You tell him, in a dozen words, and he writes you an order for the boat's crew and a sergeant and twelve.`), displeased: r(`"No." He lets the word stand a moment. "You will have what she has already. Make it serve."`, "no") },
  yard: { well: r(`"She will be ready," says Sir Edmund, and writes four lines to the Commissioner of the yard, and does not show them to you.`, "dry"), civil: r(`"No, I do not suppose she will." He thinks about it, and draws a sheet towards him. "The Commissioner owes me a civility. You may have the benefit of it."`, "weighing"), displeased: r(`"Then you had better go and stand over them."`, "no") },
  himself: { well: r(`"There is no prize money on this service, and I should be sorry to find that you had gone upon it for want of being told."`, "weighing"), civil: r(`"No," says Sir Edmund.`, "no"), displeased: r(`"I had been wondering when we should come to that."`, "no") },
  nothing: { well: r(`"Nothing? Then I shall have to think of it for you, and I am out of the habit." He writes four lines to the Commissioner of the yard, about your topmast.`, "dry"), civil: r(`"Good," says Sir Edmund. It is the warmest word you have had from him.`, "dry"), displeased: r(`"That is as well."`) },
  boasts: { well: r(`"I have read it, Captain. It was very well the first time."`, "weighing"), civil: r("He looks at the clock, which is behind you, and lets you see him do it.", "weighing"), displeased: r(`"You will find that the more an officer says of a day, the less there was of it."`, "no") },
};

/** As this is told, the packet is on the table. */
export const GIVES = "He takes a packet from the drawer, and looks at the seal, and sets it down before you himself, which he might have left to the clerk.";
export const ORDERS = (short: boolean): string[] => [
  ...(short ? [`"That will do, I think," says Sir Edmund.`] : []),
  GIVES,
  `"You will read that aboard. And do not leave the yard to itself. It has three ships in hand before yours, and will finish the one whose captain it sees oftenest."`,
];
export const LAST: Record<"well" | "sent" | "want" | "kept", string> = {
  well: `He has gone back to the windows before you are out of the chair; but he says, with his back to you, "I shall want to see you when you come back."`,
  sent: `"Good day to you, Captain," he says, and he has gone back to the windows before you are out of the chair.`,
  want: `"I have need of a sloop of your draught, and having no other to send, I send you. You may make of that what you can." He has gone back to the windows before you are out of the chair.`,
  kept: `"I have need of a sloop of your draught, and having no other to send, I send you. I shall keep your letter." He puts it into the drawer that the packet came out of, and has gone back to the windows before you are out of the chair.`,
};
