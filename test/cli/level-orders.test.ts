/**
 * A level's written orders at the terminal (tickets.md T93): printed when the level opens, again by "orders", and
 * the aim of the moment in the status.
 */
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";
import { stepWorld } from "../../src/orders/world.ts";

function landing() {
  const r = startLevel("landing", { seed: 6, autoPause: "off", station: null, save: null, replay: null });
  if ("error" in r) throw new Error(r.error);
  return r;
}

describe("the landing's written orders at the terminal", () => {
  it("are printed when the level opens, from Captain d'Auvergne, with the cove's bearing and the light's hour", () => {
    const text = landing().lines.join("\n");
    expect(text).toMatch(/YOUR ORDERS \(from Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey\)/);
    expect(text).toMatch(/the cove on the coast of Brittany that now bears [a-z-]+(?: by [a-z]+)?, about [a-z ]+ miles? of you/);
    expect(text).toMatch(/from about half past five in the evening/);
    expect(text).toMatch(/\(orders reads them again; status gives your aim of the moment\.\)/);
  });

  it("are read again by 'orders'", () => {
    const { session } = landing();
    expect(execute(session, "orders").join("\n")).toMatch(/YOUR ORDERS .*\n[\s\S]*land the four persons embarked with you/);
  });

  it("put the aim of the moment in the status", () => {
    const { session } = landing();
    execute(session, "wait 1");
    // To windward on this seed, she cannot be there by the hour, and it is told as the light's hour and not as hers.
    expect(execute(session, "status").join("\n")).toMatch(/Aim: Close the cove, darkened: the friends' light should show at half past five in the evening/);
  });
});

it("the way to the cove is worked out every two minutes, and not at every step: it made each step of the night thirty times as long (2026-12-30)", () => {
  const w = landing().session.clock.world, at = new Set<number>();
  for (let i = 0; i < 2 * 300; i++) { stepWorld(w); at.add(w.levelOrders!.made!.t); }
  expect(at.size).toBe(3);
});

describe("the boat phrasings the user typed in the landing (T93)", () => {
  it("read as the order to land the passengers", () => {
    for (const line of ["load the landing party in the cutter", "load the cutter"]) {
      const { session } = landing();
      session.clock.world.service!.lightAsked = true; // his question of the friends' light (T187, 2) is not what this tests
      const said = execute(session, line).join("\n");
      expect(said, line).not.toMatch(/don't understand|no party/i);
      expect(said, line).toMatch(/cutter|boat/i);
    }
  });
});

describe("making for a place in the orders (75's find)", () => {
  it("is understood: 'make for the cove' is not 'I see no cove'", () => {
    const { session } = landing();
    const said = execute(session, "make for the cove").join("\n");
    expect(said).not.toMatch(/I see no cove|Which mark/);
    expect(said).toMatch(/cove/i);
  });
});
