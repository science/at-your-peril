/**
 * The page's frames: the kept history (from the game or a recording), the live head, and a
 * cursor for scrubbing. Pure data, no drawing, so it can be unit tested.
 */
import type { Frame, FrameEvent } from "../../../src/inspect/frame.ts";
import type { BottomError, ChartError, CoastGrid } from "../../../src/inspect/coast-grid.ts";

/** What the game is: its level and seed, and the coast's grid when it has one (NB13), from the hello or a recording's first line. */
/** A level's place named in its written orders (T93): framed when the page opens, and labelled. */
export interface Place { id: string; name: string; x: number; y: number }
export interface Meta { scenario: string | null; seed: number | null; coastGrid?: CoastGrid | null; chartErrors?: ChartError[] | null; bottomErrors?: BottomError[] | null; places?: Place[] | null }
export interface TrackPoint { t: number; x: number; y: number; speedKn: number }
export type PlacedEvent = FrameEvent & { x: number; y: number };

export interface Store {
  history: Frame[];
  live: Frame | null;
  meta: Meta;
  /** True while showing the live head; false while scrubbing or replaying. */
  following: boolean;
  cursor: number;
  addFrames(frames: Frame[]): void;
  setLive(frame: Frame): void;
  setMeta(meta: Meta): void;
  reset(meta: Meta): void;
  seek(t: number): void;
  goLive(): void;
  /** Pause and move a kept frame back (-1) or forward (+1), stopping at either end. */
  step(dir: number): void;
  current(): Frame | null;
  span(): { from: number; to: number } | null;
  events(): PlacedEvent[];
  track(): TrackPoint[];
  toRecording(): string;
  openRecording(text: string): void;
}

/** Index of the last frame with t ≤ `t` (or -1). */
function indexAt(frames: Frame[], t: number): number {
  let lo = 0, hi = frames.length - 1, ans = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid]!.t <= t) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

export function createStore(): Store {
  const st: Store = {
    history: [],
    live: null,
    meta: { scenario: null, seed: null },
    following: true,
    cursor: 0,

    addFrames(frames) {
      for (const f of frames) {
        const last = st.history.at(-1);
        if (!last || f.t > last.t) st.history.push(f);
        else {
          const i = indexAt(st.history, f.t);
          if (i >= 0 && st.history[i]!.t === f.t) continue; // already have it
          st.history.splice(i + 1, 0, f);
        }
      }
    },
    setLive(frame) { st.live = frame; },
    setMeta(meta) { st.meta = { ...meta }; },
    reset(meta) {
      st.history = [];
      st.live = null;
      st.meta = { ...meta };
      st.following = true;
      st.cursor = 0;
    },
    seek(t) { st.following = false; st.cursor = t; },
    goLive() { st.following = true; },
    step(dir) {
      const now = st.current();
      if (!now || !st.history.length) return;
      const i = Math.max(0, indexAt(st.history, now.t));
      st.seek(st.history[Math.max(0, Math.min(st.history.length - 1, i + dir))]!.t);
    },
    current() {
      if (st.following) {
        const last = st.history.at(-1) ?? null;
        return st.live && (!last || st.live.t >= last.t) ? st.live : last;
      }
      const i = indexAt(st.history, st.cursor);
      return st.history[Math.max(0, i)] ?? null;
    },
    span() {
      const a = st.history[0], b = st.live && st.live.t > (st.history.at(-1)?.t ?? -1) ? st.live : st.history.at(-1);
      return a && b ? { from: a.t, to: b.t } : null;
    },
    events() {
      return st.history.flatMap((f) => f.events.map((e) => ({ ...e, x: f.ships[0]!.pose.x, y: f.ships[0]!.pose.y })));
    },
    track() {
      const end = st.following ? Infinity : st.cursor;
      const out: TrackPoint[] = [];
      for (const f of st.history) {
        if (f.t > end) break;
        const s = f.ships[0]!;
        out.push({ t: f.t, x: s.pose.x, y: s.pose.y, speedKn: s.motion.speedKn });
      }
      return out;
    },
    toRecording() {
      const header = { type: "recording", v: st.history[0]?.v ?? 1, ...st.meta };
      return [JSON.stringify(header), ...st.history.map((f) => JSON.stringify(f))].join("\n") + "\n";
    },
    openRecording(text) {
      const lines = text.split("\n").filter((l) => l.trim());
      const header = JSON.parse(lines[0]!) as { type?: string } & Partial<Meta>;
      if (header.type !== "recording") throw new Error("Not a god-view recording");
      st.reset({ scenario: header.scenario ?? null, seed: header.seed ?? null, ...(header.places ? { places: header.places } : {}), ...(header.coastGrid ? { coastGrid: header.coastGrid } : {}), ...(header.chartErrors ? { chartErrors: header.chartErrors } : {}), ...(header.bottomErrors ? { bottomErrors: header.bottomErrors } : {}) });
      st.addFrames(lines.slice(1).map((l) => JSON.parse(l) as Frame));
      st.seek(st.history[0]?.t ?? 0);
    },
  };
  return st;
}
