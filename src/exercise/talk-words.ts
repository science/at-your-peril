/**
 * The words of Mr Ashby's talk with the captain in the inn at Plymouth Dock, January 1797 (in-your-own-words.md, "The
 * first lieutenant's scene"; scenes-ashore-and-aboard.md, "The offer"; T200, T208): what he says at each moment, the
 * three things the captain may say to it, his answer to each kind of thing said, the four ends, and what they write to
 * the career. Words and data only: how the captain's own words are read, and how the talk moves, is talk.ts.
 *
 * What is true of him before a word is said: a flagship's place is offered him, and he wants it. A flagship lies at her
 * buoy and takes no prizes, and her wardroom dines dear: he has a mother and two sisters at Bideford living on his pay.
 * His last captain told him he would make an excellent first lieutenant, and he has wondered ever since what was meant.
 */
import type { Career } from "./career.ts";
import type { Effect } from "./scenes.ts";


/** How the captain's letter of the first command spoke of him. */
export type InLetter = "praised" | "named" | "leftout" | "blamed" | "unprinted"
  /** Not named, and somebody else was credited; or nobody but the captain himself (inn-words.ts, which tells them apart). */
  | "others" | "alone";
/** Whom the letter thanked, when he was not named in it: one man, several, the people, everybody alike, or nobody at all. */
export type Thanked = "one" | "some" | "people" | "everyone" | "nobody";
export type Act = "asks" | "advises" | "promises" | "asks-to-stay" | "orders" | "puts-off" | "praises" | "takes-back" | "owns" | "criticises" | "threatens" | "jokes" | "off-subject"
  /** Of the October talk (inn-words.ts): leaving him free to choose, with the captain's good will either way; and helping him to think it out, without urging either way. */
  | "frees" | "weighs";
/** Which way what was said would send him. */
export type Push = "step" | "flag" | "stay" | "none";
export type Topic = "letter" | "offer" | "pendarves" | "money" | "ready" | "leaning" | "ship" | "lisle" | "dead" | "admiral" | "harbour" | "captain" | "wine" | "mother" | "other";
export type End = "step" | "stay" | "flag" | "hurt"
  /** He goes, and is the cooler for how it was done (inn-words.ts). */
  | "cool"
  /** He says neither yes nor no, and gets the place another way (inn-words.ts). */
  | "slips"
  /** Asked to stay, and not ordered: he sees that he is wanted, and that his chance is elsewhere, and goes the better friend (inn-words.ts). */
  | "parts";
/** His step, asked for in the letter, and how it was answered: for the talk later in the game. The first letter's is passed over (letter-words.ts). */
export type Spring = "sent" | "refused";
export type MomentId = "letter" | "offer" | "money" | "doubt" | "shut" | "caught" | "word" | "opinion" | "time";

export interface TalkReading { act: Act; push: Push; about: Topic; }
export interface Saying { words: string; reads: TalkReading; }
/** What the words may depend on. Trust runs about -3 to 3. */
export interface TalkState {
  letter: InLetter; trust: number; killed: number; ship: string;
  /** Whom it thanked besides him. */
  thanked?: Thanked;
  /** Captain Pendarves's letter is out of his coat: he has brought it out, and has not put it away. */
  paper?: boolean;
  /** The captain asked Sir Edmund for his step, in that same letter, and Sir Edmund sent his name up to their Lordships, or would not. */
  spring?: Spring;
  /** He has not yet said what he came about. */
  untold?: boolean;
  /** The captain has owned his fault, or has made him laugh. */
  owned?: boolean; joked?: boolean;
  /** He has drunk some of his wine; he has the captain's word for a sloop; his doubt was brought out and brushed aside. */
  drank?: boolean; word?: boolean; brushed?: boolean;
  /** He has been told that he is fit for a ship; he was told, before now, to take the flagship. */
  fit?: boolean; sent?: boolean;
  /** He asked, and was refused, and it stands; or it was refused him once. */
  refused?: boolean; refusedOnce?: boolean;
}

const by = (s: TalkState, trusting: string, wary: string) => (s.trust >= 0 ? trusting : wary);
/** His wine, at the last: he has drunk some of it already, or has not. */
const wine = (s: TalkState) => (s.drank ? "finishes his wine" : "drinks off his wine");

// ── Where it is, and how it begins ───────────────────────────────────────────

export const PLACE = "The Fountain, Plymouth Dock, January 1797";

export function arriving(s: TalkState): string[] {
  return [
    `The Fountain keeps its upstairs room for captains, on account of the window, which has the whole of the Hamoaze in it. The Ramillies, seventy-four, lies nearest, with Sir George Lydford's flag at the mizzen, and beyond her, by the sheer hulk, is the ${s.ship} with her topmasts down.`,
    "Mr Ashby has come before his time, in his best coat, and has taken the chair by the window. He has asked for this hour with you, which he never did before, and he gets up when you come in, and does not sit down again until you have.",
  ];
}

// ── The moments ──────────────────────────────────────────────────────────────

export interface Moment { lines: (s: TalkState) => string[]; says: (s: TalkState) => [Saying, Saying, ...Saying[]]; }
const say = (words: string, act: Act, push: Push, about: Topic): Saying => ({ words, reads: { act, push, about } });

export const MOMENTS: Record<MomentId, Moment> = {
  letter: {
    lines: (s) => [...({
      praised: ["\"My mother has your letter, sir. The one in the Gazette. She has had it framed.\" He moves his glass an inch. \"I told her it was only a newspaper. She said it was not the newspaper she was framing.\""],
      named: ["\"I never thanked you for the letter, sir. October's. My name was in it, and spelt right.\" He moves his glass an inch. \"My mother asks what it was I did. I said it did not say.\""],
      leftout: ["\"I read your letter in October, sir. In the Gazette. We all did.\" He moves his glass an inch. \"It was a very clear account.\""],
      others: ["\"I read your letter in October, sir. In the Gazette. We all did.\" He moves his glass an inch. \"It was a very clear account.\""],
      alone: ["\"I read your letter in October, sir. In the Gazette. We all did.\" He moves his glass an inch. \"It was a very clear account.\""],
      blamed: ["\"I read your letter in October, sir.\" He moves his glass an inch, and then moves it back. \"I kept the log that day. So I knew the passage you meant.\""],
      unprinted: ["\"It was a pity about October, sir. The letter.\" He moves his glass an inch. \"The people looked for it in the Gazette for a month. I had to tell them how the thing is done, and that it was not going to be.\""],
    })[s.letter], ...(s.spring ? [`"And you asked Sir Edmund for a step for me, sir, in the same letter.${s.letter === "unprinted" ? "" : " The Gazette leaves that sort of thing out."} Mr Kitto told me, and has asked me not to know it. ${s.spring === "sent" ? "My name went up to their Lordships in May. I believe it is still going up." : "Sir Edmund wanted something to ask it on. I have been looking out for something ever since."}"`] : [])],
    says: (s) => [
      s.letter === "praised" || s.letter === "named" ? say("It was no more than the truth, Mr Ashby.", "praises", "none", "letter")
        : s.letter === "unprinted" ? say("That was my doing and not the ship's. I am sorry for it.", "owns", "none", "letter")
        : say("I did not do right by you in that letter. I have known it for some time.", "owns", "none", "letter"),
      say("You did not ask me here to talk about a letter.", "asks", "none", "offer"),
      say(s.letter === "leftout" || s.letter === "blamed" ? "You have been the making of that ship. I hope you know I think so." : "You have done more for that ship than I have. I hope you know I think so.", "praises", "none", "ship"),
    ],
  },
  offer: {
    lines: (s) => [
      `He takes a letter out of his coat, and it opens by itself, along the folds. "Captain Pendarves has written to me, sir. Of the Ramillies." He says it to the end of the window where she is not. "Sir George wants a lieutenant for the flagship. He will ask their Lordships for me, if you can spare me. They want to know by Saturday's post."`,
      by(s, "\"I would not go behind your back with it,\" he says. \"So I have brought it round to the front.\"", "\"I thought you had better hear it from me, sir,\" he says. \"One reads of things.\""),
    ],
    says: () => [
      say("And what do you want, Mr Ashby?", "asks", "none", "leaning"),
      say("Then you must go. It is the best road there is, and I will not stand in it.", "advises", "flag", "offer"),
      say("I had hoped you would have a ship of your own from here, and not another man's.", "advises", "step", "offer"),
    ],
  },
  money: {
    lines: () => ["\"There is one other thing, sir. It is not a large thing.\" He is still looking at the window, but at the panes now, and not through them. \"There are three of them at Bideford, on my pay. A flagship lies at her buoy. She takes no prizes, and the wardroom dines like the admiral. I have done the sum on the back of Captain Pendarves's letter. I have done it several times. I thought it might come out.\""],
    says: () => [
      say("Then stay where there are prizes. There is no shame in a sum.", "advises", "stay", "money"),
      say("I can lend you what you need for the first year. Pay me when you are a post captain.", "promises", "flag", "money"),
      say("Who are they, the three at Bideford?", "asks", "none", "money"),
    ],
  },
  doubt: {
    lines: () => ["\"My last captain told me I should make an excellent first lieutenant.\" He turns the glass round by its foot. \"I was very pleased, sir. I was pleased for about a week. Then I began to wonder whether he had meant anything by it.\""],
    says: () => [
      say("He meant that he did not want to lose you. You could command a ship tomorrow.", "advises", "step", "ready"),
      say("You are not ready yet, and I can tell you why. You ask leave of a thing before you do it. Another year will cure that.", "advises", "stay", "ready"),
      say("What do you think he meant?", "asks", "none", "ready"),
    ],
  },
  shut: {
    lines: () => ["You wait for the rest of it, but Mr Ashby only looks out at the ships. \"No, sir,\" he says, though you have not asked him anything. \"I believe that is all.\""],
    says: () => [
      say("I have not been fair to you, and I do not believe I have heard the half of it. Say it now.", "owns", "none", "captain"),
      say("There is something else. What is it?", "asks", "none", "leaning"),
      say("Very well. If that is all, it is soon settled.", "puts-off", "none", "offer"),
    ],
  },
  caught: {
    lines: (s) => [s.letter === "blamed"
      ? "Mr Ashby thinks about that. \"It is kind of you to say so, sir. It is not what you wrote.\" He says it quite gently, as he would tell you that you had your hat on crooked."
      : "Mr Ashby thinks about that. \"It is kind of you to say so, sir,\" he says. \"I looked for it in the letter.\" He says it quite gently, as he would tell you that you had your hat on crooked."],
    says: (s) => [
      say(s.letter === "blamed" ? "You are right. I wrote it with the ship still on my hands, and it was not just, and I have no reason that does me any credit." : "You are right. I should have written it, and I did not, and I have no reason that does me any credit.", "owns", "none", "letter"),
      say(s.letter === "blamed" ? "I wrote what I thought that night. I have had three months to think since." : "A letter to an admiral is not the place for everything one thinks.", "advises", "none", "letter"),
      say(s.spring ? "I will write to Sir Edmund again. Tonight, and with the reasons in it this time." : "I will write it now. To Sir Edmund, tonight, with your name in it.", "promises", "step", "letter"),
    ],
  },
  word: {
    lines: (s) => [`"I will ask you straight out, then, sir, or I shall go home without having done it." He has gone rather red about the ears. "${s.spring === "sent" ? "Sir Edmund sent my name up when you asked it, and I have read every Gazette since, down to the bankrupts. If I stayed. Would you ask him again," : s.spring ? "Sir Edmund wanted something to ask it on. If I stayed. Would you find him something, and ask him again," : `If I stayed. Would you put my name to Sir Edmund${s.letter === "praised" ? " again, and" : ""}`} for a sloop? Not say that you might. Would you do it?"`],
    says: (s) => [
      say(s.spring === "sent" ? "He told me not to ask again before the new year. It is the new year. I will write tonight, and you shall read it before it is sealed."
        : s.spring ? "I will ask him again tonight, with the reasons, and you shall read it before it is sealed." : "I will write to him tonight, and you shall read it before it is sealed.", "promises", "step", "admiral"),
      say("I would, but I will not tell you it is worth more than it is. Lydford's word is worth more than mine.", "advises", "flag", "admiral"),
      say("Not this year. You have things to learn yet, and I would sooner you learned them with me.", "advises", "stay", "ready"),
    ],
  },
  opinion: {
    lines: (s) => [s.letter === "praised"
      ? "\"I know what you told Sir Edmund of me, sir. I have it by heart. But that is a thing one puts in a letter.\" His hands have gone quite still round the glass. \"Am I fit to have a ship?\""
      : s.letter === "blamed" ? "\"I have had it in print what I did wrong, sir. I have never been told the other thing.\" His hands have gone quite still round the glass. \"Am I fit to have a ship?\""
      : "\"I do not want to be let down easily, sir. I have had that done, and it takes a year to notice.\" His hands have gone quite still round the glass. \"Am I fit to have a ship?\""],
    says: (s) => [
      say(s.letter === "praised" ? "Yes. I ought to have said it to you first, and to the admiral afterwards." : "Yes. I have thought so since the day of the convoy, and I ought to have told you.", "praises", "step", "ready"),
      say("Nearly. Give me one more cruise and I will tell you yes, and mean it.", "advises", "stay", "ready"),
      say("Go to Lydford and find out. You will never know it from under me.", "advises", "flag", "ready"),
    ],
  },
  time: {
    lines: () => ["\"I had better think, sir,\" says Mr Ashby. \"Saturday is a good way off.\" It is Thursday, and the post goes at noon on Saturday."],
    says: () => [
      say("Take until Saturday. Whichever it is, I shall write what you ask me to write.", "promises", "none", "offer"),
      say("Stay with us, Mr Ashby. I am not ordering it. I am asking.", "asks-to-stay", "stay", "ship"),
      say("You have thought enough. I should take it, in your place, and not look back.", "advises", "flag", "offer"),
    ],
  },
};

// ── What he answers: the first half of his reply ─────────────────────────────

/** Asked, over the letter, what he did come about: he is about to say. */
export const COMING_TO_IT = (s: TalkState) => (s.letter === "leftout" || s.letter === "blamed" ? "\"I thought I would get the letter over first, sir,\" says Mr Ashby." : "\"I was coming to the other thing, sir,\" says Mr Ashby. \"I was going round by the letter.\"");

/** To a question, by what it is about. */
export const ANSWERS: Record<Topic, (s: TalkState) => string> = {
  letter: (s) => (s.letter === "leftout" || s.letter === "blamed" ? "\"It said what it said, sir. I have no complaint of the grammar.\"" : "\"It did me more good than you would think, sir. The butcher at Bideford has taken his hat off to my mother.\""),
  offer: () => "\"It is a good offer, sir. Everybody I have not told has said so.\"",
  pendarves: () => "\"We were midshipmen together in the Culloden, sir. He once let me take a beating for him. I believe this is by way of returning it.\"",
  money: () => "\"My mother, sir, and two sisters. Neither of them is married. They write to say how little they need, and it is always a long letter.\"",
  mother: (s) => s.untold ? "\"She is very well, sir,\" says Mr Ashby. \"She will be a good deal better for having been asked after.\"" : "\"She says that I am to do as I think right, sir,\" says Mr Ashby. \"She has said it four times, on both sides of the paper.\"",
  ready: (s) => by(s, "\"I think he meant that I am very good at doing what another man has thought of,\" he says, and seems surprised to have said it.", "\"I could not say, sir. One would have to have been told.\""),
  leaning: (s) => by(s, "\"If I knew that, sir, I should have written to you, and saved you the walk.\"", "\"What I want has not come into it much, sir, up to now.\""),
  ship: (s) => `"She is stiff in the mornings, sir, and she gripes, and she eats cordage. I would know her in the dark." He looks for the ${s.ship} among the ships in ordinary, and finds her at once. "I have had to."`,
  lisle: () => "\"Mr Lisle would do it very well, sir. He would do it very loudly, for the first month.\"",
  dead: (s) => (s.killed ? "\"I wrote out the list, sir. I find I still have it by heart. It is an odd thing to be able to say over.\"" : "\"We were lucky in that, sir. I have not been in many ships that were.\""),
  admiral: () => "\"Sir Edmund has spoken to me once, sir. He asked me to move. I was in his light.\"",
  harbour: () => "\"One sees the Ramillies first, sir. Everybody does.\" He says it to the other end of the window. \"I took this chair so that I need not. I can hear her bell.\"",
  captain: () => "\"I have served under four, sir. You are the only one who asked me to sit down.\"",
  wine: () => "\"Presently, sir,\" says Mr Ashby. He drinks about a teaspoonful of his wine, to oblige you, and puts the glass back in the same ring.",
  other: () => "\"I do not think I have an opinion on that, sir. I have not been asked for one before.\"",
};

/** Asked again about the same thing: once each. */
export const AGAIN: Partial<Record<Topic, (s: TalkState) => string>> = {
  letter: () => "\"My mother reads them for me, sir, the Gazettes. She says one learns to look for what is not there.\"",
  offer: () => "\"A cabin with a window, sir, and one's name in the way of being mentioned. I should be somebody's fourth lieutenant again. But nearer the fire.\"",
  money: () => "\"Forty pounds a year would do it, sir. I have never told anybody the figure. It sounds very small, now it is out.\"",
  mother: () => "\"She does not ask what the Ramillies is like, sir. She asks whether it is damp.\"",
  ready: () => "\"I think that I should know what to do, sir. It is the moment before that. In the Pelican I look round, and there you are.\"",
  leaning: (s) => by(s, "\"I should like to be asked again on Sunday, sir, when it is too late. I believe I should know at once.\"", "\"I am sorry, sir. I had not got any further with it.\""),
  ship: () => "\"She will want her foremast looked at before the spring, sir, whoever is in her.\"",
};

/** Asked for the captain's word or his opinion, and given a question or a shrug: he puts it again, once. */
export const PUTS_IT_AGAIN: Partial<Record<MomentId, string>> = {
  opinion: "\"I had rather hear it from you, sir,\" says Mr Ashby. His hands have not moved.",
  word: "\"It was I who asked, sir,\" says Mr Ashby. He has gone redder. \"I do not think I could do it twice.\"",
};

/** To anything else, by what the captain was doing and which way it pushes. A cell not written falls to that act's `none`. */
export type Replies = Record<Exclude<Act, "asks" | "frees" | "weighs">, { none: (s: TalkState) => string } & Partial<Record<Push | "money", (s: TalkState) => string>>>;
export const REPLIES: Replies = {
  advises: {
    step: (s) => by(s, "\"A ship of my own,\" says Mr Ashby. He tries it over again without the voice.", s.word ? "\"That is good of you, sir. I shall believe in it when I have seen the wax on it.\"" : s.spring ? "\"That is good of you, sir. It has been said to Sir Edmund once. It seems to be a thing that needs saying twice.\"" : "\"That is good of you, sir. It would need somebody to say it to Sir Edmund.\""),
    flag: (s) => by(s, "He nods slowly. \"I had thought you would say that, sir. I had not thought I should mind.\"", "\"Yes, sir. I thought you might be able to spare me.\""),
    stay: (s) => by(s, "\"No,\" he says. \"No, that is fair, sir.\" He looks more comfortable than he has since he sat down.", "\"Stay as I am, sir. Yes. I have had some practice at that.\""),
    none: (s) => by(s, "\"Yes, sir,\" he says, and turns it over to see what is on the other side.", "\"Quite so, sir,\" he says. \"That is how it is generally left.\""),
  },
  promises: {
    step: (s) => by(s, "He opens his mouth, and shuts it, and has to drink some of his wine. \"Thank you, sir,\" he says, when it has gone down.", "\"Thank you, sir.\" He waits, as if you might have the letter about you."),
    flag: (s) => by(s, "\"You would do that, sir?\" He looks into it for the difficulty. \"I had not thought of its being made easy.\"", "\"That is handsome, sir,\" he says carefully. \"I should not like to be a trouble to anybody.\""),
    // Money for the three at Bideford, whichever way he goes.
    money: (s) => by(s, "He does not say anything to that, and goes on for some time not saying it. \"They will want to know who to thank, sir,\" he says at last. \"They will write.\"", "\"I could not take it, sir,\" he says, much too quickly; and then, \"I do not know that I can afford not to.\""),
    none: (s) => by(s, "\"Then I am easier than I was, sir. I do not know that I am any wiser.\"", "\"Yes, sir. I will remember you said so.\""),
  },
  "asks-to-stay": { none: (s) => (s.sent ? "\"I was to go, sir, a little while ago.\" He likes a thing to agree with the log. " : "") + by(s, "Mr Ashby says nothing for some time. \"Nobody has ever asked me to stay in a ship, sir,\" he says. \"They have generally just not mentioned my going.\"", "\"You are the first who has asked it, sir.\" He considers this. \"I wish it had been last spring.\"") },
  orders: { none: () => "\"Aye aye, sir,\" says Mr Ashby. He has sat up straight, as he would at a court martial." },
  "puts-off": { none: (s) => by(s, "\"As you like, sir. The post does go on Saturday, though. I asked.\"", "\"No, sir,\" he says. \"There is never any hurry about it.\"") },
  praises: {
    step: (s) => by(s, s.letter === "praised"
      ? "He has gone red to the ears. \"I had something like it from the Gazette, sir,\" he says. \"I find that it is not the same thing at all.\""
      : "He has gone red to the ears. \"I wish you had told me that in October, sir,\" he says. \"I would have been unbearable all the winter.\"", "\"Do you say so, sir?\" He wants to believe it, and looks at it all round, like a man buying a horse."),
    none: (s) => by(s, "\"You are very good, sir,\" he says to the window.", "\"Thank you, sir.\" He waits, in case there is some more of it."),
  },
  "takes-back": {
    none: (s) => by(s, "\"I see, sir,\" says Mr Ashby. He moves his glass back the inch to where it was. \"I had better not tell my mother.\"", "\"No, sir,\" he says. \"I had wondered about that.\" He does not seem to be wondering any longer."),
  },
  owns: { none: (s) => by(s, "\"There was no need to say it, sir.\" But he drinks some of his wine, as if it had been given back to him.", "He says nothing for so long that you look to see whether he has heard. \"Well, sir,\" he says. \"I had not expected that.\"") },
  criticises: { none: (s) => by(s, "He takes it without moving. \"Yes, sir. I had rather be told. I only wish it were news.\"", "\"Yes, sir,\" he says. \"I had gathered there was something.\"") },
  threatens: { none: () => "Mr Ashby puts his glass down in the exact ring it came from. \"I believe I understand you, sir,\" he says." },
  jokes: { none: (s) => by(s, "He laughs, and is startled by it, as if somebody else had done it.", "He smiles, a little after it is wanted.") },
  "off-subject": { none: () => "\"Yes, sir. I will see to it,\" says Mr Ashby. He waits a moment, to be sure that it has gone by." },
};

/** The same thing done a second time, when there is no other answer left to it: he has heard. Each once. */
export const SAID_AGAIN: Record<Exclude<Act, "asks" | "frees" | "weighs">, string> = {
  advises: "\"Yes, sir. I have not forgotten it,\" says Mr Ashby.",
  promises: "\"Yes, sir. I have it safe.\" He touches the breast of his coat, as though you had put it in there.",
  "asks-to-stay": "\"I heard you the first time, sir,\" says Mr Ashby. \"I have been listening to it ever since.\"",
  orders: "\"Aye aye, sir,\" he says again, in exactly the same voice.",
  "puts-off": "\"So I understood, sir.\"",
  praises: "\"You said so before, sir.\" He does not seem to object to it.",
  "takes-back": "\"I have it, sir,\" says Mr Ashby. \"You need not go through the rest of it.\"",
  owns: "\"You have said it, sir, and I have heard it. I think we may leave it alone now, the pair of us.\"",
  criticises: "\"Yes, sir,\" he says. \"You did mention it.\"",
  threatens: "\"I understood you before, sir,\" says Mr Ashby.",
  jokes: "He smiles, and says nothing.",
  "off-subject": "\"Yes, sir,\" says Mr Ashby. \"That too.\"",
};

/** When what was said cannot be placed. */
export const PARDON = ["\"I do not take your meaning, sir.\"", "\"I beg your pardon, sir. There was a cart.\"", "\"I am being slow, sir. Would you say it to me another way?\""];

/** Between the halves, what the harbour is doing: one each time, in order, and none twice. The page may show it. */
export const HARBOUR = [
  "A gun is fired in the dockyard, and the gulls go up off the roofs.",
  "Somebody on the sheer hulk is singing, and somebody else is asking him not to.",
  "The flagship's bell strikes, and every ship in the Hamoaze agrees with her, one after another, in order of seniority.",
  "The girl comes in to trim the candle, looks at the two of you, and goes out again on her toes, as if somebody were ill.",
  "The tide has turned, and the ships are beginning to swing to it.",
];

// ── What may be looked at ────────────────────────────────────────────────────

/** The things on the table and about it, by the page's ids. `end` is how the talk came out, once it has. */
export interface Thing { id: string; name: string; words: string; }
export function thingsAt(s: TalkState, offered: boolean, lit: boolean, end?: End): Thing[] {
  const gone = end !== undefined && end !== "stay", out: Thing[] = [];
  if (!gone) out.push({ id: "hat", name: "his hat", words: "His best hat. He has brushed it, and has put it down where he can reach it." });
  if (end !== "flag") out.push({ id: "gloves", name: "his gloves", words: gone ? "Mr Ashby's gloves. They are quite new. You will have to think of some way of giving them back." : "New gloves, laid one on the other. He does not wear them aboard." });
  out.push({ id: "glass", name: "his glass", words: end === "hurt" ? "It is full to the brim, and he has not spilt any." : end ? "Empty. He has set it back in its own ring." : s.drank ? "He has drunk some of it, and looks at the rest as if somebody else had." : "He has moved it several times, and has not drunk any." });
  out.push({ id: "wine", name: "your glass", words: "The Fountain's madeira, which the landlord says has been twice to India, and charges for accordingly." });
  out.push({ id: "bottle", name: "the bottle", words: "Six shillings. It was four before the war, and the landlord blames the French for the difference." });
  out.push({ id: "candle", name: "the candle", words: end === "step" ? "There is a letter in the dish of it, from a flagship. It has begun to go brown at one corner." : lit ? "Tallow, and it smells of the sheep. Wax is for the captains of frigates." : "Tallow, and not lit yet. Wax is for the captains of frigates." });
  if (offered && (!end || end === "step")) out.push({ id: "paper", name: "a letter", words: end ? "Captain Pendarves's letter, with a sum on the back of it. The girl will light the fire with it in the morning." : "Captain Pendarves's letter. It is good paper, and has been opened so often that it no longer shuts." });
  out.push({ id: "chair", name: end ? "his chair" : "Mr Ashby's chair", words: end === "flag" ? "He set it square to the table before he went." : end === "hurt" ? "He has left it as it was when he stood up. You never knew him leave a chair so before." : end ? "It is pushed back, and nobody is in it." : "At the end of the table, side-on to the window. There were five others to choose from." });
  out.push({ id: "settle", name: "the settle", words: "An oak settle, very upright, where captains wait for news of their ships." });
  out.push({ id: "spyglass", name: "a spyglass", words: `The landlord's, for the use of captains. You can make out the men at work about the ${s.ship}'s foremast.` });
  out.push({ id: "window", name: "the window", words: end === "flag" ? "The Ramillies has her topsails loosed, and is heaving short." : lit ? `It is going dark, and the ships have hung out their lamps.` : `The Hamoaze. The Ramillies lies nearest, and the ${s.ship} beyond her, by the sheer hulk.` });
  // The ships, for a page that can point at them.
  out.push({ id: "flagship", name: "the Ramillies", words: end === "flag" ? "They are to send a boat for his sea-chest on Monday." : lit ? "The Ramillies has every stern window lit. Somebody aboard her is giving a dinner." : "The Ramillies, seventy-four, with Sir George Lydford's flag." });
  out.push({ id: "sloop", name: `the ${s.ship}`, words: lit ? `The ${s.ship}, with one lamp at the gangway. Mr Lisle has the watch.` : `The ${s.ship}. The dockyard has her topmasts, and has promised them for Tuesday without saying which.` });
  out.push({ id: "hulk", name: "the sheer hulk", words: "She was a sixty-four once, and now lifts other ships' masts in and out." });
  return out;
}

// ── The ends ─────────────────────────────────────────────────────────────────

export const ENDS: Record<Exclude<End, "cool" | "slips" | "parts">, { lines: (s: TalkState) => string[]; after: (s: TalkState, granted: boolean) => string[]; effects: (granted: boolean) => Effect[] }> = {
  step: {
    lines: (s) => [
      `Mr Ashby takes Captain Pendarves's letter, and looks at both sides of it, and puts it in the dish of the candlestick, where the girl will find it. "I will stop where I am, sir, until there is a ship," he says. "I should like it to be a small one. I should like it to be a good deal like the ${s.ship}." He ${wine(s)}.`,
      "At the door he turns round. He has forgotten his gloves. He has the look of a man who has bought something much too dear, and is delighted.",
    ],
    after: (s, granted) => [granted
      ? "The commission came in March. Commander Ashby's sloop is ten years old and leaks at the stem, and he has written you four pages about her. He asks, on the last, how you ever learned to leave your first lieutenant alone."
      : (s.spring === "sent" ? "Sir Edmund has answered that Mr Ashby's name has been with their Lordships since May, that he will remind them of it, and that they do not like to be reminded."
        : "Sir Edmund has answered that Mr Ashby's name is on the list, and that it is a long list.") + " Mr Ashby has read the note twice and given it back. He has said nothing about Saturday's post. He goes on being right about the rigging."],
    effects: (granted) => [
      { regard: "first-lieutenant", by: granted ? 2 : 1 }, { regard: "second-lieutenant", by: 1 },
      { ledger: { who: "first-lieutenant", kind: "he-owes", cause: granted ? "he gave up the flagship on your word, and your word was good" : "he gave up the flagship on your word that you would get him his step, and he has it still to come" } },
    ],
  },
  stay: {
    lines: (s) => [
      `"I think I had better write to Pendarves, sir, and decline it," says Mr Ashby. "I will say that I am very sensible of the honour. I will say it twice; he is an old friend."${s.word ? ` He considers. "And I should be obliged if you did not write to Sir Edmund${s.spring ? " again" : ""}, sir. Not this year.${s.brushed ? " I should only begin to wonder whether you had meant anything by it." : ""}"` : s.fit && !s.brushed ? ' He considers. "If I am fit for a ship, sir, I would as soon be where you can go on saying so."' : ""}`,
      `He ${wine(s)} and gets up, and comes round behind your chair, where there is a good view of the Ramillies, and takes it. He looks at her for some time, as one looks at a large house in which somebody else lives.`,
      by(s, "\"She is slack in her main rigging, sir,\" he says. He seems very much cheered.", "\"She is slack in her main rigging, sir,\" he says, and seems the better for having found it out."),
    ],
    after: (s) => [s.letter === "leftout" || s.letter === "blamed"
      ? "He has written to Pendarves, and has shown you the letter, which he need not have done. It says that he is wanted where he is. He stood there while you read it, looking at the bulkhead."
      : "Mr Ashby was aboard before you. By the time you came up the side he had the maintopmast half way to where he wanted it, and had told Mr Lisle something about his gun crews that you have been trying to think how to say since August."],
    effects: () => [
      { regard: "first-lieutenant", by: 1 }, { treatment: { kind: "kindness", cause: "Mr Ashby was offered the flagship, and stayed in her", by: 1 } },
      { ledger: { who: "first-lieutenant", kind: "he-owes", cause: "he was offered the flagship, and stayed with you" } },
    ],
  },
  flag: {
    lines: (s) => [
      "\"I shall go, then, sir,\" says Mr Ashby. He seems to be listening to find out whether it is true. \"I had a speech. It was mostly about the ship. I find I had rather not make it.\"",
      `He ${wine(s)}, standing, and shakes your hand, which he has never done. On the stairs he can be heard to stop, and stand there, and then go on down.`,
    ],
    after: (s) => [`He went across on the Monday in the flagship's own barge, sitting very upright, with his sea-chest between his knees. He looked back once. He told the coxswain that the ${s.ship}'s cable wanted seeing to. By the time it was seen to he was a flag lieutenant, and it was somebody else's cable.`],
    effects: () => [
      { regard: "first-lieutenant", by: 2 }, { regard: "second-lieutenant", by: 1 }, { regard: "master", by: 1 },
      { ledger: { who: "first-lieutenant", kind: "owes-him", cause: "you let him go to the flagship with your blessing" } },
    ],
  },
  hurt: {
    lines: (s) => [
      `Mr Ashby gets up, and thanks you for the wine. ${s.drank ? "He has filled his glass again to where it was." : "He has not touched it."} "I will not take up your afternoon, sir," he says. He is perfectly civil, and it is plain that he will say no more of the matter.`,
      ...(s.owned ? ["\"It was handsome of you to say what you did about the letter, sir,\" he says at the door. \"I should like to go while I can still remember it.\""] : s.joked ? ["\"You made me laugh, sir,\" he says at the door. \"I had not expected to. I do not think that I can do it for a living.\""] : []),
      "He goes without his gloves. You could call after him. By the time you have thought of what to call, he is in the street, walking uphill, away from the water.",
    ],
    after: (s) => [s.owned
      ? "Mr Ashby has applied for another ship. He brought you the letter to read first. It says that you have always dealt honestly with him, and one can see where he stopped to think whether it was so. Nobody has mentioned it in the gunroom, and they have stopped talking when you come on deck."
      : "Mr Ashby has applied for another ship. The letter is a model of its kind: he makes no complaint, and gives no reason, and has signed it with his whole name. Nobody in the gunroom has mentioned it, and they have stopped talking when you come on deck."],
    effects: () => [
      { regard: "first-lieutenant", by: -2 }, { regard: "second-lieutenant", by: -1 }, { regard: "master", by: -1 },
      { ledger: { who: "first-lieutenant", kind: "grudge", cause: "he asked you what he was worth, at Plymouth Dock, and you let him go without an answer" } },
    ],
  },
};

/** Given until Saturday, and knowing sooner: before the end is told. */
export const SOONER = "Mr Ashby makes up his mind in about a minute, while the flagship's bell is striking.";

/** What became of the money the captain offered him. */
export const LOAN: Record<Exclude<End, "cool" | "slips" | "parts">, string> = {
  step: "As to the money, he has made you out a receipt for it, to be signed on the day he has a ship. He has put in the interest, which you had not asked for.",
  stay: "He would not take the money, since he was not going anywhere. He has thanked you for it twice, and has stopped doing sums on the backs of letters.",
  flag: "He took the money, and left you a receipt for it with the interest worked out, which you had not asked for.",
  hurt: "He has asked Mr Kitto to tell you that he will not be wanting the money.",
};

// ── What moves him ───────────────────────────────────────────────────────────

export interface Pulls { ambition: number; loyalty: number; doubt: number; money: number; trust: number; }

/** How he comes to the table: by the letter, and by how he stood with the captain already (ESTIMATE, to tune in play). */
export function pullsAt(letter: InLetter, regard: number): Pulls {
  const l = { praised: [1, 1], named: [0, 0], leftout: [-1, -1], blamed: [-2, -1], unprinted: [0, 0], others: [-1, -1], alone: [-1, -1] }[letter] as [number, number];
  const r = Math.max(-2, Math.min(2, regard));
  return { ambition: 2, loyalty: Math.max(0, 1 + l[1] + r), doubt: letter === "praised" ? 1 : 2, money: 2, trust: Math.max(-3, Math.min(3, l[0] + r)) };
}

/** The moment he lets something out, by what weighs most and whether he trusts the captain with it. */
export const letsOut = (p: Pulls): MomentId => (p.trust < 0 ? "shut" : p.doubt >= p.money ? "doubt" : "money");
/** What he asks for at the last: the captain's word if he is thinking of a ship, an opinion if he doubts himself, or time. */
export const asksFor = (p: Pulls, lean: Record<Exclude<End, "hurt" | "cool" | "slips" | "parts">, number>): MomentId => (p.trust < 0 ? "time" : lean.step > 0 ? "word" : p.doubt > 0 ? "opinion" : "time");

/** Whether his step comes at once: Sir Edmund must think well of the captain. */
export const stepGranted = (c: Career): boolean => (c.ashore.find((p) => p.id === "carrow")?.regard ?? 0) >= 1;
