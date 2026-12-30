/** The pilot's marks measured by the captain, and his calls to the helm (docs/design/the-pilots-channel.md, PC3 and PC4). */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_ENTRY, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { reckonedOf } from "../../src/orders/dead-reckoning.ts";
import { ours, type World } from "../../src/orders/world.ts";

const put = (p: { x: number; y: number }, hour = 16.25, heading = PILOTS_LINE): World => {
  const w = pilotsLevel(1);
  Object.assign(ours(w).ship, p, { heading, u: 2, v: 0 });
  ours(w).crew.helm.order = { kind: "course", heading };
  w.t = (hour - 8) * 3600;
  return w;
};
const session = (w: World): Session => createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: "normal" });
const say = (s: Session, line: string) => execute(s, line).join("\n");
const lines = (w: World) => chartOf(w).marks.filter((m) => m.kind === "bearing");

describe("a mark's bearing taken", () => {
  it("is told to the degree, and ruled on the chart", () => {
    const s = session(put(PILOTS_ENTRY));
    for (const line of ["what does the spire bear?", "take a bearing of the ruined spire", "how does the spire bear?", "take the bearing of the church"]) expect(say(s, line), line).toMatch(/ruined spire bears .*14[01] degrees/);
    expect(lines(s.clock.world).length).toBe(1); // the last of each mark, and not a sheaf of them
    expect(say(s, "how does the spire bear?")).toMatch(/southeast half south, 141 degrees/);
    expect(say(s, "take a bearing of the tree")).toMatch(/lone tree bears .*225 degrees/);
  });

  it("crossed with another gives her place, and the reckoning is set by it", () => {
    const w = put(PILOTS_ENTRY), s = session(w);
    Object.assign(w.reckoned ??= { x: 0, y: 0 } as never, { x: PILOTS_ENTRY.x - 700, y: PILOTS_ENTRY.y + 300 });
    expect(say(s, "take a bearing of the spire")).not.toMatch(/cross/);
    expect(say(s, "how does the spire bear?")).toMatch(/southeast half south, 141 degrees/);
    expect(say(s, "take a bearing of the tree")).toMatch(/cross/);
    const r = reckonedOf(s.clock.world);
    expect(Math.hypot(r.x - PILOTS_ENTRY.x, r.y - PILOTS_ENTRY.y)).toBeLessThan(60);
  });

  it("carries the first bearing on by her run when some minutes lie between the two", () => {
    const s = session(put(onTheLine(-2900, -100), 16.1));
    say(s, "take a bearing of the spire"); say(s, "wait 4"); say(s, "take a bearing of the tree");
    const r = reckonedOf(s.clock.world), me = ours(s.clock.world).ship;
    expect(Math.hypot(r.x - me.x, r.y - me.y)).toBeLessThan(200);
  });

  it("is refused when the light is gone; and a place that is no mark is answered from the reckoning", () => {
    expect(say(session(put(PILOTS_ENTRY, 17.5)), "take a bearing of the spire")).toMatch(/It's too dark to take a bearing of the ruined spire, sir\./);
    expect(say(session(put(PILOTS_ENTRY)), "what does the cove bear?")).toMatch(/by account/);
  });
});

describe("the sextant", () => {
  it("measures the angle between two marks, and says whether it opens or closes", () => {
    const s = session(put(PILOTS_ENTRY));
    expect(say(s, "what is the angle between the spire and the tree?")).toMatch(/84 degrees/);
    expect(say(s, "measure the angle from the spire to the mill")).toMatch(/degrees/);
    expect(say(s, "wait 2")).toMatch(/three knots, sir\?/); // the master's word at the entry stops the clock (T244)
    say(s, "no"); say(s, "wait 2");
    expect(say(s, "angle between the spire and the tree")).toMatch(/opening/);
  });

  it("tells him when it comes to the figure he sets, once, and the clock stops for it", () => {
    const s = session(put(onTheLine(-2600), 16.2));
    expect(say(s, "tell me when the spire and the tree are 80 degrees apart")).toMatch(/aye aye|I'll sing out/i);
    let said = "";
    for (let i = 0; i < 12 && !/Mark!/.test(said); i++) said = say(s, "wait 1");
    expect(said).toMatch(/Mark!.*80 degrees/);
    expect(say(s, "wait 1")).not.toMatch(/Mark!/);
  });

  it("wants two marks in sight", () => {
    expect(say(session(put(PILOTS_ENTRY, 17.5)), "what is the angle between the spire and the tree?")).toMatch(/It's too dark to measure between the marks, sir\./);
    expect(say(session(put(PILOTS_ENTRY)), "what is the angle between the spire and the spire?")).toMatch(/two/);
  });
});

describe("the marks in line", () => {
  it("are told as they stand: in one, or the rock open and which way", () => {
    expect(say(session(put(onTheLine(-1200))), "how do the marks stand?")).toMatch(/in one/);
    expect(say(session(put(onTheLine(-1200, 60))), "are the marks in line?")).toMatch(/rock.*right.*west/);
    expect(say(session(put(onTheLine(-1200, -60))), "how do the marks look")).toMatch(/rock.*left.*east/);
  });
});

describe("the captain's calls to the helm", () => {
  const called = (line: string, heading = PILOTS_LINE) => {
    const s = session(put(onTheLine(-1200), 16.4, heading));
    say(s, `steer ${Math.round(heading)}`); const said = say(s, line), o = ours(s.clock.world).crew.helm.order;
    return { said, by: o.kind === "course" ? o.heading - Math.round(heading) : NaN };
  };
  it("a little, plainly, or a good deal, to the side he names; and they add up", () => {
    expect(called("a little more to the west").by).toBe(3);
    expect(called("more to the west").by).toBe(6);
    expect(called("more west").by).toBe(6);
    expect(called("a good deal more to the westward").by).toBe(12);
    expect(called("more to the east").by).toBe(-6);
    expect(called("a touch east").by).toBe(-3);
    expect(called("more to the west").said).toMatch(/aye aye/i);
  });
  it("going out, west is the other way round", () => {
    expect(called("a little more west", 10).by).toBe(-3);
  });
});
