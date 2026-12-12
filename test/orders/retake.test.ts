/**
 * Escorts retake prizes (the-convoy-orders.md, 10): an escort fighting, not beaten, not pressing the sloop,
 * goes for a prize of ours much nearer her than the sloop is, with the sloop out of her reach; brought to under
 * her guns, the prize is French again and her prize crew prisoners; the letter tells it.
 */
import { describe, expect, it } from "vitest";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand, firstCommandReport } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { colours, showColours } from "../../src/orders/colours.ts";
import { takePrize } from "../../src/orders/prizes.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { RETAKE_S, RETAKE_WITHIN } from "../../src/orders/retake.ts";
import { ours, stepWorld, type GameEvent, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
function run(w: World, s: number, stop?: (e: GameEvent) => boolean): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < s * 2; i++) {
    const es = stepWorld(w);
    out.push(...es);
    if (stop && es.some(stop)) break;
  }
  return out;
}

/** The Marie-Jeanne our prize, `prize` cables off the Vigilante's bow; the sloop `sloop` cables astern of her; the rest far off. */
function scene(prize = 3, sloop = 12): World {
  const w = createFirstCommand(1);
  w.officers.enabled = false;
  for (const v of w.ships.slice(1)) if (v.id !== "vigilante" && v.id !== "marie-jeanne") v.ship.x += 100_000;
  const us = ours(w), vig = ship(w, "vigilante"), mj = ship(w, "marie-jeanne");
  const at = bodyToWorld(us.ship, sloop * CABLE, 0);
  Object.assign(vig.ship, { x: at.x, y: at.y, heading: us.ship.heading });
  const p = bodyToWorld(vig.ship, prize * CABLE, 0);
  Object.assign(mj.ship, { x: p.x, y: p.y });
  cv(w, "marie-jeanne").state = "taken";
  cv(w, "marie-jeanne").believes = "enemy";
  takePrize(w, mj);
  showColours(mj, "british");
  cv(w, "vigilante").believes = "enemy";
  const c = captainOf(vig)!;
  c.fighting = true;
  beatToQuarters(w, vig);
  vig.quarters!.readyAt = w.t;
  return w;
}

describe("not under our guns (ticket T24; the playtest, seed 3)", () => {
  it("a prize 4 cables from us, the escort 6 cables off and 2 from her: she does not try for her", () => {
    const w = scene(-2, 6);
    expect(Math.hypot(ship(w, "marie-jeanne").ship.x - ours(w).ship.x, ship(w, "marie-jeanne").ship.y - ours(w).ship.y)).toBeCloseTo(4 * CABLE, -1);
    run(w, 30);
    expect(captainOf(ship(w, "vigilante"))!.retaking).toBeUndefined();
  });

  it("going for a prize, she gives it up when the sloop brings the prize under her guns", () => {
    const w = scene();
    run(w, 30);
    expect(captainOf(ship(w, "vigilante"))!.retaking).toBe("marie-jeanne");
    const mj = ship(w, "marie-jeanne"), at = bodyToWorld(mj.ship, -3 * CABLE, 0);
    Object.assign(ours(w).ship, { x: at.x, y: at.y });
    run(w, 10);
    expect(captainOf(ship(w, "vigilante"))!.retaking).toBeUndefined();
  });
});

describe("an escort retakes a prize", () => {
  it("the prize much nearer her than the sloop, the sloop out of her reach: she makes for the prize, and the lookout says so", () => {
    const w = scene();
    w.officers.enabled = true;
    const out = run(w, 30);
    expect(captainOf(ship(w, "vigilante"))!.retaking).toBe("marie-jeanne");
    const told = out.filter((e) => e.type === "EscortRetaking");
    expect(told).toHaveLength(1);
    expect(describeEvent(told[0]!, w)).toBe("Officer of the watch: The Vigilante's making for the Marie-Jeanne, sir: she means to retake her.");
  });

  it("brought to under her guns, the prize is French again, her prize crew prisoners; the letter tells it", () => {
    const w = scene(2);
    const out = run(w, 3600, (e) => e.type === "PrizeRetaken");
    const e = out.find((x) => x.type === "PrizeRetaken");
    expect(e?.data).toMatchObject({ vessel: "marie-jeanne", by: "Vigilante" });
    const mj = ship(w, "marie-jeanne");
    expect(mj.prize).toBeUndefined();
    expect(colours(mj)).toBe("french");
    expect(cv(w, "marie-jeanne").state).not.toBe("taken");
    expect(cv(w, "marie-jeanne").retakenBy).toBe("Vigilante");
    expect(describeEvent(e!, w)).toMatch(/^First lieutenant: The Vigilante has retaken the Marie-Jeanne, sir: .* prisoners\.$/);
    expect(firstCommandReport(w).join("\n")).toContain("the Marie-Jeanne, taken possession of, was retaken by the Vigilante");
    expect(RETAKE_WITHIN).toBeLessThanOrEqual(2 * CABLE);
    expect(RETAKE_S).toBeGreaterThan(0);
  });

  it("not with the sloop within her reach: she fights the sloop", () => {
    const w = scene(2, 4);
    run(w, 60);
    expect(captainOf(ship(w, "vigilante"))!.retaking).toBeUndefined();
  });

  it("pressing a beaten sloop comes first", () => {
    const w = scene(2, 6);
    const r = rulingsOf(ours(w));
    r.real = true; r.killed = 40; r.wounded = 40;
    run(w, 30);
    const c = captainOf(ship(w, "vigilante"))!;
    expect(c.pressing).toBe(true);
    expect(c.retaking).toBeUndefined();
  });
});
