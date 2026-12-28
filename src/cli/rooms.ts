/**
 * The two scenes of the evening after the first command that are not played from a book, for their pages (docs/design/all-on-the-page.md, P5): the letter to the admiral
 * (exercise/evening.ts) and the talk with Mr Ashby at the inn (exercise/talk.ts). A page is told where the scene stands and sends back lines that a player could type.
 */
import { createHash } from "node:crypto";
import { eveningFrame, eveningText, type Evening, type EveningFrame } from "../exercise/evening.ts";
import { talkFrame, type TalkFrame } from "../exercise/talk.ts";
import { asText, type TalkAt } from "./talk.ts";

export interface RoomAt {
  room: "letter" | "inn";
  /** Where it stands: a line is taken only from a page that has just this before it. */
  id: string;
  frame: EveningFrame | (Omit<TalkFrame, "own"> & { own?: boolean; stop?: string });
  text: string[];
  /** Somebody can read what the captain writes and says himself. */
  live: boolean;
  /** Nothing has been done in it yet. */
  fresh: boolean;
}

const made = (room: RoomAt["room"], frame: RoomAt["frame"], text: string[], live: boolean, fresh: boolean): RoomAt =>
  ({ room, id: createHash("sha1").update(room).update(JSON.stringify(frame)).digest("hex").slice(0, 12), frame, text, live, fresh });

export const letterRoom = (e: Evening, live: boolean): RoomAt => made("letter", eveningFrame(e), eveningText(e), live, e.beat === "below");
/** With nobody to read them he is not asked for his own words in a talk. A letter may be changed all the same: it is read by the clerk's wording nearest to it. */
export const innRoom = (s: TalkAt, live: boolean): RoomAt => made("inn", { ...talkFrame(s.talk), ...(s.stop ? { stop: s.stop } : {}), ...(live ? {} : { own: false }) }, asText(s), live, !s.talk.exchanges && !s.stop);

/** A line that one of their pages may send: nothing, to go on; a number, with the officers he names; or his own words, marked with "=". Null for anything else. */
export function roomLine(body: string): string | null {
  const s = body.replace(/\s+/g, " ").trim();
  return /^(\d{1,2}( [a-z-]+){0,3})?$/.test(s) || /^= ?\S/.test(s) ? s : null;
}
