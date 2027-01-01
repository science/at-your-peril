/**
 * The chart of the whole bay on its own page (docs/design/the-council.md, C1): `week.html`, served by the game at /scene/week (src/cli/scene-server.ts) while
 * a morning of the week is open. A place pressed shows what is known of it and what may be done there; a thing pressed is sent back to the game, which takes it
 * as if it had been typed. The game holds the week: the page draws what it is told, and looks now and then whether something was typed at the terminal.
 */
import type { WeekAt } from "../../../../src/cli/week-flow.ts";
import type { ChartPlace } from "../../../../src/exercise/week-chart.ts";
import type { ChartCoast } from "../../../../src/present/chart-coast.ts";
import { deck as deckAt, goOn } from "../../../deck/src/follow.ts";
import { keepInTab, keptInTab } from "../../../deck/src/kept.ts";
import { wordsFor } from "../../../deck/src/site.ts";
import { keyed, legList, lettered, offer, orderLine, placeWords as planPlace, theirPlans } from "./plan.ts";
import { notesAsked, notesOfPlace, notesOfWeek } from "./notes.ts";
import { WeekBook } from "./book.ts";
import { Sheet } from "./sheet.ts";
import { HourStrip } from "./strip.ts";
import { choiceWords, openedAt, stampOf, thingsBeside } from "./words.ts";

const $ = (id: string) => document.getElementById(id)!;
function el(tag: string, words = "", cls = ""): HTMLElement { const e = document.createElement(tag); e.textContent = words; if (cls) e.className = cls; return e; }
const AWAY = `The chart is put away. ${wordsFor("The game goes on from the deck", "Load this page again, and the game will go on")}.`;

let at: WeekAt | null = null, shown = "", chosen: string | null = null, sending = false;
/** The wider charts behind this one (the-chart-book.md); and whether he was last at the words beside the chart. */
const book = new WeekBook(() => { sheet.draw(); strip.draw(); }); let reading = false;
addEventListener("pointerdown", (e) => { reading = $("table").contains(e.target as Node); });
const sheet = new Sheet($("sheet") as HTMLCanvasElement, (id) => choose(id));
/** In a week by hours (T290): the leg that is pointed at, on the strip or in the list, and the line that he types in, which is kept while everything about it is drawn again. */
let leg: number | null = null;
const strip = new HourStrip($("strip") as HTMLCanvasElement, (n) => { leg = leg === n ? null : n; draw(); $(`leg-${n}`).scrollIntoView({ block: "nearest" }); }), own = orderLine((line) => typed(line));
/** A line of his own. The name or the number of a place alone opens it here, as it would at the terminal. */
function typed(line: string): void { const p = at?.chart.places.find((x) => line === String(x.n) || line.toLowerCase() === x.name.toLowerCase()); if (p) { if (p.id !== chosen) choose(p.id); return; }
  const of = at && notesAsked(at, line); if (typeof of !== "string") { void send(line); return; }
  if (of && of !== chosen) choose(of); (of ? document.querySelector("#here .notes") ?? $("here") : $("notes")).scrollIntoView({ block: "nearest" });
}

/** The place that lies open, kept for the browser's tab, the day and what is settled, so that the page loaded afresh comes back to it. */
function keep(): void { if (at) keepInTab("place", JSON.stringify({ stamp: stampOf(at), id: chosen ?? "" })); }
function kept(): { stamp: string; id: string } | null { try { return JSON.parse(keptInTab("place") ?? "null") as { stamp: string; id: string } | null; } catch { return null; } }

/** A place pressed: opened, or put by if it was open, and all that may be done there brought into view. */
function choose(id: string): void { chosen = id === chosen ? null : id; keep(); draw(); $("here").scrollIntoView({ block: "nearest" }); }

/** Null when the chart is not open in the game; undefined when the game does not answer. */
async function asked(): Promise<WeekAt | null | undefined> {
  try { return (await (await fetch("week/at", { cache: "no-store" })).json()) as WeekAt | null; } catch { return undefined; }
}

/** What stands on the table now: a new morning puts the last one's place away, and what the officers have settled opens its own (words.ts). */
function told(now: WeekAt | null): void {
  const text = JSON.stringify(now);
  if (text === shown) return;
  // The officers are sitting, and their council is a scene, played on the scenes' page; or the chart is put away, and he is on deck or wherever the game has him.
  if (!now || now.sitting) void goOn().then((gone) => { if (!gone) { at = null; draw(); } });
  if (now?.sitting) return;
  const was = at; chosen = now && openedAt(now, was, chosen, kept());
  shown = text; at = now; $("notice").replaceChildren();
  if (!now) return;
  if (leg && !now.hours?.legs[leg - 1]) leg = null;
  draw();
  // By hours: carried out as far as this, he is told of it first; and a leg that is laid off is brought into view.
  // What the officers would do, and which of them is pencilled in, is what he has come back to the chart for.
  const put = (h: typeof now.hours) => (h?.theirs ? h.theirs.findIndex((t) => t.on) : undefined);
  if (now.hours?.theirs && !now.question && put(now.hours) !== put(was?.hours)) { document.querySelector(".theirs")!.scrollIntoView({ block: "start" }); return; }
  if (now.hours) { if (now.hours.now !== was?.hours?.now || !!now.question !== !!was?.question) $("table").scrollTop = 0; else if (now.hours.reply) $("own").scrollIntoView({ block: "nearest" }); else if (now.hours.legs.length > (was?.hours?.legs.length ?? 0)) $(`leg-${now.hours.legs.length}`).scrollIntoView({ block: "nearest" }); return; }
  if (now.chart.day !== was?.chart.day) $("table").scrollTop = 0;
  // Settled this morning, and so the day's report is read already: the button to go on with it is brought into view.
  if (now.settled && !now.stands && !now.question && was?.settled !== now.settled) $("here").scrollIntoView({ block: "start" });
}

async function send(line: string): Promise<void> {
  if (sending || !at) return;
  sending = true; draw();
  try {
    const r = await fetch("week/say", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ line, after: at.key }) });
    if (r.ok || r.status === 409) told((await r.json()) as WeekAt | null); else if (r.status === 404) told(null);
  } catch { $("notice").textContent = "The game does not answer. If it is still running, press it again."; } finally { sending = false; draw(); }
}
/** Something that may be done, sent as `line`; `note`, when it would be done, if not today. */
function thing(words: string, line: string, note?: string): HTMLElement {
  const b = el("button", words, "do") as HTMLButtonElement; if (note) b.append(el("span", ` ${note}`, "note")); b.disabled = sending; b.addEventListener("click", () => void send(line)); return b;
}

function placeWords(p: ChartPlace): HTMLElement[] {
  const facts = el("ul");
  for (const f of p.known) { const li = el("li"); li.append(el("span", f.date ? `${f.date}. ` : "By the chart. ", "from"), f.words); facts.append(li); }
  if (p.unseen) facts.append(el("li", p.unseen));
  return [el("h2", p.name), el("p", `${p.fromCove.words}: ${p.howFar}`, "lies"), facts, ...notesOfPlace(at!, p.id), ...(p.why ? [el("p", p.why, "why")] : []), ...thingsBeside(at!, p).map((t) => thing(t.label, t.label, t.note))];
}

function draw(): void {
  book.show(at);
  if (!at) {
    for (const id of ["told", "plan", "places", "here", "apart", "own", "notes"]) $(id).replaceChildren(); $("strip").classList.add("away");
    const deck = el("a", "Go on deck.") as HTMLAnchorElement; deck.href = deckAt();
    $("notice").replaceChildren(`${AWAY} `, deck); $("sheet").classList.add("away"); return; // the last sheet stays on the table, faint
  }
  const { chart, question, days, first } = at; $("sheet").classList.remove("away"); $("strip").classList.remove("away"); document.body.classList.toggle("hours", !!at.hours);
  if (at.hours) { drawHours(at); return; }
  $("date").textContent = chart.date; $("day").textContent = `The morning, day ${chart.day} of ${chart.days}. ${choiceWords(chart)}She goes back to the cove on ${chart.cove.pickup}.`;
  const said: HTMLElement[] = [];
  // Every day since he was last at the chart: what was done, as it was reported, and the days on which nothing was, told in a few lines. What was heard on a day besides has a paragraph of its own.
  for (const d of days ?? []) {
    const [words, ...more] = d.words.split("\n"), p = el("p", "", "evening"); if (!d.between) p.append(el("span", `The ${d.night ? "night" : "evening"} of ${d.date}`, "when"));
    p.append(...(d.note ? [el("span", d.note, "note")] : []), words!); said.push(p, ...more.map((w) => el("p", w, "evening")));
  }
  said.push(...chart.report.map((r) => el("p", r)), ...(at.stands ? [el("p", at.stands)] : []), ...chart.told.map((f) => el("p", `${f.date}: ${f.words}`)));
  if (first) { const d = el("details"); d.append(el("summary", "What each kind of work is for"), el("p", first)); said.push(d); }
  $("told").replaceChildren(...said);
  $("places").replaceChildren(...chart.places.map((p) => {
    const b = el("button", `${p.n}. ${p.name}`, p.reach || p.things.some((t) => t.note) ? "" : "far"); marked(b, p.id); b.setAttribute("aria-pressed", String(p.id === chosen)); b.addEventListener("click", () => choose(p.id)); return b;
  }));
  const p = chart.places.find((x) => x.id === chosen);
  $("here").replaceChildren(...(question ? [el("h2", question.of), ...question.words.map((w) => el("p", w)), ...question.answers.map((a, i) => thing(a, String(i + 1)))]
    : [...(at.settled ? [el("h2", "Settled with your officers"), thing(at.settled, at.settled), el("p", "Or choose any other thing on the chart.", "or")] : []), ...(p ? placeWords(p) : at.settled ? [] : [el("p", "What are your orders, sir? Press a place, on the chart or here, to see what is known of it and what may be done there.")])]));
  $("apart").replaceChildren(...(question ? [] : [...(at.council ? [at.council] : []), ...chart.apart.map((t) => t.label)].map((l) => thing(l, l))));
  $("notes").replaceChildren(...(question ? [] : notesOfWeek(at)));
  sheet.show(chart, chosen, undefined, at.notes);
}
/** A place that he has notes of is marked in the list, as it is on the sheet. */
function marked(b: HTMLElement, id: string): void { if (!at?.notes.places[id as keyof WeekAt["notes"]["places"]]) return; b.classList.add("noted"); b.title = "You have notes of what your officers said of it."; }

/** The chart and the plan in a week by hours. */
function drawHours(now: WeekAt): void {
  const h = now.hours!, { chart, question } = now, go = (line: string) => void send(line), p = question ? undefined : chart.places.find((x) => x.id === chosen);
  $("date").textContent = h.now; $("day").textContent = `She is ${h.where}. ${h.left}`;
  // What may be done at the place that is open comes before what may be done anywhere.
  if ($("here").nextElementSibling !== $("apart")) $("here").after($("apart"));
  $("told").replaceChildren(...h.told.map((w) => el("p", w, h.told === chart.report ? "" : "evening")));
  $("plan").replaceChildren(...(question ? [el("h2", question.of), ...question.words.map((w) => el("p", w)), ...question.answers.map((a, i) => offer({ key: String(i + 1), line: a }, () => go(String(i + 1)), sending))] : [...theirPlans(h, go, sending), el("h2", h.legs.length ? "The plan" : ""), ...legList(h, leg, go, sending)]));
  $("places").replaceChildren(...(question ? [] : chart.places.map((x) => { const b = el("button", `${x.n}. ${x.name}`); marked(b, x.id); b.setAttribute("aria-pressed", String(x.id === chosen)); b.addEventListener("click", () => choose(x.id)); return b; })));
  $("here").replaceChildren(...(p ? planPlace(h, p, go, sending, notesOfPlace(now, p.id)) : []));
  $("apart").replaceChildren(...(question ? [] : [...lettered(h, p ? chosen : null).filter((o) => !o.at).map((o) => offer(o, go, sending)), ...(now.council ? [thing(now.council, now.council)] : [])]));
  const typing = document.activeElement === own.firstElementChild; $("own").replaceChildren(...(question ? [] : [own, ...(h.reply ? [el("p", h.reply, "reply")] : [])])); if (typing) (own.firstElementChild as HTMLElement).focus();
  $("notes").replaceChildren(...(question ? [] : notesOfWeek(now)));
  sheet.show(chart, chosen, h, now.notes); strip.show(h.strip, leg);
}
addEventListener("keydown", (e) => {
  if (at && book.key(e, reading)) return;
  if (!at?.hours || sending || (e.target as HTMLElement).tagName === "INPUT") { if (e.key === "Escape") (e.target as HTMLElement).blur(); return; }
  const k = keyed(at, chosen, e); if (!k) return; e.preventDefault();
  if ("line" in k) void send(k.line); else if ("place" in k) choose(k.place); else if ("type" in k) (own.firstElementChild as HTMLElement).focus(); else if (chosen) choose(chosen);
});

async function open(): Promise<void> {
  ($("in-words") as HTMLAnchorElement).href = deckAt(true);
  const coast = await fetch("week/coast"); if (coast.ok) { sheet.coast = (await coast.json()) as ChartCoast; book.coast = sheet.coast; }
  await book.load();
  await document.fonts.ready;
  told((await asked()) ?? null); if (!at) draw();
  setInterval(() => void (async () => { if (sending) return; const now = await asked(); if (!sending && now !== undefined) told(now); })(), 1500);
}
addEventListener("resize", () => { sheet.draw(); strip.draw(); });
open().catch((e: unknown) => { $("notice").textContent = `It will not open: ${String(e)}`; console.error(e); });
Object.assign(window, { week: { sheet, strip, book, get at() { return at; } } });
