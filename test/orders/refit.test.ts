/**
 * Hauling off to refit (docs/design/balance-and-spares.md, C6; the user's answer to Q14): the work left on
 * her rig weighed, the first lieutenant's offer when it is badly cut and the enemy is not pressing, and the
 * order: away from her until clear, hove to, refitted.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { rangeTo } from "../../src/core/relative.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { REFIT_CLEAR, REFIT_WORTH, refitSeconds, refitWanted } from "../../src/orders/refit.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { ours, type GameEvent, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { sail } from "./support.ts";

const circe = (w: World) => w.ships.find((v) => v.id === "circe")!;
const reach = (w: World) => reachOf(circe(w).cls).long;
const range = (a: Vessel, b: Vessel) => rangeTo({ x: a.ship.x, y: a.ship.y }, { x: b.ship.x, y: b.ship.y });
const asked = (events: GameEvent[], kind: string) => events.filter((e) => e.type === "Inquiry" && e.data?.kind === kind);

/**
 * The sham fight at quarters, the Circe lying to `share` of her long reach due north of the Apollo with her
 * captain's mind taken away (she only lies to); the Apollo with two topsails split and three braces cut.
 */
function cutAboutHer(share: number, damage = true): World {
  const w = createTrial("sham-fight", 1, { par: false });
  const a = ours(w), c = circe(w);
  delete c.officer;
  issueOrder(w, { kind: "heave-to" }, c);
  c.ship.x = a.ship.x; c.ship.y = a.ship.y + share * reach(w); c.ship.u = 0; c.ship.v = 0;
  a.ship.heading = 90; a.ship.u = 5 * KNOT;
  issueOrder(w, { kind: "steer", heading: 90 });
  beatToQuarters(w);
  w.officers.silenced.push("spares-below", "spare-wanted");
  if (damage) {
    outOfAction(a.ship, ["fore-topsail", "main-topsail"]);
    rulingsOf(a).cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }, { group: "mizzen", done: 0 }];
  }
  return w;
}

describe("the work left on her rig (C6)", () => {
  it("two topsails split and three braces cut are worth hauling off for; a topgallant alone is not", () => {
    const w = cutAboutHer(2);
    expect(refitSeconds(w, ours(w))).toBeGreaterThan(REFIT_WORTH);
    expect(refitWanted(w, ours(w))).toBe(true);
    const light = cutAboutHer(2, false);
    outOfAction(ours(light).ship, ["fore-topgallant"]);
    expect(refitWanted(light, ours(light))).toBe(false);
  });
});

describe("the first lieutenant suggests hauling off to refit (C6)", () => {
  it("badly cut, the enemy in sight and not pressing: he offers it with the time hove to; yes is the order", () => {
    const w = cutAboutHer(0.8);
    const events = sail(w, 120, (types) => types.includes("Inquiry"));
    const q = asked(events, "refit-wanted");
    expect(q).toHaveLength(1);
    expect(describeEvent(q[0]!, w)).toMatch(/^First lieutenant: The rigging's badly cut, sir, and she isn't pressing us\. Shall we haul off and refit\? About \w+(?:-\w+)? minutes hove to\.$/);
    expect(answerInquiry(w, true)).toEqual({ kind: "refit" });
  });

  it("not while she presses us", () => {
    expect(asked(sail(cutAboutHer(0.3), 180), "refit-wanted")).toHaveLength(0);
  });
});

describe("haul off and refit (C6)", () => {
  it("the master opens the range, heaves to clear of her reach, bends the spares and knots the braces, and says she is refitted", () => {
    const w = cutAboutHer(0.8), a = ours(w);
    w.officers.silenced.push("refit-wanted");
    issueOrder(w, { kind: "refit" });
    const lying = sail(w, 30 * 60, (types) => types.includes("RefitLyingTo"));
    expect(lying.some((e) => e.type === "RefitLyingTo")).toBe(true);
    expect(range(a, circe(w))).toBeGreaterThan(REFIT_CLEAR * reach(w) - 50);
    const done = sail(w, 90 * 60, (types) => types.includes("Refitted"));
    const said = done.filter((e) => e.type === "Refitted").map((e) => describeEvent(e, w));
    expect(said).toEqual(["Master: She's refitted, sir: the new sails bent and the rigging knotted. Lying to."]);
    expect(a.ship.sails["fore-topsail"]!.split).toBe(false);
    expect(a.ship.sails["main-topsail"]!.split).toBe(false);
    expect(a.rulings!.cut).toEqual([]);
    expect(a.order?.status).toBe("completed");
    expect(a.crew.manoeuvre?.kind).toBe("heave-to");
  });
});

/** All but two of her sail trimmers out of action: the boatswain's work at a tenth of its pace under fire. */
function trimmersThinned(w: World): void {
  const a = ours(w), men = billFor(a.cls).groups.find((g) => g.id === "sail-trimmers")!.men;
  rulingsOf(a).out["sail-trimmers"] = men - Math.ceil(men / 10);
}

describe("a refit takes the period's time (T65)", () => {
  it("refitted when the work is done, though the enemy keeps her company short of clear", () => {
    const w = cutAboutHer(0.8, false), a = ours(w), c = circe(w);
    rulingsOf(a).cut = [{ group: "main", done: 0 }];
    w.officers.silenced.push("refit-wanted");
    issueOrder(w, { kind: "refit" });
    let said: string[] = [];
    for (let s = 0; s < 30 * 60 * 2 && !said.length; s++) {
      // The Circe keeps 0.8 of her long reach to the north of the Apollo: never clear.
      c.ship.x = a.ship.x; c.ship.y = a.ship.y + 0.8 * reach(w);
      said = sail(w, 0.5).filter((e) => e.type === "Refitted").map((e) => describeEvent(e, w) ?? "");
    }
    expect(a.order?.refit).toBe("opening");
    expect(said).toEqual(["Master: She's refitted, sir: the new sails bent and the rigging knotted. Still standing away from her."]);
    expect(a.order?.status).toBe("completed");
    expect(w.t).toBeLessThan(15 * 60);
  });

  it("hauled off, the whole company turns to the rigging: the work is weighed and done at the pace of a full company", () => {
    const thin = cutAboutHer(2), full = cutAboutHer(2);
    for (const w of [thin, full]) rulingsOf(ours(w)).stays = [{ mast: "fore", done: 0, at: w.t }];
    trimmersThinned(thin);
    sail(thin, 0.5); sail(full, 0.5);
    expect(ours(thin).ship.crew.hands).toBeLessThan(0.15);
    expect(refitSeconds(thin, ours(thin))).toBeCloseTo(refitSeconds(full, ours(full)), -1);
    expect(refitSeconds(thin, ours(thin)) / 60).toBeLessThan(40);
    thin.officers.silenced.push("refit-wanted");
    issueOrder(thin, { kind: "refit" });
    const t0 = thin.t;
    const done = sail(thin, 3 * 3600, (types) => types.includes("Refitted"));
    expect(done.some((e) => e.type === "Refitted")).toBe(true);
    expect((thin.t - t0) / 60).toBeLessThan(45);
  });
});
