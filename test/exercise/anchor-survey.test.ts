/**
 * The survey of the expense book in port (anchoring.md, A13b; Decided here 18): the facts as judged at sea, leaned on
 * by the captain's interest at the yard.
 */
import { describe, expect, it } from "vitest";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { NEGLECT_PASSED, survey } from "../../src/exercise/anchor-survey.ts";
import type { Expended } from "../../src/orders/expended.ts";

const withFavour = (n: number): Career => {
  const c = newCareer("Thomas Hale");
  return { ...c, yards: { ...c.yards, plymouth: n } };
};
const bower = (why: Expended["why"]) => ({ kind: "anchor:best-bower", count: 1, why });

describe("the survey of a lost anchor in port (A13b)", () => {
  it("a loss of necessity passes, whatever the yard thinks of him", () => {
    for (const n of [-2, 0, 2]) expect(survey(withFavour(n), bower("necessity"), "plymouth")).toEqual({ charged: false, words: "The best bower is passed as expended of necessity." });
  });

  it("a loss by neglect is charged, unless the yard is well disposed to him", () => {
    expect(survey(withFavour(0), bower("neglect"), "plymouth")).toEqual({ charged: true, words: "The best bower is charged against you: the survey finds it lost by neglect." });
    expect(survey(withFavour(NEGLECT_PASSED - 1), bower("neglect"), "plymouth").charged).toBe(true);
    expect(survey(withFavour(NEGLECT_PASSED), bower("neglect"), "plymouth").charged).toBe(false);
  });

  it("an accident leans by interest: charged where the yard is against him, passed on his word otherwise", () => {
    expect(survey(withFavour(-1), bower("accident"), "plymouth")).toMatchObject({ charged: true });
    expect(survey(withFavour(0), bower("accident"), "plymouth")).toEqual({ charged: false, words: "The best bower is passed as an accident of the service, on your word." });
  });

  it("an enemy ashore with friends in the yard turns an accident against him", () => {
    const c = withFavour(0);
    const enemy = { ...c, ledger: [...c.ledger, { who: "brockwell", kind: "grudge" as const, cause: "you had his beef condemned", when: "beef" }],
      ashore: [...c.ashore, { id: "brockwell", name: "Mr Brockwell", short: "Brockwell", who: "the victualling agent", regard: -2, friendsAt: ["plymouth" as const] }] };
    expect(survey(enemy, bower("accident"), "plymouth").charged).toBe(true);
  });

  it("guns thrown over to lighten her, of necessity, are passed in the plural", () => {
    expect(survey(withFavour(0), { kind: "carronade-32", count: 6, why: "necessity" }, "plymouth").words).toBe("Six 32-pounder carronades are passed as expended of necessity.");
  });
});
