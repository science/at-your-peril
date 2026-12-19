/**
 * The anchorage as a day of the week (ce's joined mission 2, the user's item F, "the anchorage when a blow comes"):
 * the blow's direction and force from the week's draw, the stranger left out, and the day's result read back.
 */
import { describe, expect, it } from "vitest";
import { ANCHORAGE, ANCHORAGE_ENDS, GALE, anchorageLevel, anchorageResult, blownOverWords } from "../../src/cli/anchorage-level.ts";
import { leaveTheDay, stepConvoy } from "../../src/orders/convoy.ts";
import { lieutenantChecks } from "../../src/orders/lieutenant.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { knots, toKnots } from "../../src/core/units.ts";
import { depthAt } from "../../src/coast/coast.ts";

/** Her best bower down at the anchorage, long service veered. */
function anchored(w: World): void {
  const a = tackleOf(ours(w)).find((x) => x.id === "best-bower")!;
  for (const x of tackleOf(ours(w))) x.bent = true;
  a.where = "down";
  a.at = { x: ANCHORAGE.x, y: ANCHORAGE.y };
  a.out = 7 * depthAt(w, a.at);
}

describe("the anchorage's blow, from the week", () => {
  it("blows from the quarter and at the force given, the opening breeze from the same quarter", () => {
    const w = anchorageLevel(1, { blow: { from: 225, kn: 40 } });
    expect(w.wind.meanDir).toBeCloseTo(225, 5);
    const at = anchorageLevel(1, { blow: { from: 225, kn: 40 } });
    while (at.t < GALE.from + GALE.over + 60) stepWorld(at);
    expect(toKnots(at.wind.meanSpeed)).toBeCloseTo(40, 0);
    expect(at.wind.meanDir).toBeCloseTo(225, 5);
  });

  it("the scenario passes the blow and the stranger on", () => {
    const w = SCENARIOS.anchorage!.create(1, { blow: { from: 200, kn: 34 }, stranger: false });
    expect(w.wind.meanDir).toBeCloseTo(200, 5);
    expect(w.ships.length).toBe(1);
  });
});

describe("the anchorage without the stranger", () => {
  it("has no chasse-marée, and its day still ends at midnight", () => {
    const w = anchorageLevel(1, { stranger: false });
    expect(w.ships.map((v) => v.id)).toEqual([ours(w).id]);
    w.t = ANCHORAGE_ENDS;
    const ended = [stepWorld(w), stepWorld(w), stepWorld(w)].flat().filter((e) => e.type === "ConvoyEnded");
    expect(ended.length).toBe(1);
  });

  it("does not end at the start for want of a stranger", () => {
    const w = anchorageLevel(1, { stranger: false });
    const ended = Array.from({ length: 20 }, () => stepWorld(w)).flat().filter((e) => e.type === "ConvoyEnded");
    expect(ended).toEqual([]);
  });
});

describe("the anchorage outlasts its gale: the first lieutenant offers to leave the rest of the day to the officers (T109)", () => {
  /** The convoy's step alone, at a time and a mean wind set by hand (ten seconds apart at least: its look); the day's end if it came. */
  const at = (w: World, t: number, kn: number) => { w.t = t; w.wind.meanSpeed = knots(kn); return stepConvoy(w, []).filter((e) => e.type === "ConvoyEnded"); };
  /** His offer, if he would make it now. */
  const offer = (w: World) => lieutenantChecks(w, []).find((x) => x.kind === "leave-the-day");
  /** Riding to her best bower at the anchorage, the gale come and gone, the wind at `kn` from `since`. */
  function afterTheGale(kn: number, since: number, opts: { stranger?: boolean } = {}): World {
    const w = anchorageLevel(1, opts.stranger ? {} : { stranger: false });
    anchored(w);
    const v = ours(w);
    v.ship.x = ANCHORAGE.x; v.ship.y = ANCHORAGE.y - 80;
    at(w, 3 * 3600, 36);
    at(w, since, kn);
    return w;
  }

  it("the gale over, the wind under force 5 and she has held an hour: he offers, and nothing closes the day by itself", () => {
    const w = afterTheGale(14, 8 * 3600);
    expect(at(w, 8 * 3600 + 1800, 14)).toEqual([]);
    expect(offer(w)).toBeUndefined();
    expect(at(w, 8 * 3600 + 3610, 14)).toEqual([]);
    const o = offer(w)!;
    expect(o.role).toBe("first-lieutenant");
    expect(o.proposal).toEqual({ kind: "leave-the-day" });
    // No end comes of the wind alone, however long it stays down.
    expect(at(w, 11 * 3600, 10)).toEqual([]);
  });

  it("force 5 is not down to force 4: the hour starts when it is", () => {
    const w = afterTheGale(18, 7 * 3600);
    expect(at(w, 7 * 3600 + 3700, 18)).toEqual([]);
    expect(offer(w)).toBeUndefined();
    at(w, 8 * 3600 + 200, 15);
    at(w, 8 * 3600 + 3000, 15);
    expect(offer(w)).toBeUndefined();
    at(w, 8 * 3600 + 200 + 3610, 15);
    expect(offer(w)).toBeDefined();
  });

  it("freshening again, or her anchor coming home, within the hour starts it afresh", () => {
    const w = afterTheGale(14, 8 * 3600);
    at(w, 8 * 3600 + 1800, 19);
    at(w, 8 * 3600 + 1900, 14);
    at(w, 9 * 3600 + 100, 14);
    expect(offer(w)).toBeUndefined();
    const a = tackleOf(ours(w)).find((x) => x.id === "best-bower")!;
    a.dragging = true;
    at(w, 9 * 3600 + 1000, 14);
    a.dragging = false;
    at(w, 9 * 3600 + 1020, 14); // the hour starts afresh as she holds again (the convoy looks every ten seconds)
    at(w, 9 * 3600 + 1020 + 3000, 14);
    expect(offer(w)).toBeUndefined();
    at(w, 9 * 3600 + 1020 + 3610, 14);
    expect(offer(w)).toBeDefined();
  });

  it("a light morning with no gale yet is not a gale blown out", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    at(w, 600, 10);
    at(w, 600 + 3700, 10);
    expect(offer(w)).toBeUndefined();
  });

  it("on the ground she has not held: a wreck is no day's end, and he does not offer it", () => {
    const w = afterTheGale(14, 8 * 3600);
    ours(w).ship.aground = { since: 0, at: "midships", lacking: 1, borne: 1, bottom: "rock" };
    at(w, 8 * 3600 + 3610, 14);
    expect(offer(w)).toBeUndefined();
  });

  it("with the stranger still sheltering in the cove he does not offer: her going ends the day", () => {
    const w = afterTheGale(14, 8 * 3600, { stranger: true });
    at(w, 8 * 3600 + 3610, 14);
    expect(offer(w)).toBeUndefined();
  });

  it("told no, he offers again an hour later", () => {
    const w = afterTheGale(14, 8 * 3600);
    at(w, 8 * 3600 + 3610, 14);
    const first = offer(w)!;
    at(w, 9 * 3600 + 3610, 14);
    expect(offer(w)!.level).toBeGreaterThan(first.level ?? 0);
  });

  it("yes ends the day as the gale blown out, at once", () => {
    const w = afterTheGale(14, 8 * 3600);
    at(w, 8 * 3600 + 3610, 14);
    const e = leaveTheDay(w)!;
    expect(e.type).toBe("ConvoyEnded");
    expect(e.data?.how).toBe("blown-over");
    expect(w.convoy!.ended).toBe("blown-over");
    expect(leaveTheDay(w)).toBeNull();
  });

  it("in play: the offer, and yes closes the level with the gale's words (the gale's hour set by hand)", () => {
    const w = anchorageLevel(1, { stranger: false });
    const s = createSession(w, { scenario: "anchorage", seed: 1, autoPause: "normal" });
    for (const a of tackleOf(ours(w))) a.bent = true; // the master's question of the cables kept out of it
    w.convoy!.blow = { gale: true, easedSince: w.t - 3500 };
    const asked = [...execute(s, "wait 5"), ...execute(s, "wait 5")].join("\n");
    expect(asked).toMatch(/First lieutenant: The wind's down to a moderate breeze, sir, and she has held her own this hour past\. Shall I leave the rest of the day to the officers\?/);
    const said = execute(s, "yes").join("\n");
    expect(said).toMatch(/First lieutenant: Aye aye, sir\.[\s\S]*Master: The gale has blown itself out, sir\.[\s\S]*\(The level is over: the gale has blown itself out\. Quit to leave it\.\)/);
    expect(w.convoy!.ended).toBe("blown-over");
    const t = w.t;
    execute(s, "wait 5");
    expect(w.t).toBe(t);
  });

  it("in play: told no, the day goes on, and he asks again an hour later", () => {
    const w = anchorageLevel(1, { stranger: false });
    const s = createSession(w, { scenario: "anchorage", seed: 1, autoPause: "normal" });
    for (const a of tackleOf(ours(w))) a.bent = true; // the master's question of the cables kept out of it
    w.convoy!.blow = { gale: true, easedSince: w.t - 3500 };
    execute(s, "wait 5"); execute(s, "wait 5");
    expect(w.officers.inquiry?.kind).toBe("leave-the-day");
    execute(s, "no");
    expect(w.convoy!.ended).toBeNull();
    // Kept quiet by hand: in the level the wind is rising toward the gale at this hour.
    w.convoy!.blow = { gale: true, easedSince: w.t - 3500 - 3600 };
    execute(s, "wait 5");
    expect(w.officers.inquiry?.kind).toBe("leave-the-day");
  });

  it("the master says so, and the first lieutenant how she came through it", () => {
    const w = anchorageLevel(1, { stranger: false });
    const v = ours(w);
    const a = tackleOf(v).find((x) => x.id === "best-bower")!;
    Object.assign(a, { bent: true, where: "down", at: { x: ANCHORAGE.x, y: ANCHORAGE.y }, out: 100 });
    v.ship.x = ANCHORAGE.x; v.ship.y = ANCHORAGE.y - 80;
    expect(blownOverWords(w)).toEqual(["Master: The gale has blown itself out, sir.", "First lieutenant: She rode it out at her anchors, sir: nothing lost."]);
    a.drags = 1;
    expect(blownOverWords(w)[1]).toBe("First lieutenant: She dragged in the worst of it, sir, but her anchors hold her now.");
  });
});

describe("the anchorage's result, for the week", () => {
  it("rode it out: an anchor down at the anchorage, nothing lost", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    expect(anchorageResult(w)).toEqual({ outcome: "rode-it-out", killed: 0, cablesLost: 0 });
  });

  it("dragged: told she drove, and brought up again", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    tackleOf(ours(w)).find((x) => x.id === "best-bower")!.drags = 1;
    expect(anchorageResult(w).outcome).toBe("dragged");
  });

  it("lost an anchor: one slipped or parted and not recovered, counted", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    tackleOf(ours(w)).find((x) => x.id === "small-bower")!.where = "lost";
    tackleOf(ours(w)).find((x) => x.id === "sheet")!.where = "slipped";
    expect(anchorageResult(w)).toMatchObject({ outcome: "lost-anchor", cablesLost: 2 });
  });

  it("put to sea: no anchor down, and out of the cove", () => {
    const w = anchorageLevel(1, { stranger: false });
    ours(w).ship.y = 20_000;
    expect(anchorageResult(w).outcome).toBe("put-to-sea");
  });

  it("wrecked: on the ground at the end, before all else", () => {
    const w = anchorageLevel(1, { stranger: false });
    anchored(w);
    tackleOf(ours(w)).find((x) => x.id === "small-bower")!.where = "lost";
    ours(w).ship.aground = { since: 0, at: "midships", lacking: 1, borne: 1, bottom: "rock" };
    expect(anchorageResult(w).outcome).toBe("wrecked");
  });
});
