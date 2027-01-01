/**
 * A boat has one errand, the last one ordered (the user's play of the pilot's channel, 2026-12-29: "loading the jolly boat creates this 'who's on first' command chaos. The LT should
 * simply respond to what's happening"). The user's own lines, at the user's hour, both ways a line can be given.
 */
import { describe, expect, it } from "vitest";
import { submit, type Session } from "../../src/cli/session.ts";
import { boatInPlace } from "../../src/orders/boats.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { at, bothOut, cutter, four, jolly, lightAnswered, say, soldiers, until } from "../support/pool.ts";

const give = async (s: Session, way: string, line: string) => (way === "submit" ? (await submit(s, line)).join("\n") : say(s, line));
const WAYS = ["execute", "submit"];

describe("the user's game: the cutter sent, and then the jolly boat", () => {
  it.each(WAYS)("brought up is hauled alongside and manned, sent ashore is for the soldiers, and she is never hoisted in (%s)", async (way) => {
    const { s, w } = bothOut(at(16, 50));
    lightAnswered(w);
    // Nothing said of the four, he asks (four-asked.test.ts).
    expect(await give(s, way, "send the cutter to shore")).toMatch(/Are they to go in the cutter\?/);
    const sent = await give(s, way, "yes");
    // How long they are getting in, and when she shoves off (B 1).
    expect(sent).toMatch(/The four are going down into her with their boxes: she'll shove off at about .*back by/);
    expect(await give(s, way, "send the cutter ashore")).not.toMatch(/away already/);
    expect(await give(s, way, "what's the status of the cutter?")).toMatch(/alongside.*getting down into her.*she'll shove off in (?:eleven|twelve) minutes/);

    const up = await give(s, way, "bring up the jolly boat");
    expect(up).toMatch(/haul the jolly boat up alongside to (?:starboard|larboard), aye aye, sir, and man her/i);
    expect(up).not.toMatch(/hoist|heave to/i);
    expect(await give(s, way, "status")).toMatch(/jolly boat.*(?:hauled up alongside|hauling alongside|tow)/i);

    const ashore = await give(s, way, "send the jolly boat to shore");
    expect(ashore).toMatch(/for the soldiers, aye aye/); expect(ashore).not.toMatch(/nobody aboard|hoist/i);
    expect(await give(s, way, "status")).toMatch(/jolly boat[^;]*(?:being manned, to go in for the soldiers|pulling in)/);
    expect(await give(s, way, "where is the jolly boat?")).toMatch(/being manned, sir, to go in for the soldiers/);

    const heard = until(s, () => four(w).where !== "ship" && !!soldiers(w).ferried?.jolly && soldiers(w).ferried!.jolly!.stage !== "lowering", 25);
    expect(heard.match(/The cutter's away, sir, with the four in her/g)).toHaveLength(1);
    expect(heard).not.toMatch(/hoist|stowed/i);
    expect(await give(s, way, "where is the jolly boat?")).toMatch(/for the soldiers|soldiers come down|taking the soldiers in|coming off to us, sir, with nine of them in her/);
    // Whichever it is, she is at the soldiers' ferry: before the cutter shoves off she may have been met and have her first nine (T288: she pulls in two minutes sooner).
    expect(["in", "loading", "out"]).toContain(soldiers(w).ferried!.jolly!.stage); expect(jolly(w)).toBeTruthy(); expect(ours(w).boats.work).toBeFalsy();
  }, 120_000);

  it.each(WAYS)("hoisted in first, and then sent ashore: put back in the water, and sent for the soldiers, in one line (%s)", async (way) => {
    const { s, w } = bothOut(at(16, 50));
    lightAnswered(w);
    await give(s, way, "send the passengers in the cutter"); until(s, () => four(w).where === "boat", 15);
    await give(s, way, "hoist in the jolly boat");
    until(s, () => !jolly(w) && !ours(w).boats.work, 12);
    expect(await give(s, way, "where is the jolly boat")).toMatch(/aboard, sir/);
    const said = await give(s, way, "send the jolly boat ashore");
    expect(said).toMatch(/for the soldiers, aye aye, sir: we'll lower her, and she'll be manned and away in four minutes/);
    expect(said).not.toMatch(/nobody aboard/);
    until(s, () => soldiers(w).ferried?.jolly?.stage === "in", 8);
  }, 120_000);

  it("an order in the middle of hoisting her in stops it, and he says so", () => {
    const { s, w } = bothOut(at(16, 50));
    lightAnswered(w); say(s, "send the passengers in the cutter"); until(s, () => four(w).where === "boat", 15);
    say(s, "bring up the jolly boat"); until(s, () => !!boatInPlace(w, "jolly-boat"), 5);
    say(s, "hoist in the jolly boat"); say(s, "wait 1");
    expect(say(s, "send the jolly boat ashore")).toMatch(/for the soldiers, aye aye.*She'll not be hoisted in/s);
    expect(ours(w).boats.work).toBeFalsy();
  }, 120_000);

  it("belay the jolly boat stops her hoisting in, and she lies alongside, manned", () => {
    const { s, w } = bothOut();
    say(s, "bring up the jolly boat"); until(s, () => !!boatInPlace(w, "jolly-boat"), 5);
    say(s, "hoist in the jolly boat");
    expect(say(s, "belay the jolly boat")).toMatch(/hoisting in the jolly boat.*alongside, manned/is);
    say(s, "wait 6");
    expect(jolly(w)).toBeTruthy(); expect(ours(w).boats.work).toBeFalsy();
  }, 120_000);
});

describe("the passengers down into the cutter early (seats.ts)", () => {
  it.each(WAYS)("before the light: twelve minutes, he says when they are in, and she shoves off at once when sent (%s)", async (way) => {
    const { s, w } = bothOut();
    expect(await give(s, way, "put the passengers in the cutter")).toMatch(/The four down into the cutter, aye aye, sir.*twelve minutes/);
    say(s, "wait 7");
    expect(await give(s, way, "status")).toMatch(/the four getting down into her, two of them in her/);
    expect(await give(s, way, "is the cutter in sight?")).toMatch(/alongside.*Two are in her/);
    expect(four(w).where).toBe("ship");
    const heard = until(s, () => ours(w).boats.seats?.going === 0, 7);
    expect(heard).toMatch(/1st Lieut.*The cutter has the four in her, sir, with their boxes/);
    lightAnswered(w);
    expect(await give(s, way, "send the cutter ashore")).toMatch(/The four are in her, and she's shoving off now/);
    until(s, () => four(w).where === "boat", 1);
  }, 120_000);

  it("sent while they are getting in, she waits only for the last of them", () => {
    const { s, w } = bothOut();
    say(s, "load the passengers"); say(s, "wait 6.5"); lightAnswered(w);
    const t = w.t; say(s, "send the cutter ashore");
    until(s, () => four(w).where === "boat", 7);
    expect(w.t - t).toBeGreaterThan(4 * 60); expect(w.t - t).toBeLessThan(6.5 * 60);
  }, 120_000);

  it("they are had out again, and are got out of her before she is hoisted in", () => {
    const { s, w } = bothOut();
    say(s, "embark the passengers"); say(s, "wait 4");
    expect(say(s, "get the passengers out of the cutter")).toMatch(/up out of the cutter, aye aye/);
    until(s, () => !ours(w).boats.seats, 5);
    say(s, "embark the passengers"); say(s, "wait 4");
    expect(say(s, "hoist in the cutter")).toMatch(/as soon as the four are up out of her/);
    until(s, () => !cutter(w), 20);
    expect(four(w).where).toBe("ship"); expect(ours(w).boats.seats).toBeUndefined();
  }, 120_000);

  it("he offers it once, with the cutter manned alongside; and yes does it", () => {
    const { s, w } = bothOut(at(16, 30));
    w.officers.silenced = w.officers.silenced.filter((k) => k !== "seats-offered");
    const heard = until(s, () => w.officers.inquiry?.kind === "seats-offered", 5);
    expect(heard).toMatch(/The cutter's manned, sir. Shall the four go down into her\?/);
    expect(say(s, "yes")).toMatch(/down into the cutter, aye aye/);
    expect(ours(w).boats.seats?.going).toBe(1);
  }, 120_000);
});
