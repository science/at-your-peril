/**
 * The anchorage's stranger fired on and taken (anchoring.md, Decided here 20; T91 Q75 step 2): she is the convoy's
 * one merchant, so her master weighs striking as the first command's merchants do (merchant-master.ts), struck she
 * is taken by boat as their prizes are, and the level ends when she is taken, has got away, or at the day's end.
 */
import { describe, expect, it } from "vitest";
import { execute } from "../../src/cli/session.ts";
import { stepConvoy } from "../../src/orders/convoy.ts";
import { colours } from "../../src/orders/colours.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { anchored, down, her, HOUR, until } from "./stranger-support.ts";
import { CABLE } from "../../src/core/units.ts";

const stateOf = (s: ReturnType<typeof anchored>["s"]) => s.clock.world.convoy?.vessels.find((x) => x.id === "stranger")?.state;

/** A gun of ours fired at her, and its shot fallen close aboard her. */
function firedOn(s: ReturnType<typeof anchored>["s"]): GameEvent[] {
  const v = her(s), t = s.clock.world.t;
  return [{ t, type: "ShotsFired", significance: 0, data: {} }, { t, type: "ShotFell", significance: 0, data: { x: v.ship.x + 30, y: v.ship.y, target: v.id } }];
}

describe("the anchorage's stranger fired on and taken (Decided here 20)", () => {
  it("she is the convoy's one merchant, sheltering, until something tells her what we are", () => {
    const { s } = anchored();
    expect(s.clock.world.convoy?.vessels.map((x) => [x.id, x.role])).toEqual([["stranger", "merchant"]]);
    expect(stateOf(s)).toBe("sheltering");
  });

  it("fired on at anchor, a timid master cuts and runs at the gun, and strikes at the shot: colours down, she lies to", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 7 * HOUR, () => down(her(s)).length > 0);
    const w = s.clock.world, cv = w.convoy!.vessels[0]!;
    cv.master = { kind: "timid", kept: 1 };
    w.convoy!.nextLook = w.t;
    stepConvoy(w, firedOn(s));
    expect(cv.state).toBe("struck");
    expect(colours(her(s))).toBeNull();
    const at = { x: her(s).ship.x, y: her(s).ship.y };
    until(s, log, w.t + 0.25 * HOUR);
    expect(cv.state).toBe("struck");
    expect(Math.hypot(her(s).ship.x - at.x, her(s).ship.y - at.y)).toBeLessThan(3 * CABLE);
  });

  it("struck, she is taken by our boat once a boat can live, and the level is over", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 7 * HOUR, () => down(her(s)).length > 0);
    const w = s.clock.world, cv = w.convoy!.vessels[0]!;
    cv.master = { kind: "timid", kept: 1 };
    log.push(...execute(s, "hoist our colours"));
    w.convoy!.nextLook = w.t;
    stepConvoy(w, firedOn(s));
    expect(cv.state).toBe("struck");
    // The gale eased to where a boat can live.
    until(s, log, 8 * HOUR);
    const from = log.length;
    log.push(...execute(s, "send the cutter to take possession of her"));
    until(s, log, 11 * HOUR, () => cv.state === "taken" || !!w.convoy!.ended);
    expect(cv.state, log.slice(from).join("\n")).toBe("taken");
    until(s, log, w.t + 0.5 * HOUR, () => !!w.convoy!.ended);
    expect(w.convoy!.ended).toBe("all-done");
    expect(log.slice(from).join("\n")).toMatch(/The level is over: (the chasse-marée|Espérance) is taken/);
  });

  it("let be, she weighs in the evening and gets away to seaward, and the level is over", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 16 * HOUR, () => !!s.clock.world.convoy!.ended);
    expect(stateOf(s)).toBe("escaped");
    const said = log.join("\n");
    expect(said).toMatch(/away to seaward/);
    expect(said).not.toMatch(/fog/i);
    expect(said).toMatch(/The level is over: (the chasse-marée|Espérance) has got away/);
  });

  it("the first command's words are not the anchorage's: no convoy count in the status, no word of the convoy", { timeout: 600_000 }, () => {
    const { s, log } = anchored();
    until(s, log, 6 * HOUR);
    log.push(...execute(s, "status"));
    const said = log.join("\n");
    expect(said).not.toMatch(/convoy|prizes|escorts|evening fog/i);
  });
});
