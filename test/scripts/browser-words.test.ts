/** What the browser tests start Chromium with (test/support/browser.ts): the one place that says whether the processor draws or the graphics card. */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { launchArgs, PROCESSOR_DRAWS } from "../support/browser.ts";

const TEST = join(import.meta.dirname, "..");
const walk = (dir: string): string[] => readdirSync(dir).flatMap((n) => { const p = join(dir, n); return statSync(p).isDirectory() ? walk(p) : p.endsWith(".ts") ? [p] : []; });

describe("the words a browser test starts Chromium with", () => {
  it("the processor draws, unless DECK_GPU=1 asks for the graphics card", () => {
    expect(launchArgs({})).toEqual(["--use-gl=swiftshader", "--enable-unsafe-swiftshader"]);
    expect(launchArgs({ DECK_GPU: "0" })).toEqual(launchArgs({}));
    expect(launchArgs({ DECK_GPU: "1" })).toEqual(["--use-angle=gl-egl", "--ignore-gpu-blocklist"]);
    expect(PROCESSOR_DRAWS).toEqual(launchArgs({}));
  });

  it("no browser test writes them for itself", () => {
    const own = walk(TEST).map((f) => ({ f: relative(TEST, f), text: readFileSync(f, "utf8") }))
      .filter(({ f, text }) => f !== join("support", "browser.ts") && f !== join("scripts", "browser-words.test.ts") && /--use-gl|--use-angle/.test(text)).map(({ f }) => f);
    expect(own).toEqual([]);
  });
});
