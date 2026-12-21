/**
 * The escorts board a beaten sloop (ticket T22; the pre-UAT playtest, item 2): an escort pressing a beaten sloop
 * closes and lays her aboard, as her captain's character and his merchants' safety allow, and the day ends taken.
 * Before, a pressing escort's plans kept her two cables off or more, and a captain whose enemy was ruled beaten
 * stood down, so the taken ending was reached in no game.
 */
import { knowTheFrenchIn, knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand, firstCommandReport } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { BOARD_CAREFUL_S, TAKEN_S } from "../../src/orders/press.ts";
import { REPEL_FACTOR, REPEL_LATE_FACTOR, REPEL_READY_S, takenAfter } from "../../src/orders/repel.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const range = (w: World, id: string) => Math.hypot(ship(w, id).ship.x - ours(w).ship.x, ship(w, id).ship.y - ours(w).ship.y);
function run(w: World, s: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2 && !w.convoy!.ended; i++) out.push(...stepWorld(w));
  return out;
}

/** Seed 1, the Vigilante (and the Furet if asked) knowing us, `cables` off; the merchants far off; we hove to. */
function scene(o: { cables?: number; furet?: number; temperament?: "eager" | "careful" } = {}): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  w.officers.enabled = false;
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante" && !(v.id === "furet" && o.furet)) v.ship.x += 100_000;
  const place = (id: string, cables: number, side: number) => {
    const v = ship(w, id), at = bodyToWorld(ours(w).ship, 0, side * cables * CABLE);
    Object.assign(v.ship, { x: at.x, y: at.y, heading: ours(w).ship.heading });
    cv(w, id).believes = "enemy";
    const c = captainOf(v)!;
    c.fighting = true;
    c.temperament = o.temperament ?? "eager";
  };
  place("vigilante", o.cables ?? 6, 1);
  if (o.furet) place("furet", o.furet, -1);
  issueOrder(w, { kind: "heave-to" });
  return w;
}
const beatenByMen = (w: World) => { const r = rulingsOf(ours(w)); r.real = true; r.killed = 40; r.wounded = 40; };

describe("an escort boards a beaten sloop", () => {
  it("from six cables she closes, lays us aboard and we are taken: the letter from Brest", () => {
    const w = scene();
    beatenByMen(w);
    run(w, 30 * 60);
    expect(w.convoy!.ended).toBe("taken");
    expect(w.convoy!.takenBy).toBe("Vigilante");
    expect(firstCommandReport(w).join("\n")).toContain("from a prison in Brest");
  });

  it("ruled beaten by the umpires, her captain does not stand down: she boards", () => {
    const w = scene();
    rulingsOf(ours(w)).beaten = { t: w.t, why: "men" };
    run(w, 30 * 60);
    expect(w.convoy!.ended).toBe("taken");
  });

  it("a careful captain waits to see she is done before he lays her aboard; an eager one goes at once", () => {
    const careful = scene({ temperament: "careful" });
    beatenByMen(careful);
    run(careful, BOARD_CAREFUL_S - 30);
    expect(captainOf(ship(careful, "vigilante"))!.boarding).toBeFalsy();
    run(careful, 60);
    expect(captainOf(ship(careful, "vigilante"))!.boarding).toBe(true);
    const eager = scene();
    beatenByMen(eager);
    run(eager, 5);
    expect(captainOf(ship(eager, "vigilante"))!.boarding).toBe(true);
  });

  it("two escorts: the nearer boards; the other keeps to the merchants", () => {
    const w = scene({ cables: 6, furet: 4 });
    beatenByMen(w);
    run(w, 5);
    expect(captainOf(ship(w, "furet"))!.boarding).toBe(true);
    expect(captainOf(ship(w, "vigilante"))!.boarding).toBeFalsy();
    run(w, 30 * 60);
    expect(w.convoy!.ended).toBe("taken");
    expect(w.convoy!.takenBy).toBe("Furet");
  });

  it("not beaten, nobody boards: a slack sloop is pressed, not laid aboard", () => {
    const w = scene();
    captainOf(ship(w, "vigilante"))!.pressing = true;
    run(w, 10 * 60);
    expect(captainOf(ship(w, "vigilante"))!.boarding).toBeFalsy();
    expect(w.convoy!.ended).toBeFalsy();
    expect(range(w, "vigilante")).toBeGreaterThan(CABLE);
  });
});

/** Steps until the day ends (or `s` seconds): how long she lay alongside before she was taken (s), or null. */
function alongsideFor(w: World, s: number): number | null {
  let since: number | undefined;
  for (let i = 0; i < s * 2 && !w.convoy!.ended; i++) {
    stepWorld(w);
    since = cv(w, "vigilante").alongsideSince ?? (w.convoy!.ended ? since : undefined);
  }
  return w.convoy!.ended === "taken" && since !== undefined ? w.t - since : null;
}

describe("repelling boarders (T82)", () => {
  it("the boarding rule's time is three times as long against people mustered a minute before, twice if later", () => {
    const w = scene();
    expect(takenAfter(ours(w), TAKEN_S, 100)).toBe(TAKEN_S);
    ours(w).repelling = { since: 100 - REPEL_READY_S };
    expect(takenAfter(ours(w), TAKEN_S, 100)).toBe(TAKEN_S * REPEL_FACTOR);
    ours(w).repelling = { since: 100 - REPEL_READY_S + 1 };
    expect(takenAfter(ours(w), TAKEN_S, 100)).toBe(TAKEN_S * REPEL_LATE_FACTOR);
  });

  it("mustered before she comes alongside, she lies alongside three times as long before her boarders take us", () => {
    const plain = scene();
    beatenByMen(plain);
    const quick = alongsideFor(plain, 30 * 60)!;
    expect(quick).toBeLessThan(TAKEN_S + 5);
    const w = scene();
    beatenByMen(w);
    issueOrder(w, { kind: "repel-boarders" });
    expect(ours(w).repelling).toEqual({ since: w.t });
    const slow = alongsideFor(w, 30 * 60)!;
    expect(slow).toBeGreaterThanOrEqual(TAKEN_S * REPEL_FACTOR);
    expect(slow).toBeLessThan(TAKEN_S * REPEL_FACTOR + 5);
  });

  it("the order stands alongside the orders in force, and the retreat beaten stands the people down", () => {
    const w = scene();
    const before = ours(w).order;
    issueOrder(w, { kind: "repel-boarders" });
    expect(ours(w).order).toBe(before);
    issueOrder(w, { kind: "quarters", beat: "to" });
    run(w, 5);
    issueOrder(w, { kind: "quarters", beat: "retreat" });
    run(w, 5);
    expect(ours(w).repelling).toBeUndefined();
  });
});

describe("in the game", () => {
  it("the player beaten and hove to hears her come, and the day ends taken with the letter from a French prison", () => {
    const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
    const vig = ship(w, "vigilante"), at = bodyToWorld(ours(w).ship, 0, 6 * CABLE);
    Object.assign(vig.ship, { x: at.x, y: at.y, heading: ours(w).ship.heading });
    cv(w, "vigilante").believes = "enemy";
    Object.assign(captainOf(vig)!, { fighting: true, temperament: "eager" });
    beatenByMen(w);
    const out: string[] = [];
    for (let i = 0; i < 12 && !w.convoy!.ended; i++) out.push(...execute(s, "heave to"), ...execute(s, "wait 5"));
    const said = out.join("\n");
    expect(said).toContain("Mr Robert Ashby, first lieutenant: The Vigilante's coming to lay us aboard, sir: her boarders are mustering in her waist.");
    expect(w.convoy!.ended).toBe("taken");
    expect(said).toContain("from a prison in Brest");
    // The day ends there (T79, the agent's UAT: the master went on bending a new main course): no more time, no orders.
    expect(said).toContain("(The level is over: the sloop is taken. Quit to leave it.)");
    expect(said).not.toContain("sail on as you please");
    const t = w.t;
    expect(execute(s, "wait 10").join("\n")).toContain("The sloop is the enemy's, sir: we have no more orders to give. (quit to leave the level)");
    expect(execute(s, "make all plain sail").join("\n")).toContain("The sloop is the enemy's, sir");
    expect(w.t).toBe(t);
    expect(execute(s, "status").join("\n")).not.toContain("The sloop is the enemy's");
  });

  it("her boarders mustering, the first lieutenant offers to call away ours to repel them; yes gives the order", () => {
    const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
    const vig = ship(w, "vigilante"), at = bodyToWorld(ours(w).ship, 0, 6 * CABLE);
    Object.assign(vig.ship, { x: at.x, y: at.y, heading: ours(w).ship.heading });
    cv(w, "vigilante").believes = "enemy";
    Object.assign(captainOf(vig)!, { fighting: true, temperament: "eager" });
    beatenByMen(w);
    const said = [...execute(s, "heave to"), ...execute(s, "wait 2")].join("\n");
    expect(said).toContain("The Vigilante's boarders are mustering, sir. Shall I call away the boarders and pikemen to repel them?");
    expect(execute(s, "yes").join("\n")).toContain("Repel boarders, aye aye, sir!");
    expect(ours(w).repelling).toBeDefined();
    expect(execute(s, "wait 2").join("\n")).not.toContain("Shall I call away the boarders");
  });

  it("'prepare to repel boarders': the people to the side with pikes and cutlasses", () => {
    const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "normal", station: null, save: null, replay: null }));
    if ("error" in r) throw new Error(r.error);
    const s = r.session, w = s.clock.world;
    expect(execute(s, "prepare to repel boarders").join("\n")).toContain("Repel boarders, aye aye, sir! Pikes and cutlasses to the side, and the marines with them.");
    expect(ours(w).repelling).toEqual({ since: w.t });
    expect(execute(s, "repel boarders").join("\n")).toContain("The people are mustered to repel boarders, sir.");
  });
});
