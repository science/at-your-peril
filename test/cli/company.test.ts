/**
 * "How are the people?" played as the captain types it (the-ships-company-plan.md, K1): the first lieutenant answers
 * of the company's quality and its belief in the captain, in words, and the work question keeps "what are the men at?".
 */
import { describe, expect, it } from "vitest";
import { createSession, execute } from "../../src/cli/session.ts";
import { companyFor } from "../../src/crew/company.ts";
import { ours } from "../../src/orders/world.ts";
import { frigateAtSea } from "../orders/support.ts";

const atSea = () => createSession(frigateAtSea({ preset: "topsails", windKn: 14, speedKn: 5 }), { autoPause: "off" });

describe("the first lieutenant tells how the people are (K1)", () => {
  it("at par, a fair company that will do its duty", () => {
    expect(execute(atSea(), "how are the people?")).toEqual([
      "First lieutenant: A fair company, sir: a good leaven of seamen, and the landsmen coming on. They'll do their duty, sir.",
    ]);
  });

  it("a company that thinks the world of its captain says so, in other words too", () => {
    const s = atSea();
    ours(s.clock.world).company = companyFor(ours(s.clock.world).cls, { belief: 3 });
    expect(execute(s, "what's the mood on the lower deck?").join(" ")).toMatch(/follow you anywhere/);
  });

  it("what the men are at is still the work in hand", () => {
    expect(execute(atSea(), "what are the men at?").join(" ")).not.toMatch(/company/);
  });
});
