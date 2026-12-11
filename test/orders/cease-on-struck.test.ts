/**
 * Playtest (2026-12-11, game 9b): our guns kept firing at a merchant after she struck, until the magazine was
 * empty, and she was told struck in the escorts' words. A struck or taken vessel is never fired on: whoever she
 * is, our guns cease on her. And a merchant strikes by her master's decision alone (the-merchant-masters.md),
 * never by the rulings that make an escort strike (real-damage.md, step 6).
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { fireAsTheyBear, gunTarget, setGunTarget } from "../../src/orders/firing.ts";
import { gunsOf } from "../../src/orders/guns.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { strikesWhy } from "../../src/orders/strike.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { ours } from "../../src/orders/world.ts";

describe("no fire on a vessel that has struck", () => {
  it("a merchant struck: our guns cease firing on her", () => {
    const w = createFirstCommand(1), us = ours(w);
    setGunTarget(w, "marie-jeanne", us);
    fireAsTheyBear(w, us);
    w.convoy!.vessels.find((v) => v.id === "marie-jeanne")!.state = "struck";
    stepConvoy(w, []);
    expect(gunTarget(w, us)).toBeNull();
    expect(gunsOf(us).fire).not.toBe("as-they-bear");
  });

  it("a merchant is never ruled beaten: her master decides", () => {
    const w = createFirstCommand(1), mj = w.ships.find((v) => v.id === "marie-jeanne")!, r = rulingsOf(mj);
    r.out = { crew: mj.cls.complement };
    r.told = [{ t: 0, items: [{ what: "men", by: "first-lieutenant", after: 0, men: mj.cls.complement }] }];
    expect(strikesWhy(w, mj)).toBeNull();
  });
});
