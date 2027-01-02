/**
 * What a lesson is made of (docs/design/learning-the-ropes.md): a small piece of sea, a few aims, and the book's rule for it. The rule looks at the world as it
 * truly is and says what the master would do now; it is not a list of steps, so it is right as well after the captain has done something else.
 */
import type { Inquiry } from "../orders/officers.ts";
import type { World } from "../orders/world.ts";
import type { Pt } from "../core/relative.ts";
import type { Mind } from "./fight.ts";

/** A line that the captain has typed. */
export interface Heard {
  line: string;
  t: number;
  /** Somebody made something of it. */
  read: boolean;
  /** He asked them something, and was answered. */
  asked: boolean;
  /** It was his yes or no to an officer's question. */
  answered: boolean;
}

/** What the book sees. */
export interface Eye {
  w: World;
  heard: readonly Heard[];
  paused: boolean;
  /** Seconds of the ship's time to one of his. */
  rate: number;
  /** The aims met so far, by id: once met, an aim stays met. */
  met: ReadonlySet<string>;
  /** The lines that he has ruled at the chart, on the page (m, x east and y north). */
  ruled: readonly { a: Pt; b: Pt }[];
  /** The lesson is ended and he has been told so; its last aim may have been met some moments before, with something to be seen. */
  over: boolean;
  /** In a fight, the judgement that the book goes by, kept from one look to the next. */
  mind: Mind;
}

/** One page of the book: what is best done now. */
export interface Page {
  /** What went amiss, and what would have served. */
  amiss?: string;
  /** What is best done now, and why, in a sentence or two. */
  say: string;
  /** The very words to type for it. */
  line?: string;
  /** What there is to look at (an object's id, and its name): the page turns his eye to it when he asks. */
  look?: { id: string; name: string };
  /** Or what is done on the page and not by typing: its words, the chart's tool that they take up, and the line that comes to the same. */
  key?: { words: string; key: string; line: string };
  /** Asked again: the reason behind it. */
  more?: string;
  /** The page of the help that has more of it. */
  topic?: string;
  /** What an officer says of it if he is asked "what do I do now?"; left out, he answers as he always does. */
  officer?: { who: "master" | "first-lieutenant"; words: string };
}

export interface Aim { id: string; words: string; met: (e: Eye) => boolean }

export interface Lesson {
  id: string;
  title: string;
  /** What it is about, for the menu: a few words. */
  about: string;
  /** Laid before him on a sheet of paper as it begins, over the deck; and printed before the rest at the terminal. */
  paper?: { title: string; paragraphs: readonly string[] };
  /** Said as he comes on deck: where he is, and why it matters. */
  opening: string[];
  create: (seed: number) => World;
  aims: readonly Aim[];
  /** What the sea does when an aim is met, by its id: the wind gets up once the race is won. */
  then?: Record<string, (w: World) => void>;
  book: (e: Eye) => Page;
  /** The thing that he is to find or to come to (an object's id, or a ship's): left miles behind, he may begin again. */
  seek?: string;
  /** The answer to an officer's open question that serves here; yes, if this says nothing. */
  answer?: (q: Inquiry, e: Eye) => { line: string; say: string } | undefined;
  /** So long after the last aim is met (s), at the pace of life, before he is told that it is done: there is something to be seen. */
  rest?: number;
  /** The most the clock may run at just now, when there is something to be seen that would be over in a moment (the cask going round to her side). */
  slow?: (e: Eye) => number | undefined;
  /** What he can do now that he could not before: said as it ends. */
  ending: string[];
  /** The whole of its last page, where that hangs on how it went: what it cost, and then `ending`. */
  closing?: (w: World) => string[];
  /** It ended before he had done the thing that it is for: he is offered it again. */
  again?: (w: World) => boolean;
}

/** The book as the page draws it. */
export interface BookFrame extends Omit<Page, "officer"> {
  /** The lesson's title, or the trial's. */
  title: string;
  /** What is to be done, and never how: all that is shown while the book is shut. */
  todo: string;
  aims: { words: string; done: boolean }[];
  /** Until he has said anything: where he is, and why it matters. */
  opening?: string[];
  /** A lesson, which may be passed over; a trial may not. */
  lesson?: string;
  /** It lies open of itself, for a man who has never seen it. */
  open?: true;
  over?: true;
}
