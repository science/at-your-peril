/**
 * Whether the page is out of date (the user's UAT, 2026-12-18: the god view showed no coast until reloaded): the
 * server serves a page built more than a minute after this one, so the browser holds an old copy. Pure.
 */
export function pageStale(servedBuilt: number | undefined, thisBuilt: number | undefined): boolean {
  if (servedBuilt === undefined || thisBuilt === undefined) return false;
  return servedBuilt - thisBuilt > 60_000;
}
