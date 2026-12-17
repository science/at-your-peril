import { describe, expect, it } from "vitest";
import { bottomAt, chartedDepth } from "../../src/coast/coast.ts";
import { tackleOf } from "../../src/orders/anchors.ts";
import { BANDS, bandX, floorDepth, sloopOnTheAnchorage } from "./support.ts";

describe("each ship's ground tackle (anchoring.md, M2 and A1)", () => {
  it("at sea every anchor is stowed and every cable unbent", () => {
    const w = sloopOnTheAnchorage();
    const tackle = tackleOf(w.ships[0]!);
    expect(tackle.map((a) => a.id)).toEqual(["best-bower", "small-bower", "sheet", "stream", "kedge"]);
    for (const a of tackle) expect(a).toMatchObject({ where: "stowed", bent: false, out: 0 });
  });

  it("is kept with the ship: asked again it is the same state, and a ship that cannot anchor has none", () => {
    const w = sloopOnTheAnchorage();
    const v = w.ships[0]!;
    tackleOf(v)[0]!.bent = true;
    expect(tackleOf(v)[0]!.bent).toBe(true);
    expect(tackleOf({ ...v, cls: { ...v.cls, groundTackle: undefined }, anchors: undefined })).toEqual([]);
  });
});

describe("the test anchorage", () => {
  it("lies in bands of mud, shell, sand, gravel and rock, deepening to the north", () => {
    const w = sloopOnTheAnchorage();
    for (const b of BANDS) expect(bottomAt(w, { x: bandX(b), y: 0 })).toBe(b);
    expect(chartedDepth(w, { x: bandX("sand"), y: -1000 })).toBeCloseTo(floorDepth(-1000), 0);
    expect(chartedDepth(w, { x: bandX("sand"), y: 1000 })).toBeCloseTo(floorDepth(1000), 0);
  });
});
