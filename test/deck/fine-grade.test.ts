import { describe, expect, it } from "vitest";
import { LOOKS, judge } from "../../tools/deck/src/fine/grade.ts";

const run = (gap: number, n = LOOKS) => Array.from({ length: n }, () => gap);
describe("how fine a picture the card can draw", () => {
  it("stays as it is while the card keeps up, and until it has looked long enough", () => {
    expect(judge("full", run(1 / 60))).toBe("full");
    expect(judge("full", run(1 / 20, 50))).toBe("full");
  });
  it("steps down one at a time when it does not, and no lower than plain", () => {
    expect(judge("full", run(1 / 30))).toBe("medium");
    expect(judge("medium", run(1 / 30))).toBe("plain");
    expect(judge("plain", run(1 / 10))).toBe("plain");
  });
  it("is not put off by a few halts", () => {
    const g = run(1 / 60); for (let i = 0; i < 40; i++) g[i * 5] = 2;
    expect(judge("full", g)).toBe("full");
  });
});
