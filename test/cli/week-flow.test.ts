/**
 * The week played at the terminal (docs/design/the-week.md, model 9; WK9): each morning's report and numbered
 * choices, the evening's report, the master's question on a lee-shore day, and the week's end.
 */
import { describe, expect, it } from "vitest";
import { openWeek, weekLine } from "../../src/cli/week-flow.ts";

const text = (ls: string[]) => ls.join("\n");

/** A week opened at a seed with every day a moderate westerly. */
function westerly(seed = 1) {
  const r = openWeek(seed);
  r.flow.week.weather = r.flow.week.weather.map(() => ({ from: 270, force: 4 }));
  return r;
}

describe("the week at the terminal", () => {
  it("opens on the first morning: the date, the master and the first lieutenant, and the choices numbered", () => {
    const { lines } = westerly();
    expect(text(lines)).toMatch(/The Pelican lies in the offing at first light/);
    expect(text(lines)).toMatch(/THE MORNING OF WEDNESDAY 30 NOVEMBER 1796 {2}\(day 1 of 6\)/);
    expect(text(lines)).toMatch(/Master: The wind's/);
    expect(text(lines)).toMatch(/What are your orders for the day, sir\?/);
    expect(text(lines)).toMatch(/ {2}1\. Lie in the offing, out of sight of the land\./);
    expect(text(lines)).toMatch(/\d+\. Show her off Bréhat\./);
    expect(text(lines)).toMatch(/\d+\. Raid the battery on the Pointe du Roselier\./);
    expect(text(lines)).toMatch(/\(Choose 1 to \d+; quit to leave the week\.\)/);
  });

  it("a choice is reported that evening, and the next morning follows", () => {
    const { flow, lines } = westerly();
    expect(text(lines).replace(/\s+/g, " ")).toMatch(/First lieutenant: We have six days before the pickup, sir.* Showing her off a place, we stand in by day to be seen/);
    const r = weekLine(flow, "1");
    expect(text(r.lines), "said once").not.toMatch(/Showing her off a place/);
    expect(text(r.lines)).toMatch(/THE EVENING/);
    expect(text(r.lines)).toMatch(/First lieutenant: A quiet day in the offing/);
    expect(text(r.lines)).toMatch(/THE MORNING OF THURSDAY 1 DECEMBER 1796 {2}\(day 2 of 6\)/);
    expect(r.then).toBeUndefined();
  });

  it("asks again for a number it cannot take, and the day does not pass", () => {
    const { flow } = westerly();
    const r = weekLine(flow, "the battery");
    expect(text(r.lines)).toMatch(/\(Choose 1 to \d+; quit to leave the week\.\)/);
    expect(flow.week.day).toBe(1);
  });

  it("on a day blowing onto the land the master questions standing in; keeping the sea is the offing", () => {
    const { flow } = westerly();
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    const q = weekLine(flow, "2");
    expect(text(q.lines)).toMatch(/Master: With the wind where it is, sir, I'd keep her off the land today\./);
    expect(flow.week.day).toBe(1);
    const r = weekLine(flow, "2");
    expect(text(r.lines)).toMatch(/A quiet day in the offing/);
    expect(flow.week.day).toBe(2);
  });

  it("on such a day, the captain's word stands: she goes in", () => {
    const { flow } = westerly();
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    weekLine(flow, "2");
    const r = weekLine(flow, "1");
    expect(text(r.lines)).toMatch(/We stood in off Bréhat/);
  });

  it("ends on the seventh morning with the week's report, and goes back to the menu", () => {
    const { flow } = westerly();
    let r = weekLine(flow, "1");
    for (let i = 0; i < 5; i++) r = weekLine(flow, "1");
    expect(text(r.lines)).toMatch(/THE WEEK'S END/);
    expect(text(r.lines)).toMatch(/The morning of Tuesday 6 December 1796: the week is done\./);
    expect(r.then).toEqual({ menu: true });
  });

  it("quit leaves the week for the menu", () => {
    const { flow } = westerly();
    expect(weekLine(flow, "quit").then).toEqual({ menu: true });
  });
});
