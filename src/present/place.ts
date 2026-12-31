/**
 * Where the player is, by the page that shows it (docs/design/all-on-the-page.md, P4): the game says which, and whichever page is open goes there. He opens one address,
 * the deck's. Going by hand to another still works, and the deck page asked for with `words` in its address has whatever he is at in words, and stays.
 */
export const DECK = "/deck/", SCENE = "/scene/scene.html?career", CHART = "/scene/week.html", LETTER = "/scene/letter.html?career", INN = "/scene/index.html?talk&career";
/** Answered by the game with the page to be at: `{ to }`. */
export const WHERE = "/scene/where";

/** The deck page's address, as it was opened (the view asked for, and its quality), and in words or not. */
export function deckAddress(query: string, words = false): string {
  const q = new URLSearchParams(query);
  q.delete("words");
  if (words) q.set("words", "");
  const s = q.toString().replace(/=(?=&|$)/g, "");
  return s ? `${DECK}?${s}` : DECK;
}
/**
 * An address of the game's (`/deck/`, `/scene/...`), as it is to be asked for from the page whose own path is `page`: the game may stand at the root of its host, as at
 * home, or in a folder of one that has other things (docs/design/the-public-site.md).
 */
export const onSite = (to: string, page: string): string => `${/^(.*)\/(?:deck|scene)\/[^/]*$/.exec(page)?.[1] ?? ""}${to}`;
export const inWords = (query: string): boolean => new URLSearchParams(query).has("words");
