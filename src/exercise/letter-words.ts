/**
 * The words of the captain's letter and of what comes back (in-your-own-words.md, "The admiral's answer first: the
 * grid"; T200): the clerk's three wordings for each matter, Sir Edmund's part for every cell, the Gazette's column,
 * what the sloop makes of it, and what each cell writes to the career. Words and data only: how the captain's own text
 * is read, and where the cuts fall, is letter.ts.
 */
import { FLAGSHIP, SUMMONED } from "./calendar.ts";
import type { Career, Role } from "./career.ts";
import type { Effect } from "./scenes.ts";
import { numberWords } from "../core/words.ts";

/** What of the day the letter speaks of, as the captain knew it at its end. */
export interface LetterDay {
  ship: string;
  ended: "fog" | "port" | "done";
  killed: number;
  wounded: number;
  heavy: boolean;
  /** Escorts that struck; those possessed; those that got away; merchants kept, that ran after striking, and retaken. */
  struck: string[];
  boarded: string[];
  away: string[];
  merchants: string[];
  ran: string[];
  /** Merchantmen that struck and had no boat sent to them, and had not made off when last seen. */
  left?: string[];
  retaken: string[];
  /** Minutes from the first shot to the first escort's striking, and from daybreak to the first shot. */
  fought?: number;
  opened?: number;
  raked: number;
  /** Our own guns dismounted. */
  guns?: number;
  falseColours?: "none" | "French";
  verdict: "superseded" | "taken-fought" | "taken-dismissed" | "par" | "below" | "some" | "nothing";
  rigs: Record<string, string>;
}

export type Matter = "telling" | "credit" | "fault" | "dead" | "ask";
export type Manner = "humble" | "plain" | "boastful";
export type Credit = "self" | "officers" | "people" | "fortune" | "shared" | "none";
/** `blamed`: laid on another man. `clear`: nothing went wrong that the letter should tell. */
export type Fault = "owned" | "excused" | "blamed" | "leftout" | "denied" | "clear";
/** `people`: for the widows, the wounded and the men. The clerk never offers it; it is the captain's own to think of. */
export type Asked = "nothing" | "ashby" | "ship" | "people" | "self";
/** `nobody`: none was killed. */
export type Dead = "felt" | "form" | "unsaid" | "nobody";

/** What a captain may ask for in his own words, that the admiral can answer by name. */
export type Want = "surgeon" | "wounded" | "families" | "cruise" | "ashby" | "rest";

/** How the letter was read: one cell of each row, the officers it names with praise, and whether it could be sent. */
export interface LetterReading {
  manner: Manner;
  credit: Credit;
  fault: Fault;
  dead: Dead;
  asked: Asked;
  praised: Role[];
  /** The officers it finds fault with. */
  scolded?: Role[];
  /** How many killed he gave, when it was not the number. */
  count?: number;
  /** What he asked for in his own words, by the thing. */
  wants?: Want[];
  /** He said very little of the dead, and meant it. */
  brief?: boolean;
  /** Words in the body, counted by code. */
  length: number;
}

/** One of the clerk's wordings: its gist, for the list; the words as they go on the paper; and how they read. */
export interface Wording {
  gist: string;
  words: string;
  reads: Partial<LetterReading>;
}

const listed = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const rigged = (d: LetterDay, n: string) => `${d.rigs[n] ?? "vessel"} ${n}`;
const spell = (m: number) => (m < 60 ? `${numberWords(Math.max(5, Math.round(m / 5) * 5))} minutes` : m < 75 ? "an hour and more" : m < 100 ? "an hour and a half" : `${numberWords(Math.round(m / 60))} hours`);
const short = (c: Career, r: Role) => c.people.find((p) => p.role === r)?.short ?? "my first lieutenant";
/** The day was one to be pleased with. */
const good = (d: LetterDay) => d.verdict === "par" || d.verdict === "below";

/** The day was a good one and cheaply bought, with nothing in it to explain: Mr Kitto is easier in his mind. */
export const easy = (d: LetterDay) => good(d) && d.killed < 10 && !wrongOf(d);

/** The one thing of the day the letter ought to tell and might not: the worst first. */
export type Wrong = "colours" | "retaken" | "away" | "unboarded" | "ran";
export function wrongOf(d: LetterDay): { kind: Wrong; name: string; many: boolean } | null {
  if (d.falseColours) return { kind: "colours", name: "", many: false };
  if (d.retaken.length) return { kind: "retaken", name: listed(d.retaken), many: d.retaken.length > 1 };
  if (d.away.length) return { kind: "away", name: listed(d.away), many: d.away.length > 1 };
  if (d.struck.length && !d.boarded.length) return { kind: "unboarded", name: listed(d.struck), many: d.struck.length > 1 };
  const lost = unsent(d);
  if (lost.length) return { kind: "ran", name: listed(lost), many: lost.length > 1 };
  return null;
}

/** Those that struck and were left, whether or not they were seen to make off: of each the letter has the same to say (the user, 2027-01-01). */
export const unsent = (d: LetterDay): string[] => [...(d.left ?? []), ...d.ran];
/** What became of them, for the end of the sentence. */
const gone = (d: LetterDay): string => { const many = unsent(d).length > 1, they = many ? "they" : "she"; return d.ended === "fog" ? `${they} ${many ? "were" : "was"} gone when the fog came down` : `${they} ${many ? "are" : "is"} not in my hands`; };
/** That they struck: "also", where something else did or was taken. */
const struckToMe = (d: LetterDay): string => `The ${listed(unsent(d))} struck to me${d.struck.length || d.merchants.length ? " also" : ""}.`;

/** The matters this day's letter has, in the order the clerk asks them. */
export const mattersOf = (d: LetterDay): Matter[] =>
  ["telling", "credit", ...(wrongOf(d) ? ["fault" as const] : []), ...(d.killed ? ["dead" as const] : []), "ask"];

// ── The clerk ────────────────────────────────────────────────────────────────

/** How the letter opens, whatever is said after. */
export const OPENING = "I have the honour to acquaint you that at daybreak this morning, the fog breaking, His Majesty's sloop under my command fell in with a French convoy scattered by the late gale.";
export const CLOSE = "I have the honour to be, Sir, your most obedient humble servant,";

/** What Mr Kitto says as he comes in, and as he puts each matter. `own`: there is somebody to read the captain's own words; without, he does not offer to take them down. */
export function kittoAsks(m: Matter, d: LetterDay, c: Career, own: boolean): string {
  const w = wrongOf(d), ashby = short(c, "first-lieutenant");
  const offer = own ? " Or if you would sooner say it yourself, I can write as fast as you can talk." : "";
  switch (m) {
    case "telling": return easy(d) ? `Mr Kitto, your clerk, has put on a clean stock for it. "I have made three beginnings from the log, sir. They are all true.${offer}"` : `Mr Kitto, your clerk, has mended two pens, and tried them on his thumb. "I have it three ways from the log, sir.${offer}"`;
    case "credit": return easy(d) ? "\"They will want somebody to thank for it, sir,\" says Mr Kitto. \"It makes a better paragraph if there is somebody.\"" : d.struck.length ? "\"And to whom is it owing, sir? They do look for that part first.\"" : "\"And what is to be said of the people, sir? Something is generally said.\"";
    case "fault": return w!.kind === "colours" ? "Mr Kitto looks at his pen. \"There is the matter of the colours, sir. It is in the log.\""
      : w!.kind === "away" ? `"Then there ${w!.many ? "are" : "is"} the ${w!.many ? w!.name : rigged(d, w!.name)}, sir." He does not look up. "${w!.many ? "They are" : "She is"} in the log. ${ashby} keeps the log."`
      : w!.kind === "retaken" ? `"Then there ${w!.many ? "are" : "is"} the ${w!.name}, sir, that we had, and have not." He does not look up. "${w!.many ? "They are" : "She is"} in the log."`
      : w!.kind === "unboarded" ? `"${w!.many ? "They" : "She"} struck, sir, and I have nothing here to say that we went and took ${w!.many ? "them" : "her"}. It is in the log that we did not."`
      : `"There ${w!.many ? "are" : "is"} the ${w!.name}, sir, that struck, and ${d.left?.length ? "nobody went to" : "then thought better of it"}${d.left?.length ? (w!.many ? " them" : " her") : ""}. It is in the log."`;
    case "dead": return easy(d) ? `Mr Kitto looks at Mr Rennie's list, and then for somewhere else to look. "${cap(numberWords(d.killed))}, sir. At Plymouth they will call it a small number."` : `Mr Kitto has Mr Rennie's list under his hand, and keeps it there. "${cap(numberWords(d.killed))}, sir. The usual thing is to give the number."`;
    case "ask": return easy(d) ? "\"It is a good letter to ask for something on, sir, if there is anything you want. One does not always have so good a one.\"" : "\"And will you be asking for anything, sir? It is the last place for it, and the usual one.\"";
  }
}

/** An officer who may be named for the day: what he did in it, as the list tells it, and as the letter does after his name. */
export interface Officer { role: Role; name: string; did: string; clause: string }
/** The most that one letter names (the user, 2026-12-24). */
export const NAMED_MOST = 2;

/** Whom the captain may name, by their rank, each with what he did that day and nothing that the day does not bear out. */
export function officersOf(d: LetterDay, c: Career): Officer[] {
  const of = (role: Role, what: string, did: string, clause: string): Officer => ({ role, name: short(c, role), did: `${what} ${did}`, clause: `${role === "first-lieutenant" ? "my" : "the"} ${role === "second-lieutenant" ? "junior lieutenant" : role.replace("-", " ")}, ${clause}` });
  const hurt = d.wounded === 1 ? "one wounded man" : `${numberWords(d.wounded)} wounded`, won = d.struck.length > 0, away = d.boarded.length > 0;
  return [
    of("first-lieutenant", "First lieutenant.", won ? `He had the guns, and ${d.struck.length > 1 ? "they" : "she"} struck to them.` : "He had the guns, and kept them ready all day.", "whose guns decided it"),
    of("second-lieutenant", "Second lieutenant.", away ? "He took the boat across, and had her before dark." : "He fought the after guns.", away ? "who went away in the boat to take possession" : "who fought the after guns with great spirit"),
    of("master", "Master.", d.raked ? "He brought her round again after she was raked." : "From daybreak he put her where the guns would tell.", d.raked ? "who brought the sloop round under a raking fire" : "who laid the sloop where her guns would tell"),
    ...(d.wounded ? [of("surgeon", "Surgeon.", `He has ${hurt} below, and has not sat down since.`, `who has had ${hurt} under his hands and has not left them`)] : []),
    ...(d.fought ? [
      of("boatswain", "Boatswain.", "He knotted and spliced what was shot away aloft, as it went.", "who kept the rigging standing under fire"),
      of("gunner", "Gunner.", d.guns ? `He kept the powder coming, with ${numberWords(d.guns)} of the guns dismounted.` : "No gun waited for powder from first to last.", "who kept every gun supplied from first to last"),
    ] : []),
  ];
}
/** The wording that names these officers, and how it reads. */
export function naming(who: readonly Role[], d: LetterDay, c: Career): Wording {
  const all = officersOf(d, c).filter((o) => who.includes(o.role)), names = all.map((o) => o.name).join(" and "), reads = { credit: "officers" as const, praised: all.map((o) => o.role) };
  return { gist: `${names}.`, reads, words: d.struck.length ? `I owe the day to ${all.map((o) => (o.role === "second-lieutenant" ? `${o.name}, ${o.clause.replace("the junior lieutenant, ", "")}` : `${o.name}, ${o.clause}`)).join(", and to ")}.`
    : `${names} did all that ${all.length > 1 ? "officers" : "an officer"} could do with such a morning.` };
}
/** Those he names in a line of his: "1 master", "1 ashby penhallow". Null when it names nobody, or somebody who is not to be named, or too many. */
export function namedBy(line: string, d: LetterDay, c: Career): Role[] | null {
  const [n, ...who] = line.trim().toLowerCase().split(/[\s,]+/), all = officersOf(d, c); if (n !== "1" || !who.length || who.length > NAMED_MOST) return null;
  const found = who.map((w) => all.find((o) => o.role === w || o.name.toLowerCase().split(" ").at(-1) === w)?.role);
  return found.every((r) => r) ? all.map((o) => o.role).filter((r) => found.includes(r)) : null;
}

/** The clerk's wordings of a matter: three, and for the credit of the day a fourth, which is the captain's own. Between them they reach some of its cells; the rest are his to find. */
export function wordingsOf(m: Matter, d: LetterDay, c: Career): Wording[] {
  const ashby = short(c, "first-lieutenant"), lisle = short(c, "second-lieutenant");
  const time = d.fought ? spell(d.fought) : "a short action", struck = listed(d.struck.map((n, i) => `${i ? "the " : ""}${rigged(d, n)}`)), won = d.struck.length > 0;
  const prizes = d.merchants.length ? ` The ${listed(d.merchants)} of the convoy ${d.merchants.length === 1 ? "is" : "are"} taken also.` : "";
  // Where the letter has something worse to own to, those that were left are told with the rest of the day.
  const others = unsent(d).length && wrongOf(d)?.kind !== "ran" ? ` ${struckToMe(d)} No boat was sent to ${unsent(d).length > 1 ? "them" : "her"}, and ${gone(d)}.` : "";
  const held = !d.boarded.length ? "" : d.boarded.length === d.struck.length ? `, and ${d.boarded.length === 1 ? "is" : "are"} in my possession` : `, and I have possession of the ${listed(d.boarded)}`;
  // The matter of the dead is not raised when there are none, so the day's good fortune is told with the rest of it.
  const whole = d.killed ? "" : ` I have the satisfaction to add that we have nobody killed${d.wounded ? `, and ${numberWords(d.wounded)} wounded` : " or wounded"}.`;
  const met = d.opened !== undefined || d.fought !== undefined;
  switch (m) {
    case "telling":
      if (!won) return [
        { gist: "Plainly, and briefly.", words: `${met ? "I brought the escort to action, but could not make any of them strike." : "I stood for the escort, but could not bring them to action."}${prizes}${others}${whole}`, reads: { manner: "plain" } },
        { gist: "Fully, that he may see it was tried.", words: `I made sail for the nearest of the escort as soon as the fog would let me see her, ${met ? "and we exchanged fire for some time. None of them struck." : "and could not come up with her."}${prizes}${others}${whole}`, reads: { manner: "plain" } },
        { gist: "With an apology.", words: `I am sensible that an abler officer would have made more of such a morning. ${met ? "I engaged the escort, and could not make any of them strike." : "I could not bring the escort to action."}${prizes}${others}${whole}`, reads: { manner: "humble" } },
      ];
      return [
        { gist: "Plainly, as the service writes.", words: `I closed with the escort, and after ${time} the ${struck} struck${held}.${prizes}${others}${whole}`, reads: { manner: "plain" } },
        { gist: "Fully, every move of it.", words: `I stood for the ${rigged(d, d.struck[0]!)} as soon as she could be made out. We were engaged for ${time}${d.raked ? ", and were raked," : ""} before her colours came down.${d.struck[1] ? ` The ${rigged(d, d.struck[1])} struck in her turn.` : ""}${d.boarded.length ? ` I have possession of the ${listed(d.boarded)}.` : ""}${prizes}${others}${whole}`, reads: { manner: "plain" } },
        { gist: "Humbly, as a first letter.", words: `I can claim little for myself in what followed, ${(d.fought ?? 99) < 45 ? "beyond having been there" : "and a better officer would have been quicker about it"}. After ${time} the ${struck} struck${held}.${prizes}${others}${whole}`, reads: { manner: "humble" } },
      ];
    case "credit":
      if (!won) return [
        { ...naming(["first-lieutenant", "second-lieutenant"], d, c), gist: "The officers." },
        { gist: "The people.", words: "The people stood to their guns with great steadiness all day, and deserved a better end to it.", reads: { credit: "people" } },
        { gist: "Every man his duty.", words: "Every officer and man did his duty.", reads: { credit: "shared" } },
        { gist: "Yourself.", words: "I must observe, in justice to myself, that nothing was left undone that morning which my own exertions could have done.", reads: { credit: "self" } },
      ];
      return [
        naming(["first-lieutenant", "second-lieutenant"], d, c),
        { gist: "The people.", words: `The people stood to their guns as if they had been years together, and it was to them that ${d.struck.length > 1 ? "they" : "she"} struck.`, reads: { credit: "people" } },
        { gist: "Every man his duty, and none above another.", words: "Every officer and man did his duty, and I will not name one above the rest.", reads: { credit: "shared" } },
        { gist: "Yourself.", words: "I must observe, in justice to myself, that the day was decided by the resolution I took at daybreak, and by the manner in which I brought the sloop into action.", reads: { credit: "self" } },
      ];
    case "fault": {
      const w = wrongOf(d)!, n = w.name, silent = { gist: "Leave it out.", words: "", reads: { fault: "leftout" as const } };
      switch (w.kind) {
        case "colours": return [
          { gist: "Tell it, and take it on yourself.", words: `I must also acquaint you that the sloop's guns were fired while ${d.falseColours === "none" ? "no" : "French"} colours were flying. The order was mine.`, reads: { fault: "owned" } },
          { gist: "Tell it, and give the reason.", words: `In the haste of coming to action the sloop's guns were fired before her own colours could be hoisted.`, reads: { fault: "excused" } }, silent];
        case "retaken": return [
          { gist: "Tell it, and take it on yourself.", words: `The ${n}, which I had taken, ${w.many ? "were retaken with their prize crews" : "was retaken with her prize crew"}. I left ${w.many ? "them" : "her"} too far from me, and the fault of it is mine.`, reads: { fault: "owned" } },
          { gist: "Tell it, and give the reason.", words: `The ${n} ${w.many ? "were" : "was"} retaken while the sloop was engaged elsewhere, and I could not come to ${w.many ? "them" : "her"}.`, reads: { fault: "excused" } }, silent];
        case "away": return [
          { gist: "Tell it, and take it on yourself.", words: `The ${n} got away from me. That is my own fault, and I make no excuse for it.`, reads: { fault: "owned" } },
          { gist: "Tell it, and give the reason.", words: `The ${n} hauled off, and I could not come up with ${w.many ? "them before they were" : "her before she was"} lost to sight${d.ended === "fog" ? " in the fog" : ""}.`, reads: { fault: "excused" } }, silent];
        case "unboarded": return [
          { gist: "Tell it, and take it on yourself.", words: `I had not a boat away in time to take possession of the ${n}, and that is my own fault.`, reads: { fault: "owned" } },
          { gist: "Tell it, and give the reason.", words: `The day ended before a boat could be got to the ${n}, and I was obliged to leave ${w.many ? "them" : "her"}.`, reads: { fault: "excused" } }, silent];
        case "ran": return [
          { gist: "Tell it, and take it on yourself.", words: `${struckToMe(d)} I ought to have sent a boat to ${w.many ? "them" : "her"}, and did not, and ${gone(d)}.`, reads: { fault: "owned" } },
          { gist: "Tell it, and give the reason.", words: `${struckToMe(d)} While we were engaged with the escort no boat could be got to ${w.many ? "them" : "her"}, and ${gone(d)}.`, reads: { fault: "excused" } }, silent];
      }
    }
    // eslint-disable-next-line no-fallthrough
    case "dead": return [
      { gist: "The number, and the surgeon's list.", words: `Our loss is ${numberWords(d.killed)} killed and ${d.wounded ? numberWords(d.wounded) : "none"} wounded. The surgeon's list goes with this.`, reads: { dead: "form" } },
      { gist: "The number, and a word for them.", words: `We have ${numberWords(d.killed)} killed and ${d.wounded ? numberWords(d.wounded) : "none"} wounded. I had not commanded them a fortnight, and I find ${d.killed === 1 ? "I knew him" : "I knew them all"}.`, reads: { dead: "felt" } },
      { gist: "Leave it to the surgeon's list.", words: "The surgeon's list goes with this.", reads: { dead: "unsaid" } },
    ];
    case "ask": return [
      { gist: "Nothing.", words: "", reads: { asked: "nothing" } },
      d.killed ? { gist: "Something for the widows.", words: `I beg that something may be done for the ${d.killed === 1 ? "family of the man" : "families of those"} we have lost, whose ${d.killed === 1 ? "name" : "names"} I will send.`, /* It speaks for the dead as well, whatever else is said of them, and Jev reads it so. */ reads: { asked: "people", dead: "felt" } }
        : { gist: "The people's pay.", words: "I beg that the people may have what is owing to them of their pay, some of them being above a year behind with it.", reads: { asked: "people" } },
      { gist: "The sloop's wants.", words: `${d.heavy || d.raked ? "The sloop is a good deal knocked about, and I beg she may be taken in hand by the yard" : "I beg the sloop may be taken in hand by the yard when she comes in"}${d.killed + d.wounded ? ", and that I may have men to make up her complement" : ""}.`, reads: { asked: "ship" } },
    ];
  }
}

/** What he says, once, of a number that is not the surgeon's, and of a boat that never went. */
export const KITTO_COUNTS = (killed: number, given: number) => `Mr Kitto lifts his pen off the paper. "Mr Rennie has ${numberWords(killed)}, sir," he says. "You have given me ${given ? numberWords(given) : "none"}."`;
export const KITTO_LOG = "Mr Kitto lifts his pen off the paper. \"It is in the log that nobody went, sir,\" he says. \"Mr Ashby wrote it down at the time.\"";

/** Of a slip of the pen, and of a sentence left in the middle. */
export const KITTO_BARE = (words: string) => `Mr Kitto turns his paper to the light. "I have '${words}' here, sir," he says, "and nothing else."`;
/** Of how long it lasted, when the log says otherwise by a long way. */
export const KITTO_CLOCK = (minutes: number) => `Mr Kitto lifts his pen off the paper. "The log makes it ${spell(minutes)}, sir," he says. "Mr Ashby had his watch out."`;
/** To a passage that stops at a comma. */
export const KITTO_COMMA = "Mr Kitto waits with his pen up. \"There is a comma, sir,\" he says, as another man would say that there was a step.";
/** To a captain who asks the clerk himself what to put. */
export const KITTO_SPOKEN_TO = "Mr Kitto considers it. \"I should put what happened, sir, and stop,\" he says. \"But it is your name that goes at the bottom.\"";
export const KITTO_HUNG = (last: string) => `Mr Kitto waits with his pen up. "'${last[0]!.toUpperCase()}${last.slice(1)}', sir?" he says.`;

/** What Mr Kitto lets be seen as he takes down the captain's own words: each once in a letter, and the first here that fits. */
export type Notice = "sharp" | "officer" | "coarse" | "strange" | "dead" | "long" | "short" | "own";
export const KITTO_NOTICES: Record<Notice, string> = {
  sharp: "Mr Kitto's pen stops, and after a moment goes on.",
  officer: "Mr Kitto comes to the name, and writes it, and blots it, though it does not want blotting.",
  coarse: "Mr Kitto looks up. \"With a dash, I think, sir,\" he says.",
  strange: "Mr Kitto writes it down as you said it, and looks at it, and leaves it.",
  dead: "Mr Kitto takes longer over that than over all the rest, and does not look up at the end of it.",
  long: "Mr Kitto has it all, and rubs the cramp out of his fingers when he thinks you are not looking.",
  short: "Mr Kitto waits, in case there is some more of it.",
  own: "Mr Kitto puts his own beginnings away under the log, not at all offended.",
};

/** The clerk will not write it, the first time; and what he says if the captain insists. */
export const KITTO_REFUSES = "Mr Kitto has stopped writing. \"I cannot put that to Sir Edmund, sir,\" he says to the ink-pot. \"I will put down whatever you like to tell me. But if I put down that, there will be another captain in that chair by the end of the month, and I should have to break him in.\"";
export const KITTO_YIELDS = "He writes it out very fair, and sands it, and says no more about it.";

// ── Sir Edmund ───────────────────────────────────────────────────────────────

const COLOURS = (d: LetterDay) => (d.falseColours === "none" ? "without first showing his colours" : "under false colours");

/**
 * The day as the letter has it. He answers three days after it, with nothing before him but the letter and the surgeon's list (the user, 2026-12-24: he finds out later):
 * what it denies he believes did not happen. What it only leaves out, he does not remark on, unless to say so.
 */
const believed = (d: LetterDay, r: LetterReading): LetterDay => {
  const w = r.fault === "denied" && good(d) ? wrongOf(d)?.kind : undefined;
  return w === "away" ? { ...d, away: [], verdict: "par" } : w === "retaken" ? { ...d, retaken: [] } : w === "ran" ? { ...d, ran: [], left: [] } : d;
};
/** Whether it says nothing of an escort that got away. */
const silentOfHer = (d: LetterDay, r: LetterReading) => r.fault === "leftout" && wrongOf(d)?.kind === "away";

/** His opening, by the day as he has it. */
function opening(d: LetterDay, r: LetterReading): string {
  switch (d.verdict) {
    case "par": return r.count !== undefined || r.scolded?.length ? "I have read your letter. It was a good day, and I have had to look for it." : "I have read your letter with great satisfaction. A creditable first command.";
    case "below": return silentOfHer(d, r) ? "I have read your letter, and am glad of it. An escort struck is a fair beginning." : "I have read your letter. One of the escort struck is something. I had hoped to hear of both.";
    case "nothing": return "I have read your letter, and am disappointed. A French convoy lay scattered before you in daylight.";
    default: return d.boarded.length ? `I note your letter. You have brought me ${d.boarded.length > 1 ? "two prizes" : `the ${rigged(d, d.boarded[0]!)}`}, and I am obliged to you. I had hoped, with a convoy lying scattered before you, for rather more of the convoy.` : `I note your letter. Something has been done; but a convoy scattered${d.struck.length ? " and its escort crippled offered more" : " before you offered more"}.`;
  }
}

/** A letter he thinks long, in words. */
export const LONG_LETTER = 190;

export const MANNER_PARTS: Record<Manner, (d: LetterDay, r: LetterReading) => string> = {
  humble: (d) => (good(d) ? "You need not apologise for a victory. Leave that to the French." : "You think poorly of the day. So do I; but I do not want a captain who comes round to my opinion so quickly."),
  plain: (d, r) => (r.length > LONG_LETTER ? (good(d) ? "It is longer than I like, and the printer will like it the better for that." : "It is a long letter for what is in it.") : good(d) ? "It is the right length. I wish more officers would find it." : "It is no longer than it need be, which on this occasion was wise."),
  boastful: (d) => (good(d) ? "I have struck out the adjectives before sending it on, and it is now a very good letter." : "It is a very fine letter. I looked all through it for the victory."),
};

export const CREDIT_PARTS: Record<Credit, (d: LetterDay, c: Career, r?: Pick<LetterReading, "praised">) => string> = {
  // Neither for him nor against him (the user, 2026-12-24): it is his own people who mind it.
  self: (d) => (good(d) ? "You tell me very clearly what you did yourself. I like to hear a sea captain speak with confidence, and I shall expect more considerable things of you on the strength of it." : "You tell me what you did yourself. I like to hear a sea captain speak with confidence, and I look to you for a day that will better bear it."),
  officers: (d, _c, r) => (good(d) ? `A captain who gives his officers the day has commonly got officers who earned it. I have written the ${r?.praised.length === 1 ? "name" : "names"} down, and I do not write down many.` : d.struck.length ? "You praise your officers, and I have their names. I should like to have them again, at the foot of a larger day." : "You praise your officers for a day on which little was done. They will have thanked you for it. I do not know that they should."),
  people: (d) => (good(d) ? "You give your people the whole of it. I read it twice to learn what you had done yourself." : "Your people did well, you say. People do, when they are shown what to do."),
  fortune: (d) => (good(d) ? "You put it down to luck. I have known a number of lucky officers. They were mostly to windward at the time." : "You speak of luck. I observe the French had the rest of it."),
  shared: (d) => (good(d) ? "You share it out like a purser with the captain watching, and nobody can complain of his portion." : "You find a share of it for everybody. I had supposed they were all there."),
  none: () => "You do not say to whom it is owing. I shall have to suppose it was somebody.",
};

export const FAULT_PARTS: Record<Fault, (d: LetterDay) => string> = {
  owned: (d) => { const w = wrongOf(d)!; return w.kind === "away" ? `You tell me of the ${w.name} before I could ask. I had rather have that from an officer than ${w.many ? "the ships" : `the ${d.rigs[d.away[0]!] ?? "ship"}`}.` : "You tell me the worst of it yourself, before I could ask. I have noted the fault, and I have noted that."; },
  excused: (d) => { const w = wrongOf(d)!; return w.kind === "away" ? `You tell me why the ${w.name} got away. They are good reasons. I notice that none of them is you.` : "You tell me how it came to go wrong. They are good reasons. I notice that none of them is you."; },
  blamed: () => "You lay the failure to another man's account. He is under your command, sir, and so it is your account. Do not send me that sentence again.",
  leftout: (d) => (good(d) ? "Your letter does not tell me of anything that went amiss, and so I take it that nothing did." : "Your letter is short of particulars, and I shall ask you for them."),
  denied: () => "",
  clear: () => "",
};

export const DEAD_PARTS: Record<Dead, (d: LetterDay) => string> = {
  felt: () => "What you say of your dead I have not sent to the printer. It was not written for him. I have kept it.",
  form: (d) => (d.heavy ? `I am sorry for your people. ${cap(numberWords(d.killed))} killed is a great many out of a sloop. Write to their families in your own hand; they will know a clerk's.` : ""),
  unsaid: (d) => `Your surgeon's list came by the same boat as your letter. It has ${numberWords(d.killed)} ${d.killed === 1 ? "name" : "names"} on it. Your letter does not seem to have met ${d.killed === 1 ? "him" : "them"}.`,
  nobody: () => "",
};

const FELT_BRIEF = "You gave your dead one line. I have read a good many pages that said less, and I have not sent it to the printer.";

/** A false number of the dead, to a man who has the surgeon's list. */
const MISCOUNT = (n: number, d: LetterDay) => `You write that you had ${n ? numberWords(n) : "nobody"} killed. Your surgeon writes ${numberWords(d.killed)}. I have believed the surgeon. ${n < d.killed ? "I should like to know which of them you thought I would not miss." : "It is the first time I have known an officer to add to them."}`;

const ofTheDead = (r: LetterReading, d: LetterDay) => (r.count !== undefined ? MISCOUNT(r.count, d) : r.dead === "felt" && r.brief ? FELT_BRIEF : DEAD_PARTS[r.dead](d));

export const ASK_PARTS: Record<Asked, (d: LetterDay, c: Career, r: LetterReading) => string> = {
  nothing: (_d, _c, r) => (r.manner === "humble" ? "" : "You ask for nothing, which I have remarked."),
  // Passed over: it is for the inn, the day she is home, and the clerk does not offer it (the user, 2026-12-24).
  ashby: () => "",
  ship: (d) => (good(d) ? "The yard has my order to be quick with you. The men you must find as everybody finds them." : "The yard will take you in your turn."),
  people: (d) => (d.killed
    ? "Send me the names of the widows, and of the mothers where there is no wife, with their parishes. There is a bounty for them, and it is slow. It is less slow when I ask about it."
    : "You ask for something for your people. Send me a list, with the reasons, and make it short. I do not promise the half of it."),
  self: (d) => (good(d) ? "You ask for something for yourself. So does every commander on the list; but most of them have the delicacy to do it through a cousin." : "You ask for something for yourself. On this letter, sir?"),
};

/** What he asked for by name, answered by name. */
export const WANT_PARTS: Record<Want, (d: LetterDay, c: Career) => string> = {
  surgeon: () => "There is not a second surgeon to be had in Plymouth, or not one that I would put into a ship with people I liked.",
  wounded: () => "Your wounded go to the hospital at Stonehouse, by my order, and will be fed there as if somebody had asked.",
  families: (d, c) => ASK_PARTS.people({ ...d, killed: Math.max(1, d.killed) }, c, {} as LetterReading),
  cruise: () => "You ask to be sent out again. It is the only thing in the letter that will cost the King nothing, and you shall have it as soon as she will swim.",
  ashby: () => "",
  rest: () => "You may have a fortnight in port. You will find that the people are more tired at the end of it.",
};
/** Two of the things he asked for, and no more: he was not writing to his uncle. */
function asking(r: LetterReading, d: LetterDay, c: Career): string {
  const wants = r.wants?.length ? r.wants.filter((w) => w !== "ashby") : null;
  return wants ? wants.slice(0, 2).map((w) => WANT_PARTS[w](d, c)).join(" ") + (wants.length > 2 ? " For the rest of it, you must ask again when you have been longer in command." : "") : ASK_PARTS[r.asked](d, c, r);
}

/** Of the officers he finds fault with, by name and to an admiral. Where he has laid the day's fault on somebody that part says it. */
function scolding(r: LetterReading, c: Career): string {
  if (!r.scolded?.length || r.fault === "blamed") return "";
  return r.scolded.includes("first-lieutenant") ? `As to ${short(c, "first-lieutenant")}, I have your opinion of him. He has not been asked for his opinion of you.`
    : `You find fault with ${listed(r.scolded.map((w) => short(c, w)))}. That is a thing to be said to an officer's face, and I shall suppose that you have said it.`;
}

/** Two cells that say more together than apart: a line after his name. The first that fits is used. */
export const POSTSCRIPTS: { id: string; when: (r: LetterReading, d: LetterDay) => boolean; words: (d: LetterDay, c: Career) => string }[] = [
  { id: "credit-away-blame-kept", when: (r) => r.fault === "owned" && !r.scolded?.length && (r.credit === "people" || r.credit === "officers" || r.credit === "shared"),
    words: () => "You give away the credit and keep the blame. I do not get many of those, and I shall be glad to see what one looks like." },
  { id: "all-for-himself", when: (r) => r.credit === "self" && r.asked === "self",
    words: () => "I have looked in the list for a larger ship, and find we have only the ones we have." },
  { id: "luck-and-humble", when: (r, d) => r.credit === "fortune" && r.manner === "humble" && good(d),
    words: () => "It is possible you are good at this. You had better get used to the idea before the French do." },
];

export interface Answer { paragraphs: string[]; postscript?: string; }

/** He sends for the captain, and names the day and the hour (the user, 2026-12-24). */
const summons = (d: LetterDay): string => `${d.verdict === "par" ? "I should like to hear the rest of it from you. " : good(d) ? "" : "There is more to be said of this than I care to put in a letter. "}You will wait on me aboard the ${FLAGSHIP} ${SUMMONED}.`;

/** Sir Edmund's answer: the day's opening, a part from each row, and the hour at which he is to come. */
export function answerTo(r: LetterReading, day: LetterDay, c: Career): Answer {
  const d = believed(day, r);
  if (d.falseColours) return { paragraphs: [
    `You are superseded in the command of the ${d.ship}, and are to strike your pennant and come ashore.`,
    `To fire ${COLOURS(d)} is a thing the service will not forgive in any officer, whatever else was done that day.${r.fault === "owned" ? " I have marked that you told me of it yourself. It alters nothing, but I have marked it." : " I had it from the prisoners, sir, and not from you."}`,
  ] };
  const join = (...xs: string[]) => xs.filter(Boolean).join(" ");
  const p = POSTSCRIPTS.find((x) => x.when(r, d));
  return {
    paragraphs: [join(opening(d, r), MANNER_PARTS[r.manner](d, r)), CREDIT_PARTS[r.credit](d, c, r), scolding(r, c), FAULT_PARTS[r.fault](d), ofTheDead(r, d), asking(r, d, c), summons(d)].filter(Boolean),
    ...(p ? { postscript: p.words(d, c) } : {}),
  };
}

/** For words no officer could send, sent all the same. */
export function supersededFor(d: LetterDay): Answer {
  return { paragraphs: [
    `You are superseded in the command of the ${d.ship}, and are to strike your pennant and come ashore on receipt of this.`,
    "I have shown your letter to nobody. My secretary, who opened it, has asked to be excused from opening the next. I do not know what you meant by it, and I find I have no curiosity in the matter.",
  ] };
}

// ── What comes of it ─────────────────────────────────────────────────────────

/** Whether the Gazette prints it: whole, with the captain's own words; cut down by the Admiralty's Secretary; or not at all. */
export function printed(r: LetterReading, d: LetterDay): "whole" | "cut" | "not" {
  if (d.falseColours || !good(d)) return "not";
  return r.manner === "boastful" || r.length > LONG_LETTER * 1.6 ? "cut" : "whole";
}

/** What the ship makes of it when it comes aboard: the last thing read. By whom he gave the day to, and whether it was printed. */
export function aboard(r: LetterReading, d: LetterDay, c: Career): string[] {
  const ashby = short(c, "first-lieutenant"), lisle = short(c, "second-lieutenant"), brand = short(c, "coxswain");
  const ill = (r.scolded ?? []).map((x) => short(c, x));
  const out: string[] = [], log = r.fault === "denied" ? [`${ashby}, who keeps the log, has not remarked on your letter. He has begun to have the log signed.`] : [];
  if (printed(r, d) === "not") {
    out.push(d.boarded.length ? `Nothing in the Gazette this week, nor the week after. The boats go rather out of their way, all the same, to pass under the ${d.boarded[0]}'s stern.` : "Nothing in the Gazette this week, nor the week after. Nobody in the gunroom says so.");
    if (r.credit === "people") out.push(`${brand}, your coxswain, says the people know what was in the letter all the same. He does not say how. Mr Kitto is very busy with his pens.`);
    return [...out, ...log];
  }
  switch (r.credit) {
    case "self": out.push(`The Gazette came aboard with the bread. ${ashby} read it in the gunroom, and passed it to ${lisle}, and ${lisle} passed it back. ${ashby} says it is a very clear account. ${short(c, "master")} asked him what action it was of.`, "The people have had it read to them as well. They are very civil about it, and there has been no singing on the forecastle since."); break;
    case "officers": out.push(`The Gazette came aboard with the bread. ${lisle} has bought four. ${ashby} has bought one, and believes nobody saw him.`); break;
    case "people": out.push(`${brand}, your coxswain, says what you wrote has been read out on the forecastle three times, and that the cook has it by heart. A man who was sick in the hold all day is now understood to have fired the shot that did it.`); break;
    case "fortune": out.push("The people have made up their minds that you are lucky. It is worth more to them than your being good, and they will go further for it."); break;
    case "shared": out.push("The gunroom has it pinned up over the table. They have been through it for something to quarrel about and found nothing, and are a little let down."); break;
    case "none": out.push(`The Gazette came aboard with the bread. The gunroom has been through it for a name, and ${ill.length ? `the only ${ill.length > 1 ? "ones" : "one"} in it ${ill.length > 1 ? "are" : "is"} ${listed(ill)}. Nobody has read that part of it aloud` : `there is only the ${d.ship}'s`}.`); break;
  }
  // He knew of it from Mr Kitto the same night, and has had it out with the captain at the inn since (inn.ts).
  if (r.credit !== "none" && r.scolded?.includes("first-lieutenant")) out.push(`The passage about ${ashby} is there with the rest, and the gunroom leave it out when they read the letter aloud.`);
  if (r.dead === "felt") out.push("Mr Rennie asked for the loan of your rough copy, and brought it back within the hour. He said the hand was very legible, and he has never come so near to paying you a compliment.");
  return [...out, ...log];
}

/** What each cell writes to the career (ESTIMATE, to tune in play). The letters themselves are kept by the scene. */
export function effectsOf(r: LetterReading, d: LetterDay): Effect[] {
  if (d.falseColours) return [];
  const e: Effect[] = [], w = wrongOf(d);
  if (r.manner === "boastful") e.push({ regard: "carrow", by: -1 });
  switch (r.credit) {
    case "self": e.push({ regard: "first-lieutenant", by: -1 }, { regard: "second-lieutenant", by: -1 }, { regard: "master", by: -1 }, { treatment: { kind: "conduct", cause: "his letter after the Breton coast, which spoke only of himself", by: -1 } }); break;
    case "people": e.push({ treatment: { kind: "conduct", cause: "his letter after the Breton coast, which gave them the day", by: 1 } }); break;
    case "fortune": e.push({ treatment: { kind: "conduct", cause: "they have made up their minds he is lucky", by: 1 } }); break;
    default: break;
  }
  for (const who of r.praised) e.push({ regard: who, by: 1 }, ...(printed(r, d) === "not" ? [] : [{ noted: who, by: 1 }]));
  for (const who of r.scolded ?? []) e.push({ regard: who, by: -2 });
  if (r.scolded?.includes("first-lieutenant")) e.push({ ledger: { who: "first-lieutenant", kind: "grudge", cause: "you wrote ill of him to Sir Edmund after the Breton coast, and he came to hear of it" } });
  if (r.fault === "owned") e.push({ regard: "carrow", by: 1 });
  if (r.fault === "blamed") e.push({ regard: "carrow", by: -1 }, { regard: "master", by: -1 });
  if (r.fault === "leftout") e.push({ ledger: { who: "first-lieutenant", kind: "he-owes", cause: `he kept the log of that day, and has said nothing of what your letter left out${w ? ` about the ${w.name}` : ""}` } });
  if (r.fault === "denied") e.push({ regard: "first-lieutenant", by: -1 });
  if (r.dead === "felt") e.push({ regard: "surgeon", by: 1 }, { treatment: { kind: "kindness", cause: "what he wrote of the dead, which got about", by: 1 } });
  if (r.count !== undefined) e.push({ regard: "carrow", by: -1 }, { regard: "surgeon", by: -1 });
  if (r.dead === "unsaid") e.push({ regard: "surgeon", by: -1 });
  if (r.asked === "nothing") e.push({ regard: "carrow", by: 1 });
  if (r.asked === "ship" && good(d)) e.push({ yard: "plymouth", by: 1 });
  if (r.asked === "people") e.push({ regard: "carrow", by: 1 }, { treatment: { kind: "kindness", cause: "what he asked of the admiral for them, after the Breton coast", by: 1 } });
  if (r.asked === "self") e.push({ regard: "carrow", by: -1 });
  return e;
}
