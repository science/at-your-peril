/**
 * "I have the sails" (the user's play, 2026-12-29): said after "I have the helm", it was not understood. The captain takes what he names out of the master's hands, and is told who has what.
 */
import { describe, expect, it } from "vitest";
import { takesOver } from "../../src/cli/belay.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { conOf } from "../../src/orders/con.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { ours } from "../../src/orders/world.ts";

/** The master with the helm and the sails: matching the hoy's course and speed. */
function hisShip() {
  const s = createSession(SCENARIOS.hoy!.create(1), { autoPause: "off" }), w = s.clock.world;
  issueOrder(w, { kind: "keep-station", target: "hoy", name: "the hoy", mode: "match" });
  issueOrder(w, { kind: "match-course", target: "hoy", name: "the hoy" });
  expect(conOf(w)).toMatchObject({ helm: "master", sails: "master" });
  return { s, w };
}

describe("the captain takes the helm or the sails back by saying so", () => {
  it("reads what he takes, and leaves every other line alone", () => {
    expect(takesOver("I have the sails")).toEqual(["sails"]);
    expect(takesOver("I'll take the helm, Mr Penhallow")).toEqual(["helm"]);
    expect(takesOver("I have the sails and the course")).toEqual(["helm", "sails"]);
    expect(takesOver("I have the ship")).toEqual(["helm", "sails"]);
    for (const line of ["I have the hoy in sight", "take the sails in", "who has the helm?", "I have the letter", "take her in tow", "I'll take her", "I'll take the ship", "I will have the topsails set"]) expect(takesOver(line), line).toBeNull();
  });

  it("the sails alone: the master keeps the helm", () => {
    const { s, w } = hisShip(), plan = structuredClone(ours(w).ship.sails);
    expect(execute(s, "I have the sails").join(" ")).toMatch(/^Master: I have the helm, sir; the sails are yours\./);
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "captain" });
    expect(ours(w).ship.sails).toEqual(plan);
  });

  it("the helm, and then the sails: he has the ship, and she stands on as she was", () => {
    const { s, w } = hisShip();
    expect(execute(s, "I have the helm").join(" ")).toMatch(/^Master: The helm is yours, sir; I have the sails\./);
    expect(execute(s, "I have the sails").join(" ")).toMatch(/^Master: You have the ship, sir\./);
    expect(conOf(w)).toMatchObject({ helm: "captain", sails: "captain" });
  });

  it("both in one breath, and what he has already changes nothing", () => {
    const { s, w } = hisShip();
    expect(execute(s, "I have the sails and the course").join(" ")).toMatch(/^Master: You have the ship, sir\./);
    const order = structuredClone(ours(w).crew.helm.order);
    expect(execute(s, "I have the ship").join(" ")).toMatch(/^Master: You have the ship, sir\./);
    expect(ours(w).crew.helm.order).toEqual(order);
  });
});
