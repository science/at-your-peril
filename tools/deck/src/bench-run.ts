/**
 * The graphics bench's page side (bench.ts has the cases and the report): sets each case up, lets
 * it settle, then times every frame of it. A frame's interval is from one animation frame to the
 * next; within it the page's own work (the scene brought up to the game's frame) and the render
 * call are timed apart, and the GPU's time is asked of WebGL's timer query where the browser
 * offers it. A layer hidden by a case is hidden only for the render call and put back after, so
 * nothing the page keeps is changed. The eye, the glass, the shadows and the resolution are put
 * back as they were when the bench ends.
 */
import type * as THREE from "three";
import { benchCases, frameStats, TIMING, type BenchCase, type BenchReport, type CaseResult, type Layer } from "./bench.ts";

export interface BenchHost {
  look: { yaw: number; pitch: number; glass: boolean; station: number };
  stations: readonly string[];
  /** The nearest ship's bearing from the bow (degrees, starboard positive), or null with none in sight. */
  targetBearing(): number | null;
  /** The pitch (degrees) that puts the horizon level in the middle of the glass. */
  horizon(): number;
  layer(l: Layer): THREE.Object3D[];
  shadows(): boolean;
  setShadows(on: boolean): void;
  pixelRatio(): number;
  setPixelRatio(r: number): void;
  setGlass(on: boolean): void;
  /** Fire puffs of smoke about the nearest ship (or ahead), and clear them all. */
  smoke(n: number): void;
  clearSmoke(): void;
  /** Draw calls and triangles in the last render. */
  info(): { calls: number; triangles: number };
  gl: WebGLRenderingContext | WebGL2RenderingContext;
  game(): BenchReport["game"];
  gpuName(): string | null;
  /** Which view is drawn (T201). */
  view?: "new" | "old";
  size(): { width: number; height: number; devicePixelRatio: number };
}

export interface BenchOptions {
  quick?: boolean;
  /** Only these groups (bench.ts, GROUPS). */
  only?: string[];
  /** Only the cases of these names (for the browser test). */
  names?: string[];
  settle?: number;
  measure?: number;
}

/** Extra seconds the first case settles. */
const WARM_UP = 3;

interface Taken { intervals: number[]; update: number[]; render: number[]; gpu: number[]; calls: number[]; triangles: number[]; note?: string }

/** Timer queries: the GPU's time for the render calls, read back a few frames later. */
interface TimerExt { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

export class BenchRun {
  readonly cases: BenchCase[];
  readonly settle: number;
  readonly measure: number;
  readonly done: Promise<BenchReport>;
  private finish!: (r: BenchReport) => void;
  private readonly taken: Taken[];
  private i = -1;
  private caseAt = 0;
  private lastFrame = 0;
  private hidden: [THREE.Object3D, boolean][] = [];
  private stopped = false;
  private ended = false;
  private draining = 0;
  private readonly before: { look: BenchHost["look"]; shadows: boolean; pixelRatio: number };
  private readonly gl2: WebGL2RenderingContext | null;
  private readonly timer: TimerExt | null;
  private active: { q: WebGLQuery; i: number } | null = null;
  private pending: { q: WebGLQuery; i: number }[] = [];
  private smoked = false;

  constructor(private readonly host: BenchHost, opts: BenchOptions, private readonly progress: (line: string) => void) {
    let cases = benchCases({ stations: host.stations, only: opts.only, station: host.look.station });
    if (opts.names?.length) cases = cases.filter((c) => opts.names!.includes(c.name));
    this.cases = cases;
    const t = opts.quick ? TIMING.quick : TIMING.normal;
    this.settle = opts.settle ?? t.settle;
    this.measure = opts.measure ?? t.measure;
    this.taken = cases.map(() => ({ intervals: [], update: [], render: [], gpu: [], calls: [], triangles: [] }));
    this.before = { look: { ...host.look }, shadows: host.shadows(), pixelRatio: host.pixelRatio() };
    this.gl2 = typeof WebGL2RenderingContext !== "undefined" && host.gl instanceof WebGL2RenderingContext ? host.gl : null;
    this.timer = this.gl2 ? (this.gl2.getExtension("EXT_disjoint_timer_query_webgl2") as TimerExt | null) : null;
    this.done = new Promise((resolve) => { this.finish = resolve; });
  }

  get running(): boolean { return !this.ended; }

  /** Stop part way: the report has the cases measured so far. */
  stop(): void { this.stopped = true; }

  /** At the start of an animation frame (`now`, ms), before the scene is brought up to the game's frame. */
  frame(now: number): void {
    if (this.ended) return;
    this.readTimers();
    if (this.draining) {
      // All measured: a few frames more for the GPU's last answers, then the report.
      if (--this.draining === 0 || !this.pending.length) this.end();
      return;
    }
    if (this.stopped || this.i < 0 || now - this.caseAt > (this.settling + this.measure) * 1000) {
      if (this.stopped || this.i + 1 >= this.cases.length) { this.restore(); this.draining = 30; return; }
      this.start(this.i + 1, now);
    }
    const c = this.cases[this.i]!;
    this.aim(c, now);
    if (this.measuring(now) && this.lastFrame >= this.caseAt + this.settling * 1000) this.taken[this.i]!.intervals.push(now - this.lastFrame);
    this.lastFrame = now;
  }

  /** Just before the render call: hide what the case hides, and start the GPU's timer. */
  beforeRender(): void {
    if (this.ended || this.draining || this.i < 0) return;
    for (const l of this.cases[this.i]!.hide ?? []) for (const o of this.host.layer(l)) { this.hidden.push([o, o.visible]); o.visible = false; }
    if (this.timer && this.gl2 && !this.active && this.measuring(this.lastFrame)) {
      const q = this.gl2.createQuery();
      if (q) { this.gl2.beginQuery(this.timer.TIME_ELAPSED_EXT, q); this.active = { q, i: this.i }; }
    }
  }

  /** Just after it: put back what was hidden, and keep the frame's times (ms: frame start, render start, render end). */
  afterRender(start: number, renderAt: number, end: number): void {
    for (const [o, v] of this.hidden) o.visible = v;
    this.hidden = [];
    if (this.active && this.timer && this.gl2) { this.gl2.endQuery(this.timer.TIME_ELAPSED_EXT); this.pending.push(this.active); this.active = null; }
    if (this.ended || this.draining || this.i < 0 || !this.measuring(start)) return;
    const t = this.taken[this.i]!, info = this.host.info();
    t.update.push(renderAt - start);
    t.render.push(end - renderAt);
    t.calls.push(info.calls);
    t.triangles.push(info.triangles);
  }

  /** Seconds the case now running settles: the first a few more, while the shaders compile and the textures go to the GPU. */
  private get settling(): number { return this.settle + (this.i === 0 ? WARM_UP : 0); }

  private measuring(now: number): boolean { return now - this.caseAt >= this.settling * 1000; }

  private start(i: number, now: number): void {
    if (this.smoked) { this.host.clearSmoke(); this.smoked = false; }
    this.i = i;
    this.caseAt = now;
    const c = this.cases[i]!;
    this.progress(`Graphics bench, ${i + 1} of ${this.cases.length}: ${c.name}. Esc to stop.`);
    this.host.setShadows(c.shadows ?? this.before.shadows);
    const ratio = c.pixelRatio ?? this.before.pixelRatio;
    if (c.pixelRatio !== undefined && c.pixelRatio === this.before.pixelRatio) this.taken[i]!.note = "the page already draws at this ratio";
    if (this.host.pixelRatio() !== ratio) this.host.setPixelRatio(ratio);
    this.host.look.station = c.view.station;
    if (this.host.look.glass !== c.view.glass) { this.host.look.glass = c.view.glass; this.host.setGlass(c.view.glass); }
    if (c.smoke) { this.host.clearSmoke(); this.host.smoke(c.smoke); this.smoked = true; }
  }

  /** Point the eye for the case, every frame: on the nearest ship as she moves, or turning for a pan. */
  private aim(c: BenchCase, now: number): void {
    const look = this.host.look;
    let yaw: number;
    if (c.view.yaw === "target") {
      const b = this.host.targetBearing();
      if (b === null) this.taken[this.i]!.note = "no ship in sight: looked ahead";
      yaw = b ?? 0;
    } else yaw = c.view.yaw;
    if (c.pan) yaw += (c.pan * (now - this.caseAt)) / 1000;
    look.yaw = ((yaw + 540) % 360) - 180;
    look.pitch = c.view.pitch === "horizon" ? (c.view.glass ? this.host.horizon() : -2) : c.view.pitch;
  }

  private readTimers(): void {
    const gl = this.gl2, ext = this.timer;
    if (!gl || !ext || !this.pending.length) return;
    const disjoint = gl.getParameter(ext.GPU_DISJOINT_EXT) as boolean;
    this.pending = this.pending.filter(({ q, i }) => {
      if (!gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) return true;
      if (!disjoint) this.taken[i]!.gpu.push((gl.getQueryParameter(q, gl.QUERY_RESULT) as number) / 1e6);
      gl.deleteQuery(q);
      return false;
    });
  }

  private restore(): void {
    if (this.smoked) { this.host.clearSmoke(); this.smoked = false; }
    this.host.setShadows(this.before.shadows);
    if (this.host.pixelRatio() !== this.before.pixelRatio) this.host.setPixelRatio(this.before.pixelRatio);
    const glass = this.host.look.glass;
    Object.assign(this.host.look, this.before.look);
    if (glass !== this.before.look.glass) this.host.setGlass(this.before.look.glass);
  }

  private end(): void {
    this.ended = true;
    const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
    const cases: CaseResult[] = [];
    this.cases.forEach((c, i) => {
      const t = this.taken[i]!;
      if (!t.intervals.length) return;
      cases.push({
        group: c.group, name: c.name, ...frameStats(t.intervals),
        update: mean(t.update), render: mean(t.render), gpu: t.gpu.length ? mean(t.gpu) : null,
        calls: Math.round(mean(t.calls)), triangles: Math.round(mean(t.triangles)), ...(t.note ? { note: t.note } : {}),
      });
    });
    const complete = !this.stopped;
    this.progress("");
    this.finish({
      kind: "deck-bench", v: 1, at: new Date().toISOString(), userAgent: navigator.userAgent, gpu: this.host.gpuName(), ...(this.host.view ? { view: this.host.view } : {}),
      size: { ...this.host.size(), pixelRatio: this.before.pixelRatio }, game: this.host.game(),
      settle: this.settle, measure: this.measure, complete, cases,
    });
  }
}
