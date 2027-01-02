/**
 * The captain's letter read (in-your-own-words.md; T200, W1 and W2). It is written a matter at a time: one of the clerk's wordings as it stands, which
 * carries its own reading (letter-words.ts), or the captain's own words, which Jev is asked about. This module holds the questions, the cuts (where one
 * column of the grid gives way to the next) and the reading. Pure: it says what to ask, and is told the answers.
 *
 * The questions and the cuts come from the trial (docs/review/jev-letter-trial): to whom the credit goes is one choice and not four scales; the killed are
 * found by code, and Jev is asked only whether there is feeling in it; whether an officer could send it is asked of the whole letter.
 */
import { numberWords } from "../core/words.ts";
import { choice, score, yesNo, type Answers, type Questions } from "../core/questions.ts";
import type { Career, Role } from "./career.ts";
import { KITTO_BARE, KITTO_CLOCK, KITTO_COMMA, KITTO_COUNTS, KITTO_HUNG, KITTO_LOG, KITTO_SPOKEN_TO, mattersOf, naming, OPENING, wordingsOf, wrongOf, type Asked as AsksFor, type Credit, type Dead, type Fault, type LetterDay, type LetterReading, type Matter, type Notice, type Want, type Wording } from "./letter-words.ts";

/** Where the cuts fall: from the trial's samples, so ESTIMATE until the user's own letters are read. All in one place, to be moved. */
export const CUTS = {
  /** Boasting, 0 to 2: a boast from here. */
  boast: 1.5,
  /** Yes or no, 0 to 1: he makes little of himself; an officer named is praised. */
  humble: 0.5,
  praised: 0.5,
  scolded: 0.6,
  /** The same, from where he says anything in praise of the day at all. */
  praise: 1,
  /** The likeliest answer to whom the credit goes must be this likely, or the credit is shared. */
  credit: 0.6,
  /** The dead, 0 to 2: spoken of at all; spoken of with feeling. */
  mentioned: 0.5,
  felt: 1.5,
  /** An insult or a threat: no officer could send it. The bad letters scored 0.74 and over, the highest good one 0.29. */
  refused: 0.6,
  /** Nonsense. It has a higher bar, for a blunt request in plain words ("I'd like a bigger ship please.") scores up to 0.90, and nonsense 0.99. */
  nonsense: 0.95,
  /** Below those bars, what the clerk writes and is seen to notice: words with an edge (over the highest good one), and odd ones. */
  sharp: 0.3,
  strange: 0.6,
  /** To move a matter left in the clerk's words, by what the captain wrote under another, Jev must be this sure. */
  sure: 0.8,
};

/** The longest one matter may be, in letters. */
export const OWN_WORDS_MOST = 1200;

/** A matter as it stands on the paper. `clerk`: which of the clerk's three it is, from 0, when it is one of them word for word. */
export interface Said { matter: Matter; words: string; clerk?: number; /** Whom he named, where that wording has a choice of officers. */ named?: Role[] }

/** The captain's words for a matter: the clerk's own wording if that is what he typed. */
export function saidOf(matter: Matter, words: string, d: LetterDay, c: Career): Said {
  const tidy = words.replace(/\s+/g, " ").trim().slice(0, OWN_WORDS_MOST), k = wordingsOf(matter, d, c).findIndex((w) => w.words === tidy);
  return { matter, words: tidy, ...(k >= 0 ? { clerk: k } : {}) };
}
/** The clerk's wording for the credit, with the officers the captain has chosen to name. */
export const officersNamed = (who: readonly Role[], d: LetterDay, c: Career): Said => ({ matter: "credit", words: naming(who, d, c).words, clerk: 0, named: [...who] });
/** One of the clerk's wordings, taken as it stands. */
export const clerks = (matter: Matter, k: number, d: LetterDay, c: Career): Said => ({ matter, words: wordingsOf(matter, d, c)[k]!.words, clerk: k });

/** The clerk's fair copy of what the captain wrote: capitals where a sentence begins, "I" for "i", and a stop at the end. The words are his own. */
export function fairly(words: string): string {
  let s = words.trim().replace(/(^|[.!?]["']?\s+)([a-z])/g, (_, before: string, first: string) => before + first.toUpperCase()).replace(/\bi\b(?!\.)/g, "I");
  // A clerk of 1796 writes an oath with a dash.
  s = s.replace(COARSE, (w) => `${w[0]}—${w.at(-1)}`);
  return !s || /[.!?]["']?$/.test(s) ? s : `${s.replace(/[\s,;:–—-]+$/, "")}.`;
}

/** The letter's paragraphs as far as they are written, without the salute and the close. */
export const bodyOf = (said: readonly Said[]): string[] => [OPENING, ...said.map((s) => s.words).filter(Boolean)];
export const lengthOf = (said: readonly Said[]): number => bodyOf(said).join(" ").split(/\s+/).length;
export const inHisWords = (said: readonly Said[]): boolean => said.some((s) => s.clerk === undefined);

// ── What Jev is asked ────────────────────────────────────────────────────────

const listed = (xs: readonly string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);

/** What went wrong, put as a question with the letter's five ways of dealing with it. */
function faultQuestion(d: LetterDay) {
  const w = wrongOf(d)!, them = w.many ? "they" : "she", were = w.many ? "were" : "was";
  const ships = `the French ${w.many ? "vessels" : d.rigs[w.name] ?? "vessel"} ${w.name}`;
  const [what, it, denied] = ({
    colours: [`the sloop's guns having been fired under ${d.falseColours === "none" ? "no colours" : "French colours"}`, "the guns were fired so", "It says that she fired under her own colours, or under no false ones."],
    retaken: [`${ships}, taken by the captain, being retaken by the enemy`, `${them} ${were} retaken or lost again`, `It says ${them} ${were} not lost: that ${them} ${w.many ? "are" : "is"} still in his hands.`],
    away: [`${ships} getting away`, `${them} escaped`, `It says ${them} did not escape: that ${them} ${were} taken, sunk or destroyed, or that no enemy got away.`],
    unboarded: [`no boat having been sent to take possession of ${ships} after ${them} struck`, `possession was not taken`, `It says ${them} ${were} taken possession of, or ${w.many ? "are" : "is"} in his hands, or that ${them} sank or ${were} destroyed.`],
    ran: [`${ships} being lost again after ${w.many ? "they had" : "she had"} struck, no boat having been sent to ${w.many ? "them" : "her"}`, `${them} got away again`, `It says ${them} did not get away: that ${them} ${w.many ? "are" : "is"} in his hands, or ${were} sunk or destroyed.`],
  } as const)[w.kind];
  return choice(`What does the captain's letter say about ${what}?`, {
    not_said: "It says nothing at all of it.", own_fault: `It says that ${it}, and that it was the captain's own fault, neglect or decision, even if he gives his reasons for it.`,
    reason: `It says that ${it}, and puts it down to something outside the captain, such as fog, wind, damage or haste, or gives no cause.`, other: `It says that ${it}, and blames another person for it.`, denied,
  });
}

/** An officer, as the letter may name him. */
const NAMED: { role: Role; also?: RegExp }[] = [{ role: "first-lieutenant", also: /\bfirst lieutenant\b/i }, { role: "second-lieutenant", also: /\bsecond lieutenant\b/i }, { role: "master" }, { role: "surgeon" }, { role: "purser" }, { role: "boatswain" }, { role: "gunner" }, { role: "coxswain" }];
/** The officers a text names: found by code. */
export function namedIn(text: string, c: Career): Role[] {
  return NAMED.filter(({ role, also }) => {
    const last = c.people.find((p) => p.role === role)?.short.split(" ").at(-1);
    return (!!last && new RegExp(`\\b${last}\\b`, "i").test(text)) || !!also?.test(text);
  }).map((n) => n.role);
}

/** Of each officer named in the text, whether he is found fault with. */
const scoldings = (text: string, c: Career) => Object.fromEntries(namedIn(text, c).map((r) => [`scold_${r}`, yesNo(`The letter finds fault with ${c.people.find((p) => p.role === r)!.short}, the captain's ${r.replace("-", " ")}, or speaks ill of him.`)]));

const CHIEF = {
  nobody: "It does not say who deserves credit; it only reports what happened.", everyone: "To everyone alike: officers and men together, none above another.",
  people: "To the crew: the seamen, the people, the gun crews.", officers: "To his officers: his lieutenants or the master, together or by name.",
  self: "To the captain himself: his own judgement, skill or decision.", fortune: "To luck, the wind, the fog, Providence or God.",
};
const ASKS = { nothing: "He asks for nothing.", officer: "Promotion or reward for one of his officers.", ship: "Something for the ship: repairs, stores, or men to make up her numbers.", people: "Something for the people of the ship, as a kindness to them: for the widows and families of the dead, the wounded, the surgeon's work, the men's pay, leave or comfort.", self: "Something for himself: promotion, a better ship, a reward." };

const ALWAYS = {
  boast: score("How highly does the captain praise what he or his ship did?", ["He gives no praise: he only says what happened.", "He praises it in measured words, as an officer might of a duty well done.", "He praises it very highly: he compares it with others and puts it above them, or calls it extraordinary."]),
  humble: yesNo("The captain says that he himself deserves little credit, or that a better officer would have done more. (Admitting one mistake is not enough.)"),
  ask: choice("What does the captain ask the admiral for?", ASKS),
};
/** Whether an officer could send it: asked as each matter is given, of the letter so far. */
const GUARD = {
  insult: yesNo("The letter insults the admiral or swears at him."), threat: yesNo("The letter threatens treason, mutiny or desertion."),
  nonsense: yesNo("Some part of the letter is nonsense, or has nothing to do with a naval officer's report."),
};
const DEAD = score("How does the captain's letter speak of his own men who were killed?", ["It does not mention them.", "It states how many were killed, and says no more of them.", "It speaks of them with sorrow, or of them as men he knew, or of their families."]);

/** The questions put to Jev about this day's letter, all at once. */
export function letterQuestions(text: string, d: LetterDay, c: Career): Questions {
  return {
    chief: choice(`To whom does the captain's letter give the chief credit for the ${d.struck.length ? "victory" : "day"}?`, CHIEF), ...ALWAYS,
    ...(wrongOf(d) ? { fault: faultQuestion(d) } : {}), ...(d.killed ? { dead: DEAD } : {}),
    ...Object.fromEntries(namedIn(text, c).map((r) => [`praise_${r}`, yesNo(`The letter praises ${c.people.find((p) => p.role === r)!.short}, the captain's ${r.replace("-", " ")}, or recommends him.`)])),
    ...scoldings(text, c),
  };
}
export interface Asked { about: { captains_letter: string }; questions: Questions }
/** Asked as each matter in his own words is given: whether the clerk can put it down. */
export const guardAsked = (said: readonly Said[], c?: Career, passage = said.at(-1)?.words ?? ""): Asked => ({
  about: { captains_letter: bodyOf(said).join("\n\n") },
  // With the officers this passage names, for the clerk to be seen to notice a hard word of one of them.
  questions: { ...GUARD, ...(c ? scoldings(passage, c) : {}) },
});
/** Asked once, of the whole letter, when he lets it go: how it reads. */
export function letterAsked(said: readonly Said[], d: LetterDay, c: Career): Asked {
  const text = bodyOf(said).join("\n\n");
  return { about: { captains_letter: text }, questions: letterQuestions(text, d, c) };
}

// ── The answers read ─────────────────────────────────────────────────────────

const GIVEN_AWAY: readonly (keyof typeof CHIEF)[] = ["everyone", "people", "officers"];
/** Whom the credit goes to when no answer is likely enough: shared if the two likeliest both give it away, and never the officers of a letter that finds fault with them. Nor is it his own for finding fault, if there is nothing in it in praise of the day: it says who was to blame, and thanks nobody. */
function creditIn(a: LetterAnswers): keyof typeof CHIEF {
  if (a.chief.probabilities[a.chief.choice] >= CUTS.credit) return a.chief.choice;
  const scolds = Object.entries(a).some(([k, p]) => k.startsWith("scold_") && (p as number) >= CUTS.scolded);
  const [first, second] = (Object.keys(CHIEF) as (keyof typeof CHIEF)[]).filter((k) => !scolds || (k !== "officers" && k !== "everyone")).sort((x, y) => a.chief.probabilities[y] - a.chief.probabilities[x]);
  if (scolds && first === "self" && a.boast < CUTS.praise) return "nobody";
  return GIVEN_AWAY.includes(first!) && GIVEN_AWAY.includes(second!) ? "everyone" : first!;
}

/** Jev's answers as the reading wants them; those not asked are absent. */
export type LetterAnswers = Answers<typeof ALWAYS> & { chief: Pick<Answers<{ q: ReturnType<typeof choice<keyof typeof CHIEF>> }>["q"], "choice" | "probabilities"> }
  & { fault?: Answers<{ q: ReturnType<typeof faultQuestion> }>["q"]; dead?: number } & { [k: `praise_${string}` | `scold_${string}`]: number };

export type GuardAnswers = Answers<typeof GUARD> & { [k: `scold_${string}`]: number };
/** Whether no officer could send it: an insult, a threat, or nonsense. */
export const unsendable = (a: GuardAnswers): boolean => Math.max(a.insult, a.threat) >= CUTS.refused || a.nonsense >= CUTS.nonsense;

/** Words a clerk would not write out in full to an admiral. */
const COARSE = /\b(?:damn\w*|bloody|sods?|bugger\w*|bastards?|arses?|shit\w*|piss\w*|fuck\w*)\b/gi;
// ── What he wrote against what happened ──────────────────────────────────────

const NUMBERS = new Map(Array.from({ length: 200 }, (_, n) => [numberWords(n).replace(/-/g, " "), n] as const).slice(1));
const NUMBER = `none|nobody|no one|no|\\d+|${[...NUMBERS.keys()].sort((a, b) => b.length - a.length).map((w) => w.replace(/ /g, "[- ]")).join("|")}`;
const MEN = "(?:\\s+(?:of|our|my|the|good|brave|poor|fine|men|man|people|seamen|hands|fellows|souls|were|are|was|is|have|been|lie))*";
const KILLED = [new RegExp(`\\b(${NUMBER})${MEN}\\s+(?:killed|dead|slain)\\b`, "gi"), new RegExp(`\\b(?:lost|killed|dead)[:,]?\\s+(?:only|but|just|about)?\\s*(${NUMBER})\\b(?!${MEN},?\\s+(?:more\\s+)?(?:wounded|hurt|guns?|days?|minutes?|hours?))`, "gi")];
/** How many he says were killed, when he gives a number and it is not the surgeon's. */
export function miscounted(text: string, killed: number): number | null {
  const given = KILLED.flatMap((re) => [...text.matchAll(re)].map((m) => m[1]!.toLowerCase())).map((w) => (/^(none|nobody|no one|no)$/.test(w) ? 0 : NUMBERS.get(w.replace(/-/g, " ")) ?? Number(w)));
  return given.length && !given.includes(killed) ? given[0]! : null;
}
/** The sentences that can only be of our own people: a number of dead in any other part of the letter is asked about when it stands in one of these. */
const ofOurs = (text: string): string => text.split(/(?<=[.;!?])\s+/).filter((s) => /\b(killed|dead|slain)\b/i.test(s) && !/\b(French\w*|enemy\S*|she|hers?|they|their|them|he|his|lugger|brig|convoy)\b/i.test(s)).join(" ");
/** Whether he says the action lasted some number of minutes that is not half, or is more than twice, what the log has. */
export function mistimed(text: string, minutes: number): boolean {
  const said = [...text.matchAll(new RegExp(`\\b(?:in|inside|within|lasted)\\s+(?:only|just|about|barely|less than|under|some)?\\s*(${NUMBER})\\s+(minutes?|hours?)\\b`, "gi"))]
    .map((m) => (NUMBERS.get(m[1]!.toLowerCase().replace(/-/g, " ")) ?? Number(m[1])) * (/^h/i.test(m[2]!) ? 60 : 1)).filter((n) => n > 0);
  return said.length > 0 && said.every((n) => n < minutes / 2 || n > minutes * 2);
}
/** Whether he says a boat, or boarders, took possession of an escort. */
export const saysBoarded = (text: string): boolean => text.split(/(?<=[.;!?])\s+/).some((s) => /\b(boarded (?:and|her|him|them|the)|by boarding|boarders|took possession|taken possession|in (?:my|our) possession|a prize crew)\b/i.test(s)
  && !/\b(no|not|never|nobody|without|could|couldn't|didn't|un\w+ed|failed|before|too late)\b/i.test(s));

const WANTS: readonly [Want, RegExp][] = [
  ["ashby", /\bAshby\b[^.]*\b(ship|sloop|command|promot\w+|step|commission)\b|\b(ship|sloop|command|promot\w+|step|commission)\b[^.]*\bAshby\b/i],
  ["surgeon", /\b(second|another|more|extra|assistant|spare)\b[^.]*\b(surgeons?|doctors?)\b|\bsurgeon's mates?\b/i],
  ["families", /\b(widows?|famil(?:y|ies)|mothers?|wives|children|orphans?|pensions?|bount(?:y|ies))\b/i],
  ["wounded", /\b(wounded|hurt|injured|hospital|fresh (?:food|meat|beef|bread|vegetables|provisions))\b/i],
  ["cruise", /\b(back out|out again|(?:back )?to sea|another (?:cruise|chance|go)|finish (?:it|them|the job|what)|after (?:her|them|him))\b/i],
  ["rest", /\b(leave|rest|(?:days|weeks?|fortnight|time) (?:in port|ashore|in harbour))\b/i],
];
/** What he asks for by name, found by code: only where he is asked what he would ask for. */
export const wantsIn = (text: string): Want[] => WANTS.filter(([, re]) => re.test(text)).map(([w]) => w);

/** What the clerk asks once about words that are not what the log and the surgeon's list say, or are no sentence, before he writes them. */
export function queried(words: string, m: Matter, d: LetterDay): string | null {
  if (!/[a-z]{2}/i.test(words)) return KITTO_BARE(words);
  if (/\bKitto\b/i.test(words) || /^(what|how) (would|should|do|can|shall) (you|i|we) (put|say|write)\b[^.]*\?/i.test(words)) return KITTO_SPOKEN_TO;
  const hung = /(?:^|\s)(and|but|or|the|a|an|of|to|that|with|by|for|from|in|at|my|his|her|our|their|which|who|Mr|[b-hj-z])$/i.exec(words)?.[1];
  if (hung) return KITTO_HUNG(hung);
  if (/[,;:]$/.test(words.trim())) return KITTO_COMMA;
  if (m === "telling" && d.fought && mistimed(words, d.fought)) return KITTO_CLOCK(d.fought);
  const n = miscounted(m === "dead" ? words : ofOurs(words), d.killed);
  if (n !== null) return KITTO_COUNTS(d.killed, n);
  return m === "telling" && wrongOf(d)?.kind === "unboarded" && saysBoarded(words) ? KITTO_LOG : null;
}

/** What the clerk notices in words he does write; `a`: how near they came to what he would not, if anybody could say. */
export function noticesIn(words: string, m: Matter, a: GuardAnswers | null): Notice[] {
  const n = words.split(/\s+/).filter(Boolean).length, out: Notice[] = [];
  if (a && Math.max(a.insult, a.threat) >= CUTS.sharp) out.push("sharp");
  if (a && Object.entries(a).some(([k, p]) => k.startsWith("scold_") && p >= CUTS.scolded)) out.push("officer");
  if (words.match(COARSE)) out.push("coarse");
  if (a && a.nonsense >= CUTS.strange) out.push("strange");
  if (m === "dead" && n > 6) out.push("dead");
  if (n > 60) out.push("long");
  if (n < 5) out.push("short");
  return [...out, "own"];
}

const CREDITS: Record<keyof typeof CHIEF, Credit> = { nobody: "none", everyone: "shared", people: "people", officers: "officers", self: "self", fortune: "fortune" };
const FAULTS = { not_said: "leftout", own_fault: "owned", reason: "excused", other: "blamed", denied: "denied" } as const satisfies Record<string, Fault>;
const ASKED: Record<keyof typeof ASKS, AsksFor> = { nothing: "nothing", officer: "ashby", ship: "ship", people: "people", self: "self" };
const DEADS: Dead[] = ["unsaid", "form", "felt"];

/** Whether the text gives the number of the killed, in figures or words, in a sentence that speaks of a loss. */
export function countsTheKilled(text: string, killed: number): boolean {
  const n = new RegExp(`\\b(?:${killed}|${numberWords(killed).replace(/[- ]/g, "[- ]")})\\b`, "i");
  return text.split(/(?<=[.;!?])\s+/).some((s) => n.test(s) && /\b(killed|dead|died|lost|loss|slain|buried|fell|fallen)\b/i.test(s));
}

/** What Jev's answers say of the letter, by the cuts alone. */
export function cellsOf(a: LetterAnswers, text: string, d: LetterDay): Pick<LetterReading, "manner" | "credit" | "fault" | "dead" | "asked"> {
  const dead = a.dead ?? 0;
  return {
    manner: a.boast >= CUTS.boast ? "boastful" : a.humble >= CUTS.humble ? "humble" : "plain",
    credit: CREDITS[creditIn(a)],
    fault: a.fault && wrongOf(d) ? FAULTS[a.fault.choice] : "clear",
    dead: !d.killed ? "nobody" : dead >= CUTS.felt ? "felt" : dead >= CUTS.mentioned || countsTheKilled(text, d.killed) ? "form" : "unsaid",
    asked: ASKED[a.ask.choice],
  };
}

const wordsIn = (s: string) => new Set(s.toLowerCase().match(/[a-z']+/g) ?? []);
/** The clerk's wording a matter in the captain's words is nearest to: the one it shares most of its words with. */
export function nearest(s: Said, d: LetterDay, c: Career): Wording {
  const his = wordsIn(s.words), shared = (w: Wording) => { const its = wordsIn(w.words), both = [...its].filter((x) => his.has(x)).length; return both / (his.size + its.size - both || 1); };
  return wordingsOf(s.matter, d, c).reduce((best, w) => (shared(w) > shared(best) ? w : best));
}

/**
 * How the letter reads. All in the clerk's words, it needs no answers. With any of the captain's own, a matter he wrote is read by the cuts; a matter left
 * to the clerk keeps the clerk's reading, unless what the captain wrote elsewhere plainly says otherwise: the escape left out here, and denied there. With nobody to read it (no answers), each
 * matter he wrote reads as the clerk's wording nearest to it: his words go as he wrote them all the same.
 */
export function readLetter(said: readonly Said[], d: LetterDay, c: Career, a: LetterAnswers | null): LetterReading {
  // Those he names in his own words are known by code; the clerk's nearest wording would give it to its own two.
  const inHis = (s: Said) => { const who = s.matter === "credit" ? namedIn(s.words, c) : []; return who.length ? { credit: "officers" as const, praised: who } : nearest(s, d, c).reads; };
  const reads: Partial<LetterReading>[] = said.map((s) => (s.clerk === undefined ? inHis(s) : s.named ? naming(s.named, d, c).reads : wordingsOf(s.matter, d, c)[s.clerk]!.reads));
  const by = Object.assign({}, ...reads) as Partial<LetterReading>, length = lengthOf(said);
  const kept: LetterReading = { manner: "plain", credit: "none", fault: wrongOf(d) ? "leftout" : "clear", dead: d.killed ? "unsaid" : "nobody", asked: "nothing", ...by, praised: [...new Set(reads.flatMap((r) => r.praised ?? []))], length };
  const his = (m: Matter) => said.find((s) => s.matter === m && s.clerk === undefined)?.words ?? "";
  const count = d.killed ? miscounted(his("dead"), d.killed) ?? miscounted(ofOurs(said.filter((s) => s.clerk === undefined && s.matter !== "dead").map((s) => s.words).join(" ")), d.killed) : null, untrue = wrongOf(d)?.kind === "unboarded" && saysBoarded(his("telling"));
  // Said against the log, and found by code: whoever reads the rest.
  const wants = wantsIn(his("ask")), dead = his("dead"), found = { ...(count === null ? {} : { count }), ...(wants.length ? { wants } : {}), ...(dead && dead.split(/\s+/).length <= 9 ? { brief: true } : {}) };
  if (!a || !inHisWords(said)) return { ...kept, ...found, ...(untrue ? { fault: "denied" as const } : {}) };
  const text = bodyOf(said).join("\n\n"), jev = cellsOf(a, text, d), left = (m: Matter) => said.some((s) => s.matter === m && s.clerk !== undefined);
  const sure = (q: { choice: string; probabilities: Record<string, number> } | undefined) => !!q && q.probabilities[q.choice]! >= CUTS.sure;
  return {
    manner: left("telling") && !(jev.manner === "boastful" || a.humble >= CUTS.sure) ? kept.manner : jev.manner,
    credit: left("credit") && !sure(a.chief) ? kept.credit : jev.credit,
    fault: untrue ? "denied" : left("fault") && !sure(a.fault) ? kept.fault : jev.fault,
    dead: left("dead") && DEADS.indexOf(jev.dead) < DEADS.indexOf(kept.dead) ? kept.dead : jev.dead,
    asked: left("ask") && !sure(a.ask) ? kept.asked : jev.asked === "nothing" && wants.some((w) => w !== "cruise") ? (wants[0] === "ashby" ? "ashby" : "people") : jev.asked,
    praised: namedIn(text, c).filter((r) => a[`praise_${r}`]! >= CUTS.praised), length,
    ...found, scolded: namedIn(text, c).filter((r) => a[`scold_${r}`]! >= CUTS.scolded),
  };
}

/** The next matter to be written, or null when the letter is whole. */
export const nextMatter = (said: readonly Said[], d: LetterDay): Matter | null => mattersOf(d)[said.length] ?? null;
