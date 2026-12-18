/**
 * The officers' words panel (tools/deck/src/panel.ts; the user's UAT of the first command,
 * 2026-12-17): its size kept within bounds and in the browser, and what a collapsed panel still shows.
 */
import { describe, expect, it } from "vitest";
import { asks, clampPanel, collapsedLines, COLLAPSED_LINES, PANEL_DEFAULT, PANEL_MIN, readPanel, type PanelLine } from "../../tools/deck/src/panel.ts";

const WIN = { w: 1400, h: 860 };

describe("the words panel's size", () => {
  it("starts smaller than it was (420 px wide, 42 % of the height)", () => {
    expect(PANEL_DEFAULT.w).toBeLessThan(420);
    expect(PANEL_DEFAULT.h).toBeLessThan(0.42 * WIN.h);
    expect(PANEL_DEFAULT.collapsed).toBe(false);
  });

  it("is dragged down to a narrow strip a few lines high, and no smaller", () => {
    expect(clampPanel({ w: 10, h: 5, collapsed: false }, WIN)).toEqual({ w: PANEL_MIN.w, h: PANEL_MIN.h, collapsed: false });
    expect(PANEL_MIN.w).toBeLessThanOrEqual(180);
    expect(PANEL_MIN.h).toBeLessThanOrEqual(60);
  });

  it("is kept clear of the slate and the order line however large it is dragged", () => {
    const s = clampPanel({ w: 5000, h: 5000, collapsed: true }, WIN);
    expect(s.w).toBeLessThanOrEqual(WIN.w - 340);
    expect(s.h).toBeLessThanOrEqual(WIN.h - 200);
    expect(s.collapsed).toBe(true);
  });

  it("is read back from what the browser kept, or the default when nothing or rubbish was kept", () => {
    expect(readPanel(JSON.stringify({ w: 250, h: 120, collapsed: true }))).toEqual({ w: 250, h: 120, collapsed: true });
    expect(readPanel(null)).toEqual(PANEL_DEFAULT);
    expect(readPanel("{not json")).toEqual(PANEL_DEFAULT);
    expect(readPanel(JSON.stringify({ w: "wide" }))).toEqual(PANEL_DEFAULT);
  });
});

describe("a collapsed panel", () => {
  const all = (n: number) => Array.from({ length: n }, () => true);
  const said = (kind: string, text: string): PanelLine => ({ kind, text });

  it("shows the newest few lines the filter shows", () => {
    const lines = Array.from({ length: 10 }, (_, i) => said("ship", `line ${i}`));
    expect(collapsedLines(lines, all(10))).toEqual([7, 8, 9].slice(-COLLAPSED_LINES));
    const shown = all(10).map((_, i) => i % 2 === 0);
    expect(collapsedLines(lines, shown)).toEqual([4, 6, 8]);
  });

  it("keeps an officer's question since the captain last spoke until he answers, however much is said after it", () => {
    const lines = [
      said("captain", "> make for number one"),
      said("officer-reply", "Master: Shall I heave to for the cutter, sir?"),
      ...Array.from({ length: 6 }, (_, i) => said("officer", `Lookout: report ${i}.`)),
    ];
    expect(collapsedLines(lines, all(lines.length))).toContain(1);
    const answered = [...lines, said("captain", "> yes")];
    expect(collapsedLines(answered, all(answered.length))).not.toContain(1);
  });

  it("keeps a call for orders (⚑) even when the filter hides it", () => {
    const lines = [said("ship", "⚑ Officer of the watch: Your orders, sir?"), ...Array.from({ length: 5 }, (_, i) => said("ship", `x ${i}`))];
    const shown = all(lines.length).map((_, i) => i !== 0);
    expect(collapsedLines(lines, shown)).toContain(0);
  });

  it("knows a question: an officer's line ending in a question mark, or a call for orders; not the captain's own", () => {
    expect(asks(said("officer", "Mr Ashby (1st Lieut.): Shall we run out the guns, sir?"))).toBe(true);
    expect(asks(said("officer", "Master: Aye aye, sir."))).toBe(false);
    expect(asks(said("ship", "⚑ Answer the master: yes; no; or a new order"))).toBe(true);
    expect(asks(said("captain", "> what are your intentions?"))).toBe(false);
  });
});
