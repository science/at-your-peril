/**
 * Boarding and the enemy's nerve (the-ships-company-plan.md, K4), with nerve on (--nerve) and only then:
 * - a sloop whose people have mostly gone below is beaten: the escorts press her and lay her aboard;
 * - her boarders called away shake an escort's own people (boardOrdered's shock, "board-ordered");
 * - boarders whose people have mostly gone below do not cross: she does not take us.
 * (Our people's shock as she lays us aboard, and the muster to repel counting only those standing, are K2's: nerve.test.ts.)
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { NERVE_KINDS, type NerveStateName } from "../../src/crew/company.ts";
import { billFor } from "../../src/crew/quarter-bill.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { MUSTER_S, TAKEN_S, sloopBeaten, stepPress } from "../../src/orders/press.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;

/** Her groups at quarters, every one in `state`. */
function nerveOf(w: World, v: Vessel, state: NerveStateName): void {
  v.nerve = { groups: {}, shocks: [] };
  for (const g of billFor(v.cls).groups) if (NERVE_KINDS.includes(g.kind)) v.nerve.groups[g.id] = { nerve: state === "holding" ? 1 : 0, state, since: w.t };
}

/** Seed 1 with nerve on: the Vigilante knowing us, eager, half a cable off our beam; the rest far off; both at quarters. */
function scene(): World {
  const w = createFirstCommand(1);
  w.nerve = true;
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante") v.ship.x += 100_000;
  const v = ship(w, "vigilante"), at = bodyToWorld(ours(w).ship, 0, 0.5 * CABLE);
  Object.assign(v.ship, { x: at.x, y: at.y, heading: ours(w).ship.heading });
  cv(w, "vigilante").believes = "enemy";
  const c = captainOf(v)!;
  c.fighting = true;
  c.temperament = "eager";
  nerveOf(w, ours(w), "holding");
  nerveOf(w, v, "holding");
  return w;
}
const beatenByMen = (w: World) => { const r = rulingsOf(ours(w)); r.real = true; r.killed = 40; r.wounded = 40; };
function press(w: World, s: number): void {
  for (let i = 0; i < s * 2 && !w.convoy!.ended; i++) { w.t += 0.5; stepPress(w); }
}

describe("boarding, and the enemy's nerve (K4)", () => {
  it("our people mostly gone below: the sloop is beaten, with nerve on and only then", () => {
    const w = scene();
    rulingsOf(ours(w));
    expect(sloopBeaten(w)).toBeNull();
    nerveOf(w, ours(w), "broken");
    expect(sloopBeaten(w)).toBe("nerve");
    delete w.nerve;
    expect(sloopBeaten(w)).toBeNull();
  });

  it("her boarders called away: the escort's own people suffer the shock of it, once", () => {
    const w = scene();
    beatenByMen(w);
    press(w, 30);
    expect(captainOf(ship(w, "vigilante"))!.boarding).toBe(true);
    expect(ship(w, "vigilante").nerve!.shocks.filter((s) => s.kind === "board-ordered")).toHaveLength(1);
  });

  it("her people gone below, her boarders do not cross: we are not taken; when they rally, we are", () => {
    const w = scene();
    beatenByMen(w);
    press(w, 2);
    nerveOf(w, ship(w, "vigilante"), "broken");
    press(w, MUSTER_S + 4 * TAKEN_S);
    expect(w.convoy!.ended).toBeFalsy();
    nerveOf(w, ship(w, "vigilante"), "holding");
    press(w, 2);
    expect(w.convoy!.ended).toBe("taken");
  });

  it("with nerve off her people's nerve is not read: she takes us in the boarding rule's time", () => {
    const w = scene();
    delete w.nerve;
    beatenByMen(w);
    nerveOf(w, ship(w, "vigilante"), "broken");
    press(w, MUSTER_S + TAKEN_S);
    expect(w.convoy!.ended).toBe("taken");
    expect(ship(w, "vigilante").nerve!.shocks).toHaveLength(0);
  });
});
