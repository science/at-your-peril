/** The words written on the sheet of the whole bay (tools/scene/src/week/words.ts; docs/design/the-council.md, C1). */
import { describe, expect, it } from "vitest";
import { captionOf, dayShort, hoursShort, soundingsApart, trackNotes } from "../../tools/scene/src/week/words.ts";
import { weekChart } from "../../src/exercise/week-chart.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { reportDay } from "../../src/exercise/week-day.ts";

describe("what is written on the sheet", () => {
  it("the hours to the half", () => expect([0, 0.3, 0.9, 1.6, 4.1, 7.4].map(hoursShort)).toEqual(["she is here", "½ hour", "1 hour", "1½ hours", "4 hours", "7½ hours"]));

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
    expect(c.places[1]!.marks.find((m) => m.id === "binic")!.seen).toEqual({ words: "nothing armed", date: "Friday 2 December" });
  });

  it("no soundings so close together that they cannot be read", () => {
    expect(soundingsApart(["a", "b", "c"], [{ px: 0, py: 0 }, { px: 10, py: 0 }, { px: 40, py: 0 }], 34)).toEqual(["a", "c"]);
  });
});
