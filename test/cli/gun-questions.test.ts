/**
 * The user's gunnery questions in the user's own game (T96 item 4; the first command at seed 27205, real damage,
 * escorts together): "will the guns bear on Vigilante?" was answered "You'd best ask that of the officer who keeps
 * that reckoning". Now the first lieutenant answers it, and "when will the guns be ready?".
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute } from "../../src/cli/session.ts";

function userGame() {
  const r = knownLevel(startLevel("first-command", { seed: 27205, autoPause: "off", station: null, save: null, replay: null, damage: "real", escorts: "coordinated" }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}

describe("the gunnery questions in the user's game (seed 27205)", () => {
  it("will the guns bear on Vigilante: the first lieutenant says which side bears, or the head that brings one to bear", () => {
    const s = userGame();
    execute(s, "beat to quarters");
    execute(s, "wait 5");
    const out = execute(s, "will the guns bear on vigilante?").join("\n");
    expect(out).not.toMatch(/officer who keeps that reckoning|don't understand/);
    expect(out).toMatch(/\(1st Lieut\.\): (?:Yes, sir: the (?:larboard|starboard) guns bear on Vigilante|No, sir: she's .+\. Bring her head to [NESW]+(?: by [NESW]+)? and the (?:larboard|starboard) guns bear\.|No, sir: she's [a-z ]+, [a-z ]+ off, beyond the reach of our guns\.)/m);
  });

  it("when will the guns be ready: a span for each side", () => {
    const s = userGame();
    execute(s, "beat to quarters");
    execute(s, "wait 5");
    const out = execute(s, "when will the guns be ready?").join("\n");
    expect(out).toMatch(/\(1st Lieut\.\): Larboard .+; starboard .+, sir\.$/m);
    expect(execute(s, "when will the starboard guns be ready?").join("\n")).toMatch(/\(1st Lieut\.\): Starboard .+, sir\.$/m);
  });

  it("shift work crews back to the starboard guns (read as the pumps in the user's journal): the party from the guns' crews goes back", () => {
    const s = userGame();
    execute(s, "beat to quarters");
    execute(s, "wait 6");
    s.clock.world.ships[0]!.ship.wounded = { "fore-lower": 0.6, "main-lower": 0.6 };
    execute(s, "fish the foremast");
    // T131: the trimmers she can spare come before the guns, so the guns are named.
    expect(execute(s, "fish the mainmast with men from the guns").join("\n")).toMatch(/from the after guns' crews/);
    const out = execute(s, "shift work crews back to the starboard guns").join("\n");
    expect(out).toMatch(/\(1st Lieut\.\): Aye aye, sir: the twelve men fishing the mainmast back to the guns\. That work stands till you order it again\. The starboard guns' crews have their men\./);
    expect(execute(s, "send men back to the guns").join("\n")).toMatch(/The guns' crews have their men, sir\./);
    expect(execute(s, "fish the mainmast").join("\n")).toMatch(/Twelve men to fish the mainmast, aye aye, sir/);
  });

  it("fire as they bear on any enemy, and only within effective range: kept on the guns through the colours' offer, ended by cease fire", () => {
    const s = userGame();
    for (const l of ["beat to quarters", "wait 6", "run out the guns", "wait 1"]) execute(s, l);
    expect(execute(s, "fire as they bear on any enemy").join("\n")).toMatch(/Shall I hoist our own colours first\?/);
    // Said yes to, he says what the guns will do, as the order gave it (the coordinator's word, 2026-12-18).
    expect(execute(s, "yes").join("\n")).toMatch(/\(1st Lieut\.\): Fire as they bear on any enemy, aye aye, sir\./);
    expect(s.clock.world.ships[0]!.guns!.free).toEqual({ any: true });
    expect(execute(s, "fire only within effective range").join("\n")).toMatch(/\(1st Lieut\.\): Fire as they bear on any enemy, only within effective range, aye aye, sir\./);
    expect(s.clock.world.ships[0]!.guns!.free).toEqual({ any: true, within: "effective" });
    execute(s, "cease fire");
    expect(s.clock.world.ships[0]!.guns!.free).toBeUndefined();
  });

  it("man the larboard guns with every crew, then shift them to the starboard guns, then both sides again", () => {
    const s = userGame();
    for (const l of ["beat to quarters", "wait 6"]) execute(s, l);
    expect(execute(s, "man the larboard guns with every crew").join("\n")).toMatch(/\(1st Lieut\.\): Every crew to the larboard guns, aye aye, sir\. The starboard guns are left as they stand\./);
    expect(execute(s, "when will the guns be ready?").join("\n")).toMatch(/; starboard: every crew is at the larboard guns, sir\./);
    expect(execute(s, "shift them to the starboard guns").join("\n")).toMatch(/Shift every crew to the starboard guns, aye aye, sir\./);
    expect(s.clock.world.ships[0]!.guns!.manned).toBe("starboard");
    expect(execute(s, "man both sides").join("\n")).toMatch(/Every crew to its own pair of guns, aye aye, sir/);
    expect(s.clock.world.ships[0]!.guns!.manned).toBeUndefined();
  });

  it("fire by broadsides (T107): answered, kept on the guns, how we are firing, and fire as they bear again", () => {
    const s = userGame();
    for (const l of ["beat to quarters", "wait 6", "run out the guns", "wait 1", "fire at vigilante as they bear", "yes"]) execute(s, l);
    expect(execute(s, "hold your fire for a broadside").join("\n")).toMatch(/\(1st Lieut\.\): Fire by broadsides, aye aye, sir: each side together as she bears, and again as soon as they're loaded\./);
    expect(s.clock.world.ships[0]!.guns!.fire).toBe("by-broadside");
    expect(execute(s, "how are we firing?").join("\n")).toMatch(/firing by broadsides\./);
    expect(execute(s, "fire as they bear").join("\n")).toMatch(/Fire as they bear, aye aye, sir\./);
    expect(s.clock.world.ships[0]!.guns!.fire).toBe("as-they-bear");
  });

  it("held for the captain's word (T130, 3): stand by, how we are firing, the word 'fire', and fire as they bear again", () => {
    const s = userGame();
    for (const l of ["beat to quarters", "wait 6", "run out the guns", "wait 1", "fire at vigilante as they bear", "yes"]) execute(s, l);
    expect(execute(s, "stand by to fire a broadside").join("\n")).toMatch(/\(1st Lieut\.\): Stand by to fire, aye aye, sir: the guns loaded and run out, and held for your word\./);
    expect(s.clock.world.ships[0]!.guns!.fire).toBe("held");
    expect(execute(s, "how are we firing?").join("\n")).toMatch(/held for your word\./);
    expect(execute(s, "fire").join("\n")).toMatch(/\(1st Lieut\.\): Fire a broadside, aye aye, sir!|No gun of the (?:larboard|starboard) side bears on her, sir\.|aren't loaded and run out/);
    expect(s.clock.world.ships[0]!.guns!.fire).toBe("held");
    expect(execute(s, "fire as they bear").join("\n")).toMatch(/Fire as they bear, aye aye, sir\./);
    expect(s.clock.world.ships[0]!.guns!.fire).toBe("as-they-bear");
  });

  it("yaw to fire as the broadside is ready (T107 part 3): the master's answer, the order kept, and how we are firing", () => {
    const s = userGame();
    for (const l of ["beat to quarters", "wait 6", "run out the guns", "wait 1", "fire at vigilante as they bear", "yes"]) execute(s, l);
    expect(execute(s, "yaw to fire as the broadside is ready").join("\n")).toMatch(/\(Master\): Aye aye, sir: each broadside held till it's ready, and I'll yaw her to bring it to bear and come back to her course each time\./);
    expect(s.clock.world.ships[0]!.guns!.fire).toBe("by-broadside");
    expect(execute(s, "how are we firing?").join("\n")).toMatch(/firing by broadsides, yawing her to bring each to bear\./);
    execute(s, "fire as they bear");
    execute(s, "wait 1");
    expect(s.clock.world.ships[0]!.guns!.yawFire).toBeUndefined();
  });
});
