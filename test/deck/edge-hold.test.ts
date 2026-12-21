/**
 * Edge markers that keep still (T123, the user's UAT, 2026-12-19: "a rapid flashing/toggling of different labels as
 * they apparently swap position with each other"; tools/deck/src/edge-hold.ts). One marker for each thing whether
 * seen or last seen; slow to come and slow to go; each edge's markers in the order they came, put in order by bearing
 * at most every 5 s and only for markers more than 10 degrees apart; an edge changed only 10 degrees past the line.
 */
import { describe, expect, it } from "vitest";
import { EdgeHold, type Sighted } from "../../tools/deck/src/edge-hold.ts";
import type { Projected } from "../../tools/deck/src/edges.ts";

const W = 1400, H = 860;
/** Where a thing at `off` degrees from where the eye looks projects, looking level: behind the eye past 90 degrees. */
const proj = (off: number): Projected => Math.abs(off) > 90 ? { x: off < 0 ? 0.3 : -0.3, y: 0, z: 1.02 } : { x: off < 0 ? -2.5 : 2.5, y: 0, z: 0.99 };
/** A thing out of the picture at `off`, its words `words`. */
const out = (id: string, off: number, words = "two miles"): Sighted<string> => ({ id, off, p: proj(off), inPicture: false, x: 0, data: words });

/** Run the keeper from `from` to `to` seconds at 30 pictures a second; what `each` sights at each moment. The last answer, and every one. */
function run(k: EdgeHold<string>, from: number, to: number, each: (t: number) => Sighted<string>[]) {
  const all: ReturnType<EdgeHold<string>["update"]>[] = [];
  for (let t = from; t <= to + 1e-9; t += 1 / 30) all.push(k.update(t, each(t), W, H));
  return { last: all[all.length - 1]!, all };
}
const ids = (held: { id: string }[]) => held.map((m) => m.id).join(",");

describe("edge markers that keep still (T123)", () => {
  it("two ships whose ranges cross every second keep their places", () => {
    const k = new EdgeHold<string>();
    // Both astern on the larboard quarter, two degrees apart, and which is nearer the picture changes every second.
    const { all } = run(k, 0, 30, (t) => {
      const swap = Math.floor(t) % 2 === 0;
      return [out("brig", swap ? -120 : -122, swap ? "a mile" : "a mile and a quarter"), out("lugger", swap ? -122 : -120, swap ? "a mile and a quarter" : "a mile")];
    });
    const shown = all.filter((h) => h.length === 2).map(ids);
    expect(shown.length).toBeGreaterThan(25 * 30);
    expect(new Set(shown)).toEqual(new Set(["brig,lugger"]));
  });

  it("a sail flickering in and out of sight at 2 Hz shows one steady marker, its words changing and not its place", () => {
    const k = new EdgeHold<string>();
    // Seen and "last seen" by turns: the same id, other words.
    const { all } = run(k, 0, 20, (t) => [out("brig", -100), out("sail", -110, Math.floor(t * 4) % 2 ? "last seen a minute ago" : "four miles")]);
    const after = all.slice(2 * 30);
    expect(after.every((h) => ids(h) === "brig,sail")).toBe(true);
    expect(new Set(after.map((h) => h[1]!.edge))).toEqual(new Set(["left"]));
    expect(after.every((h) => h[1]!.opacity === 1)).toBe(true);
  });

  it("a sail going from the frame and back at 2 Hz shows one steady marker", () => {
    const k = new EdgeHold<string>();
    const { all } = run(k, 0, 20, (t) => Math.floor(t * 4) % 2 ? [out("brig", -100)] : [out("brig", -100), out("sail", -110)]);
    const after = all.slice(2 * 30);
    expect(after.every((h) => ids(h) === "brig,sail" && h.every((m) => m.opacity === 1))).toBe(true);
  });

  it("a ship crossing astern changes edge once, though her bearing wavers about the line", () => {
    const k = new EdgeHold<string>();
    // From 150 on the larboard side round through dead astern to 150 on the starboard, wavering 4 degrees as she goes.
    const { all } = run(k, 0, 60, (t) => {
      const b = -150 - t + 4 * Math.sin(t * 6); // −150 to −210, i.e. round to 150 on the starboard side
      return [out("brig", ((b % 360) + 540) % 360 - 180)];
    });
    const edges = all.filter((h) => h.length).map((h) => h[0]!.edge);
    const changes = edges.filter((e, i) => i > 0 && e !== edges[i - 1]).length;
    expect(edges[0]).toBe("left");
    expect(edges[edges.length - 1]).toBe("right");
    expect(changes).toBe(1);
  });

  it("comes only once its thing has been out of the picture a second; in the picture it is not drawn, but keeps its place a while", () => {
    const k = new EdgeHold<string>();
    expect(k.update(0, [out("brig", -100)], W, H)).toEqual([]);
    expect(k.update(0.9, [out("brig", -100)], W, H)).toEqual([]);
    expect(ids(k.update(1.0, [out("brig", -100)], W, H))).toBe("brig");
    expect(k.update(1.1, [{ ...out("brig", -10), inPicture: true }], W, H)).toEqual([]);
    // Back out of the picture within LINGER_S, her marker is there at once, in its place.
    expect(ids(k.update(1.5, [out("lugger", -150), out("brig", -100)], W, H))).toBe("brig");
    // In the picture longer than that, she is forgotten, and comes a second after she leaves it again.
    run(k, 1.6, 7, () => [{ ...out("brig", -10), inPicture: true }]);
    expect(k.update(7.1, [out("brig", -100)], W, H)).toEqual([]);
    expect(ids(k.update(8.2, [out("brig", -100)], W, H))).toBe("brig");
  });

  it("gone from the frame, it stays five seconds as last known, then fades, then goes", () => {
    const k = new EdgeHold<string>();
    run(k, 0, 3, () => [out("brig", -100, "four miles")]);
    const gone = run(k, 3.05, 8, () => []);
    expect(gone.all.every((h) => ids(h) === "brig" && h[0]!.data === "four miles" && h[0]!.opacity === 1)).toBe(true);
    const fading = k.update(8.5, [], W, H);
    expect(fading[0]!.opacity).toBeGreaterThan(0);
    expect(fading[0]!.opacity).toBeLessThan(1);
    expect(k.update(9.2, [], W, H)).toEqual([]);
  });

  it("a new marker goes to the end of its edge, though nearer the picture", () => {
    const k = new EdgeHold<string>();
    run(k, 0, 2, () => [out("brig", -150)]);
    const { last } = run(k, 2, 4, () => [out("brig", -150), out("lugger", -95)]);
    expect(ids(last)).toBe("brig,lugger");
  });

  it("put in order by bearing, nearest the picture first, at most every five seconds, and not for markers within ten degrees", () => {
    const k = new EdgeHold<string>();
    run(k, 0, 1.5, () => [out("brig", -160), out("lugger", -155)]);
    // The lugger came after the brig; and the cutter after both, much nearer the picture.
    const before = run(k, 1.5, 3, () => [out("brig", -160), out("lugger", -155), out("cutter", -100)]);
    expect(ids(before.last)).toBe("brig,lugger,cutter");
    const after = run(k, 3, 12, () => [out("brig", -160), out("lugger", -155), out("cutter", -100)]);
    // The cutter goes ahead of both, more than ten degrees nearer; the brig and the lugger, five apart, keep their order.
    expect(ids(after.last)).toBe("cutter,brig,lugger");
    // And not sooner than five seconds after the last putting in order (the first marker shown at 1 s).
    const first = after.all.findIndex((h) => ids(h) === "cutter,brig,lugger");
    expect(3 + first / 30).toBeGreaterThanOrEqual(1 + 5 - 1e-6);
  });

  it("markers on the two edges each keep their own order, left first", () => {
    const k = new EdgeHold<string>();
    const { last } = run(k, 0, 3, () => [out("brig", 120), out("lugger", -120), out("cutter", 140)]);
    expect(last.map((m) => `${m.id}:${m.edge}`).join(",")).toBe("lugger:left,brig:right,cutter:right");
  });
});

describe("a marker's words held (T157, the user's UAT, 2026-12-21: 'the text keeps changing')", () => {
  /** How many times each marker's words changed within `within` seconds of their last change. */
  const quickChanges = (all: ReturnType<EdgeHold<string>["update"]>[], within: number) => {
    const last = new Map<string, { words: string; at: number }>();
    let quick = 0;
    all.forEach((held, i) => {
      const t = i / 30;
      for (const m of held) {
        const was = last.get(m.id);
        if (was && was.words !== m.data) { if (t - was.at < within - 1e-6) quick++; last.set(m.id, { words: m.data, at: t }); }
        else if (!was) last.set(m.id, { words: m.data, at: t });
      }
    });
    return quick;
  };

  it("a stranger seen and lost at 2 Hz for a minute: one marker, its words changing at most once in any 5 s", () => {
    const k = new EdgeHold<string>();
    const { all } = run(k, 0, 60, (t) => [out("brig", -120, Math.floor(t * 2) % 2 ? "two miles" : "last seen just now")]);
    expect(new Set(all.filter((h) => h.length).map(ids))).toEqual(new Set(["brig"]));
    expect(quickChanges(all, 5)).toBe(0);
  });

  it("one stranger coming and going does not change a second's words faster", () => {
    const k = new EdgeHold<string>();
    const { all } = run(k, 0, 60, (t) => [
      ...(Math.floor(t * 2) % 2 ? [out("lugger", -100, "a mile")] : []),
      out("brig", -140, Math.floor(t * 2) % 2 ? "the nearer strange sail on the larboard quarter" : "the strange sail on the larboard quarter"),
    ]);
    expect(quickChanges(all, 5)).toBe(0);
  });

  it("a stage gained or her name read changes the words at once", () => {
    const k = new EdgeHold<string>();
    const at = (t: number, words: string, stage: string): Sighted<string>[] => [{ ...out("brig", -120, words), stage }];
    run(k, 0, 3, () => at(0, "the strange sail", "sail"));
    const held = k.update(3.1, at(3.1, "the brig", "brig"), W, H);
    expect(held[0]!.data).toBe("the brig");
    const again = k.update(3.2, at(3.2, "the brig on the beam", "brig"), W, H);
    expect(again[0]!.data).toBe("the brig");
  });
});
