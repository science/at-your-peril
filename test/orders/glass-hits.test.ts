/**
 * What the glass shows at two or three cables (docs/review/vigilante-fight-analysis.md, item 2; real-damage.md, "Her
 * damage, as seen"): in the user's fight the Furet had fifteen strikes on her, four through her hull, and the first
 * lieutenant said she showed no harm. Within HOLES_SEEN_RANGE he says what a glass shows: shot in her side, holes in her
 * canvas, a mast wounded, her rigging cut about. Further off, only what is shot away.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { CABLE } from "../../src/core/units.ts";
import { herHarm, holesSeenWithin, HOLES_SEEN_RANGE } from "../../src/orders/seen.ts";
import { rulingsOf, stepRulings, type Ruling } from "../../src/orders/rulings.ts";
import { ours, type World } from "../../src/orders/world.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { describeEvent, harmWords } from "../../src/present/text.ts";

const ruling = (r: Partial<Ruling>): Ruling => ({ t: 0, by: "pelican", kind: "through", men: 0, ...r });
const brig = (w: World) => w.ships.find((v) => v.id === "vigilante")!;

/** The brig so many cables off: known to us by name already, as the Furet was in the user's fight, unless said otherwise. */
function at(cables: number, named = true): World {
  const w = createFirstCommand(1);
  if (named) w.briefing!.strangers = w.briefing!.strangers.filter((id) => id !== "vigilante");
  const us = ours(w), her = brig(w);
  her.ship.x = us.ship.x + cables * CABLE;
  her.ship.y = us.ship.y;
  rulingsOf(her);
  beatToQuarters(w);
  beatToQuarters(w, her);
  return w;
}

/** Step the rulings alone `s` seconds: what the first lieutenant says of how she looks. */
function looks(w: World, s: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < s * 2; i++) {
    w.t += 0.5;
    for (const e of stepRulings(w, []).ours) { const said = describeEvent(e, w); if (said && /as she looks|no harm|too far off/.test(said)) out.push(said); }
  }
  return out;
}

/** The Furet's harm at 85 minutes in the user's fight, laid on the brig: four through her, a mast struck, canvas and rigging. */
function struck(w: World): void {
  const log = rulingsOf(brig(w)).log;
  for (let i = 0; i < 4; i++) log.push(ruling({ kind: "through" }));
  log.push(ruling({ kind: "mast", mast: "fore" }), ruling({ kind: "rigging" }));
  for (let i = 0; i < 9; i++) log.push(ruling({ kind: "sail", sail: "main-topsail" }));
}

describe("what the glass shows at two or three cables", () => {
  it("the user's case: at two cables he says she is hulled, her canvas full of holes and her foremast wounded", () => {
    const w = at(2);
    struck(w);
    expect(looks(w, 610)).toEqual([
      "First lieutenant: The Vigilante as she looks, sir: we're hulling her again and again; her canvas full of holes; her foremast looks wounded.",
    ]);
  });

  it("her name not read yet, he does not give it", () => {
    const w = at(2, false);
    struck(w);
    const said = looks(w, 610);
    expect(said).toHaveLength(1);
    expect(said[0]).toMatch(/^First lieutenant: The strange sail as she looks, sir: we're hulling her/);
  });

  it("a little harm, a little said: one ball through her and two holes in her canvas", () => {
    const w = at(2.5), log = rulingsOf(brig(w)).log;
    log.push(ruling({ kind: "through" }), ruling({ kind: "sail", sail: "fore-topsail" }), ruling({ kind: "sail", sail: "fore-topsail" }));
    expect(looks(w, 610)).toEqual(["First lieutenant: The Vigilante as she looks, sir: we've hulled her; holes in her canvas."]);
  });

  it("a glancing ball is no hit, but scores her side where it glanced off (T163)", () => {
    const w = at(2);
    rulingsOf(brig(w)).log.push(ruling({ kind: "glanced" }));
    expect(looks(w, 610)).toEqual(["First lieutenant: The Vigilante as she looks, sir: her side scored where shot glanced off."]);
  });

  it("beyond three cables the holes are not made out: no harm that he can see", () => {
    const w = at(HOLES_SEEN_RANGE / CABLE + 0.5);
    struck(w);
    expect(looks(w, 610)).toEqual(["First lieutenant: The Vigilante shows no harm that I can see, sir."]);
  });

  it("seen hurt at two cables and then too far off to tell, she is not said to show no harm (docs/review/mission-1-newcomer.md)", () => {
    const w = at(2);
    struck(w);
    expect(looks(w, 610)[0]).toContain("her canvas full of holes");
    brig(w).ship.x += 3 * CABLE;
    expect(looks(w, 600)).toEqual(["First lieutenant: The Vigilante's too far off now, sir, for me to see what harm she has."]);
  });

  it("the glass study says the same within the range, and not beyond it", () => {
    const w = at(2);
    struck(w);
    expect(harmWords(herHarm(brig(w), 2 * CABLE))).toBe("we're hulling her again and again; her canvas full of holes; her foremast looks wounded");
    expect(harmWords(herHarm(brig(w), 4 * CABLE))).toBe("no harm to be seen");
  });
});

describe("the holes drawn and the harm the glass reports agree (T163, the user's UAT)", () => {
  it("one rule: about six cables by the glass, three by eye", () => {
    expect(holesSeenWithin(true)).toBe(6 * CABLE);
    expect(holesSeenWithin(false)).toBe(HOLES_SEEN_RANGE);
  });

  it("a ball through her at five cables: hulled by the glass, not by eye; at eight, neither", () => {
    const w = at(5);
    rulingsOf(brig(w)).log.push(ruling({ kind: "through" }));
    expect(harmWords(herHarm(brig(w), 5 * CABLE, true))).toBe("we've hulled her");
    expect(harmWords(herHarm(brig(w), 5 * CABLE))).toBe("no harm to be seen");
    expect(harmWords(herHarm(brig(w), 8 * CABLE, true))).toBe("no harm to be seen");
  });

  it("glancing balls alone: her side scored; once a ball is in her, hulled and no more of the scoring", () => {
    const w = at(5), log = rulingsOf(brig(w)).log;
    log.push(ruling({ kind: "glanced" }), ruling({ kind: "glanced" }));
    expect(harmWords(herHarm(brig(w), 5 * CABLE, true))).toBe("her side scored where shot glanced off");
    log.push(ruling({ kind: "lodged" }));
    expect(harmWords(herHarm(brig(w), 5 * CABLE, true))).toBe("we've hulled her");
  });
});

describe("a mast through the glass, graded as the carpenter grades ours (the coordinator, after T105)", () => {
  const seen = (...rs: Partial<Ruling>[]) => {
    const w = at(2);
    rulingsOf(brig(w)).log.push(...rs.map((r) => ruling({ kind: "mast", ...r })));
    return harmWords(herHarm(brig(w), 2 * CABLE));
  };

  it("a graze under the 5% floor is not seen", () => {
    expect(seen({ mast: "fore", section: "fore-lower", took: 0.03, left: 0.97 })).toBe("no harm to be seen");
  });

  it("grape is never seen in a mast, however much it took", () => {
    expect(seen({ mast: "main", section: "main-lower", took: 0.08, left: 0.92, small: true })).toBe("no harm to be seen");
  });

  it("by its grade: a shot in her, wounded, badly wounded and working, tottering", () => {
    expect(seen({ mast: "fore", section: "fore-lower", took: 0.1, left: 0.9 })).toBe("a shot in her foremast");
    expect(seen({ mast: "fore", section: "fore-lower", took: 0.2, left: 0.7 })).toBe("her foremast looks wounded");
    expect(seen({ mast: "main", section: "main-lower", took: 0.2, left: 0.5 })).toBe("her mainmast badly wounded: it's working");
    expect(seen({ mast: "mizzen", section: "mizzen-lower", took: 0.4, left: 0.3 })).toBe("her mizzen tottering");
  });

  it("the worst it has come to, by the strikes that are seen", () => {
    expect(seen(
      { mast: "fore", section: "fore-lower", took: 0.1, left: 0.9 },
      { mast: "fore", section: "fore-lower", took: 0.25, left: 0.55 },
      { mast: "fore", section: "fore-lower", took: 0.02, left: 0.53 },
    )).toBe("her foremast badly wounded: it's working");
  });

  it("a small strike that takes it into a worse grade is seen, as the carpenter tells it", () => {
    expect(seen({ mast: "main", section: "main-lower", took: 0.03, left: 0.59 })).toBe("her mainmast badly wounded: it's working");
  });
});
