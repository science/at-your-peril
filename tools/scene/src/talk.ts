/**
 * A talk (docs/design/in-your-own-words.md, part 2): what the other man says, three things the captain might say, and a field for his own words.
 * There is no paper. What has passed can be read again.
 */
import { actWords, curled, isAct, LONGEST, reply, type SceneFrame } from "./frame.ts";
import type { DeskPage } from "./desk.ts";

export class Talk {
  private readonly field = document.createElement("textarea");
  private frame!: SceneFrame;
  constructor(private readonly p: DeskPage) {
    const t = this.field;
    t.id = "own"; t.rows = 1; t.maxLength = LONGEST; t.placeholder = "Or say it in your own words"; t.setAttribute("aria-label", "Your own words");
    t.addEventListener("input", () => this.fit());
    t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing) { e.preventDefault(); this.send(); } else if (e.key === "Escape") t.blur(); });
  }
  private fit(): void { this.field.style.height = "auto"; this.field.style.height = `${Math.min(innerHeight * 0.3, this.field.scrollHeight + 2)}px`; }

  /** What he says: his name, and his words. */
  said(f: SceneFrame): void {
    this.frame = f;
    const el = (tag: string, words: string, cls = "") => { const p = document.createElement(tag); p.textContent = curled(words); if (cls) p.className = cls; return p; };
    const told = f.lines.map((s) => el("p", s, "told"));
    this.p.$("lines").replaceChildren(...told, // Told as prose, with its own quotation marks, it wants no name over it.
      ...(f.said?.length ? [...(/["\u201c]/.test(f.said.join("")) ? [] : [el("p", f.speaker ?? "", "who")]), ...f.said.map((s) => el("p", s, "said"))] : []), ...(f.stop ? [el("p", f.stop, "told")] : []));
  }
  ask(): void {
    const f = this.frame, p = this.p, words = f.choices ?? [];
    p.$("question").textContent = f.question ?? "";
    const rows = words.map((c, i) => {
      const say = p.button(curled(isAct(c) ? actWords(c) : c), () => this.take(i + 1), i + 1);
      if (isAct(c) || !f.own) return say;
      const row = document.createElement("div"), change = p.button("change it", () => this.begin(c));
      change.className = "change"; change.setAttribute("aria-label", `Change number ${i + 1} before you say it`);
      row.className = "row"; row.append(say, change);
      return row;
    });
    p.$("choices").replaceChildren(...rows, ...(f.own ? [this.field] : words.some((c) => !isAct(c)) ? [this.unread()] : []));
    if (!f.stop) this.field.value = "";
    this.fit();
    p.onward(null);
  }
  private unread(): HTMLElement { const e = document.createElement("p"); e.className = "unread"; e.textContent = "Your own words want somebody to read them: a key for Jev (see the README)."; return e; }
  take(n: number): void { if (n >= 1 && n <= (this.frame.choices?.length ?? 0)) void this.p.say(String(n)); }
  private begin(words: string): void { this.field.value = words; this.fit(); this.field.focus(); this.field.setSelectionRange(words.length, words.length); }
  private send(): void { const s = this.field.value.trim(); if (s) void this.p.say(reply(s, this.frame.choices ?? [])); }

  static log(f: SceneFrame): Node[] {
    return (f.log ?? []).map((l) => {
      const p = document.createElement("p"), b = document.createElement("b"); b.textContent = l.who;
      if (l.who && !/["\u201c]/.test(l.words)) p.append(b, curled(l.words)); else { p.textContent = curled(l.words); if (!l.who) p.className = "told"; }
      return p;
    });
  }
}
