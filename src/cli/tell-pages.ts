/** What the pages are told between levels, and where they are sent, in the order that loses nothing (docs/design/all-on-the-page.md, P4). */
import { DECK } from "../present/place.ts";
import type { Reading } from "../present/reading.ts";
import type { VizServer } from "./viz-server.ts";

export type Pages = Pick<VizServer, "place" | "log">;

/**
 * The open page is sent to `to`, and told what `say` tells. A page with nothing to read first leaves at once, so it is told before it is sent: what came after would come to
 * no page. Else it is sent first: on the deck a paper laid down before would be cleared away by it.
 */
export function tellPages(pages: Pages | null | undefined, to: string, read: Reading | undefined, say: () => void): void {
  const leaves = to !== DECK && !read;
  if (!leaves) pages?.place(to, read);
  say();
  if (leaves) pages?.place(to);
}
