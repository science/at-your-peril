/**
 * A class's ground tackle: its anchors and their cables (docs/design/anchoring.md, M2; the figures and
 * their grounds in docs/references/anchors.md, sections 1 and 5).
 *
 * Steel's table of 1794 (vol. 1, p. 81) gives the Navy's anchors by tonnage: 20 cwt for a ship of 300
 * tons, 25 for one of 400, so about 6½ cwt for every hundred tons; the stream about 0.31 and the kedge
 * about 0.15 of a heavy anchor. A sloop's cables are 13½ inches, the Navy's 100 fathoms long, two spliced
 * on each bower and one on the sheet; the stream's cablet 8 inches and 120 fathoms; the kedge's hawser 5½
 * inches (an INFERENCE) and 120 fathoms. Other sizes go by the square root of the anchor's weight, so
 * that a cable's strength (as its girth squared) keeps step with what its anchor holds (ESTIMATE).
 */

/** A hundredweight (112 lb), kg. */
export const CWT = 50.8023;
/** A fathom, m. */
export const FATHOM = 1.8288;
/** A long ton's weight, N. */
const TON_F = 1016.05 * 9.80665;

export type AnchorId = "best-bower" | "small-bower" | "sheet" | "stream" | "kedge";

/** One anchor and the cable that goes with it. */
export interface AnchorSpec {
  id: AnchorId;
  /** kg. */
  weight: number;
  /** The cable: its girth (inches) and length (m), all its spliced lengths together. */
  cable: { circ: number; length: number };
}

export interface GroundTackle {
  anchors: readonly AnchorSpec[];
}

/**
 * A new hemp cable's breaking strength (N) by its girth in inches: the girth squared over six, in tons.
 * Boyd's rule (1860, p. 150) is over five, "only to the very best cordage"; over six gives a 13½-inch cable
 * about 30 tons, inside the research note's 28 to 36 (ESTIMATE).
 */
export function cableStrength(circ: number): number {
  return ((circ * circ) / 6) * TON_F;
}

const half = (inches: number): number => Math.round(inches * 2) / 2;

/**
 * The ground tackle of a ship of `tons` burthen by Steel's table (ESTIMATES where it runs out). Three heavy
 * anchors of 6½ cwt for every hundred tons (best and small bower, sheet), no spare (anchoring.md, "Decided
 * here" 1). From 300 tons a stream and a kedge, and two cables spliced on each bower; from 100 tons a kedge
 * and no stream; under 100 tons (a coaster) two bowers and a kedge.
 */
export function steelTackle(tons: number): GroundTackle {
  const heavy = (6.5 * tons) / 100;
  const cable = (cwt: number, base: number, per: number, n: number) => ({ circ: half(base * Math.sqrt(cwt / per)), length: n * 100 * FATHOM });
  const bowers = tons >= 300 ? 2 : 1;
  const anchors: AnchorSpec[] = [
    { id: "best-bower", weight: heavy * CWT, cable: cable(heavy, 13.5, 24, bowers) },
    { id: "small-bower", weight: heavy * CWT, cable: cable(heavy, 13.5, 24, bowers) },
  ];
  if (tons >= 100) anchors.push({ id: "sheet", weight: heavy * CWT, cable: cable(heavy, 13.5, 24, 1) });
  if (tons >= 300) {
    const stream = heavy * (7.5 / 24);
    anchors.push({ id: "stream", weight: stream * CWT, cable: cable(stream, 8, 7.5, 1.2) });
  }
  const kedge = heavy * (3.5 / 24);
  anchors.push({ id: "kedge", weight: kedge * CWT, cable: cable(kedge, 5.5, 3.5, 1.2) });
  return { anchors };
}

/** An anchor's name in the officers' words: "the best bower", "the stream anchor", "the kedge". */
export function anchorName(id: AnchorId): string {
  return id === "stream" ? "the stream anchor" : id === "sheet" ? "the sheet anchor" : `the ${id.replace("-", " ")}`;
}
