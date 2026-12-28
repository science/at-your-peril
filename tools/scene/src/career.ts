/**
 * The letter's page and the inn's when the career has opened them (docs/design/all-on-the-page.md, P5): `?career` in the address. The game holds the scene, and may be
 * told something at its terminal meanwhile; when the scene is over, the page goes on to wherever the game has him.
 */
import { deck, goOn } from "../../deck/src/follow.ts";

export const career = new URLSearchParams(location.search).has("career");

/** The scene is over, or was never open: on to wherever he is now. False, and said, if the game does not answer. */
export async function onFrom(tell: (words: string) => void): Promise<void> {
  if (!(await goOn())) tell("The game does not answer. If it is still running, load this page again.");
}
/** The way to the same in words, on the deck's page. */
export function inWordsLink(): void {
  const a = document.createElement("a"); a.href = deck(true); a.textContent = "In words"; a.title = "The same, in words on the deck's page";
  document.getElementById("tools")!.prepend(a);
}
/** Looked at now and then: if the scene has been carried on with at the terminal, the page is opened afresh at where it is, or goes on. `at`: the place this page has before it; null while it is busy, or done. */
export function keepWith(room: "letter" | "inn", at: () => string | null): void {
  setInterval(() => void (async () => {
    const mine = at(); if (mine === null) return;
    let now: { room: string; id: string } | null;
    try { const r = await fetch("evening/at", { cache: "no-store" }); if (!r.ok && r.status !== 404) return; now = r.ok ? ((await r.json()) as { room: string; id: string }) : null; } catch { return; }
    if (at() !== mine || now?.id === mine) return;
    if (now?.room === room) location.reload(); else await goOn();
  })(), 1500);
}
