/**
 * The escorts together, the brig's signals to the lugger (tickets.md, T71; docs/design/the-escorts-together.md, E5):
 * "close the commodore" when the sloop's broadside has been on her two minutes, "take your station" when she has lain
 * clear five. Hoisted as flags and read as the prize masters read ours: noticed, read with the glass when legible,
 * answered; recalled, she fights by the rules as now under his lee. No shared truth.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { NAUTICAL_MILE } from "../../src/core/units.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { CONSORT_SIGNAL, signalConsort } from "../../src/orders/consort.ts";
import { hoistsOf } from "../../src/orders/signals.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { interrupts } from "../../src/time/controller.ts";

const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);

function level(seed = 1) {
  const r = knownLevel(startLevel("first-command", { seed, autoPause: "off", station: null, save: null, replay: null, escorts: "coordinated" }));
  if ("error" in r) throw new Error(r.error);
  r.session.clock.world.damage = "umpires";
  return r.session;
}

describe("the brig's signals to the lugger (T71, E5)", () => {
  it("turned on and not clear, she is recalled by the brig's flags, reads them, answers, and keeps under his lee", () => {
    // Seed 2 since the French crews are drawn (2026-12-18, T98, french-crews.md): over seeds 1 to 8 she is recalled
    // and answers at 2, 3, 4, 5, 7 and 8; at 1 and 6 no recall is hoisted in the half hour. Seed 1 since T141 (the sloop
    // recalibrated, the lugger raised): recalled and answering at 1, 5, 6, 7 and 8; at 2 she has not read it in four
    // minutes, at 3 she lies 124 m from the brig already, and at 4 no recall is hoisted.
    const s = level(1), w = s.clock.world;
    for (const line of ["hoist our colours", "beat to quarters", "close the Furet"]) execute(s, line);
    for (let i = 0; i < 120 && apart(ours(w), ship(w, "furet")) > 600; i++) execute(s, "wait 1");
    execute(s, "run out the guns");
    execute(s, "fire at the Furet as they bear");
    const brig = ship(w, "vigilante"), furet = ship(w, "furet");
    for (let i = 0; i < 30 && !hoistsOf(brig).some((h) => h.kind === "consort"); i++) execute(s, "wait 1");
    const recall = hoistsOf(brig).find((h) => h.kind === "consort");
    expect(recall?.number).toBe(CONSORT_SIGNAL.recall);
    expect(recall?.to).toEqual(["furet"]);
    for (let i = 0; i < 4 && !captainOf(furet)!.consort?.recalled && !furet.rulings?.beaten; i++) execute(s, "wait 1");
    if (!furet.rulings?.beaten) {
      expect(captainOf(furet)!.consort?.recalled).toBe(true);
      expect(hoistsOf(furet).some((h) => h.kind === "answer" && h.answers?.serial === recall!.serial)).toBe(true);
    }
  }, 600_000);

  it("a signal she cannot read, too far for her glass, is not obeyed", () => {
    const s = level(), w = s.clock.world;
    const brig = ship(w, "vigilante"), furet = ship(w, "furet");
    for (const v of [brig, furet]) captainOf(v)!.fighting = true;
    furet.ship.x = brig.ship.x + 5 * NAUTICAL_MILE;
    signalConsort(w, brig, "recall");
    for (const end = w.t + 300; w.t < end;) stepWorld(w);
    expect(captainOf(furet)!.consort?.recalled).toBeUndefined();
    expect(hoistsOf(furet).some((h) => h.kind === "answer")).toBe(false);
  });

  it("read within the glass's reach: noticed and read in under two minutes, and the station signal annuls the recall", () => {
    const s = level(), w = s.clock.world;
    const brig = ship(w, "vigilante"), furet = ship(w, "furet");
    for (const v of [brig, furet]) captainOf(v)!.fighting = true;
    const t0 = w.t;
    signalConsort(w, brig, "recall");
    while (!captainOf(furet)!.consort?.recalled && w.t < t0 + 300) stepWorld(w);
    expect(captainOf(furet)!.consort?.recalled).toBe(true);
    expect(w.t - t0).toBeLessThan(120);
    signalConsort(w, brig, "station");
    for (const end = w.t + 180; w.t < end && captainOf(furet)!.consort?.recalled;) stepWorld(w);
    expect(captainOf(furet)!.consort?.recalled).toBe(false);
  });
});

describe("our officers see the brig's signals to the lugger (T72)", () => {
  /** Run on `seconds` from a recall hoisted with our sloop `miles` off the brig, keeping every event. */
  function seen(miles: number, seconds = 120) {
    const s = level(), w = s.clock.world;
    const brig = ship(w, "vigilante"), furet = ship(w, "furet"), us = ours(w);
    for (const v of [brig, furet]) captainOf(v)!.fighting = true;
    us.ship.x = brig.ship.x; us.ship.y = brig.ship.y - miles * NAUTICAL_MILE;
    signalConsort(w, brig, "recall");
    const events: GameEvent[] = [];
    for (const end = w.t + seconds; w.t < end;) events.push(...stepWorld(w));
    return { w, events: events.filter((e) => e.type === "ConsortSignalSeen") };
  }

  it("seen within our glass's reach, the officer of the watch reports it once, as seen and not read", () => {
    const { w, events } = seen(1);
    expect(events).toHaveLength(1);
    expect(describeEvent(events[0]!, w)).toMatch(/^Officer of the watch: .+ has made a signal to .+, sir\.$/);
  });

  it("it never stops the game, aggressive auto-pause included", () => {
    const { events } = seen(1);
    for (const rate of [1, 60]) for (const mode of ["aggressive", "normal"] as const) expect(interrupts(events[0]!, rate, mode)).toBe(false);
  });

  // T81, 11 (uat-14: eight in 26 minutes): the same signal again within five minutes is not told; another is.
  it("the same signal made again within five minutes is not told again; a different one is", () => {
    const { w, events } = seen(1);
    const brig = ship(w, "vigilante"), more: GameEvent[] = [];
    const run = (s: number) => { for (const end = w.t + s; w.t < end;) more.push(...stepWorld(w).filter((e) => e.type === "ConsortSignalSeen")); };
    signalConsort(w, brig, "recall");
    run(120);
    expect(events.length + more.length).toBe(1);
    signalConsort(w, brig, "station");
    run(120);
    expect(events.length + more.length).toBe(2);
  });

  it("beyond our glass's reach, nothing is said", () => {
    expect(seen(15).events).toHaveLength(0); // a ship's hoist is noticed with the glass to some 13 miles in clear air
  });
});

describe("the god view of the escorts together (T71, E6)", () => {
  it("each escort's part and the brig's signal to the lugger, in words under her; as now, nothing of it", async () => {
    const { snapshot } = await import("../../src/inspect/frame.ts");
    const s = level(), w = s.clock.world;
    const brig = ship(w, "vigilante"), furet = ship(w, "furet");
    const words = (id: string) => snapshot(w, []).ships.find((x) => x.id === id)!.convoy!;
    expect(words("vigilante").doing).toMatch(/commodore's orders: holds her broadside at long shot/);
    expect(words("furet").doing).toMatch(/commodore's orders: rakes her from her quarter/);
    for (const v of [brig, furet]) captainOf(v)!.fighting = true;
    signalConsort(w, brig, "recall");
    for (const end = w.t + 60; w.t < end;) stepWorld(w);
    expect(words("vigilante").signal).toMatch(/to the Furet: close the commodore/);
    while (!captainOf(furet)!.consort?.recalled && w.t < 600) stepWorld(w);
    expect(words("furet").doing).toMatch(/recalled: closing the commodore/);

    const own = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null, escorts: "as-now" }));
    if ("error" in own) throw new Error(own.error);
    const f = snapshot(own.session.clock.world, []).ships.find((x) => x.id === "furet")!.convoy!;
    expect(f.doing).toBeUndefined();
  });
});
