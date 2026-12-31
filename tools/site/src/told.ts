/** What the page and the game's worker say to one another (shell.ts, worker.ts). */
export type ToWorker =
  | { type: "start"; root: string; argv: string[] }
  | { type: "open"; id: number; path: string } | { type: "send"; id: number; data: string } | { type: "close"; id: number }
  | { type: "ask"; id: number; method: string; path: string; body: string };
export type FromWorker =
  /** So much of the game has been fetched, of so much; then what it is about. */
  | { type: "fetched"; bytes: number; of: number } | { type: "stage"; words: string }
  /** A day left at sea is being gone through again: from 0 to 1. */
  | { type: "taken-up"; part: number }
  | { type: "up" } | { type: "failed"; why: string } | { type: "ended" } | { type: "not-kept"; why: string }
  | { type: "data"; id: number; data: string } | { type: "closed"; id: number }
  | { type: "answer"; id: number; status: number; headers: Record<string, string>; body: string | Uint8Array<ArrayBuffer> };

/** The site's own list of itself, written by the build (site.json): which making of the game it is, and the program that is to be fetched before it can begin, with its size unpacked. */
export interface SiteList { build: string; made: string; engine: { files: string[]; bytes: number } }
