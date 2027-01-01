import { describe, expect, it } from "vitest";
import { issueOrder } from "../../src/orders/orders.ts";
import { scheduleWindChange } from "../../src/weather/wind.ts";
import { knots } from "../../src/core/units.ts";
import { answerInquiry, GRACE, REASK, speakFreely, type Finding, type FindingKind } from "../../src/orders/officers.ts";
import { DT, type World, ours } from "../../src/orders/world.ts";
import { isSet } from "../../src/ship/ship.ts";
import { inquiryWords } from "../../src/present/text.ts";
import { frigateAtSea, sail } from "./support.ts";

const finding = (w: World, kind: FindingKind): Finding | undefined => w.officers.findings.find((f) => f.kind === kind);

/** Running before a moderate breeze (force 4, from the north) under all sail, studding sails out. */
const running = (preset = "all sail") => frigateAtSea({ preset, heading: 180, windKn: 13, speedKn: 7 });

describe("officers who notice: findings and their clocks", () => {
  it("notices nothing while the sail suits: running under all sail in a moderate breeze", () => {
    const w = running();
    sail(w, 120);
    expect(w.officers.findings).toEqual([]);
  });

  it("the master notices studding sails left set with the wind brought on the beam, and waits two minutes from the course change", () => {
    const w = running();
    sail(w, 60);
    issueOrder(w, { kind: "steer", heading: 90 });
    const changed = w.t;
    sail(w, 90);
    const f = finding(w, "studding-forward-of-beam");
    expect(f).toMatchObject({ role: "master", nature: "harm", proposal: { kind: "make-sail", preset: "all plain sail" } });
    expect(GRACE.harm).toBe(120);
    // Seen once she is round and the apparent wind has drawn forward (the gusts smoothed out).
    expect(f!.since).toBeGreaterThan(changed);
    expect(f!.dueAt).toBe(f!.since + GRACE.harm);
  });

  it("the clock restarts on a course change of two points, not on one", () => {
    const w = running();
    sail(w, 60);
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 90);
    const due = finding(w, "studding-forward-of-beam")!.dueAt;
    issueOrder(w, { kind: "steer", heading: 101.25 }); // a point: the same situation
    sail(w, 5);
    expect(finding(w, "studding-forward-of-beam")!.dueAt).toBe(due);
    issueOrder(w, { kind: "steer", heading: 112.5 }); // two points from the course he last saw her on
    const changed = w.t;
    sail(w, 5);
    expect(finding(w, "studding-forward-of-beam")!.dueAt).toBe(changed + DT + GRACE.harm); // seen at the next step
  });

  it("the clock holds through the gusts", () => {
    const w = running();
    sail(w, 60);
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 90);
    const due = finding(w, "studding-forward-of-beam")!.dueAt;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < 240; i++) {
      sail(w, 0.5);
      lo = Math.min(lo, ours(w).tel!.tws);
      hi = Math.max(hi, ours(w).tel!.tws);
      expect(finding(w, "studding-forward-of-beam")?.dueAt).toBe(due);
    }
    expect(hi - lo).toBeGreaterThan(0.5); // m/s: the wind did gust
  });

  it("the master notices she is headed: a course inside the closest she will lie", () => {
    const w = frigateAtSea({ heading: 90, windKn: 13 });
    sail(w, 30);
    issueOrder(w, { kind: "steer", heading: 90, distanceNm: 5 }); // a run, so the order stands while she is headed
    sail(w, 1);
    w.wind.meanDir = 60; // the wind heads her: 30° off it, on the larboard bow (a course ordered so would be no heading, under-way.md, U3)
    const changed = w.t;
    sail(w, 30);
    const f = finding(w, "headed");
    expect(f).toMatchObject({ role: "master", nature: "harm", proposal: { kind: "full-and-by", tack: "larboard" } });
    expect(f!.dueAt).toBe(changed + DT + GRACE.harm); // he sees the new order at the next step
  });

  it("no clock runs while a sail order is in hand; it starts when the sail is set", () => {
    const w = frigateAtSea({ heading: 90, windKn: 13 });
    sail(w, 30);
    issueOrder(w, { kind: "steer", heading: 90, distanceNm: 5 }); // a run, so the order stands while she is headed
    sail(w, 1);
    w.wind.meanDir = 60; // headed
    sail(w, 30);
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    let set: number | null = null;
    for (let i = 0; i < 2400 && set === null; i++) {
      const events = sail(w, 0.5);
      if (events.some((e) => e.type === "SailPlanSet")) set = w.t;
      else expect(finding(w, "headed")!.dueAt).toBeGreaterThanOrEqual(w.t + GRACE.harm);
    }
    expect(set).not.toBeNull();
    sail(w, 1);
    expect(finding(w, "headed")!.dueAt).toBeCloseTo(set! + GRACE.harm, 5);
  });

  it("the master notices she could carry more: bearing away onto a run under plain sail", () => {
    const w = running("plain sail");
    sail(w, 30);
    const f = finding(w, "could-carry-more");
    expect(f).toMatchObject({ role: "master", nature: "opportunity", proposal: { kind: "make-sail", preset: "all sail" } });
    expect(GRACE.opportunity).toBe(300);
  });

  it("filled away from lying hove to with her courses left in their gear, the master asks to set them again, once for the order (the player's fifty minutes under eight sails, 2027-01-01)", () => {
    const w = frigateAtSea({ preset: "all plain sail", heading: 90, windFrom: 0, windKn: 11, speedKn: 5 });
    issueOrder(w, { kind: "heave-to" });
    sail(w, 600);
    expect(finding(w, "could-carry-more")).toBeUndefined();
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 120);
    expect(isSet(ours(w).ship.sails["main-course"]!)).toBe(false);
    const f = finding(w, "could-carry-more")!;
    expect(f).toMatchObject({ role: "master", facts: { hauled: "yes" }, proposal: { kind: "make-sail", preset: "all plain sail" } });
    expect(inquiryWords({ kind: f.kind, role: f.role, facts: f.facts } as never, w)).toMatch(/Her courses have hung in their gear since she was hove to, sir, and she'd bear them\. Shall I set them again\?/);
    issueOrder(w, f.proposal!);
    sail(w, 300);
    expect(isSet(ours(w).ship.sails["main-course"]!)).toBe(true);
  });

  it("a sail plan the captain ordered under the same conditions is his choice, until the course or wind changes", () => {
    const w = running("plain sail");
    sail(w, 30);
    issueOrder(w, { kind: "make-sail", preset: "all plain sail" });
    sail(w, 600, (types) => types.includes("SailPlanSet"));
    sail(w, 30);
    expect(finding(w, "could-carry-more")).toBeUndefined();
    issueOrder(w, { kind: "steer", heading: 202.5 }); // two points: a new situation
    sail(w, 30);
    expect(finding(w, "could-carry-more")).toBeDefined();
  });

  it("the master notices she is pressed hard: studding sails out on a broad reach in a strong breeze, more than she will bear at the top of it", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 135, windFrom: 0, windKn: 24, speedKn: 11 });
    sail(w, 120);
    const f = finding(w, "pressed-hard");
    expect(f).toMatchObject({ role: "master", nature: "strain" });
    expect(f!.proposal).toMatchObject({ kind: "make-sail" });
    expect(f!.proposal).not.toMatchObject({ preset: "all sail" });
    expect(GRACE.strain).toBe(60);
  });

  it("does nothing in a copy of the world sailed for par", () => {
    const w = running();
    w.officers.enabled = false;
    issueOrder(w, { kind: "steer", heading: 90 });
    sail(w, 120);
    expect(w.officers.findings).toEqual([]);
  });
});

const inquiries = (events: { type: string; data?: Record<string, unknown> }[]) => events.filter((e) => e.type === "Inquiry");

/** Running under all sail, then brought to a beam reach: the master will ask about the studding sails. */
function studdingOnTheBeam() {
  const w = running();
  sail(w, 60);
  issueOrder(w, { kind: "steer", heading: 90 });
  return w;
}

describe("officers who notice: the inquiry", () => {
  it("the master asks once the grace period has run, and the clock stops for the captain", () => {
    const w = studdingOnTheBeam();
    sail(w, 90);
    const due = finding(w, "studding-forward-of-beam")!.dueAt;
    const events = sail(w, 300, (types) => types.includes("Inquiry"));
    const [e] = inquiries(events);
    expect(e).toMatchObject({ t: due, significance: 2, data: { kind: "studding-forward-of-beam", role: "master", proposal: { kind: "make-sail", preset: "all plain sail" } } });
    expect(w.officers.inquiry).toMatchObject({ kind: "studding-forward-of-beam" });
  });

  it("yes: he is given his proposal to carry out, and the question is closed", () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    expect(answerInquiry(w, true)).toEqual({ kind: "make-sail", preset: "all plain sail" });
    expect(w.officers.inquiry).toBeNull();
  });

  it("no: he does not ask again before the cooldown for its kind of matter runs out", () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    const askedAt = w.t;
    expect(answerInquiry(w, false)).toBeNull();
    expect(w.officers.inquiry).toBeNull();
    expect(inquiries(sail(w, REASK.harm.after - 10))).toEqual([]);
    expect(finding(w, "studding-forward-of-beam")).toBeDefined(); // still true, and still noticed
    const asked = inquiries(sail(w, 60, (types) => types.includes("Inquiry")));
    expect(asked).toHaveLength(1);
    expect(asked[0]!.data!.kind).toBe("studding-forward-of-beam");
    expect((asked[0] as unknown as { t: number }).t).toBeCloseTo(askedAt + REASK.harm.after, 0);
  });

  it("a wind shift the officer of the watch reports (a point or more) is not a new situation until it reaches two points", () => {
    const w = studdingOnTheBeam();
    w.wind.params = { ...w.wind.params, veerSd: 0 }; // the shifts below and no wandering: a point and a half holds
    sail(w, 120);
    scheduleWindChange(w.wind, { at: w.t, over: 60, toDir: 343.125, toSpeed: w.wind.meanSpeed });
    const before = w.officers.conditionsAt;
    const shifted = sail(w, 420); // a point, told when it has held five minutes (T89)
    expect(shifted.some((e) => e.type === "WindShift")).toBe(true);
    expect(w.officers.conditionsAt).toBe(before);
    scheduleWindChange(w.wind, { at: w.t, over: 60, toDir: 326.25, toSpeed: w.wind.meanSpeed });
    sail(w, 200);
    expect(w.officers.conditionsAt).toBeGreaterThan(before);
  });

  it("withdraws the question when what prompted it is no longer so", () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    issueOrder(w, { kind: "steer", heading: 180 }); // back before the wind: the studding sails draw again
    sail(w, 5);
    expect(w.officers.inquiry).toBeNull();
  });

  it("asks one thing at a time", () => {
    const w = frigateAtSea({ preset: "all sail", heading: 90, windKn: 13 });
    issueOrder(w, { kind: "steer", heading: 90, distanceNm: 5 }); // a run, so the order stands while she is headed
    sail(w, 1);
    w.wind.meanDir = 60; // headed, and studding sails forward of the beam
    const events = sail(w, 400, (types) => types.includes("Inquiry"));
    expect(inquiries(events)).toHaveLength(1);
    const more = inquiries(sail(w, 300));
    expect(more).toEqual([]); // the second waits until the first is answered
  });
});

describe("officers who notice: raising a matter again", () => {
  /** Ask, and say no to each question, for `seconds`; the times of each question about `kind`. */
  const sayNo = (w: World, seconds: number, kind: FindingKind, each?: (t: number) => void) => {
    const at: number[] = [];
    for (const end = w.t + seconds; w.t < end;) {
      each?.(w.t);
      for (const e of sail(w, 0.5)) if (e.type === "Inquiry" && e.data?.kind === kind) at.push(e.t);
      if (w.officers.inquiry) answerInquiry(w, false);
    }
    return at;
  };

  it("the cooldown doubles with each no, up to its cap", () => {
    const w = studdingOnTheBeam();
    const at = sayNo(w, 300 + 600 + 1200 + 1800 + 1800 + 60, "studding-forward-of-beam");
    const gaps = at.slice(1).map((t, i) => Math.round(t - at[i]!));
    expect(REASK.harm).toMatchObject({ after: 600, factor: 2, cap: 1800 });
    expect(gaps).toEqual([600, 1200, 1800, 1800]);
  });

  it("a course changed and changed back does not undo the captain's no", () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    answerInquiry(w, false);
    issueOrder(w, { kind: "steer", heading: 112.5 }); // two points off the wind
    sail(w, 60);
    issueOrder(w, { kind: "steer", heading: 90 }); // and back
    expect(inquiries(sail(w, 400))).toEqual([]);
  });

  it("a matter gone long enough is forgotten: when it comes back he asks after the usual grace", () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    answerInquiry(w, false);
    issueOrder(w, { kind: "steer", heading: 180 }); // before the wind: the studding sails draw again
    sail(w, REASK.harm.forget + 60);
    expect(w.officers.memory).toEqual({});
    issueOrder(w, { kind: "steer", heading: 90 });
    const asked = inquiries(sail(w, 400, (types) => types.includes("Inquiry")));
    expect(asked.map((e) => e.data!.kind)).toEqual(["studding-forward-of-beam"]);
  });

  it("yes: the matter is closed, given a minute for the order to take effect, and if it comes back it is a new one", () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    answerInquiry(w, true);
    const records = Object.values(w.officers.memory);
    expect(records).toHaveLength(1);
    expect(records[0]).toMatchObject({ accepted: true, at: w.t });
  });

  it("a different proposal is a different matter: a no to one sail plan does not silence another", () => {
    const w = running("plain sail"); // she could carry more before the wind
    const first = sayNo(w, 600, "could-carry-more");
    expect(first).toHaveLength(1);
    const keys = Object.keys(w.officers.memory);
    expect(keys).toHaveLength(1);
    expect(keys[0]).toMatch(/^could-carry-more\|all sail\|/); // the plan proposed, then the force and the orders (T89)
  });

  it("T89: more sail, told no, is not offered again while things stand (the landing's UAT: all night)", () => {
    const w = running("plain sail");
    expect(sayNo(w, 3 * 3600, "could-carry-more")).toHaveLength(1);
  });

  it("T89: more sail, told no, is offered again when the wind falls a force", () => {
    const w = running("plain sail");
    expect(sayNo(w, 900, "could-carry-more")).toHaveLength(1);
    scheduleWindChange(w.wind, { at: w.t, over: 60, toSpeed: knots(9) }); // force 4 to force 3
    expect(sayNo(w, 1200, "could-carry-more")).toHaveLength(1);
  });

  it("T89: more sail, told no, is offered again when the captain gives another order", () => {
    const w = running("plain sail");
    expect(sayNo(w, 900, "could-carry-more")).toHaveLength(1);
    issueOrder(w, { kind: "steer", heading: 191.25 }); // a point: the same situation, but his order
    expect(sayNo(w, 1200, "could-carry-more")).toHaveLength(1);
  });

  // 21's play of the pickup night (seed 3; the coordinator's word, 2026-12-18): "She'll bear more sail than this" at 19:05,
  // declined, and again at 19:55 after a change of course.
  it("darkened, standing in to be unseen, the master does not press for more sail", () => {
    const w = running("plain sail");
    ours(w).lights = "darkened";
    sail(w, 600);
    expect(finding(w, "could-carry-more")).toBeUndefined();
  });

  it("at night, more sail told no stands for the night: another order of the captain's does not bring it back", () => {
    const w = running("plain sail");
    w.epoch = Date.UTC(1796, 0, 15, 22);
    expect(sayNo(w, 900, "could-carry-more")).toHaveLength(1);
    issueOrder(w, { kind: "steer", heading: 191.25 });
    expect(sayNo(w, 1200, "could-carry-more")).toHaveLength(0);
  });

  it("at night, more sail told no is offered again when the wind falls a force", () => {
    const w = running("plain sail");
    w.epoch = Date.UTC(1796, 0, 15, 22);
    expect(sayNo(w, 900, "could-carry-more")).toHaveLength(1);
    scheduleWindChange(w.wind, { at: w.t, over: 60, toSpeed: knots(9) }); // force 4 to force 3
    expect(sayNo(w, 1200, "could-carry-more")).toHaveLength(1);
  });

  it("objectives: once only, unless it grows worse", () => {
    expect(REASK.objective.after).toBe(Infinity);
  });
});

describe("officers who notice: the captain's reply", () => {
  const askedAbout = () => {
    const w = studdingOnTheBeam();
    sail(w, 400, (types) => types.includes("Inquiry"));
    return w;
  };

  it("noted ('I know it, I mean to'): he waits four times as long before he raises it again", () => {
    const w = askedAbout();
    const at = w.t;
    expect(answerInquiry(w, "noted")).toBeNull();
    expect(inquiries(sail(w, 4 * REASK.harm.after - 10))).toEqual([]);
    const again = inquiries(sail(w, 60, (types) => types.includes("Inquiry")));
    expect((again[0] as unknown as { t: number }).t).toBeCloseTo(at + 4 * REASK.harm.after, 0);
  });

  it("silence ('say no more of it'): never again about this matter while it lasts", () => {
    const w = askedAbout();
    answerInquiry(w, "silence");
    expect(inquiries(sail(w, 3 * 3600))).toEqual([]);
    expect(finding(w, "studding-forward-of-beam")).toBeDefined(); // still seen
  });

  it("silence of the kind ('don't trouble me with such things'): none of that kind, about anything, until he is told to speak freely", () => {
    const w = askedAbout();
    answerInquiry(w, "silence-kind");
    expect(w.officers.silenced).toEqual(["studding-forward-of-beam"]);
    issueOrder(w, { kind: "steer", heading: 180 });
    sail(w, REASK.harm.forget + 60); // the matter forgotten
    issueOrder(w, { kind: "steer", heading: 90 });
    expect(inquiries(sail(w, 900))).toEqual([]);
    speakFreely(w);
    expect(w.officers.silenced).toEqual([]);
    expect(inquiries(sail(w, 900, (types) => types.includes("Inquiry"))).map((e) => e.data!.kind)).toEqual(["studding-forward-of-beam"]);
  });
});

const shifts = (events: { type: string; data?: Record<string, unknown> }[]) => events.filter((e) => e.type === "SailShifted");

describe("officers who notice: all the sail she can carry, a standing order", () => {
  it("the master sets the sail he judges best at once, and the order stands after it is set", () => {
    const w = running("topsails");
    const order = issueOrder(w, { kind: "carry-sail" });
    expect(ours(w).crew.sails.target).toBe("all sail");
    sail(w, 1200, (types) => types.includes("SailPlanSet"));
    sail(w, 1);
    expect(ours(w).sailOrder).toBe(order);
    expect(order.status).toBe("active");
  });

  it("he shifts sail himself when the course changes, reports it, and asks nothing", () => {
    const w = running("all sail");
    issueOrder(w, { kind: "carry-sail" });
    sail(w, 60);
    issueOrder(w, { kind: "steer", heading: 90 });
    const events = sail(w, 600);
    const [s] = shifts(events);
    expect(s).toMatchObject({ significance: 1, data: { role: "master", from: "all sail", to: "all plain sail" } });
    expect(inquiries(events)).toEqual([]);
    expect(w.officers.findings.filter((f) => f.kind !== "headed")).toEqual([]);
  });

  it("does not chop and change: on a steady course he shifts sail once, whatever the gusts and the wind's wandering", () => {
    const w = frigateAtSea({ preset: "topsails", heading: 135, windKn: 13 });
    issueOrder(w, { kind: "carry-sail" });
    issueOrder(w, { kind: "steer", heading: 135 });
    const events = sail(w, 3600);
    expect(shifts(events).length).toBeLessThanOrEqual(1);
  });

  it("a sail plan the captain orders ends it", () => {
    const w = running("all sail");
    issueOrder(w, { kind: "carry-sail" });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "steer", heading: 90 });
    expect(shifts(sail(w, 600))).toEqual([]);
  });
});
