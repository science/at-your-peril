/** The talk with Sir Edmund as the trial page plays it (docs/design/the-admirals-cabin.md): his opinion and his patience, and what comes of them. */
import { describe, expect, it } from "vitest";
import { begin, frameOf, say, type Act, type Talk, type Way } from "../../tools/scene/src/flagship/talk.ts";
import { ACTS, DAYS, GIVES, MOMENTS, REPLIES } from "../../tools/scene/src/flagship/words.ts";

const who = { captain: "Darrow", ship: "Pelican", ashby: "named" as const };
/** Plays a whole talk, choosing by what each answer does. */
function play(day: Way["day"], want: Act[], ashby: Way["ashby"] = "named"): { ends: Talk; seen: string[]; steps: number } {
  let t = begin({ ...who, day, ashby }), steps = 0;
  const seen: string[] = [];
  while (!frameOf(t).end) {
    const f = frameOf(t); seen.push(...f.told, ...f.said);
    const i = t.offered.findIndex((s) => want.includes(s.act));
    t = say(t, i < 0 ? 1 : i + 1);
    if (++steps > 12) throw new Error("it does not end");
  }
  const f = frameOf(t); seen.push(...f.told, ...f.said);
  return { ends: t, seen, steps };
}

describe("the talk with Sir Edmund", () => {
  it("opens with him at his page, and the captain waiting", () => {
    const f = frameOf(begin({ ...who, day: "notable" }));
    expect(f.look).toBe("bent"); expect(f.choices).toHaveLength(3); expect(f.end).toBeUndefined();
  });
  it("always comes to the orders, whatever is said", () => {
    for (const day of DAYS) for (const n of [1, 2, 3]) {
      let t = begin({ ...who, day }), k = 0;
      while (!frameOf(t).end && k++ < 12) t = say(t, n);
      expect(frameOf(t).end, `${day}, always the ${n}`).toBeDefined(); expect(t.passed).toContain("orders");
    }
  });
  it("thinks the better of a captain who owns his fault, once", () => {
    let t = begin({ ...who, day: "creditable" }); t = say(t, 1);
    const was = t.opinion; t = say(t, t.offered.findIndex((s) => s.act === "owns") + 1);
    expect(t.opinion).toBe(was + 1);
  });
  it("tires sooner of a captain who makes excuses, and thinks less of him", () => {
    let t = begin({ ...who, day: "creditable" }); t = say(t, 1);
    const was = { ...t }; t = say(t, t.offered.findIndex((s) => s.act === "excuses") + 1);
    expect(t.opinion).toBe(was.opinion - 1); expect(t.patience).toBe(was.patience - 2);
  });
  it("gives a captain he thinks well of what he asks for the ship, and one he does not, nothing", () => {
    const good = play("notable", ["waits", "owns", "credits", "little", "ship"]).ends, bad = play("poor", ["sits", "excuses", "boasts", "curious", "himself", "ship"]).ends;
    expect(good.gifts.length).toBeGreaterThan(0); expect(frameOf(good).end).toBe("well");
    expect(bad.gifts).toEqual([]); expect(frameOf(bad).end).toBe("want");
  });
  it("never gives more than two of the three things in his gift", () => {
    for (const day of DAYS) for (const a of ["ship", "nothing", "owns"] as Act[]) expect(play(day, ["waits", "owns", a, "ship"]).ends.gifts.length).toBeLessThanOrEqual(2);
  });
  it("cuts it short when his patience is gone, and gives the orders", () => {
    const { ends, steps } = play("poor", ["sits", "excuses", "boasts", "curious"]);
    expect(ends.passed).not.toContain("wants"); expect(steps).toBeLessThan(5);
  });
  it("does not ask after Mr Ashby when there is no letter", () => {
    expect(play("none", ["waits", "little"]).ends.passed).not.toContain("ashby");
    expect(play("notable", ["waits", "owns", "credits"]).ends.passed).toContain("ashby");
  });
  it("keeps what was said of Mr Ashby, for the inn", () => {
    expect(play("notable", ["waits", "owns", "credits"]).ends.ashby).toBe("offer");
    expect(play("notable", ["waits", "owns", "forward"]).ends.ashby).toBe("step");
  });
  it("has an answer to every kind of thing said, in every temper, and a look for each", () => {
    for (const a of ACTS) for (const temper of ["well", "civil", "displeased"] as const) { const r = REPLIES[a][temper]; expect(r.words.length, `${a}, ${temper}`).toBeGreaterThan(0); expect(r.look).toBeTruthy(); }
  });
  it("says his name for the captain, and never a number of his opinion", () => {
    for (const day of DAYS) { const { seen } = play(day, ["waits", "owns", "credits", "ship"]); expect(seen.join(" ")).not.toMatch(/\{|undefined|opinion|patience/); }
  });
  it("offers three things at every moment, no two of them of one kind", () => {
    for (const m of Object.values(MOMENTS)) for (const day of DAYS) { const s = m({ ...who, day }).says; expect(s).toHaveLength(3); expect(new Set(s.map((x) => x.act)).size).toBe(3); }
  });
  it("gives his answer first, and then what he goes on to, in the order they are said", () => {
    const f = frameOf(say(begin({ ...who, day: "notable" }), 1)); expect(f.answer).toBe(1); expect(f.lines[0]).toBe(REPLIES.waits.well.words); expect(f.first).toBe("up");
    expect([...f.lines].sort()).toEqual([...f.told, ...f.said].sort());
  });
  it("puts the packet on the table as it is told, in every end", () => {
    for (const day of DAYS) expect(frameOf(play(day, ["waits"]).ends).lines.filter((l) => l === GIVES)).toHaveLength(1);
  });
  it("has him look at the letter, or the chart, as he speaks of it, and then at the captain", () => {
    const at = (steps: Act[], n: number) => { let t = begin({ ...who, day: "notable" }); for (const a of steps.slice(0, n)) t = say(t, t.offered.findIndex((s) => s.act === a) + 1); return frameOf(t); }, way: Act[] = ["waits", "owns", "credits"];
    expect([at(way, 1).look, at(way, 1).then]).toEqual(["reading", "plain"]);
    expect([at(way, 2).look, at(way, 2).then]).toEqual(["reading", "weighing"]);
    expect([at(way, 3).look, at(way, 3).then]).toEqual(["chart", "plain"]);
    expect(at(way, 0).then).toBe("bent");
  });
  it("tells a captain whose letter was false that he is keeping it, and nobody else", () => {
    for (const day of DAYS) expect(play(day, ["sits", "excuses"]).seen.join(" ").includes("I shall keep your letter"), day).toBe(day === "false");
  });
});
