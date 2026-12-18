/**
 * The boat phrasings the user typed in the UAT of the landing (tickets.md T93, item 3): "load the landing party in
 * the cutter" and "load the cutter" read as the order to land the party.
 */
import { describe, expect, it } from "vitest";
import { landingLevel } from "../../src/cli/landing-level.ts";
import { partyFor } from "../../src/orders/landing.ts";

describe("a party named in general words", () => {
  it("means the only party that can go, when none is named so", () => {
    const w = landingLevel(6);
    for (const words of ["party", "landing party", "shore party"]) expect(partyFor(w, "land", words)?.id).toBe("passengers");
  });

  it("is still matched by name first, and a name that answers to nobody is still nobody", () => {
    const w = landingLevel(6);
    w.shoreParties!.push({ id: "marines", name: "the landing party", count: 8, kind: "armed", where: "ship" });
    expect(partyFor(w, "land", "landing party")?.id).toBe("marines");
    expect(partyFor(w, "land", "party")?.id).toBe("marines");
    expect(partyFor(w, "land", "count's horses")).toBeNull();
  });
});
