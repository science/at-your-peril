/**
 * The graphics bench: the deck page measures how fast it draws, case by case, in the browser it
 * runs in, so a slow view can be found without trying every angle by hand. Open the page with
 * `?bench` (or `?bench=quick`, and `&only=glass,layers` for some groups); it sweeps the cases
 * below, then shows the report and sends it to the game, which keeps it as
 * `bench/deck-bench-<time>.json` (`POST /deck/bench`, src/cli/viz-server.ts).
 * `npx tsx scripts/deck-bench.ts <file> [<file>]` prints one report, or compares two.
 *
 * This module is pure: the cases, the frame statistics and the report's words. The page's side,
 * which sets each case up and times the frames, is `bench-run.ts`.
 */

/** Parts of the picture that a case can hide, to see what each costs. */
export const LAYERS = ["sea", "sky", "fog-wall", "own-ship", "own-people", "other-ships", "wakes", "marks", "smoke"] as const;
export type Layer = (typeof LAYERS)[number];

const LAYER_NAMES: Record<Layer, string> = {
  sea: "the sea", sky: "the sky", "fog-wall": "the fog wall", "own-ship": "our ship (hull, rig, sails and people)",
  "own-people": "our people", "other-ships": "the other ships", wakes: "the wakes and bow waves", marks: "the buoys and marks", smoke: "the smoke",
};

export const GROUPS = ["views", "stations", "glass", "motion", "load", "layers"] as const;
export type Group = (typeof GROUPS)[number];

/** Where the eye looks: degrees from the bow (starboard positive) or at the nearest ship; degrees up, or level on the horizon. */
export interface BenchView { yaw: number | "target"; pitch: number | "horizon"; station: number; glass: boolean }

export interface BenchCase {
  group: Group;
  name: string;
  view: BenchView;
  /** Degrees a second the eye turns while measured. */
  pan?: number;
  hide?: Layer[];
  shadows?: boolean;
  pixelRatio?: number;
  /** Puffs of smoke fired by the nearest ship (or ahead) before the case is measured. */
  smoke?: number;
}

/** Seconds each case is left to settle (textures, shaders, the glass coming up), then measured. */
export const TIMING = { normal: { settle: 1, measure: 3 }, quick: { settle: 0.5, measure: 1.5 } };

/** The cases, in order. `stations` are the places on deck by name (stations.ts); the quarterdeck's weather side is the reference. */
export function benchCases(opts: { stations: readonly string[]; only?: readonly string[]; station?: number }): BenchCase[] {
  const at = opts.station ?? 0;
  const v = (yaw: BenchView["yaw"], pitch: BenchView["pitch"] = "horizon", glass = false, station = at): BenchView => ({ yaw, pitch, station, glass });
  const target = v("target");
  const cases: BenchCase[] = [];
  const add = (group: Group, name: string, view: BenchView, more: Partial<BenchCase> = {}) => cases.push({ group, name, view, ...more });

  const round: [number, string][] = [
    [0, "ahead"], [45, "the starboard bow"], [90, "abeam to starboard"], [135, "the starboard quarter"],
    [180, "astern"], [-135, "the larboard quarter"], [-90, "abeam to larboard"], [-45, "the larboard bow"],
  ];
  for (const [yaw, name] of round) add("views", name.startsWith("the ") ? `on ${name}` : name, v(yaw));
  add("views", "toward the nearest ship", target);
  add("views", "up into the sails ahead", v(0, 35));
  add("views", "up into the sails abeam", v(90, 35));
  add("views", "up into the sails astern", v(180, 40));
  add("views", "down at the deck ahead", v(0, -30));
  add("views", "down at the deck abeam", v(90, -30));

  opts.stations.forEach((s, i) => {
    add("stations", `${s}, ahead`, v(0, "horizon", false, i));
    add("stations", `${s}, toward the nearest ship`, v("target", "horizon", false, i));
  });

  add("glass", "glass on the nearest ship", v("target", "horizon", true));
  add("glass", "glass ahead", v(0, "horizon", true));
  add("glass", "glass abeam to starboard", v(90, "horizon", true));
  add("glass", "glass astern", v(180, "horizon", true));

  add("motion", "looking round slowly (30° a second)", v(0), { pan: 30 });
  add("motion", "looking round quickly (120° a second)", v(0), { pan: 120 });
  add("motion", "glass sweeping the horizon (10° a second)", v(0, "horizon", true), { pan: 10 });

  add("load", "smoke: 20 puffs by the nearest ship", target, { smoke: 20 });
  add("load", "smoke: 60 puffs by the nearest ship", target, { smoke: 60 });

  add("layers", "baseline", target);
  for (const l of LAYERS) add("layers", `without ${LAYER_NAMES[l]}`, target, { hide: [l] });
  add("layers", "without the shadows", target, { shadows: false });
  add("layers", "at pixel ratio 1", target, { pixelRatio: 1 });
  add("layers", "at pixel ratio 0.5", target, { pixelRatio: 0.5 });
  add("layers", "everything hidden (the page's ceiling)", target, { hide: [...LAYERS], shadows: false });

  return opts.only?.length ? cases.filter((c) => opts.only!.includes(c.group)) : cases;
}

export interface FrameStats {
  frames: number;
  /** Frames a second over the case (from the mean interval). */
  fps: number;
  /** Frame intervals (ms): the median, 95th and 99th percentiles, the worst. */
  median: number;
  p95: number;
  p99: number;
  worst: number;
  /** The share of frames slower than 30 a second. */
  slow: number;
}

/** Statistics of frame intervals (ms). */
export function frameStats(intervals: readonly number[]): FrameStats {
  const n = intervals.length;
  if (!n) return { frames: 0, fps: 0, median: 0, p95: 0, p99: 0, worst: 0, slow: 0 };
  const sorted = [...intervals].sort((a, b) => a - b);
  const pc = (p: number) => sorted[Math.max(0, Math.ceil(p * n) - 1)]!;
  const mean = sorted.reduce((a, b) => a + b, 0) / n;
  return { frames: n, fps: 1000 / mean, median: pc(0.5), p95: pc(0.95), p99: pc(0.99), worst: sorted[n - 1]!, slow: sorted.filter((x) => x > 1000 / 30).length / n };
}

export interface CaseResult extends FrameStats {
  group: Group;
  name: string;
  /** Mean ms a frame in the page's own work before drawing (the scene brought up to the frame), and in the render call. */
  update: number;
  render: number;
  /** Mean ms the GPU took to draw (WebGL's timer query), or null where the browser does not offer it. */
  gpu: number | null;
  /** Draw calls and triangles in a frame (the shadow pass included). */
  calls: number;
  triangles: number;
  note?: string;
}

export interface BenchReport {
  kind: "deck-bench";
  v: 1;
  at: string;
  userAgent: string;
  gpu: string | null;
  /** Which view was measured (absent in reports before T201: the older). */
  view?: "new" | "old";
  size: { width: number; height: number; devicePixelRatio: number; pixelRatio: number };
  game: { scenario?: string; t: number; paused: boolean; rate: number; vessels: number; marks: number };
  settle: number;
  measure: number;
  /** False when stopped part way (Escape). */
  complete: boolean;
  cases: CaseResult[];
}

/** What each part of the picture costs: the baseline's median frame time less that without it, the dearest first. */
export function layerCosts(cases: readonly CaseResult[]): { name: string; ms: number; gpu: number | null }[] {
  const base = cases.find((c) => c.group === "layers" && c.name === "baseline");
  if (!base) return [];
  return cases
    .filter((c) => c.group === "layers" && c !== base)
    .map((c) => ({ name: c.name, ms: base.median - c.median, gpu: base.gpu !== null && c.gpu !== null ? base.gpu - c.gpu : null }))
    .sort((a, b) => b.ms - a.ms);
}

const ms = (x: number) => x.toFixed(1);
const big = (x: number) => (x >= 1e6 ? `${(x / 1e6).toFixed(2)} M` : x >= 1e3 ? `${(x / 1e3).toFixed(0)} k` : `${Math.round(x)}`);

/** One case in a line. */
export function caseLine(c: CaseResult): string {
  const gpu = c.gpu === null ? "" : `, GPU ${ms(c.gpu)} ms`;
  const slow = c.slow > 0 ? `, ${Math.round(c.slow * 100)}% of frames under 30 fps` : "";
  return `${c.name}: ${Math.round(c.fps)} fps (median ${ms(c.median)} ms, 95% within ${ms(c.p95)} ms, worst ${ms(c.worst)} ms${slow}); `
    + `scene ${ms(c.update)} ms, render call ${ms(c.render)} ms${gpu}; ${big(c.calls)} draw calls, ${big(c.triangles)} triangles${c.note ? ` (${c.note})` : ""}`;
}

/** The report as lines of plain text: the machine and the game, the slowest cases, each group, and what each layer costs. */
export function reportLines(r: BenchReport): string[] {
  const out: string[] = [];
  out.push(`Deck graphics bench, ${r.at}${r.complete ? "" : " (stopped part way)"}`);
  out.push(`GPU: ${r.gpu ?? "not told"}`);
  if (r.view) out.push(`View: the ${r.view === "new" ? "new" : "older"} one`);
  out.push(`Browser: ${r.userAgent}`);
  out.push(`Picture: ${r.size.width} × ${r.size.height} CSS px, device pixel ratio ${r.size.devicePixelRatio}, drawn at ${r.size.pixelRatio}`);
  out.push(`Game: ${r.game.scenario ?? "?"} at ${Math.round(r.game.t)} s, ${r.game.paused ? "paused" : `running ×${r.game.rate}`}, ${r.game.vessels} other ships and ${r.game.marks} marks in sight`);
  out.push(`Each case settled ${r.settle} s, then measured ${r.measure} s.`);
  const ceiling = r.cases.find((c) => c.name.startsWith("everything hidden"));
  if (ceiling) out.push(`Ceiling (nothing drawn): ${Math.round(ceiling.fps)} fps, which is about the display's refresh if the page is not the limit.`);
  out.push("");
  out.push("Slowest five:");
  for (const c of [...r.cases].sort((a, b) => a.fps - b.fps).slice(0, 5)) out.push(`- ${caseLine(c)}`);
  for (const g of new Set(r.cases.map((c) => c.group))) {
    out.push("");
    out.push(`${g[0]!.toUpperCase()}${g.slice(1)}:`);
    for (const c of r.cases.filter((x) => x.group === g)) out.push(`- ${caseLine(c)}`);
  }
  const costs = layerCosts(r.cases);
  const base = r.cases.find((c) => c.group === "layers" && c.name === "baseline");
  if (base && ceiling && base.median <= ceiling.median * 1.1) {
    out.push("");
    out.push("The baseline already runs at the ceiling, so frame times cannot show what each layer costs: read the GPU times if given, or run again with the frame rate uncapped (Chrome started with --disable-gpu-vsync --disable-frame-rate-limit), a bigger window, or both.");
  }
  if (costs.length) {
    out.push("");
    out.push("What each costs (the baseline's median frame time less the time without it; under 1 ms is noise):");
    for (const c of costs) out.push(`- ${c.name}: saves ${ms(c.ms)} ms a frame${c.gpu === null ? "" : ` (GPU ${ms(c.gpu)} ms)`}`);
  }
  return out;
}

/** Two runs side by side, case by case (say, before and after a change, or two machines). */
export function compareLines(a: BenchReport, b: BenchReport): string[] {
  const out = [`First: ${a.at}, ${a.gpu ?? "GPU not told"}`, `Second: ${b.at}, ${b.gpu ?? "GPU not told"}`, ""];
  const inB = new Map(b.cases.map((c) => [c.name, c]));
  for (const c of a.cases) {
    const d = inB.get(c.name);
    if (!d) { out.push(`${c.name}: ${Math.round(c.fps)} fps, not in the second run`); continue; }
    const pct = Math.round((d.fps / c.fps - 1) * 100);
    out.push(`${c.name}: ${Math.round(c.fps)} → ${Math.round(d.fps)} fps (${pct >= 0 ? "+" : ""}${pct}%)`);
  }
  const inA = new Set(a.cases.map((c) => c.name));
  for (const d of b.cases) if (!inA.has(d.name)) out.push(`${d.name}: ${Math.round(d.fps)} fps, not in the first run`);
  return out;
}
