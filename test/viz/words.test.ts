/**
 * What the god view writes beside another vessel (tools/viz/src/words.ts, T29): her name, her colours,
 * what she takes us for, a prize's orders, her guns holding; as one block of lines.
 */
import type { Alert } from "../../src/present/alerts.ts";
import { alertItems, hudAlertLines } from "../../tools/viz/src/words.ts";
import { describe, expect, it } from "vitest";
import { coloursText, herBoatText, offView, shortLines, SHORT, towards, vesselLines } from "../../tools/viz/src/words.ts";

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

  it("a struck ship's state in its own line and colour, after her name (T154)", () => {
    const lines = vesselLines({ name: "Vigilante", tag: "B", colours: "british", nation: "french", struck: "struck" });
    expect(lines.map((l) => l.text)).toEqual(["B · Vigilante", "struck", "British colours (false)"]);
    expect(lines[1]!.color).not.toBe(lines[0]!.color);
  });

  it("cuts each line of a vessel out of sight at 17 characters, mid-word if need be, and an ellipsis (T32, T59)", () => {
    const lines = vesselLines({
      name: "Jeune Adèle", colours: "french", nation: "french",
      convoy: { believes: "friend", master: "stubborn", sure: 0.9, state: "sailing" } as never,
    });
    const short = shortLines(lines);
    // The user's own example (T59): "takes us for a fr…".
    expect(short.map((l) => l.text)).toEqual(["Jeune Adèle", "French colours", "takes us for a fr…"]);
    expect(SHORT).toBe(17);
    expect(short.every((l) => l.text.length <= SHORT + 1)).toBe(true);
    // The colours keep their colour: only the words are cut.
    expect(short.map((l) => l.color)).toEqual(lines.map((l) => l.color));
    expect(shortLines([{ text: "British colours (false)", color: 1 }])[0]!.text).toBe("British colours (…");
    expect(shortLines([{ text: "guns holding: Furet in the line", color: 1 }])[0]!.text).toBe("guns holding: Fur…");
    // Seventeen characters are kept whole; a cut never ends on a space before the ellipsis.
    expect(shortLines([{ text: "takes us for a fr", color: 1 }])[0]!.text).toBe("takes us for a fr");
    expect(shortLines([{ text: "takes us for an  enemy", color: 1 }])[0]!.text).toBe("takes us for an…");
  });

  it("knows a vessel off the screen by her place, not her label (T32)", () => {
    const view = { width: 800, height: 600 };
    expect(offView({ x: 400, y: 300 }, view)).toBe(false);
    expect(offView({ x: -30, y: 300 }, view)).toBe(true);
    expect(offView({ x: 400, y: 640 }, view)).toBe(true);
    expect(offView({ x: 799, y: 1 }, view)).toBe(false);
  });

  it("counts a vessel under a panel over the map as out of sight (T59)", () => {
    // The HUD at the top left and the legend along the foot cover the map; a ship beneath either is not seen.
    const view = { width: 1040, height: 626, covered: [{ x: 8, y: 8, w: 475, h: 136 }, { x: 154, y: 547, w: 878, h: 71 }] };
    expect(offView({ x: 200, y: 100 }, view)).toBe(true);
    expect(offView({ x: 600, y: 590 }, view)).toBe(true);
    expect(offView({ x: 600, y: 300 }, view)).toBe(false);
    expect(offView({ x: 500, y: 100 }, view)).toBe(false);
    expect(offView({ x: 100, y: 590 }, view)).toBe(false);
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

describe("the god view's words for an anchor (anchoring.md, A11)", () => {
  it("down: the cable veered in fathoms, its strain against what it will bear, and how it holds", async () => {
    const { anchorText, anchorShare } = await import("../../tools/viz/src/words.ts");
    const down = { id: "best-bower", name: "best bower", where: "down", out: 73.2, tension: 12_400, strength: 301_000, bitten: true, dragging: false };
    expect(anchorText(down)).toBe("best bower: 40 fm, 12 of 301 kN, holding");
    expect(anchorText({ ...down, dragging: true, slid: 34.6 })).toBe("best bower: 40 fm, 12 of 301 kN, dragging 35 m");
    expect(anchorText({ ...down, bitten: false, dragging: true })).toBe("best bower: 40 fm, 12 of 301 kN, not bitten");
    expect(anchorText({ ...down, foul: true })).toBe("best bower: 40 fm, 12 of 301 kN, holding, foul");
    expect(anchorShare(down)).toBeCloseTo(12_400 / 301_000);
  });

  it("weighing, being laid out, and slipped with its buoy", async () => {
    const { anchorText } = await import("../../tools/viz/src/words.ts");
    expect(anchorText({ id: "best-bower", name: "best bower", where: "weighing" })).toBe("best bower: weighing");
    expect(anchorText({ id: "stream", name: "stream anchor", where: "laying-out" })).toBe("stream anchor: laying out");
    expect(anchorText({ id: "best-bower", name: "best bower", where: "slipped", buoy: { x: 0, y: 0 } })).toBe("best bower: slipped, buoyed");
    expect(anchorText({ id: "best-bower", name: "best bower", where: "lost", buoy: { x: 0, y: 0 } })).toBe("best bower: cut, buoyed");
  });

  it("the least water in her swinging circle at low water, and whether she would touch there", async () => {
    const { lowWaterText } = await import("../../tools/viz/src/words.ts");
    expect(lowWaterText({ least: 8.3, at: { x: 0, y: 0 }, lowAt: 0 })).toBe("least 4½ fm at low water");
    expect(lowWaterText({ least: 3.1, at: { x: 0, y: 0 }, lowAt: 0, touches: true })).toBe("least 1½ fm at low water: she would touch");
    expect(lowWaterText({ least: -0.5, at: { x: 0, y: 0 }, lowAt: 0, touches: true })).toBe("dries at low water: she would touch");
  });

  it("the panel's list of her ground tackle in use: each anchor, its spring, and the work at it", async () => {
    const { tackleLines } = await import("../../tools/viz/src/words.ts");
    const down = { id: "best-bower", name: "best bower", where: "down", out: 73.2, tension: 12_400, strength: 301_000, bitten: true, dragging: false };
    expect(tackleLines(undefined)).toEqual([]);
    expect(tackleLines([down, { id: "small-bower", name: "small bower", where: "weighing" }])).toEqual(["best bower: 40 fm, 12 of 301 kN, holding", "small bower: weighing"]);
    expect(tackleLines([{ ...down, spring: { from: { x: 0, y: 0 } } }])).toEqual(["best bower: 40 fm, 12 of 301 kN, holding; a spring on it"]);
    expect(tackleLines([{ ...down, spring: { from: { x: 0, y: 0 }, rigging: true } }])).toEqual(["best bower: 40 fm, 12 of 301 kN, holding; a spring being rigged"]);
    expect(tackleLines([{ ...down, work: "veer" }, { ...down, id: "sheet", name: "sheet anchor", work: "heave" }])).toEqual(["best bower: 40 fm, 12 of 301 kN, holding; veering", "sheet anchor: 40 fm, 12 of 301 kN, holding; heaving in"]);
  });
});

describe("the alerts on the god view (T145, docs/design/alerts.md)", () => {
  const a = (urgent: boolean, text: string): Alert => ({ kind: urgent ? "danger" : "question", t: 3600 * 3 + 14 * 60, who: "Master", text, answers: urgent ? [] : ["yes", "no"], urgent });

  it("the heads-up puts the urgent alerts first, marked; the rest are left to the log's Alerts", () => {
    expect(hudAlertLines([a(false, "Shall I?"), a(true, "She'll rake us.")])).toEqual(["⚑ [11:14] Master: She'll rake us."]);
    expect(hudAlertLines([])).toEqual([]);
  });

  it("the log's Alerts list: each line with its answers, the urgent first", () => {
    expect(alertItems([a(false, "Shall I?"), a(true, "She'll rake us.")])).toEqual([
      { text: "⚑ [11:14] Master: She'll rake us.", answers: [], urgent: true },
      { text: "[11:14] Master: Shall I?", answers: ["yes", "no"], urgent: false },
    ]);
  });
});

describe("strange sails lettered in the god view (T150)", () => {
  it("her letter before her true name", () => {
    expect(vesselLines({ name: "Marie-Jeanne", tag: "B" })[0]!.text).toBe("B · Marie-Jeanne");
    expect(vesselLines({ name: "Marie-Jeanne" })[0]!.text).toBe("Marie-Jeanne");
  });
});

describe("a boat's label says how she goes (T167)", () => {
  it("under sail, under oars, or lying on her oars; nothing for a ship", () => {
    expect(vesselLines({ name: "The cutter", going: "oars" }).map((l) => l.text)).toEqual(["The cutter", "under oars"]);
    expect(vesselLines({ name: "The cutter", going: "sail" }).map((l) => l.text)).toEqual(["The cutter", "under sail"]);
    expect(vesselLines({ name: "The jolly boat", going: "lying" }).map((l) => l.text)).toEqual(["The jolly boat", "lying on her oars"]);
    expect(vesselLines({ name: "The launch", going: "tow" }).map((l) => l.text)).toEqual(["The launch", "in tow"]);
    expect(vesselLines({ name: "Circe" }).map((l) => l.text)).toEqual(["Circe"]);
  });
});

describe("a struck vessel's own boat in the god view (T168)", () => {
  it("her name, where she is in her errand and how she goes", () => {
    expect(herBoatText({ name: "the Furet's boat", stage: "alongside", going: "lying" })).toBe("the Furet's boat: alongside, lying on her oars");
    expect(herBoatText({ name: "the Furet's boat", stage: "pulling across", going: "oars" })).toBe("the Furet's boat: pulling across, under oars");
  });
});

describe("the patrol lugger in the god view (the-patrol-lugger.md)", () => {
  it("what her commander is about, under her name", () => {
    expect(vesselLines({ name: "Courlis", patrol: "going to look at a light; lit" }).map((l) => l.text)).toEqual(["Courlis", "going to look at a light; lit"]);
  });
});
