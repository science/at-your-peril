/**
 * What the god view writes beside another vessel (tools/viz/src/words.ts, T29): her name, her colours,
 * what she takes us for, a prize's orders, her guns holding; as one block of lines.
 */
import { describe, expect, it } from "vitest";
import { coloursText, vesselLines } from "../../tools/viz/src/words.ts";

describe("the god view's words for a vessel (T29)", () => {
  it("says colours are false only when she flies another nation's and is not ours by capture", () => {
    expect(coloursText({ colours: "british" })).toBe("British colours");
    expect(coloursText({ colours: "british", nation: "french" })).toBe("British colours (false)");
    expect(coloursText({ colours: "french", nation: "french" })).toBe("French colours");
    expect(coloursText({ colours: "french" })).toBe("French colours (false)");
    expect(coloursText({ colours: null, nation: "french" })).toBe("");
    // A French merchant taken: she wears British colours over the French, and they are true.
    expect(coloursText({ colours: "british", nation: "french", prize: { pendant: 1, doing: "keeping her distance" } })).toBe("British colours");
  });

  it("gives her name first, then her colours, what she takes us for and what she is doing, a line each", () => {
    const lines = vesselLines({
      name: "Vigilante", colours: "french", nation: "french",
      convoy: { believes: "enemy", state: "fleeing" } as never,
    });
    expect(lines.map((l) => l.text)).toEqual(["Vigilante", "French colours", "takes us for an enemy; fleeing"]);
    const prize = vesselLines({ name: "Jeune Adèle", colours: "british", nation: "french", prize: { pendant: 2, doing: "keeping two miles off" } });
    expect(prize.map((l) => l.text)).toEqual(["Jeune Adèle", "British colours", "keeping two miles off"]);
  });
});
