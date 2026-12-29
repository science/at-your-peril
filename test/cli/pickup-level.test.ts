/**
 * The pickup (mission-2-joined.md, J5; a-particular-service.md, act 3): the seventh night after the landing, the
 * passengers ashore at the cove showing their light, to be taken off by boat before first light. Played from the
 * career only: not in the level menu.
 */
import { describe, expect, it } from "vitest";
import { landingEpoch, pickupLevel } from "../../src/cli/landing-level.ts";
import { LEVELS } from "../../src/cli/levels.ts";
import { startLevel } from "../../src/cli/game.ts";
import { levelAim } from "../../src/orders/level-orders.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { pickupStep } from "../../src/orders/pickup-aims.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { doubtWords } from "../../src/orders/dead-reckoning.ts";

describe("the pickup night", () => {
  it("is the seventh night after the landing, the passengers ashore at the cove, their light to show", () => {
    const w = pickupLevel(6);
    expect(w.epoch).toBe(landingEpoch(29) + 7 * 86_400_000);
    expect(w.shoreParties![0]).toMatchObject({ id: "passengers", where: "ashore", place: "cove" });
    expect(w.service).toMatchObject({ party: "passengers", place: "cove", how: "take-off" });
    expect(w.lanterns![0]).toMatchObject({ party: "passengers" });
    expect(w.levelOrders).toMatchObject({ id: "pickup" });
    expect(w.levelOrders!.lines.join(" ")).toMatch(/take off/i);
  });

  it("the master's doubt stands on the land lost coming in from the offing, not on Jersey, a week behind her (the agent's UAT, 2026-12-19)", () => {
    expect(doubtWords(pickupLevel(6))).toBe("No fix since we lost the land, sir: I'd not swear to her within two miles.");
  });

  it("gives the aim of the moment from its orders", () => {
    const w = pickupLevel(6);
    stepWorld(w);
    expect(levelAim(w)).toMatch(/cove/);
  });

  it("ends when the passengers are aboard and no boat is out", () => {
    const w = pickupLevel(6);
    w.shoreParties![0]!.where = "ship";
    delete w.shoreParties![0]!.place;
    stepWorld(w);
    expect(w.service!.ended).toBe("taken-off");
  });

  it("ends at daybreak with them left ashore if they were not taken off", () => {
    const w = pickupLevel(6);
    w.service!.dark = true;
    w.t = 26 * 3600; // ten the next morning, after sunrise
    stepWorld(w);
    stepWorld(w); // the sky is noted after the first step
    expect(w.service!.ended).toBe("left-ashore");
  });

  it("is not in the level menu, and starts by its name", () => {
    expect(LEVELS.map((l) => l.name)).not.toContain("pickup");
    const r = startLevel("pickup", { seed: 6, autoPause: "off", station: null, save: null, replay: null });
    expect("error" in r).toBe(false);
  });
});

describe("too much surf to take them off (T218)", () => {
  const rough = (night: 6 | 9) => {
    const w = pickupLevel(6, night), s = createSession(w, { scenario: "pickup", seed: 6, autoPause: "off" });
    w.sky = { dark: true, moonUp: false };
    Object.assign(ours(w).ship, { x: 0, y: 1000 });
    w.lanterns![0]!.answered = w.t;
    w.sea.waveHeight = 3;
    return { w, s, say: (line: string) => execute(s, line).join("\n") };
  };
  it("the boat back with nothing done, the captain may leave it for tomorrow, and the night ends", () => {
    const p = rough(6);
    p.w.service!.risked = true; // the boat sent all the same, against the first lieutenant's counsel
    p.w.service!.tooRough = true;
    expect(pickupStep(p.w)!.aim).toMatch(/lie off until it goes down, or come back tomorrow/);
    expect(p.say("how is the surf?")).toMatch(/too much surf on that beach for any boat/);
    expect(p.say("come back tomorrow")).toMatch(/two lights/); // questioned once
    expect(p.say("go without")).toMatch(/night is over: the passengers are left for tomorrow/);
    expect(p.s.dayEnded).toBe(true);
  });
  it("but not on the last night of the four", () => {
    const p = rough(9);
    p.w.service!.tooRough = true;
    expect(pickupStep(p.w)!.remind).toMatch(/last night they'll wait/);
    p.say("come back tomorrow");
    expect(p.s.dayEnded).toBe(false);
  });
});
