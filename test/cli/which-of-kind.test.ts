/**
 * T150 item 5 (the user, through the coordinator, 2026-12-20): "the chasse-marée" went to the one sail of that kind not
 * yet known by name, 2.4 km off, and not the Marie-Jeanne the user was looking at. A kind word means any sail of that
 * kind in sight, named or not: one fits, she is meant; several, the officer asks which by bearing and range, with her
 * name if known, and the answer may be by name, letter or bearing.
 */
import { describe, expect, it } from "vitest";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { contextFor } from "../../src/command/context.ts";
import { interpretOffline } from "../../src/command/interpret.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** The first command a while in, the Marie-Jeanne known by name and the Deux-Frères a chasse-marée made out, not named. */
function twoChasseMarees(): { s: Session; w: World } {
  const s = createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
  execute(s, "wait 10");
  const w = s.clock.world, book = ours(w).known!.list;
  book["marie-jeanne"]!.named = true;
  const df = book["deux-freres"]!;
  df.made = { ...(df.made ?? {}), rig: w.t, force: w.t };
  // Every other merchant out of the way: lost, not in sight.
  for (const id of ["sainte-anne", "jeune-adele"]) { const k = book[id]; if (k) { k.deck = false; k.masthead = false; k.lostAt = w.t; } }
  return { s, w };
}
const target = (w: World, line: string) => JSON.stringify(interpretOffline(line, contextFor(w)).reply).match(/"target":"([a-z-]+)"/)?.[1] ?? null;

describe("a kind word that fits several sails (T150 item 5)", () => {
  it("asks which, by bearing and range, with her name if known", () => {
    const { s } = twoChasseMarees();
    const asked = execute(s, "make for the chasse-marée").join("\n");
    expect(asked).toMatch(/Would that be the Marie-Jeanne, [a-z ¼½¾-]+ (?:cables?|miles?) to the [a-z-]+, or the chasse-marée,? [a-z ¼½¾-]+ (?:cables?|miles?) to the [a-z-]+, sir\?/);
  });

  // The officers never say the letters; the labels show them, and four alike to the north-west are not to be told apart without (docs/review/mission-1-newcomer.md).
  it("gives the letters they may be named by", () => {
    const { s, w } = twoChasseMarees(), tag = ours(w).known!.list["deux-freres"]!.tag!;
    expect(execute(s, "make for the chasse-marée").join("\n")).toContain(`, sir? (or by her letter: ${tag})`);
    expect(execute(s, tag).join("\n")).toMatch(/aye/i);
  });

  it("five strange sails alike are counted, not read over one by one; the nearest, or a letter, answers", () => {
    const start = () => createSession(SCENARIOS["first-command"]!.create(1), { scenario: "first-command", seed: 1, autoPause: false });
    const s = start();
    expect(execute(s, "chase the frigate").join("\n")).toMatch(/Which vessel, sir: one of the five strange sails\? \(the nearest sail/);
    execute(s, "wait 1");
    expect(execute(s, "chase her").join("\n")).not.toMatch(/a strange sail, a strange sail/);
  });

  it("answered by name, the order is given on her", () => {
    const { s, w } = twoChasseMarees();
    execute(s, "make for the chasse-marée");
    expect(execute(s, "the Marie-Jeanne").join("\n")).toMatch(/aye/i);
    expect(JSON.stringify(ours(w).order ?? ours(w).crew)).toContain("marie-jeanne");
  });

  it("answered by her letter, or by the bearing the officer gave", () => {
    const { s, w } = twoChasseMarees();
    const tag = ours(w).known!.list["deux-freres"]!.tag!;
    execute(s, "make for the chasse-marée");
    expect(execute(s, tag).join("\n")).toMatch(/aye/i);
    expect(JSON.stringify(ours(w).order ?? ours(w).crew)).toContain("deux-freres");
    const asked = execute(s, "make for the chasse-marée").join("\n");
    const way = /or the chasse-marée,? [a-z ¼½¾-]+ (?:cables?|miles?) to the ([a-z-]+), sir/.exec(asked)![1]!;
    expect(execute(s, `the one to the ${way}`).join("\n")).toMatch(/aye/i);
    expect(JSON.stringify(ours(w).order ?? ours(w).crew)).toContain("deux-freres");
  });

  it("one alone in sight is meant, named or not", () => {
    const { w } = twoChasseMarees();
    ours(w).known!.list["deux-freres"]!.lostAt = w.t;
    ours(w).known!.list["deux-freres"]!.deck = false;
    ours(w).known!.list["deux-freres"]!.masthead = false;
    expect(target(w, "make for the chasse-marée")).toBe("marie-jeanne");
  });
});
