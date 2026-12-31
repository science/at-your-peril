/** The credits page: its own words (pages/credits/index.html), with every notice put in whole where it is marked (docs/design/the-public-site.md, "Credits"). */
export interface Licence { name: string; text: string }
export interface Notices { deck: string; scene: string; harbour: string; ofl: string; sums: string; packages: readonly Licence[] }

const plain = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const notice = (title: string, text: string): string => `<details><summary>${plain(title)}</summary><pre>${plain(text.trim())}</pre></details>`;

export function creditsPage(page: string, n: Notices): string {
  const all = [notice("Of the deck's page", n.deck), notice("Of the scenes' pages", n.scene), notice("Of the harbour seen from the inn", n.harbour), notice("The SIL Open Font License, version 1.1", n.ofl), notice("Of the game's own sums", n.sums),
    ...n.packages.map((p) => notice(`Of ${p.name}, which is in the game's own program`, p.text))].join("\n");
  if (!page.includes("<!-- notices -->")) throw new Error("The credits page has no place for the notices");
  return page.replace("<!-- notices -->", () => all);
}
