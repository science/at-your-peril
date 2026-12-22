import { describe, expect, it } from "vitest";
import { Flights } from "../../tools/deck/src/fine/flights.ts";

const gun = { ship: "her", t: 10, east: 200, north: 0, up: 3, de: -1, dn: 0, bore: 0.1 };

describe("a ball in flight, in the new view", () => {
  it("leaves the muzzle with the flash, and goes on every moment", () => {
    const f = new Flights(); f.note(10, [{ dx: 14, dy: 2, z: 3 }], []); f.launch(gun, 10.2);
    expect(f.at(10.19)).toEqual([]);
    const at = [10.2, 10.3, 10.4, 10.5].map((t) => f.at(t)[0]!); expect(at[0]!.dx).toBeCloseTo(200, 0);
    for (let i = 1; i < 4; i++) expect(at[i]!.dx).toBeLessThan(at[i - 1]!.dx - 20);
  });
  it("goes down the line it was seen on, and not merely where the gun pointed", () => {
    const f = new Flights(); f.launch(gun, 10); f.note(10.5, [{ dx: 40, dy: 30, z: 5 }], []);
    const p = f.at(10.4)[0]!; expect(p.dy / (200 - p.dx)).toBeCloseTo(30 / 160, 2); expect(p.z).toBeGreaterThan(3);
  });
  it("ends where it struck", () => {
    const f = new Flights(); f.launch(gun, 10); f.note(10.5, [], [{ dx: 3, dy: 0, z: 2, kind: "strike", age: 0.1 }]);
    const seen = Array.from({ length: 120 }, (_, i) => f.at(10 + i / 60)).filter((x) => x.length).map((x) => x[0]!.dx);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(3); expect(Math.min(...seen)).toBeLessThan(12);
  });
  it("is gone when it is seen no more, and gives each ball of a broadside its own line", () => {
    const f = new Flights(); for (const n of [-8, 0, 8]) f.launch({ ...gun, north: n }, 10); f.note(10.5, [-8, 0, 8].map((dy) => ({ dx: 40, dy, z: 3 })), []);
    expect(f.at(10.3).map((p) => Math.round(p.dy)).sort((a, b) => a - b)).toEqual([-8, 0, 8]);
    f.note(11, [], []); expect(f.at(12.5)).toEqual([]);
  });
  it("is not turned by a ball that is another gun's", () => {
    const f = new Flights(); f.launch(gun, 10); f.note(10.5, [{ dx: 40, dy: 190, z: 3 }], []); expect(f.at(10.3)[0]!.dy).toBeCloseTo(0, 5);
  });
});
