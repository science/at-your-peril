/**
 * T151 (the user's interview, 2026-12-20): a struck merchant not yet taken possession of, with no English vessel (the
 * sloop, her boat, a prize with a prize crew) within LEFT_RANGE for LEFT_FOR_S, rolls by her master's kind and may run
 * again. The first lieutenant warns once as we leave her; the lookout reports her making sail; she may be fired on
 * without the colours question, strikes again only when overhauled, and the letter says she made off. Escorts never.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand, firstCommandReport } from "../../src/exercise/first-command.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { LEFT_FOR_S, LEFT_RANGE, RUN_AGAIN, coloursExcused } from "../../src/orders/convoy.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { snapshot } from "../../src/inspect/frame.ts";

const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

function run(w: World, s: number, done: (es: GameEvent[]) => boolean = () => false): GameEvent[] {
  const all: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    all.push(...stepWorld(w));
    if (done(all)) break;
  }
  return all;
}
const has = (type: string) => (es: GameEvent[]) => es.some((e) => e.type === type);

/** Our colours up, the rest of the convoy far off, the Marie-Jeanne struck and lying to `cables` astern of us. */
function scene(seed: number, cables: number, kind: "timid" | "ordinary" | "stubborn" = "ordinary"): World {
  const w = knowTheFrenchIn(createFirstCommand(seed));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  w.officers.enabled = false;
  const us = ours(w).ship, v = ship(w, "marie-jeanne");
  Object.assign(v.ship, { x: us.x, y: us.y - cables * CABLE, u: 0, v: 0, heading: us.heading });
  Object.assign(cv(w, "marie-jeanne"), { state: "struck", believes: "enemy", struckAt: w.t, master: { kind, kept: 1 } });
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  return w;
}

describe("a struck merchant left alone runs again (T151)", () => {
  it("is held while the sloop is within three quarters of a mile", () => {
    expect(LEFT_RANGE).toBeCloseTo(7.5 * CABLE);
    expect(LEFT_FOR_S).toBe(120);
    expect(RUN_AGAIN).toEqual({ timid: 0.25, ordinary: 0.5, stubborn: 0.75 });
    const w = scene(2, 5, "stubborn");
    // The sloop lies to under bare poles, five cables from her.
    issueOrder(w, { kind: "make-sail", preset: "bare poles" });
    Object.assign(ours(w).ship, { u: 0, v: 0 });
    run(w, 30 * 60);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
  });

  it("left eight cables off for two minutes, a master whose dice say yes makes sail and runs; the lookout reports it", () => {
    const w = scene(2, 8, "stubborn");
    const early = run(w, LEFT_FOR_S - 5);
    expect(early.some((e) => e.type === "StruckRuns")).toBe(false);
    const es = run(w, 60, has("StruckRuns"));
    const e = es.find((x) => x.type === "StruckRuns")!;
    expect(e).toBeDefined();
    expect(describeEvent(e, w)).toMatch(/The Marie-Jeanne is making sail, sir! She has struck and is running\.$/);
    expect(cv(w, "marie-jeanne").state).not.toBe("struck");
    expect(cv(w, "marie-jeanne").ranAfterStriking).toBe(true);
    // The god view says so.
    const f = snapshot(w).ships.find((s) => s.id === "marie-jeanne")!;
    expect(f.convoy?.doing).toMatch(/struck and made off/);
  });

  it("a prize of ours with her prize crew five cables off holds her, as the sloop's absence does not", () => {
    const w = scene(2, 12, "stubborn");
    const mj = ship(w, "marie-jeanne"), df = ship(w, "deux-freres");
    Object.assign(df.ship, { x: mj.ship.x + 5 * CABLE, y: mj.ship.y, u: 0, v: 0 });
    cv(w, "deux-freres").state = "taken";
    takePrize(w, df);
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, df);
    run(w, 30 * 60);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
  });

  it("an escort struck never runs", () => {
    const w = scene(1, 12);
    const brig = ship(w, "vigilante"), mj = ship(w, "marie-jeanne");
    cv(w, "marie-jeanne").state = "taken";
    Object.assign(brig.ship, { x: mj.ship.x + 4 * CABLE, y: mj.ship.y - 20 * CABLE, u: 0, v: 0 });
    Object.assign(cv(w, "vigilante"), { state: "struck", believes: "enemy", struckAt: w.t });
    showColours(brig, "none");
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, brig);
    const es = run(w, 30 * 60);
    expect(cv(w, "vigilante").state).toBe("struck");
    expect(es.some((e) => e.type === "StruckRuns")).toBe(false);
  });

  it("the first lieutenant warns once as we draw out to six cables from her", () => {
    const w = scene(1, 4);
    w.officers.enabled = true;
    const us = ours(w).ship, mj = ship(w, "marie-jeanne").ship;
    const at = (c: number) => { Object.assign(us, { x: mj.x, y: mj.y + c * CABLE }); return run(w, 5); };
    const said = [...at(5), ...at(6.5), ...at(4), ...at(6.5)].filter((e) => e.type === "StruckLeftBehind");
    expect(said).toHaveLength(1);
    expect(describeEvent(said[0]!, w)).toMatch(/The Marie-Jeanne is not yet ours, sir; if we leave her she may make sail\.$/);
  });

  it("one who ran is fired on without the colours question, strikes only when overhauled, and the letter says she made off", () => {
    const w = scene(2, 8, "stubborn");
    run(w, 4 * 60, has("StruckRuns"));
    expect(cv(w, "marie-jeanne").ranAfterStriking).toBe(true);
    // Under French colours, firing on her is excused: she has struck to us and knows what we are.
    showColours(ours(w), "french");
    expect(colours(ours(w))).toBe("french");
    expect(coloursExcused(w, "marie-jeanne")).toBe(true);
    expect(coloursExcused(w, "deux-freres")).toBe(false);
    // Escaped into the fog at the day's end: the letter tells it.
    cv(w, "marie-jeanne").state = "escaped";
    w.convoy!.ended = "fog";
    expect(firstCommandReport(w).join("\n")).toMatch(/Marie-Jeanne, having struck, made off before I could take possession of her/);
  });
});
