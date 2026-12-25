/** The day in the convoy written into the career's log as events (T214, E2): who struck, who got away, the dead, the false colours. */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { because, faultsIn, knownTo, moveRegard, type CareerEvent } from "../../src/exercise/career-log.ts";
import { withDay } from "../../src/exercise/day-log.ts";
import { theDay } from "../../src/exercise/evening.ts";
import { sloopFought } from "../../src/exercise/first-command.ts";
import type { World } from "../../src/orders/world.ts";

const world = (name: string, alter: (w: World) => void = () => undefined): World => {
  const w = JSON.parse(readFileSync(new URL(`../../tools/scene/days/${name}.json`, import.meta.url), "utf8")).world as World;
  alter(w); return w;
};
const c0 = newCareer("Thomas Hale");
const logged = (w: World) => withDay(c0, theDay(w)!, w.convoy!.ended === "taken" ? { fought: sloopFought(w) } : undefined);
const day = (w: World) => logged(w).log.events.slice(c0.log.events.length);
const of = (es: CareerEvent[], kind: string) => es.filter((e) => e.kind === kind).map((e) => e.facts);

describe("the day at sea, in the career's log", () => {
  it("a costly day: the brig struck and was boarded, the lugger got away, and what it cost", () => {
    const es = day(world("costly"));
    expect(of(es, "escort-struck")).toEqual([{ vessel: "Vigilante", rig: "gun-brig" }]);
    expect(of(es, "escort-got-away")).toEqual([{ vessel: "Furet", rig: "lugger" }]);
    expect(of(es, "people-lost")).toEqual([{ killed: 15, wounded: 38, heavy: true }]);
    expect(of(es, "fired-under-false-colours")).toEqual([]);
    expect(es.every((e) => e.when === "first-command")).toBe(true);
  });

  it("a clean day: both struck, in the order they did, one of them never boarded, and a prize", () => {
    const es = day(world("clean")), struck = es.filter((e) => e.kind === "escort-struck");
    expect(struck.map((e) => e.facts!.vessel).sort()).toEqual(["Furet", "Vigilante"]);
    expect(of(es, "escort-not-possessed")).toEqual([{ vessel: "Furet", rig: "lugger" }]);
    expect(struck[0]!.t).toBeGreaterThan(0);
    expect(struck[0]!.t).toBeLessThanOrEqual(struck[1]!.t!);
    expect(of(es, "prize-taken")).toEqual([{ vessel: "Marie-Jeanne", rig: "chasse-marée" }]);
    expect(of(es, "escort-got-away")).toEqual([]);
  });

  it("a prize had back by the enemy, one that made off after striking, and guns fired under a false flag", () => {
    const es = day(world("clean", (w) => {
      const [a, b] = w.convoy!.vessels.filter((x) => x.role === "merchant");
      delete a!.state; a!.retakenBy = "Furet"; delete b!.state; b!.ranAfterStriking = true;
      w.convoy!.firedUnderFalseColours = true; w.convoy!.firedUnder = "french";
    }));
    expect(of(es, "prize-retaken")).toMatchObject([{ by: "Furet" }]);
    expect(of(es, "prize-ran")).toHaveLength(1);
    expect(of(es, "fired-under-false-colours")).toEqual([{ colours: "French" }]);
  });

  it("the sloop taken is an event too, and whether she was fought", () => {
    expect(of(day(world("costly", (w) => { w.convoy!.ended = "taken"; })), "sloop-taken")).toEqual([{ fought: true }]);
  });

  it("his people saw it, and nobody ashore knows of it yet: it moves no one", () => {
    const c = logged(world("costly")), away = c.log.events.find((e) => e.kind === "escort-got-away")!;
    expect(knownTo(c, "first-lieutenant")).toContainEqual({ event: away, accounts: [{ of: away.id, to: "people", how: "saw" }] });
    expect(knownTo(c, "carrow").map((k) => k.event.kind)).not.toContain("escort-got-away");
    expect(because(c, "carrow")).toEqual([]);
    expect(c.log.consequences).toEqual(c0.log.consequences);
    // What his people all saw is account enough to move any of them, and is not written twice.
    const n = c.log.accounts.length;
    moveRegard(c, "master", -1, away.id, "saw");
    expect(c.log.accounts).toHaveLength(n);
    expect(faultsIn(c)).toEqual([]);
  });
});
