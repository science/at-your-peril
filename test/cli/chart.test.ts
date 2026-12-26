/**
 * The eraser's commands in the text game (docs/design/the-chart-table.md, model 4, CT4): typed or
 * sent by the page, kept in the command log, and only at the chart table.
 */
import { describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createSession, execute, tick, type Session } from "../../src/cli/session.ts";
import { chartOf } from "../../src/orders/chart.ts";
import { runTo } from "../../src/time/controller.ts";
import { replayCommands } from "../../src/cli/record.ts";

const run = (s: Session, seconds: number) => {
  const end = s.clock.world.t + seconds;
  while (s.clock.world.t < end - 1e-9) { runTo(s.clock, Math.min(end, s.clock.world.t + 10)); tick(s, 0); }
};
/** Thick weather, the brig hailed from the masthead, the captain below with a chart of her. */
function belowWithTheBrig(): Session {
  const s = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
  run(s, 1000);
  execute(s, "resume"); // the walk takes time (T231); typed, so that a replay has it too
  execute(s, "go below");
  run(s, 20);
  return s;
}
const marksOf = (s: Session, id: string) => chartOf(s.clock.world).marks.filter((m) => m.of === id);

describe("erasing at the chart table", () => {
  it("'erase <vessel>' rubs out her marks; 'erase mark <id>' one mark", () => {
    const s = belowWithTheBrig();
    const name = marksOf(s, "sylphe")[0]!.name;
    expect(execute(s, `erase ${name}`)).toEqual(["(Rubbed out 1 mark.)"]);
    expect(marksOf(s, "sylphe")).toEqual([]);
    const own = marksOf(s, "apollo")[0]!;
    expect(execute(s, `erase mark ${own.id}`)).toEqual(["(Rubbed out 1 mark.)"]);
    expect(execute(s, `erase mark ${own.id}`)).toEqual(["(There is no such mark on the chart.)"]);
  });

  it("'erase older than 15 minutes' leaves only what is newer; hours and days are read too", () => {
    const s = belowWithTheBrig();
    run(s, 1800);
    execute(s, "go on deck");
    run(s, 20);
    execute(s, "go below");
    run(s, 20);
    const before = chartOf(s.clock.world).marks.length;
    const said = execute(s, "erase older than 15 minutes");
    expect(said[0]).toMatch(/^\(Rubbed out \d+ marks?\.\)$/);
    expect(chartOf(s.clock.world).marks.length).toBeLessThan(before);
    expect(chartOf(s.clock.world).marks.every((m) => s.clock.world.t - m.t <= 15 * 60)).toBe(true);
    expect(execute(s, "erase older than 2 hours")).toEqual(["(Nothing on the chart is so old.)"]);
    expect(execute(s, "erase older than a day")).toEqual(["(Nothing on the chart is so old.)"]);
  });

  it("'erase all' clears the pencil; the printed buoys are ink", () => {
    const s = belowWithTheBrig();
    expect(execute(s, "erase all")[0]).toMatch(/^\(Rubbed out \d+ marks?\.\)$/);
    expect(chartOf(s.clock.world).marks).toEqual([]);
    expect(execute(s, "erase No. 1 buoy")).toEqual(["(No. 1 buoy is printed in ink.)"]);
  });

  it("is done only at the chart table, and is in the command log", () => {
    const s = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    expect(execute(s, "erase all")).toEqual(["(The chart is below. Go below to work on it.)"]);
    expect(s.history.map((h) => h.line)).toEqual(["erase all"]);
  });
});

describe("a replay draws the same chart", () => {
  it("plots and rubs out the same marks from the command log", () => {
    const a = belowWithTheBrig();
    run(a, 1800);
    execute(a, "go on deck");
    run(a, 20);
    execute(a, "go below");
    run(a, 20);
    execute(a, "erase older than 20 minutes");
    execute(a, "erase mark 1");
    run(a, 60);
    const b = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    replayCommands(b, { header: { type: "commands", v: 1, scenario: "thick-weather", seed: 1, autoPause: "off" }, entries: a.history, end: a.clock.world.t });
    expect(chartOf(b.clock.world)).toEqual(chartOf(a.clock.world));
    expect(chartOf(b.clock.world).marks.length).toBeGreaterThan(0);
  });
});

describe("'chart': the pencil marks in words, at the chart table", () => {
  it("lists each mark by its number, with the time written beside it", () => {
    const s = belowWithTheBrig();
    const said = execute(s, "chart");
    expect(said[0]).toBe("The chart, 08:17. In pencil:");
    expect(said[1]).toMatch(/^ {2}1\. Her position, (reckoned|fixed)[^,]*, 08:16\.$/);
    expect(said[2]).toMatch(/^ {2}2\. The strange sail from the masthead, bearing \d{3}°, 08:16\.$/);
  });

  it("says when there is nothing in pencil, and is read only below", () => {
    const s = belowWithTheBrig();
    execute(s, "erase all");
    expect(execute(s, "chart")).toEqual(["The chart, 08:17. Nothing in pencil: only the printed buoys."]);
    const t = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "off" });
    expect(execute(t, "chart")).toEqual(["(The chart is below. Go below to work on it.)"]);
  });
});
