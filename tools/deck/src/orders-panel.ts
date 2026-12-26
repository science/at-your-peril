/** The captain's orders as the page writes them (docs/design/all-on-the-page.md, P1): how they stand and, folded, their parts in the cabin; whole in the Orders tab. */
import type { ChartFrame } from "../../../src/present/chart-frame.ts";

const STATE_MARK: Record<string, string> = { "not begun": "○", "in hand": "◐", done: "✓", failed: "✗", standing: "•" };
const SECTION_TITLE: Record<string, string> = { board: "The Port Admiral's exercises", convoy: "The convoy", aims: "Your aims" };

const el = (tag: string, text?: string, cls?: string): HTMLElement => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (cls) e.className = cls; return e; };
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The orders and how they stand, part by part. */
export function ordersList(chart: ChartFrame): HTMLElement[] {
  if (!chart.orders.length && !chart.written) return [el("p", "No written orders.", "none")];
  return chart.orders.map((s) => {
    const box = el("section"), list = el("ul");
    for (const p of s.parts) {
      const li = el("li", undefined, p.state.replace(" ", "-"));
      li.dataset.part = p.id;
      li.append(el("div", `${STATE_MARK[p.state] ?? ""} ${p.words}${p.state === "standing" ? "" : `: ${p.state}`}${p.when ? `, ${p.when}` : ""}`));
      if (p.line) li.append(el("div", p.line, "told"));
      for (const w of p.warnings) li.append(el("div", `${w.when}: ${w.line}`, "warning"));
      list.append(li);
    }
    box.append(el("h4", SECTION_TITLE[s.key] ?? "Your orders"), list);
    return box;
  });
}

/** One thing folded under its title, in the cabin's panel; `toggled` is told of it opened or shut. */
export function folded(title: string, summary: string, text: readonly string[], toggled: (title: string, open: boolean) => void): HTMLDetailsElement {
  const d = document.createElement("details");
  d.dataset.title = title;
  d.addEventListener("toggle", () => toggled(title, d.open));
  d.append(el("summary", summary), ...text.map((t) => el("p", t)));
  return d;
}

/** The written orders in the cabin, under his aims: each part folded under its heading. */
export function foldedOrders(chart: ChartFrame, toggled: (title: string, open: boolean) => void): HTMLElement[] {
  const w = chart.written;
  if (!w) return [];
  const box = el("section", undefined, "written");
  box.append(el("h4", "Your orders"), ...(w.from ? [el("p", `From ${w.from}`, "from")] : []), ...w.parts.map((p) => folded(`orders: ${p.head}`, p.head, p.text.split("\n\n"), toggled)));
  return [box];
}

/** The Orders tab: what is asked of him just now, then his orders whole. */
export function ordersPage(chart: ChartFrame | null): HTMLElement[] {
  const w = chart?.written;
  if (!chart || (!w && !chart.orders.length)) return [el("p", "There are no written orders, sir.", "none")];
  return [
    ...(w?.aim ? [el("h4", "Just now"), el("p", w.aim, "aim")] : []),
    ...ordersList(chart),
    ...(w ? [el("h4", w.from ? `Your orders, from ${capital(w.from)}` : "Your orders"), ...w.parts.flatMap((p) => [...(w.parts.length > 1 ? [el("h5", p.head)] : []), ...p.text.split("\n\n").map((t) => el("p", t))])] : []),
  ];
}
