/** Kinds of day the captain's letter may be about (T200): one with everything in it, and one for each thing that can go wrong. */
import type { LetterDay } from "../../src/exercise/letter-words.ts";

/** The day of Jev's trial (docs/review/jev-letter-trial): the brig struck, the lugger away, four killed and nine wounded. */
export const DAY: LetterDay = {
  ship: "Pelican", ended: "fog", killed: 4, wounded: 9, heavy: false, struck: ["Vigilante"], boarded: ["Vigilante"], away: ["Furet"], merchants: ["Marie-Jeanne"], ran: [], retaken: [],
  fought: 50, opened: 90, raked: 0, verdict: "below", rigs: { Vigilante: "gun-brig", Furet: "lugger", "Marie-Jeanne": "chasse-marée", Providence: "chasse-marée" },
};
const both = { struck: ["Vigilante", "Furet"], boarded: ["Vigilante", "Furet"], away: [], verdict: "par" } as const;
export const DAYS = {
  trial: DAY,
  costly: { ...DAY, killed: 15, wounded: 38, heavy: true, raked: 3, merchants: [], verdict: "some" },
  perfect: { ...DAY, ...both, killed: 0, wounded: 0 },
  retaken: { ...DAY, ...both, retaken: ["Marie-Jeanne"], merchants: ["Providence"] },
  unboarded: { ...DAY, ...both, boarded: [], ended: "port" },
  ran: { ...DAY, ...both, ran: ["Marie-Jeanne", "Providence"], merchants: [] },
  left: { ...DAY, ...both, left: ["Deux Frères"], ran: ["Providence"], rigs: { ...DAY.rigs, "Deux Frères": "chasse-marée" } },
  "colours and left": { ...DAY, falseColours: "none", verdict: "superseded", struck: [], boarded: [], away: ["Vigilante", "Furet"], merchants: [], left: ["Marie-Jeanne", "Deux Frères"], ran: ["Providence"] },
  colours: { ...DAY, falseColours: "French", verdict: "superseded" },
  none: { ...DAY, struck: [], boarded: [], merchants: [], away: ["Vigilante", "Furet"], fought: undefined, killed: 1, wounded: 0, verdict: "nothing" },
} as unknown as Record<"trial" | "costly" | "perfect" | "retaken" | "unboarded" | "ran" | "left" | "colours and left" | "colours" | "none", LetterDay>;
