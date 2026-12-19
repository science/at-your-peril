/**
 * The company told (the-ships-company-plan.md, K1): the first lieutenant answers "how are the people?" in words, of
 * the company's quality and its belief in the captain, never a number. The company is read from the vessel, or par.
 */
import { describe, expect, it } from "vitest";
import { companyFor } from "../../src/crew/company.ts";
import { companyOf, peopleAnswer } from "../../src/orders/company.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea } from "./support.ts";

describe("the company told (K1)", () => {
  it("is par where nothing has set it, and reading it changes nothing aboard", () => {
    const w = frigateAtSea();
    const v = ours(w);
    expect(companyOf(v)).toEqual(companyFor(v.cls));
    expect(v.company).toBeUndefined();
  });

  it("at par: a fair company that will do its duty", () => {
    const said = peopleAnswer(frigateAtSea()).join(" ");
    expect(said).toMatch(/^First lieutenant: /);
    expect(said).toMatch(/fair/);
    expect(said).toMatch(/do their duty/);
    expect(said).not.toMatch(/\d/);
  });

  it("a believed-in captain and a good company are told so; a hated one is told plainly", () => {
    const w = frigateAtSea();
    ours(w).company = companyFor(ours(w).cls, { quality: 2, belief: 3 });
    const good = peopleAnswer(w).join(" ");
    expect(good).toMatch(/prime seamen|good company/);
    expect(good).toMatch(/follow you/);
    ours(w).company = companyFor(ours(w).cls, { quality: -2, belief: -3 });
    const bad = peopleAnswer(w).join(" ");
    expect(bad).toMatch(/landsmen|raw/);
    expect(bad).toMatch(/muttering|sullen/);
  });

  it("a first lieutenant who stands ill with the captain keeps the people's mood to himself", () => {
    const w = frigateAtSea();
    ours(w).company = companyFor(ours(w).cls, { belief: -3 });
    expect(peopleAnswer(w, { regard: -3 }).join(" ")).not.toMatch(/muttering|sullen/);
  });
});
