/**
 * What every scene in paintings has on its page (docs/design/the-lightbox.md): the paintings, the words beside them and the time they are given, what may be chosen, the one
 * button that goes on, the sound, and the keys. The letter (../letter/page.ts) and the scenes that are played from a book (page.ts) are both set upon it.
 */
import { keep, kept } from "../../../deck/src/kept.ts";
import { Album } from "../album.ts";
import { curled } from "../frame.ts";
import { CabinSound } from "../sound.ts";
import { unhurried } from "../unhurried.ts";

export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
export const query = new URLSearchParams(location.search);
/** For pictures of the page and for checks: nothing is waited for. */
export const quick = query.has("quick");

export class Stage {
  readonly album = new Album("stills", $("room"));
  readonly sound = new CabinSound();
  /** What is being waited for is not waited for any longer. */
  private skip: (() => void) | null = null;
  /** What is told goes on by itself, each line in the time that it takes to read; else a click or a key goes on (the user, 2026-12-31). Kept in the browser. */
  private plays = kept("autoplay") === "yes";
  /** A line stands to be read: set going again as he turns the playing on or off. */
  private standing: (() => void) | null = null;
  /** `keys`: the page's own, tried first; true, if it has done with that one. */
  constructor(keys: (e: KeyboardEvent) => boolean = () => false) {
    if (quick) document.body.classList.add("quick");
    const s = this.sound; $("mute").onclick = () => { s.mute(!s.muted); $("mute").textContent = s.muted ? "Sound off" : "Sound on"; $("mute").setAttribute("aria-pressed", String(s.muted)); };
    const box = document.getElementById("autoplay") as HTMLInputElement | null;
    if (box) { box.checked = this.plays; box.onchange = () => { this.plays = box.checked; keep("autoplay", this.plays ? "yes" : "no"); box.blur(); this.standing?.(); }; }
    if (document.getElementById("answers")) { const l = $("lines"); l.addEventListener("scroll", () => { this.back = l.scrollHeight - l.scrollTop - l.clientHeight > 40; }); addEventListener("resize", () => this.measure()); void document.fonts.ready.then(() => this.measure()); }
    const fit = () => this.fit(); new MutationObserver(fit).observe($("words"), { childList: true, characterData: true, subtree: true, attributes: true, attributeFilter: ["hidden"] }); addEventListener("resize", fit);
    addEventListener("keydown", (e) => {
      const on = document.activeElement; if (e.ctrlKey || e.metaKey || e.altKey || on instanceof HTMLTextAreaElement || keys(e)) return;
      const n = Number(e.key); if (n >= 1 && n <= 9) { this.press(n); return; }
      if (e.key === "m") $("mute").click();
      if ((e.key === "Enter" || e.key === " ") && !(on instanceof HTMLButtonElement) && !(on instanceof HTMLAnchorElement) && !(on instanceof HTMLInputElement)) { e.preventDefault(); if (this.skip) this.skip(); else if (!$("on").hidden) $("on").click(); else if (!$("card").classList.contains("gone")) $("begin").click(); }
    });
  }
  /** What will be offered next, for the box to be measured by (`keep`). */
  private offer: () => { choices: readonly Node[]; on?: string } = () => ({ choices: [] });
  /**
   * Room kept at the foot of the column for what he may answer, as much as it will want, before any of it is offered (the user, 2026-12-30): what is told unrolls upwards above it, and a click to hurry the talk
   * can never fall on an answer. The size of the words is settled by it too, and stays till the next.
   */
  keep(offer: () => { choices: readonly Node[]; on?: string }): void { this.offer = offer; this.measure(); }
  private measure(): void {
    const w = $("words"), box = $("answers"), all = $("choices"), on = $("on"), shown = all.childElementCount > 0 || !on.hidden, { choices, on: words } = shown ? { choices: [] } : this.offer();
    box.style.minHeight = w.style.fontSize = ""; if (!shown) { box.style.visibility = "hidden"; all.replaceChildren(...choices); this.onward(words ?? null); }
    for (let k = 0.90; k >= 0.64 && box.offsetHeight > innerHeight * 0.6; k -= 0.03) w.style.fontSize = `${k}em`;
    const high = box.getBoundingClientRect().height; if (!shown) { all.replaceChildren(); this.onward(null); box.style.visibility = ""; }
    box.style.minHeight = `${high}px`; this.unroll(true);
  }
  /** What is told stands at its last line, unless he has gone back to read; `now`: even so. */
  private unroll(now = false): void {
    const l = $("lines"), more = l.scrollHeight > l.clientHeight + 1; l.classList.toggle("more", more); if (more) l.tabIndex = 0; else l.removeAttribute("tabindex");
    if (now || !this.back) l.scrollTop = l.scrollHeight;
  }
  /** He has gone back up to read what was said before. */
  private back = false;
  /** The words made smaller, if they must be, to go into the window. If they will not go in however small, they scroll under what may be chosen, which is never out of sight, and stand at the last thing told. */
  private fit(): void {
    if (document.getElementById("answers")) { this.unroll(); return; }
    const w = $("words"), l = $("lines"), over = (e: HTMLElement) => e.scrollHeight > e.clientHeight + 1, foot = l.scrollHeight - l.scrollTop - l.clientHeight < 40;
    w.style.fontSize = "";
    for (let k = 0.90; k >= 0.64 && (over(w) || over(l)); k -= 0.03) w.style.fontSize = `${k}em`;
    const more = over(l), more0 = l.classList.contains("more");
    if (more !== more0) l.classList.toggle("more", more);
    if (more) { l.tabIndex = 0; if (foot || !more0) l.scrollTop = l.scrollHeight; } else l.removeAttribute("tabindex");
  }
  /** Whether what is told goes on by itself. */
  get playing(): boolean { return this.plays; }
  hurry(): void { this.skip?.(); }
  wait(s: number): Promise<void> { return quick ? Promise.resolve() : new Promise((go) => { const done = () => { clearTimeout(t); this.skip = null; go(); }, t = setTimeout(done, s * 1000); this.skip = done; }); }
  /** How long a line is given to be read (s). */
  static time(words: string): number { return 0.7 + words.length * 0.030; }
  /** A line stands till he goes on from it, or, if what is told plays by itself, for the time it takes to read (`share` of it). After the `last`, what he may answer comes at once unless it plays. */
  read(words: string, share = 1, last = false): Promise<void> {
    if (quick || (last && !this.plays)) return Promise.resolve();
    return new Promise((go) => {
      let t: ReturnType<typeof setTimeout> | undefined; const held = (is: boolean) => $("lines").classList.toggle("held", is);
      const done = () => { clearTimeout(t); held(false); this.skip = this.standing = null; go(); };
      this.skip = done; this.standing = () => { clearTimeout(t); held(!this.plays); if (this.plays) t = setTimeout(done, Stage.time(words) * share * 1000); else if (last) done(); }; this.standing();
    });
  }
  el(tag: string, words: string, cls = ""): HTMLElement { const p = document.createElement(tag); p.textContent = curled(words); p.className = cls; return p; }
  line(words: string, cls = ""): void { if (words) $("lines").append(this.el("p", words, cls)); }
  button(words: string, act: () => void, n: number): HTMLButtonElement { const b = document.createElement("button"), k = document.createElement("b"); b.className = "pick"; k.textContent = `${n}`; b.append(k, curled(words)); b.style.animationDelay = `${(n - 1) * 0.12}s`; b.onclick = unhurried(act); return b; }
  /** The nth of what may be chosen. */
  press(n: number): void { if ($("choices").style.display !== "none") ($("choices").querySelectorAll("button.pick")[n - 1] as HTMLElement | undefined)?.click(); }
  onward(words: string | null, act: () => void = () => {}): void { const b = $<HTMLButtonElement>("on"); b.hidden = words === null; b.textContent = words ?? ""; b.onclick = act; }
  pressed(words: string): Promise<void> { return new Promise((go) => this.onward(words, () => { this.onward(null); go(); })); }
  /** The title, with the ways that it may be tried, and the button that opens it. */
  title(line: string, enter: string, trials: readonly { words: string; query: Record<string, string>; here: boolean }[], begin: () => void): void {
    $("cardline").textContent = line;
    $("days").replaceChildren(...trials.map((t) => { const a = document.createElement("a"), q = new URLSearchParams(location.search); for (const [k, v] of Object.entries(t.query)) q.set(k, v); a.href = `?${q}`; a.textContent = t.words; if (t.here) a.setAttribute("aria-current", "true"); return a; }));
    const b = $<HTMLButtonElement>("begin"); b.disabled = false; b.textContent = enter; b.focus(); b.onclick = () => { b.disabled = true; this.sound.start(); $("card").classList.add("gone"); b.blur(); this.album.again(); begin(); };
  }
}
