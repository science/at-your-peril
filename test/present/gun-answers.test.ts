/**
 * The user's gunnery questions (T96 item 4, the UAT of the first command, 2026-12-17): "will the guns bear on her?"
 * and "when will the guns be ready?", answered by the first lieutenant from the guns as they stand.
 */
import { describe, expect, it } from "vitest";
import { gunReadyTimes, runOut } from "../../src/orders/guns.ts";
import { ours } from "../../src/orders/world.ts";
import { gunsBearAnswer, gunsReadyAnswer } from "../../src/present/gun-answers.ts";

import { beatToQuarters, clearingLeft } from "../../src/orders/quarters.ts";
import { engaged, frigateAtSea, hold, sail } from "../orders/support.ts";

describe("will the guns bear on her?", () => {
  it("on her beam: yes, which side, and once they're run out if they are not", () => {
    const w = engaged();
    expect(gunsBearAnswer(w)).toBe("Yes, sir: the starboard guns bear on Target, once they're run out.");
    expect(gunsBearAnswer(w, "target")).toBe("Yes, sir: the starboard guns bear on Target, once they're run out.");
  });

  it("run out and loading: as they're ready; all ready: and they're ready", () => {
    const w = engaged();
    runOut(w, "starboard");
    hold(w, 20);
    expect(gunsBearAnswer(w)).toBe("Yes, sir: the starboard guns bear on Target, as they're ready.");
    hold(w, 600);
    expect(gunsBearAnswer(w)).toBe("Yes, sir: the starboard guns bear on Target, and they're ready.");
  });

  it("right ahead, the wind at north: no, where she lies, and the head that brings a broadside to bear", () => {
    const w = engaged({ south: 0, east: 900 });
    expect(gunsBearAnswer(w)).toBe("No, sir: she's right ahead. Bring her head to S and the larboard guns bear.");
  });

  it("with no vessel named and none at the guns: which one", () => {
    const w = engaged();
    delete ours(w).guns!.target;
    expect(gunsBearAnswer(w)).toBe("Bear on which vessel, sir?");
  });
});

describe("when will the guns be ready?", () => {
  it("a time for every working gun of a side, from its own crew's pace", () => {
    const w = engaged();
    const times = gunReadyTimes(w, "starboard");
    expect(times.length).toBe((ours(w).cls.armament ?? []).filter((g) => g.side === "starboard").length);
    expect(times.every((x) => x.seconds > 0)).toBe(true);
  });

  it("cast loose, loaded and run out from the start: a span for each side", () => {
    const w = engaged();
    expect(gunsReadyAnswer(w)).toMatch(/^Larboard (?:in about|in under|between) [a-z ]+; starboard (?:in about|in under|between) [a-z ]+, sir\.$/);
  });

  it("still clearing for action: no gun is ready before she is cleared", () => {
    const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0 });
    beatToQuarters(w);
    sail(w, 10);
    const left = clearingLeft(w);
    expect(left).toBeGreaterThan(30);
    expect(Math.min(...gunReadyTimes(w).map((x) => x.seconds))).toBeGreaterThan(left);
  });

  it("not at quarters: not till the drum beats, and how long clearing for action takes", () => {
    const w = frigateAtSea({ preset: "bare poles", windKn: 10, speedKn: 0 });
    expect(gunsReadyAnswer(w)).toMatch(/^Not till we beat to quarters, sir: clearing for action takes [a-z ]+, then the guns\.$/);
  });

  it("run out and pointed: ready now; the side asked for alone", () => {
    const w = engaged();
    runOut(w, "starboard");
    hold(w, 600);
    expect(gunReadyTimes(w, "starboard").every((x) => x.seconds === 0)).toBe(true);
    expect(gunsReadyAnswer(w, "starboard")).toBe("Starboard ready now, sir.");
  });

  it("some fired and reloading: so many ready now, the rest within a span", () => {
    const w = engaged();
    runOut(w, "starboard");
    hold(w, 600);
    const st = ours(w).guns!.state, g = (ours(w).cls.armament ?? []).find((x) => x.side === "starboard")!;
    st[g.id] = { ...st[g.id]!, loaded: null, stage: "cast-loose", busy: null };
    delete st[g.id]!.readyAt;
    expect(gunsReadyAnswer(w, "starboard")).toMatch(/^Starboard: [a-z-]+ ready now, the rest (?:in about|in under|between) [a-z ]+, sir\.$/);
  });
});
