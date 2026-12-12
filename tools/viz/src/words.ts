/**
 * What the god view writes beside another vessel (T29): her name, the colours she flies, what she takes
 * us for, a prize's orders and her guns holding, as one block of lines, so that the blocks of ships in
 * close action can be laid out clear of each other (src/core/labels.ts). Pure: tested in test/viz.
 */
import type { ShipFrame } from "../../../src/inspect/frame.ts";

type Words = Pick<ShipFrame, "name" | "colours" | "nation" | "convoy" | "prize" | "holding">;

/**
 * The colours she flies, empty when she shows none. False when they are not her nation's, unless she is
 * a prize of ours: a taken ship wears her captor's colours over her own, and they are true.
 */
export function coloursText(f: Partial<Pick<ShipFrame, "colours" | "nation" | "prize">>): string {
  if (!f.colours) return "";
  const own = (f.nation ?? "british") === f.colours || (!!f.prize && f.colours === "british");
  return `${f.colours === "french" ? "French" : "British"} colours${own ? "" : " (false)"}`;
}

export const COLOURS_COLOR: Record<string, number> = { french: 0x7aa7ff, british: 0xff7a7a };
const NAME = 0xc9d6de, FRIEND = 0x9ec5a8, ENEMY = 0xe07a5f, HOLD = 0xe0b04f;

/** Her lines, each with its colour: her name first. */
export function vesselLines(f: Partial<Words> & { name: string }): { text: string; color: number }[] {
  const lines = [{ text: f.name, color: NAME }];
  const flies = coloursText(f);
  if (flies) lines.push({ text: flies, color: COLOURS_COLOR[f.colours!] ?? NAME });
  // The first command: what she takes us for, and what she is doing.
  if (f.convoy) {
    const c = f.convoy;
    const sure = c.master && c.sure !== undefined ? ` (${c.master} master, ${Math.round(c.sure * 100)}% sure we're French)` : "";
    const doing = [c.doing ?? c.state, c.signal].filter(Boolean).join("; ");
    lines.push({ text: `takes us for ${c.believes === "friend" ? "a friend" : "an enemy"}${sure}${doing ? `; ${doing}` : ""}`, color: c.believes === "enemy" ? ENEMY : FRIEND });
  }
  // A prize of ours: her prize master's orders (signalling-prizes.md).
  if (f.prize) lines.push({ text: f.prize.doing, color: FRIEND });
  // Her guns holding for a friend in the line (the-convoy-and-the-summons.md, 7).
  if (f.holding) lines.push({ text: `guns holding: ${f.holding.name} in the line`, color: HOLD });
  return lines;
}
