/**
 * Whether this page is on the public site (docs/design/the-public-site.md), where the game is in the browser itself and nobody has a terminal: its page.js says so. What a page has to
 * say of the terminal is said otherwise there.
 */
export const wordsFor = (atHome: string, onSite: string): string => ((globalThis as { onTheSite?: boolean }).onTheSite ? onSite : atHome);
