/**
 * Starting Chromium for the browser tests (test/deck, test/viz): Playwright found, and the words the browser is started with, in one place.
 */
import { createRequire } from "node:module";

/** The processor draws (SwiftShader): the same on every machine, with a graphics card or none, and slow. */
export const PROCESSOR_DRAWS = ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"];
/** The graphics card draws, with no window: some six times as quick (measured on the host, 2026-12-25). */
const CARD_DRAWS = ["--use-angle=gl-egl", "--ignore-gpu-blocklist"];

/** What to start Chromium with: the processor's words, or the card's with DECK_GPU=1 (on a machine whose card is free: never beside the user's game). */
export const launchArgs = (env: Record<string, string | undefined> = process.env): string[] => (env.DECK_GPU === "1" ? CARD_DRAWS : PROCESSOR_DRAWS);

/** Playwright: the project's own, or the machine's. */
export function loadPlaywright<B>(): { chromium: { launch(opts: object): Promise<B> } } {
  const req = createRequire(import.meta.url);
  for (const p of ["playwright", "/opt/node-tools/node_modules/playwright"]) {
    try { return req(p) as { chromium: { launch(opts: object): Promise<B> } }; } catch { /* the next */ }
  }
  throw new Error("Playwright not found");
}

/** A browser of the test's own; `B` is as much of Playwright's Browser as the test uses. */
export const launchBrowser = <B>(args: string[] = launchArgs()): Promise<B> => loadPlaywright<B>().chromium.launch({ args });
