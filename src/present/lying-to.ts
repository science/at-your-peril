/**
 * Lying to, her way off, she sails on no point of the wind: it is said in the place of one, and said once (T275; a newcomer's slate
 * had "Close-hauled" and "Doing: hove to" at the same time). Apart from view.ts, for the deck page reads it too.
 */
import type { CaptainView } from "./view.ts";

export const HOVE_TO = "hove to";
/** What she is doing, less what the point of sail has said already. */
export const besides = (v: Pick<CaptainView, "activity" | "pointOfSail">): string =>
  (v.activity ?? "").split("; ").filter((x) => x && !(x === HOVE_TO && v.pointOfSail.startsWith(HOVE_TO))).join("; ");
