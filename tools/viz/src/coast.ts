/**
 * The god view's coast layer (docs/design/the-coast.md, section 7; CS10): the words beside the tide, the words for a
 * ship aground, and how each of the chart's errors is drawn. Pure, unit tested in test/viz/coast.test.ts; the drawing
 * is in render.ts.
 */
import type { Frame, ShipFrame } from "../../../src/inspect/frame.ts";
import type { ChartError } from "../../../src/inspect/coast-grid.ts";
import { tideText } from "./night.ts";

/** The tide, the stream where our ship is and the true water under her keel, a line each. */
export function coastText(coast: NonNullable<Frame["coast"]>): string[] {
  const lines = [tideText(coast)];
  if (coast.stream) lines.push(`stream sets ${String(Math.round(coast.stream.dir) % 360).padStart(3, "0")}°, ${coast.stream.kn.toFixed(1)} kn`);
  if (coast.underKeel !== undefined) {
    lines.push(coast.underKeel >= 0 ? `${coast.underKeel.toFixed(1)} m under her keel` : `she lacks ${(-coast.underKeel).toFixed(1)} m under her keel`);
  }
  return lines;
}

const ENDS: Record<string, string> = { forefoot: "forward", midships: "amidships", heel: "aft" };

/** A ship on the ground, in a few words: held, and how far short of water, or bilged. */
export function agroundText(a: NonNullable<ShipFrame["aground"]>): string {
  const where = `${ENDS[a.at] ?? a.at} on ${a.bottom}`;
  return a.bilged ? `bilged ${where}` : `aground ${where}, ${a.lacking.toFixed(1)} m short`;
}

/** How one of the chart's errors is drawn: a moved or doubled rock joined to where the chart puts it, and its word. */
export function errorLook(fate: ChartError["fate"]): { join: boolean; label: string } {
  return { join: fate === "moved" || fate === "doubled", label: fate === "left-off" ? "left off" : fate };
}

/** A wrong bottom at a sounding in the god view's words: "chart: fs.sh, truly crs". */
export function bottomErrorText(e: { chart: string; truth: string }): string {
  return `chart: ${e.chart}, truly ${e.truth}`;
}
