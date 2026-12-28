/**
 * The agent's UAT of the career (docs/review/career-uat-2026-12-16.md; tickets.md, T83): the first command's faults
 * 1, 4, 5, 6 and 9, and the defaults Q5 and Q6. Each scene is built to the moment the
 * career's game showed (`docs/review/uat-games/career-*.jsonl`, game times in the report).
 */
import { knowTheFrench } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { drawSurplus, surplusLeft } from "../../src/orders/parties.ts";
import { atQuarters, beatToQuarters } from "../../src/orders/quarters.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { CABLE, KNOT, NAUTICAL_MILE } from "../../src/core/units.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { boatsLost, createFirstCommand, firstCommandReport, recordFirstCommand } from "../../src/exercise/first-command.ts";
import { papers } from "../../src/exercise/papers.ts";
import { boatBoundFor, boatVessel, hoistOut } from "../../src/orders/boats.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { fireWarningShot } from "../../src/orders/firing.ts";
import { showColours } from "../../src/orders/colours.ts";
import { MUSTER_S } from "../../src/orders/press.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { boatsAway, has, quietScene, run, struckAt } from "../orders/prize-scene.ts";

describe("the first command's opening (T83, item 1)", () => {
  it("says nothing of the developer's notes", () => {
    expect(SCENARIOS["first-command"]!.describe).not.toMatch(/first playable form|docs\//);
  });
});

describe("the warning shot (T83, item 4)", () => {
  /** The Deux Frères `off` metres on our starboard beam, heading as we head at two knots; the rest far off. */
  function beam(off: number): World {
    const w = createFirstCommand(1);
    showColours(ours(w), "own");
    for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
    const us = ours(w).ship, df = w.ships.find((v) => v.id === "deux-freres")!.ship, r = ((us.heading + 90) * Math.PI) / 180;
    df.x = us.x + Math.sin(r) * off;
    df.y = us.y + Math.cos(r) * off;
    df.heading = us.heading;
    df.u = 2 * KNOT;
    return w;
  }

  it("is fired with her on our beam at half a cable (peer-1 09:41: refused, 'put her on our beam')", () => {
    expect(fireWarningShot(beam(0.5 * CABLE), "deux-freres")).toMatchObject({ ok: true });
  });

  it("and still at three cables, a cable ahead of her", () => {
    expect(fireWarningShot(beam(3 * CABLE), "deux-freres")).toMatchObject({ ok: true });
  });
});

describe("a second prize ordered while the boat goes to the first (T83, item 5)", () => {
  /** Under our colours, lying still, the Marie-Jeanne struck three cables to starboard and the Deux Frères to larboard. */
  function twoStruck() {
    const w = quietScene(createFirstCommand(1));
    struckAt(w, "marie-jeanne", 0, 3 * CABLE);
    struckAt(w, "deux-freres", 0, -3 * CABLE);
    return knowTheFrench(createSession(w));
  }
  const state = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!.state;

  it("while she is hoisted out for the first: kept, said so, and taken next (parson-1 08:52: 'The hands are at the tackles', and nothing followed)", () => {
    const s = twoStruck(), w = s.clock.world;
    execute(s, "send the cutter to take possession of the Marie-Jeanne");
    const said = execute(s, "take possession of the Deux Frères").join("\n");
    expect(said).not.toMatch(/The hands are at the tackles/);
    expect(said).toMatch(/The cutter is being hoisted out for the Marie-Jeanne: when .* has put a prize crew aboard her, he'll go on to the Deux Frères\./);
    for (let i = 0; i < 60 && state(w, "deux-freres") !== "taken"; i++) execute(s, "wait 1");
    expect(state(w, "marie-jeanne")).toBe("taken");
    expect(state(w, "deux-freres")).toBe("taken");
  });

  it("while she is on her way to the first: the same", () => {
    const s = twoStruck(), w = s.clock.world;
    execute(s, "send the cutter to take possession of the Marie-Jeanne");
    for (let i = 0; i < 30 && officerOf(w, "first-cutter")?.duty !== "possessing"; i++) execute(s, "wait 1");
    expect(officerOf(w, "first-cutter")?.duty).toBe("possessing");
    expect(execute(s, "take possession of the Deux Frères").join("\n")).toMatch(/The cutter's on her way to the Marie-Jeanne: when .* he'll go on to the Deux Frères\./);
    for (let i = 0; i < 60 && state(w, "deux-freres") !== "taken"; i++) execute(s, "wait 1");
    expect(state(w, "marie-jeanne")).toBe("taken");
    expect(state(w, "deux-freres")).toBe("taken");
  });

  it("a third given him after the second: he keeps both, in the order given (scripts/yes-man.ts, 2026-12-28: two struck escorts offered by turns for an hour, each yes undoing the last)", () => {
    const s = twoStruck(), w = s.clock.world;
    struckAt(w, "vigilante", 4 * CABLE, 0);
    execute(s, "send the cutter to take possession of the Marie-Jeanne");
    execute(s, "take possession of the Deux Frères");
    const said = execute(s, "take possession of the Vigilante").join("\n");
    expect(said).toMatch(/go on to the Deux Frères, and then the Vigilante\./);
    expect(boatBoundFor(w, "deux-freres") && boatBoundFor(w, "vigilante")).toBe(true);
  });
});

describe("hands offered only when there are hands to give (T83, item 6)", () => {
  /** At quarters in real damage, two pieces of the rigging cut; with `none`, every gun's crew and hand to spare gone. */
  function cut(none: boolean): World {
    const w = quietScene(createFirstCommand(1));
    w.damage = "real";
    w.officers.enabled = true;
    beatToQuarters(w);
    run(w, 900, () => atQuarters(w));
    const me = ours(w), r = rulingsOf(me);
    r.real = true;
    r.cut.push({ group: "fore", done: w.t + 3600 }, { group: "main", done: w.t + 3600 });
    if (none) {
      for (const g of billFor(me.cls).groups) if (g.kind === "gun-crew") r.out[g.id] = g.men;
      drawSurplus(w, me, "pumps", surplusLeft(me));
    }
    return w;
  }
  const asked = (es: GameEvent[]) => es.some((e) => e.type === "Inquiry" && e.data?.kind === "hands-wanted");

  it("with men to give, the boatswain asks for hands", () => {
    expect(asked(run(cut(false), 120))).toBe(true);
  });

  it("with nobody left, he is not offered men there are none of (parson-1 11:33: 'There's nobody left to take', every minute)", () => {
    expect(asked(run(cut(true), 300))).toBe(false);
  });
});

describe("a struck merchant heaves to (T83, Q6)", () => {
  it("a timid master struck by a shot close by heaves to, and is under half a knot within five minutes (parson-1: 3¼ knots a minute after)", () => {
    const w = createFirstCommand(1);
    const cv = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
    cv.master = { kind: "timid", kept: 1 };
    const mj = w.ships.find((v) => v.id === "marie-jeanne")!;
    stepConvoy(w, [{ t: w.t, type: "ShotFell", significance: 0, data: { by: ours(w).id, x: mj.ship.x + 100, y: mj.ship.y } }]);
    expect(cv.state).toBe("struck");
    expect(mj.order?.spec.kind).toBe("heave-to");
    for (let i = 0; i < 600; i++) stepWorld(w);
    expect(Math.abs(mj.ship.u)).toBeLessThan(KNOT / 2);
  });
});

describe("a boat lost is told in the letter and lost from the ship (T83, Q5)", () => {
  it("the cutter left two miles off at the day's end is abandoned", () => {
    const w = quietScene(createFirstCommand(1));
    expect(hoistOut(w, "first-cutter").ok).toBe(true);
    run(w, 1200, has("BoatHoistedOut"));
    boatVessel(w, "first-cutter")!.ship.x += 2 * NAUTICAL_MILE;
    w.convoy!.ended = "fog";
    expect(boatsLost(w)).toEqual([{ boat: "first-cutter", name: "cutter", how: "abandoned" }]);
    expect(firstCommandReport(w).join("\n")).toMatch(/The cutter, which I could not recover before the fog came down, was abandoned\./);
    const c = recordFirstCommand(newCareer("Test"), w);
    expect(c.lost).toEqual(["cutter"]);
    expect(papers(c).join("\n")).toMatch(/Lost in the service, and not yet made good: the cutter\./);
  });

  it("the cutter in tow of a prize that is retaken is taken with her; in tow of one still ours, she is not lost", () => {
    const w = boatsAway(quietScene(createFirstCommand(1)));
    expect(boatsLost(w)).toEqual([]);
    const mj = w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
    mj.retakenBy = "Furet";
    mj.state = "lying-to";
    w.convoy!.ended = "fog";
    expect(boatsLost(w)).toEqual([{ boat: "first-cutter", name: "cutter", how: "taken", prize: "Marie-Jeanne" }]);
    expect(firstCommandReport(w).join("\n")).toMatch(/The cutter, in tow of the Marie-Jeanne, was taken with her\./);
  });
});

describe("the boarders muster before they board (T83, item 9)", () => {
  it("two and a half minutes at the least from 'her boarders are mustering' to the boarding", () => {
    const w = createFirstCommand(1);
    w.officers.enabled = false;
    for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
    const vig = w.ships.find((v) => v.id === "vigilante")!, at0 = bodyToWorld(ours(w).ship, 0, 0.6 * CABLE);
    Object.assign(vig.ship, { x: at0.x, y: at0.y, heading: ours(w).ship.heading });
    w.convoy!.vessels.find((x) => x.id === "vigilante")!.believes = "enemy";
    Object.assign(captainOf(vig)!, { fighting: true, temperament: "eager" });
    const r = rulingsOf(ours(w));
    r.real = true; r.killed = 40; r.wounded = 40;
    const es = run(w, 900, has("ConvoyEnded"));
    const mustered = es.find((e) => e.type === "EscortBoarding")!.t, ended = es.find((e) => e.type === "ConvoyEnded")!.t;
    expect(w.convoy!.ended).toBe("taken");
    expect(ended - mustered).toBeGreaterThanOrEqual(MUSTER_S);
    expect(ended - mustered).toBeLessThan(MUSTER_S + 60);
  });
});
