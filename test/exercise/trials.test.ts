/**
 * The sea-trials library: each trial is a seeded scenario with buoys, a course (or a station to
 * keep) and a par, the master's own time. The par runs double as the test that the coded master
 * can sail every trial cleanly.
 */
import { describe, expect, it } from "vitest";
import { rayCrossing } from "../../src/core/marks.ts";
import { pointToSegment } from "../../src/core/shapes.ts";
import { legRay, waypoint } from "../../src/exercise/course.ts";
import { computePar } from "../../src/exercise/par.ts";
import { createTrial, TRIALS } from "../../src/exercise/trials.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { stepWorld, type GameEvent, ours } from "../../src/orders/world.ts";

const names = Object.keys(TRIALS);

describe("the sea-trials library", () => {
  it("has the five trials and the tidal variant, the hoy, the boat to follow, the great guns at a mark and the sham fight", () => {
    expect(names).toEqual(["windward-leeward", "out-and-back", "out-and-back-tide", "triangle", "narrows", "bring-to", "hoy", "boat", "great-guns", "sham-fight"]);
  });

  it("every trial sets out buoys and names only buoys that are there", () => {
    for (const name of names) {
      const w = createTrial(name, 1, { par: false });
      expect(w.objects.length, name).toBeGreaterThan(0);
      expect(w.exercise?.trial).toBe(name);
      const ids = new Set(w.objects.map((o) => o.id));
      const ex = w.exercise!;
      const named = ex.kind === "course"
        ? [...ex.course.start, ...ex.course.finish, ...ex.course.legs.flatMap((l) => (l.kind === "mark" ? [l.mark] : l.ends))]
        : ex.kind === "station" ? [ex.station.object, ...(ex.station.start ?? [])]
        : ex.kind === "lead" ? [ex.leading.mark]
        : ex.kind === "mark" ? [ex.mark.target]
        : ex.kind === "engage" ? [...ex.engage.start]
        : ex.kind === "pilotage" ? []
        : [ex.boarding.vessel, ex.boarding.buoy, ...ex.boarding.start];
      for (const id of named) expect(ids.has(id), `${name}: ${id}`).toBe(true);
    }
  });

  it("the tidal variant has a stream running; the others are slack water", () => {
    expect(Math.hypot(createTrial("out-and-back-tide", 1, { par: false }).current.east, createTrial("out-and-back-tide", 1, { par: false }).current.north)).toBeGreaterThan(0.5);
    expect(createTrial("out-and-back", 1, { par: false }).current).toEqual({ east: 0, north: 0 });
  });

  for (const name of names) {
    it(`par: the master sails "${name}" cleanly, touching nothing`, () => {
      const w = createTrial(name, 1, { par: false });
      const par = computePar(w);
      expect(par.time, name).not.toBeNull();
      expect(par.touches, name).toBe(0);
      expect(par.time!, name).toBeGreaterThan(3 * 60);
      expect(par.time!, name).toBeLessThan(2.5 * 3600);
    });
  }

  it("par is the same for the same seed, and computing it does not change the player's world", () => {
    const a = createTrial("out-and-back", 3, { par: false });
    const before = JSON.stringify({ ship: ours(a).ship, t: a.t, rng: a.rng.getState() });
    const p1 = computePar(a).time, p2 = computePar(createTrial("out-and-back", 3, { par: false })).time;
    expect(p1).toBe(p2);
    expect(JSON.stringify({ ship: ours(a).ship, t: a.t, rng: a.rng.getState() })).toBe(before);
  });
});

describe("judging a trial in the world", () => {
  /** Let the master sail it, collecting events. */
  function sailIt(name: string, minutes: number, tamper?: (w: ReturnType<typeof createTrial>, ev: GameEvent[]) => void) {
    const w = createTrial(name, 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "sail-course" });
    const events: GameEvent[] = [];
    for (let i = 0; i < minutes * 120 && !w.exercise!.progress.finished; i++) {
      const ev = stepWorld(w);
      events.push(...ev);
      tamper?.(w, ev);
    }
    return { w, events };
  }

  it("the clock starts at the line; marks and the finish are reported with the time", () => {
    const { w, events } = sailIt("windward-leeward", 150);
    const types = events.map((e) => e.type).filter((t) => ["StartCrossed", "MarkRounded", "GatePassed", "Finished"].includes(t));
    expect(types).toEqual(["StartCrossed", "GatePassed", "MarkRounded", "GatePassed", "Finished"]);
    const fin = events.find((e) => e.type === "Finished")!;
    expect(fin.significance).toBe(3);
    expect(fin.data!.elapsed).toBeCloseTo(w.exercise!.progress.finishT! - w.exercise!.progress.startT!, 6);
  });

  it("a finished trial carries its result: accomplished inside the time, and graded against par", () => {
    const { w } = sailIt("out-and-back", 90, (world, ev) => {
      if (ev.some((e) => e.type === "StartCrossed")) { world.exercise!.par = 3600; world.exercise!.limit = 5400; }
    });
    const r = w.exercise!.result!;
    expect(r).toMatchObject({ trial: "out-and-back", accomplished: true, reason: null, touches: 0, par: 3600, limit: 5400 });
    expect(r.total).toBe(r.elapsed);
    expect(r.grade).toBe(r.total! <= 3600 ? "highly creditable" : r.total! <= 3600 * 1.15 ? "creditable" : "satisfactory");
  });

  it("touching a mark after the start adds fifteen minutes", () => {
    let moved = false;
    const { w, events } = sailIt("out-and-back", 5, (world, ev) => {
      if (!moved && ev.some((e) => e.type === "StartCrossed")) {
        moved = true;
        const buoy = world.objects.find((o) => o.id === "1")!;
        // Lay No. 1 right under her bows.
        buoy.x = ours(world).ship.x + 25 * Math.sin((ours(world).ship.heading * Math.PI) / 180);
        buoy.y = ours(world).ship.y + 25 * Math.cos((ours(world).ship.heading * Math.PI) / 180);
      }
    });
    expect(events.some((e) => e.type === "ContactStarted")).toBe(true);
    expect(events.find((e) => e.type === "PenaltyTaken")?.data).toMatchObject({ object: "1", seconds: 900 });
    expect(w.exercise!.progress.penalties).toBe(900);
  });

  it("bring-to: the clock waits for her to cross the start line, seven cables to leeward of the boat", () => {
    const w = createTrial("bring-to", 1, { par: false });
    const ex = w.exercise!;
    if (ex.kind !== "station") throw new Error("a station trial");
    expect(ex.progress.started).toBe(false);
    const [a, b] = ex.station.start!.map((id) => w.objects.find((o) => o.id === id)!);
    expect(a!.name).toBe("the larboard start buoy");
    expect(b!.name).toBe("the starboard start buoy");
    const boat = w.objects.find((o) => o.id === "boat")!;
    expect(Math.hypot((a!.x + b!.x) / 2 - boat.x, (a!.y + b!.y) / 2 - boat.y) / 185.2).toBeCloseTo(7, 1);
  });

  it("bring-to: the station is two cables about the mark boat, held three minutes", () => {
    const ex = createTrial("bring-to", 1, { par: false }).exercise!;
    if (ex.kind !== "station") throw new Error("a station trial");
    expect(ex.station.within / 185.2).toBeCloseTo(2, 5);
    expect(ex.station.hold).toBe(180);
  });

  // UAT 2026-12-05: on seed 2 a backing wind had him heave to from to leeward of the boat, and he
  // never took his station; on seed 5 he drifted down onto the boat. He must allow for the way she
  // carries while the courses are clewed up and the main topsail backed.
  it("bring-to: the master takes his station on every seed, clear of the boat", () => {
    for (let seed = 1; seed <= 8; seed++) {
      const w = createTrial("bring-to", seed, { par: false });
      issueOrder(w, { kind: "make-sail", preset: "plain sail" });
      issueOrder(w, { kind: "bring-to", target: "boat", name: "the mark boat" });
      const boat = w.objects.find((o) => o.id === "boat")!;
      const events: GameEvent[] = [];
      let closest = Infinity; // once hove to: drifting down, she keeps clear of the boat
      for (let i = 0; i < 2 * 3600 * 2 && !w.exercise!.progress.finished; i++) {
        events.push(...stepWorld(w));
        if (ours(w).crew.manoeuvre?.kind === "heave-to") closest = Math.min(closest, Math.hypot(ours(w).ship.x - boat.x, ours(w).ship.y - boat.y));
      }
      expect(w.exercise!.progress.finished, `seed ${seed}`).toBe(true);
      expect(events.filter((e) => e.type === "ContactStarted"), `seed ${seed}`).toEqual([]);
      expect(closest, `seed ${seed}: closest to the boat hove to (m)`).toBeGreaterThan(50);
    }
  });

  it("bring-to: heave to by the mark boat and hold station three minutes", () => {
    const w = createTrial("bring-to", 1, { par: false });
    issueOrder(w, { kind: "make-sail", preset: "plain sail" });
    issueOrder(w, { kind: "bring-to", target: "boat", name: "the mark boat" });
    const events: GameEvent[] = [];
    for (let i = 0; i < 60 * 120 && !w.exercise!.progress.finished; i++) events.push(...stepWorld(w));
    expect(events.some((e) => e.type === "StationTaken")).toBe(true);
    expect(events.find((e) => e.type === "Finished")).toBeDefined();
  });

  it("no mark is rounded by sailing straight from the waypoint before it to the one after", () => {
    // The string rule judges a mark by a ray from it. If the straight line between its
    // neighbours already crosses that ray the right way, the mark asks nothing of her. A line
    // that runs into the mark (the narrows' buoys lie in a row) is no free pass: she must go round.
    for (const name of names) {
      const w = createTrial(name, 1, { par: false });
      const ex = w.exercise!;
      if (ex.kind !== "course") continue;
      ex.course.legs.forEach((leg, i) => {
        if (leg.kind !== "mark") return;
        const mark = w.objects.find((o) => o.id === leg.mark)!;
        const prev = waypoint(ex.course, w.objects, i - 1), next = waypoint(ex.course, w.objects, i + 1);
        if (pointToSegment(mark, prev, next) < ex.course.clearance) return;
        expect(rayCrossing(mark, legRay(ex.course, w.objects, i), leg.side, prev, next), `${name} No. ${leg.mark}`).not.toBe(1);
      });
    }
  });

  it("the triangle's start line lies open to the starboard tack from close-hauled to a beam reach", () => {
    // A line square to the wind can be crossed toward the weather mark only on the 25-odd degrees
    // between close-hauled and a beam reach, and then at a slant of a few degrees. The mark boat
    // lies to leeward of the pin instead, so the line faces her starboard-tack approach.
    for (const heading of [343, 330, 315]) {
      const w = createTrial("triangle", 1, { par: false });
      const [a, b] = ["boat", "pin"].map((id) => w.objects.find((o) => o.id === id)!);
      const mid = { x: (a!.x + b!.x) / 2, y: (a!.y + b!.y) / 2 }, h = (heading * Math.PI) / 180, back = 3 * 185.2;
      ours(w).ship.x = mid.x - back * Math.sin(h);
      ours(w).ship.y = mid.y - back * Math.cos(h);
      ours(w).ship.heading = heading;
      issueOrder(w, { kind: "steer", heading });
      const events: GameEvent[] = [];
      for (let i = 0; i < 8 * 120 && !w.exercise!.progress.started; i++) events.push(...stepWorld(w));
      expect(w.exercise!.progress.started, `heading ${heading}`).toBe(true);
      expect(events.filter((e) => e.type === "ContactStarted"), `heading ${heading}`).toEqual([]);
    }
  });

  it("left alone, or with only more sail made, she crosses the start line well inside its ends", () => {
    for (const name of ["windward-leeward", "triangle", "out-and-back", "narrows", "bring-to"]) {
      for (const plain of [false, true]) {
        const w = createTrial(name, 1, { par: false });
        if (plain) issueOrder(w, { kind: "make-sail", preset: "plain sail" });
        const events: GameEvent[] = [];
        for (let i = 0; i < 15 * 120 && !w.exercise!.progress.started; i++) events.push(...stepWorld(w));
        expect(w.exercise!.progress.started, `${name}${plain ? " with plain sail" : ""}`).toBe(true);
        const ex = w.exercise!;
        // Where she crossed: well inside both ends (a cable-wide margin of 50 m at either end).
        const [a, b] = (ex.kind === "course" ? ex.course.start : ex.kind === "board" ? ex.boarding.start : ex.kind === "station" ? ex.station.start! : []).map((id) => w.objects.find((o) => o.id === id)!);
        const len = Math.hypot(b!.x - a!.x, b!.y - a!.y);
        const f = ((ours(w).ship.x - a!.x) * (b!.x - a!.x) + (ours(w).ship.y - a!.y) * (b!.y - a!.y)) / (len * len);
        expect(f * len, `${name}${plain ? " with plain sail" : ""}`).toBeGreaterThan(50);
        expect((1 - f) * len, `${name}${plain ? " with plain sail" : ""}`).toBeGreaterThan(50);
        expect(events.filter((e) => e.type === "ContactStarted")).toEqual([]);
      }
    }
  });

  it("allows half as long again as the master's time, to the next half hour", () => {
    const w = createTrial("windward-leeward", 1);
    const par = w.exercise!.par!;
    expect(w.exercise!.limit).toBe(Math.ceil((par * 1.5) / 1800) * 1800);
    expect(createTrial("windward-leeward", 1, { par: false }).exercise!.limit).toBeNull();
  });

  it("warns once when the time allowed runs out, and a finish after it is outside the time", () => {
    const { events } = sailIt("out-and-back", 60, (world, ev) => {
      if (ev.some((e) => e.type === "StartCrossed")) world.exercise!.limit = 120;
    });
    const expired = events.filter((e) => e.type === "TimeExpired");
    expect(expired).toHaveLength(1);
    expect(expired[0]!.significance).toBe(3);
    expect(events.find((e) => e.type === "Finished")!.data).toMatchObject({ withinLimit: false });
  });
});

describe("par, worked out once for a trial and a seed (decisions.md, 2026-12-17)", () => {
  it("is the same each time the trial is begun, and no world shares another's", () => {
    const fight = (seed: number) => {
      const ex = createTrial("sham-fight", seed).exercise!;
      if (ex.kind !== "engage") throw new Error("the sham fight is an engagement");
      return ex;
    };
    const a = fight(2), b = fight(2);
    expect(b.par).toBe(a.par);
    expect(b.limit).toBe(a.limit);
    expect(b.parEngage).toEqual(a.parEngage);
    if (a.parEngage) expect(b.parEngage).not.toBe(a.parEngage);
    expect(fight(3).par).not.toBe(undefined);
  });
});
