/**
 * The survey of the expense book in port (anchoring.md, A13b; Decided here 18): stores expended in the service are
 * passed or charged against the captain by the yard's officers when the boatswain's and the gunner's accounts are
 * passed. They read two things: the circumstance as judged at sea (orders/expended.ts and anchor-loss.ts, the
 * facts), and the captain's interest at that yard (yards.ts, yardFavour: its own favour less one for each enemy of
 * his with friends there). A loss of necessity passes. One by neglect is charged, unless the yard is well disposed
 * to him (NEGLECT_PASSED or more). An accident is the borderline case and leans by interest: charged where the
 * yard is against him, passed otherwise, the captain vouching the boatswain's account.
 *
 * Pure: the scene in port that tells it, and what a charge costs him, are the career frame's to build.
 */
import type { Expended } from "../orders/expended.ts";
import { expendedName } from "../orders/expended.ts";
import type { Career, Yard } from "./career.ts";
import { yardFavour } from "./yards.ts";

/** The yard's favour at which a loss by neglect is passed all the same (ESTIMATE). */
export const NEGLECT_PASSED = 2;

export interface Survey {
  charged: boolean;
  /** The survey in words, for the scene in port and the papers. */
  words: string;
}

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** The survey of one entry of the book at a yard, by its circumstance and his interest there. */
export function survey(c: Career, e: Pick<Expended, "kind" | "count" | "why">, yard: Yard): Survey {
  const favour = yardFavour(c, yard), name = cap(expendedName(e));
  const was = e.count === 1 || e.kind.startsWith("anchor:") || e.kind.startsWith("cable:") ? "is" : "are";
  switch (e.why) {
    case "necessity":
      return { charged: false, words: `${name} ${was} passed as expended of necessity.` };
    case "neglect":
      return favour >= NEGLECT_PASSED
        ? { charged: false, words: `${name} ${was} passed: the survey says nothing of neglect, and the yard does not press it.` }
        : { charged: true, words: `${name} ${was} charged against you: the survey finds ${was === "is" ? "it" : "them"} lost by neglect.` };
    case "accident":
      return favour < 0
        ? { charged: true, words: `${name} ${was} charged against you: the survey will not allow it an accident of the service.` }
        : { charged: false, words: `${name} ${was} passed as an accident of the service, on your word.` };
  }
}
