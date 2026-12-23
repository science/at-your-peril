/**
 * The trial of writing on the sheet (docs/design/in-your-own-words.md, W3): `?trial=letter`. His letter lies written but for one matter, what became
 * of the lugger. He takes one of the clerk's three wordings or none of them, and changes it by keyboard on the paper. Nothing is sent and
 * nothing is read; it is here to learn how it feels. The wordings are stand-ins, until T200's are written.
 */
import type { Plate } from "./plate.ts";
import { Editing } from "./edit.ts";
import { layOut, type Part, type Penman } from "./hands.ts";
import type { StrokeFont } from "./pen.ts";

const WORDINGS: [string, string][] = [
  ["Own it", "That the Furet is not in my hands also is my own fault. I make no excuse for it."],
  ["Explain it", "The Furet hauled off while we were securing the Vigilante, and was lost to sight in the evening fog."],
  ["Leave it out", ""],
];

export interface Desk {
  font: StrokeFont;
  hand: Penman;
  ratio: number;
  /** The letter, whole, with the matter in question at `at`. */
  sheet: Part[];
  at: number;
  $<T extends HTMLElement>(id: string): T;
  button(words: string, act: () => void, number?: number): HTMLButtonElement;
  lines(...ps: string[]): void;
  onward(words: string | null, act?: () => void): void;
  put(parts: Part[]): void;
}

export function trial(d: Desk): { editing: Editing; lay(p: Plate): void; begin(): void; choose(n: number): void } {
  const above = d.sheet.slice(0, d.at), below = d.sheet.slice(d.at + 1);
  const y = layOut(d.font, d.hand, above, 3, 0.085).end;
  const HINT = "Change what you like of it on the paper. The arrows, the mouse, and Ctrl+Z do as they do anywhere. Enter when it will stand.";
  const editing = new Editing(d.font, d.hand, y, below, d.ratio, {
    changed: () => d.lines(HINT),
    full: () => d.lines("There is no more room on the sheet."),
    done: () => stand(),
  });
  document.body.append(editing.field);
  editing.field.setAttribute("aria-label", "Your letter: what became of the Furet");
  const pick = (n: number) => { editing.take(WORDINGS[n - 1]?.[1] ?? ""); d.lines(HINT); d.onward("Let it stand", stand); };
  function ask(): void {
    d.lines("The clerk has his pen in the ink, and does not look up.");
    d.$("question").textContent = "And the Furet, sir?";
    d.$("choices").replaceChildren(...WORDINGS.map(([name, words], i) => d.button(words ? `${name}. “${words}”` : `${name}. Say nothing of her.`, () => pick(i + 1), i + 1)), d.button("Write it yourself.", () => pick(4), 4));
  }
  function stand(): void {
    editing.shut();
    d.lines(editing.text ? "It will stand." : "The letter says nothing of her.");
    d.onward("Change it again", () => { editing.again(); d.lines(HINT); d.onward("Let it stand", stand); });
  }
  return {
    editing,
    lay: (p) => { p.sheet("letter", editing.marks); p.sheet("letter", editing.ink); },
    begin: () => { d.put(above); editing.take(""); editing.shut(); ask(); },
    choose: (n) => { if (n >= 1 && n <= 4) pick(n); },
  };
}
