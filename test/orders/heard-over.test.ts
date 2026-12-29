/**
 * What is heard over an open question (src/orders/heard.ts; decisions.md, 2026-12-29). A newcomer's night in the pilot's channel (docs/review/mission-2-night-of-the-28th.md):
 * one question left unanswered kept every other officer silent, and the exceptions had been made one at a time.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { KNOT } from "../../src/core/units.ts";
import { FINDINGS, ofKind, type FindingKind } from "../../src/orders/findings.ts";
import { againIn, givesWay, putAgain, saidOver } from "../../src/orders/heard.ts";
import { answerInquiry, closeInquiry, type Inquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { mostWithin, silentFor } from "../../scripts/silent-captain.ts";

const HOUR = 3600;
const open = (kind: FindingKind) => ({ kind }), due = (kind: FindingKind) => ({ kind, nature: ofKind(kind).nature });

describe("the rule", () => {
  it("a danger is asked over any question but another danger's, and neither of two dangers over the other", () => {
    for (const k of ["fighting-sail", "press-off", "hands-wanted", "boat-waiting", "surf-counsel", "spares-below", "course-again", "stand-in-offered"] as const) expect(givesWay(open(k), due("lee-shore")), k).toBe(true);
    expect(givesWay(open("lee-shore"), due("shoal-water"))).toBe(false); expect(givesWay(open("shoal-water"), due("lee-shore"))).toBe(false);
    expect(givesWay(open("lee-shore"), due("lee-shore"))).toBe(false);
  });
  it("the matters of the night's work that will not wait go over the rest, and give way to a danger", () => {
    for (const k of ["surf-counsel", "light-unanswered", "friends-gone", "time-to-weigh", "tide-lost", "boats-to-come", "boat-coming-back"] as const) {
      expect(givesWay(open("press-off"), due(k)), k).toBe(true); expect(givesWay(open(k), due("setting-down")), k).toBe(true);
      expect(givesWay(open("lee-shore"), due(k)), k).toBe(false);
    }
    expect(givesWay(open("tide-lost"), due("light-unanswered"))).toBe(false);
    expect(givesWay(open("press-off"), due("could-carry-more"))).toBe(false);
  });
  it("a question that can wait gives way to more", () => {
    expect(givesWay(open("lights-showing"), due("press-off"))).toBe(true); expect(givesWay(open("press-off"), due("lights-showing"))).toBe(false);
    expect(givesWay(open("prize-waiting"), due("hands-wanted"))).toBe(true); expect(givesWay(open("prize-waiting"), due("convoy-lost"))).toBe(false);
    // Unsure of his place he is in danger, and any nearer one goes before it.
    expect(givesWay(open("sound-in"), due("lee-shore"))).toBe(true); expect(givesWay(open("lee-shore"), due("sound-in"))).toBe(false);
  });
  it("no two kinds take turns for ever: if one gives way to another, that does not give way to it", () => {
    const all = Object.keys(FINDINGS) as FindingKind[];
    for (const a of all) for (const b of all) if (givesWay(open(a), due(b))) expect(givesWay(open(b), due(a)), `${a} and ${b}`).toBe(false);
  });
  it("what asks nothing is said over any question, if it is a danger, of the night's work, or for the helm", () => {
    expect(saidOver(open("lee-shore"), due("less-than-chart"))).toBe(true); expect(saidOver(open("lee-shore"), due("on-the-sand"))).toBe(true); expect(saidOver(open("lee-shore"), due("off-the-line"))).toBe(true);
    expect(saidOver(open("lee-shore"), due("tide-against"))).toBe(false); expect(saidOver(open("lights-showing"), due("tide-against"))).toBe(true);
  });
  it("put aside again and again, it is asked again later and later", () => {
    expect([1, 2, 3, 4, 9].map(againIn)).toEqual([0, 300, 600, 1200, 3600]);
  });
});

/** Among the rocks east of the cove and standing on, the master's dangers coming one after another. */
function amongTheRocks(): World {
  const w = landingLevel(1, 29), me = ours(w);
  w.t = 11.5 * HOUR; w.lanterns = [];
  Object.assign(me.ship, { x: 3016, y: 236, heading: 202, u: 2 * KNOT, v: 0 });
  Object.assign(w.reckoned!, { x: 2716, y: 236, doubt: { t: w.t, base: 700, run: 0, by: { kind: "lead" } } });
  delete w.keepOff;
  issueOrder(w, { kind: "steer", heading: 202 });
  return w;
}
const asks = (e: GameEvent, kind: string) => e.type === "Inquiry" && e.data!.kind === kind;
/** Run on until something is asked (or so many seconds). */
function untilAsked(w: World, seconds: number): GameEvent | undefined {
  for (let i = 0; i < seconds * 2; i++) { const e = stepWorld(w).find((x) => x.type === "Inquiry"); if (e) return e; }
  return undefined;
}
const tack: OrderSpec = { kind: "tack" } as OrderSpec;
const stays = (w: World, more: Partial<Inquiry> = {}): Inquiry => ({ ...ofKind("will-miss-stays"), facts: {}, proposal: { kind: "wear" } as OrderSpec, at: w.t, matter: "will-miss-stays|", orders: [tack], ...more });

describe("a danger with another's question open", () => {
  it("is asked at once, and the question, never answered, is put again when the captain has answered the danger", () => {
    const w = amongTheRocks(); w.officers.inquiry = stays(w);
    const danger = untilAsked(w, 600)!;
    expect(ofKind(danger.data!.kind as FindingKind).nature).toBe("danger"); expect(w.officers.inquiry?.kind).toBe(danger.data!.kind);
    answerInquiry(w, "no");
    const again = untilAsked(w, 5)!;
    expect(asks(again, "will-miss-stays")).toBe(true); expect(w.officers.inquiry?.orders).toEqual([tack]);
  });
  it("answered with an order of the captain's own, his orders that were in question are not put to him again", () => {
    const w = amongTheRocks(); w.officers.inquiry = stays(w); untilAsked(w, 600);
    closeInquiry(w); issueOrder(w, { kind: "steer", heading: 0 });
    expect(w.officers.aside ?? []).toEqual([]);
  });
  it("nor when his yes to the danger is an order for the helm", () => {
    const w = amongTheRocks(); w.officers.inquiry = stays(w); untilAsked(w, 600);
    const did = answerInquiry(w, "yes")!; expect(did).toBeTruthy(); issueOrder(w, did);
    for (let i = 0; i < 20; i++) for (const e of stepWorld(w)) expect(asks(e, "will-miss-stays")).toBe(false);
  });
  // Fought by a captain who answered nothing, the first lieutenant asked five times in the fight about the spare topsails (scripts/silent-captain.ts, 2026-12-29).
  it("at quarters it is put again once, and after that not till the retreat is beaten, unless it is a danger", () => {
    const w = amongTheRocks(), o = w.officers, before = { matter: "x", at: w.t - 2 * HOUR };
    const put = (aside: number, kind: FindingKind = "will-miss-stays") => { o.inquiry = null; o.aside = [{ q: stays(w, { ...ofKind(kind), ...before, aside }), at: w.t }]; return putAgain(w, undefined)?.kind; };
    expect(put(2)).toBe("will-miss-stays");
    ours(w).quarters = { since: w.t, readyAt: w.t };
    expect(put(1)).toBe("will-miss-stays"); expect(put(2)).toBeUndefined(); expect(o.aside).toHaveLength(1); expect(put(2, "sound-in")).toBe("sound-in");
    delete ours(w).quarters; expect(put(2)).toBe("will-miss-stays");
  });
  it("a question whose cause goes while it waits is not put again", () => {
    const w = amongTheRocks(); w.officers.inquiry = stays(w, { ...ofKind("boat-coming-back"), matter: "boat-coming-back|", orders: undefined, offered: undefined });
    // Its cause is not there at all: it is dropped where it stands, and nothing comes back.
    untilAsked(w, 600); answerInquiry(w, "no");
    expect(w.officers.aside ?? []).toEqual([]);
  });
});

describe("a captain who answers nothing", () => {
  it.each([
    ["the pilot's channel", () => { const w = pilotsLevel(1); delete w.channel!.planning; return w; }, 3],
    ["among the rocks", amongTheRocks, 2],
  ] as const)("in %s hears nothing repeated without end", (_name, level, hours) => {
    const w = level(), told = silentFor(w, hours * HOUR);
    expect(told.length).toBeGreaterThan(0);
    for (const x of told) { expect(mostWithin(x, HOUR / 2), x.matter).toBeLessThanOrEqual(4); expect(x.at.length, x.matter).toBeLessThanOrEqual(4 * hours); }
  }, 120_000);
});
