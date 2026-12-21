/**
 * T169 (the user's UAT, 2026-12-20): "every order that would have had these words should have them, because the game is
 * named for them." Every level's written orders, and every scene's and intro page's orders, close with the warning: an
 * Admiralty or flag order "Hereof you are not to fail, as you will answer the contrary at your peril. For which this
 * shall be your order.", a senior officer's on the spot "Hereof nor you nor any of you may fail, as you will answer the
 * contrary at your peril." The words may stand before the date line.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS, type ScenarioOptions } from "../../src/cli/scenarios.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { introPages } from "../../src/exercise/intro.ts";
import { SCENES } from "../../src/exercise/interlude.ts";

const PERIL = /answer the contrary at your peril\./;
/** The warning in the last paragraph, or in the one before a date line ("Given under ...", "To ..., Esquire"). */
function closes(lines: readonly string[]): boolean {
  const paras = lines.join("\n").split(/\n\s*\n/).map((p) => p.replace(/\s+/g, " ").trim()).filter(Boolean);
  const tail = paras.filter((p) => !/^To .*Esquire|Given (?:under|on board)/.test(p));
  return PERIL.test(tail.at(-1) ?? "");
}

/** The career-day forms of the levels the week plays (J6): the service's orders rather than the level's own. */
const DAYS: Record<string, ScenarioOptions[]> = {
  raid: [{}, { raid: { orders: "service" } }],
  "raid-night": [{}, { raid: { orders: "service" } }],
};

describe("every written order closes 'at your peril' (T169)", () => {
  for (const [name, s] of Object.entries(SCENARIOS)) {
    for (const opts of DAYS[name] ?? [{}]) {
      it(`${name}${opts.raid ? " (the career's day)" : ""}: its written orders`, () => {
        const w = s.create(1, opts);
        if (!w.levelOrders) return;
        expect(closes(w.levelOrders.lines), w.levelOrders.lines.join("\n")).toBe(true);
      });
    }
  }

  it("the intro's and every scene's pages of orders", () => {
    const c = newCareer("Thomas Hale");
    const pages = [
      ...introPages(c).filter((p) => /orders/i.test(p.title)).map((p) => ({ where: `intro: ${p.title}`, lines: p.lines })),
      ...Object.entries(SCENES).flatMap(([id, scene]) => scene(c).beats.filter((b) => /orders/i.test(b.title)).map((b) => ({ where: `${id}: ${b.title}`, lines: b.lines }))),
    ];
    expect(pages.map((p) => p.where)).toEqual(expect.arrayContaining(["intro: Your orders", "flagship: Your orders"]));
    for (const p of pages) expect(closes(p.lines), `${p.where}\n${p.lines.join("\n")}`).toBe(true);
  });
});
