/**
 * The words of Mr Ashby's talk with the captain at the inn on the afternoon of the day she is home, 21 October 1796 (the-flagships-offer.md, "The talk as a grid"; T210). The engine is the
 * January talk's (talk.ts), and what is not said here is said as it is there (talk-words.ts).
 *
 * What is true of him before a word is said: a rear-admiral going out to the Mediterranean wants a flag lieutenant, and he wants the place. He has a mother and two sisters to
 * keep, and has seen how long a lieutenant without interest may wait. It hangs on his captain's word to Sir Edmund, who sees the captain at ten the next morning. He does not
 * grudge anybody the credit the letter gave them.
 *
 * It is about four o'clock, as the room is painted (the user, 2026-12-28; T259): the sun is getting low over the Cornish side, the candle is on the table and not lit, and the ships are
 * plain to be seen. She came in that forenoon, and Captain Pendarves's letter at noon. Nothing here may want a lamp, a lit candle or the dark.
 */
import type { Talk } from "./talk.ts";
import * as LATER from "./talk-words.ts";
import type { Act, End, InLetter, Moment, MomentId, Pulls, Push, Replies, Saying, TalkState, Thanked, Thing, Topic } from "./talk-words.ts";
import type { Effect } from "./scenes.ts";

export { PARDON, stepGranted } from "./talk-words.ts";

const by = (s: TalkState, trusting: string, wary: string) => (s.trust >= 0 ? trusting : wary);
const say = (words: string, act: Act, push: Push, about: Topic): Saying => ({ words, reads: { act, push, about } });

export const PLACE = "The Fountain, Plymouth Dock, the afternoon of 21 October 1796";
export const HOUR = "day" as const;
export const SAILS: End | null = null;
export const MATTER = (ship: string) => `Mr Ashby is first lieutenant of the ${ship}. A place as flag lieutenant is to be had in the flagship of an admiral who is going to the Mediterranean, and he wants his captain to recommend him for it to Admiral Sir Edmund. He is talking of it with his captain, at an inn.`;

export const arriving = (s: TalkState): string[] => [
  `The Fountain keeps its upstairs room for captains, on account of the window, which has the whole of the Hamoaze in it. The sun is getting low over the Cornish side, and among the men-of-war at their moorings you can pick out the ${s.ship}, which lies by herself, and looks a good deal smaller than she does from her own quarterdeck.`,
  "Mr Ashby has come ashore after you, in his best coat, with the ship not six hours at her moorings, and has asked for an hour with you, which he never did before. He gets up when you come in, and does not sit down again until you have.",
];

/** What he says of a letter in which he was not named, by whom it thanked. */
const OTHERS: Record<Thanked, string> = {
  one: "I was glad of it. He deserved to be mentioned, and I should have said the same in your place.",
  some: "I was glad of it. They deserved to be mentioned, every one that was, and I should have said the same in your place.",
  people: "I was glad of it. They deserved it, every man of them, and I should have said the same in your place.",
  everyone: "I was glad of it. They all deserved it, and if you had once begun upon the names there would have been no end to them.",
  nobody: "There were a great many who deserved to be mentioned, and I should not have known myself where to stop.",
};
/** And of being told that his own name should have been there. */
const NOT_LOOKED_FOR: Record<Thanked, string> = {
  one: "There is only the one page, and I thought that you chose very well.", some: "There is only the one page, and I thought that you chose very well.",
  people: "I had only to tell them when. It was they who did it.", everyone: "Nobody was named, that I heard of. I thought it very fair.", nobody: "Nobody was named, that I heard of. I thought it very fair.",
};
const refusedNow = (s: TalkState) => s.refused === true;
const YES = "I see Sir Edmund at ten tomorrow. He shall have your name from me, and what I think of you.";

export const MOMENTS: Record<MomentId, Moment> = {
  ...LATER.MOMENTS,
  letter: {
    lines: (s) => [({
      praised: "\"Mr Kitto has told me what was in the letter, sir, and has asked me not to know it.\" He moves his glass an inch. \"I have been trying not to know it since Wednesday. I am very much obliged to you.\"",
      named: "\"I believe my name was in the letter, sir. Mr Kitto let it fall.\" He moves his glass an inch. \"I should like to thank you for it.\"",
      others: "\"I know pretty well what was in the letter, sir. Mr Kitto is not so close as he thinks.\" He moves his glass an inch. " + `"${OTHERS[s.thanked ?? "some"]}"`,
      alone: "\"I know pretty well what was in the letter, sir. Mr Kitto is not so close as he thinks.\" He moves his glass an inch. \"The people had hoped there might be a word about them. I said that there is not always room.\"",
      blamed: "\"I know what was in the letter, sir. I keep the log, and Mr Kitto came to me for the times.\" He moves his glass an inch, and then moves it back. \"So I knew the passage when he came to it.\"",
    } as Partial<Record<InLetter, string>>)[s.letter] ?? "\"She came in very well, sir, all things considered,\" says Mr Ashby. He moves his glass an inch."],
    says: (s) => [
      s.letter === "blamed" ? say("I did not do right by you in that letter. I have known it since it was sealed.", "owns", "none", "letter")
        : s.letter === "alone" ? say("There ought to have been room. That was my doing, and I am sorry for it.", "owns", "none", "letter")
        : s.letter === "others" ? say("There was one name that ought to have been in it, and was not. That was my doing.", "owns", "none", "letter")
        : say("It was no more than the truth, Mr Ashby.", "praises", "none", "letter"),
      say("You did not ask me here to talk about a letter.", "asks", "none", "offer"),
      say("You have been the making of that ship. I hope you know I think so.", "praises", "none", "ship"),
    ],
  },
  offer: {
    lines: (s) => [
      `He takes a letter out of his coat, and it opens by itself, though it only came at noon. "It is from Captain Pendarves, sir. He is going out to the Mediterranean, to Sir John Jervis, with a rear-admiral's flag; and the admiral has no flag lieutenant."${s.letter === "praised" || s.letter === "named" ? " He looks at the letter, and not at you. \"Pendarves had heard my name at Sir Edmund's table. That is your doing, sir.\"" : ""}`,
      by(s, `"I have a favour to ask, and I do it badly," says Mr Ashby. "You know how it is with me at Bideford, sir. There are three of them, and they live on what I send. If I wait for a sloop I may wait ten years; and out there an admiral fills his own vacancies, and he fills them with the man he sees at breakfast. Would you recommend me to Sir Edmund for it?"`,
        `"I would not trouble you with it if I could help it, sir," says Mr Ashby. "But there are three of them at Bideford who live on what I send, and out there an admiral fills his own vacancies. It wants my captain's word to Sir Edmund. I have to ask whether you would recommend me."`),
    ],
    says: () => [
      say("Tell me first what you want yourself, Mr Ashby. Leave Bideford out of it.", "asks", "none", "leaning"),
      say("Then let us go over it together, both ways, as if it were somebody else's affair.", "weighs", "none", "offer"),
      say(YES, "promises", "flag", "offer"),
      say("No. I cannot spare you, and there is an end of it.", "orders", "stay", "offer"),
    ],
  },
  money: {
    lines: () => ["\"I have done the sum, sir. I did it on the back of Pendarves's letter, coming ashore.\" He turns the letter over, and turns it back. \"There is no prize money in a flagship, and one has to be dressed. I should be poorer for a year, and perhaps for two. And then I might be made; and if I were, they need never think of it again. I do not see any other way that it comes out.\""],
    says: () => [
      say("There is another way. Stay where there are prizes to be had, and let it come in by degrees.", "advises", "stay", "money"),
      say("I can lend you what you need for the first year. Pay me when you are a post captain.", "promises", "flag", "money"),
      say("Who are they, the three at Bideford?", "asks", "none", "money"),
    ],
  },
  doubt: {
    lines: () => ["\"My last captain told me I should make an excellent first lieutenant.\" He turns the glass round by its foot. \"I was very pleased, sir. I was pleased for about a week. Then I began to wonder whether he had meant anything by it.\""],
    says: () => [
      say("He meant that he did not want to lose you. You could command a ship tomorrow.", "advises", "step", "ready"),
      say("You will be handing round an admiral's dinners. Stay another year, and learn to command.", "advises", "stay", "ready"),
      say("What do you think he meant?", "asks", "none", "ready"),
    ],
  },
  shut: {
    lines: () => ["You wait for the rest of it, but Mr Ashby only looks out at the ships. \"No, sir,\" he says, though you have not asked him anything. \"I believe that is all.\""],
    says: (s) => [
      refusedNow(s) ? say("I spoke too soon, and I spoke for myself. I beg your pardon. Go on with what you were saying.", "owns", "none", "captain") : say("I have not been fair to you, and I do not believe I have heard the half of it. Say it now.", "owns", "none", "captain"),
      say("There is something else. What is it?", "asks", "none", "leaning"),
      say("Very well. If that is all, it is soon settled.", "puts-off", "none", "offer"),
    ],
  },
  caught: {
    lines: (s) => [`Mr Ashby thinks about that. "It is kind of you to say so, sir. ${s.letter === "blamed" ? "It is not what you wrote." : "The people would have liked to hear it."}" He says it quite gently, as he would tell you that you had your hat on crooked.`],
    says: (s) => [
      say(s.letter === "blamed" ? "You are right. I wrote it with the ship still on my hands, and it was not just, and I have no reason that does me any credit." : "You are right. I should have written it, and I did not, and I have no reason that does me any credit.", "owns", "none", "letter"),
      say("A letter to an admiral is not the place for everything one thinks.", "advises", "none", "letter"),
      say("I shall see him tomorrow, and I will put it right with him to his face.", "promises", "none", "letter"),
    ],
  },
  word: {
    lines: (s) => [s.refusedOnce
      ? "\"I will ask you once more, sir, and then I will not ask it again.\" He has gone rather red about the ears. \"You see Sir Edmund in the morning. Will you speak for me?\""
      : "\"I had better have it plainly, sir, or I shall go back aboard without knowing.\" He has gone rather red about the ears. \"You see Sir Edmund in the morning. Will you speak for me?\""],
    says: (s) => [
      say(s.refusedOnce ? "I will. I was thinking of my ship when I said no, and not of you. He shall have your name at ten tomorrow." : YES, "promises", "flag", "offer"),
      say("If you want it, he shall have your name from me. But it is for you to say, and not for me; and whichever it is, you will have my good will.", "frees", "none", "offer"),
      say("I had a great deal rather you stayed, Mr Ashby. I do not know how I should do without you.", "asks-to-stay", "stay", "ship"),
      say(s.refusedOnce ? "You have had my answer. You are first lieutenant of my ship, and you will stay in her." : "No. You are first lieutenant of my ship, and I mean to keep you in her.", "orders", "stay", "offer"),
    ],
  },
  time: {
    lines: () => ["He puts Pendarves's letter away in his coat, and takes some time to find the pocket. \"Should you mind it, sir?\" says Mr Ashby. \"I had not thought to ask that. I had only thought of being refused.\""],
    says: () => [
      say("I shall mind it very much, and you are to go.", "advises", "flag", "offer"),
      say("Yes. I wish that you would stay, and I ask it of you.", "asks-to-stay", "stay", "ship"),
      say("I shall mind it, and that is my affair. You are to choose what is right for you, and I will stand by it.", "frees", "none", "offer"),
    ],
  },
};

export const COMING_TO_IT = (_s: TalkState) => "\"I was coming to the other thing, sir,\" says Mr Ashby. \"I was going round by the letter.\"";

export const ANSWERS: Record<Topic, (s: TalkState) => string> = {
  ...LATER.ANSWERS,
  letter: (s) => (s.letter === "blamed" || s.letter === "alone" ? "\"It said what it said, sir. I have no complaint of the grammar.\"" : "\"I thought it a very fair letter, sir. I have known captains who fought the whole of an action by themselves.\""),
  offer: () => "\"One carries his messages, sir, and stands behind him, and knows what is in the wind before the captains do. And when a sloop falls vacant one is there, and has one's boots on.\"",
  leaning: (s) => by(s, "\"I want it, sir,\" he says, and seems to be hearing it for the first time. \"I should be sorry to leave her. I should be sorrier to be forty, and her first lieutenant.\"", "\"I want it, sir. I should not have asked, if I had not.\""),
  ship: (s) => `"She is stiff in the mornings, sir, and she gripes, and she eats cordage. I would know her in the dark." He looks for the ${s.ship} among the ships at their moorings, and finds her at once.`,
  // There are two admirals in it, Sir Edmund and the one who wants a flag lieutenant, and he may be asked about either.
  admiral: () => "\"I do not know much of admirals, sir. One of them spoke to me once. He asked me to move. I was in his light.\"",
  harbour: () => "\"That is the Cambridge, sir. I have been counting her stern windows, and trying to make out which of them is his.\"",
};
export const AGAIN: Partial<Record<Topic, (s: TalkState) => string>> = {
  money: LATER.AGAIN.money!, ready: LATER.AGAIN.ready!,
  letter: () => "\"It has gone, sir, and been answered,\" says Mr Ashby. \"I never knew a letter the better for being gone over.\"",
  offer: () => "\"It may come to nothing, sir. Admirals die, and are sent home, and take a dislike to one's face. But I should have been there.\"",
  dead: (s) => (s.killed ? "\"I asked Mr Rennie whether it goes off, sir,\" says Mr Ashby. \"He said that he would tell me when it did.\"" : ""),
  mother: () => "\"She will ask whether it is damp, sir, the Mediterranean.\"",
  leaning: () => "\"I am quite sure of it, sir. I have looked at it from the other side, and it is the same.\"",
  ship: () => "\"She will want her foremast looked at while she is in the yard, sir, whoever is in her.\"",
};
export const PUTS_IT_AGAIN: Partial<Record<MomentId, string>> = { word: "\"It was I who asked, sir,\" says Mr Ashby. He has gone redder. \"I do not think I could do it twice.\"" };
/** When he has asked outright, and is told something that is neither yes nor no. */
export const UNANSWERED = "\"That is not quite an answer, sir,\" says Mr Ashby. He has gone redder.";

const WAS = LATER.REPLIES;
export const SAID_AGAIN: typeof LATER.SAID_AGAIN & Record<"frees" | "weighs", string> = {
  ...LATER.SAID_AGAIN,
  frees: "\"So you said, sir,\" says Mr Ashby. \"I am trying to get used to it.\"",
  weighs: "\"It comes out much the same the second time, sir,\" says Mr Ashby. He goes over it again, all the same.",
};
export const REPLIES: Replies & Record<"frees" | "weighs", Replies["advises"]> = {
  ...WAS,
  frees: { none: (s) => by(s, "\"For me to say,\" says Mr Ashby. He looks out at the harbour for some time. \"I had not got anything ready for that, sir.\"", "\"For me to say, sir.\" He looks at you to see what is behind it, and does not find anything.") },
  weighs: { none: (s) => by(s, "\"I have only been over it the one way, sir,\" says Mr Ashby. He moves the candlestick, to make room for it on the table. \"Out there I might be made in a year, and I might be handing plates in five. Here there are prizes, and I know where everything is.\"", "\"If you like, sir.\" He sets it out in order, like a list of stores: what he would get by it, and what he would leave. He reads the second part rather faster.") },
  advises: {
    ...WAS.advises,
    stay: (s) => by(s, "\"I dare say, sir,\" says Mr Ashby, and he says it to his glass. \"One might do a great deal worse.\"", "\"Stay as I am, sir. Yes. I have had some practice at that.\""),
    step: (s) => by(s, "\"A ship of my own,\" says Mr Ashby. He tries it over again without the voice. \"It is good of you to say it, sir. I do not think Sir Edmund would hear it from either of us yet.\"", "\"That is good of you, sir. I do not think that Sir Edmund would hear of it.\""),
    flag: (s) => by(s, "He nods slowly. \"I had hoped you would say that, sir. I had not thought I should mind.\"", "\"Yes, sir. I thought you might be able to spare me.\""),
  },
  promises: {
    ...WAS.promises,
    step: (s) => by(s, "\"You would ask that for me, sir?\" He shakes his head over it. \"You have not had your own a month. He would ask you who you thought you were.\"", "\"Thank you, sir.\" He does not seem to be building anything on it."),
    flag: (s) => s.refusedOnce ? "He lets out his breath. \"Thank you, sir,\" he says. \"I had made up my mind to the other thing.\""
      : by(s, "He opens his mouth, and shuts it, and has to drink some of his wine. \"Thank you, sir,\" he says, when it has gone down. \"I had a good deal more to say. I had got it by heart.\"", "He looks at you to see whether there is any more of it. \"Thank you, sir,\" he says. \"That is handsome.\""),
  },
  // Others were credited, and he had not minded it.
  owns: { none: (s) => (s.letter === "others" && s.untold ? `"I did not look for it, sir," says Mr Ashby, and he seems surprised. "${NOT_LOOKED_FOR[s.thanked ?? "some"]}"` : WAS.owns.none(s)) },
  "asks-to-stay": { none: (s) => by(s, "Mr Ashby says nothing for some time. \"Nobody has ever asked me to stay in a ship, sir,\" he says. \"They have generally just not mentioned my going.\"", "\"You are the first who has asked it, sir.\" He considers this. \"I wish it had been put to me before.\"") },
  orders: { none: (s) => (s.refusedOnce ? LATER.SAID_AGAIN.orders : `"Aye aye, sir," says Mr Ashby. He has sat up straight, as he would at a court martial.${s.paper ? " He folds the letter up small, along folds that it had not got before." : ""}`) },
  "puts-off": { none: (s) => by(s, "\"As you like, sir. It is only that you see him at ten.\"", "\"No, sir,\" he says. \"There is never any hurry about it.\"") },
  praises: { ...WAS.praises, step: (s) => by(s, "He has gone red to the ears. \"I wish you had not told me that today, sir,\" he says. \"I had it all quite clear, coming ashore.\"", "\"Do you say so, sir?\" He wants to believe it, and looks at it all round, like a man buying a horse.") },
};

export const HARBOUR = [
  "A boat goes by under the window with somebody singing in it, and somebody else asking him not to.",
  "The flagship's bell strikes, and every ship in the Hamoaze agrees with her, one after another, in order of seniority.",
  "The girl comes in to make up the fire, looks at the two of you, and goes out again on her toes, as if somebody were ill.",
  "The sun has got down below the clouds, and comes in at the window as far as the wine.",
  "The landlord can be heard rolling a cask across his yard, a good deal louder than he need.",
];

export function thingsAt(s: TalkState, _offered: boolean, _lit: boolean, end?: End): Thing[] {
  const kept: Thing[] = LATER.thingsAt(s, false, false).filter((x) => ["wine", "settle", "bottle", "hulk", "candle"].includes(x.id)), out: Thing[] = [];
  if (!end) out.push({ id: "hat", name: "his hat", words: "His best hat. He has brushed it, and has put it down where he can reach it." });
  // Where he slips away they are left behind him in the painting (inn-hurt).
  if (!end || end === "slips") out.push({ id: "gloves", name: "his gloves", words: end ? "Mr Ashby's gloves. He has gone without them." : "New gloves, laid one on the other. He does not wear them aboard." });
  out.push({ id: "glass", name: "his glass", words: end === "slips" ? "He has not finished it." : end ? "Empty. He has set it back in its own ring." : s.drank ? "He has drunk some of it, and looks at the rest as if somebody else had." : "He has moved it several times, and has not drunk any." }, ...kept);
  if (s.paper && !end) out.push({ id: "paper", name: "a letter", words: "Captain Pendarves's letter. It came at noon, and has been opened so often since that it no longer shuts." });
  out.push({ id: "chair", name: end ? "his chair" : "Mr Ashby's chair", words: end === "slips" ? "He has set it square to the table. He would do that if the house were on fire." : end ? "It is pushed back, and nobody is in it." : "At the end of the table, side-on to the window. There were five others to choose from." });
  out.push({ id: "spyglass", name: "a spyglass", words: "The landlord's, for the use of captains. You can make out Mr Lisle with it, walking the quarterdeck of the " + s.ship + " by himself." });
  out.push({ id: "window", name: "the window", words: "The Hamoaze, with the sun getting low over the Cornish side, and the men-of-war and the hulks lying at their moorings." });
  out.push({ id: "flagship", name: "the Cambridge", words: "The Cambridge, with Sir Edmund's flag. You are to be aboard of her at ten tomorrow." });
  out.push({ id: "sloop", name: `the ${s.ship}`, words: `The ${s.ship}, at the moorings she came to this forenoon. Mr Lisle has the watch.` });
  return out;
}

const friend = (kind: "owes-him" | "he-owes" | "grudge", cause: string): Effect => ({ ledger: { who: "first-lieutenant", kind, cause } });
interface EndWords { lines: (s: TalkState) => string[]; after: (s: TalkState, granted: boolean) => string[]; effects: (granted: boolean, s: TalkState) => Effect[] }
type InnEnd = Exclude<End, "step" | "hurt">;
export const ENDS: Record<InnEnd, EndWords> = {
  flag: {
    lines: () => ["\"Then I shall write to Pendarves tonight, sir,\" says Mr Ashby. He gets up, and stands with his hand on the back of the chair. \"I had a speech for this as well. It was mostly about the ship. I find I had rather not make it.\"",
      "He finishes his wine, and shakes your hand, which he has never done. On the stairs he can be heard to stop, and stand there, and then go on down."],
    after: () => ["He was on deck before you in the morning, and had your boat manned for the flagship at half past nine. He looked over your coat, and took something off the shoulder of it, and said nothing whatever about Sir Edmund."],
    effects: () => [{ regard: "first-lieutenant", by: 2 }, friend("owes-him", "you spoke for him to Sir Edmund, when he asked it, for the flag lieutenant's place")],
  },
  cool: {
    lines: () => ["\"I am obliged to you, sir,\" says Mr Ashby. He gets up, and looks for his hat, which is in front of him. \"I shall write to Pendarves tonight. I am sorry that it should be so inconvenient.\"",
      "He means it, and it is the civillest thing that he has ever said to you. He goes down the stairs without stopping."],
    after: () => ["He had your boat manned for the flagship at half past nine in the morning, and stood at the side with his hat off until you were in it. He had left a list on your table of what is to be done to the ship, and by whom, now that it will not be by him."],
    effects: () => [],
  },
  // He never says that he will stay. He speaks of the ship (the user, 2026-12-24).
  stay: {
    lines: (s) => [`He does not answer at once. He finishes his wine, and gets up, and goes to the window, and looks along the ships until he has found the ${s.ship}.`,
      "\"Her fore shrouds have stretched, sir,\" he says. \"They want setting up again before the dockyard sees them.\" He looks at her a little longer, and then for his hat. \"And there is only Mr Lisle aboard with the mids. If they are left alone too long there will be hell to pay.\""],
    after: (s) => [`He had ${s.paper ? "left Captain Pendarves's letter on the table, beside his glass" : "taken Captain Pendarves's letter out of his coat again, and left it on the table beside his glass"}. By seven in the morning the hands were setting up the fore rigging, and there were two midshipmen at the masthead, for reasons which nobody told you. Your boat was manned for the flagship at half past nine.`],
    effects: () => [{ regard: "first-lieutenant", by: 2 }, { treatment: { kind: "kindness", cause: "Mr Ashby might have gone to an admiral, and stayed in her", by: 1 } }, friend("he-owes", "you left him free to go to the Mediterranean, and he stayed with you")],
  },
  // Asked, and not ordered. He is wanted, and his chance is elsewhere, and he can see both (the user, 2026-12-25).
  parts: {
    lines: (s) => [`"I was quite sure of it, sir, until you said that," says Mr Ashby. He looks for the ${s.ship}, and finds her, and does not look at her again. "But I must go. I shall not get a better chance of a ship, and in a year or two you would wonder why I had let it by. I should like to go with your good will."`,
      "He has it, and he shakes your hand upon it, which he has never done. \"If there should be anything I can do for you out there, sir,\" he says, and stops, for he cannot think what it would be. \"Well. You would only have to write.\""],
    after: (s) => [`He had been all round the ${s.ship} with Mr Lisle before breakfast, showing him where things are, and had your boat manned for the flagship at half past nine. He had told Mr Kitto, and nobody else, that you had asked him to stay; and by the time you went over the side the whole ship's company knew it.`],
    effects: () => [{ regard: "first-lieutenant", by: 3 }, friend("owes-him", "you asked him to stay with you, and let him go with your good will when he could not")],
  },
  // He says neither the one nor the other, and what he does about it the captain hears next morning from Sir Edmund.
  slips: {
    lines: (s) => [`${s.refused ? "\"Very good, sir,\"" : "\"I will think of it, sir,\""} says Mr Ashby. He ${s.paper ? "puts Pendarves's letter away in his coat, and buttons the coat over it" : "gets up, and buttons his coat"}, and thanks you for the wine.`,
      "He is perfectly civil, and wishes you a good afternoon. He is half way down the stairs before you notice that he has not said what he will do."],
    after: () => ["There was a light in his cabin until past two. At six in the morning a shore boat came alongside for a letter, and at half past nine your own was manned for the flagship, to the minute. Mr Ashby reported it to you, and called you sir twice in doing so."],
    effects: (_granted, s) => (s.refused ? [{ regard: "first-lieutenant", by: -2 }, friend("grudge", "he asked you to speak for him to Sir Edmund, and you would not, because you wanted him yourself")] : [{ regard: "first-lieutenant", by: -1 }]),
  },
};
export const SOONER = "Mr Ashby makes up his mind in about a minute, while the flagship's bell is striking.";
export const LOAN: Record<InnEnd, string> = {
  flag: "As to the money, he has made you out a receipt for it with the interest worked out, which you had not asked for.", cool: "He has thanked you for the offer of the money, and will not be wanting it.",
  stay: "He would not take the money, since he was not going anywhere. He has thanked you for it twice.", parts: "He would not take the money. He had refused you one thing already, he said, and might as well be consistent.", slips: "He has asked Mr Kitto to tell you that he will not be wanting the money.",
};

// ── What moves him, and how it ends (ESTIMATE, to tune in play) ──────────────

/** Credit given to others takes nothing from him. One who was not mentioned has the money on his mind, and one who was, his doubt. */
export function pullsAt(letter: InLetter, regard: number): Pulls {
  const [trust, loyalty] = ({ praised: [1, 1], alone: [-1, -1], blamed: [-2, -1] } as Partial<Record<InLetter, [number, number]>>)[letter] ?? [0, 0], r = Math.max(-2, Math.min(2, regard)), mentioned = letter === "praised" || letter === "named";
  return { ambition: 2, loyalty: Math.max(0, 1 + loyalty + r), doubt: mentioned ? 2 : 1, money: mentioned ? 1 : 3, trust: Math.max(-3, Math.min(3, trust + r)) };
}
export const letsOut = LATER.letsOut;
/** At the last he asks for the captain's word; with it given already, whether the captain minds. */
export const asksFor = (): MomentId => "word";
export const LASTLY_ASKS = (t: Talk): MomentId => (t.word ? "time" : "word");
/** The captain's word is for the place, and not for a ship. */
export const WORD_FOR: Push = "flag";

/** How much must have been done to help him to his own mind, before being left free is more than being given leave (ESTIMATE). */
const HELP = 2;
/** By where the captain leaves him (the user, 2026-12-24). Pushed to go, he goes; and cooler, if he was refused first and his pardon not asked, or was hard used. Ordered to stay, or never answered, he says nothing, and gets the place another way. Asked to stay, by a captain who has not refused him nor wronged him past believing, he goes, and is the better friend for having been wanted (the user, 2026-12-25). Helped to think it out and then left free, by a captain he trusts, he stays. Left free with no more done than that, he takes it for leave. */
export function settles(t: Talk): End {
  if (t.left === "free" && t.helped.length >= HELP && t.pulls.trust >= 0) return "stay";
  if (t.left === "stay" && t.gently && !t.refused && t.harm < 2 && !(t.letter === "blamed" && !t.owned)) return "parts";
  if (t.left !== "free" && t.left !== "flag") return "slips";
  return (t.refusedOnce && !t.mended) || t.harm >= 2 || t.pulls.trust <= -2 ? "cool" : "flag";
}
