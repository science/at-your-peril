/**
 * Ticket T28 (the playtest, seed 6 umpires): the crew status read "wearing: come to" for twenty minutes after
 * the wear. A wear ends when she lies within ten degrees of her new wind, steady; a ship that cannot hold that
 * (damaged aloft, griping) stayed in "come to" for good. After a few minutes coming to, she is as round as she
 * will be, and the wear is done.
 */
import { describe, expect, it } from "vitest";
import { startWear, stepManoeuvre } from "../../src/crew/manoeuvres.ts";
import { envOf, closeHauled } from "./support.ts";

describe("coming to after a wear (T28)", () => {
  it("a ship that never lies within ten degrees of her new wind is round after a few minutes, not wearing for good", () => {
    const s = closeHauled({ preset: "topsails", windKn: 12, steadyWind: true });
    const env = envOf(s);
    const m = startWear(s.ship, env, 62);
    m.phase = "come to";
    m.phaseT = 0;
    m.targetTwa = -(Math.abs(m.targetTwa)); // her new wind, on the other side from where she lies (she never comes to it)
    const done: string[] = [];
    for (let t = 0; t < 10 * 60 && !done.includes("ManoeuvreCompleted"); t += 0.5) done.push(...stepManoeuvre(m, s.ship, s.helm, env, 0.5).map((e) => e.type));
    expect(done).toContain("ManoeuvreCompleted");
  });
});
