/** Which spokes a helmsman holds (tools/deck/src/fine/spokes.ts). */
import { describe, expect, it } from "vitest";
import { SPOKES, held } from "../../tools/deck/src/fine/spokes.ts";

describe("the helmsman's hands", () => {
  const turns = Array.from({ length: 400 }, (_, i) => (i - 200) * 0.05);
  it("are each on a spoke, wherever the wheel has turned to", () => {
    for (const turn of turns) for (const side of [-1, 1] as const) for (const a of held(turn, side)) {
      const k = (a - Math.PI / 2 + turn) / ((2 * Math.PI) / SPOKES); expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6);
    }
  });
  it("are on two spokes, the inboard one the higher, neither at his knees nor over his head", () => {
    for (const turn of turns) for (const side of [-1, 1] as const) {
      const [inner, outer] = held(turn, side); // heights and distances out from the hub, for a wheel whose handles are 0.8 m out and its hub 1 m up
      expect(Math.sin(inner)).toBeGreaterThan(Math.sin(outer) + 0.1); expect(1 + 0.8 * Math.sin(outer)).toBeGreaterThan(0.7); expect(1 + 0.8 * Math.sin(inner)).toBeLessThan(1.75);
      for (const a of [inner, outer]) expect(side * Math.cos(a)).toBeGreaterThan(0.3); // before him, and not before his mate
    }
  });
});
