/** The pilot's marks drawn, and the sextant's two halves (docs/design/the-pilots-channel.md, PC5): what can be tested without a browser. */
import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { buildLandmark, foundMarks, landmarkGrid } from "../../tools/deck/src/landmarks3d.ts";
import { angleSet, SEXTANT_MOST, sextantWords, turnArm } from "../../tools/deck/src/sextant.ts";

describe("a mark on the land", () => {
  it("is as high as the game says, whatever it is, with its foot on the ground", () => {
    for (const kind of ["spire", "tree", "rock", "mill"] as const) {
      const box = new THREE.Box3().setFromObject(buildLandmark(kind, 30).root);
      expect(box.max.y, kind).toBeCloseTo(30, 0);
      expect(box.min.y, kind).toBeLessThanOrEqual(0.5);
    }
  });
  it("has no light of its own in the dark: the white rock went on shining at seven in the evening (2026-12-28)", () => {
    const glow = (day: number) => {
      const m = buildLandmark("rock", 12); let most = 0;
      m.fade(1, new THREE.Color(0), day);
      m.root.traverse((o) => { if (o instanceof THREE.Mesh) { const e = (o.material as THREE.MeshLambertMaterial).emissive; most = Math.max(most, e.r, e.g, e.b); } });
      return most;
    };
    expect(glow(1)).toBeGreaterThan(0.1);
    expect(glow(0.5)).toBeCloseTo(glow(1) / 2, 5);
    expect(glow(0)).toBe(0);
  });
  it("has its name written over it only when the captain has found it: the glass held on it, or a bearing asked for (T255)", () => {
    const m = { name: "the lone tree", kind: "tree", dx: 0, dy: 1, foot: 1, top: 2, air: 1 } as const;
    expect(foundMarks([{ ...m, id: "tree" }, { ...m, id: "spire", taken: { bearing: 141, t: 5 } }]).map((x) => x.id)).toEqual(["spire"]);
    expect(foundMarks(undefined)).toEqual([]);
  });
  it("is held by the glass anywhere from its foot to its top", () => {
    const g = landmarkGrid({ dx: 100, dy: 2000, foot: 5, top: 45 });
    expect(Math.min(...g.map((p) => p.up))).toBe(5);
    expect(Math.max(...g.map((p) => p.up))).toBe(45);
  });
});

describe("the sextant", () => {
  it("is turned by whole degrees or by tenths, from nothing to 120", () => {
    expect(turnArm(60, 1)).toBe(61);
    expect(turnArm(60, -0.1)).toBe(59.9);
    expect(turnArm(119.95, 1)).toBe(SEXTANT_MOST);
    expect(turnArm(0.05, -1)).toBe(0);
  });
  it("says what it stands at, and is set from the order line", () => {
    expect(sextantWords(84)).toBe("84.0°");
    expect(angleSet("set the sextant to 84")).toBe(84);
    expect(angleSet("sextant 63.5 degrees")).toBe(63.5);
    expect(angleSet("set the topsails")).toBeNull();
    expect(angleSet("set the sextant to 150")).toBe(SEXTANT_MOST);
  });
});
