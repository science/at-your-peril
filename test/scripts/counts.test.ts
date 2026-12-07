import { describe, expect, it } from "vitest";
import { countsReport, type ListedTest } from "../../scripts/counts.ts";

const at = (file: string, n: number): ListedTest[] => Array.from({ length: n }, (_, i) => ({ name: `test ${i}`, file: `/repo/${file}` }));
const LIST: ListedTest[] = [
  ...at("test/orders/world.test.ts", 3),
  ...at("test/cli/demo.test.ts", 2),
  ...at("test/orders/shot.test.ts", 1),
  ...at("test/architecture.test.ts", 4),
];

describe("the count of tests, printed and not kept by hand", () => {
  const lines = countsReport(LIST, "/repo");

  it("gives the tests and the files in all on the first line", () => {
    expect(lines[0]).toBe("10 tests in 4 files");
  });

  it("lists each folder under test/ by name, with its tests and files", () => {
    expect(lines.slice(1)).toEqual([
      "  architecture  4 tests  1 file",
      "  cli           2 tests  1 file",
      "  orders        4 tests  2 files",
    ]);
  });

  it("names a test file at the top of test/ by the file", () => {
    expect(countsReport(at("test/architecture.test.ts", 1), "/repo")[1]).toBe("  architecture  1 test  1 file");
  });

  it("says so when no test was found", () => {
    expect(countsReport([], "/repo")).toEqual(["0 tests in 0 files"]);
  });
});
