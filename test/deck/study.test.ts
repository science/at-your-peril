/**
 * Studying a ship through the glass, the page's half (tools/deck/src/study.ts; the user's UAT of the first command,
 * 2026-12-17): the hold in the middle of the glass, and the lines on her label.
 */
import { describe, expect, it } from "vitest";
import { CENTRE, centred, GlassHold, GRACE_S, halfKnots, HARM_S, HOLD_S, SHOW_S, studyAlpha, studyLines, StudyShown } from "../../tools/deck/src/study.ts";
import { GLASS_CLEAR } from "../../tools/deck/src/edges.ts";

const W = 1400, H = 860;

describe("what is in the middle of the glass", () => {
  it("is the vessel nearest its centre, within half its clear radius", () => {
    const r = CENTRE * GLASS_CLEAR * H;
    expect(centred([{ id: "a", x: W / 2 + r * 0.9, y: H / 2 }, { id: "b", x: W / 2, y: H / 2 + r * 0.5 }], W, H)).toBe("b");
    expect(centred([{ id: "a", x: W / 2 + r * 1.1, y: H / 2 }], W, H)).toBe(null);
  });
});

describe("the hold", () => {
  const feed = (h: GlassHold, seconds: number, middle: string | null, steady = true, glass = true) => {
    const out: string[] = [];
    for (let t = 0; t < seconds - 1e-9; t += 0.1) { const l = h.update(0.1, glass, middle, steady); if (l) out.push(l); }
    return out;
  };

  it("asks the game to study her after two seconds and for her harm after five, each once", () => {
    const h = new GlassHold();
    expect(feed(h, HOLD_S - 0.15, "brig")).toEqual([]);
    expect(feed(h, 0.3, "brig")).toEqual(["study brig steady"]);
    expect(feed(h, HARM_S - HOLD_S, "brig")).toEqual(["study brig harm steady"]);
    expect(feed(h, 20, "brig")).toEqual([]);
  });

  it("forgives her swaying out of the middle for under GRACE_S, as the glass rolls with the ship", () => {
    const h = new GlassHold();
    feed(h, 1.5, "brig");
    feed(h, GRACE_S - 0.15, null);
    expect(feed(h, 0.6, "brig")).toEqual(["study brig steady"]);
  });

  it("begins again when she leaves the middle or the glass comes down, and says if it was not held steady", () => {
    const h = new GlassHold();
    feed(h, 1.5, "brig");
    feed(h, GRACE_S + 0.1, null);
    expect(feed(h, 1.5, "brig", false)).toEqual([]);
    feed(h, 0.2, "brig", true, false);
    expect(feed(h, 2.2, "brig", false)).toEqual(["study brig"]);
    expect(h.progress()).toBe(1);
  });

  it("held on, asks again when her study is gone from the frame, at most once every HOLD_S (T126: the Furet's study dropped as she manoeuvred)", () => {
    const h = new GlassHold();
    const run = (seconds: number, studied: boolean) => {
      const out: string[] = [];
      for (let t = 0; t < seconds - 1e-9; t += 0.1) { const l = h.update(0.1, true, "furet", true, studied); if (l) out.push(l); }
      return out;
    };
    expect(run(HOLD_S + 0.05, false)).toEqual(["study furet steady"]);
    // The study is a moment coming back on her in the frame: not asked again in that moment.
    expect(run(0.5, false)).toEqual([]);
    // Kept, the harm is asked for at HARM_S as before.
    expect(run(HARM_S - HOLD_S, true)).toEqual(["study furet harm steady"]);
    // Dropped (she altered course): asked again HOLD_S after the last line sent, and not sooner, the harm with it.
    expect(run(HOLD_S - 0.6, false)).toEqual([]);
    expect(run(HOLD_S * 2 + 0.1, false)).toEqual(["study furet harm steady", "study furet harm steady"]);
    // Kept, nothing is sent.
    expect(run(20, true)).toEqual([]);
  });

  it("starts afresh on another vessel", () => {
    const h = new GlassHold();
    feed(h, 1.5, "brig");
    expect(feed(h, 2.2, "lugger")).toEqual(["study lugger steady"]);
  });
});

describe("the lines on her label", () => {
  it("gives her course by the point and her speed to the half knot", () => {
    expect(halfKnots(3.4)).toBe("3½ kn");
    expect(halfKnots(0.4)).toBe("½ kn");
    expect(halfKnots(6.1)).toBe("6 kn");
    expect(studyLines({ course: 56, speedKn: 3.6, sails: "topsails", t: 0 })).toEqual(["steering NEbE, 3½ kn", "topsails"]);
    expect(studyLines({ course: 0, speedKn: 0.1, sails: null, harm: "no harm to be seen", t: 0 })).toEqual(["lying still", "too far to make out her sails", "no harm to be seen"]);
  });

  it("shows them thirty seconds of real time, fading at the end", () => {
    expect(studyAlpha(0)).toBe(1);
    expect(studyAlpha(SHOW_S - 2.5)).toBeCloseTo(0.5);
    expect(studyAlpha(SHOW_S)).toBe(0);
  });
});

describe("how long a study is shown (the coordinator, 2026-12-19: a hold shows it again)", () => {
  const S = 1000; // ms in a second
  it("is shown from when it first comes, the same study kept, and a new one shown afresh", () => {
    const shown = new StudyShown();
    expect(shown.since("brig", "30:", 0)).toBe(0);
    expect(shown.since("brig", "30:", 10 * S)).toBe(0);
    expect(shown.since("brig", "90:", 40 * S)).toBe(40 * S);
  });

  it("faded, the same study is shown again when the glass is held on her once more, even with the clock stopped", () => {
    const shown = new StudyShown();
    shown.since("brig", "30:", 0);
    expect(studyAlpha((40 * S - shown.since("brig", "30:", 40 * S)!) / S)).toBe(0);
    shown.asked("brig", 40 * S);
    expect(shown.since("brig", "30:", 41 * S)).toBe(40 * S);
    expect(studyAlpha((41 * S - shown.since("brig", "30:", 41 * S)!) / S)).toBe(1);
    // Each showing is told apart, so what is drawn from it is drawn afresh.
    expect(shown.showing("brig")).toBe("30:#1");
  });

  it("forgets her when she has no study, so a hold before one comes changes nothing", () => {
    const shown = new StudyShown();
    shown.since("brig", "30:", 0);
    expect(shown.since("brig", null, 5 * S)).toBeNull();
    shown.asked("brig", 6 * S);
    expect(shown.since("brig", "60:", 8 * S)).toBe(8 * S);
    expect(shown.showing("brig")).toBe("60:#0");
  });
});
