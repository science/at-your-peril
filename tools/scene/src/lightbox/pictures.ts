/**
 * Which picture goes up with each thing told in a scene from a book (the user, 2026-12-31: asked of the old gentleman, the nephew was shown, and asked of the nephew, the old gentleman). One that is named for a line is
 * the one that is shown, however lately it was up. A line with none of its own leaves up whoever has just answered; and when another moment has begun it has the moment's, one that has not lately been up.
 */
import type { PlayFrame } from "../../../../src/exercise/lightbox.ts";
import { freshHere } from "../stills.ts";

type Pictured = Pick<PlayFrame, "answer" | "lines" | "shows" | "end">;
/** What is to be up for a line; null: what is up stays. `had`: what has been, the last of them being up. */
export type Up = (had: readonly string[]) => string | null;
const STAYS: Up = () => null, named = (want: readonly string[]): Up => (had) => freshHere(want, had, []);

/** For the answer, if there is one, and for each line. `same`: he answered in the moment that is told now. `begun`: something has been said already. `here`: every picture of this moment. */
export function picks(f: Pictured, o: { same: boolean; begun: boolean; here: readonly string[] }): { answer: Up; lines: Up[] } {
  const answered = !!f.answer?.shows, general: Up = (had) => freshHere(f.shows, had, o.here);
  return { answer: f.answer?.shows ? named(f.answer.shows) : STAYS,
    lines: f.lines.map((l, i) => (l.shows ? named(l.shows) : i === 0 && o.begun && !f.end && !(answered && o.same) ? general : STAYS)) };
}

/**
 * The picture a scene opens on, under its title, and what goes up after it: the one that its first words (or the answer he had last, come back to in the middle) are told over, which is not put up again. Null: none of its own, and it is the book's.
 * It opened on the book's, always, and where the first words had another, the book's was gone in a moment (the user, 2026-12-31, of the return to Jersey).
 */
export function opening(up: { answer: Up; lines: Up[] }, answered: boolean): { first: string | null; up: { answer: Up; lines: Up[] } } {
  const first = (answered ? up.answer : up.lines[0])?.([]) ?? null;
  return { first, up: first === null ? up : answered ? { ...up, answer: STAYS } : { ...up, lines: up.lines.map((u, i) => (i ? u : STAYS)) } };
}

/** A stand-in for a picture not painted yet, with words on it for the painter (tools/scene/cards.py): known by its size. */
export const isCard = (w: number, h: number): boolean => w === 1600 && h === 900;
