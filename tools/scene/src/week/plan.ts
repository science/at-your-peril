/**
 * The plan beside the chart (docs/design/the-weeks-plan-as-built.md; T290, WP3), in a week that goes by hours: the legs in their order with their hours and what is said of each, what may be laid off next, and the word to carry it out. Every
 * thing pressed is a line sent back to the game, as it might have been typed; and he may type his own.
 */
import type { PlanAt } from "../../../../src/cli/plan-flow.ts";
import type { WeekAt } from "../../../../src/cli/week-flow.ts";
import type { ChartPlace } from "../../../../src/exercise/week-chart.ts";

export type Send = (line: string) => void;
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
function el(tag: string, words = "", cls = ""): HTMLElement { const e = document.createElement(tag); e.textContent = words; if (cls) e.className = cls; return e; }
function button(words: string, cls: string, does: () => void, off = false): HTMLButtonElement { const b = el("button", words, cls) as HTMLButtonElement; b.disabled = off; b.addEventListener("click", does); return b; }
/** What is offered now, each with the letter that does it: at the place that is open, and then at none. */
export const lettered = (h: PlanAt, open: string | null): { key: string; line: string; at: boolean }[] => [...(open ? h.places[open]!.offers.map((line) => ({ line, at: true })) : []), ...h.anywhere.map((line) => ({ line, at: false }))].slice(0, LETTERS.length).map((o, i) => ({ ...o, key: LETTERS[i]! }));

/** The plans that the officers put to him, each of which may be laid off to be looked at; the one that is on the chart is marked. */
export function theirPlans(h: PlanAt, send: Send, sending: boolean): HTMLElement[] {
  if (!h.theirs?.length) return [];
  const list = el("div", "", "theirs"); list.append(el("h2", "What they would do"));
  for (const t of h.theirs) { const b = button("", `do${t.on ? " on" : ""}`, () => send(t.line), sending); b.setAttribute("aria-pressed", String(!!t.on)); b.append(el("b", t.line), t.words.slice(t.line.length)); list.append(b); }
  if (h.first) list.append(el("p", h.first, "first"));
  return [list];
}
/** The word to carry it out, and under it on the same button how far she goes before she wants his orders again. */
function carryOut(h: PlanAt, send: Send, sending: boolean): HTMLElement { const b = button("Carry it out.", "do go", () => send("go"), sending); if (h.until) b.append(el("span", h.until, "until")); return b; }
/** The list of the legs, the way home, and the button that carries it out. */
export function legList(h: PlanAt, chosen: number | null, send: Send, sending: boolean): HTMLElement[] {
  if (!h.legs.length) return [el("p", h.hint, "hint")];
  const list = el("ol", "", "legs");
  for (const l of h.legs) {
    const li = el("li", "", `${l.why.some((w) => w.wrong) ? "wrong" : ""}${l.n === chosen ? " chosen" : ""}`), top = el("div", "", "leg"); li.id = `leg-${l.n}`;
    const out = button("×", "out", () => send(`rub out ${l.n}`), sending); out.title = `Rub out leg ${l.n}`; out.setAttribute("aria-label", out.title);
    top.append(el("span", String(l.n), "n"), el("span", l.words, "what"), out); li.append(top, el("p", l.hours, "hours"));
    const alter = l.allow ?? l.till;
    if (alter) { const row = el("div", "", "alter"), less = button(l.allow ? "−" : "earlier", "step", () => send(alter.less), sending), more = button(l.allow ? "+" : "later", "step", () => send(alter.more), sending); less.title = l.allow ? "Half an hour less for it" : "Half an hour earlier"; more.title = l.allow ? "Half an hour more for it" : "Half an hour later"; row.append(less, ...(l.allow ? [el("span", l.allow.words, "allow")] : []), more); li.append(row); }
    for (const w of l.why) li.append(el("p", w.words, w.wrong ? "why bad" : "why"));
    if (l.mend) li.append(button(l.mend.label, "mend", () => send(l.mend!.line), sending));
    list.append(li);
  }
  return [list, el("p", h.home.words, h.home.late ? "homeward late" : "homeward"), carryOut(h, send, sending)];
}
/** What may be laid off at the place that is open, under what is known of it. */
export function placeWords(h: PlanAt, p: ChartPlace, send: Send, sending: boolean, notes: HTMLElement[] = []): HTMLElement[] {
  const facts = el("ul"); for (const f of p.known) { const li = el("li"); li.append(el("span", f.date ? `${f.date}. ` : "By the chart. ", "from"), f.words); facts.append(li); } if (p.unseen) facts.append(el("li", p.unseen));
  return [el("h2", p.name), el("p", `${p.fromCove.words}. From ${h.legs.length ? "the end of the plan" : "here"}: ${h.places[p.id]!.away}`, "lies"), facts, ...notes, ...lettered(h, p.id).filter((o) => o.at).map((o) => offer(o, send, sending))];
}
export const offer = (o: { key: string; line: string }, send: Send, sending: boolean): HTMLElement => { const b = button("", "do", () => send(o.line), sending); b.append(el("kbd", o.key), o.line); return b; };

/** The line in which he types a leg for himself. */
export function orderLine(send: Send): HTMLFormElement {
  const f = document.createElement("form"), i = document.createElement("input"); f.id = "order"; i.type = "text"; i.placeholder = "Or a leg in your own words"; i.setAttribute("aria-label", i.placeholder); i.maxLength = 160; i.autocomplete = "off"; f.append(i);
  f.addEventListener("submit", (e) => { e.preventDefault(); const line = i.value.trim(); if (!line) return; i.value = ""; send(line); }); return f;
}

/** What a key does at the plan: a place by its number, a thing by its letter, Backspace to rub out the last leg, Enter to carry it out. */
export function keyed(at: WeekAt, open: string | null, e: KeyboardEvent): { line: string } | { place: string } | { close: true } | { type: true } | null {
  if (e.ctrlKey || e.altKey || e.metaKey) return null; const h = at.hours!;
  if (at.question) return /^[1-9]$/.test(e.key) && Number(e.key) <= at.question.answers.length ? { line: e.key } : null;
  if (/^[1-9]$/.test(e.key)) { const p = at.chart.places[Number(e.key) - 1]; return p ? { place: p.id } : null; }
  if (e.key === "Escape") return { close: true }; if (e.key === "/") return { type: true };
  if (e.key === "Backspace") return h.legs.length ? { line: "rub out" } : null;
  if (e.key === "Enter") return h.legs.length && document.activeElement?.tagName !== "BUTTON" ? { line: "go" } : null;
  const o = lettered(h, open).find((x) => x.key === e.key.toLowerCase()); return o ? { line: o.line } : null;
}
