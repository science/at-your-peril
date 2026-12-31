/** What a machine with no graphics card is given at the inn (docs/design/the-public-site.md, "A machine with no graphics card"). */
import { describe, expect, it } from "vitest";
import { alone, Easel, TOO_LONG_MS } from "../../tools/scene/src/able.ts";

const q = (s = "") => new URLSearchParams(s);

describe("whether the room is drawn, or its paintings alone", () => {
  it("drawn by the processor, by its name or by how long the trial took, it is the paintings alone", () => {
    expect(alone(q(), "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)", () => 1)).toBe(true);
    expect(alone(q(), "llvmpipe (LLVM 15.0.7, 256 bits)", () => 1)).toBe(true);
    // Not every browser gives the card's right name.
    expect(alone(q(), "Apple GPU", () => TOO_LONG_MS * 2)).toBe(true);
  });
  it("with a card nothing is changed", () => {
    expect(alone(q(), "NVIDIA GeForce GTX 980, or similar", () => 2)).toBe(false);
    expect(alone(q(), null, () => 2)).toBe(false);
  });
  it("asked for whole, it is drawn whole, and no trial is made", () => {
    expect(alone(q("whole"), "llvmpipe", () => { throw new Error("tried"); })).toBe(false);
  });
});

describe("a painting on an easel that cannot be kept up with", () => {
  const run = (e: Easel, dt: number, seconds: number) => { let n = 0; for (let t = 0; t < seconds; t += dt) if (e.drew(dt)) n++; return n; };
  it("quick enough, it stays as it is", () => {
    const e = new Easel();
    expect(run(e, 1 / 30, 60)).toBe(0);
    expect([e.scale, e.still]).toEqual([1, false]);
  });
  it("too slow, it is drawn smaller by steps, and at the last does not move", () => {
    const e = new Easel();
    expect(run(e, 0.2, 1.3)).toBe(1); expect(e.scale).toBeLessThan(1); expect(e.still).toBe(false);
    run(e, 0.2, 20);
    expect(e.scale).toBeGreaterThan(0.4); expect(e.still).toBe(true);
  });
  it("one picture long in coming is no matter", () => {
    const e = new Easel();
    for (let i = 0; i < 20; i++) { e.drew(3); for (let k = 0; k < 5; k++) e.drew(1 / 60); }
    expect(e.scale).toBe(1);
  });
});
