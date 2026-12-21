/**
 * T150 item 2: the period's words for one sail of several, in orders (docs/design/strange-sails-lettered.md): headmost
 * and sternmost along their course, weathermost and leewardmost by the wind, largest and smallest, and "the chase".
 * Worked out from our book when the order is given.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { pickBy } from "../../src/orders/superlatives.ts";
import { envOf, ours, type World } from "../../src/orders/world.ts";

/** Two chasse-marées made out, sailing east, the Deux-Frères a mile ahead of the Marie-Jeanne and to windward of her. */
function inCompany(): { s: Session; w: World } {
  const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
  execute(s, "wait 10");
  const w = s.clock.world, book = ours(w).known!.list;
  for (const id of ["sainte-anne", "jeune-adele", "vigilante", "furet"]) { const k = book[id]; if (k) { k.deck = false; k.masthead = false; k.lostAt = w.t; } }
  // Their course across the wind, so that ahead and to windward are apart.
  const dir = envOf(w).wind.dir, wind = dir * Math.PI / 180, up = { x: Math.sin(wind), y: Math.cos(wind) };
  const course = (dir + 90) % 360, c = course * Math.PI / 180, on = { x: Math.sin(c), y: Math.cos(c) };
  for (const [id, ahead, weather] of [["marie-jeanne", 0, 0], ["deux-freres", 1852, 400]] as const) {
    const k = book[id]!;
    k.made = { ...(k.made ?? {}), rig: w.t, force: w.t };
    k.deck = true; delete k.lostAt;
    k.last = { ...k.last, x: 3000 + on.x * ahead + up.x * weather, y: 3000 + on.y * ahead + up.y * weather };
    k.figure = { course, speedKn: 4, t: w.t };
    delete k.period; delete k.periodNext;
  }
  return { s, w };
}
const target = (w: World, line: string) => JSON.stringify(interpretOffline(line, contextFor(w)).reply).match(/"target":"([a-z-]+)"/)?.[1] ?? null;

describe("the period's words for one of several (T150)", () => {
  it("picks by course, by the wind and by size", () => {
    const { w } = inCompany();
    const me = ours(w);
    expect(pickBy(w, me, "headmost")?.id).toBe("deux-freres");
    expect(pickBy(w, me, "sternmost")?.id).toBe("marie-jeanne");
    expect(pickBy(w, me, "weathermost")?.id).toBe("deux-freres");
    expect(pickBy(w, me, "leewardmost")?.id).toBe("marie-jeanne");
  });

  it("read in orders, with or without her kind", () => {
    const { w } = inCompany();
    expect(target(w, "make for the headmost chasse-marée")).toBe("deux-freres");
    expect(target(w, "make for the sternmost")).toBe("marie-jeanne");
    expect(target(w, "close the leewardmost of them")).toBe("marie-jeanne");
  });

  it("'the chase' is the sail we are chasing", () => {
    const { s, w } = inCompany();
    execute(s, "make for the headmost chasse-marée");
    expect(target(w, "fire at the chase as they bear")).toBe("deux-freres");
  });
});

describe("the officers' own words for one of several alike (T150)", () => {
  it("two alike in company: the headmost and the sternmost, held while it holds", async () => {
    const { holdPeriods, nameOf, PERIOD_SETTLE } = await import("../../src/orders/known.ts");
    const { w } = inCompany();
    const me = ours(w), book = me.known!.list;
    holdPeriods(w, me);
    // Not at once: a new word stands half a minute first (T157).
    expect(nameOf(w, book["deux-freres"]!)).not.toMatch(/most/);
    w.t += PERIOD_SETTLE;
    holdPeriods(w, me);
    expect(nameOf(w, book["deux-freres"]!)).toBe("the headmost chasse-marée");
    expect(nameOf(w, book["marie-jeanne"]!)).toBe("the sternmost chasse-marée");
    // Nearly abreast now, a third of a cable apart: the words held, not flipped to a bearing.
    const c = book["marie-jeanne"]!.figure!.course * Math.PI / 180;
    book["marie-jeanne"]!.last = { ...book["marie-jeanne"]!.last, x: book["deux-freres"]!.last.x - Math.sin(c) * 60, y: book["deux-freres"]!.last.y - Math.cos(c) * 60 };
    holdPeriods(w, me);
    expect(nameOf(w, book["deux-freres"]!)).toBe("the headmost chasse-marée");
  });

  it("with no course for them, by the wind", async () => {
    const { holdPeriods, nameOf, PERIOD_SETTLE } = await import("../../src/orders/known.ts");
    const { w } = inCompany();
    const me = ours(w), book = me.known!.list;
    delete book["marie-jeanne"]!.figure;
    holdPeriods(w, me);
    w.t += PERIOD_SETTLE;
    holdPeriods(w, me);
    expect(nameOf(w, book["deux-freres"]!)).toBe("the weathermost chasse-marée");
    expect(nameOf(w, book["marie-jeanne"]!)).toBe("the leewardmost chasse-marée");
  });
});
