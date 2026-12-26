/**
 * The Jersey pilot carried from the career into every day of mission 2 (T219): the raid and the anchorage of the week as
 * well as the two nights, by name, and kept in the command log's header. Without him each day's options are as they were.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { raidDayOf, raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { execute } from "../../src/cli/session.ts";
import { newGame } from "../../src/cli/play.ts";
import { answering } from "../../src/present/speaker.ts";
import { coveNightOf, newCareer, type Career, type Service } from "../../src/exercise/career.ts";
import { anchorageOptionsFor, dayInHand } from "../../src/exercise/service.ts";
import { createWeek } from "../../src/exercise/week.ts";
import { chartSays } from "../../src/coast/coast.ts";

function inTheWeek(pilot?: Service["pilot"]): Career {
  const week = createWeek(3);
  week.weather[0] = { from: 280, force: 6, blow: true };
  return { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "week", landed: "landed", week, ...(pilot ? { pilot } : {}) } };
}
const started = (name: string, o: object) => {
  const r = startLevel(name, { seed: 1, autoPause: "normal", station: null, save: null, ...o });
  if ("error" in r) throw new Error(r.error);
  return r.session;
};

describe("the pilot on the two nights", () => {
  const night = (service: Service): Career => ({ ...newCareer("Thomas Hale"), service });
  it("is what the career brings to the cove, by the landing and the pickup both; with the master alone, nothing is", () => {
    expect(coveNightOf(night({ pilot: "smuggler" }))).toEqual({ pilot: true });
    expect(coveNightOf(night({ part: "pickup", pilot: "smuggler", nephewKilled: true }))).toEqual({ nephewKilled: true, pilot: true });
    for (const part of ["landing", "pickup"] as const) expect(coveNightOf(night({ part, pilot: "master" }))).toBeNull();
  });

  it("speaks by his name, and is answered by it", () => {
    for (const name of ["landing", "pickup"]) {
      const s = started(name, { cove: { pilot: true } });
      expect(execute(s, "what does the pilot say?").join("\n"), name).toMatch(/^Jean Renouf, pilot: The cove's /);
      expect(execute(s, "ask the pilot").join("\n"), name).toMatch(/^Renouf \(Pilot\): /);
    }
    expect(answering("Answer Renouf: yes; no; or a new order")).toBe(true);
  });

  it("is in the command log's header, and the game played again from it is the same game", () => {
    const g = newGame("landing", 1, { night: 28, cove: { pilot: true } } as never);
    expect(g.log.header.cove).toEqual({ pilot: true });
    const again = started("landing", { replay: g.log }).clock.world;
    expect(again.pilot).toBeDefined(); expect(again.pilot!.out).toEqual(started("landing", { night: 28, cove: { pilot: true } }).clock.world.pilot!.out);
    const none = newGame("landing", 1, { night: 28 } as never);
    expect(none.log.header).not.toHaveProperty("cove"); expect(started("landing", { replay: none.log }).clock.world.pilot).toBeUndefined();
  });

  it("is kept with a game kept between moves", () => {
    const w = started("landing", { cove: { pilot: true } }).clock.world;
    expect(structuredClone(w.pilot)).toEqual(w.pilot);
  });
});

describe("the pilot in the week's days", () => {
  it("is in the raid's options and the anchorage's when he was shipped, and they are as they were when he was not", () => {
    const anchor = (c: Career) => anchorageOptionsFor(dayInHand(c, { kind: "anchorage" }, false))!;
    expect(raidOptionsFor(inTheWeek("smuggler")).pilot).toBe(true);
    expect(anchor(inTheWeek("smuggler")).pilot).toBe(true);
    for (const none of [undefined, "master"] as const) {
      expect(raidOptionsFor(inTheWeek(none))).not.toHaveProperty("pilot");
      expect(anchor(inTheWeek(none))).not.toHaveProperty("pilot");
    }
  });

  it("in the raid's bay he puts in the rocks the chart has wrong; the master then heeds them, and the print is as it was", () => {
    const w = raidLevel(1, raidOptionsFor(inTheWeek("smuggler"))), bare = raidLevel(1, raidOptionsFor(inTheWeek()));
    expect(bare.pilot).toBeUndefined();
    const put = w.pilot!.notes.filter((n) => n.kind === "rock"), gone = w.pilot!.notes.filter((n) => n.kind === "no-rock");
    expect(put.length).toBeGreaterThan(0); expect(gone.length).toBeGreaterThan(0); expect(put.length).toBeLessThanOrEqual(8); expect(gone.length).toBeLessThanOrEqual(8); // one printed in the wrong place is both
    for (const n of put) expect(chartSays(w, n.at[0]!), n.id).toBeLessThanOrEqual(0);
    expect(w.coast!.chart).toEqual(bare.coast!.chart);
  });

  it("goes by his name, and the raid played again from its log has him", () => {
    const raid = raidDayOf(raidOptionsFor(inTheWeek("smuggler")))!;
    const s = started("raid-night", { raid }), w = s.clock.world;
    expect(w.people!.find((p) => p.role === "pilot")).toEqual({ role: "pilot", name: "Jean Renouf", short: "Renouf" });
    expect(s.meta.raid).toEqual(raid);
    expect(started("raid-night", {}).clock.world.people?.some((p) => p.role === "pilot") ?? false).toBe(false);
  });

  it("is aboard at the anchorage, with a stranger expected or none", () => {
    for (const stranger of [undefined, false as const]) {
      const w = started("anchorage", { anchorage: { ship: "Pelican", day: 1, pilot: true }, ...(stranger === false ? { stranger } : {}) }).clock.world;
      expect(w.pilot!.notes.length).toBeGreaterThan(0);
    }
  });
});
