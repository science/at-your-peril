/**
 * T160 (the user's UAT, 2026-12-20): a sail plan ordered is the master's to keep. A named plan is a ceiling he works
 * under: he shifts sail by her point of sail and the wind as under "all she'll bear", reefs below it as the wind rises,
 * and never sets above it. A single sail ordered stays the captain's, and he leaves it as ordered.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { KNOT } from "../../src/core/units.ts";
import { conOf } from "../../src/orders/con.ts";
import { heldByPlan, stationLimits, withinCeiling } from "../../src/orders/judgement.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { frigateAtSea, sail } from "./support.ts";

const COURSES = ["fore-course", "main-course"];
const LIGHT = /topgallant|royal/;
const say = (s: Session, line: string) => execute(s, line).join("\n");

function at(preset = "plain sail", heading = 90, windKn = 13.5): { w: World; s: Session } {
  const w = frigateAtSea({ preset, heading, windKn });
  return { w, s: createSession(w, { autoPause: "off" }) };
}
const setSails = (w: World) => Object.entries(ours(w).ship.sails).filter(([, x]) => x.stage === "set").map(([id]) => id);

describe("a sail plan named is the master's to keep (T160)", () => {
  it("he keeps the sails, and says so", () => {
    const { w, s } = at();
    expect(say(s, "make topsails")).toMatch(/I have the sails, sir\./);
    expect(conOf(w).sails).toBe("master");
    sail(w, 300);
    expect(conOf(w).sails).toBe("master");
  });

  // The measure (2026-12-21): ordered to close the Furet under the topsails the plan named, he kept to them and said "she
  // has the heels of us, under all the sail she'll bear". It is the captain's plan that holds her: he says so.
  it("when the plan named holds her to less than she would carry, he knows it is the captain's plan that holds her", () => {
    const { w, s } = at("plain sail", 120, 11);
    expect(heldByPlan(w)).toBeNull();
    say(s, "make topsails");
    expect(heldByPlan(w)).toEqual({ held: "topsails", carry: expect.any(String) });
    expect(heldByPlan(w)!.carry).not.toBe("topsails");
    say(s, "carry all the sail she'll bear");
    expect(heldByPlan(w)).toBeNull();
  });

  it("topsails in a rising wind: he reefs them, and sets nothing above them", () => {
    const { w, s } = at("plain sail", 90, 11);
    say(s, "make topsails");
    sail(w, 300);
    w.wind.meanSpeed = 30 * KNOT;
    sail(w, 1200);
    const sails = ours(w).ship.sails;
    expect(Math.max(sails["fore-topsail"]!.reef, sails["main-topsail"]!.reef)).toBeGreaterThan(0);
    expect(setSails(w).filter((id) => COURSES.includes(id) || LIGHT.test(id))).toEqual([]);
  });

  it("fighting sail, then a turn from close-hauled to running: the courses stay up and the topgallants in, and the sails are his", () => {
    const { w, s } = at("plain sail", 62);
    say(s, "make fighting sail");
    sail(w, 300);
    expect(conOf(w).sails).toBe("master");
    say(s, "steer 180");
    const said = sail(w, 900);
    expect(setSails(w).filter((id) => COURSES.includes(id) || LIGHT.test(id))).toEqual([]);
    expect(conOf(w).sails).toBe("master");
    expect(said.filter((e) => e.type === "HandsChanged")).toEqual([]);
  });

  it("a spare bent for a sail split while it drew is not set above the plan named since (the sail drill)", () => {
    const { w, s } = at("plain sail", 120, 13);
    say(s, "make plain sail");
    sail(w, 300);
    outOfAction(ours(w).ship, ["main-topgallant"]);
    sail(w, 5); // he has the spare roused up and bent, to be set: it was drawing
    expect(ours(w).crew.bending?.jobs.map((j) => j.sail)).toEqual(["main-topgallant"]);
    say(s, "make topsails");
    const said = sail(w, 40 * 60);
    expect(said.some((e) => e.type === "SailBent" && e.data?.sail === "main-topgallant")).toBe(true);
    expect(ours(w).ship.sails["main-topgallant"]).toMatchObject({ split: false });
    expect(ours(w).ship.sails["main-topgallant"]!.stage).not.toBe("set");
  });

  it("a single sail ordered is the captain's: the master says so, keeps the rest, and leaves it as ordered", () => {
    const { w, s } = at("plain sail", 90, 11);
    say(s, "make topsails");
    sail(w, 300);
    expect(say(s, "set the fore course")).toMatch(/The fore course is yours, sir; I keep the rest\./);
    sail(w, 300);
    w.wind.meanSpeed = 30 * KNOT;
    sail(w, 1200);
    expect(ours(w).ship.sails["fore-course"]!.stage).toBe("set");
    expect(conOf(w).sails).toBe("master");
  });

  it("asked his intentions, he says he carries what serves her under the plan", () => {
    const { s } = at();
    say(s, "make topsails");
    expect(say(s, "what are your intentions?")).toMatch(/carry what serves her, and no more than topsails/);
  });

  it("keeping a speed, his table holds only plans under the captain's", () => {
    const { w, s } = at();
    say(s, "make topsails");
    const l = stationLimits(w, ours(w));
    expect(l.plans?.length).toBeGreaterThan(0);
    expect(l.plans!.filter((p) => !withinCeiling(ours(w).cls, p.preset, w.officers.carrying!.ceiling!))).toEqual([]);
    expect(withinCeiling(ours(w).cls, l.ceiling, w.officers.carrying!.ceiling!)).toBe(true);
  });

  it("'all she'll bear' is as it was: no ceiling", () => {
    const { w, s } = at();
    say(s, "make topsails");
    say(s, "carry all the sail she'll bear");
    expect(w.officers.carrying?.ceiling).toBeUndefined();
    expect(conOf(w).sailWork).toBe("carry-sail");
  });
});
