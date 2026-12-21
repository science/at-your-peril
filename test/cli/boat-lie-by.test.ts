/**
 * T155 item 3 (the user's UAT, journal 2026-12-21T04-28-56: "The goal here is to have the cutter near the other merchant
 * before I take it"): "send the cutter to lie by the Marie-Jeanne". She pulls to a cable from that vessel, on the side
 * toward us, and keeps that place as she moves; she never boards a vessel that has not struck, and keeps out of musket
 * shot of an escort. When the vessel strikes, she boards her of herself if she has a prize crew, and the first lieutenant
 * says so.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpret } from "../../src/command/interpret.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { officerOf } from "../../src/orders/boat-officer.ts";
import { boatVessel } from "../../src/orders/boats.ts";
import { showColours } from "../../src/orders/colours.ts";
import { MUSKET_SHOT } from "../../src/orders/convoy.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { ours, stepWorld, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { cutterAway } from "../support/cutter-away.ts";

const apart = (a: Vessel, b: Vessel) => Math.hypot(a.ship.x - b.ship.x, a.ship.y - b.ship.y);
const ship = (w: World, id: string) => w.ships.find((v) => v.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** Where the Marie-Jeanne is held for the test (her master would make sail): the boat is what is tried here. */
const held = new WeakMap<World, { x: number; y: number }>();
/** A step of the world, the Marie-Jeanne held where she lies. */
function step(w: World) {
  const out = stepWorld(w), mj = ship(w, "marie-jeanne"), at = held.get(w);
  if (at) Object.assign(mj.ship, { x: at.x, y: at.y, u: 0, v: 0 });
  return out;
}

/** The Marie-Jeanne brought to lie a mile on our starboard bow, sighted and known by name; not struck. */
function marieJeanneNear(): World {
  const w = cutterAway(), mj = ship(w, "marie-jeanne"), at = bodyToWorld(ours(w).ship, 0.6 * 1852, 0.8 * 1852);
  Object.assign(mj.ship, { x: at.x, y: at.y, u: 0 });
  held.set(w, { x: at.x, y: at.y });
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, mj);
  for (let i = 0; i < 240; i++) step(w);
  // Known by name, as after studying her (the user had: "study marie-jeanne").
  const k = ours(w).known!.list["marie-jeanne"];
  if (!k) throw new Error("the Marie-Jeanne is not in sight");
  k.named = true;
  return w;
}

describe("the cutter sent to lie by a vessel (T155, item 3)", () => {
  it("reads 'send the cutter to lie by the Marie-Jeanne' and its other forms as the boat's signal to lie by her", async () => {
    const w = marieJeanneNear();
    for (const line of ["send the cutter to lie by the marie-jeanne", "cutter, close the marie-jeanne and wait", "signal the cutter to lie by the marie-jeanne"]) {
      const r = JSON.stringify((await interpret(line, contextFor(w), {})).reply);
      expect(r, line).toMatch(/"intent":\{"kind":"signal-vessel","to":\["first-cutter"\],"steps":\[\{"kind":"lie-by","vessel":"marie-jeanne"\}\]/);
    }
  });

  it("she lies a cable off her on our side, never boards her unstruck, and boards her of herself when she strikes", () => {
    const w = marieJeanneNear(), s = createSession(w), boat = boatVessel(w)!, mj = ship(w, "marie-jeanne");
    expect(execute(s, "send the cutter to lie by the marie-jeanne").join("\n")).toMatch(/the cutter's pendant, and eighty-one, lie by the vessel indicated/);
    let nearest = Infinity;
    for (let i = 0; i < 2 * 1200; i++) { step(w); nearest = Math.min(nearest, apart(boat, mj)); }
    // On station: about a cable off, on the side toward us, lying on her oars.
    expect(apart(boat, mj)).toBeGreaterThan(0.6 * CABLE);
    expect(apart(boat, mj)).toBeLessThan(1.5 * CABLE);
    expect(apart(boat, ours(w))).toBeLessThan(apart(mj, ours(w)));
    expect(nearest).toBeGreaterThan(0.5 * CABLE);
    expect(boat.ship.u).toBeLessThan(0.5);
    // She strikes: the cutter boards her of herself, and the first lieutenant says so.
    Object.assign(cv(w, "marie-jeanne"), { state: "struck", struckAt: w.t });
    showColours(mj, "none");
    let told = "", boarded = false;
    for (let i = 0; i < 2 * 600 && !boarded; i++) {
      for (const e of step(w)) {
        if (e.type === "BoatBoardsStruck") told = describeEvent(e, w) ?? "";
        if (e.type === "PrizeBoarded" && (e.data as { vessel?: string }).vessel === "marie-jeanne") boarded = true;
      }
    }
    expect(told).toMatch(/The Marie-Jeanne has struck, sir: the cutter is going alongside to take possession of her\.$/);
    expect(boarded).toBe(true);
  });

  it("follows her as she moves, at the boat's pace", () => {
    const w = marieJeanneNear(), s = createSession(w), boat = boatVessel(w)!, mj = ship(w, "marie-jeanne");
    execute(s, "send the cutter to lie by the marie-jeanne");
    for (let i = 0; i < 2 * 1200; i++) step(w);
    // She drifts and is set down by the stream; here she is moved four cables, as if she had made sail and hove to again.
    const to = bodyToWorld(mj.ship, 0, 4 * CABLE);
    held.set(w, to);
    for (let i = 0; i < 2 * 600; i++) step(w);
    expect(apart(boat, mj)).toBeLessThan(1.5 * CABLE);
    expect(apart(boat, mj)).toBeGreaterThan(0.5 * CABLE);
  });

  it("keeps out of musket shot of an escort near her", () => {
    const w = marieJeanneNear(), s = createSession(w), boat = boatVessel(w)!, mj = ship(w, "marie-jeanne"), f = ship(w, "furet");
    // The lugger lies a cable and a half from her, toward us: the cutter's station would be within her musket shot.
    const toward = Math.atan2(ours(w).ship.x - mj.ship.x, ours(w).ship.y - mj.ship.y);
    Object.assign(f.ship, { x: mj.ship.x + 1.5 * CABLE * Math.sin(toward), y: mj.ship.y + 1.5 * CABLE * Math.cos(toward), u: 0 });
    issueOrder(w, { kind: "make-sail", preset: "bare poles" }, f);
    execute(s, "send the cutter to lie by the marie-jeanne");
    let nearest = Infinity;
    for (let i = 0; i < 2 * 1200; i++) {
      step(w);
      Object.assign(f.ship, { x: mj.ship.x + 1.5 * CABLE * Math.sin(toward), y: mj.ship.y + 1.5 * CABLE * Math.cos(toward), u: 0, v: 0 });
      nearest = Math.min(nearest, apart(boat, f));
    }
    expect(nearest).toBeGreaterThan(MUSKET_SHOT);
    expect(apart(boat, mj)).toBeLessThan(3 * CABLE);
  });

  it("alongside on her boat rope, she casts off and goes to lie by her", () => {
    const w = marieJeanneNear(), s = createSession(w), boat = boatVessel(w)!, mj = ship(w, "marie-jeanne");
    // Back on her rope alongside, her officer aboard, with a prize crew in her.
    const at = bodyToWorld(ours(w).ship, 0, 8);
    boat.officer = null;
    Object.assign(boat.ship, { x: at.x, y: at.y, u: 0 });
    ours(w).boatRope = { vessel: boat.id, x: 0, y: 8, yaw: 0 };
    const said = execute(s, "send the cutter to lie by the marie-jeanne").join("\n");
    expect(said).toMatch(/the cutter will lie by the Marie-Jeanne, a cable off her on our side, and board her if she strikes/);
    for (let i = 0; i < 2 * 1500; i++) step(w);
    expect(apart(boat, mj)).toBeLessThan(1.5 * CABLE);
    expect(apart(boat, mj)).toBeGreaterThan(0.5 * CABLE);
  });

  it("with no prize crew left the first lieutenant offers to recall her for more men (item 4)", () => {
    const w = marieJeanneNear(), s = createSession(w);
    w.officers.enabled = true;
    officerOf(w)!.crews = 0;
    Object.assign(cv(w, "marie-jeanne"), { state: "struck", struckAt: w.t, weighAt: Infinity });
    showColours(ship(w, "marie-jeanne"), "none");
    expect(execute(s, "send the cutter to take possession of the marie-jeanne").join("\n")).toMatch(/The cutter has no prize crew left in her, sir: recalled, she can take more men\. Shall I make her recall\?/);
    execute(s, "yes");
    expect(officerOf(w)!.recalled).toBeDefined();
    const w2 = marieJeanneNear(), s2 = createSession(w2);
    w2.officers.enabled = true;
    officerOf(w2)!.crews = 0;
    expect(execute(s2, "send the cutter to lie by the marie-jeanne").join("\n")).toMatch(/The cutter has no prize crew left in her, sir: recalled, she can take more men\. Shall I make her recall\?/);
  });

  it("with no prize crew left she does not board, and the first lieutenant says so", () => {
    const w = marieJeanneNear(), s = createSession(w), mj = ship(w, "marie-jeanne");
    officerOf(w)!.crews = 0;
    execute(s, "send the cutter to lie by the marie-jeanne");
    for (let i = 0; i < 2 * 1200; i++) step(w);
    Object.assign(cv(w, "marie-jeanne"), { state: "struck", struckAt: w.t });
    showColours(mj, "none");
    let told = "", boarded = false;
    for (let i = 0; i < 2 * 300; i++) {
      for (const e of step(w)) {
        if (e.type === "BoatNoPrizeCrew") told = describeEvent(e, w) ?? "";
        if (e.type === "PrizeBoarded" && (e.data as { vessel?: string }).vessel === "marie-jeanne") boarded = true;
      }
    }
    expect(boarded).toBe(false);
    expect(told).toMatch(/The Marie-Jeanne has struck, sir, but the cutter has no prize crew left in her\./);
  });
});
