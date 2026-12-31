/**
 * The page that has the game just now (docs/design/all-on-the-page.md, P4), for the deck's page and those of the scenes: the game says which, and the page that is open goes
 * there. How the deck was opened (the view asked for) is kept for the browser's tab, so that he comes back to the same.
 */
import { deckAddress, DECK, onSite, WHERE } from "../../../src/present/place.ts";
import { keepInTab, keptInTab } from "./kept.ts";

const KEPT = "deck-opened", here = (to: string): string => onSite(to, location.pathname);
export const keepDeck = (query: string): void => keepInTab(KEPT, deckAddress(query).slice(DECK.length));
/** The deck's address, as it was opened last; or for this one thing in words, there. */
export const deck = (words = false): string => here(deckAddress(keptInTab(KEPT) ?? "", words));

/** To the page named; the same one is opened afresh. What he has been through is not to be gone back into, so nothing is left behind it. */
export const goTo = (to: string): void => location.replace(to === DECK ? deck() : here(to));
/** On to wherever the game has him now: false, if it does not say. */
export async function goOn(): Promise<boolean> {
  try {
    const r = await fetch(here(WHERE), { cache: "no-store" }), { to } = r.ok ? ((await r.json()) as { to?: string }) : {};
    if (!to) return false;
    goTo(to);
    return true;
  } catch { return false; }
}
