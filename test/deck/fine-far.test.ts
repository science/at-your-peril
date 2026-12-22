import { Mesh, ShaderMaterial, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { farSail } from "../../tools/deck/src/fine/far.ts";

describe("a sail not made out, in the new view", () => {
  it("is one patch and nothing else: no mast, yard or port to count, whatever she is", () => {
    const m = farSail(30, { u: { uSun: { value: new Vector3(0, 1, 0) } } } as never, { value: 0.7 });
    expect(m).toBeInstanceOf(Mesh); expect(m.children).toHaveLength(0);
    expect(m.geometry.getIndex()!.count).toBe(6);
  });
  it("is the same to either side, so that it says nothing of which way she heads", () => {
    const f = (farSail(30, { u: {} } as never, { value: 1 }).material as ShaderMaterial).fragmentShader; const own = f.slice(f.indexOf("varying vec2 vOn"));
    expect(own.match(/vOn\.x/g)!.length).toBe(own.match(/abs\(vOn\.x\)/g)!.length);
  });
});
