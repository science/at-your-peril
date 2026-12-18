/**
 * The shot in the world (docs/design/gunnery.md, model 4; D5): each gun fired looses a shot that flies
 * for seconds, strikes the ship in its way or grazes and sinks in the sea; blank powder's shot is
 * notional, flown the same for the umpires.
 */
import { describe, expect, it } from "vitest";
import { CANVAS } from "../../src/ballistics/strike.ts";
import { aimAt, fireAsTheyBear, fireBroadside } from "../../src/orders/firing.ts";
import { issuePowder, runOut } from "../../src/orders/guns.ts";
import { ours, type GameEvent } from "../../src/orders/world.ts";
import { applyPreset } from "../../src/ship/ship.ts";
import { atTheMark, engaged, hold } from "./support.ts";

const struck = (events: GameEvent[]) => events.filter((e) => e.type === "ShotStruck").map((e) => e.data!);

describe("the shot in the world", () => {
  it("flies for a second or two to a ship 500 m off, then strikes her hull", () => {
    const w = engaged({ south: 500 });
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    hold(w, 0.5);
    const flying = w.gunnery!.flights;
    expect(flying.length).toBeGreaterThan(15);
    expect(flying.every((f) => f.flight.z > 0)).toBe(true);
    const hits = struck(hold(w, 10));
    expect(w.gunnery!.flights).toHaveLength(0);
    const hull = hits.filter((h) => h.part === "hull");
    expect(hull.length).toBeGreaterThan(8);
    expect(hull.every((h) => h.target === "target")).toBe(true);
    expect(hull.filter((h) => h.side === "larboard" && h.face === "side").length).toBeGreaterThanOrEqual(0.8 * hull.length); // a few drop onto her deck
    expect(w.gunnery!.effects.some((e) => e.kind === "strike")).toBe(true);
  });

  it("marks each strike for the record, too slight to stop the game even under aggressive auto-pause", () => {
    const w = engaged({ south: 500 });
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    const events = hold(w, 5).filter((e) => e.type === "ShotStruck");
    expect(events.length).toBeGreaterThan(5);
    expect(events.every((e) => e.significance === 0)).toBe(true);
  });

  it("falls short into the sea from the low side, heeled toward a far target, and strikes nothing", () => {
    const w = engaged({ south: 1900 });
    runOut(w, "starboard");
    hold(w, 300, { heel: 10 });
    fireBroadside(w);
    const hits = struck(hold(w, 8, { heel: 10 }));
    expect(hits).toHaveLength(0);
    expect(w.gunnery!.flights).toHaveLength(0);
    expect(w.gunnery!.effects.filter((e) => e.kind === "splash" || e.kind === "graze").length).toBeGreaterThan(10);
  });

  it("strikes her rigging more than her hull when aimed at it", () => {
    const parts = (aim: "hull" | "rigging") => {
      const w = engaged({ south: 400 });
      aimAt(w, aim);
      runOut(w, "starboard");
      hold(w, 300);
      const target = w.ships.find((v) => v.id === "target")!;
      applyPreset(target.ship, target.cls, "plain sail");
      fireBroadside(w);
      return struck(hold(w, 10)).map((h) => h.part as string);
    };
    const high = parts("rigging"), low = parts("hull");
    const aloft = (p: string[]) => p.filter((x) => x !== "hull").length;
    expect(aloft(high)).toBeGreaterThan(aloft(low));
    expect(high.filter((x) => x === "hull").length).toBeLessThan(low.filter((x) => x === "hull").length);
  });

  it("flies blank powder's shot as notional: flown and struck the same, for the umpires to rule on", () => {
    const w = engaged({ south: 500 });
    issuePowder(w, 3, true);
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    const hits = struck(hold(w, 10));
    expect(hits.length).toBeGreaterThan(5);
    expect(hits.every((h) => h.notional === true)).toBe(true);
  });

  it("puts grape into her close aboard, many balls a shot", () => {
    const w = engaged({ south: 150 });
    for (const s of Object.values(w.ships[0]!.guns!.state)) { s.shot = "grape"; s.loaded = null; } // the round shot drawn
    runOut(w, "starboard");
    hold(w, 300);
    fireBroadside(w);
    const hull = struck(hold(w, 5)).filter((h) => h.part === "hull");
    expect(hull.length).toBeGreaterThan(5);
    expect(hull.some((h) => (h.pellets as number) > 1)).toBe(true);
  });
});

/** Broke's mark (D6): a cask with a square of canvas, moored; the gun captains aim at the canvas. */
describe("the shot at the mark", () => {
  it("goes through the canvas or into the cask, each strike naming its shot", () => {
    const w = atTheMark({ south: 320 });
    runOut(w, "starboard");
    fireAsTheyBear(w);
    const hits = struck(hold(w, 420)).filter((h) => h.target === "cask");
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.every((h) => h.part === "canvas" || h.part === "cask")).toBe(true);
    expect(hits.every((h) => typeof h.flight === "number")).toBe(true);
  });

  it("is laid for the middle of the canvas", () => {
    const w = atTheMark({ south: 320 });
    runOut(w, "starboard");
    fireAsTheyBear(w);
    const fell = hold(w, 200).filter((e) => e.type === "ShotFell").map((e) => e.data!);
    expect(fell.length).toBeGreaterThan(5);
    expect(fell.every((f) => Math.abs((f.aimHeight as number) - (CANVAS.foot + CANVAS.top) / 2) < 1e-9)).toBe(true);
  });

  /**
   * The check against the period (gunnery.md, model 4): Broke's crack crew, three shot a gun at 300 to
   * 400 yards, "always cut to pieces" the canvas; an average crew plainly put fewer through it.
   */
  it("is hit more by a crack crew than an average one, and by an average one than a raw one: three shot a gun at 350 yards", () => {
    // Six seeds: one seed's hits run from 2 to 11, so three were too few to tell crack from average by a fifth once
    // the guns' rounds were ragged (ragged-fire.test.ts). Measured: raw 27, average 40, crack 46.
    const hits = (gunnery: number) => [1, 2, 3, 4, 5, 6].reduce((n, seed) => {
      const w = atTheMark({ south: 320, gunnery, seed });
      issuePowder(w, 1.5, false);
      for (const s of Object.values(ours(w).guns!.state)) s.loaded = null; // the sea charges drawn: three shot a gun, all from the issue
      runOut(w, "starboard");
      fireAsTheyBear(w);
      return n + new Set(struck(hold(w, 400)).filter((h) => h.target === "cask").map((h) => h.flight)).size;
    }, 0);
    const raw = hits(0), average = hits(0.5), crack = hits(1);
    expect(crack).toBeGreaterThan(average * 1.1);
    expect(average).toBeGreaterThan(raw * 1.2);
    expect(crack / 6).toBeGreaterThanOrEqual(7); // of 66 rounds: enough to cut a four-foot square of canvas to pieces
  });
});

/** Close enough to be called effective (the-mark-scored.md, K1): balls through a frigate's outline set on the cask. */
describe("the shot at the mark, close enough to be called effective", () => {
  const effective = (events: GameEvent[]) => events.filter((e) => e.type === "ShotEffective").map((e) => e.data!);

  it("names each ball through the outline once, with where it was fired from: most of a broadside at 350 yards, every ball on the mark among them", () => {
    const w = atTheMark({ south: 320 });
    runOut(w, "starboard");
    fireAsTheyBear(w);
    const events = hold(w, 200);
    const fired = events.filter((e) => e.type === "ShotsFired").reduce((n, e) => n + (e.data!.shots as unknown[]).length, 0);
    const eff = effective(events);
    expect(fired).toBeGreaterThan(20);
    expect(eff.length).toBeGreaterThan(fired / 3);
    expect(eff.length).toBeLessThanOrEqual(fired);
    expect(new Set(eff.map((e) => e.flight)).size).toBe(eff.length);
    expect(eff.every((e) => e.by === ours(w).id && e.target === "cask" && typeof (e.from as { x: number }).x === "number")).toBe(true);
    const onMark = new Set(struck(events).filter((h) => h.target === "cask").map((h) => h.flight));
    for (const f of onMark) expect(eff.some((e) => e.flight === f)).toBe(true);
    expect(events.filter((e) => e.type === "ShotEffective").every((e) => e.significance === 0)).toBe(true);
  });
});
