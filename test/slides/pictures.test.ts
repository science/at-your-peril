import { describe, expect, it } from "vitest";
import { PICTURES, pictureOf, thingAt, wayTo, type Shown, pressed } from "../../tools/slides/src/pictures.ts";

const room = { hole: false, ensign: true, sword: true, stove: true, pumps: false, day: false };
const frame = (f: Partial<Shown>): Shown => ({ beat: "about", room, ...f });
const all = Object.keys(PICTURES);
const costly = { ...room, hole: true };

describe("which picture a frame shows", () => {
  it("shows the wide cabin of the day that was", () => {
    expect(pictureOf(frame({ beat: "below" }), all)).toBe("cabin-clean");
    expect(pictureOf(frame({ room: { ...room, hole: true } }), all)).toBe("cabin-costly");
    expect(pictureOf(frame({ room: { ...room, ensign: false } }), all)).toBe("cabin-unboarded");
    expect(pictureOf(frame({ room: { ...room, ensign: false, hole: true } }), all)).toBe("cabin-unboarded-hole");
  });
  it("shows the sheet while there is a letter to write, whatever the server calls the matter", () => {
    for (const beat of ["telling", "credit", "how", "ask", "seal"]) expect(pictureOf(frame({ beat }), all)).toBe("cabin-paper");
  });
  it("goes through the sealing a step at a time, and does without a picture that is not made", () => {
    const seal = frame({ beat: "seal", room: costly });
    expect([1, 2, 3, 4].map((n) => pictureOf(seal, all, n))).toEqual(["cabin-folded", "cabin-wax", "cabin-sealed", "cabin-cover"]);
    const without = all.filter((x) => !["cabin-folded", "cabin-wax", "cabin-cover"].includes(x));
    expect([1, 2, 3, 4].map((n) => pictureOf(seal, without, n))).toEqual(["cabin-sealed", "cabin-sealed", "cabin-sealed", "cabin-sealed"]);
  });
  it("shows no shot on the table on a day when none came aboard, and no colours when nobody was boarded", () => {
    const at = (r: Shown["room"]) => [1, 2, 3, 4].map((n) => pictureOf(frame({ beat: "seal", room: r }), all, n));
    expect(at(room)).toEqual(["cabin-folded-clean", "cabin-wax-clean", "cabin-sealed-clean", "cabin-cover-clean"]);
    expect(at({ ...room, ensign: false })).toEqual(["cabin-folded-unboarded", "cabin-wax-unboarded", "cabin-sealed-unboarded", "cabin-cover-unboarded"]);
    expect(at({ ...costly, ensign: false })).toEqual(["cabin-folded-unboarded-hole", "cabin-wax-unboarded-hole", "cabin-sealed-unboarded-hole", "cabin-cover-unboarded-hole"]);
  });
  it("brings the answer to the cabin by morning, mended if it was holed; opens it; and has it gone when it is put away", () => {
    const day = (r: Shown["room"], beat: string, step = 0) => pictureOf(frame({ beat, room: { ...r!, day: true } }), all, step);
    expect([day(room, "answer"), day(costly, "answer")]).toEqual(["cabin-morning", "cabin-morning-mended"]);
    expect([day(room, "answer", 1), day(costly, "answer", 1)]).toEqual(["cabin-answer", "cabin-answer"]);
    expect([day(room, "done"), day(costly, "done")]).toEqual(["cabin-morning-away", "cabin-morning-mended-away"]);
    expect(pictureOf(frame({ beat: "answer", room }), ["cabin-answer"])).toBe("cabin-answer");
  });
  it("shows the inn by day, with the dusk to be mixed into it, and by what the flagship does", () => {
    const inn = (f: Partial<Shown>) => pictureOf(frame({ where: "inn", beat: "money", drank: true, ...f }), all);
    expect(inn({})).toBe("inn-day");
    expect(inn({ hour: "dusk" })).toBe("inn-day");
    for (const [day, late] of [["inn-day", "inn-dusk"], ["inn-day-full", "inn-dusk-full"], ["inn-letter", "inn-dusk-letter"], ["inn-letter-full", "inn-dusk-letter-full"]]) expect(PICTURES[day!]!.late).toBe(late);
    for (const p of Object.values(PICTURES)) if (p.late) expect(PICTURES[p.late]!.flames).toBeDefined();
    expect(inn({ hour: "day", harbour: "flagship-sailing" })).toBe("inn-sailing");
  });
  it("lays his letter on the table once it is among the things there", () => {
    const things = [{ id: "paper", name: "a letter", words: "It opens by itself." }], room = undefined, drank = true;
    expect(pictureOf(frame({ where: "inn", drank, beat: "offer", things, room }), all)).toBe("inn-letter");
    expect(pictureOf(frame({ where: "inn", drank, beat: "money", things, hour: "evening" }), all)).toBe("inn-letter");
    expect(pictureOf(frame({ where: "inn", drank, beat: "money", things }), all.filter((x) => x !== "inn-letter"))).toBe("inn-day");
  });
  it("has his glass full until he drinks", () => {
    const inn = (f: Partial<Shown>) => pictureOf(frame({ where: "inn", beat: "money", room: undefined, ...f }), all), things = [{ id: "paper", name: "a letter", words: "" }];
    expect([inn({ drank: false }), inn({ drank: true })]).toEqual(["inn-day-full", "inn-day"]);
    expect([inn({ drank: false, things, hour: "dusk" }), inn({ drank: true, things, hour: "dusk" })]).toEqual(["inn-letter-full", "inn-letter"]);
    expect(pictureOf(frame({ where: "inn", beat: "money", drank: false }), ["inn-day"])).toBe("inn-day");
  });
  it("shows how he left the table, from the frame that says which way it went", () => {
    for (const end of ["step", "stay", "flag", "hurt"]) expect(pictureOf(frame({ where: "inn", beat: "leaves", end }), all)).toBe(`inn-end-${end}`);
    expect(pictureOf(frame({ where: "inn", beat: "done" }), all)).toBe("inn-dusk");
  });
  it("shows the street before the room", () => expect(pictureOf(frame({ where: "inn", beat: "outside" }), all)).toBe("inn-outside"));
});

describe("how one picture gives way to the next", () => {
  it("melts between two pictures of the same table, slowly", () => {
    const w = wayTo("inn-day", "inn-dusk");
    expect(w.dark).toBe(false);
    expect(w.seconds).toBeGreaterThanOrEqual(5);
  });
  it("goes by way of the dark when Mr Ashby has gone, and quickly", () => {
    for (const end of ["step", "flag", "hurt"]) { const w = wayTo("inn-letter-full", `inn-end-${end}`); expect(w.dark).toBe(true); expect(w.seconds).toBeLessThan(3.2); }
  });
  it("goes through the dark when he moves, and longest to the window", () => {
    expect(wayTo("cabin-costly", "cabin-paper").dark).toBe(true);
    const stay = wayTo("inn-dusk", "inn-end-stay");
    expect(stay.dark).toBe(true);
    expect(stay.seconds).toBeGreaterThan(wayTo("cabin-costly", "cabin-paper").seconds);
  });
  it("does nothing when the picture stays", () => expect(wayTo("inn-day", "inn-day").seconds).toBe(0));
});

describe("what is known of each picture", () => {
  it("keeps every place inside its picture", () => {
    for (const [id, p] of Object.entries(PICTURES)) {
      const { l, t, r, b } = p.keep;
      expect([l, t, 1 - r, 1 - b, r - l, b - t].every((v) => v >= 0), id).toBe(true);
      for (const at of Object.values(p.things ?? {})) expect(at.length > 2 && at.every(([x, y]) => x >= 0 && y >= 0 && x <= 1 && y <= 1), id).toBe(true);
    }
  });
});

describe("what is pointed at", () => {
  it("is the thing that lies there, and not one whose corner is near", () => {
    // The red of the colours, where they hang over the end of the table behind the log.
    expect(thingAt("cabin-costly", 0.925, 0.7)).toBe("ensign");
    expect(thingAt("cabin-costly", 0.9, 0.9)).toBe("log");
    expect(thingAt("cabin-costly", 0.284, 0.75)).toBe("ball");
    expect(thingAt("cabin-costly", 0.24, 0.9)).toBe("list");
    expect(thingAt("cabin-costly", 0.6, 0.62)).toBe("sword");
    expect(thingAt("cabin-costly", 0.75, 0.17)).toBe("hat");
    expect(thingAt("cabin-costly", 0.15, 0.585)).toBe("spyglass");
    expect(thingAt("cabin-costly", 0.39, 0.21)).toBe("watch");
  });
  it("tells the ships in the window from the window, and from one another", () => {
    expect(["flagship", "sloop", "hulk", "window"].map((_, i) => thingAt("inn-day", [0.24, 0.535, 0.61, 0.42][i]!, [0.38, 0.366, 0.43, 0.15][i]!))).toEqual(["flagship", "sloop", "hulk", "window"]);
  });
  it("is nothing where nothing lies that has words", () => {
    for (const [x, y] of [[0.5, 0.83], [0.05, 0.3], [0.85, 0.4], [0.68, 0.12]] as const) expect(thingAt("cabin-costly", x, y)).toBeNull();
    expect(thingAt("cabin-paper", 0.3, 0.3)).toBeNull();
  });
  it("knows the hat and the spyglass in every cabin by night", () => {
    for (const id of ["cabin-costly", "cabin-clean", "cabin-unboarded", "cabin-unboarded-hole"]) for (const t of ["hat", "spyglass", "log", "list", "stove", "wine", "watch"]) expect(PICTURES[id]!.things![t], `${t} in ${id}`).toBeDefined();
  });
  it("offers only what the frame has words for", () => expect(thingAt("cabin-costly", 0.284, 0.75, ["list", "log"])).toBeNull());
});

describe("what a press does while the letter is sealed", () => {
  const DAYS = ["", "-clean", "-unboarded", "-unboarded-hole"];
  it("is the letter's, the wax's and the seal's, on every one of the days", () => {
    for (const d of DAYS) {
      for (const n of ["cabin-folded", "cabin-wax", "cabin-sealed"]) expect([[0.52, 0.57], [0.82, 0.57], [0.735, 0.42]].map(([x, y]) => pressed(n + d, x!, y!)), n + d).toEqual([true, true, true]);
      expect([[0.5, 0.5], [0.92, 0.53], [0.835, 0.38]].map(([x, y]) => pressed(`cabin-cover${d}`, x!, y!)), `cover${d}`).toEqual([true, true, true]);
    }
    expect(pressed("cabin-paper", 0.3, 0.5)).toBe(true);
  });
  it("is nobody's on the bare table, the candle or the log", () => {
    for (const [x, y] of [[0.1, 0.6], [0.23, 0.3], [0.8, 0.25], [0.6, 0.9]] as const) expect(pressed("cabin-wax", x, y)).toBe(false);
  });
});
