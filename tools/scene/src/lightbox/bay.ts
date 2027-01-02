/**
 * The officers' council held on the chart (docs/design/the-council.md, "On the chart"; T321; the user: "we'd see on the chart what each person talks about"). In the place of the painting lies the sheet of the bay, the same that the week is laid off on
 * (week/sheet.ts). A reading glass in a brass rim is laid on whatever is spoken of; the man who speaks is in the corner, in the mood in which he speaks; and when he has been heard, what he said is pencilled at its place in a few words.
 * The glass is moved once for a line, and then the face is changed, and then the words come: one thing after another. What it works out is in on-chart.ts, and the faces in faces.ts.
 */
import type { Book, Drawn, Jot, Whereabouts } from "../../../../src/exercise/lightbox.ts";
import type { ChartCoast } from "../../../../src/present/chart-coast.ts";
import { leaderEnd, type LabelBox } from "../../../deck/src/chart.ts";
import { PAPER, PENCIL } from "../../../deck/src/chart-paper.ts";
import { Sheet } from "../week/sheet.ts";
import { faceOf, SKETCHED } from "./faces.ts";
import { DRAWN, drawScrap, ROUND, scrapOf, TALL } from "./scrap.ts";
import { blocksFor, HANDLE, handleFor, leansTo, lensFor, NEARER, readInFull, RIM, written, type Lens, type Pencilled, type Px } from "./on-chart.ts";

/** How long the glass takes to be moved, and a note to be written (s). */
export const SLIDES = 0.65, WRITES = 0.7;
const asked = new URLSearchParams(location.search), sketched = SKETCHED || asked.has("sketches"), quick = asked.has("quick"), still = quick || matchMedia("(prefers-reduced-motion: reduce)").matches;
interface Laid extends Lens { a: number; /** What it is on: undefined, laid aside. */ on?: Whereabouts | undefined }
const el = (tag: string, cls = "", words = ""): HTMLElement => { const e = document.createElement(tag); e.className = cls; e.textContent = words; return e; };
const same = (a: Whereabouts | undefined, b: Whereabouts | undefined) => a?.place === b?.place && a?.spot === b?.spot;

export class Bay {
  readonly el = el("div"); readonly sheet: Sheet;
  private readonly over = document.createElement("canvas"); private readonly faceEl = el("div", "face"); private readonly slip = el("div", "notes-slip");
  /** The sheet drawn larger, to be seen through the glass. */
  private readonly through = document.createElement("canvas");
  private readonly notes: Jot[]; private lines: Record<string, Pencilled[]> = {};
  /** The note being written, and how much of it is there. */
  private writing: { place: string; id: string; since: number } | null = null;
  private glass: Laid | null = null; private from: Laid | null = null; private since = 0; private frame = 0;
  /** Notes heard, and not yet on the paper. */
  private owed: readonly Jot[] = []; private owes: ReturnType<typeof setTimeout> | undefined;
  /** Who is in the corner. */
  who: string | null = null;
  private asks = new Map<string, number>(); private lit = new Set<string>();
  up = false;

  /** `ask`: the nth of what he may say is said, by the place being pressed. */
  constructor(private readonly chart: NonNullable<Book["chart"]>, room: HTMLElement, private readonly stills: string, ask: (n: number) => void) {
    this.notes = [...chart.notes]; this.lines = written(this.notes); this.el.id = "bay"; const canvas = document.createElement("canvas"); canvas.className = "sheet"; this.over.className = "over";
    this.el.append(canvas, this.faceEl, this.over, this.slip); this.slip.hidden = true; room.append(this.el); document.body.classList.add("has-chart"); this.sheet = new Sheet(canvas, () => {});
    const at = (e: MouseEvent): string | undefined => { const r = canvas.getBoundingClientRect(); return this.sheet.at({ px: e.clientX - r.left, py: e.clientY - r.top }); };
    this.el.addEventListener("pointermove", (e) => { const id = this.listens ? at(e) : undefined, can = !!id && (this.asks.has(id) || !!this.lines[id]); this.el.style.cursor = can ? "pointer" : ""; this.read(e.pointerType === "mouse" ? id : undefined); });
    this.el.addEventListener("pointerleave", () => this.read(undefined));
    // Pressed while he may ask of it, it is asked; else what is known of it is read there. While somebody speaks a press anywhere goes on, as it does over a painting.
    this.el.addEventListener("click", (e) => { const id = at(e), n = id ? this.asks.get(id) : undefined; if (n) { e.stopPropagation(); ask(n); } else this.read(id); });
    new ResizeObserver(() => this.fit()).observe(this.el);
    void fetch("week/coast").then(async (r) => { if (r.ok) { this.sheet.coast = (await r.json()) as ChartCoast; this.fit(); } }).catch(() => undefined);
  }

  /** What is said of it all: for the page's own test. */
  get state() { const g = this.glass; return { up: this.up, glass: g && { px: g.px, py: g.py, on: g.on ?? null }, r: g?.r ?? 0, spots: this.sheet.geometry?.spots ?? {}, numbers: this.sheet.geometry?.numbers ?? {}, who: this.who, lines: this.lines, owed: this.owed.length, rose: this.sheet.roseAt, face: this.sheet.face, blocks: this.sheet.blocks, moving: !!this.from, labels: this.sheet.labels, asks: [...this.asks.keys()], lit: [...this.lit], reads: this.slip.hidden ? null : this.reads ?? null }; }

  /** The chart comes in the painting's place, or the painting in the chart's. */
  show(up: boolean): void { if (up === this.up) return; this.up = up; document.body.classList.toggle("charted", up); if (up) this.fit(); else { this.settle(); this.face(null); this.read(undefined); } }
  /** Whether a line is told over the chart: it is, once anybody has spoken or a place has been named, until the painting of the end. */
  tells(l: Drawn, ends: boolean): boolean { return !ends && (this.up || !!l.by || !!l.on); }

  /** What he may say now: the places that may be asked about; none, while somebody speaks. */
  offer(says: readonly { act?: string; on?: Whereabouts }[]): void { this.asks = new Map(says.flatMap((s, i) => (s.act?.startsWith("ask-") && s.on?.place ? [[s.on.place, i + 1] as const] : []))); this.lit.clear(); this.listens = says.length > 0; if (!this.listens) this.read(undefined); this.fit(); }
  /** What he points at in the list is marked on the sheet. */
  point(on: Whereabouts | undefined): void { const is = new Set(on?.place ? [on.place] : []); if ([...is].join() === [...this.lit].join()) return; this.lit = is; this.fit(); }

  /** Before a line is told: the glass where it speaks of, and then the man who says it. Gives how long the glass takes (s), which the words wait for. */
  turnTo(l: Drawn): number {
    this.settle(); const to = leansTo(l), took = to === "stays" ? 0 : this.lay(to === "aside" ? undefined : to); return took;
  }
  speaks(l: Drawn): void { if (l.by) this.face(faceOf(l.shows, sketched) ?? null); }
  /** And when it has been heard: its notes, written at their places. `after`: so many seconds from now, for a line that he need not go on from. */
  heard(l: Drawn, after = 0): void { if (!l.jots?.length) return; this.owed = l.jots; if (after && !still) this.owes = setTimeout(() => this.settle(), after * 1000); else this.settle(); }
  /** What is owed to the paper is written now. */
  private settle(): void { clearTimeout(this.owes); const owed = this.owed; this.owed = []; if (owed.length) this.put(owed, !still); }
  /** Everything that was heard before the page was opened: there at once. */
  known(ls: readonly Drawn[]): void { this.put(ls.flatMap((l) => l.jots ?? []), false); }
  private put(jots: readonly Jot[], slowly: boolean): void {
    const was = this.lines; this.notes.push(...jots); this.lines = written(this.notes);
    for (const j of jots) { const l = j.at && this.lines[j.at]?.find((y) => y.id === j.id); if (l && !was[j.at!]?.some((y) => y.id === l.id && y.words === l.words) && slowly) this.writing = { place: j.at!, id: l.id, since: performance.now() }; }
    // A place that had nothing written at it has room found for it on the sheet.
    if (Object.keys(this.lines).some((id) => !was[id]?.length)) this.fit();
    this.run();
  }

  /** The glass laid on a place, or aside; the seconds that it takes to get there. He who points at it in the list has it at once. */
  lay(on: Whereabouts | undefined): number {
    const g = this.sheet.geometry; if (!g) { this.glass = { px: 0, py: 0, r: 0, a: 0, on }; return 0; }
    const c = lensFor(on, g), to: Laid = c ? { ...c, a: this.handle(c), on } : this.aside();
    if (this.glass && same(this.glass.on, to.on)) return 0;
    this.from = still || !this.up ? null : this.glass ?? this.aside(); this.since = performance.now(); this.glass = to; this.run(); return this.from ? SLIDES : 0;
  }
  /** Where it lies when it is laid aside, its handle upwards. */
  private aside(): Laid { const g = this.sheet.geometry!; return { ...g.rest, r: g.r, a: -Math.PI / 2.6 }; }
  private handle(c: Lens): number { const s = this.sheet, taken = [...s.labels.map((l) => l.box), ...Object.values(s.blocks), ...(s.face ? [s.face] : []), ...(s.roseAt ? [s.roseAt] : [])]; return handleFor(c, c.r, taken, s.edges); }

  private face(f: ReturnType<typeof faceOf> | null): void {
    const name = f?.name ?? null; if (name === this.who) return; this.who = name;
    const go = (e: Element, after = 400) => { e.classList.add("gone"); setTimeout(() => e.remove(), still ? 0 : after); }, img = new Image(), come = (e: HTMLElement, on: HTMLElement) => { e.classList.add("come"); void img.decode().catch(() => undefined).then(() => e.classList.remove("come")); on.append(e); }; // he comes when his picture is there, and not before
    img.alt = ""; if (f) img.src = `${this.stills}/${f.file}`; if (f && !f.cut) img.style.cssText = `left:${DRAWN.x0 * 100}%;top:${DRAWN.y0 * 100}%;width:${(DRAWN.x1 - DRAWN.x0) * 100}%;height:${(DRAWN.y1 - DRAWN.y0) * 100}%`;
    const there = this.faceEl.querySelector<HTMLElement>(".scrap:not(.gone)");
    // The same man in another mood: the drawing changes, and the paper stays.
    if (f && there?.dataset.man === f.man) { for (const old of there.querySelectorAll("img")) go(old); come(img, there); return; }
    // Another man's scrap is laid where the last one was, which is taken from under it when it is there.
    for (const old of this.faceEl.children) go(old, 700);
    if (!f) return;
    if (!f.cut) { const s = scrapOf(f.man), e = el("div", "scrap"); e.dataset.man = f.man; e.style.setProperty("--lies", `${s.tilt}rad`); e.append(document.createElement("canvas"), img); this.paper(e); come(e, this.faceEl); return; }
    const box = el("div", "oil"), { x, y, w, h } = f.cut; img.style.cssText = `left:${(-x / w) * 100}%;top:${(-y / h) * 100}%;width:${100 / w}%;height:${100 / h}%`; box.append(img); come(box, this.faceEl);
  }
  /** A scrap of paper drawn, or drawn again for another size of the sheet. */
  private paper(e: HTMLElement): void {
    const f = this.sheet.face; if (!f) return; const c = e.querySelector("canvas")!, w = f.x1 - f.x0, k = devicePixelRatio || 1, wide = w + 2 * ROUND, high = w * TALL + 2 * ROUND; c.width = Math.ceil(wide * k); c.height = Math.ceil(high * k);
    c.style.cssText = `left:${-ROUND}px;top:${-ROUND}px;width:${wide}px;height:${high}px`; drawScrap(c.getContext("2d")!, scrapOf(e.dataset.man!), w, k);
  }

  /** Everything that is noted of a place, in full, on a slip of paper beside it. */
  private reads: string | undefined; /** It is his turn to speak. */ private listens = false;
  private read(id: string | undefined): void {
    // Not while somebody speaks: a pointer that lies where he last pressed would have it up over the talk.
    const was = this.slip.hidden ? undefined : this.reads, groups = id && this.listens ? readInFull(this.notes.filter((n) => !this.owed.includes(n)), id) : []; this.reads = groups.length ? id : undefined; this.slip.hidden = !groups.length; if (!groups.length || was === id) return;
    this.slip.replaceChildren(el("h3", "", this.chart.week.places.find((p) => p.id === id)!.name), ...groups.flatMap((g) => [el("h4", "", g.title), ...g.said.map((s) => { const p = el("p"); p.append(el("b", "", `${s.by}. `), s.words); return p; })]));
    // Beside the place, and over neither it nor the man in the corner.
    const at = this.sheet.geometry!.numbers[id!]!, b = this.sheet.blocks[id!], f = this.sheet.face, c = this.el.querySelector(".sheet") as HTMLElement, number = { x0: at.px - 20, y0: at.py - 20, x1: at.px + 20, y1: at.py + 20 }, over = blocksFor({ slip: at }, { w: this.slip.offsetWidth, h: this.slip.offsetHeight, placed: [number, ...(b ? [b] : []), ...(f ? [f] : [])], within: { x0: 4, y0: 4, x1: this.sheet.width - 4, y1: this.sheet.height - 4 }, shore: [], lenses: () => [] }).slip;
    this.slip.style.left = `${c.offsetLeft + (over?.x0 ?? 4)}px`; this.slip.style.top = `${c.offsetTop + (over?.y0 ?? 4)}px`;
  }

  /** The sheet drawn again: its size has changed, or what may be asked, or what is lit. */
  private fit(): void {
    if (!this.up || !this.el.clientWidth) return; const s = this.sheet, on = this.glass?.on, had = this.glass;
    s.sitting = { asks: new Set(this.asks.keys()), lit: this.lit, noted: Object.keys(this.lines), scrap: sketched }; s.show(this.chart.week, null); const dpr = devicePixelRatio || 1; s.drawOn(this.through, dpr * NEARER);
    const f = s.face, c = this.el.querySelector(".sheet") as HTMLElement; if (f) this.faceEl.style.cssText = `left:${c.offsetLeft + f.x0}px;top:${c.offsetTop + f.y0}px;width:${f.x1 - f.x0}px;height:${f.y1 - f.y0}px`; for (const e of this.faceEl.querySelectorAll<HTMLElement>(".scrap")) this.paper(e);
    this.glass = null; this.from = null; if (had) this.lay(on); else this.glass = this.aside(); this.from = null; this.run();
  }

  private run(): void { if (this.up && !this.frame) this.frame = requestAnimationFrame(() => { this.frame = 0; if (this.draw()) this.run(); }); }
  /** What lies over the sheet: the notes, and the glass. True, while anything moves. */
  private draw(): boolean {
    const now = performance.now(), sheet = this.el.querySelector(".sheet") as HTMLCanvasElement, c = this.over, g = c.getContext("2d")!, dpr = devicePixelRatio || 1;
    if (c.width !== sheet.width || c.height !== sheet.height) { c.width = sheet.width; c.height = sheet.height; }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, c.width, c.height);
    const k = this.writing ? Math.min(1, (now - this.writing.since) / 1000 / WRITES) : 1; if (k >= 1) this.writing = null; this.pencil(g, k);
    const t = this.from ? Math.min(1, (now - this.since) / 1000 / SLIDES) : 1, to = this.glass; let at = to;
    if (this.from && to) { const e = t * t * (3 - 2 * t), turn = Math.atan2(Math.sin(to.a - this.from.a), Math.cos(to.a - this.from.a)); at = { px: this.from.px + (to.px - this.from.px) * e, py: this.from.py + (to.py - this.from.py) * e, r: this.from.r + (to.r - this.from.r) * e, a: this.from.a + turn * e }; if (t >= 1) { this.from = null; at = to; } }
    if (at) this.lens(g, at, Math.sin(Math.PI * t) * 5, k);
    return !!this.writing || !!this.from;
  }
  /** The notes, each place's in the room that is kept for it, with a line to its ring if they stand apart. Where they stand above it the first is the lowest, so that it is the nearest. */
  private pencil(g: CanvasRenderingContext2D, k: number): void {
    const { line, font } = this.sheet.hand; g.save(); g.font = font; g.textAlign = "left"; g.textBaseline = "alphabetic"; g.lineJoin = "round";
    for (const [id, ls] of Object.entries(this.lines)) {
      const b = this.sheet.blocks[id], at = this.sheet.geometry!.numbers[id]; if (!b || !at || !ls.length) continue;
      const tall = ls.length * line + 3, above = b.y1 <= at.py, full: LabelBox = { ...b, x1: b.x0 + Math.max(...ls.map((l) => g.measureText(l.words).width)) + 6, ...(above ? { y0: b.y1 - tall } : { y1: b.y0 + tall }) }, right = b.x1 <= at.px, shift = right ? b.x1 - full.x1 : 0, box = { ...full, x0: full.x0 + shift, x1: full.x1 + shift };
      const e = leaderEnd(at, box), d = Math.hypot(e.px - at.px, e.py - at.py); if (d > 22) { g.strokeStyle = PENCIL; g.lineWidth = 0.7; g.beginPath(); g.moveTo(at.px + ((e.px - at.px) * 13) / d, at.py + ((e.py - at.py) * 13) / d); g.lineTo(e.px, e.py); g.stroke(); }
      ls.forEach((l, i) => {
        const y = above ? b.y1 - 5 - line * i : b.y0 + line * (i + 1) - 2, w = g.measureText(l.words).width, x = right ? box.x1 - 3 - w : box.x0 + 3, is = this.writing?.place === id && this.writing.id === l.id; g.save();
        if (is) { g.beginPath(); g.rect(x - 2, y - line, (w + 4) * k, line + 5); g.clip(); }
        g.strokeStyle = PAPER; g.lineWidth = 3; g.strokeText(l.words, x, y); g.fillStyle = PENCIL; g.fillText(l.words, x, y); g.restore();
      });
    }
    g.restore();
  }
  /** The reading glass: what is under it a little nearer, the brass rim about it, and its turned handle. `high`: lifted so far off the paper as it is moved. */
  private lens(g: CanvasRenderingContext2D, at: Laid, high: number, k: number): void {
    const { px: x, py: y, r } = at, rim = Math.max(5, r * RIM);
    g.save(); g.translate(x, y); g.rotate(at.a);
    // The handle first, for the ring lies over the end of it: a brass neck, and dark wood.
    g.shadowColor = "rgba(30, 18, 6, .45)"; g.shadowBlur = 7 + high; g.shadowOffsetX = (2 + high) * (devicePixelRatio || 1); g.shadowOffsetY = (3 + high * 1.4) * (devicePixelRatio || 1);
    const end = r * HANDLE, neck = r + rim + r * 0.16, w = r * 0.115, brass = (half: number) => { const b = g.createLinearGradient(0, -half, 0, half); b.addColorStop(0, "#f3dc97"); b.addColorStop(0.35, "#c99a3f"); b.addColorStop(1, "#6b4817"); return b; };
    const wood = g.createLinearGradient(0, -w, 0, w); wood.addColorStop(0, "#8a5a35"); wood.addColorStop(0.3, "#5d3419"); wood.addColorStop(1, "#2a150a");
    g.fillStyle = wood; g.beginPath(); g.moveTo(neck, -w * 0.62); g.bezierCurveTo(neck + (end - neck) * 0.3, -w * 1.25, neck + (end - neck) * 0.55, -w * 0.72, end - w, -w * 1.02); g.quadraticCurveTo(end + w * 0.25, -w * 0.9, end + w * 0.25, 0); g.quadraticCurveTo(end + w * 0.25, w * 0.9, end - w, w * 1.02); g.bezierCurveTo(neck + (end - neck) * 0.55, w * 0.72, neck + (end - neck) * 0.3, w * 1.25, neck, w * 0.62); g.closePath(); g.fill();
    g.fillStyle = brass(w * 0.8); g.fillRect(r, -w * 0.55, neck - r, w * 1.1); g.fillRect(neck - 2, -w * 0.82, 5, w * 1.64); g.restore();
    // The ring, and its shadow on the paper, inside it as well as out.
    g.save(); g.shadowColor = "rgba(30, 18, 6, .5)"; g.shadowBlur = 8 + high; g.shadowOffsetX = (2 + high) * (devicePixelRatio || 1); g.shadowOffsetY = (3 + high * 1.4) * (devicePixelRatio || 1); g.strokeStyle = "#8a6224"; g.lineWidth = rim; g.beginPath(); g.arc(x, y, r + rim / 2, 0, 2 * Math.PI); g.stroke(); g.restore();
    g.save(); g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.clip(); g.translate(x * (1 - NEARER), y * (1 - NEARER)); g.scale(NEARER, NEARER); g.drawImage(this.through, 0, 0, this.sheet.width, this.sheet.height); this.pencil(g, k); g.restore();
    const glint = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r); glint.addColorStop(0, "rgba(255, 255, 250, .13)"); glint.addColorStop(0.55, "rgba(255, 255, 250, 0)"); glint.addColorStop(0.9, "rgba(70, 45, 15, .03)"); glint.addColorStop(1, "rgba(60, 36, 10, .20)"); g.fillStyle = glint; g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill();
    const b = g.createLinearGradient(x - r, y - r, x + r, y + r); b.addColorStop(0, "#fbeab2"); b.addColorStop(0.3, "#d2a448"); b.addColorStop(0.55, "#8f6526"); b.addColorStop(0.8, "#c89a44"); b.addColorStop(1, "#6e4a19"); g.lineWidth = rim; g.strokeStyle = b; g.beginPath(); g.arc(x, y, r + rim / 2, 0, 2 * Math.PI); g.stroke();
    g.lineWidth = 1; g.strokeStyle = "rgba(64, 40, 10, .8)"; for (const k2 of [r, r + rim]) { g.beginPath(); g.arc(x, y, k2, 0, 2 * Math.PI); g.stroke(); } g.strokeStyle = "rgba(255, 244, 205, .75)"; g.beginPath(); g.arc(x, y, r + rim * 0.38, Math.PI * 0.95, Math.PI * 1.6); g.stroke();
  }
}
