/**
 * "By the book" (docs/design/learning-the-ropes.md, "The advisor"): in a lesson or a trial, what is best done now. Shut, it is a tab that says what is to be done
 * and not how. Open, it says how, with the words for it in a box: pressed, they go into the order line, and he gives the order himself.
 */
import type { BookFrame } from "../../../src/learn/types.ts";

export interface BookWays {
  /** Puts the words into the order line, unsent. */
  fill: (line: string) => void;
  /** Sends a line as if typed. */
  send: (line: string) => void;
  /** Takes up one of the chart's tools for him. */
  take: (tool: string) => void;
  /** Turns his eye to a thing in sight. */
  look: (id: string) => void;
  /** The keyboard back to the order line: a page turned has taken away the button that had it, and what he types next is an order. */
  back: () => void;
}

const el = (tag: string, text = "", cls = ""): HTMLElement => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };

/** Words to be pressed stay so long at the least (ms), to be read and reached for; and so long after his pointer last moved over the book. ESTIMATES. */
const STAYS = 4000, UNDER_HAND = 4000;
/**
 * The page in the book has words to be pressed, and what is best done has changed: till when the old page stays before the new one is shown; 0 if it goes at once. An order a
 * moment late is answered by the officers as such; words that go from under his hand leave him pressing at nothing (T315). `hand`: till when his pointer holds it.
 */
export function keptTill(old: BookFrame | null, now: BookFrame | null, since: number, t: number, hand: number): number {
  const words = (f: BookFrame) => f.line ?? f.key?.words;
  if (!old || !now || !words(old) || words(old) === words(now) || now.over || now.title !== old.title) return 0;
  const till = Math.max(since + STAYS, hand);
  return till > t ? till : 0;
}

export class Book {
  private frame: BookFrame | null = null;
  private open = false;
  /** He has asked for more of this page. */
  private more = false;
  private drawn = "";
  /** When the words on the page came there, and till when his pointer, which has just moved over the book, holds it as it is (ms). */
  private since = 0;
  private hand = 0;
  /** A button of it is down: the page is not drawn again till it is up, or the press would be lost. */
  private down = false;
  /** What the game has sent, while the page before it still stands. */
  private next: BookFrame | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private readonly box: HTMLElement, private readonly ways: BookWays) {
    box.addEventListener("pointermove", () => { this.hand = performance.now() + UNDER_HAND; });
    box.addEventListener("pointerleave", () => { this.hand = 0; });
    box.addEventListener("pointerdown", () => { this.down = true; });
    // After the click that the release makes.
    for (const up of ["pointerup", "pointercancel"]) window.addEventListener(up, () => { if (this.down) setTimeout(() => { this.down = false; this.draw(); }, 0); });
  }

  /** His pointer has just moved over it: it is to be neither moved nor turned. */
  get held(): boolean { return performance.now() < this.hand; }
  /** He has given an order: whatever the book says next is the answer to it, and is shown at once. */
  given(): void { this.since = -Infinity; this.hand = 0; }

  get shown(): BookFrame | null { return this.frame; }
  set(frame: BookFrame | null): void {
    clearTimeout(this.timer);
    const t = performance.now(), till = this.open ? keptTill(this.frame, frame, this.since, t, this.hand) : 0;
    this.next = frame;
    if (till) { this.timer = setTimeout(() => this.set(this.next), till - t); return; }
    if (frame?.line !== this.frame?.line || frame?.key?.words !== this.frame?.key?.words) this.since = t;
    if (frame && frame.title !== this.frame?.title) this.open = !!frame.open;
    // Another page: what he asked more of is turned over.
    if (frame?.say !== this.frame?.say) this.more = false;
    this.frame = frame;
    this.draw();
  }
  /** Opened or shut (Alt+B, and the tab). */
  turn(open = !this.open): void { this.open = open; this.more = false; this.draw(); }

  private draw(): void {
    const f = this.frame, key = JSON.stringify([f, this.open, this.more]);
    if (key === this.drawn || this.down) return;
    this.drawn = key;
    this.box.hidden = !f;
    if (!f) return;
    this.box.classList.toggle("open", this.open);
    const tab = document.createElement("button");
    tab.type = "button"; tab.id = "book-tab"; tab.title = this.open ? "Shut the book (Alt+B)" : "Open the book: what is best done now (Alt+B)";
    tab.setAttribute("aria-expanded", String(this.open));
    tab.append(el("b", "By the book"), el("span", this.open ? f.title : f.todo));
    tab.onclick = () => { this.turn(); this.ways.back(); };
    this.box.replaceChildren(tab, ...(this.open ? [this.page(f)] : []));
    this.fit();
  }
  /**
   * In a fight the slate is long and leaves the book little room, and the words to be pressed were below the edge of it (T315). Short of room it leaves out the aims that
   * are not in hand, and then the one that is. If there is still more than it can show, its lower edge is shaded, and the words to be pressed stand at that edge (style.css),
   * so that they are in sight whatever is above them.
   */
  fit(): void {
    const page = this.box.querySelector<HTMLElement>(".page"), classes = this.box.classList;
    classes.remove("short", "shorter", "runs-on");
    if (!page) return;
    const over = () => page.scrollHeight > page.clientHeight + 1;
    // Where the words would lie of themselves, and not held at the edge.
    const hidden = () => { const b = page.querySelector<HTMLElement>(".line"); if (!b) return false; b.style.position = "static"; const low = b.getBoundingClientRect().bottom; b.style.position = ""; return low > page.getBoundingClientRect().bottom; };
    if (over()) classes.add("short");
    if (hidden()) classes.add("shorter");
    classes.toggle("runs-on", over());
  }

  private page(f: BookFrame): HTMLElement {
    const page = el("div", "", "page"), button = (words: string, act: () => void, cls = "") => { const b = document.createElement("button"); b.type = "button"; b.textContent = words; if (cls) b.className = cls; b.onclick = act; return b; };
    for (const p of f.opening ?? []) page.append(el("p", p, "opening"));
    if (f.aims.length) {
      const list = el("ul"), now = f.aims.findIndex((a) => !a.done);
      f.aims.forEach((a, i) => { const li = el("li", a.words, a.done ? "done" : i === now ? "now" : ""); list.append(li); });
      page.append(list);
    }
    if (f.amiss) page.append(el("p", f.amiss, "amiss"));
    page.append(el("p", f.say, "say"));
    if (f.line) {
      const line = f.line, b = button(line, () => this.ways.fill(line), "line");
      b.title = "Put this in the order line. Enter gives the order.";
      page.append(b, el("p", "Press it, and it goes into the line below. Enter gives the order.", "how"));
    }
    if (f.key) { const k = f.key; page.append(button(k.words, () => this.ways.take(k.key), "line"), el("p", `Or write “${k.line}”, and be told.`, "how")); }
    const foot = el("div", "", "foot");
    if (this.more && f.more) page.append(el("p", f.more, "more"));
    if (f.look) { const { id, name } = f.look; foot.append(button(`Look at ${name}`, () => { this.ways.look(id); this.ways.back(); })); }
    if (f.more && !this.more) foot.append(button("Why?", () => { this.more = true; this.draw(); this.ways.back(); }));
    if (this.more && f.topic) { const t = f.topic; foot.append(button("Read about it", () => this.ways.send(`help ${t}`))); }
    if (f.over && f.lesson) foot.append(button("Next lesson", () => this.ways.send("next lesson")));
    else if (f.lesson) foot.append(button("I know this lesson", () => this.ways.send("I know this")));
    foot.append(button(f.lesson ? "Another lesson" : "Back to the beginning", () => this.ways.send(f.lesson ? "another lesson" : "back to the beginning")));
    page.append(foot);
    return page;
  }
}
