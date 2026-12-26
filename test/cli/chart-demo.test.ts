/**
 * The chart table's demo script (docs/design/the-chart-table.md, "Demo script", CT9), played through
 * the text game as a player would type it, with what the chart page is sent checked at each step.
 * The rule and the eraser's clicks are tried in the browser (test/deck/e2e.test.ts).
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { chartFrame } from "../../src/present/chart-frame.ts";
import { GLASS } from "../../src/orders/dead-reckoning.ts";
import { ours } from "../../src/orders/world.ts";
import { ladderSeconds, QUICK_LADDER_S } from "../../src/orders/cabin.ts";
import { runTo } from "../../src/time/controller.ts";
import { legOf, legOrder, local } from "../../tools/deck/src/chart.ts";

const start = (level: string) => {
  const s = createSession(SCENARIOS[level]!.create(1), { scenario: level, seed: 1, autoPause: "off" });
  execute(s, "resume"); // the walk below takes time (T231)
  return s;
};
/** Runs on, in steps of at most ten seconds, until `until` holds or `seconds` have passed; what was said. */
function run(s: Session, seconds: number, until: () => boolean = () => false): string[] {
  const out: string[] = [], end = s.clock.world.t + seconds;
  s.clock.paused = false; // the walk takes time (T231)
  while (s.clock.world.t < end - 1e-9 && !until()) { runTo(s.clock, Math.min(end, s.clock.world.t + 10)); out.push(...tick(s, 0)); }
  return out;
}
const chart = (s: Session) => chartFrame(s.clock.world);
const positions = (s: Session) => chart(s).pencil.filter((m) => m.kind === "position");

describe("the chart table's demo script", () => {
  it("out-and-back-tide: below to the chart, the course sailed from below, the reckoning set off by the tide, the fresh chart", () => {
    const s = start("out-and-back-tide"), w = s.clock.world;
    run(s, 1);
    // 2. Below in a couple of seconds, no gun being worked (the user, 2026-12-17): the course's marks, her position
    // fixed at the start, the orders.
    expect(execute(s, "go below")[0]).toBe("Officer of the watch: Aye aye, sir. I have the deck.");
    run(s, QUICK_LADDER_S - 1);
    expect(chart(s).captain).toEqual({ at: "deck", to: "below" });
    run(s, 2);
    expect(chart(s).captain).toEqual({ at: "below", to: null });
    expect(chart(s).course!.legs.every((l) => !l.passed)).toBe(true);
    expect(positions(s)).toEqual([expect.objectContaining({ by: "brief", fixed: true })]);
    expect(chart(s).orders[0]!.parts[0]).toMatchObject({ id: "start", state: "in hand" });
    // 3. The course ordered below: shouted up, and the master answers at once.
    expect(execute(s, "sail the course").join("\n")).toMatch(/^Master: /);
    // 4. The tide sets her down; the master does not know it, and at the glass he plots her.
    run(s, GLASS - 1 - w.t);
    const cur = w.current, r = w.reckoned!, me = ours(w).ship;
    expect((r.x - me.x) * cur.east + (r.y - me.y) * cur.north).toBeLessThan(0); // his reckoning lies up-tide of the truth
    run(s, 2);
    expect(positions(s).some((m) => m.by === "glass")).toBe(true);
    // 5. No. 1 rounded: the orders tick it with the time and his words, and the chart marks it passed.
    run(s, 3600, () => chart(s).course!.legs[0]!.passed);
    const leg = chart(s).orders[0]!.parts.find((p) => p.id === "leg0")!;
    expect(leg).toMatchObject({ state: "done" });
    expect(leg.when).toMatch(/^\d\d:\d\d$/);
    expect(leg.line).toMatch(/^Master: .*rounded/);
    // 6. Up and straight down: a fresh chart, her position fixed on the buoys.
    execute(s, "go on deck");
    run(s, 19);
    const before = positions(s).length;
    execute(s, "go below");
    run(s, 19);
    const fresh = positions(s);
    expect(fresh.length).toBe(before + 1);
    expect(fresh[fresh.length - 1]).toMatchObject({ by: "brief", fixed: true });
    // 7. The rule from her position to a buoy offers "make for" it; sent, the master answers.
    const f = chart(s), sheet = f.sheet!, own = fresh[fresh.length - 1]! as { lat: number; lon: number };
    const buoy = f.printed.find((p) => p.id === f.course!.finish![1]) ?? f.printed[0]!;
    const order = legOrder(legOf(local(sheet, own), local(sheet, buoy)), buoy.name);
    expect(order).toBe(`make for ${buoy.name}`);
    expect(execute(s, order).join("\n")).toMatch(/^(Master|Officer of the watch): /);
  });

  it("thick-weather: the masthead's sail sent below as a bearing, then a point with her course; her marks kept; the old rubbed out", () => {
    const s = start("thick-weather");
    execute(s, "go below");
    // 8. "Sail ho!" from the masthead while he is below: a bearing line with its time.
    const said = run(s, 1000).join("\n");
    expect(said).toMatch(/sail/i);
    const first = chart(s).pencil.filter((m) => m.of === "sylphe");
    expect(first).toEqual([expect.objectContaining({ kind: "bearing", by: "report" })]);
    expect(first[0]!.when).toMatch(/^\d\d:\d\d$/);
    // Once the deck can judge her distance: up and down, and she is a point with her course and speed.
    run(s, 5000 - s.clock.world.t);
    execute(s, "go on deck"); run(s, 19); execute(s, "go below"); run(s, 19);
    const brig = chart(s).pencil.filter((m) => m.of === "sylphe"), newest = brig[brig.length - 1]!;
    expect(newest).toMatchObject({ kind: "vessel", by: "brief", course: expect.any(Number), speedKn: expect.any(Number) });
    // Below for half an hour, then up and down again: a second point, the first still there.
    run(s, 1800);
    execute(s, "go on deck"); run(s, 19); execute(s, "go below"); run(s, 19);
    const marks = chart(s).pencil.filter((m) => m.of === "sylphe");
    expect(marks.length).toBeGreaterThan(brig.length);
    expect(marks[marks.length - 1]).toMatchObject({ kind: "vessel", by: "brief" });
    expect(marks[0]!.kind).toBe("bearing");
    // Rub out all older than 15 minutes: only the newest are left.
    expect(execute(s, "erase older than 15 minutes")[0]).toMatch(/^\(Rubbed out \d+ marks\.\)$/);
    expect(chart(s).pencil.every((m) => s.clock.world.t - m.t <= 15 * 60)).toBe(true);
    const left = chart(s).pencil.filter((m) => m.of === "sylphe");
    expect(left.length).toBeLessThan(marks.length);
    expect(left.map((m) => m.id)).toContain(marks[marks.length - 1]!.id);
  });

  it("first-command: the brig-sloop's cabin is 9 s from her deck with her guns cast loose, a couple of seconds with them housed", () => {
    const s = start("first-command");
    execute(s, "go below");
    run(s, QUICK_LADDER_S + 0.5);
    expect(chart(s).captain).toEqual({ at: "below", to: null });
    execute(s, "go on deck");
    run(s, QUICK_LADDER_S + 0.5);
    const said = [...execute(s, "beat to quarters"), ...run(s, 400), ...execute(s, "cast loose the guns"), ...run(s, 1)];
    expect(ladderSeconds(s.clock.world), said.join("\n")).toBe(9);
    execute(s, "go below");
    run(s, 8);
    expect(chart(s).captain).toEqual({ at: "deck", to: "below" });
    run(s, 2);
    expect(chart(s).captain).toEqual({ at: "below", to: null });
  });
});
