/**
 * Boarding a struck merchant from the sloop (the-convoy-orders.md, 4): "lay her aboard" a struck convoy
 * vessel is the master's work as for the hoy; alongside her the first lieutenant grapples, she is lashed,
 * a prize crew goes across, she is taken under our colours, and the lines are cast off. An armed enemy that
 * has not struck is refused: boarding her belongs to milestone 2.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { compileDirective } from "../../src/orders/compile.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { steadySail } from "../../src/orders/board-prize.ts";
import { CHASSE_MAREE } from "../../src/ship/classes/chasse-maree.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { issueOrder, issueOrders } from "../../src/orders/orders.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import type { OrderSpec } from "../../src/orders/types.ts";
import { ours, stepWorld, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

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

/** Our colours up under topsails, the convoy far off, the Marie-Jeanne struck and lying to `ahead` m ahead and a cable to leeward-ish. */
function scene(): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  w.officers.enabled = false;
  const v = ship(w, "marie-jeanne"), at = bodyToWorld(ours(w).ship, 4 * CABLE, CABLE);
  Object.assign(v.ship, { x: at.x, y: at.y, u: 0, heading: ours(w).ship.heading });
  cv(w, "marie-jeanne").state = "struck";
  cv(w, "marie-jeanne").believes = "enemy";
  showColours(v, "none");
  issueOrder(w, { kind: "make-sail", preset: "bare poles" }, v);
  return w;
}

const layAboard = (w: World, target: string) => compileDirective(w, { intent: { kind: "lay-aboard", target } });

describe("laying a struck merchant aboard", () => {
  it("is the master's order, as the hoy's is", () => {
    const w = scene();
    const c = layAboard(w, "marie-jeanne");
    expect(c).toMatchObject({ specs: [{ kind: "lay-aboard", target: "marie-jeanne", name: "Marie-Jeanne" }] });
  });

  it("an escort fighting is refused by the first lieutenant's rule: boarding her is for another day", () => {
    const w = scene();
    expect(layAboard(w, "vigilante")).toEqual({ error: "Board her, sir? She's fighting yet, and the boarders' work is for another day: make her strike first." });
    expect(layAboard(w, "sainte-anne")).toEqual({ error: "Sainte-Anne has not struck, sir. Bring her to first, and we'll lay her aboard." });
  });

  it("alongside, the first lieutenant grapples her; lashed, three men go across; she is taken under our colours; then cast off", () => {
    const w = scene();
    const c = layAboard(w, "marie-jeanne") as { specs: OrderSpec[] };
    issueOrders(w, c.specs);
    const out = run(w, 2400, has("PrizeCastOff"));
    const said = (type: string) => out.filter((e) => e.type === type).map((e) => describeEvent(e, w));
    expect(said("PrizeGrapnels")[0]).toBe("First lieutenant: Alongside her, sir: grapnels away!");
    expect(said("PrizeFast")[0]).toBe("First lieutenant: Fast, sir: she's lashed alongside. Mr Lisle is going across with three men.");
    expect(said("PrizeTaken")[0]).toContain("Marie-Jeanne is ours, sir. Mr Lisle has put three men aboard her");
    expect(said("PrizeCastOff")[0]).toBe("First lieutenant: Cast off, sir. She lies clear of us under her prize crew.");
    expect(cv(w, "marie-jeanne").state).toBe("taken");
    expect(colours(ship(w, "marie-jeanne"))).toBe("british");
    expect(ours(w).order).toBeNull(); // the lay-aboard was done when the grapnels went across
    // Cast off, she goes her own way: no longer held to us; and once clear, no longer ours to mind.
    const gap0 = Math.hypot(ship(w, "marie-jeanne").ship.x - ours(w).ship.x, ship(w, "marie-jeanne").ship.y - ours(w).ship.y);
    issueOrder(w, { kind: "make-sail", preset: "topsails" });
    run(w, 300);
    expect(w.boardPrize ?? null).toBeNull();
    const gap1 = Math.hypot(ship(w, "marie-jeanne").ship.x - ours(w).ship.x, ship(w, "marie-jeanne").ship.y - ours(w).ship.y);
    expect(gap1).toBeGreaterThan(gap0);
  });

  // Ticket T20 (e), the playtest's seed 1: "lay the Vigilante aboard" answered "unknown sail plan "fore lug and
  // mizzen"" and left an order no one steered by: the hail named a chasse-marée's sails for a brig.
  it("a struck gun-brig is hailed to keep way under a little sail of her own, and the master lays her aboard", () => {
    const w = scene();
    const v = ship(w, "vigilante"), at = bodyToWorld(ours(w).ship, 4 * CABLE, -CABLE);
    Object.assign(v.ship, { x: at.x, y: at.y, u: 0, heading: ours(w).ship.heading });
    // Struck to us, she knows us for an enemy. (T50: left believing us a friend, she learned it on the first step and
    // cleared for action though struck, convoy.ts knowEnemy, on main too: her fire's damage then decided whether we
    // came alongside.)
    cv(w, "vigilante").state = "struck";
    cv(w, "vigilante").believes = "enemy";
    showColours(v, "none");
    const c = layAboard(w, "vigilante") as { specs: OrderSpec[] };
    expect(c.specs).toBeDefined();
    issueOrders(w, c.specs);
    expect(ours(w).crew.task).toMatchObject({ kind: "alongside", vessel: "vigilante" });
    expect(steadySail(GUN_BRIG)).toBe("close-reefed topsails");
    expect(steadySail(CHASSE_MAREE)).toBe("fore lug and mizzen");
    const out = run(w, 2400, has("PrizeGrapnels"));
    expect(out.some((e) => e.type === "PrizeGrapnels")).toBe(true);
  });

  it("under French colours the first lieutenant asks for ours before the order is given, the lay-aboard to follow", () => {
    const w = scene();
    showColours(ours(w), "french");
    w.officers.enabled = true;
    expect(layAboard(w, "marie-jeanne")).toEqual({ offered: true });
    expect(w.officers.inquiry?.proposal).toEqual({ kind: "colours", show: "own", then: { how: "lay-aboard", target: "marie-jeanne", name: "Marie-Jeanne" } });
  });

  it("French colours hoisted again while she is laid aboard: lashed, she is not taken until ours fly, and he asks once", () => {
    const w = scene();
    const c = layAboard(w, "marie-jeanne") as { specs: OrderSpec[] };
    issueOrders(w, c.specs);
    showColours(ours(w), "french");
    w.officers.enabled = true;
    const out = run(w, 2400, (es) => es.some((e) => e.type === "Inquiry" && (e.data as { facts?: { struck?: string } }).facts?.struck === "Marie-Jeanne"));
    expect(out.some((e) => e.type === "PrizeFast")).toBe(true);
    expect(cv(w, "marie-jeanne").state).toBe("struck");
    w.officers.inquiry = null;
    expect(run(w, 120).some((e) => e.type === "Inquiry")).toBe(false);
    showColours(ours(w), "own");
    expect(run(w, 600, has("PrizeTaken")).some((e) => e.type === "PrizeTaken")).toBe(true);
  });
});
