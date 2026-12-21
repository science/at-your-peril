/**
 * T170 step 5 (docs/design/the-jersey-nights.md): the council's choice of night goes. The master warns of the spring
 * tides, and the captain chooses: in on the flood near high water (the level begins at four, as before), or in the
 * full dark of the middle watch (it begins at eleven). Old saves holding the night are read: "half-moon" as the
 * flood (the user), "dark" as the middle watch. d'Auvergne's arrangement is the friends' three nights from the 28th.
 */
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { newCareer, serviceHour, type Career } from "../../src/exercise/career.ts";
import { SCENES } from "../../src/exercise/interlude.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { startLevel } from "../../src/cli/game.ts";
import { careerStore } from "../../src/cli/saves.ts";

const text = (lines: string[]) => lines.join(" ").replace(/\s+/g, " ");

describe("the council's choice: the flood or the dark (T170)", () => {
  it("the master warns of the springs, and the captain chooses the hour", () => {
    const c = newCareer("Thomas Hale");
    const beat = SCENES.council!(c).beats.find((b) => b.title === "The tide")!;
    expect(text(beat.lines)).toMatch(/springs/);
    expect(beat.question).toBe("When does the boat go in?");
    const flood = applyEffects(c, beat.choices![0]!.effects, "council"), dark = applyEffects(c, beat.choices![1]!.effects, "council");
    expect(serviceHour(flood)).toBe("flood");
    expect(serviceHour(dark)).toBe("middle-watch");
  });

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

  it("d'Auvergne's arrangement: on the coast by the 28th, three nights, the pickup from the 6th", () => {
    const said = text(SCENES.jersey!(newCareer("Thomas Hale")).beats.flatMap((b) => b.lines));
    expect(said).toMatch(/by the evening of the twenty-eighth/);
    expect(said).toMatch(/three nights/);
    expect(said).toMatch(/on the sixth of next month, a day before the half moon/);
    expect(said).not.toMatch(/half moon a week after/);
  });
});

describe("the landing's orders by its night (T170)", () => {
  it("name the friends' three nights and this one", () => {
    const o = landingLevel(1, 28).levelOrders!.lines.join(" ");
    expect(o).toMatch(/the nights of the 28th, the 29th and the 30th of November; this is the night of the 28th/);
    expect(o).toMatch(/on that signal and no other/);
  });
});
