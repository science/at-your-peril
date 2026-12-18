/**
 * The officers' words panel, sized to the captain's liking (the user's UAT of the first command,
 * 2026-12-17: "the real clutter in the view"): its size, dragged smaller down to a narrow strip; its
 * collapse to the newest few lines; and which lines a collapsed panel still shows, so that a question
 * the game asks is never hidden. Pure, so it is unit tested (test/deck/panel.test.ts).
 */

/** The panel's size (px) and whether it is collapsed. */
export interface PanelState { w: number; h: number; collapsed: boolean }

/** Its size at first: smaller than it was (420 by 42 % of the height). */
export const PANEL_DEFAULT: PanelState = { w: 340, h: 220, collapsed: false };
/** The least it may be dragged to: a narrow strip a few lines high. */
export const PANEL_MIN = { w: 160, h: 48 };
/** Lines a collapsed panel shows, besides any question not yet answered. */
export const COLLAPSED_LINES = 3;
/** Below this width the filter bar's words are shortened. */
export const NARROW = 260;

/** A size kept inside the least and the window (leaving room for the slate and the order line). */
export function clampPanel(s: PanelState, win: { w: number; h: number }): PanelState {
  const maxW = Math.max(PANEL_MIN.w, win.w - 340), maxH = Math.max(PANEL_MIN.h, win.h - 200);
  return { w: Math.round(Math.min(maxW, Math.max(PANEL_MIN.w, s.w))), h: Math.round(Math.min(maxH, Math.max(PANEL_MIN.h, s.h))), collapsed: s.collapsed };
}

/** The state kept in the browser, read back; the default for anything missing or broken. */
export function readPanel(stored: string | null): PanelState {
  try {
    const v = JSON.parse(stored ?? "") as Partial<PanelState>;
    return {
      w: typeof v.w === "number" && Number.isFinite(v.w) ? v.w : PANEL_DEFAULT.w,
      h: typeof v.h === "number" && Number.isFinite(v.h) ? v.h : PANEL_DEFAULT.h,
      collapsed: v.collapsed === true,
    };
  } catch { return { ...PANEL_DEFAULT }; }
}

/** A line as the panel holds it: who it is from (the server's kinds) and its words. */
export interface PanelLine { kind: string; text: string }

/** Whether a line asks the captain something: a call for orders (⚑) or an officer's question. */
export function asks(l: PanelLine): boolean {
  if (l.kind === "captain") return false;
  return l.text.includes("⚑") || (l.kind.startsWith("officer") && /\?\s*(\(.*\))?\s*$/.test(l.text));
}

/**
 * The lines a collapsed panel shows (their indices, in order), of those the filter shows (`shown`):
 * the newest `COLLAPSED_LINES`, and every question since the captain last spoke, which stays until he
 * answers it.
 */
export function collapsedLines(lines: readonly PanelLine[], shown: readonly boolean[]): number[] {
  const lastSpoke = lines.map((l) => l.kind === "captain").lastIndexOf(true);
  const keep = new Set<number>();
  const visible = lines.map((_, i) => i).filter((i) => shown[i]);
  for (const i of visible.slice(-COLLAPSED_LINES)) keep.add(i);
  for (let i = lastSpoke + 1; i < lines.length; i++) if (asks(lines[i]!)) keep.add(i);
  return [...keep].sort((a, b) => a - b);
}
