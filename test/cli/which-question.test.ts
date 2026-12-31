/**
 * Whose question a yes answers (three newcomers' plays of mission 2, 2026-12-30). In the pool at eight minutes past six the master asked whether to send the jolly boat to the
 * bar; "next" had the first lieutenant say that the tide would not wait; and the button "yes" under the master's question hove up the anchor, with two boats away. In
 * another's game "Shall we weigh?" was answered "yes" twice and nothing done: an old "Run on until something turns up?" had both, and she was shut in for the night.
 */
import { describe, expect, it } from "vitest";
import { alertsOf } from "../../src/cli/session.ts";
import type { World } from "../../src/orders/world.ts";
import { ours } from "../../src/orders/world.ts";
import { at, inPool, say } from "../support/pool.ts";

const PENHALLOW = "Mr Penhallow";
/** The master asks this now, whether to send the jolly boat to the bar. */
function asks(w: World, t = w.t): void {
  w.officers.inquiry = { kind: "jolly-offered", matter: "jolly-offered", role: "master", nature: "strain", facts: {}, proposal: { kind: "guide", want: "lie" }, at: t } as never;
}
/** In the pool with the four ashore, and the first lieutenant's proposal the last thing said. */
function both() {
  const { s, w } = inPool(at(18, 11));
  Object.assign(w.shoreParties!.find((p) => p.kind === "passengers")!, { where: "ashore", place: "cove", met: true });
  asks(w);
  w.levelOrders!.proposed = { words: "Shall we get her out? (weigh anchor; steer north by west)", t: w.t };
  return { s, w };
}
const weighing = (w: World) => !!ours(w).anchors?.some((a) => a.work?.kind === "heave");
const master = (s: Parameters<typeof alertsOf>[0]) => alertsOf(s).find((a) => a.kind === "question")!;

describe("two things put to him at once", () => {
  it("a yes with the master's name in it is the master's, whoever spoke last", () => {
    const { s, w } = both();
    expect(say(s, `yes, ${PENHALLOW}`)).toMatch(/jolly boat, aye aye/i);
    expect(weighing(w)).toBe(false);
    expect(w.channel!.guide).toBeDefined();
  });

  it("and so is a no", () => {
    const { s, w } = both();
    say(s, `no, ${PENHALLOW}`);
    expect(w.officers.inquiry).toBeNull();
    expect(w.channel!.guide).toBeUndefined();
    expect(w.levelOrders!.proposed).toBeDefined();
  });

  it("the name may come first", () => {
    const { s, w } = both();
    say(s, `${PENHALLOW}, yes`);
    expect(w.channel!.guide).toBeDefined();
  });

  it("the buttons under his question say whose they are, and each does what it is under", () => {
    const { s, w } = both();
    expect(master(s).answers).toEqual([`yes, ${PENHALLOW}`, `no, ${PENHALLOW}`]);
    say(s, master(s).answers[0]!);
    expect(w.channel!.guide).toBeDefined();
    expect(weighing(w)).toBe(false);
  });

  it("with his the only question, or the last, they are a plain yes and no", () => {
    const { s, w } = both();
    delete w.levelOrders!.proposed;
    expect(master(s).answers).toEqual(["yes", "no"]);
  });
});

describe("the old question whether to run on", () => {
  it("has no yes that was given to an officer who has asked something since", () => {
    const { s, w } = inPool(at(18, 34));
    s.askedNext = true; s.askedNextAt = w.t;
    asks(w, w.t += 60);
    const t = w.t;
    expect(say(s, "yes")).toMatch(/jolly boat, aye aye/i);
    expect(w.t).toBe(t);
  });

  it("nor to one who has proposed something since", () => {
    const { s, w } = inPool(at(18, 34));
    w.officers.inquiry = null;
    s.askedNext = true; s.askedNextAt = w.t;
    w.levelOrders!.proposed = { words: "Shall we weigh? (weigh anchor)", t: (w.t += 60) };
    say(s, "yes");
    expect(weighing(w)).toBe(true);
  });

  it("with nothing said since, a yes runs on as it did", () => {
    const { s, w } = inPool(at(18, 34)), t = w.t;
    s.clock.autoPause = "normal";
    w.officers.inquiry = null; delete w.levelOrders!.proposed;
    s.askedNext = true; s.askedNextAt = w.t;
    say(s, "yes");
    expect(w.t).toBeGreaterThan(t);
  });
});

describe("next, at the moment that an officer asks", () => {
  it("has the question put once more, and the second runs on", () => {
    const { s, w } = inPool(at(17, 0));
    s.clock.autoPause = "normal";
    asks(w);
    const t = w.t;
    expect(say(s, "next")).toMatch(/Penhallow.*: .*Shall I send her\?/);
    expect(w.t).toBe(t);
    say(s, "next");
    expect(w.t).toBeGreaterThan(t);
  });
});
