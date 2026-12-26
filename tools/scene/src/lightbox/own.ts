/**
 * The field for the captain's own words beneath what is written there to be said (docs/design/the-lightbox.md, "In his own words"), as it is in the talk at the inn (../talk.ts). Enter says them,
 * and Escape leaves the field, so that the numbers are keys again. While they are being read they stay where they are, and nothing else can be said.
 */
import { LONGEST } from "../../../../src/exercise/own-words.ts";

export class OwnWords {
  private readonly field = document.createElement("textarea");
  constructor(say: (words: string) => void) {
    const t = this.field; t.id = "own"; t.rows = 1; t.maxLength = LONGEST; t.placeholder = "Or say it in your own words"; t.setAttribute("aria-label", "Your own words");
    t.addEventListener("input", () => this.fit());
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (t.value.trim() && !t.readOnly) say(t.value); } else if (e.key === "Escape") t.blur(); });
  }
  private fit(): void { this.field.style.height = "auto"; this.field.style.height = `${Math.min(innerHeight * 0.3, this.field.scrollHeight + 2)}px`; }
  /** Empty, for the next thing said. */
  fresh(): HTMLElement { this.field.value = ""; this.field.style.height = ""; return this.field; }
  waits(so: boolean): void { this.field.readOnly = so; this.field.classList.toggle("reading", so); }
}
