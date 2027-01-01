/**
 * Her character, as an officer makes it out through the glass (docs/design/the-glass-far-off.md; T133, the user's
 * interview 2026-12-20; the research, docs/references/identifying-a-ship.md, "Recommended for the game"). What she
 * is (a man-of-war, a privateer or a merchantman), her likely class and where she was built, judged as a supposition
 * from her rig, her canvas and her handling, and drawn against the research's "how sure" figures by her range, so an
 * officer may be wrong. Haze, dusk and an end-on aspect make an error half as likely again, and an error of class
 * leans one size up. Shared code: our officers judge by it now, and a later ticket may give the French books the same.
 *
 * Nothing here reads an imported value at load: stages.ts imports it, and stages.ts sits in the cycle
 * world → known → stages → signals → world.
 */
import type { Rng } from "../core/rng.ts";
import type { ShipClass } from "../ship/types.ts";
import type { Nation } from "./colours.ts";

/** What she is: a King's or a national ship of war, a privateer, or a merchantman. */
export type Character = "man-of-war" | "privateer" | "merchantman";

/**
 * The bands of range a judgement is made in (the research's): 0 beyond 6 miles, 1 from 4 to 6, 2 from 2 to 4, 3 from
 * 1 to 2, 4 within a mile.
 */
export type Band = 0 | 1 | 2 | 3 | 4;
const BAND_MILES = [6, 4, 2, 1] as const;
export function bandOf(miles: number): Band {
  const i = BAND_MILES.findIndex((m) => miles > m);
  return (i < 0 ? 4 : i) as Band;
}

/** The chance a judgement is right, by band (ESTIMATE, the research's "how sure"). */
export const SURE = {
  character: [0.67, 0.8, 0.9, 0.95, 1],
  cls: [0.6, 0.75, 0.9, 0.95, 1],
  /** Her build, where it is her colours' nation or she shows none; not judged beyond 4 miles. */
  build: [0, 0, 0.8, 0.9, 0.95],
  /** Her build where her colours are another nation's: a prize, or a ruse. */
  buildOther: [0, 0, 0.5, 0.7, 0.8],
} as const;
/** Haze, dusk or end-on each make an error this much more likely. */
export const LEAN = 1.5;
/** In poor seeing an error is never less likely than this, even close aboard (the Little Belt, taken for a frigate inside a mile at dusk). */
const DIM_FLOOR = 0.05;
/**
 * A man-of-war's pendant, read within 4 miles in fair seeing (question 10): strong evidence, so she is taken for a
 * man-of-war this often, haze and end-on leaning it as any judgement; but a privateer wears one falsely now and then,
 * so it stays a supposition until her ports or the private signal.
 */
export const PENDANT_SURE = 0.97;
/** A privateer wears a pendant falsely this often. */
export const FALSE_PENDANT = 0.1;
/** Her build is judged within this band and nearer. */
export const BUILD_BAND: Band = 2;

/** Where each class was built (question 4): a prize keeps hers whatever colours she flies. */
const BUILD: Readonly<Record<string, Nation>> = {
  apollo: "british", thames: "british", albatross: "british", cutter: "british",
  "gun-brig": "french", "brig-corvette": "french", lugger: "french", "chasse-maree": "french",
};
export function buildOf(cls: ShipClass): Nation {
  return BUILD[cls.id] ?? "british";
}

/** A man-of-war's class words by her rig, smallest first: an error of class goes one step along it. */
const LADDERS: Readonly<Record<string, readonly string[]>> = {
  ship: ["ship-sloop", "frigate", "two-decker"],
  brig: ["gun-brig", "brig-sloop"],
  lugger: ["lugger"],
  cutter: ["cutter"],
};
/** Each class's place: its rig's ladder and its word there. */
const CLASS_WORD: Readonly<Record<string, string>> = {
  apollo: "frigate", thames: "frigate", albatross: "brig-sloop", "gun-brig": "gun-brig", lugger: "lugger",
  // What an English officer supposes her; that she is a brig-corvette is told with her ports counted (stages.ts).
  "brig-corvette": "brig-sloop",
};
/** A merchantman's word by her rig. */
const TRADE: Readonly<Record<string, string>> = { ship: "merchantman", brig: "merchant brig", lugger: "coaster", cutter: "coaster" };

/** What she truly is (question 2): a convoy's merchant a merchantman, its escort a man-of-war; else by her guns. */
export function characterOf(cls: ShipClass, role?: "escort" | "merchant", privateer?: boolean): Character {
  if (role === "merchant") return "merchantman";
  if (privateer) return "privateer";
  if (role === "escort") return "man-of-war";
  return cls.guns > 0 ? "man-of-war" : "merchantman";
}

/** Her class word as she truly is: her place in her rig's ladder, or her trade. */
export function classWordOf(cls: ShipClass, rig: string, character: Character): string {
  if (character === "merchantman") return TRADE[rig] ?? "merchantman";
  return CLASS_WORD[cls.id] ?? LADDERS[rig]?.[0] ?? rig;
}

/** What an officer judges of her: her character, her class word, her build when near enough, and his reason. */
export interface Judgement {
  t: number;
  band: Band;
  character: Character;
  cls: string;
  /** Her build, judged within 4 miles; undefined beyond. */
  build?: Nation;
  /** One short clause: what he saw (question 11). */
  reason: string;
}

/** What the judgement is made of: the truth, and what spoils or helps the seeing. */
export interface JudgeFacts {
  rig: string;
  character: Character;
  cls: string;
  build: Nation;
  /** The colours she shows now, if any. */
  colours: Nation | null;
  band: Band;
  /** Haze, fog or dusk at her range. */
  dim: boolean;
  /** Within about two points of end-on to us. */
  endOn: boolean;
}

/** Whether a judgement is right, drawn: the band's chance, an error half as likely again for each of dim and end-on. */
function right(dice: Rng, p: number, f: JudgeFacts): boolean {
  let err = 1 - p;
  if (f.dim) err = Math.max(DIM_FLOOR, err * LEAN);
  if (f.endOn) err *= LEAN;
  return dice.next() >= Math.min(1, err);
}

/**
 * Judge her (pure but for `dice`): her character, then her class, then her build within 4 miles. An error of class
 * leans one size up (always so in haze, dusk or end-on; else seven times in ten); end-on, her class is never better
 * than a guess (question 7).
 */
export function judge(dice: Rng, f: JudgeFacts, t: number): Judgement {
  const ladder = LADDERS[f.rig] ?? [f.cls];
  // A man-of-war's pendant within 4 miles, in fair seeing; a privateer's, worn falsely, now and then (question 10).
  const pendant = f.band >= 2 && !f.dim && (f.character === "man-of-war" || (f.character === "privateer" && dice.next() < FALSE_PENDANT));
  let character: Character = f.character;
  // With a pendant he leans hard to a man-of-war: a privateer wearing one is taken for one by it.
  const truth: Character = pendant ? "man-of-war" : f.character;
  if (!right(dice, pendant ? Math.max(PENDANT_SURE, SURE.character[f.band]) : SURE.character[f.band], f)) character = truth === "merchantman" ? "man-of-war" : "merchantman";
  else character = truth;
  let cls: string;
  if (character === "merchantman") cls = TRADE[f.rig] ?? "merchantman";
  else if (f.character === "merchantman") cls = ladder[0]!;
  else {
    const at = Math.max(0, ladder.indexOf(f.cls));
    const pCls = f.endOn ? Math.min(SURE.cls[f.band], 0.5) : SURE.cls[f.band];
    if (ladder.length > 1 && !right(dice, pCls, f)) {
      const up = f.dim || f.endOn || dice.next() < 0.7;
      const to = up ? (at + 1 < ladder.length ? at + 1 : at - 1) : at > 0 ? at - 1 : at + 1;
      cls = ladder[to]!;
    } else cls = ladder[at]!;
  }
  const out: Judgement = { t, band: f.band, character, cls, reason: reasonFor(character, f, pendant) };
  if (f.band >= BUILD_BAND) {
    const other = f.colours !== null && f.colours !== f.build;
    const p = (other ? SURE.buildOther : SURE.build)[f.band];
    out.build = right(dice, p, f) ? f.build : f.build === "french" ? "british" : "french";
  }
  return out;
}

/** His reason, one short clause of what he saw (question 11). Paint is never one (question 8). */
function reasonFor(character: Character, f: JudgeFacts, pendant: boolean): string {
  if (character === "merchantman") return f.band >= 3 ? "by the few hands on her deck" : "by her short yards and her patched canvas";
  if (pendant) return f.band >= 3 ? "by her pendant and the crowd of men on her deck" : "by her pendant";
  if (f.band >= 3) return "by the crowd of men on her deck";
  if (f.band >= 1) return "by the way she handles her canvas";
  return f.rig === "lugger" || f.rig === "cutter" ? "by the size of her lugs and her press of sail" : "by her royals and the square spread of her yards";
}

const article = (w: string) => (/^[aeiou]/i.test(w) ? "an" : "a");
const cap = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const NATION_WORDS: Readonly<Record<Nation, string>> = { british: "British", french: "French" };

/** What she looks like, in his words: "a man-of-war", "a privateer", "a coaster", "an armed lugger". */
export function lookWords(j: Judgement): string {
  if (j.character === "merchantman") return `${article(j.cls)} ${j.cls}`;
  if (j.cls === "lugger") return j.character === "privateer" ? "a privateer lugger" : "an armed lugger";
  return j.character === "privateer" ? "a privateer" : "a man-of-war";
}

/** The word he took her for, to unsay it: "gun-brig", "merchant brig", "armed lugger". */
export function shortWord(j: Judgement): string {
  return lookWords(j).replace(/^an? /, "").replace(/^man-of-war$/, j.cls);
}

/** Her likely class after her character, for a ship or a brig of war: ": a brig-sloop, I should think". */
function classPart(j: Judgement): string {
  return j.character !== "merchantman" && j.cls !== "lugger" && j.cls !== "cutter" ? `: ${article(j.cls)} ${j.cls}, I should think` : "";
}

/** What the officers suppose her, without "sir": "looks like a man-of-war, by her pendant: a gun-brig, I should think". */
export function supposedWords(j: Judgement): string {
  return `looks like ${lookWords(j)}, ${j.reason}${classPart(j)}`;
}

/** What the captain makes of her through his own glass, for the study's lines: "a man-of-war, a gun-brig, by her look; French-built". */
export function studyLooks(j: Judgement): string {
  const cls = j.character !== "merchantman" && j.cls !== "lugger" && j.cls !== "cutter" ? `, ${article(j.cls)} ${j.cls}` : "";
  const build = j.build ? `; ${j.build === "french" ? "French" : "English"}-built` : "";
  return `${lookWords(j)}${cls}, by her look${build}`;
}

/** His opinion of her build: "a Frenchman by the cut of her sails". */
export function buildWords(build: Nation): string {
  return build === "french" ? "a Frenchman by the cut of her sails" : "English-built by the cut of her sails";
}

/** His opinion of her build as a sentence of its own, against the colours she shows. */
function buildSentence(build: Nation, colours: Nation | null): string {
  const though = colours !== null && colours !== build ? `, though she shows ${NATION_WORDS[colours]} colours` : "";
  return `${cap(buildWords(build))}${though}.`;
}

/**
 * His first word on her, after her name: "looks like a man-of-war, sir, by her royals and the square spread of her
 * yards: a brig-sloop, I should think. It's guess-work yet."
 */
export function firstWords(j: Judgement, colours: Nation | null, briefed?: string | null): string {
  const guess = j.band === 0 ? " It's guess-work yet." : "";
  const build = j.build ? ` ${buildSentence(j.build, colours)}` : "";
  return `looks like ${looksAs(j, briefed)}, sir, ${j.reason}${namePart(j, briefed)}.${guess}${build}`;
}

/** Her look with a briefed name to follow (T144): her class itself, "a gun-brig", for "...: the Vigilante, I should think". */
function looksAs(j: Judgement, briefed?: string | null): string {
  return briefed && j.character !== "merchantman" && j.cls !== "lugger" && j.cls !== "cutter" ? `${article(j.cls)} ${j.cls}` : lookWords(j);
}
/** Her likely class, or with a briefed name supposed, that name (T144): ": the Vigilante, I should think". */
function namePart(j: Judgement, briefed?: string | null): string {
  return briefed ? `: ${briefed}, I should think` : classPart(j);
}

/**
 * His word on her looked at again, after her name, or null when he has nothing new to say: his opinion changed ("is
 * no brig-sloop, sir, I think: a gun-brig, rather, by her pendant."), or her build given for the first time.
 */
export function againWords(j: Judgement, was: Judgement, colours: Nation | null, briefed?: string | null): string | null {
  const build = j.build && !was.build ? buildSentence(j.build, colours) : null;
  if (sameLook(j, was)) {
    if (!build) return null;
    const though = colours !== null && colours !== j.build ? `, though she shows ${NATION_WORDS[colours]} colours` : "";
    return `is ${buildWords(j.build!)}, sir${though}.`;
  }
  const changed = j.character === was.character && j.character !== "merchantman"
    ? `is no ${was.cls}, sir, I think: ${article(j.cls)} ${j.cls}, rather, ${j.reason}.`
    : `is no ${shortWord(was)}, sir, I think: she looks like ${looksAs(j, briefed)} now, ${j.reason}${namePart(j, briefed)}.`;
  return build ? `${changed} ${build}` : changed;
}

/** Whether two judgements say the same of her character and class. */
export function sameLook(a: Judgement, b: Judgement): boolean {
  return a.character === b.character && a.cls === b.cls;
}
