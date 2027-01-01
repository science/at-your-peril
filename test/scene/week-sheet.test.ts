/** The words written on the sheet of the whole bay (tools/scene/src/week/words.ts; docs/design/the-council.md, C1). */
import { describe, expect, it } from "vitest";
import { notesAsked } from "../../tools/scene/src/week/notes.ts";
import { captionOf, dayShort, hoursShort, openedAt, reachShort, soundingsApart, stampOf, thingsBeside, trackNotes } from "../../tools/scene/src/week/words.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { openWeek, weekLine, weekOpen, type WeekAt, type WeekFlow } from "../../src/cli/week-flow.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { reportDay } from "../../src/exercise/week-day.ts";

describe("what is written on the sheet", () => {
  it("the hours to the half", () => expect([0, 0.3, 0.9, 1.6, 4.1, 7.4].map(hoursShort)).toEqual(["she is here", "½ hour", "1 hour", "1½ hours", "4 hours", "7½ hours"]));

  it("a place that she can be off at daylight tomorrow is not called too far (the week played, finding 7)", () => {
    const things = (note?: string) => [{ choice: { kind: "show" as const, district: "brehat" as const }, label: "Show her off Bréhat.", ...(note ? { note } : {}) }];
    expect(reachShort({ reach: true, hours: 4, things: things() })).toBe("4 hours");
    expect(reachShort({ reach: false, hours: 11, things: things("Off it at daylight tomorrow.") })).toBe("tomorrow");
    expect(reachShort({ reach: false, hours: 11, things: [] })).toBe("too far");
  });

  it("what stands at a mark, and the day as it is pencilled", () => {
    expect(captionOf({ post: true, battery: "erquy" })).toBe("lookout post, battery");
    expect(captionOf({ harbour: true })).toBe("harbour");
    expect(dayShort("Wednesday 30 November")).toBe("Wed 30 Nov");
  });

  it("one note for each place she lay at, with all its days", () => {
    const w = createWeek(1);
    w.weather = w.weather.map(() => ({ from: 270, force: 4 }));
    reportDay(w, { kind: "show", district: "saint-quay" });
    reportDay(w, { kind: "offing" });
    reportDay(w, { kind: "look", district: "saint-quay", harbour: "binic" });
    const c = weekChart(w);
    expect(trackNotes(c.track).map((n) => n.words)).toEqual(["Wed 30, Fri 2", "Thu 1"]);
    // In a week by hours she may be looked for three times at one place in a day, and the day is written once.
    expect(trackNotes([...c.track, ...c.track]).map((n) => n.words)).toEqual(["Wed 30, Fri 2", "Thu 1"]);
    expect(c.places[1]!.marks.find((m) => m.id === "binic")!.seen).toEqual({ words: "nothing armed", date: "Friday 2 December" });
  });

  it("no soundings so close together that they cannot be read", () => {
    expect(soundingsApart(["a", "b", "c"], [{ px: 0, py: 0 }, { px: 10, py: 0 }, { px: 40, py: 0 }], 34)).toEqual(["a", "c"]);
  });
});

/** A newcomer's play of mission 2 (2026-12-28): what the council had settled had to be found among the places and pressed again before it was done. */
describe("what the council settled, carried to the chart as chosen", () => {
  const week = (settle: boolean): WeekFlow => {
    const { flow } = openWeek(1); flow.week.weather = flow.week.weather.map(() => ({ from: 270, force: 4 }));
    if (settle) { weekLine(flow, "council"); for (let i = 0; i < 40 && flow.sitting; i++) weekLine(flow, "1"); }
    return flow;
  };

  it("the place it is to be done at lies open, and all that is wanted is the one button; the thing itself is not offered twice", () => {
    const now = weekOpen(week(true))!, p = now.chart.places.find((x) => x.id === now.plan!.at)!;
    expect(now.settled).toMatch(/^Go on with what was settled/);
    expect(openedAt(now, null, null, null)).toBe(p.id);
    expect(p.things.map((t) => t.label)).toContain(now.plan!.as);
    expect(thingsBeside(now, p).map((t) => t.label)).toEqual(p.things.map((t) => t.label).filter((l) => l !== now.plan!.as));
  });

  it("another place may be pressed, and stays open; and so it does on the page loaded afresh", () => {
    const now = weekOpen(week(true))!;
    expect(openedAt(now, now, "binic", null)).toBe("binic");
    expect(openedAt(now, null, null, { stamp: stampOf(now), id: "binic" })).toBe("binic");
    expect(openedAt(now, null, null, { stamp: stampOf(now), id: "" })).toBeNull();
  });

  it("a place opened before the council gives way to what it settled; and with nothing settled nothing is chosen for him", () => {
    const before = weekOpen(week(false))!, now = weekOpen(week(true))!;
    expect(openedAt(now, null, null, { stamp: stampOf(before), id: "binic" })).toBe(now.plan!.at);
    expect(before.plan).toBeUndefined();
    expect(openedAt(before, null, null, null)).toBeNull();
  });
});

describe("notes asked for in the line he types (T309)", () => {
  const now = { chart: { places: [{ id: "brehat", n: 1, name: "Bréhat" }, { id: "saint-quay", n: 2, name: "Saint-Quay" }] } } as unknown as WeekAt;
  it("are those of a place by its name or its number, or those of the week", () => {
    for (const l of ["notes brehat", "Notes on Bréhat.", "my notes of 1"]) expect(notesAsked(now, l), l).toBe("brehat"); expect(notesAsked(now, "notes saint quay")).toBe("saint-quay"); expect(notesAsked(now, "notes")).toBe("");
    for (const l of ["sail to brehat", "brehat", "note", "go"]) expect(notesAsked(now, l), l).toBeUndefined();
  });
});
