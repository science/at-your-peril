/**
 * All crews to one side (T96 item 4, the user's UAT of the first command): "man the larboard guns with every crew", then
 * "shift them to the starboard guns". Each crew serves a pair of guns, one each side; so manned, the crews work the guns
 * of that side alone, and the other side's guns are left as they stand: not loaded, run out or fired.
 */
import { describe, expect, it } from "vitest";
import { fireAsTheyBear, type Shot } from "../../src/orders/firing.ts";
import { gunReadyTimes, gunsOf, loadWith, manSide, runOut } from "../../src/orders/guns.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { gunsReadyAnswer } from "../../src/present/gun-answers.ts";
import { engaged, hold } from "./support.ts";

const shots = (events: GameEvent[]): Shot[] => events.filter((e) => e.type === "ShotsFired").flatMap((e) => e.data!.shots as Shot[]);
const sideOf = (w: World, side: "larboard" | "starboard") => (ours(w).cls.armament ?? []).filter((g) => g.side === side);

describe("every crew to one side", () => {
  it("manned to starboard: the starboard guns run out, the larboard are left as they stand", () => {
    const w = engaged();
    manSide(w, "starboard");
    runOut(w);
    hold(w, 300);
    const st = gunsOf(ours(w)).state;
    expect(sideOf(w, "starboard").every((g) => st[g.id]!.stage === "run-out")).toBe(true);
    expect(sideOf(w, "larboard").every((g) => st[g.id]!.stage !== "run-out")).toBe(true);
  });

  it("shifted to larboard: the larboard guns are worked, and the starboard guns hold their fire", () => {
    const w = engaged();
    manSide(w, "starboard");
    runOut(w);
    hold(w, 300);
    manSide(w, "larboard");
    fireAsTheyBear(w);
    // The target lies on the starboard beam: no crew is at those guns now.
    expect(shots(hold(w, 120)).filter((s) => s.side === "starboard")).toEqual([]);
    hold(w, 300);
    const st = gunsOf(ours(w)).state;
    expect(sideOf(w, "larboard").every((g) => st[g.id]!.stage === "run-out")).toBe(true);
  });

  it("when will the guns be ready: the side with no crews says so", () => {
    const w = engaged();
    manSide(w, "larboard");
    expect(gunReadyTimes(w, "starboard")).toEqual([]);
    expect(gunsReadyAnswer(w)).toMatch(/; starboard: every crew is at the larboard guns, sir\.$/);
  });

  it("both sides manned again: the crews work their pairs as before", () => {
    const w = engaged();
    manSide(w, "larboard");
    manSide(w, undefined);
    expect(gunsOf(ours(w)).manned).toBeUndefined();
    loadWith(w, "round");
    runOut(w);
    hold(w, 600);
    const st = gunsOf(ours(w)).state;
    expect((ours(w).cls.armament ?? []).every((g) => st[g.id]!.stage === "run-out")).toBe(true);
  });
});
