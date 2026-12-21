/**
 * The escort's signals to her convoy (docs/design/the-merchant-masters.md, "The escorts covering the
 * convoy"; research SOURCED, 1796): the gun-brig, as commodore, makes "close on me" once she knows the
 * sloop an enemy, "make for the fog" when the lugger is beaten, and "every man for himself" as she
 * strikes. Each master who sees a signal obeys it three times in four, by his own dice.
 */
import { knowTheFrenchIn } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { Rng } from "../../src/core/rng.ts";
import { CABLE, NAUTICAL_MILE } from "../../src/core/units.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { OBEYS, obeys, stepConvoy } from "../../src/orders/convoy.ts";
import { showColours } from "../../src/orders/colours.ts";
import { bodyToWorld } from "../../src/ship/outline.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { ours, type Vessel, type World } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";

const ship = (w: World, id: string) => w.ships.find((x) => x.id === id)!;
const cv = (w: World, id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
const look = (w: World): GameEvent[] => { w.convoy!.nextLook = 0; return stepConvoy(w, []); };

function put(w: World, id: string, from: Vessel, along: number, out: number): void {
  const v = ship(w, id), at = bodyToWorld(from.ship, along, out);
  v.ship.x = at.x;
  v.ship.y = at.y;
}

/** Our colours up; the brig a mile off on our starboard beam and knowing us; the Marie-Jeanne beyond us from her; the rest far off. */
function scene(): World {
  const w = knowTheFrenchIn(createFirstCommand(1));
  showColours(ours(w), "own");
  for (const v of w.ships.slice(1)) v.ship.x += 60 * NAUTICAL_MILE;
  put(w, "vigilante", ours(w), 0, NAUTICAL_MILE);
  put(w, "furet", ours(w), 3 * CABLE, NAUTICAL_MILE);
  // The Marie-Jeanne on our far side from the brig: her own judgement is to run, the sloop being in her way.
  put(w, "marie-jeanne", ours(w), 0, -3 * CABLE);
  return w;
}

describe("the escort's signals to the convoy", () => {
  it("each master obeys a signal three times in four, by his own dice", () => {
    const dice = new Rng(7);
    let yes = 0;
    for (let i = 0; i < 2000; i++) if (obeys(dice)) yes++;
    expect(OBEYS).toBe(0.75);
    expect(yes / 2000).toBeGreaterThan(0.72);
    expect(yes / 2000).toBeLessThan(0.78);
  });

  it("the brig makes 'close on me' once she knows the sloop; a master who obeys makes for her though his own judgement is to run", () => {
    const w = scene();
    cv(w, "vigilante").believes = "enemy";
    cv(w, "marie-jeanne").obeys = { "close-on-me": true };
    const out = look(w);
    expect(w.convoy!.signals?.map((x) => x.kind)).toEqual(["close-on-me"]);
    const said = out.find((e) => e.type === "EscortSignal")!;
    expect(describeEvent(said, w)).toBe("Lookout: Deck there! Vigilante has made a signal to her convoy!");
    expect(cv(w, "marie-jeanne").believes).toBe("enemy");
    expect(cv(w, "marie-jeanne").state).toBe("covering");
    look(w);
    expect(w.convoy!.signals).toHaveLength(1);
  });

  it("a master who does not obey 'close on me' goes by his own judgement", () => {
    const w = scene();
    cv(w, "vigilante").believes = "enemy";
    cv(w, "marie-jeanne").obeys = { "close-on-me": false };
    look(w);
    expect(cv(w, "marie-jeanne").state).toBe("running");
  });

  it("the lugger beaten, the brig makes 'make for the fog': a master who obeys runs, one who does not stays under her guns", () => {
    const w = scene();
    for (const id of ["vigilante", "furet"]) cv(w, id).believes = "enemy";
    for (const id of ["marie-jeanne", "sainte-anne"]) {
      put(w, id, ship(w, "vigilante"), 0, id === "marie-jeanne" ? 100 : -100);
      cv(w, id).believes = "enemy";
      cv(w, id).state = "covering";
    }
    cv(w, "marie-jeanne").obeys = { "make-for-fog": true };
    cv(w, "sainte-anne").obeys = { "make-for-fog": false };
    ship(w, "furet").rulings = { beaten: { t: 0, why: "men" } } as Vessel["rulings"];
    look(w);
    expect(w.convoy!.signals?.map((x) => x.kind)).toContain("make-for-fog");
    expect(cv(w, "marie-jeanne").state).toBe("running");
    expect(cv(w, "sainte-anne").state).toBe("covering");
  });

  it("the brig beaten, she makes 'every man for himself' as she strikes, and every master under her guns runs", () => {
    const w = scene();
    cv(w, "vigilante").believes = "enemy";
    put(w, "marie-jeanne", ship(w, "vigilante"), 0, 100);
    cv(w, "marie-jeanne").believes = "enemy";
    cv(w, "marie-jeanne").state = "covering";
    cv(w, "marie-jeanne").obeys = { "every-man": false };
    ship(w, "vigilante").rulings = { beaten: { t: 0, why: "men" } } as Vessel["rulings"];
    look(w);
    expect(w.convoy!.signals?.map((x) => x.kind)).toContain("every-man");
    expect(cv(w, "marie-jeanne").state).toBe("running");
  });
});
