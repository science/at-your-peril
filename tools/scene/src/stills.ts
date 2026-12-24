/**
 * The stills of a talk (docs/design/the-stills.md): it opens in the live room, goes from one staged picture to the next as he speaks, and comes back to the room at the
 * end. Which picture goes with which moment is pure (test/scene/stills.test.ts); `Album` lays them over the room and under the words. The pictures are staged by ../shots.json.
 */
import { wears, type AshbyLook } from "./ashby.ts";
import type { Look } from "./flagship/words.ts";

export const ASHBY_STILLS = ["ashby-close-plain", "ashby-close-glad", "ashby-close-hurt", "ashby-close-abashed", "ashby-close-wary", "ashby-close-amused", "ashby-close-resolved", "ashby-harbour", "ashby-wide", "ashby-room"] as const;
export const CARROW_STILLS = ["carrow-turning", "carrow-close-plain", "carrow-close-no", "carrow-close-dry", "carrow-close-weighing", "carrow-reading", "carrow-chart", "carrow-wide"] as const;

/** The first of these that has not been seen lately; or of all there are, the one longest unseen. Never the one that is up. */
export function fresh(want: readonly string[], had: readonly string[], all: readonly string[]): string {
  const lately = had.slice(-2);
  return want.find((n) => !lately.includes(n)) ?? [...all].filter((n) => !lately.includes(n)).sort((a, b) => had.lastIndexOf(a) - had.lastIndexOf(b))[0]!;
}

/** What is told of him, before how he looks: the glass he turns, the window, the room. There are no pictures of hands (the user, 2026-12-24). */
const TOLD: readonly (readonly [RegExp, readonly string[]])[] = [
  [/turns the glass|moves his glass|puts the glass|same ring|drinks about/, ["ashby-close-amused", "ashby-close-abashed"]],
  [/Saturday is a good way off|counting the ships/, ["ashby-wide", "ashby-room"]],
  [/on the back of/, ["ashby-room", "ashby-close-abashed"]],
];
const LOOKING: Record<AshbyLook, readonly string[]> = {
  plain: ["ashby-close-plain", "ashby-room"], glad: ["ashby-close-glad", "ashby-close-plain"], abashed: ["ashby-close-abashed", "ashby-room"], hurt: ["ashby-close-hurt", "ashby-harbour"],
  wary: ["ashby-close-wary", "ashby-wide"], amused: ["ashby-close-amused", "ashby-close-plain"], harbour: ["ashby-harbour", "ashby-wide"], resolved: ["ashby-close-resolved", "ashby-close-plain"],
};
export function ashbyStill(lines: readonly string[], had: readonly string[]): string {
  const told = [...lines].reverse().map((l) => TOLD.find(([says]) => says.test(l))?.[1]).find(Boolean);
  return fresh([...(told ?? []), ...LOOKING[wears(lines)]], had, ASHBY_STILLS);
}

const SIR_EDMUND: Record<Look, readonly string[]> = {
  bent: ["carrow-reading", "carrow-wide"], up: ["carrow-close-plain", "carrow-wide"], plain: ["carrow-close-plain", "carrow-wide"], dry: ["carrow-close-dry", "carrow-close-plain"],
  no: ["carrow-close-no", "carrow-close-weighing"], weighing: ["carrow-close-weighing", "carrow-wide"], reading: ["carrow-reading", "carrow-wide"], chart: ["carrow-chart", "carrow-wide"],
};
export const carrowStill = (look: Look, had: readonly string[], told = ""): string => fresh([...(had.length ? [] : ["carrow-turning"]), ...(/\bwrites\b|makes a note/.test(told) ? ["carrow-reading"] : []), ...SIR_EDMUND[look]], had, CARROW_STILLS.slice(1));     // he turns from the windows once

/** The pictures themselves, one dissolving into the next, each drawing slowly nearer while it is looked at. */
export class Album {
  readonly el = document.createElement("div");
  readonly had: string[] = [];
  private up: HTMLElement | null = null;
  /** How many times it has been told what to show. A still that comes when it has since been told otherwise is let go. */
  private told = 0;
  constructor(private readonly folder: string) { this.el.id = "album"; this.el.setAttribute("aria-hidden", "true"); document.getElementById("words")!.before(this.el); }
  get showing(): string | null { return this.up?.dataset.name ?? null; }
  /** Fetched beforehand, so that none is waited for. */
  ready(names: readonly string[]): void { for (const n of names) new Image().src = this.src(n); }
  private src(name: string): string { return `${this.folder}/${name}.webp`; }
  /** Dissolves to a still. If it cannot be had, what is up stays up, and it is not asked for again until others have been. */
  async show(name: string, seconds = 1.6): Promise<void> {
    const mine = ++this.told; if (name === this.showing) return;
    const im = new Image(); im.src = this.src(name); im.dataset.name = name; im.alt = "";
    try { await im.decode(); } catch { console.error("no still", name); this.had.push(name); return; }
    if (mine !== this.told) return;
    this.had.push(name); const was = this.up; this.up = im;
    im.style.transitionDuration = `${seconds}s`; if (this.had.length % 2) im.classList.add("other"); this.el.append(im); document.body.classList.add("still");
    im.getBoundingClientRect(); im.classList.add("up");
    setTimeout(() => was?.remove(), seconds * 1000 + 100);
  }
  /** Back to the room. */
  hide(seconds = 1.2): void {
    this.told++; const was = this.up; if (!was) return;
    this.up = null; was.style.transitionDuration = `${seconds}s`; was.classList.remove("up"); document.body.classList.remove("still"); setTimeout(() => was.remove(), seconds * 1000 + 100);
  }
}
