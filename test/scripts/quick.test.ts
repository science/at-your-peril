import { describe, expect, it } from "vitest";
import { inTwo } from "../../scripts/quick.ts";

const TIMES = new Map([["test/a/slow.test.ts", 40], ["test/a/quick.test.ts", 0.4], ["test/b/at-the-mark.test.ts", 3], ["test/b/just-over.test.ts", 3.1]]);

describe("the quick tests, which the suite on staging runs before the rest", () => {
  it("are those that take three seconds or less; the rest keep their order, and none is lost", () => {
    const { first, rest } = inTwo(["test/a/slow.test.ts", "test/b/just-over.test.ts", "test/a/quick.test.ts", "test/b/at-the-mark.test.ts"], TIMES);
    expect(first).toEqual(["test/a/quick.test.ts", "test/b/at-the-mark.test.ts"]);
    expect(rest).toEqual(["test/a/slow.test.ts", "test/b/just-over.test.ts"]);
  });

  it("a test never timed is new, and goes first", () => {
    expect(inTwo(["test/a/new.test.ts", "test/a/slow.test.ts"], TIMES)).toEqual({ first: ["test/a/new.test.ts"], rest: ["test/a/slow.test.ts"] });
  });

  it("with no times kept at all there is nothing to choose by, and all is run at once", () => {
    expect(inTwo(["test/a/one.test.ts", "test/a/two.test.ts"], new Map())).toEqual({ first: [], rest: ["test/a/one.test.ts", "test/a/two.test.ts"] });
  });
});
