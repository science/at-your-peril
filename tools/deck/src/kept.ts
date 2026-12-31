/**
 * What the pages keep in the browser between visits. A browser keeps such things by the host and not by the folder, so on a host with other people's or other
 * pages (docs/design/the-public-site.md) each name has ours before it. What was kept by the bare name, before 2026-12-30, is still read.
 */
export type Keeping = Pick<Storage, "getItem" | "setItem">;
const OURS = "at-your-peril:";

export function kept(name: string, at?: Keeping): string | null {
  try { const s = at ?? localStorage; return s.getItem(OURS + name) ?? s.getItem(name); } catch { return null; }
}
export function keep(name: string, value: string, at?: Keeping): void {
  try { (at ?? localStorage).setItem(OURS + name, value); } catch { /* a private window keeps nothing */ }
}
/** For the browser's tab alone, and gone with it. */
export const keptInTab = (name: string): string | null => { try { return kept(name, sessionStorage); } catch { return null; } };
export const keepInTab = (name: string, value: string): void => { try { keep(name, value, sessionStorage); } catch { /* likewise */ } };
