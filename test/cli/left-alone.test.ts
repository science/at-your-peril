/** "Give me ten minutes of peace, and wake me if anything happens" (src/command/left-alone.ts): not understood in the rehearsal of mission 2, 2026-12-29. */
import { describe, expect, it } from "vitest";
import { leftAlone } from "../../src/command/left-alone.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute, submit } from "../../src/cli/session.ts";
import { onDeck } from "../../src/orders/cabin.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => { const w = pilotsLevel(1); delete w.channel!.planning; return w; });
const session = () => createSession(start(), { scenario: "pilots-channel", seed: 1, autoPause: "normal" });

describe("a captain who would be left alone", () => {
  it.each([
    ["Give me ten minutes of peace, and wake me if anything happens", "wait 10"], ["give me ten minutes' peace", "wait 10"], ["leave me be for a quarter of an hour", "wait 15"], ["Leave me alone for half an hour, and call me if there's anything", "wait 30"],
    ["Call me in ten minutes", "wait 10"], ["wake me in an hour, or sooner if there's trouble", "wait 60"], ["don't disturb me for twenty minutes unless something happens", "wait 20"], ["I want some peace and quiet for ten minutes", "wait 10"],
    ["wake me if anything happens", "next"], ["let me know when something happens", "next"], ["Call me if I'm needed.", "next"], ["Leave me in peace.", "next"], ["carry on until something happens", "next"], ["keep going till there's news", "next"], ["Don't call me unless there is need", "next"],
    ["I am going below. Call me at midnight", "call me at midnight"], ["I'm going below, wake me at half past five", "call me at half past five"], ["wake me at midnight", "call me at midnight"], ["Have me called at eight", "call me at eight"], ["wake me at 4:30, or sooner if there's trouble", "call me at 4:30"],
  ])("%s", (line, say) => { expect(leftAlone(line)?.say ?? null).toBe(say); });
  it.each(["call me when the light shows", "let me know when the boat's back", "call me at eight", "leave her alone", "carry on", "give me ten knots", "wait until dark", "call me when we are off the cove", "tell me when the spire and the tree are 84 degrees apart", "leave the cutter", "wake the watch", "wake me at the entry", "fetch me at once"])("not of this kind: %s", (line) => { expect(leftAlone(line)).toBeNull(); });
  it.each([["execute", execute], ["submit", submit]] as const)("time runs on for as long, and he is answered (%s)", async (_, how) => {
    const s = session(), t = s.clock.world.t, said = (await how(s, "Leave me be for four minutes, and wake me if anything happens")).join("\n");
    expect(said).toMatch(/Aye aye, sir\. You'll be called if there's need\./); expect(s.clock.world.t - t).toBe(240);
  });
  it.each([["execute", execute], ["submit", submit]] as const)("with no time named it is as at next (%s)", async (_, how) => {
    const a = session(), b = session(); await how(a, "wake me if anything happens"); await how(b, "next");
    expect(a.clock.world.t).toBe(b.clock.world.t); expect(a.clock.world.t).toBeGreaterThan(start().t);
  });
  it("going below, he goes below first", async () => {
    const s = session(); await submit(s, "I'll be below. Call me in five minutes."); expect(onDeck(s.clock.world)).toBe(false); expect(s.clock.world.t - start().t).toBe(300);
  });
});
