import { describe, expect, it } from "vitest";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { APOLLO } from "../../src/ship/classes/apollo.ts";
import { GUN_BRIG } from "../../src/ship/classes/gun-brig.ts";
import { SHIP_CLASSES } from "../../src/ship/classes/index.ts";
import { CWT, FATHOM, cableStrength, type AnchorSpec } from "../../src/ship/ground-tackle.ts";

const anchor = (cls: typeof ALBATROSS, id: AnchorSpec["id"]) => cls.groundTackle?.anchors.find((a) => a.id === id);

describe("the ground tackle (anchoring.md, M2; docs/references/anchors.md, section 5)", () => {
  it("the Pelican carries three anchors of 24 cwt, a stream of 7½ and a kedge of 3½, and no spare", () => {
    const ids = ALBATROSS.groundTackle!.anchors.map((a) => a.id);
    expect(ids).toEqual(["best-bower", "small-bower", "sheet", "stream", "kedge"]);
    for (const id of ["best-bower", "small-bower", "sheet"] as const) expect(anchor(ALBATROSS, id)!.weight / CWT).toBeCloseTo(24, 0);
    expect(anchor(ALBATROSS, "stream")!.weight / CWT).toBeCloseTo(7.5, 0);
    expect(anchor(ALBATROSS, "kedge")!.weight / CWT).toBeCloseTo(3.5, 0);
  });

  it("her bowers have two 13½-inch cables spliced, 200 fathoms; the sheet one; the stream a cablet and the kedge a hawser of 120", () => {
    expect(anchor(ALBATROSS, "best-bower")!.cable).toMatchObject({ circ: 13.5, length: 200 * FATHOM });
    expect(anchor(ALBATROSS, "small-bower")!.cable).toMatchObject({ circ: 13.5, length: 200 * FATHOM });
    expect(anchor(ALBATROSS, "sheet")!.cable).toMatchObject({ circ: 13.5, length: 100 * FATHOM });
    expect(anchor(ALBATROSS, "stream")!.cable.circ).toBeCloseTo(8, 0);
    expect(anchor(ALBATROSS, "stream")!.cable.length).toBeCloseTo(120 * FATHOM, 3);
    expect(anchor(ALBATROSS, "kedge")!.cable.length).toBeCloseTo(120 * FATHOM, 3);
  });

  it("a 13½-inch cable breaks at about 30 tons new", () => {
    const tons = cableStrength(13.5) / (1016 * 9.81);
    expect(tons).toBeGreaterThan(28);
    expect(tons).toBeLessThan(33);
  });

  it("every decked class can anchor: the bigger the ship, the heavier her bowers and the stronger their cables", () => {
    for (const cls of SHIP_CLASSES.filter((c) => !c.boat)) {
      const t = cls.groundTackle;
      expect(t, cls.id).toBeDefined();
      expect(t!.anchors.some((a) => a.id === "best-bower"), cls.id).toBe(true);
    }
    const bower = (cls: typeof ALBATROSS) => anchor(cls, "best-bower")!;
    expect(bower(APOLLO).weight).toBeGreaterThan(bower(ALBATROSS).weight);
    expect(bower(ALBATROSS).weight).toBeGreaterThan(bower(GUN_BRIG).weight);
    expect(cableStrength(bower(APOLLO).cable.circ)).toBeGreaterThan(cableStrength(bower(ALBATROSS).cable.circ));
  });
});
