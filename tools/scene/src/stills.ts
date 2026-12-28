/**
 * The paintings of a talk (docs/design/the-stills.md): it opens on the room, goes from one staged picture to the next as he speaks, and comes back to the room at the
 * end. Which picture goes with which moment, and how it moves, is pure (test/scene/stills.test.ts, pan.test.ts); album.ts draws them. The stills are staged by
 * ../shots.json, and the rooms by openings.ts. Which are shown with what Sir Edmund says is told in his book (src/exercise/books/flagship.ts).
 */
import { wears, type AshbyLook } from "./ashby.ts";
import type { Move, View } from "./pan.ts";

export const ASHBY_STILLS = ["ashby-close-plain", "ashby-close-glad", "ashby-close-hurt", "ashby-close-abashed", "ashby-close-wary", "ashby-close-amused", "ashby-close-resolved", "ashby-harbour", "ashby-wide", "ashby-room"] as const;
export const CARROW_STILLS = ["carrow-turning", "carrow-close-plain", "carrow-close-no", "carrow-close-dry", "carrow-close-weighing", "carrow-reading", "carrow-chart", "carrow-wide"] as const;

/** The first of these that has not been seen lately; or of all there are, the one longest unseen. Never the one that is up. */
export function fresh(want: readonly string[], had: readonly string[], all: readonly string[]): string {
  const lately = had.slice(-2);
  return want.find((n) => !lately.includes(n)) ?? [...all].filter((n) => !lately.includes(n)).sort((a, b) => had.lastIndexOf(a) - had.lastIndexOf(b))[0]!;
}

/** As `fresh`, but kept to the place where the scene is: another painting of this moment before one of anywhere else; and if there is none, the one that is up stays up. */
export function freshHere(want: readonly string[], had: readonly string[], here: readonly string[]): string {
  const lately = had.slice(-2), up = had.at(-1);
  return want.find((n) => !lately.includes(n)) ?? here.find((n) => !lately.includes(n)) ?? want.find((n) => n !== up) ?? want[0]!;
}

/** What is told of him, before how he looks: the glass he turns, the window, the room. There are no pictures of hands (the user, 2026-12-24). */
const TOLD: readonly (readonly [RegExp, readonly string[]])[] = [
  [/turns the glass|moves his glass|puts the glass|same ring|drinks about/, ["ashby-close-amused", "ashby-close-abashed"]],
  [/Saturday is a good way off|counting the ships/, ["ashby-wide", "ashby-room"]],
  [/on the back of/, ["ashby-room", "ashby-close-abashed"]],
];
const LOOKING: Record<AshbyLook, readonly string[]> = {
  plain: ["ashby-close-plain", "ashby-room"], glad: ["ashby-close-glad", "ashby-close-plain"], abashed: ["ashby-close-abashed", "ashby-room"], hurt: ["ashby-close-hurt", "ashby-harbour"],
  wary: ["ashby-close-wary", "ashby-wide"], amused: ["ashby-close-amused", "ashby-close-plain"], harbour: ["ashby-harbour", "ashby-wide"], resolved: ["ashby-close-resolved", "ashby-close-plain"],
};
export function ashbyStill(lines: readonly string[], had: readonly string[]): string {
  const told = [...lines].reverse().map((l) => TOLD.find(([says]) => says.test(l))?.[1]).find(Boolean);
  return fresh([...(told ?? []), ...LOOKING[wears(lines)]], had, ASHBY_STILLS);
}

/** The rooms themselves, painted wider than a screen and at twice the size: the inn with him in it, and as he leaves it by each of the ways it may end; the cabin, and with the orders on the table. */
export const ASHBY_ROOMS = ["ashby-inn", "inn-flag", "inn-hurt", "inn-stay", "inn-step", "inn-hurt-dusk", "inn-step-dusk"] as const;
type Table = "step" | "stay" | "flag" | "hurt";
/**
 * The room when he has gone, by how the talk ended: painted as it is told, and after; null after, when what they do in the harbour is watched from the window instead; and how the
 * table is rendered. The career's talk (exercise/inn-words.ts) is by daylight, and the flagship does nothing after it to be watched for. It ends in ways that have no painting of
 * their own: if he slipped away it has the room with his wine not finished and his gloves left, and the same by dusk; and else the room with nothing of his in it, which has no dusk.
 */
export function roomLeft(end: Table | "cool" | "slips" | "parts", career: boolean): { painting: string; after: string | null; table: Table } {
  if (career || end === "cool" || end === "slips" || end === "parts") return end === "slips" || end === "hurt" ? { painting: "inn-hurt", after: "inn-hurt-dusk", table: "hurt" } : { painting: "inn-flag", after: "inn-flag", table: "flag" };
  return { painting: `inn-${end}`, after: end === "flag" || end === "stay" ? null : `inn-${end}-dusk`, table: end };
}
export const CARROW_ROOMS = ["carrow-cabin", "carrow-orders"] as const;

const pan = (from: readonly [number, number, number], to: readonly [number, number, number], seconds = 28): Move => ({ from: { x: from[0], y: from[1], z: from[2] }, to: { x: to[0], y: to[1], z: to[2] }, seconds });
const left = pan([0.52, 0.68, 1.55], [0.38, 0.56, 1.12], 30);
const dusk = pan([0.30, 0.70, 1.6], [0.40, 0.56, 1.14], 32);
/** How each is looked at while the player leaves it alone (pan.ts): along it, or in, or back and toward a corner. Each begins or ends on his face. */
export const MOVES: Record<string, Move> = {
  "ashby-inn": pan([0.31, 0.44, 1.5], [0.41, 0.58, 1.18], 36), "inn-flag": left, "inn-hurt": left, "inn-stay": left, "inn-step": left, "inn-hurt-dusk": dusk, "inn-step-dusk": dusk,
  "carrow-cabin": pan([0.37, 0.41, 1.65], [0.42, 0.56, 1.12], 40), "carrow-orders": pan([0.38, 0.82, 2.3], [0.40, 0.76, 1.9], 26),
  "ashby-close-plain": pan([0.46, 0.50, 1.24], [0.32, 0.45, 1.24]), "ashby-close-hurt": pan([0.42, 0.52, 1.08], [0.33, 0.42, 1.34]), "ashby-close-abashed": pan([0.34, 0.43, 1.42], [0.45, 0.56, 1.10]),
  "ashby-close-amused": pan([0.33, 0.60, 1.30], [0.35, 0.42, 1.24]), "ashby-close-resolved": pan([0.42, 0.54, 1.08], [0.35, 0.48, 1.34]), "ashby-close-glad": pan([0.35, 0.40, 1.40], [0.43, 0.46, 1.12]),
  "ashby-close-wary": pan([0.50, 0.50, 1.26], [0.32, 0.50, 1.22]), "ashby-harbour": pan([0.42, 0.44, 1.34], [0.30, 0.42, 1.24]), "ashby-wide": pan([0.32, 0.42, 1.45], [0.47, 0.60, 1.32], 28), "ashby-room": pan([0.37, 0.62, 1.42], [0.45, 0.52, 1.10], 32),
  "carrow-turning": pan([0.32, 0.38, 1.40], [0.43, 0.48, 1.10]), "carrow-close-plain": pan([0.48, 0.52, 1.24], [0.33, 0.50, 1.24]), "carrow-close-no": pan([0.42, 0.50, 1.08], [0.35, 0.56, 1.36]), "carrow-close-dry": pan([0.36, 0.52, 1.42], [0.47, 0.46, 1.10]),
  // The letter's (letter/memories.ts): each is up for some seconds only, and so goes a little quicker.
  "mem-daybreak": pan([0.28, 0.52, 1.32], [0.42, 0.46, 1.10], 24), "mem-closing": pan([0.30, 0.60, 1.40], [0.44, 0.50, 1.12], 29), "mem-raked": pan([0.40, 0.50, 1.10], [0.30, 0.58, 1.38], 20), "mem-struck": pan([0.32, 0.62, 1.36], [0.48, 0.42, 1.30], 24),
  "mem-captain": pan([0.35, 0.33, 1.62], [0.38, 0.48, 1.06], 37), "mem-ashby-gun": pan([0.42, 0.50, 1.10], [0.36, 0.42, 1.42], 22), "mem-master": pan([0.30, 0.50, 1.36], [0.42, 0.42, 1.20], 22), "mem-lisle-boat": pan([0.28, 0.62, 1.42], [0.42, 0.50, 1.12], 31),
  "mem-lisle-guns": pan([0.38, 0.62, 1.34], [0.44, 0.44, 1.18], 22), "mem-gun-crew": pan([0.30, 0.56, 1.34], [0.46, 0.60, 1.24], 20), "mem-company": pan([0.32, 0.66, 1.56], [0.42, 0.50, 1.08], 39), "mem-away": pan([0.32, 0.62, 1.30], [0.48, 0.46, 1.20], 28),
  "mem-unboarded": pan([0.34, 0.50, 1.12], [0.44, 0.44, 1.40], 26), "mem-retaken": pan([0.40, 0.44, 1.42], [0.42, 0.52, 1.10], 24), "mem-ran": pan([0.32, 0.56, 1.26], [0.46, 0.46, 1.30], 24), "mem-colours": pan([0.38, 0.66, 1.26], [0.40, 0.42, 1.30], 24),
  "mem-coombe": pan([0.34, 0.62, 1.30], [0.44, 0.44, 1.16], 24), "mem-tilley": pan([0.34, 0.60, 1.40], [0.36, 0.48, 1.12], 24),
  "mem-log": pan([0.40, 0.52, 1.10], [0.36, 0.48, 1.40], 26), "mem-surgeon": pan([0.36, 0.48, 1.40], [0.44, 0.52, 1.10], 26), "mem-dead": pan([0.30, 0.56, 1.30], [0.46, 0.52, 1.14], 30), "mem-empty": pan([0.46, 0.56, 1.30], [0.34, 0.52, 1.22], 28),
  "mem-quiet": pan([0.40, 0.50, 1.40], [0.44, 0.48, 1.10], 30), "mem-command": pan([0.36, 0.60, 1.40], [0.40, 0.44, 1.16], 26), "mem-yard": pan([0.36, 0.60, 1.40], [0.42, 0.48, 1.12], 26), "mem-families": pan([0.32, 0.58, 1.36], [0.46, 0.48, 1.14], 28),
  // His own cabin: down from the beams to the table by evening, and across to the letter by morning.
  ...Object.fromEntries(["hole", "whole"].flatMap((h) => [...["colours", "none"].flatMap((c) => ["lit", "cold"].map((l) => [`cabin-${h}-${c}-${l}`, pan([0.36, 0.40, 1.36], [0.44, 0.56, 1.08], 34)])), [`cabin-morning-${h}`, pan([0.34, 0.42, 1.10], [0.50, 0.66, 1.42], 30)]])),
  "letter-fold": pan([0.44, 0.44, 1.10], [0.47, 0.52, 1.34], 26), "letter-wax": pan([0.52, 0.54, 1.34], [0.46, 0.50, 1.50], 26), "letter-seal": pan([0.46, 0.50, 1.50], [0.46, 0.46, 1.20], 26), "letter-cover": pan([0.42, 0.44, 1.16], [0.47, 0.50, 1.46], 28),
  "carrow-close-weighing": pan([0.33, 0.62, 1.30], [0.35, 0.48, 1.26]), "carrow-reading": pan([0.50, 0.44, 1.18], [0.31, 0.50, 1.36]), "carrow-chart": pan([0.35, 0.50, 1.40], [0.46, 0.45, 1.10]), "carrow-wide": pan([0.34, 0.66, 1.42], [0.43, 0.55, 1.10], 32),
};
/** Where the landlord's glass lies in the stills that show it, for the player who points at it: left, top, right, bottom. In the room itself the room's own list of things is used. */
const GLASS: Record<string, readonly [number, number, number, number]> = { "ashby-wide": [0.13, 0.73, 0.36, 0.81], "ashby-room": [0, 0.86, 0.07, 0.95] };
export const glassAt = (still: string, p: { x: number; y: number }): boolean => { const g = GLASS[still]; return !!g && p.x > g[0] && p.x < g[2] && p.y > g[1] && p.y < g[3]; };
/** Mr Ashby in the painting of the inn, who hides what is behind him: his head and his shoulders. */
export const isHim = (p: { x: number; y: number }): boolean => Math.hypot((p.x - 0.522) / 0.040, (p.y - 0.52) / 0.095) < 1 || (p.y > 0.60 && p.x > 0.465 && p.x < 0.63);

/** Sheets that are written on (letter/paper.ts): held still, to be read, with so much of the painting in the window: left, top, right, bottom. */
export const HELD: Record<string, readonly [number, number, number, number]> = Object.fromEntries(["letter-paper", "letter-answer-hole", "letter-answer-whole"].map((n) => [n, [0.285, 0.155, 0.725, 0.985]]));
