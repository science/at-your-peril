/**
 * Every line spoken to the captain names its speaker (the user, 2026-12-09). A scenario is played
 * through the golden check's fixed orders; every printed line that says "sir" must begin with an
 * officer's name, after its time and the call-for-orders flag.
 */
import { goldenRun } from "../../scripts/golden.ts";
import { attributed } from "../../src/present/speaker.ts";

/** The lines a scenario printed that speak to the captain without saying who speaks. */
export function unattributed(name: string): string[] {
  return goldenRun(name, 1, { hash: false }).lines
    .filter((l) => !l.startsWith("> ") && /\bsir\b/.test(l))
    .map((l) => l.replace(/^⚑ /, ""))
    .filter((l) => !attributed(l));
}

/** The scenarios of action, played in a file of their own so the two halves run side by side. */
export const ACTION = ["hoy", "boat", "great-guns", "sham-fight"];
