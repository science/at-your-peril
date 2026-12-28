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

/** How he stands, each part under its heading. */
const notesOf = (w: NonNullable<ChartFrame["written"]>): HTMLElement[] => (w.notes ?? []).flatMap((n) => [el("h5", n.head), ...n.text.split("\n\n").map((t) => el("p", t))]);

type Plan = NonNullable<ChartFrame["plan"]>;

/** What he is to work out on the chart before she sails: ticked when it is done, and how the next is found. `ruled`, that he has ruled the line in at the page. */
export function planList(chart: ChartFrame, ruled: boolean, press: (what: "read" | "help" | "sail") => void, open: Map<string, boolean> = new Map()): HTMLElement[] {
  const plan = chart.plan;
  if (!plan) return [];
  const box = el("section", undefined, "plan"), list = el("ul"), steps = planSteps(plan, ruled), next = steps.find((s) => !s.done);
  for (const s of steps) {
    const li = el("li", undefined, s.done ? "done" : "not-begun");
    li.dataset.step = s.id;
    // Each has all that is wanted for it, to be opened by itself; the next to be done stands open till he shuts it.
    const d = document.createElement("details");
    d.open = open.get(s.id) ?? s === next;
    d.append(el("summary", `${STATE_MARK[s.done ? "done" : "not begun"]} ${s.words}`), ...s.how.split("\n").map((t) => el("p", t, "how")));
    d.querySelector("summary")!.addEventListener("click", () => open.set(s.id, !d.open));
    li.append(d);
    list.append(li);
  }
  const button = (words: string, what: "read" | "help" | "sail") => { const b = el("button", words) as HTMLButtonElement; b.type = "button"; b.dataset.plan = what; b.addEventListener("click", () => press(what)); return b; };
  box.append(el("h4", plan.waiting ? "On the chart, before you go on deck" : "On the chart"), list,
    ...(next ? [] : [el("p", plan.waiting ? "That's all the pilot gives. The master will tell you when she's at each place you have marked." : "All marked.")]),
    button("Orders and notes", "read"), ...(next ? [button("Ask the master for help", "help")] : []), ...(plan.waiting ? [button("Go on deck", "sail")] : []));
  return [box];
}

/** The steps as they stand: the line in is done when he has ruled it at the page, too. */
export const planSteps = (plan: Plan, ruled: boolean): Plan["steps"] => plan.steps.map((s) => (s.id === "line" && ruled ? { ...s, done: true } : s));

/** The two papers laid over the chart before he goes on deck: the order he was given, as it was written; and how he stands, with what he has to do it by. */
export function briefPaper(chart: ChartFrame, page: 0 | 1, turn: (to: 0 | 1 | null) => void): HTMLElement[] {
  const w = chart.written, foot = el("div", undefined, "foot");
  const button = (words: string, to: 0 | 1 | null) => { const b = el("button", words) as HTMLButtonElement; b.type = "button"; b.addEventListener("click", () => turn(to)); foot.append(b); };
  if (page === 0 && w) {
    if (w.notes) button("Turn over", 1); else button("To the chart", null);
    return [...(w.from ? [el("p", `From ${w.from}`, "from")] : []), ...w.parts.flatMap((p) => p.text.split("\n\n").map((t) => el("p", t))), foot];
  }
  if (w) button("Back to the order", 0);
  button("To the chart", null);
  const plan = chart.plan, list = el("ol");
  for (const s of plan?.steps ?? []) list.append(el("li", s.words));
  return [...(w ? notesOf({ ...w, notes: w.notes?.filter((n) => !n.shut) }) : []), ...(plan ? [el("h5", "What is to be done first"), el("p", "Work these out upon the chart, from what the pilot gives, before you go on deck."), list] : []),
    ...(w?.notes?.some((n) => n.shut) ? [el("h5", "What the pilot told you, at length"), ...w.notes.filter((n) => n.shut).map((n) => folded(`brief: ${n.head}`, n.head, n.text.split("\n\n"), () => {}))] : []), foot];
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
  if (!w.notes) return [box];
  const notes = el("section", undefined, "written");
  notes.append(el("h4", "What you have to go by"), ...w.notes.map((p) => folded(`orders: ${p.head}`, p.head, p.text.split("\n\n"), toggled)));
  return [box, notes];
}

/** His orders on the sheet of paper (paper.ts): as they were written, and then what they ask just now and how they stand. */
export function ordersPaper(chart: ChartFrame): HTMLElement[] {
  const w = chart.written!, stand = chart.orders.length ? ordersList(chart) : [];
  return [
    ...(w.from ? [el("p", `From ${w.from}`, "from")] : []), ...w.parts.flatMap((p) => p.text.split("\n\n").map((t) => el("p", t))),
    ...notesOf({ ...w, notes: w.notes?.filter((n) => !n.shut) }), ...(w.notes ?? []).filter((n) => n.shut).map((n) => folded(`paper: ${n.head}`, n.head, n.text.split("\n\n"), () => {})),
    ...(w.aim ? [el("h5", "Just now"), el("p", w.aim, "aim")] : []),
    ...stand,
  ];
}

/** The Orders tab: what is asked of him just now, then his orders whole. `read`: lays them on paper. */
export function ordersPage(chart: ChartFrame | null, read?: () => void): HTMLElement[] {
  const w = chart?.written;
  if (!chart || (!w && !chart.orders.length)) return [el("p", "There are no written orders, sir.", "none")];
  return [
    ...(w?.aim ? [el("h4", "Just now"), el("p", w.aim, "aim")] : []),
    ...ordersList(chart),
    ...(w ? [el("h4", w.from ? `Your orders, from ${capital(w.from)}` : "Your orders"), ...w.parts.flatMap((p) => [...(w.parts.length > 1 ? [el("h5", p.head)] : []), ...p.text.split("\n\n").map((t) => el("p", t))]), ...notesOf(w)] : []),
  ];
}
