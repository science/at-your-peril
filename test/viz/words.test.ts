/**
 * What the god view writes beside another vessel (tools/viz/src/words.ts, T29): her name, her colours,
 * what she takes us for, a prize's orders, her guns holding; as one block of lines.
 */
import { describe, expect, it } from "vitest";
import { coloursText, offView, shortLines, SHORT, towards, vesselLines } from "../../tools/viz/src/words.ts";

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

  it("cuts each line of a vessel off the screen to about the length of 'French colours', with an ellipsis (T32)", () => {
    const lines = vesselLines({
      name: "Jeune Adèle", colours: "french", nation: "french",
      convoy: { believes: "friend", master: "stubborn", sure: 0.9, state: "sailing" } as never,
    });
    const short = shortLines(lines);
    expect(short.map((l) => l.text)).toEqual(["Jeune Adèle", "French colours", "takes us for a…"]);
    expect(short.every((l) => l.text.length <= SHORT)).toBe(true);
    // The colours keep their colour: only the words are cut.
    expect(short.map((l) => l.color)).toEqual(lines.map((l) => l.color));
    expect(shortLines([{ text: "British colours (false)", color: 1 }])[0]!.text).toBe("British colours…");
    // A cut never ends on a space before the ellipsis.
    expect(shortLines([{ text: "guns holding: Furet in the line", color: 1 }])[0]!.text).toBe("guns holding:…");
  });

  it("knows a vessel off the screen by her place, not her label (T32)", () => {
    const view = { width: 800, height: 600 };
    expect(offView({ x: 400, y: 300 }, view)).toBe(false);
    expect(offView({ x: -30, y: 300 }, view)).toBe(true);
    expect(offView({ x: 400, y: 640 }, view)).toBe(true);
    expect(offView({ x: 799, y: 1 }, view)).toBe(false);
  });

  it("points toward a vessel off the screen with an arrow, on the screen's axes, y down (T32)", () => {
    expect(towards({ x: 10, y: 300 }, { x: -50, y: 300 })).toBe("←");
    expect(towards({ x: 790, y: 300 }, { x: 900, y: 310 })).toBe("→");
    expect(towards({ x: 400, y: 10 }, { x: 400, y: -80 })).toBe("↑");
    expect(towards({ x: 400, y: 590 }, { x: 400, y: 700 })).toBe("↓");
    expect(towards({ x: 10, y: 10 }, { x: -100, y: -100 })).toBe("↖");
    expect(towards({ x: 790, y: 590 }, { x: 900, y: 700 })).toBe("↘");
  });
});
