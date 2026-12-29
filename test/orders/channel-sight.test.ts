/**
 * What the pilot may know in his channel (T257; the user, 2026-12-28: "All he should know is what we know: keep the rock and mill lined up from the entry point
 * to the angles marking the pool. Why would he know more than that?"). He goes by the marks as they are seen from the deck, her heading, the log and the lead.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { norm180, norm360 } from "../../src/core/angles.ts";
import { KNOT } from "../../src/core/units.ts";
import { channelStep } from "../../src/orders/channel-aims.ts";
import { marksAsSeen } from "../../src/orders/channel-sight.ts";
import { channelChecks, paceChecks, pilotConsIn } from "../../src/orders/channel.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { pilotageChecks } from "../../src/orders/pilotage.ts";
import { marksStand } from "../../src/orders/marks.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { pilotWords } from "../../src/present/pilot-words.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1), s = createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "off" }); execute(s, "lay off the entry for me"); delete w.channel!.planning; return w; });
const at = (h: number, m = 0) => (h - 8) * 3600 + m * 60;
const put = (along: number, off: number, t: number, heading = PILOTS_LINE, kn = 3, helm = heading): World => {
  const w = start(), me = ours(w);
  Object.assign(me.ship, onTheLine(along, off), { heading, u: kn * KNOT, v: 0, r: 0 }); w.t = t; delete w.reckoned; me.crew.helm.order = { kind: "course", heading: helm };
  return w;
};
/** The same place and time with another stream in the water. */
const stream = (w: World, times: number): World => { w.coast = { ...w.coast!, streams: (w.coast!.streams ?? []).map((z) => ({ ...z, springsKn: z.springsKn * times })) }; return w; };
const say = (w: World) => channelChecks(w).filter((f) => ["off-the-line", "coming-in-one", "pool-near", "on-the-bar"].includes(f.kind)).map((f) => ({ kind: f.kind, matter: f.matter, facts: f.facts, words: pilotWords(f.kind, f.facts, f.proposal) }));
/** Seen drawing so long (s) at so many metres a second across the line, + to the east, in as she goes. */
const draw = (w: World, along: number, off: number, across: number, s = 60) => {
  const t = w.t;
  for (let k = s; k >= 0; k -= 5) { w.t = t - k; Object.assign(ours(w).ship, onTheLine(along - k * ours(w).ship.u, off - across * k)); channelChecks(w); }
  return say(w);
};

describe("the marks as they are seen from the deck", () => {
  it("open so many breadths of the white rock, to the right when she is to the east; and how far in she is by the spire's angle", () => {
    const s = (along: number, off: number) => marksAsSeen(put(along, off, at(16, 20)))!;
    expect(s(-1500, 0).open).toBeCloseTo(0, 2); expect(s(-1500, 40).open).toBeGreaterThan(0.3); expect(s(-1500, -40).open).toBeLessThan(-0.3);
    expect(Math.abs(s(-1500, 0).on + 1500)).toBeLessThan(60); expect(Math.abs(s(-600, 0).on + 600)).toBeLessThan(60);
  });
  it("and are not seen at all once the light is gone", () => { expect(marksAsSeen(put(-1500, 0, at(17, 30)))).toBeNull(); });
});

describe("the pilot knows what we know", () => {
  it("with the marks looking the same, he says the same whatever the stream is", () => {
    for (const along of [-2300, -1950, -1600, -1000, -500]) for (const off of [-160, -45, -15, 15, 45, 160]) for (const heading of [135, 169, 191]) {
      const [slack, strong] = [0, 5].map((k) => stream(put(along, off, at(16, 24), heading), k)) as [World, World];
      expect(say(slack), `${along} ${off} ${heading}`).toEqual(say(strong)); expect(pilotConsIn(slack)).toBe(pilotConsIn(strong));
    }
  });

  it("in the dark he says the same wherever she truly is: the line by the compass, how the marks stood when they went, and the lead", () => {
    const lost = (along: number, off: number) => { const w = put(-1200, 40, at(16, 40), 180); channelChecks(w); Object.assign(ours(w).ship, onTheLine(along, off)); w.t = at(17, 0); return { said: say(w), step: channelStep(w) }; };
    const a = lost(-1100, 20), b = lost(-700, -60);
    expect(a.said).toEqual(b.said); expect(a.step).toEqual(b.step);
    expect(a.said.map((f) => f.words).join()).toMatch(/lost the marks.*pool was .* on when I had them last.*rock was out to the right.*steer south.*lead/s);
  });

  it("nor does he say in the dark that she is in the pool till the log has run it", () => {
    const w = put(-700, 0, at(16, 40)); channelChecks(w); Object.assign(ours(w).ship, onTheLine(-50, 0)); w.t = at(17, 0);
    expect(say(w).map((f) => f.kind)).not.toContain("pool-near"); expect(channelStep(w)!.aim).not.toMatch(/^Anchor in the pool/);
    for (let k = 0; k < 12; k++) { w.t += 60; channelChecks(w); }
    expect(say(w).find((f) => f.kind === "pool-near")!.words).toMatch(/By the log we should be in the pool/);
  });

  it("the marks opening, he complains and names a course by the whole point that brings them back", () => {
    for (const [off, side] of [[45, 1], [-60, -1]] as const) {
      const f = say(put(-1200, off, at(16, 24))).find((x) => x.kind === "off-the-line")!, steer = Number(f.facts.steer);
      expect(norm180(steer - PILOTS_LINE) * side).toBeGreaterThan(15); expect(Math.abs(steer - 11.25 * Math.round(steer / 11.25))).toBeLessThan(0.51);
    }
  });

  it("the marks only a little open, he alters no more than two points from the course that has held them, and from a course that did not serve he says so (seed 23, swung from side to side and put on the bank)", () => {
    const steer = (off: number, lean: number, helm: number) => { const w = put(-1000, off, at(16, 27), helm); w.channel!.lean = lean; return Number(say(w).find((f) => f.kind === "off-the-line")!.facts.steer); };
    expect(steer(-30, 1, 180)).toBe(158); expect(steer(-30, 0, 169)).toBe(146);
    expect(steer(-200, 0, 169)).toBe(135); // wide open, three
  });

  it("the marks opening on a course that had held them, he says that they open, and not that the course won't bring them together", () => {
    const w = put(-1300, 0, at(16, 24)); draw(w, -1300, 5, 0.1); w.t += 5;
    expect(draw(w, -1200, 30, 0.3).find((f) => f.kind === "off-the-line")!.words).toMatch(/^They're opening, Captain/);
    ours(w).crew.helm.order = { kind: "course", heading: 158 }; w.t += 10; // and the captain, told of it, steers the wrong way
    expect(say(w).find((f) => f.kind === "off-the-line")!.words).toMatch(/^South-southeast won't bring them together/);
  });

  it("as near the wind as she lies, with the marks closing, she is steered as he would have her, though the master has made it full and by (evening 181, told the same twice in a minute)", () => {
    const w = put(-1300, 40, at(16, 24), 191), wind = w.wind.meanDir + w.wind.veer; ours(w).crew.helm.order = { kind: "wind", twa: norm180(wind - 191), full: true };
    expect(say(w).filter((f) => f.kind === "off-the-line")).toEqual([]);
  });

  it("put across to bring them in one, he says so in time, though they were drawing apart till she turned (evening 197, let through to the other bank without a word)", () => {
    const w = put(-700, 5, at(16, 17), PILOTS_LINE, 4), me = ours(w); draw(w, -700, 25, 0.4, 40);
    me.crew.helm.order = { kind: "course", heading: 191 }; me.ship.heading = 191;
    for (const off of [22, 16, 10]) { w.t += 10; Object.assign(me.ship, onTheLine(-690, off)); if (off > 10) channelChecks(w); }
    expect(say(w).map((f) => f.kind)).toContain("coming-in-one");
  });

  it("at the entry a few minutes before the water, but not before she would be at the bar with it, he speaks of the marks, and the master does not have her put about for the lead (evening 241)", () => {
    const w = put(-2420, 130, at(16, 8), 193, 3.5, 180), me = ours(w);
    me.casts = [13, 12, 11, 9.75].map((fathoms, i) => ({ t: w.t - 90 + 30 * i, x: me.ship.x, y: me.ship.y + 300 - 100 * i, fathoms }) as never);
    expect(say(w).map((f) => f.kind)).toContain("off-the-line"); expect(pilotageChecks(w).map((f) => f.kind)).not.toContain("shoaling-fast");
  });

  it("outside the bar he does not count on a course that she cannot lie: he sends her round at once, and does not name it and take it back in a minute (evening 229)", () => {
    const wide = (lies: number) => {
      const w = put(-2200, 130, at(16, 12), 180), v = ours(w); w.wind.meanDir = norm360(lies + v.crew.weatherliness.closeHauledTwa); w.wind.veer = 0;
      return say(w).find((f) => f.kind === "off-the-line")!.facts;
    };
    expect(wide(182).late).toBe("yes");
    expect(wide(195)).toMatchObject({ steer: "191" }); expect(wide(195).late).toBeUndefined();
  });

  it("but over the bar, with the marks open and the wind foul, he is not silent for that", () => {
    const w = put(-1000, 45, at(16, 24), 180), v = ours(w); w.wind.meanDir = norm360(182 + v.crew.weatherliness.closeHauledTwa); w.wind.veer = 0;
    expect(say(w).map((f) => f.kind)).toContain("off-the-line");
  });

  it("the master asks for no sail to be made while she is in stays (evening 229, stopped in the wind's eye)", () => {
    const w = put(-2300, 100, at(15, 50), PILOTS_LINE); issueOrder(w, { kind: "keep-speed", kn: 3 }); expect(paceChecks(w)).toEqual([]); ours(w).ship.heading = 325; expect(paceChecks(w)).toHaveLength(1);
    ours(w).crew.manoeuvre = { kind: "tack", done: false } as never; expect(paceChecks(w)).toEqual([]);
  });

  it("steered as he said and the marks not closing, he sees it: more across, or, close-hauled already short of the bar, round again", () => {
    const west = draw(put(-1200, -70, at(16, 24), 135, 3), -1200, -70, -0.1).find((f) => f.kind === "off-the-line")!;
    expect(west.words).toMatch(/won't bring them together/); expect(Number(west.facts.steer)).toBeLessThan(130);
    const east = draw(put(-2100, 110, at(16, 20), 191, 3), -2100, 110, 0.1).find((f) => f.kind === "off-the-line")!;
    expect(east.facts.late).toBe("yes");
    expect(draw(put(-2100, 110, at(16, 20), 191, 3), -2100, 110, -0.6).filter((f) => f.kind === "off-the-line")).toEqual([]); // closing, he is content
  });

  it("the course that holds them in one is what she came in on, a point more once it has let them open", () => {
    const w = put(-1300, 0, at(16, 24), PILOTS_LINE); draw(w, -1300, 30, 0.3);
    ours(w).ship.heading = 191; ours(w).crew.helm.order = { kind: "course", heading: 191 }; w.t += 60;
    const f = draw(w, -1100, 10, -0.6, 40).find((x) => x.kind === "coming-in-one")!;
    expect(f.words).toMatch(/steer south now, and hold them so/);
  });

  it("the master, asked how the marks stand, gives no yards to a bank that nobody can see", () => {
    expect(marksStand(put(-1200, 60, at(16, 24)))).toMatch(/The sand's that way/); expect(marksStand(put(-1200, 60, at(16, 24)))).not.toMatch(/yards/);
  });
});
