/**
 * What he may take back while he writes. The browser's own undoing forgets everything when a wording is put on the sheet, and goes back letter by
 * letter after a correction; this goes back by the word, and through whatever was done to the sheet. Pure.
 */
export interface State { text: string; from: number; to: number }
type Kind = "type" | "cut" | "whole";

export class Undo {
  private back: State[] = [];
  private on: State[] = [];
  private kind: Kind | null = null;
  private at = -1;
  constructor(private now: State = { text: "", from: 0, to: 0 }) {}

  clear(now: State): void { this.back = []; this.on = []; this.kind = null; this.at = -1; this.now = now; }

  /** Where he is on the sheet, as he is about to change something. */
  moved(from: number, to: number): void { this.now = { ...this.now, from, to }; }

  /** The words have become these. A letter put over what was selected begins a run. A run of letters typed, or of letters rubbed out, is one step to a word. */
  change(next: State): void {
    const was = this.now;
    if (next.text === was.text) { this.now = next; return; }
    const grew = next.text.length - was.text.length, over = was.to - was.from;
    const kind: Kind = grew === 1 - over ? "type" : grew === -1 && !over ? "cut" : "whole", put = kind === "type" ? next.text[next.from - 1] : "";
    const goesOn = !over && kind !== "whole" && kind === this.kind && was.from === this.at && !(put !== " " && kind === "type" && was.text[was.from - 1] === " ");
    if (!goesOn) this.back.push(was);
    this.on = []; this.kind = kind; this.at = next.from; this.now = next;
  }
  undo(): State | null { return this.step(this.back, this.on); }
  redo(): State | null { return this.step(this.on, this.back); }
  private step(a: State[], b: State[]): State | null {
    const s = a.pop();
    if (!s) return null;
    b.push(this.now); this.now = s; this.kind = null;
    return s;
  }
}
