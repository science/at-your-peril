/**
 * Markers at the edge of the picture for vessels out of it (tools/deck/src/edges.ts; the user's UAT of
 * the first command, 2026-12-17): which edge, the words, and where each is pinned, stacked nearest
 * first and clear of the slate, the officers' words and the order line.
 */
import { describe, expect, it } from "vitest";
import { edgeOf, edgeText, inPicture, offView, placeMarkers, type EdgeMarker } from "../../tools/deck/src/edges.ts";

const W = 1400, H = 860;
const VIEW = { left: 4, top: 38, right: W - 4, bottom: H - 4 };
const overlap = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

describe("which edge a vessel out of the picture is pinned to", () => {
  it("measures her bearing from where the eye looks, to the right positive, the short way round", () => {
    expect(offView(100, 90)).toBeCloseTo(10);
    expect(offView(80, 90)).toBeCloseTo(-10);
    expect(offView(350, 10)).toBeCloseTo(-20);
    expect(offView(10, 350)).toBeCloseTo(20);
    expect(offView(270, 90)).toBeCloseTo(180);
  });

  // Where she projects on the picture (x and y from −1 to 1, y up; z over 1 behind the eye), as Three gives it.
  it("puts a vessel beside the eye, in front of it, on the edge of the side she lies on", () => {
    expect(edgeOf(50, { x: 2.5, y: 0.1, z: 0.99 }, W, H)).toBe("right");
    expect(edgeOf(-50, { x: -2.5, y: 0.1, z: 0.99 }, W, H)).toBe("left");
  });

  it("puts a vessel behind the eye on the side she lies on by bearing, not by her projection (which is turned about)", () => {
    expect(edgeOf(-120, { x: 0.3, y: 0.1, z: 1.02 }, W, H)).toBe("left");
    expect(edgeOf(120, { x: -0.3, y: 0.1, z: 1.02 }, W, H)).toBe("right");
  });

  it("puts a vessel nearly astern on the side nearer by bearing", () => {
    const behind = { x: 0, y: 0, z: 1.001 };
    expect(edgeOf(170, behind, W, H)).toBe("right");
    expect(edgeOf(-170, behind, W, H)).toBe("left");
    expect(edgeOf(179.5, behind, W, H)).toBe("right");
    expect(edgeOf(-179.5, behind, W, H)).toBe("left");
  });

  it("puts one within the picture's width but above or below it (the eye looking aloft or down) on the bottom or top edge", () => {
    expect(edgeOf(10, { x: 0.2, y: -1.6, z: 0.99 }, W, H)).toBe("bottom");
    expect(edgeOf(-10, { x: -0.1, y: 1.3, z: 0.99 }, W, H)).toBe("top");
  });

  it("with the glass up, puts one in the black about its round field on the edge she is nearest", () => {
    expect(edgeOf(1, { x: 0.9, y: 0.2, z: 0.99 }, W, H)).toBe("right");
    expect(edgeOf(0, { x: 0.05, y: -0.95, z: 0.99 }, W, H)).toBe("bottom");
  });
});

describe("what is in the picture", () => {
  it("is what projects inside the window and in front of the eye", () => {
    expect(inPicture({ x: 0.2, y: -0.3, z: 0.99 }, false, W, H)).toBe(true);
    expect(inPicture({ x: 1.2, y: 0, z: 0.99 }, false, W, H)).toBe(false);
    expect(inPicture({ x: 0, y: -1.1, z: 0.99 }, false, W, H)).toBe(false);
    expect(inPicture({ x: 0, y: 0, z: 1.01 }, false, W, H)).toBe(false);
  });

  it("with the glass up, is what lies inside its round field, not the black about it", () => {
    // The ring is clear to 38 % of the window's height from the centre.
    expect(inPicture({ x: 0, y: 0.7, z: 0.99 }, true, W, H)).toBe(true);
    expect(inPicture({ x: 0.9, y: 0.9, z: 0.99 }, true, W, H)).toBe(false);
    expect(inPicture({ x: 0.9, y: 0.9, z: 0.99 }, false, W, H)).toBe(true);
  });
});

describe("a marker's words", () => {
  it("points to her from the edge, with her name and range", () => {
    expect(edgeText("left", "Marie-Jeanne", "fifteen cables")).toBe("◀ Marie-Jeanne fifteen cables");
    expect(edgeText("right", "Marie-Jeanne", "hull down")).toBe("Marie-Jeanne hull down ▶");
    expect(edgeText("top", "A strange sail", "two miles")).toBe("▲ A strange sail two miles");
    expect(edgeText("bottom", "A strange sail", "two miles")).toBe("▼ A strange sail two miles");
  });
});

describe("markers placed on the edges", () => {
  const m = (key: string, edge: EdgeMarker["edge"], x = 0): EdgeMarker => ({ key, edge, x, w: 180, h: 22 });

  it("pins a left marker to the left edge and a right one to the right edge, at the horizon", () => {
    const at = placeMarkers([m("a", "left"), m("b", "right")], VIEW, [], 400);
    expect(at.get("a")).toEqual({ x: 4, y: 400 - 11 });
    expect(at.get("b")).toEqual({ x: W - 4 - 180, y: 400 - 11 });
  });

  it("stacks markers on one edge, nearest first at the horizon and the rest clear of it", () => {
    const list = [m("near", "left"), m("mid", "left"), m("far", "left")];
    const at = placeMarkers(list, VIEW, [], 400);
    expect(at.get("near")).toEqual({ x: 4, y: 389 });
    const boxes = list.map((l) => ({ ...at.get(l.key)!, w: l.w, h: l.h }));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) expect(overlap(boxes[i]!, boxes[j]!)).toBe(false);
  });

  it("keeps clear of the panels: the slate at the top left, the words at the right, the order line", () => {
    const slate = { x: 10, y: 44, w: 300, h: 420 }, log = { x: W - 430, y: 80, w: 420, h: 400 }, cmd = { x: 340, y: H - 45, w: 720, h: 35 };
    const list = [m("a", "left"), m("b", "left"), m("c", "right"), m("d", "bottom", 700)];
    const at = placeMarkers(list, VIEW, [slate, log, cmd], 400);
    for (const l of list) {
      const b = { ...at.get(l.key)!, w: l.w, h: l.h };
      for (const p of [slate, log, cmd]) expect(overlap(b, p), `${l.key}`).toBe(false);
      expect(b.y).toBeGreaterThanOrEqual(VIEW.top);
      expect(b.y + b.h).toBeLessThanOrEqual(VIEW.bottom);
      expect(b.x).toBeGreaterThanOrEqual(VIEW.left);
      expect(b.x + b.w).toBeLessThanOrEqual(VIEW.right);
    }
  });

  it("puts a top or bottom marker under or over her bearing, along that edge", () => {
    const at = placeMarkers([m("t", "top", 600), m("b", "bottom", 800)], VIEW, [], 400);
    expect(at.get("t")).toEqual({ x: 600 - 90, y: 38 });
    expect(at.get("b")).toEqual({ x: 800 - 90, y: H - 4 - 22 });
  });

  it("keeps the horizon within the window when the eye looks far up or down", () => {
    const at = placeMarkers([m("a", "left")], VIEW, [], 5000);
    expect(at.get("a")!.y).toBe(H - 4 - 22);
  });
});

describe("where a thing's name is marked above her (markHeight)", () => {
  it("over her masthead for a vessel apart; our boat alongside at her gunwale, just over our rail (the agent's UAT, 2026-12-19: in a brig-sloop her masthead mark stood above the picture, '▲ The cutter alongside to starboard')", async () => {
    const { markHeight } = await import("../../tools/deck/src/edges.ts");
    expect(markHeight({ height: 20 })).toBe(22);
    expect(markHeight({ height: 1 })).toBe(5);
    expect(markHeight({ height: 9, alongside: "starboard" })).toBe(1.5);
    expect(markHeight({ height: 9, towed: true })).toBe(2); // T289
  });
});
