/**
 * Studying a ship through the glass, the page's half (tools/deck/src/study.ts; the user's UAT of the first command,
 * 2026-12-17): the hold in the middle of the glass, and the lines on her label.
 */
import { describe, expect, it } from "vitest";
import { CENTRE, centred, GlassHold, GRACE_S, halfKnots, HARM_S, HOLD_S, holdTimes, MARK_S, MarkInGlass, SHOW_S, studyAlpha, studyLines, StudyShown } from "../../tools/deck/src/study.ts";
import { GLASS_CLEAR } from "../../tools/deck/src/edges.ts";

const W = 1400, H = 860;

describe("what is in the middle of the glass", () => {
  const r = CENTRE * GLASS_CLEAR * H;
  const at = (dx: number, dy: number) => ({ x: W / 2 + dx, y: H / 2 + dy });

  it("is the vessel with a part of her nearest its centre, within half its clear radius", () => {
    expect(centred([{ id: "a", pts: [at(r * 0.9, 0)], range: 500 }, { id: "b", pts: [at(0, r * 0.5)], range: 500 }], W, H)?.id).toBe("b");
    expect(centred([{ id: "a", pts: [at(r * 1.1, 0)], range: 500 }], W, H)).toBe(null);
  });

  it("holds her by any part of her in the middle, her bow or her hull, not only her middle point (T129: the Vigilante at a cable)", () => {
    // At a cable she is about 9 degrees long: her middle far out of the glass's middle, her bow in it.
    const vigilante = { id: "brig", pts: [at(-6 * r, -r), at(-3 * r, 0.5 * r), at(0, r * 1.5), at(0.6 * r, 0.3 * r), at(3 * r, 2 * r)], range: 185 };
    const held = centred([vigilante], W, H);
    expect(held?.id).toBe("brig");
    // The parts of her in the middle, nearest first: what the rays of T117 look for.
    expect(held?.inside).toEqual([3]);
  });

  it("of two in the middle, the one over its centre; covering it alike, the nearer us, which hides the other", () => {
    const far = { id: "far", pts: [at(0.1 * r, 0)], range: 3000 }, near = { id: "near", pts: [at(0.6 * r, 0)], range: 300 };
    expect(centred([far, near], W, H)?.id).toBe("far");
    const over = { id: "near", pts: [at(0.15 * r, 0)], range: 300 };
    expect(centred([far, over], W, H)?.id).toBe("near");
  });
});

describe("a mark in the middle of the glass (the user, 2026-12-30: a bearing is asked for by a key, not taken of itself)", () => {
  /** The glass rests on it, or on nothing, for so long: every one found meanwhile. */
  const feed = (g: MarkInGlass, seconds: number, id: string | null, found = true) => { const out: string[] = []; for (let t = 0; t < seconds - 1e-9; t += 0.05) { const f = g.update(0.05, id === null ? null : { id, found }); if (f) out.push(f); } return out; };
  it("not known yet, is found once the glass has been held upon it, and is not offered to be measured till then (the user, 2026-12-31)", () => {
    const g = new MarkInGlass(); expect(feed(g, HOLD_S - 0.1, "spire", false)).toEqual([]); expect(g.offered).toBe(null);
    expect(feed(g, 5, "spire", false)).toEqual(["spire"]); expect(g.offered).toBe(null); expect(feed(g, 0.05, "spire")).toEqual([]); expect(g.offered).toBe("spire");
  });
  it("is not found by a glass swept along the shore, nor by looks too short of it", () => {
    const g = new MarkInGlass(); for (let k = 0; k < 5; k++) { expect(feed(g, HOLD_S * 0.6, "spire", false)).toEqual([]); expect(feed(g, GRACE_S + 0.2, null)).toEqual([]); }
    expect(feed(g, HOLD_S * 0.8, "rock", false)).toEqual([]); expect(feed(g, HOLD_S * 0.8, "mill", false)).toEqual([]);
  });
  it("known, is offered once it has rested there a moment, and not as the glass is swept across it", () => {
    const g = new MarkInGlass(); feed(g, MARK_S / 2, "spire"); expect(g.offered).toBe(null); feed(g, 2, null); expect(g.offered).toBe(null); expect(feed(g, MARK_S + 0.1, "spire")).toEqual([]); expect(g.offered).toBe("spire");
  });
  it("stays offered as she sways it out of the middle, till it is gone longer than the grace", () => {
    const g = new MarkInGlass(); feed(g, 1, "spire"); feed(g, GRACE_S - 0.1, null); expect(g.offered).toBe("spire"); feed(g, 0.3, null); expect(g.offered).toBe(null);
  });
  it("with more of it to be made out (a hull, where there were masts), is found again after a hold of its own, the glass never having left it", () => {
    const g = new MarkInGlass(); expect(feed(g, 5, "vessel", false)).toEqual(["vessel"]); feed(g, 20, "vessel"); expect(g.offered).toBe("vessel");
    expect(feed(g, HOLD_S - 0.1, "vessel", false)).toEqual([]); expect(g.offered).toBe(null); expect(feed(g, 5, "vessel", false)).toEqual(["vessel"]);
  });
  it("gives way to another at its own moment", () => {
    const g = new MarkInGlass(); feed(g, 1, "rock"); feed(g, 0.05, "mill"); expect(g.offered).toBe(null); feed(g, MARK_S + 0.1, "mill"); expect(g.offered).toBe("mill");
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

  it("at a cable asks at once: her course and speed in half a second, her harm in a second (T129)", () => {
    const h = new GlassHold();
    const run = (seconds: number) => {
      const out: string[] = [];
      for (let t = 0; t < seconds - 1e-9; t += 0.1) { const l = h.update(0.1, true, "brig", true, undefined, 185); if (l) out.push(l); }
      return out;
    };
    expect(run(0.35)).toEqual([]);
    expect(run(0.3)).toEqual(["study brig steady"]);
    expect(run(0.5)).toEqual(["study brig harm steady"]);
  });

  it("two miles off takes longer than a mile", () => {
    const h = new GlassHold();
    const out: string[] = [];
    for (let t = 0; t < HOLD_S + 0.2; t += 0.1) { const l = h.update(0.1, true, "brig", true, undefined, 2 * 1852); if (l) out.push(l); }
    expect(out).toEqual([]);
    expect(h.progress()).toBeLessThan(1);
  });

  it("starts afresh on another vessel", () => {
    const h = new GlassHold();
    feed(h, 1.5, "brig");
    expect(feed(h, 2.2, "lugger")).toEqual(["study lugger steady"]);
  });
});

describe("how long the hold takes, by her range (T129; ESTIMATE)", () => {
  it("is near at once within two cables, the old 2 s and 5 s at a mile, longer beyond, and never shorter further off", () => {
    expect(holdTimes(100)).toEqual({ hold: 0.5, harm: 1 });
    expect(holdTimes(370)).toEqual({ hold: 0.5, harm: 1 });
    expect(holdTimes(1852)).toEqual({ hold: HOLD_S, harm: HARM_S });
    expect(holdTimes(2 * 1852).hold).toBeGreaterThan(HOLD_S);
    expect(holdTimes(2 * 1852).harm).toBeGreaterThan(HARM_S);
    let last = holdTimes(0);
    for (let m = 0; m <= 20000; m += 50) {
      const t = holdTimes(m);
      expect(t.hold).toBeGreaterThanOrEqual(last.hold);
      expect(t.harm).toBeGreaterThanOrEqual(last.harm);
      expect(t.harm).toBeGreaterThan(t.hold);
      last = t;
    }
  });
});

describe("the lines on her label", () => {
  it("gives her course by the point and her speed to the half knot", () => {
    expect(halfKnots(3.4)).toBe("3½ kn");
    expect(halfKnots(0.4)).toBe("½ kn");
    expect(halfKnots(6.1)).toBe("6 kn");
    expect(studyLines({ course: 56, speedKn: 3.6, sails: "topsails", t: 0 })).toEqual(["steering NEbE, 3½ kn", "topsails"]);
    // What the captain makes of a strange sail (T133): a supposition, under her sails.
    expect(studyLines({ course: 56, speedKn: 3.6, sails: "topsails", looks: "a man-of-war, a gun-brig, by her look", t: 0 }))
      .toEqual(["steering NEbE, 3½ kn", "topsails", "a man-of-war, a gun-brig, by her look"]);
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
