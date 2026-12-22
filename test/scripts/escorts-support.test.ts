/**
 * The fight measure's look at the lugger's support of the brig (tickets.md, T171, 1): each minute the brig fights,
 * whether the lugger lies within SUPPORT_RANGE of him; and, he struck, whether she keeps to windward of the sloop.
 */
import { describe, expect, it } from "vitest";
import { gameLine, playGame, playTask, rigSaid, summary, SUPPORT_RANGE, supportNow, windwardNow } from "../../scripts/escorts.ts";
import { CABLE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;

/** The brig fighting the sloop `toSloop` cables from her, the lugger `toBrig` cables from him. */
function scene(toSloop: number, toBrig: number): World {
  const w = createFirstCommand(1), us = ours(w).ship, brig = ship(w, "vigilante"), f = ship(w, "furet");
  Object.assign(brig.ship, { x: us.x + toSloop * CABLE, y: us.y });
  Object.assign(f.ship, { x: brig.ship.x, y: brig.ship.y + toBrig * CABLE });
  for (const v of [brig, f]) captainOf(v)!.fighting = true;
  return w;
}

describe("the lugger's support of the brig, measured (T171)", () => {
  it("counts a minute he fights, and whether she is within four cables of him", () => {
    expect(SUPPORT_RANGE).toBe(4 * CABLE);
    expect(supportNow(scene(3, 3))).toBe("within");
    expect(supportNow(scene(3, 5))).toBe("beyond");
  });

  it("no minute counts while the sloop is out of his reach, he does not fight, or either has struck", () => {
    expect(supportNow(scene(9, 3))).toBeNull();
    const idle = scene(3, 3);
    captainOf(ship(idle, "vigilante"))!.fighting = false;
    expect(supportNow(idle)).toBeNull();
    for (const id of ["vigilante", "furet"]) {
      const w = scene(3, 3);
      rulingsOf(ship(w, id)).beaten = { t: 0, why: "men" };
      expect(supportNow(w), id).toBeNull();
    }
  });

  it("the brig struck, whether she is to windward of the sloop or to leeward", () => {
    const w = scene(3, 3), us = ours(w).ship, f = ship(w, "furet"), r = (w.wind.meanDir * Math.PI) / 180;
    expect(windwardNow(w)).toBeNull();
    rulingsOf(ship(w, "vigilante")).beaten = { t: 0, why: "men" };
    Object.assign(f.ship, { x: us.x + 600 * Math.sin(r), y: us.y + 600 * Math.cos(r) });
    expect(windwardNow(w)).toBe("windward");
    Object.assign(f.ship, { x: us.x - 600 * Math.sin(r), y: us.y - 600 * Math.cos(r) });
    expect(windwardNow(w)).toBe("leeward");
  });

  it("each game's line and the group's sum say it", () => {
    const g = playTask({ plan: "straight", seed: 1, damage: "real", escorts: "coordinated", o: { limit: 5 } });
    expect(g.support).toEqual({ within: 0, of: 0 });
    const shown = { ...g, support: { within: 6, of: 10 }, after: { windward: 3, leeward: 1 }, lugger: "away" as const };
    expect(gameLine(shown)).toContain("lugger within 4 cables of the brig 6 of his 10 min fighting; he struck, to windward 3 min, to leeward 1; she got away");
    expect(summary([shown, { ...shown, support: { within: 0, of: 0 } }])).toContain("lugger supporting 60% of the brig's fighting; got away in 2");
  }, 60_000);
});

describe("the lugger hunted first (T171): the demo's opening, the lugger, then the brig", () => {
  it("knows a sail or a mast of hers gone by what our officers say, and not from another ship's", () => {
    expect(rigSaid("Furet", ["[10:40] Mr Penhallow (Master): The Furet's main lug topsail is shot away, sir!"])).toBe(true);
    expect(rigSaid("Furet", ["The Furet's mainmast is gone by the board, sir!"])).toBe(true);
    expect(rigSaid("Furet", ["The Furet as she looks, sir: her canvas full of holes; a shot in her mainmast."])).toBe(false);
    expect(rigSaid("Furet", ["The Vigilante's main topsail is shot away, sir!"])).toBe(false);
  });

  it("takes the Marie-Jeanne, then closes the lugger and not the brig, with chain if that is the plan (seed 21)", () => {
    const given: string[] = [];
    playGame("hunt-chain", 21, "real", "coordinated", (line) => { if (!line.startsWith("wait")) given.push(line); }, { limit: 110 });
    const at = (line: string) => given.indexOf(line);
    expect(at("hoist our colours")).toBeGreaterThan(at("hoist French colours"));
    expect(at("send the cutter to take possession of the Marie-Jeanne")).toBeGreaterThan(at("hoist our colours"));
    expect(at("close the Furet")).toBeGreaterThan(at("send the cutter to take possession of the Marie-Jeanne"));
    expect(at("load with chain shot")).toBeGreaterThan(at("close the Furet"));
    expect(given).not.toContain("close the Vigilante");
  }, 300_000);

  it("goes to the Furet herself, ordered once, where our people had taken a merchant of her rig for her (seed 5; T184)", () => {
    // Before T184 the orders to close and fire went to the Deux Frères, a chasse-marée seen to show no guns, and stood on
    // her till they were given again. Now no sail already seen not to be the Furet is taken for her.
    const given: string[] = [], told: string[] = [];
    const g = playGame("hunt", 5, "real", "coordinated", (line, said) => { if (!line.startsWith("wait")) given.push(line); told.push(...said); }, { limit: 150 });
    expect(told.join("\n")).toContain("is likeliest her, sir.");
    expect(told.join("\n")).not.toMatch(/The sail we took for the Furet is another, sir/);
    expect(given.filter((l) => l === "close the Furet").length).toBe(1);
    expect(given.filter((l) => l === "fire at the Furet as they bear").length).toBe(1);
    expect(g.theirMen.furet).toBeGreaterThan(0);
  }, 300_000);
});
