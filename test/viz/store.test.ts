import { describe, expect, it } from "vitest";
import { createStore } from "../../tools/viz/src/store.ts";
import { snapshot, type Frame } from "../../src/inspect/frame.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { stepWorld } from "../../src/orders/world.ts";
import { frigateAtSea } from "../orders/support.ts";

/** Frames every 2 s of a frigate tacking, with events kept, as the server sends them. */
function recordTack(seconds = 120): Frame[] {
  const w = frigateAtSea({ heading: 300, speedKn: 6 });
  issueOrder(w, { kind: "tack" });
  const out: Frame[] = [];
  for (let i = 0; i < seconds * 2; i++) {
    const ev = stepWorld(w);
    if (Math.round(w.t / 0.5) % 4 === 0 || ev.length) out.push(snapshot(w, ev));
  }
  return out;
}

describe("the page's frame store", () => {
  it("follows the live head by default, and shows the latest frame", () => {
    const st = createStore();
    const frames = recordTack(60);
    st.addFrames(frames.slice(0, 10));
    expect(st.current()?.t).toBe(frames[9]!.t);
    const live = { ...frames[12]!, t: frames[12]!.t + 0.5 };
    st.setLive(live);
    expect(st.current()).toBe(live);
  });

  it("steps a frame at a time back and forth while paused", () => {
    const st = createStore();
    const frames = recordTack(60);
    st.addFrames(frames);
    st.seek(frames[5]!.t);
    st.step(1);
    expect(st.current()).toBe(frames[6]);
    st.step(-2);
    expect(st.current()).toBe(frames[4]);
    st.seek(frames.at(-1)!.t);
    st.step(1);
    expect(st.current()).toBe(frames.at(-1)); // stops at the end
    st.goLive();
    st.step(-1);
    expect(st.following).toBe(false);
    expect(st.current()).toBe(frames.at(-2));
  });

  it("scrubs back to any moment, showing the frame at or before it", () => {
    const st = createStore();
    const frames = recordTack(60);
    st.addFrames(frames);
    st.seek(10.7);
    expect(st.following).toBe(false);
    expect(st.current()!.t).toBeLessThanOrEqual(10.7);
    expect(st.current()!.t).toBeGreaterThan(8);
    st.goLive();
    expect(st.current()!.t).toBe(frames.at(-1)!.t);
  });

  it("keeps frames in order and drops repeats (a reconnect resends the history)", () => {
    const st = createStore();
    const frames = recordTack(30);
    st.addFrames(frames);
    st.addFrames(frames.slice(5));
    expect(st.history).toHaveLength(frames.length);
    expect(st.span()).toEqual({ from: frames[0]!.t, to: frames.at(-1)!.t });
  });

  it("lists the events with where she was, for flags on the track", () => {
    const st = createStore();
    st.addFrames(recordTack(120));
    const ev = st.events();
    expect(ev.length).toBeGreaterThan(2);
    expect(ev[0]).toMatchObject({ type: "ManoeuvrePhase", text: "Master: “Hands about ship!”" });
    expect(typeof ev[0]!.x).toBe("number");
  });

  it("gives the track up to the moment shown", () => {
    const st = createStore();
    const frames = recordTack(60);
    st.addFrames(frames);
    st.seek(20);
    const track = st.track();
    expect(track.at(-1)!.t).toBeLessThanOrEqual(20);
    expect(track[0]).toMatchObject({ x: frames[0]!.ships[0]!.pose.x, y: frames[0]!.ships[0]!.pose.y });
  });

  it("saves a recording and opens it again", () => {
    const st = createStore();
    st.setMeta({ scenario: "demo", seed: 3 });
    st.addFrames(recordTack(20));
    const text = st.toRecording();
    expect(text.split("\n")[0]).toMatch(/"type":"recording"/);
    const again = createStore();
    again.openRecording(text);
    expect(again.history).toEqual(st.history);
    expect(again.meta).toEqual({ scenario: "demo", seed: 3 });
    expect(again.following).toBe(false); // a recording opens at its start, ready to play
    expect(again.current()!.t).toBe(st.history[0]!.t);
  });

  it("starts afresh when the game it watches restarts", () => {
    const st = createStore();
    st.addFrames(recordTack(10));
    st.reset({ scenario: "demo", seed: 9 });
    expect(st.history).toEqual([]);
    expect(st.current()).toBeNull();
  });

  it("keeps the coast's grid from a recording's first line, and writes it back (NB13)", () => {
    const st = createStore();
    const grid = { x0: -10, y0: -10, cell: 10, cols: 2, rows: 1, depth: [-20, 10] };
    const frames = recordTack(10);
    st.openRecording([JSON.stringify({ type: "recording", v: 1, scenario: "landing", seed: 1, coastGrid: grid }), ...frames.map((f) => JSON.stringify(f))].join("\n"));
    expect(st.meta.coastGrid).toEqual(grid);
    expect(JSON.parse(st.toRecording().split("\n")[0]!).coastGrid).toEqual(grid);
    st.openRecording([JSON.stringify({ type: "recording", v: 1, scenario: "x", seed: 1 }), JSON.stringify(frames[0])].join("\n"));
    expect(st.meta.coastGrid ?? null).toBeNull();
  });
});
