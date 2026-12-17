/**
 * Stores expended in the career (anchoring.md, M9 and A13; the coordinator, 2026-12-17): the vessel's book copied
 * into `Career.expended` at the day's end, older saves given an empty book, and the letter naming what was lost of
 * necessity.
 */
import { describe, expect, it } from "vitest";
import { migrateCareer, newCareer } from "../../src/exercise/career.ts";
import { createFirstCommand, firstCommandReport, recordFirstCommand } from "../../src/exercise/first-command.ts";
import { expend, expendedSentence } from "../../src/orders/expended.ts";
import { ours } from "../../src/orders/world.ts";
import { letGo, tackleOf } from "../../src/orders/anchors.ts";

/** The first command's day, ended by the fog, with six carronades thrown over and a bower cut. */
function aDayOfLosses() {
  const w = createFirstCommand(1);
  const v = ours(w);
  w.t = 600;
  for (let i = 0; i < 6; i++) expend(w, v, { kind: "carronade-32", count: 1, why: "necessity", what: "thrown overboard to lighten her, aground" });
  w.t = 900;
  expend(w, v, { kind: "anchor:best-bower", count: 1, why: "necessity", what: "cut, the enemy in sight" });
  expend(w, v, { kind: "anchor:small-bower", count: 1, why: "neglect", what: "slipped with no enemy in sight and time to weigh it" });
  w.convoy!.ended = "fog";
  return w;
}

describe("the words for what was expended", () => {
  it("guns by their kind and number, anchors by name, cables as the anchor's", () => {
    expect(expendedSentence({ kind: "carronade-32", count: 6, why: "necessity", what: "thrown overboard to lighten her, aground", t: 0 }))
      .toBe("Six 32-pounder carronades were thrown overboard to lighten her, aground.");
    expect(expendedSentence({ kind: "long-6", count: 1, why: "necessity", what: "thrown overboard to lighten her", t: 0 }))
      .toBe("A long 6-pounder was thrown overboard to lighten her.");
    expect(expendedSentence({ kind: "anchor:stream", count: 1, why: "necessity", what: "cut, the enemy in sight", t: 0 }))
      .toBe("The stream anchor was cut, the enemy in sight.");
    expect(expendedSentence({ kind: "cable:best-bower", count: 1, why: "accident", what: "parted in a heavy sea", t: 0 }))
      .toBe("The best bower's cable was parted in a heavy sea.");
  });
});

describe("Career.expended", () => {
  it("a new career has an empty book, and an older save is given one", () => {
    expect(newCareer("Test").expended).toEqual([]);
    const { expended: _gone, ...older } = newCareer("Test");
    expect(migrateCareer(structuredClone(older)).expended).toEqual([]);
  });

  it("the day's end copies the vessel's book into the career, with the level", () => {
    const c = recordFirstCommand(newCareer("Test"), aDayOfLosses());
    expect(c.expended).toEqual([
      { kind: "carronade-32", count: 6, why: "necessity", what: "thrown overboard to lighten her, aground", t: 600, level: "first-command" },
      { kind: "anchor:best-bower", count: 1, why: "necessity", what: "cut, the enemy in sight", t: 900, level: "first-command" },
      { kind: "anchor:small-bower", count: 1, why: "neglect", what: "slipped with no enemy in sight and time to weigh it", t: 900, level: "first-command" },
    ]);
  });

  it("the letter names what was lost of necessity, and not what neglect lost", () => {
    const letter = firstCommandReport(aDayOfLosses()).join("\n");
    expect(letter).toMatch(/Six 32-pounder carronades were thrown overboard to lighten her, aground\./);
    expect(letter).toMatch(/The best bower was cut, the enemy in sight\./);
    expect(letter).not.toMatch(/small bower/);
  });
});

describe("anchors lost in the day, written at its end (A13)", () => {
  /** The first command's day, ended by the fog, with the best bower slipped as an enemy came in sight and not recovered. */
  function aDaySlipped() {
    const w = createFirstCommand(1);
    const v = ours(w);
    const a = tackleOf(v).find((x) => x.id === "best-bower")!;
    a.bent = true;
    if (!letGo(w, v, "best-bower", 60).ok) throw new Error("not let go");
    a.where = "slipped";
    a.buoy = { ...a.at! };
    a.loss = { why: "necessity", what: "slipped with the enemy in sight" };
    w.convoy!.ended = "fog";
    return w;
  }

  it("the day's end writes the anchor into the career, and the letter names it", () => {
    const c = recordFirstCommand(newCareer("Test"), aDaySlipped());
    expect(c.expended).toMatchObject([{ kind: "anchor:best-bower", why: "necessity", what: "slipped with the enemy in sight, and not recovered", level: "first-command" }]);
    expect(firstCommandReport(aDaySlipped()).join("\n")).toMatch(/The best bower was slipped with the enemy in sight, and not recovered\./);
  });
});
