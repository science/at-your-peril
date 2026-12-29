/**
 * The pickup in the week's own weather (T218): on a night blowing too hard for an open boat his officers ask first, as at
 * the landing; on the last night they say there is no other. And what was said over and over, or could not be so.
 */
import { describe, expect, it } from "vitest";
import { pickupLevel } from "../../src/cli/landing-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { createWatch, reckoningOf, stepWatch } from "../../src/crew/watch.ts";
import { lateLight } from "../../src/orders/landing-aims.ts";
import { offerSurfCounsel, whyNotAnotherNight } from "../../src/orders/surf-counsel.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { inquiryWords } from "../../src/present/text.ts";

/** A night of the pickup with this wind (kn), the sea what the land gives under its lee: too little for the surf to stop her. */
const night = (n: 6 | 9, kn: number): World => {
  const w = pickupLevel(1, n, { wind: { from: 200, kn } });
  w.sea.waveHeight = 0.8;
  return w;
};
const send = { kind: "take-off", boat: "first-cutter" } as const;

describe("a night too hard for the boat, at the pickup", () => {
  it("in a strong breeze he asks before she goes in, and to come back tomorrow is to show them two lights first", () => {
    const w = night(6, 24), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
    expect(whyNotAnotherNight(w)).toBeNull();
    expect(offerSurfCounsel(w, send)).not.toBeNull();
    expect(inquiryWords(w.officers.inquiry!, w)).toMatch(/blowing hard for an open boat.*Shall we risk it, or show them two lights and come back tomorrow\?/);
    expect(execute(s, "come back tomorrow").join("\n")).toMatch(/we'll wait for it, and I'll show them the two myself/); // their light is not due yet
    execute(s, "come back tomorrow"); // told again, he goes without
    expect(w.service!.ended).toBe("refused");
    expect(s.dayEnded).toBe(true);
  });

  it("on the last night he says so, and to refuse the risk is to wait, not to go home", () => {
    const w = night(9, 24), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
    offerSurfCounsel(w, send);
    expect(inquiryWords(w.officers.inquiry!, w)).toMatch(/last night they'll wait for us\. Shall we risk it\?/);
    expect(execute(s, "no").join("\n")).toMatch(/lie off, and see if it goes down/);
    expect(w.service!.ended).toBeUndefined();
  });

  it("in a moderate breeze he asks nothing", () => {
    expect(offerSurfCounsel(night(6, 12), send)).toBeNull();
  });
});

describe("the watch on a vessel seen again somewhere else", () => {
  it("begins his reckoning of her again, and gives no figure of a hundred knots", () => {
    const watch = createWatch(), us = { x: 0, y: 0 };
    const see = (x: number, from: number, to: number) => {
      for (let t = from; t < to; t++) { watch.inSight = [{ id: "cutter", x: x + t, y: 1000 }]; stepWatch(watch, us, 1); }
    };
    see(0, 0, 300);
    expect(reckoningOf(watch, "cutter").est.speed!).toBeLessThan(3);
    see(4000, 300, 600);
    expect(reckoningOf(watch, "cutter").est.speed!).toBeLessThan(3);
  });
});

describe("ways of saying it", () => {
  it.each(["send the boat anyway", "send her in", "send her now"])("no light seen, and the boat ordered in: '%s' sends her", (line) => {
    const w = night(6, 12), s = createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" });
    w.sky = { dark: true, moonUp: false };
    execute(s, "take off the shore party");
    expect(w.officers.inquiry?.kind).toBe("no-light");
    const said = execute(s, line).join("\n");
    expect(said).not.toMatch(/don't understand/);
    expect(w.officers.inquiry?.kind).not.toBe("no-light");
  });

  it.each(["keep going", "let's go", "go on"])("'%s' lets the clock run on", (line) => {
    const s = createSession(night(6, 12), { scenario: "pickup", seed: 1, autoPause: "normal" });
    expect(execute(s, line).join("\n")).toMatch(/^Carry on/);
  });
});

describe("their light late", () => {
  it("twenty-five minutes past the hour he would stand in closer; not while she is making for the cove", () => {
    const w = night(6, 12), from = w.t;
    expect(lateLight(w, from)).toBeNull();
    w.t = from + 1600;
    expect(lateLight(w, from)).toMatch(/\(take us closer to the land\)$/);
    execute(createSession(w, { scenario: "pickup", seed: 1, autoPause: "off" }), "make for the cove");
    expect(ours(w).order?.spec.kind).toBe("make-for");
    expect(lateLight(w, from)).toBeNull();
  });
});
