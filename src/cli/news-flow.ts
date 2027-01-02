/**
 * The road home with the news, between one chart and the next (docs/design/level-3-the-news.md): a passage ordered at the chart is carried out, and then what happens
 * where she comes to is told and asked on paper, as the career's pages are (between.ts). Fed the lines typed, it hands back lines to print, and says when the chart
 * is to be laid before him again. The rules are in news.ts, the words in news-words.ts.
 */
import { wrap, paragraphs } from "../exercise/intro.ts";
import { afterThePicket, deliver, type AfterThePicket, isOver, newNews, sailOwn, send, type BearerId, type News, type NewsLetter, type PassageOrder, type VesselId } from "../exercise/news.ts";
import { portOf, type PortId, type SailsIn } from "../exercise/news-road.ts";
import { askedFor, awayPage, bearerAsked, boundAsked, dayWords, clockWords, fromTheWindow, gorey, inPort, lieHere, metWith, nobodyHere, numberAsked, passageLog, theSlate, whatCameOfIt, type Page } from "../exercise/news-words.ts";

export const NEWS_LEVEL = "the-news";

/** A vessel to be sent, as far as it has been settled. `sails`: how she goes, as she was when it was ordered. */
interface Sending { order: PassageOrder; sails: SailsIn; hasty?: true; bearer?: BearerId }
type Stage =
  /** He is at the chart: the level is being played. */
  | { kind: "chart" }
  /** `looked`: he has been to the window. */
  | { kind: "shore"; looked?: true }
  | { kind: "owner" | "bearer"; to: Sending }
  /** `to` absent: his own letter, which he gives in himself. */
  | { kind: "number"; to?: Sending }
  | { kind: "bound"; number: NewsLetter["number"]; to?: Sending }
  /** Read one after another; and then, if it is not the end of it, what comes next. */
  | { kind: "pages"; pages: Page[]; at: number; then?: Stage }
  | { kind: "over" };
export interface NewsFlow { news: News; /** The road home comes after the morning that was played (level-three.ts), and it is the morning that is offered again. */ joined?: true; stage: Stage; /** What was last asked, for a line that is no answer to it. */ most: number; /** The painting over the page that was handed back last, and the heading it stands under (between.ts). */ shown?: { title: string; shows: string } | null }

/** `chart`: the chart is laid before him again. `menu`: it is done with. `morning`: the whole of level 3 again, from before sunrise. */
export interface NewsResult { lines: string[]; then?: { chart: true } | { menu: true } | { morning: true } }

export const openNews = (seed: number, o: { hurt?: boolean; hermine?: boolean } = {}): NewsFlow => ({ news: newNews(seed, afterThePicket(o)), stage: { kind: "chart" }, most: 0 });

/** On from the morning of the fight, by what came of it: Mr Hext's slate, and then the chart. */
export function onFromTheMorning(seed: number, after: AfterThePicket): { flow: NewsFlow; result: NewsResult } {
  const flow: NewsFlow = { news: newNews(seed, after), joined: true, stage: { kind: "chart" }, most: 0 };
  return { flow, result: goOn(flow, { kind: "chart" }, [theSlate(flow.news)]) };
}

const ON = "(Enter to go on.)";
const over = (p: Page) => (p.shows ? { title: p.title, shows: p.shows } : null);
/** A page with what he may answer to it, numbered. */
function asked(f: NewsFlow, page: Page, choices: readonly string[]): string[] {
  f.most = choices.length; f.shown = over(page);
  return ["", page.title, "", ...paragraphs(...page.lines), "", ...choices.flatMap((c, i) => wrap(`${i + 1}. ${c}`, "     ", "  ")), ""];
}
const told = (f: NewsFlow, page: Page): string[] => { f.shown = over(page); return ["", page.title, "", ...paragraphs(...page.lines), "", ON]; };

/** What stands open now, asked or told again; null when he is at the chart. */
function open(f: NewsFlow): string[] | null {
  const st = f.stage, n = f.news;
  switch (st.kind) {
    case "chart": return null;
    case "shore": return asked(f, gorey(n, n.sent.every((s) => s.vessel === "hermine") && n.came.at(-1)!.t === n.t), shoreChoices(n, st.looked).map((c) => c.words));
    case "owner": { const q = askedFor(n, st.to.order.craft as VesselId)!; return asked(f, q, q.choices.map((c) => c.words)); }
    case "bearer": { const q = bearerAsked(n, st.to.order.craft as VesselId); return asked(f, q, q.choices.map((c) => c.words)); }
    case "number": { const q = numberAsked(n); return asked(f, q, q.choices.map((c) => c.words)); }
    case "bound": { const q = boundAsked(n); return asked(f, q, q.choices.map((c) => c.words)); }
    case "pages": { f.most = 0; return told(f, st.pages[st.at]!); }
    case "over": return f.joined ? asked(f, { title: "THE END OF IT", lines: ["You may have the 17th of December again, from before sunrise, and do otherwise."] }, ["Begin again on the morning of the 17th.", "Leave it."])
      : asked(f, { title: "THE END OF IT", lines: ["You may have the forenoon of the 17th again, and do otherwise."] }, ["Begin again at the chart.", "Leave it."]);
  }
}

const shoreChoices = (n: News, looked = false): { words: string; does: "window" | "chart" | "stay" }[] => [
  ...(looked ? [] : [{ words: "Go to the window, and ask him whose the vessels are.", does: "window" as const }]),
  { words: "Go off to your ship, and to the chart.", does: "chart" },
  ...(n.sent.length ? [{ words: lieHere, does: "stay" as const }] : []),
];

/** To what is next: pages to be read first, if there are any; and the end of it, if it is over. */
function goOn(f: NewsFlow, next: Stage, first: Page[] = []): NewsResult {
  const then: Stage = isOver(f.news) && next.kind !== "over" ? { kind: "pages", pages: whatCameOfIt(f.news), at: 0 } : next;
  f.stage = first.length ? { kind: "pages", pages: first, at: 0, then } : then;
  return f.stage.kind === "chart" ? { lines: [], then: { chart: true } } : { lines: open(f)! };
}

/** From the chart at Jersey, on shore again. */
export const onShore = (f: NewsFlow): NewsResult => goOn(f, { kind: "shore" });

/** He has ordered a passage to be carried out (`readPassage`, news-level.ts). */
export function carriedOut(f: NewsFlow, order: PassageOrder, sails: SailsIn): NewsResult {
  if (order.craft !== "ship") return goOn(f, { kind: askedFor(f.news, order.craft) ? "owner" : "bearer", to: { order, sails } });
  const left = f.news.t, { news, road } = sailOwn(f.news, sails, order.from, order.points, order.ends), name = order.ends ? portOf(order.ends).name : "the place that you had marked";
  f.news = news;
  const page: Page = { title: "THE PASSAGE", lines: [`You make sail at ${clockWords(left)} on ${dayWords(left)} for ${name}.`, ...passageLog(road, left)] };
  if (!order.ends) { page.lines.push(...(isOver(news) ? metWith(news) : nobodyHere(news))); return goOn(f, { kind: "chart" }, [page]); }
  if (order.ends === "jersey") return goOn(f, { kind: "shore" }, [page]);
  // At home: his own letter, unless one that he sent has told them what there was to tell.
  const sent = news.sent.find((s) => s.port);
  return sent ? home(f, sent.letter, [page]) : goOn(f, { kind: "number" }, [page]);
}

/** The news given in by himself, the port, and then what came of it. */
function home(f: NewsFlow, letter: NewsLetter, before: Page[] = []): NewsResult {
  const page = inPort(f.news, (f.news.at as { port: PortId }).port);
  f.news = deliver(f.news, letter);
  return goOn(f, { kind: "chart" }, [...before, page]);
}

/** A line typed between charts. */
export function newsSaid(f: NewsFlow, line: string): NewsResult {
  const st = f.stage, text = line.trim().toLowerCase(), k = /^\d+$/.test(text) ? Number(text) - 1 : -1;
  if (/^(quit|exit|leave)$/.test(text)) return { lines: [], then: { menu: true } };
  if (st.kind === "pages") return ++st.at < st.pages.length ? { lines: open(f)! } : goOn(f, st.then ?? { kind: "over" });
  if (k < 0 || k >= f.most) return { lines: [`(Choose 1 to ${f.most}.)`] };
  switch (st.kind) {
    case "shore": {
      const does = shoreChoices(f.news, st.looked)[k]!.does;
      if (does === "stay") f.news = { ...f.news, stays: true };
      if (does === "window") { st.looked = true; return { lines: asked(f, { title: "THE WINDOW", lines: fromTheWindow(f.news) }, shoreChoices(f.news, true).map((c) => c.words)) }; }
      return goOn(f, { kind: does === "chart" ? "chart" : "shore" });
    }
    case "owner": {
      const does = askedFor(f.news, st.to.order.craft as VesselId)!.choices[k]!.does;
      return goOn(f, does === "leave" ? { kind: "chart" } : { kind: "bearer", to: { ...st.to, ...(does === "at-once" ? { hasty: true as const } : {}) } });
    }
    case "bearer": return goOn(f, { kind: "number", to: { ...st.to, bearer: bearerAsked(f.news, st.to.order.craft as VesselId).choices[k]!.bearer } });
    case "number": return goOn(f, { kind: "bound", number: numberAsked(f.news).choices[k]!.number, ...(st.to ? { to: st.to } : {}) });
    case "bound": {
      const letter: NewsLetter = { number: st.number, bound: boundAsked(f.news).choices[k]!.bound }, to = st.to;
      if (!to) return home(f, letter);
      const { order } = to, { news } = send(f.news, order.craft as VesselId, to.sails, order.from, order.points, order.ends, to.bearer!, letter, to.hasty);
      f.news = news;
      return goOn(f, { kind: news.at.kind === "port" ? "shore" : "chart" }, [awayPage(news, news.sent.at(-1)!)]);
    }
    case "over": {
      if (k) return { lines: [], then: { menu: true } };
      if (f.joined) return { lines: [], then: { morning: true } };
      f.news = newNews(f.news.seed, f.news.after);
      return goOn(f, { kind: "chart" });
    }
    default: return { lines: [] };
  }
}
