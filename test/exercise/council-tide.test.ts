/**
 * T170 step 5 (docs/design/the-jersey-nights.md): the council's choice of night goes (its words are in jersey.test.ts). The captain chooses: in on the flood near high water (the level begins at four, as before), or in the
 * full dark of the middle watch (it begins at eleven). Old saves holding the night are read: "half-moon" as the
 * flood (the user), "dark" as the middle watch. d'Auvergne's arrangement is the friends' three nights from the 28th.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { newCareer, serviceHour, type Career } from "../../src/exercise/career.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";

describe("the council's choice: the flood or the dark (T170)", () => {
  it("old saves are read: the half moon as the flood, the dark as the middle watch, none as the flood", () => {
    const at = (night?: "dark" | "half-moon"): Career => ({ ...newCareer("Thomas Hale"), service: night ? { night } : {} });
    expect(serviceHour(at("half-moon"))).toBe("flood");
    expect(serviceHour(at("dark"))).toBe("middle-watch");
    expect(serviceHour(at())).toBe("flood");
  });

  it("the level begins at four on the flood, at eleven in the middle watch", () => {
    expect(landingLevel(1, 29).t).toBe(8 * 3600);
    expect(landingLevel(1, 29, "middle-watch").t).toBe(15 * 3600);
  });

  it("played from the career, the hour chosen", () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-tide-"));
    careerStore("hale", dir).save({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { hour: "middle-watch" } });
    const r = startLevel("landing", { seed: 6, autoPause: "off", station: null, save: "hale", replay: null, dir, service: true });
    if ("error" in r) throw new Error(r.error);
    expect(r.session.clock.world.t).toBe(15 * 3600);
  });
});

describe("the landing's orders by its night (T170)", () => {
  it("name the friends' three nights and this one", () => {
    const o = landingLevel(1, 28, "flood", { rough: true }).levelOrders!.lines.join(" ");
    expect(o).toMatch(/the nights of the 28th, the 29th and the 30th of November; this is the night of the 28th/);
    expect(o).toMatch(/on that signal and no other/);
  });
});
