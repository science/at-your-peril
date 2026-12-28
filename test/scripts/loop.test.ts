/** Which tests the TDD loop runs (scripts/loop.ts): those added or changed since the work began, and no others. */
import { describe, expect, it } from "vitest";
import { addedLines, loopTests, shutBy } from "../../scripts/loop.ts";

const FILE = [
  'import { expect, it, describe } from "vitest";', // 1
  "const helper = () => 1;", // 2
  'describe("tacking", () => {', // 3
  '  it("she comes round", () => {', // 4
  "    expect(helper()).toBe(1);", // 5
  "  });", // 6
  '  it.each([1, 2])("on tack %i", (n) => {', // 7
  "    expect(n).toBeGreaterThan(0);", // 8
  "  });", // 9
  '  test("she gathers way", () => { expect(helper()).toBe(1); });', // 10
  "});", // 11
].join("\n");

describe("the tests of the loop", () => {
  it("a table of cases over several lines is named by the line its cases end on, where vitest places it", () => {
    const table = ["it.each<[string, number]>([", '  ["a", 1],', '])("%s", (_, n) => {', "  expect(n).toBe(1);", "});"].join("\n");
    for (const l of [1, 2, 4]) expect(loopTests("x.test.ts", table, [l]).lines).toEqual([3]);
  });

  it("are those whose lines were added or changed, each named by the line it begins on", () => {
    expect(loopTests("a.test.ts", FILE, [5])).toEqual({ lines: [4], outside: false });
    expect(loopTests("a.test.ts", FILE, [7, 8, 10])).toEqual({ lines: [7, 10], outside: false });
  });

  it("a line changed outside every test is told of, and picks none", () => {
    expect(loopTests("a.test.ts", FILE, [2, 5])).toEqual({ lines: [4], outside: true });
    expect(loopTests("a.test.ts", FILE, [2])).toEqual({ lines: [], outside: true });
  });

  it("imports, blank lines and the brackets of a describe are no change outside", () => {
    expect(loopTests("a.test.ts", FILE, [1, 3, 11, 5])).toEqual({ lines: [4], outside: false });
  });

  it("a test in a suite that is switched off here is left out, by what would switch it on: vitest calls it no test at all if it is named", () => {
    const file = ['it("always", () => {});', 'describe.skipIf(!RUN)("in the browser", () => {', '  it("draws", () => {});', '  it("draws again", () => {});', "});"].join("\n");
    expect(loopTests("x.test.ts", file, [1, 3, 4], () => "DECK_E2E")).toEqual({ lines: [1], outside: false, shut: { DECK_E2E: 2 } });
    expect(loopTests("x.test.ts", file, [1, 3], () => undefined)).toEqual({ lines: [1, 3], outside: false });
  });

  it("what switches a suite on is read from its condition, there or where the name in it is given its value, here or in a file beside it", () => {
    const beside = (path: string) => (path === "./e2e-support.ts" ? 'export const RUN = process.env.DECK_E2E === "1";' : "");
    const here = 'import { PAGE, RUN } from "./e2e-support.ts";\nconst LIVE = process.env.LIVE_JEV === "1";';
    expect(shutBy('process.env.VIZ_E2E !== "1"', "", beside, {})).toBe("VIZ_E2E");
    expect(shutBy("!LIVE", here, beside, {})).toBe("LIVE_JEV");
    expect(shutBy("!RUN", here, beside, {})).toBe("DECK_E2E");
    expect(shutBy("!RUN", here, beside, { DECK_E2E: "1" }), "switched on").toBeUndefined();
    expect(shutBy("!LIVE && !existsSync(FILE)", here, beside, {}), "not by the environment alone: vitest is asked").toBeUndefined();
  });

  it("the added lines are read from git's diff, by file", () => {
    const diff = [
      "diff --git a/test/x.test.ts b/test/x.test.ts", "--- a/test/x.test.ts", "+++ b/test/x.test.ts",
      "@@ -3 +3,2 @@ describe", "-old", "+new", "+newer", "@@ -9,2 +10,0 @@", "-gone", "-gone too",
      "diff --git a/test/y.test.ts b/test/y.test.ts", "--- /dev/null", "+++ b/test/y.test.ts", "@@ -0,0 +1 @@", "+only",
    ].join("\n");
    expect(addedLines(diff)).toEqual(new Map([["test/x.test.ts", [3, 4, 10]], ["test/y.test.ts", [1]]]));
  });
});
