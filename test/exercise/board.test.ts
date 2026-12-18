/**
 * The working-up board (docs/design/working-up.md): every trial as a station on one sea, laid
 * from the day's wind; a trial begins when she crosses its start line or when ordered, and can be
 * abandoned; each day's results are kept.
 */
import { describe, expect, it } from "vitest";
import { abandonTrial, beginStation, endDay, placeAtStation, createBoard, dayWind, findStation, partOfStation, progressNow, stationOf, BOARD_STATIONS } from "../../src/exercise/board.ts";
import { waypoint } from "../../src/exercise/course.ts";
import { newProgress, progressAfter } from "../../src/exercise/progress.ts";
import { stepWorld, type GameEvent, type World, ours } from "../../src/orders/world.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { contextFor } from "../../src/command/context.ts";
import { findMark, parseMark } from "../../src/command/slots.ts";
import { parseClause } from "../../src/command/lexicon.ts";
import { norm180 } from "../../src/core/angles.ts";
import type { Pt } from "../../src/core/shapes.ts";

const board = (opts: { wind?: number } = {}) => createBoard(1, { par: false, ...opts });
const abandoned = (trial: string) => ({ trial, title: trial, accomplished: false, grade: null, reason: "abandoned" as const, elapsed: null, penalties: 0, total: null, touches: 0, par: null, limit: null, splits: [] });
const obj = (w: World, id: string) => w.objects.find((o) => o.id === id)!;
const bearing = (a: Pt, b: Pt) => (Math.atan2(b.x - a.x, b.y - a.y) * 180) / Math.PI;

/** Distance from p to the segment ab. */
function toSegment(p: Pt, a: Pt, b: Pt): number {
  const dx = b.x - a.x, dy = b.y - a.y, len2 = dx * dx + dy * dy;
  const f = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2));
  return Math.hypot(p.x - a.x - f * dx, p.y - a.y - f * dy);
}

describe("the working-up board", () => {
  it("lays out every trial but the tidal one as a station, with the ship at the rendezvous and no trial begun", () => {
    const w = board();
    expect(w.board!.stations.map((s) => s.id)).toEqual(["windward-leeward", "out-and-back", "triangle", "narrows", "bring-to"]);
    expect(BOARD_STATIONS.map((s) => s.trial)).not.toContain("out-and-back-tide");
    expect(w.exercise).toBeNull();
    const r = obj(w, "rendezvous");
    expect(Math.hypot(ours(w).ship.x - r.x, ours(w).ship.y - r.y)).toBeLessThan(600);
    // Every other object belongs to a station, by its id.
    for (const o of w.objects) if (o.id !== "rendezvous") expect(w.board!.stations.map((s) => s.id)).toContain(stationOf(o.id));
  });

  it("the first day's wind is the trials' north-east; later days differ, and each is fixed by the seed", () => {
    expect(dayWind(1, 1)).toBe(45);
    expect(dayWind(1, 2)).toBe(dayWind(1, 2));
    const winds = new Set([2, 3, 4, 5, 6].map((d) => dayWind(1, d)));
    expect(winds.size).toBeGreaterThan(2);
    expect(createBoard(1, { par: false, day: 2 }).board!.wind).toBe(dayWind(1, 2));
  });

  it("lays each course from the day's wind: the weather mark is always to windward of the start", () => {
    for (const wind of [45, 160, 270]) {
      const w = board({ wind });
      expect(w.wind.meanDir).toBe(wind);
      const wl = w.board!.stations.find((s) => s.id === "windward-leeward")!.exercise;
      if (wl.kind !== "course") throw new Error("a course");
      const line = waypoint(wl.course, w.objects, -1);
      expect(Math.abs(norm180(bearing(line, obj(w, "windward-leeward/1")) - wind))).toBeLessThan(1);
    }
  });

  it("no station's buoys lie near another station's course, whatever the wind", () => {
    for (const wind of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const w = board({ wind });
      for (const s of w.board!.stations) {
        const ex = s.exercise;
        const path = ex.kind === "course"
          ? Array.from({ length: ex.course.legs.length + 2 }, (_, k) => waypoint(ex.course, w.objects, k - 1))
          : [s.start, obj(w, ex.kind === "board" ? ex.boarding.vessel : ex.kind === "lead" ? ex.leading.mark : ex.kind === "mark" ? ex.mark.target : ex.kind === "engage" ? ex.engage.start[0] : ex.kind === "pilotage" ? "" : ex.station.object)];
        path.unshift(s.start);
        for (const o of w.objects) {
          if (stationOf(o.id) === s.id) continue;
          const d = Math.min(...path.slice(1).map((p, i) => toSegment(o, path[i]!, p)));
          expect(d, `${o.id} near the ${s.id} course, wind ${wind}`).toBeGreaterThan(4 * 185.2);
        }
      }
    }
  });

  it("crossing a station's start line begins that trial, and the clock starts", () => {
    const w = board();
    placeAtStation(w, "windward-leeward");
    const events: GameEvent[] = [];
    for (let i = 0; i < 2400 && !events.some((e) => e.type === "StartCrossed"); i++) events.push(...stepWorld(w));
    expect(events.some((e) => e.type === "StartCrossed")).toBe(true);
    expect(w.exercise!.trial).toBe("windward-leeward");
    expect(w.exercise!.progress.started).toBe(true);
  });

  it("a trial can be begun by order, and only one at a time; abandoning it records it not accomplished", () => {
    const w = board();
    expect(beginStation(w, "narrows")).toBeNull();
    expect(w.exercise!.trial).toBe("narrows");
    expect(w.exercise!.progress.started).toBe(false); // the clock still starts at the line
    w.exercise!.progress.started = true;
    w.exercise!.progress.startT = 0;
    expect(beginStation(w, "triangle")).toMatch(/narrows/i);
    expect(abandonTrial(w)).toMatchObject({ trial: "narrows", accomplished: false, reason: "abandoned" });
    expect(w.exercise).toBeNull();
    expect(w.board!.results.map((r) => r.reason)).toEqual(["abandoned"]);
    expect(abandonTrial(w)).toBeNull();
  });

  it("bring to has a start line too: crossing it with no trial in hand begins it and starts the clock", () => {
    const w = board();
    placeAtStation(w, "bring-to");
    expect(w.exercise).toBeNull();
    const events: GameEvent[] = [];
    for (let i = 0; i < 2400 && !events.some((e) => e.type === "StartCrossed"); i++) events.push(...stepWorld(w));
    expect(w.exercise!.trial).toBe("bring-to");
    expect(w.exercise!.progress).toMatchObject({ started: true, startT: w.t });
  });

  it("bring to begun by order from the rendezvous starts its clock at its start line, not at once", () => {
    const w = board();
    beginStation(w, "bring-to");
    const ex = w.exercise!;
    if (ex.kind !== "station") throw new Error("a station trial");
    expect(ex.progress.started).toBe(false);
    expect(ex.station.start).toEqual(["bring-to/start-l", "bring-to/start-r"]);
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "bring-to", target: "bring-to/boat", name: "the mark boat" });
    for (let i = 0; i < 150 * 60 && !ex.progress.started; i++) stepWorld(w);
    expect(ex.progress.started).toBe(true);
    // She is at the line: about seven cables short of the boat.
    const boat = obj(w, "bring-to/boat");
    expect(Math.hypot(ours(w).ship.x - boat.x, ours(w).ship.y - boat.y) / 185.2).toBeCloseTo(7, 0);
  });

  it("finds a station by its name", () => {
    const b = board().board!;
    expect(findStation(b, "the narrows")!.id).toBe("narrows");
    expect(findStation(b, "windward and leeward")!.id).toBe("windward-leeward");
    expect(findStation(b, "bring to")!.id).toBe("bring-to");
    expect(findStation(b, "triangle")!.id).toBe("triangle");
    expect(findStation(b, "the moon")).toBeNull();
  });

  it("a finished trial's result goes into the day's results", () => {
    const w = board();
    placeAtStation(w, "out-and-back");
    beginStation(w, "out-and-back");
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "sail-course" });
    for (let i = 0; i < 120 * 90 && !w.exercise!.result; i++) stepWorld(w);
    expect(w.board!.results).toHaveLength(1);
    expect(w.board!.results[0]).toMatchObject({ trial: "out-and-back", accomplished: true });
  });

  it("touching another station's buoy on passage is noted for the day, with no penalty", () => {
    const w = board();
    const b = obj(w, "narrows/1");
    ours(w).ship.heading = 90;
    ours(w).ship.x = b.x - 40;
    ours(w).ship.y = b.y;
    const events: GameEvent[] = [];
    for (let i = 0; i < 60; i++) events.push(...stepWorld(w));
    expect(events.some((e) => e.type === "ContactStarted")).toBe(true);
    expect(events.some((e) => e.type === "PenaltyTaken")).toBe(false);
    expect(w.board!.passage.map((p) => p.object)).toContain("narrows/1");
  });

  it("with several mark boats in sight, the trial in hand's has the plain name; the others answer to their station's", () => {
    const w = board();
    const o = obj(w, "narrows/boat");
    ours(w).ship.x = o.x - 300;
    ours(w).ship.y = o.y - 300;
    // Before a trial is begun, the nearest answers.
    expect(parseMark("the mark boat", contextFor(w))).toBe("narrows/boat");
    beginStation(w, "out-and-back");
    const ctx = contextFor(w);
    expect(ctx.marks.filter((m) => /\/boat$/.test(m.id)).length).toBeGreaterThan(1);
    expect(parseMark("the mark boat", ctx)).toBe("out-and-back/boat");
    expect(parseMark("narrows mark boat", ctx)).toBe("narrows/boat");
    expect(parseMark("narrows boat", ctx)).toBe("narrows/boat");
    // The names are unique, so a mark named inside a longer line is found too.
    expect(findMark("make for the mark boat", ctx)).toBe("out-and-back/boat");
  });
});

describe("the rendezvous in the captain's orders", () => {
  it("can be named out of sight, as the rendezvous or the anchorage", () => {
    const w = board();
    placeAtStation(w, "triangle"); // some four and a half miles off: the boat is out of sight
    const ctx = contextFor(w);
    expect(ctx.marks.some((m) => m.id === "rendezvous")).toBe(true);
    for (const line of ["make for the rendezvous", "stand in for the anchorage", "return to the rendezvous"]) {
      expect(parseClause(line, ctx), line).toMatchObject({ status: "exact", intent: { kind: "make-for", target: "rendezvous" } });
    }
  });
});

describe("the board and saved progress", () => {
  it("a new day follows the last one saved, in that day's wind, and knows what was done before", () => {
    const progress = progressAfter(newProgress("Apollo"), 2, 90, [
      { trial: "narrows", title: "The narrows", accomplished: true, grade: "creditable", reason: null, elapsed: 3000, penalties: 0, total: 3000, touches: 0, par: 2800, limit: 5400, splits: [] },
    ]);
    const w = createBoard(1, { par: false, progress });
    expect(w.board!.day).toBe(3);
    expect(w.board!.wind).toBe(dayWind(1, 3));
    expect(w.board!.progress).toEqual(progress);
    expect(createBoard(1, { par: false }).board!.progress).toEqual(newProgress("Apollo"));
  });
});

describe("the close of the day", () => {
  const begun = (w: World, id: string) => {
    beginStation(w, id);
    w.exercise!.progress.started = true;
    w.exercise!.progress.startT = 0;
  };

  it("ending the day cuts short the exercise in hand, and the Port Admiral writes", () => {
    const w = board();
    begun(w, "narrows");
    endDay(w, "dismissed");
    expect(w.board!.ended).toEqual({ t: w.t, how: "dismissed" });
    expect(w.exercise).toBeNull();
    expect(w.board!.results.map((r) => [r.trial, r.reason])).toEqual([["narrows", "day ended"]]);
    expect(w.board!.letters.map((l) => l.from)).toEqual(["the Port Admiral"]);
    const p = progressNow(w);
    expect(p.letters).toHaveLength(1);
    expect(p.tasks["narrows"]).toMatchObject({ accomplished: false, attempts: 1 });
    endDay(w, "dismissed"); // a second time changes nothing
    expect(w.board!.letters).toHaveLength(1);
  });

  it("a day with nothing attempted writes no letter and does not count as a day", () => {
    const w = board();
    endDay(w, "dismissed");
    expect(w.board!.letters).toEqual([]);
    expect(progressNow(w)).toEqual(w.board!.progress);
    expect(createBoard(1, { par: false, progress: progressNow(w) }).board!.day).toBe(1);
  });

  it("arriving at the rendezvous under orders to make for it ends the day", () => {
    const w = board();
    w.board!.results.push(abandoned("triangle"));
    issueOrder(w, { kind: "make-for", target: "rendezvous", name: "the rendezvous boat" });
    const events: GameEvent[] = [];
    for (let i = 0; i < 2400 && !events.some((e) => e.type === "DayEnded"); i++) events.push(...stepWorld(w));
    const ended = events.find((e) => e.type === "DayEnded")!;
    expect(ended).toMatchObject({ significance: 3, data: { how: "arrived", letters: 1 } });
    expect(w.board!.ended?.how).toBe("arrived");
    const boat = obj(w, "rendezvous");
    expect(Math.hypot(ours(w).ship.x - boat.x, ours(w).ship.y - boat.y)).toBeLessThanOrEqual(185.2 + 1);
  });

  it("passing close by the rendezvous without that order does not end the day", () => {
    const w = board();
    const boat = obj(w, "rendezvous");
    ours(w).ship.x = boat.x - 100;
    ours(w).ship.y = boat.y + 60;
    ours(w).ship.heading = 90;
    const events: GameEvent[] = [];
    for (let i = 0; i < 120; i++) events.push(...stepWorld(w));
    expect(events.some((e) => e.type === "DayEnded")).toBe(false);
    expect(w.board!.ended).toBeNull();
  });

  it("once the day has ended, crossing a start line begins nothing", () => {
    const w = board();
    endDay(w, "dismissed");
    placeAtStation(w, "bring-to");
    for (let i = 0; i < 2400; i++) stepWorld(w);
    expect(w.exercise).toBeNull();
  });
});

describe("par on the board", () => {
  it("each station's par is the master's time from its start, and the time allowed follows from it", () => {
    const w = createBoard(1);
    for (const s of w.board!.stations) {
      expect(s.exercise.par, s.id).not.toBeNull();
      expect(s.exercise.limit).toBe(Math.ceil((s.exercise.par! * 1.5) / 1800) * 1800);
    }
  });
});

describe("the parts of working up (the user's day 1 and day 2 of the shake-down)", () => {
  const done = (...trials: string[]) => progressAfter(newProgress("Apollo"), 1, 45, trials.map((t) => ({ ...abandoned(t), accomplished: true, grade: "creditable" as const, reason: null, total: 3000, elapsed: 3000 })));
  const PART1 = ["windward-leeward", "out-and-back", "triangle", "narrows", "bring-to"];

  it("the first part is the exercises under sail; the second begins with boarding the hoy", () => {
    expect(BOARD_STATIONS.filter((s) => s.part === 1).map((s) => s.trial)).toEqual(PART1);
    expect(BOARD_STATIONS.filter((s) => s.part === 2).map((s) => s.trial)).toEqual(["hoy", "boat"]);
  });

  it("each day's board holds the first part with anything still wanting", () => {
    expect(board().board!.part).toBe(1);
    const four = createBoard(1, { par: false, progress: done(...PART1.slice(0, 4)) });
    expect(four.board!.part).toBe(1);
    expect(four.board!.stations.map((s) => s.id)).toEqual(PART1);
    const second = createBoard(1, { par: false, progress: done(...PART1) });
    expect(second.board!.part).toBe(2);
    expect(second.board!.stations.map((s) => s.id)).toEqual(["hoy", "boat"]);
    expect(second.objects.map((o) => o.id).sort()).toEqual(["boat/boat", "hoy/buoy", "hoy/hoy", "hoy/start-l", "hoy/start-r", "rendezvous"]);
  });

  it("with every part done, the last part is laid again for practice", () => {
    const w = createBoard(1, { par: false, progress: { ...done(...PART1, "hoy"), complete: true } });
    expect(w.board!.part).toBe(2);
  });

  it("the hoy's angle to the wind is drawn for each day: 80 to 150 degrees, either tack, fixed by the seed", () => {
    const offs = [2, 3, 4, 5, 6, 7, 8, 9].map((day) => {
      const w = createBoard(3, { par: false, progress: done(...PART1), day });
      const ex = w.board!.stations[0]!.exercise;
      if (ex.kind !== "board") throw new Error("not a boarding");
      return ex.boarding.offWind;
    });
    for (const o of offs) {
      expect(Math.abs(o)).toBeGreaterThanOrEqual(80);
      expect(Math.abs(o)).toBeLessThanOrEqual(150);
    }
    expect(offs.some((o) => o > 0) && offs.some((o) => o < 0)).toBe(true);
    const again = createBoard(3, { par: false, progress: done(...PART1), day: 5 }).board!.stations[0]!.exercise;
    expect(again.kind === "board" && again.boarding.offWind).toBe(offs[3]);
  });

  it("the hoy lies down the wind from the rendezvous; crossing her start line begins the boarding, and she slips", () => {
    const w = createBoard(1, { par: false, progress: done(...PART1), day: 2 });
    const b = w.board!, hoy = obj(w, "hoy/hoy");
    expect(Math.abs(norm180(bearing(b.rendezvous, hoy) - (b.wind + 180)))).toBeLessThan(30);
    placeAtStation(w, "hoy");
    expect(beginStation(w, "hoy")).toBeNull();
    issueOrder(w, { kind: "sail-course" });
    const seen: string[] = [];
    for (let i = 0; i < 2400 && !seen.includes("QuarrySlipped"); i++) seen.push(...stepWorld(w).map((e) => e.type));
    expect(seen).toContain("StartCrossed");
    expect(seen).toContain("QuarrySlipped");
    expect(w.exercise?.trial).toBe("hoy");
  });
});


describe("a station named for UAT", () => {
  it("names the part that holds it, so the board can be laid with it: the hoy is in the second", () => {
    expect(partOfStation("hoy")).toBe(2);
    expect(partOfStation("the narrows")).toBe(1);
    expect(partOfStation("windward and leeward")).toBe(1);
    expect(partOfStation("nowhere")).toBeNull();
    expect(createBoard(1, { par: false, part: 2 }).board!.stations.map((s) => s.id)).toEqual(["hoy", "boat"]);
    expect(partOfStation("sham fight")).toBe(3);
    expect(partOfStation("great guns")).toBe(3);
  });
});

describe("the third part: the great guns (gunnery.md, D11)", () => {
  const circe = (w: World) => w.ships.find((v) => v.id === "circe");

  it("lays the mark and the sham fight, the Circe hove to at her berth two miles beyond its line all day", () => {
    const w = createBoard(1, { par: false, part: 3 });
    expect(w.board!.stations.map((s) => s.id)).toEqual(["great-guns", "sham-fight"]);
    const c = circe(w)!, ex = w.board!.stations[1]!.exercise;
    if (ex.kind !== "engage") throw new Error("a sham fight");
    const [a, b] = ex.engage.start.map((id) => w.objects.find((o) => o.id === id)!);
    const mid = { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 };
    expect(Math.hypot(c.ship.x - mid.x, c.ship.y - mid.y) / 1852).toBeGreaterThan(1.9);
    expect(captainOf(c)!.fighting).toBe(false);
    for (let i = 0; i < 120; i++) stepWorld(w);
    expect(Math.abs(c.ship.u)).toBeLessThan(0.6); // still lying to
  });

  it("issues the mark's shot as it is begun, and the sham fight's blank for both ships, the Circe put back at her berth, fresh", () => {
    const w = createBoard(1, { par: false, part: 3 });
    expect(beginStation(w, "great-guns")).toBeNull();
    expect(gunsOf(ours(w)).powder).toMatchObject({ blank: false });
    abandonTrial(w);
    const c = circe(w)!, berth = { x: c.ship.x, y: c.ship.y };
    c.ship.x += 500;
    expect(beginStation(w, "sham-fight")).toBeNull();
    expect(gunsOf(ours(w)).powder).toMatchObject({ blank: true });
    const again = circe(w)!;
    expect(again.ship.x).toBeCloseTo(berth.x, 0);
    expect(gunsOf(again).powder).toMatchObject({ blank: true });
    expect(gunsOf(ours(w)).target).toBe("circe");
  });

  it("works out the sham fight's par on the board, with the Circe in the master's own world", () => {
    const w = createBoard(1, { part: 3 });
    for (const s of w.board!.stations) expect(s.exercise.par, s.id).not.toBeNull();
  }, 300_000);
});
