/**
 * The chart page's geometry (docs/design/the-chart-table.md, model 7, CT7): the pure parts of
 * drawing the sheet, unit tested here; the drawing itself is tried in the browser test.
 */
import { describe, expect, it } from "vitest";
import { accountWords, setWords, timeWords, doubtCircle, GRAIN, isClick, openAfter, pencilGrain, pressAction, rosePanel, seedOf, WEIGHTS } from "../../tools/deck/src/chart.ts";
import { type LabelBox, bearingWordsAt, withPlace, alongBearing, carryView, foldTimes, positionOrder, placeLabel, castFigure, castLabels, castsWritten, struckSoundings, notesWritten, pilotWordsAt, trackLegs, distanceWords, fromLocal, printedLines, hit, nearest, legOf, legOrder, readout, wordsOnLeg, fit, fromScreen, gridLines, gridStep, latLabel, local, lonLabel, panBy, regionMiles, scaleBar, toScreen, zoomAt } from "../../tools/deck/src/chart.ts";

const sheet = { south: 50.2, north: 50.3, west: -4.2, east: -4.0 };

describe("the time to the end of a line (the user, 2026-12-28)", () => {
  it("is at the way she has on her now, which it names", () => {
    expect(timeWords(1.5, { kn: 4.5 })).toBe("20 minutes at her speed now, 4.5 knots");
    expect(timeWords(6, { kn: 4 })).toBe("1 h 30 min at her speed now, 4 knots");
    expect(timeWords(1, { kn: 4, last: "15:03" })).toBe("15 minutes at her speed now, 4 knots, the log at 15:03");
  });
  it("is not given with no way on her", () => {
    expect(timeWords(1.5, { kn: 0 })).toBe("No way on her now (0 knots): no time to give");
    expect(timeWords(1.5, null)).toMatch(/not known/);
  });
  it("leaves out the set, which is named beside it", () => {
    expect(setWords({ toward: 90, kn: 0.75 })).toBe("Set, not allowed for: about ¾ knot to the E");
    expect(setWords({ toward: 90, kn: 1.5 })).toBe("Set, not allowed for: about 1½ knots to the E");
    expect(setWords(undefined)).toBe("Set, not allowed for: none known");
  });
});

describe("the chart's geometry", () => {
  it("writes her place by account with its time and how far out he may be", () => {
    expect(accountWords({ when: "15:12", doubt: 190 })).toBe("15:12 by reckoning, within a cable or two");
  });

  it("measures the sheet in miles from its middle: a minute of latitude is a mile, a minute of longitude shorter", () => {
    expect(local(sheet, { lat: 50.25, lon: -4.1 })).toEqual({ e: 0, n: 0 });
    expect(local(sheet, { lat: 50.25 + 1 / 60, lon: -4.1 }).n).toBeCloseTo(1, 9);
    expect(local(sheet, { lat: 50.25, lon: -4.1 + 1 / 60 }).e).toBeCloseTo(Math.cos((50.25 * Math.PI) / 180), 9);
    const back = fromLocal(sheet, local(sheet, { lat: 50.27, lon: -4.05 }));
    expect(back.lat).toBeCloseTo(50.27, 9); expect(back.lon).toBeCloseTo(-4.05, 9);
  });

  it("fits the whole sheet on the canvas, and screen and sheet convert both ways", () => {
    const v = fit(sheet, 800, 600);
    for (const [lat, lon] of [[sheet.south, sheet.west], [sheet.north, sheet.east]] as const) {
      const p = toScreen(v, 800, 600, local(sheet, { lat, lon }));
      expect(p.px).toBeGreaterThanOrEqual(0); expect(p.px).toBeLessThanOrEqual(800);
      expect(p.py).toBeGreaterThanOrEqual(0); expect(p.py).toBeLessThanOrEqual(600);
    }
    const q = fromScreen(v, 800, 600, toScreen(v, 800, 600, { e: 1.5, n: -2 }));
    expect(q.e).toBeCloseTo(1.5, 9); expect(q.n).toBeCloseTo(-2, 9);
    // North is up.
    expect(toScreen(v, 800, 600, { e: 0, n: 1 }).py).toBeLessThan(toScreen(v, 800, 600, { e: 0, n: 0 }).py);
  });

  it("keeps the orders panel's strip clear when it fits the sheet", () => {
    const v = fit(sheet, 1400, 860, 40, 370);
    const sw = toScreen(v, 1400, 860, local(sheet, { lat: sheet.south, lon: sheet.west }));
    const ne = toScreen(v, 1400, 860, local(sheet, { lat: sheet.north, lon: sheet.east }));
    expect(sw.px).toBeGreaterThanOrEqual(370 + 40 - 1e-6);
    expect(ne.px).toBeLessThanOrEqual(1400 - 40 + 1e-6);
  });

  it("lays the sheet against the orders panel, and what room is over is at the right, where the officers' words are", () => {
    const v = fit(sheet, 2000, 860, 40, 370), west = toScreen(v, 2000, 860, local(sheet, { lat: sheet.south, lon: sheet.west })).px;
    expect(west).toBeCloseTo(370 + 40, 6);
    // With no panel it lies in the middle.
    const m = fit(sheet, 2000, 860, 40);
    expect(toScreen(m, 2000, 860, { e: 0, n: 0 }).px).toBeCloseTo(1000, 6);
  });

  it("writes a leg's words clear of those already written: further in along the leg, where three lines meet at the entry", () => {
    const out = { x: 0, y: -1 }, first = wordsOnLeg({ px: 100, py: 100 }, out, 20, 200, 60, 11, []);
    expect(first).toMatchObject({ x: 100, y: 74 });
    const second = wordsOnLeg({ px: 104, py: 100 }, out, 20, 200, 60, 11, [first.box]);
    expect(second.box.y1).toBeLessThanOrEqual(first.box.y0);
    expect(second.y).toBeGreaterThan(74 - 30);
    // Nowhere clear: where it would have stood.
    expect(wordsOnLeg({ px: 100, py: 100 }, out, 20, 200, 60, 11, [{ x0: 0, y0: -999, x1: 300, y1: 999 }])).toMatchObject({ x: 100, y: 74 });
  });

  it("zooms about the pointer: the point under it stays under it; dragging pans", () => {
    const v = fit(sheet, 800, 600), under = fromScreen(v, 800, 600, { px: 200, py: 150 });
    const z = zoomAt(v, 800, 600, 2, 200, 150);
    expect(z.pxPerMile).toBeCloseTo(v.pxPerMile * 2, 9);
    const p = toScreen(z, 800, 600, under);
    expect(p.px).toBeCloseTo(200, 6); expect(p.py).toBeCloseTo(150, 6);
    const moved = panBy(v, 50, -20), a = toScreen(moved, 800, 600, under), b = toScreen(v, 800, 600, under);
    expect(a.px - b.px).toBeCloseTo(50, 6); expect(a.py - b.py).toBeCloseTo(-20, 6);
  });

  it("draws the grid at a step that keeps its lines apart, on whole minutes", () => {
    expect(gridStep(200)).toBe(0.5);
    expect(gridStep(80)).toBe(1);
    expect(gridStep(10)).toBe(10);
    const g = gridLines(sheet, 1);
    expect(g.lats[0]).toBeCloseTo(50.2, 9);
    expect(g.lats).toHaveLength(7);
    expect(g.lons).toHaveLength(13);
    expect(latLabel(50.2)).toBe("50°12′N");
    expect(lonLabel(-4.25)).toBe("4°15′W");
    expect(latLabel(49 + 58.5 / 60)).toBe("49°58½′N");
  });

  it("chooses a scale of miles between 80 and 200 pixels long", () => {
    for (const ppm of [40, 100, 300, 900, 3000]) {
      const s = scaleBar(ppm);
      expect(s.px).toBeGreaterThanOrEqual(80); expect(s.px).toBeLessThanOrEqual(200);
      expect(s.px).toBeCloseTo(s.miles * ppm, 6);
    }
    expect(scaleBar(100).label).toBe("1 mile");
    expect(scaleBar(300).label).toBe("½ mile");
    expect(scaleBar(900).label).toBe("1 cable");
  });

  it("a region of doubt that grows with the time since she was seen; a bearing line's far end", () => {
    expect(regionMiles(3000, 600, null)).toBeGreaterThan(regionMiles(3000, 60, null));
    expect(regionMiles(3000, 600, 6)).toBeLessThan(regionMiles(3000, 600, null));
    const far = alongBearing({ lat: 50.25, lon: -4.1 }, 90, 2);
    expect(local(sheet, far).e).toBeCloseTo(2, 3);
    expect(local(sheet, far).n).toBeCloseTo(0, 3);
  });
});

describe("the rule and the pencil (the-chart-table.md, model 7, CT8)", () => {
  it("measures a leg: its bearing by the compass and its distance", () => {
    const leg = legOf({ e: 0, n: 0 }, { e: 1, n: 1 });
    expect(leg.bearing).toBeCloseTo(45, 9);
    expect(leg.miles).toBeCloseTo(Math.SQRT2, 9);
    expect(readout(leg)).toBe("NE, 045°, 1.4 miles");
    expect(readout(legOf({ e: 0, n: 0 }, { e: 0, n: -0.62 }))).toBe("S, 180°, 6 cables");
  });

  it("says a distance as the officers do: cables under a mile, miles to the tenth beyond", () => {
    expect(distanceWords(0.04)).toBe("1 cable");
    expect(distanceWords(0.55)).toBe("6 cables");
    expect(distanceWords(1)).toBe("1 mile");
    expect(distanceWords(2.34)).toBe("2.3 miles");
  });

  it("offers the order a leg from her plotted position stands for: a course and distance, or a mark to make for", () => {
    const leg = legOf({ e: 0, n: 0 }, { e: 1, n: 1 });
    expect(legOrder(leg, null)).toBe("set a course NE 1.4 miles");
    expect(legOrder(leg, "No. 2 buoy")).toBe("make for No. 2 buoy");
  });

  it("finds the nearest thing under the pointer, within a few pixels", () => {
    const pts = [{ px: 10, py: 10 }, { px: 100, py: 100 }, { px: 104, py: 100 }];
    expect(hit(pts, { px: 103, py: 101 })).toBe(2);
    expect(hit(pts, { px: 50, py: 50 })).toBe(-1);
  });
});

describe("the coast on the chart (the-coast.md, section 6; CS9)", () => {
  it("draws the printed graticule where the sheet's error puts it: each line labelled as printed, lying off the true", () => {
    const g = { dLat: 0.004, dLon: -0.011 };
    const lines = printedLines(sheet, 1, g);
    // A printed latitude L reads a true latitude L - dLat, so the line labelled L lies at L - dLat.
    for (const l of lines.lats) expect(l.at).toBeCloseTo(l.label - g.dLat, 9);
    for (const l of lines.lons) expect(l.at).toBeCloseTo(l.label - g.dLon, 9);
    // Every label is a whole minute, and every line falls on the sheet.
    for (const l of [...lines.lats, ...lines.lons]) expect(Math.abs(l.label * 60 - Math.round(l.label * 60))).toBeLessThan(1e-9);
    for (const l of lines.lats) { expect(l.at).toBeGreaterThanOrEqual(sheet.south); expect(l.at).toBeLessThanOrEqual(sheet.north); }
    for (const l of lines.lons) { expect(l.at).toBeGreaterThanOrEqual(sheet.west); expect(l.at).toBeLessThanOrEqual(sheet.east); }
    // With no error the printed lines are the true ones.
    expect(printedLines(sheet, 1, { dLat: 0, dLon: 0 }).lats.map((l) => l.at)).toEqual(gridLines(sheet, 1).lats);
  });

  it("pencils a cast's depth as the master writes it: whole fathoms and the quarter, or no bottom", () => {
    expect(castFigure(5)).toBe("5");
    expect(castFigure(4.25)).toBe("4¼");
    expect(castFigure(4.5)).toBe("4½");
    expect(castFigure(4.75)).toBe("4¾");
    expect(castFigure(0.5)).toBe("½");
    expect(castFigure(null)).toBe("no bottom");
  });
});

describe("the eraser's reach (the user's UAT, 2026-12-18): marks, their lines and their words", () => {
  const targets = [
    { id: "a", px: 100, py: 100, segs: [[100, 100, 300, 100]] as [number, number, number, number][] },
    { id: "b", px: 400, py: 400, box: { x0: 410, y0: 380, x1: 480, y1: 396 } },
  ];
  it("takes a line by its middle, within the margin", () => {
    expect(nearest(targets, { px: 200, py: 108 }, 12)?.id).toBe("a");
    expect(nearest(targets, { px: 200, py: 115 }, 12)).toBeNull();
  });
  it("takes the words written beside a mark", () => {
    expect(nearest(targets, { px: 450, py: 390 }, 12)?.id).toBe("b");
  });
  it("takes a mark by its own point before a line that starts there (a track's segment begins at the earlier position)", () => {
    const track = [{ id: "1", px: 100, py: 100 }, { id: "2", px: 300, py: 100, segs: [[100, 100, 300, 100]] as [number, number, number, number][] }];
    expect(nearest(track, { px: 100, py: 100 }, 12)?.id).toBe("1");
    expect(nearest(track, { px: 200, py: 100 }, 12)?.id).toBe("2");
  });
  it("takes the nearest when two are within the margin", () => {
    const two = [...targets, { id: "c", px: 200, py: 104 }];
    expect(nearest(two, { px: 200, py: 103 }, 12)?.id).toBe("c");
  });
});

describe("the casts pencilled with their bottom (CB3; ce's finding, 2026-12-18)", () => {
  it("writes the depth and the bottom's letter, \"9 s\"; the depth alone where the arming made none out", () => {
    expect(castLabels([{ fathoms: 9, bottom: "s" }, { fathoms: 7.5, bottom: "sh" }, { fathoms: 6, bottom: null }])).toEqual(["9 s", "7½ sh", "6"]);
  });
  it("writes 'no bottom' once, on the first cast after one with bottom, and leaves the rest bare dots", () => {
    expect(castLabels([{ fathoms: null }, { fathoms: null }, { fathoms: 12, bottom: "s" }, { fathoms: null }, { fathoms: null }]))
      .toEqual(["no bottom", null, "12 s", "no bottom", null]);
  });

  // The pickup at the chart (2026-12-18): hove to for the deep-sea lead, its "24 m" lay under the "no bottom" of the
  // hand lead's casts after it, and the later words won: the one depth found was not on the chart.
  it("where words would crowd, keeps a depth over 'no bottom', and among either the later", () => {
    const casts = [{ fathoms: null }, { fathoms: 24, bottom: "m" }, { fathoms: null }, { fathoms: null }];
    const at = [{ px: 0, py: 0 }, { px: 100, py: 100 }, { px: 104, py: 102 }, { px: 105, py: 103 }];
    expect(castsWritten(casts, at)).toEqual(["no bottom", "24 m", null, null]);
    const two = [{ fathoms: 9, bottom: "s" }, { fathoms: 8, bottom: "s" }];
    expect(castsWritten(two, [{ px: 0, py: 0 }, { px: 3, py: 3 }])).toEqual([null, "8 s"]);
    expect(castsWritten(two, [{ px: 0, py: 0 }, { px: 40, py: 3 }])).toEqual(["9 s", "8 s"]);
  });
});

describe("her track begun again at a fix (J6's UAT, 2026-12-18)", () => {
  const p = (id: string, t: number, x: number, from?: { x: number }) => ({ id, t, x, ...(from ? { from } : {}) });
  it("runs through her positions in the order plotted, each segment the later position's", () => {
    const { legs, ends } = trackLegs([p("2", 20, 2), p("1", 10, 1), p("3", 30, 3)]);
    expect(legs.map((l) => [l.id, (l.a as { x: number }).x, (l.b as { x: number }).x])).toEqual([["2", 1, 2], ["3", 2, 3]]);
    expect(ends).toEqual([]);
  });
  it("ends the leg before a fix that moved her at the reckoning's end, crossed, and draws no leg to the fix", () => {
    const { legs, ends } = trackLegs([p("1", 10, 1), p("2", 20, 9, { x: 2 }), p("3", 30, 10)]);
    expect(legs.map((l) => [l.id, l.a.x, l.b.x])).toEqual([["2", 1, 2], ["3", 9, 10]]);
    expect(ends).toEqual([{ x: 2 }]);
  });
});

describe("the view kept when the sheet grows (75's play of the anchorage, 2026-12-18)", () => {
  it("every point stays where it was on the screen, at the same scale", () => {
    const small = { south: 48.6, north: 48.7, west: -2.6, east: -2.4 }, grown = { south: 48.5, north: 48.75, west: -2.7, east: -2.3 };
    const v = { e: 1.5, n: -0.8, pxPerMile: 140 }, kept = carryView(small, grown, v);
    expect(kept.pxPerMile).toBe(140);
    for (const p of [{ lat: 48.65, lon: -2.5 }, { lat: 48.61, lon: -2.45 }]) {
      const a = toScreen(v, 800, 600, local(small, p)), b = toScreen(kept, 800, 600, local(grown, p));
      // Within half a pixel: the sheet's projection takes the cosine of its own middle latitude, a hair different.
      expect(b.px).toBeCloseTo(a.px, 0);
      expect(b.py).toBeCloseTo(a.py, 0);
    }
  });
});

describe("the words of a bearing", () => {
  const up = { x: 0, y: -1 }, words = (placed: LabelBox[]) => bearingWordsAt({ px: 100, py: 500 }, up, 160, 400, 60, 12, placed);
  it("stand on its line, a little way out from her", () => expect(words([])).toMatchObject({ x: 106, y: 334 }));
  it("go further along it where something is written already", () => {
    const l = words([{ x0: 90, y0: 310, x1: 200, y1: 345 }]);
    expect(l.x).toBe(106); expect(l.y).toBeLessThan(310); expect(l.y).toBeGreaterThan(270);
  });
});

describe("the chart laid before him again (a play of the pilot's channel from the page, 2026-12-28)", () => {
  const view = { e: 0, n: 0, pxPerMile: 100 }, clear = { left: 370, top: 90, right: 40, bottom: 60 };
  it("is moved, at the same scale, till her place is in the clear of it", () => {
    const up = withPlace(view, 1400, 800, { e: 0, n: 5 }, clear), p = toScreen(up, 1400, 800, { e: 0, n: 5 });
    expect(up.pxPerMile).toBe(100); expect(up.e).toBe(0); expect(p.py).toBeCloseTo(90, 5);
    expect(toScreen(withPlace(view, 1400, 800, { e: -6, n: -9 }, clear), 1400, 800, { e: -6, n: -9 })).toEqual({ px: 370, py: 740 });
  });
  it("stays where he left it with her place in sight", () => expect(withPlace(view, 1400, 800, { e: 1, n: 1 }, clear)).toBe(view));
});

describe("printed names kept apart (J6's UAT: the raid's places at the cape written over one another)", () => {
  it("writes above right of the dot, else the first of below right, above left and below left that is clear", () => {
    const first = placeLabel({ px: 100, py: 100 }, 80, 11, []);
    expect([first.x, first.y]).toEqual([109, 94]);
    const second = placeLabel({ px: 104, py: 102 }, 80, 11, [first.box]);
    expect(second.y).toBeGreaterThan(first.y);
    const third = placeLabel({ px: 102, py: 101 }, 80, 11, [first.box, second.box]);
    expect(third.x).toBeLessThan(102);
    expect([first, second, third].some((l) => l.leader)).toBe(false);
  });

  // The raid by night at the chart (2026-12-18): five places within a mile at the cape; with the four places beside a
  // dot taken, the name was written over the others, and it was not plain which dot was the cove.
  it("with every place beside its dot taken, sets the name further off, clear of the others, with a leader to its dot", () => {
    const dot = { px: 100, py: 100 };
    const blockers = [{ x0: 0, y0: 80, x1: 220, y1: 125 }]; // everything within a line or so of the dot, either side
    const l = placeLabel(dot, 80, 11, blockers);
    const clear = (b: typeof l.box) => !blockers.some((p) => b.x0 < p.x1 && p.x0 < b.x1 && b.y0 < p.y1 && p.y0 < b.y1);
    expect(clear(l.box)).toBe(true);
    expect(l.leader).toBe(true);
    expect(Math.hypot((l.box.x0 + l.box.x1) / 2 - dot.px, (l.box.y0 + l.box.y1) / 2 - dot.py)).toBeLessThan(120);
  });

  it("on the sheet of the whole bay, tries the side asked for first, and never runs off the sheet (T227)", () => {
    const within = { x0: 0, y0: 0, x1: 200, y1: 200 };
    expect(placeLabel({ px: 100, py: 100 }, 80, 11, [], { first: ["below-left"], within }).box).toMatchObject({ x1: 91 });
    const edge = placeLabel({ px: 180, py: 100 }, 80, 11, [], { within });
    expect(edge.box.x1).toBeLessThanOrEqual(200);
    expect(edge.x).toBeLessThan(100);
  });
});


// The night playthrough (2026-12-18): riding to her anchor, the reckoning's 18:00 and 20:00 were written over one
// another as "18:2000:00". Times whose positions fall on one spot fold into one label, from the first to the last.
describe("the pencil's times folded where her positions bunch", () => {
  const at = (id: string, t: number, when: string, px: number, py: number) => ({ id, t, when, px, py });

  it("keeps one time to each position that stands apart", () => {
    const groups = foldTimes([at("a", 0, "16:30", 100, 100), at("b", 1800, "17:00", 200, 160)]);
    expect(groups.map((g) => g.text)).toEqual(["16:30", "17:00"]);
    expect(groups.map((g) => g.ids)).toEqual([["a"], ["b"]]);
  });

  it("folds the positions on one spot into one label, the first time to the last, written at the first", () => {
    const groups = foldTimes([at("c", 3600, "18:00", 300, 300), at("b", 1800, "17:30", 100, 100), at("d", 7200, "20:00", 305, 296), at("e", 5400, "19:00", 302, 303)]);
    expect(groups.map((g) => g.text)).toEqual(["17:30", "18:00–20:00"]);
    expect(groups[1]!.ids).toEqual(["c", "e", "d"]);
    expect([groups[1]!.px, groups[1]!.py]).toEqual([300, 300]);
    // The eraser takes the words with the latest of them.
    expect(groups[1]!.latest).toBe("d");
  });
});

describe("the Fix tool's order (the coordinator's item 5, the words agreed with ce)", () => {
  it("gives her position by the printed lines, degrees and minutes to the tenth, as the parser reads it", () => {
    expect(positionOrder({ lat: 48 + 41.5 / 60, lon: -(2 + 28.3 / 60) }, { dLat: 0, dLon: 0 })).toBe("our position is 48°41.5'N 2°28.3'W");
    // The sheet's lines drawn a tenth of a minute north and west of the truth: the figures read are theirs.
    expect(positionOrder({ lat: 48 + 41.5 / 60, lon: -(2 + 28.3 / 60) }, { dLat: 0.1 / 60, dLon: -0.1 / 60 })).toBe("our position is 48°41.6'N 2°28.4'W");
    expect(positionOrder({ lat: 48 + 59.97 / 60, lon: -(3 - 0.01 / 60) }, { dLat: 0, dLon: 0 })).toBe("our position is 49°0.0'N 3°0.0'W");
  });
});

describe("the captain's own soundings over the print (T103)", () => {
  it("strikes out a printed sounding within half a cable of one of his own, and no other", () => {
    const own = [{ lat: 48.6, lon: -2.5 }];
    const metresNorth = (m: number) => ({ lat: 48.6 + m / 1852 / 60, lon: -2.5 });
    expect(struckSoundings([metresNorth(60), metresNorth(140), { lat: 48.7, lon: -2.5 }], own)).toEqual([true, false, false]);
    expect(struckSoundings([metresNorth(60)], [])).toEqual([false]);
  });
});

describe("the captain's own soundings thinned where they crowd (T103)", () => {
  it("writes the shoalest first, then those clear of every one written, no bottom last", () => {
    const notes = [{ fathoms: 12 }, { fathoms: 9 }, { fathoms: 20, deeper: true as const }, { fathoms: 15 }];
    const at = [{ px: 0, py: 0 }, { px: 5, py: 0 }, { px: 40, py: 0 }, { px: 45, py: 0 }];
    expect(notesWritten(notes, at)).toEqual([false, true, false, true]);
    expect(notesWritten(notes, at, 3)).toEqual([true, true, true, true]);
  });
});

describe("the panel under the rose (T153, the user's UAT): her head, the log and the wind, north up", () => {
  it("says her head by the tell-tale, the master's last heave of the log and the wind as last seen on deck", () => {
    expect(rosePanel({ heading: 56.25, log: { kn: 5.4, when: "10:42" }, wind: { from: 0, kn: 12, force: 4, when: "10:40" } })).toEqual([
      "Ship's head NE by E (tell-tale)",
      "Making 5.4 knots, by the log at 10:42",
      "Wind N, 12 kn, force 4",
      "as last seen on deck, 10:40",
    ]);
  });

  it("drifting, says so; leaves out what the cabin does not have", () => {
    expect(rosePanel({ log: { kn: 0.6, drift: true, when: "11:00" } })).toEqual(["Drifting 0.6 knots, by the log at 11:00"]);
    expect(rosePanel({})).toEqual([]);
  });
});

describe("the buttons on the chart (T166, the user: 'right click should also move / pan the map even if in another mode')", () => {
  it("the right or middle button pans under every tool, and never erases, rules or fixes", () => {
    for (const tool of ["move", "rule", "eraser", "fix"] as const) {
      expect(pressAction(2, tool, false)).toBe("pan");
      expect(pressAction(1, tool, false)).toBe("pan");
      expect(pressAction(2, tool, true)).toBe("pan");
    }
  });

  it("the left button does the tool's work, and pans under Move (or rules with shift)", () => {
    expect(pressAction(0, "move", false)).toBe("pan");
    expect(pressAction(0, "move", true)).toBe("rule");
    expect(pressAction(0, "rule", false)).toBe("rule");
    expect(pressAction(0, "eraser", false)).toBe("erase");
    expect(pressAction(0, "fix", false)).toBe("fix");
    expect(pressAction(3, "move", false)).toBe("none");
  });
});

describe("the circle about her place (T220)", () => {
  it("is as wide as he may be out, by the sheet's scale, and is not drawn where her mark would cover it", () => {
    expect(doubtCircle(3704, 60)).toBeCloseTo(120, 6); expect(doubtCircle(370, 60)).toBeCloseTo(11.99, 1); expect(doubtCircle(185, 40)).toBeNull();
  });
});

describe("the chart table's UAT (T228)", () => {
  it("two positions pencilled in one minute on one spot are written with the one time", () => {
    const at = { px: 200, py: 100 };
    expect(foldTimes([{ id: "1", t: 1800, when: "09:30", ...at }, { id: "2", t: 1830, when: "09:30", ...at }]).map((f) => f.text)).toEqual(["09:30"]);
    expect(foldTimes([{ id: "1", t: 1800, when: "09:30", ...at }, { id: "2", t: 1830, when: "09:30", ...at }, { id: "3", t: 3600, when: "10:00", ...at }]).map((f) => f.text)).toEqual(["09:30–10:00"]);
    // At anchor a day and a night: the same time by the clock, and not the same time.
    expect(foldTimes([{ id: "1", t: 0, when: "18:00", ...at }, { id: "2", t: 86_400, when: "18:00", ...at }]).map((f) => f.text)).toEqual(["18:00–18:00"]);
  });

  it("the right button's click and its drag are told apart by how far the pointer strayed", () => {
    expect(isClick(0)).toBe(true);
    expect(isClick(3)).toBe(true);
    expect(isClick(12)).toBe(false);
  });

  it("a press does the tool's work under either rule", () => {
    expect(pressAction(0, "rule-ship", false)).toBe("rule-ship");
    expect(pressAction(0, "rule-ship", true)).toBe("rule");
    expect(pressAction(2, "rule-ship", false)).toBe("pan");
  });

  it("one set of sailing directions lies open at a time, until it is shut", () => {
    expect(openAfter(null, "Cape Frehel", true)).toBe("Cape Frehel");
    expect(openAfter("Cape Frehel", "Bréhat", true)).toBe("Bréhat");
    // The first shutting because the second was opened does not shut the second.
    expect(openAfter("Bréhat", "Cape Frehel", false)).toBe("Bréhat");
    expect(openAfter("Bréhat", "Bréhat", false)).toBeNull();
  });

  describe("the pencil's grain", () => {
    const a = { px: 100, py: 100 }, b = { px: 500, py: 300 };
    it("is the same every time for the same line, and another line's is its own", () => {
      expect(pencilGrain(a, b, seedOf("3"), 1400, 860)).toEqual(pencilGrain(a, b, seedOf("3"), 1400, 860));
      expect(pencilGrain(a, b, seedOf("3"), 1400, 860)).not.toEqual(pencilGrain(a, b, seedOf("4"), 1400, 860));
    });
    it("moves with the sheet: no piece changes its weight as the line is dragged", () => {
      const moved = pencilGrain({ px: 130, py: 90 }, { px: 530, py: 290 }, seedOf("3"), 1400, 860);
      expect(moved.map((p) => p.weight)).toEqual(pencilGrain(a, b, seedOf("3"), 1400, 860).map((p) => p.weight));
    });
    it("lies within half a pixel of the ruled line, from end to end, so that a bearing is read true", () => {
      const ps = pencilGrain(a, b, seedOf("3"), 1400, 860), len = Math.hypot(400, 200);
      for (const p of ps) expect(Math.abs((p.x0 - 100) * 200 - (p.y0 - 100) * 400) / len).toBeLessThan(0.5);
      expect(ps[0]!.x0).toBeCloseTo(100, 6);
      expect(Math.hypot(ps.at(-1)!.x1 - 500, ps.at(-1)!.y1 - 300)).toBeLessThan(12);
    });
    it("is uneven, with bare places, and most of the line is there", () => {
      const ps = pencilGrain(a, b, seedOf("3"), 1400, 860), all = Math.ceil(Math.hypot(400, 200) / GRAIN);
      expect(new Set(ps.map((p) => p.weight)).size).toBe(WEIGHTS);
      expect(ps.length).toBeLessThan(all);
      expect(ps.length).toBeGreaterThan(all * 0.8);
    });
    it("draws a broken line two pieces in three", () => {
      const all = pencilGrain(a, b, seedOf("3"), 1400, 860).length, broken = pencilGrain(a, b, seedOf("3"), 1400, 860, [2, 1]).length;
      expect(broken).toBeGreaterThan(all * 0.55);
      expect(broken).toBeLessThan(all * 0.78);
    });
    it("makes only what is on the screen of a line that runs far off it", () => {
      const far = pencilGrain({ px: 700, py: 400 }, { px: 400_000, py: 90_000 }, 7, 1400, 860);
      expect(far.length).toBeGreaterThan(50);
      expect(far.length).toBeLessThan(400);
      expect(pencilGrain({ px: -900, py: -900 }, { px: -100, py: -300 }, 7, 1400, 860)).toEqual([]);
    });
  });
});

describe("the pilot's pencil (T219)", () => {
  const at = [[{ px: 100, py: 300 }, { px: 100, py: 200 }], [{ px: 400, py: 210 }], [{ px: 90, py: 340 }, { px: 290, py: 340 }]];
  const notes = [{ kind: "ledge" }, { kind: "rock" }, { kind: "dries" }];
  it("his words stand at a ledge's far end, beside a rock, and under the middle of the drying ground's edge", () => {
    expect(pilotWordsAt(notes, at)).toEqual([{ px: 108, py: 200 }, { px: 408, py: 210 }, { px: 130, py: 349 }]);
  });
  it("where they would lie on one another, the sheet seen whole, the later note keeps its mark and loses its words", () => {
    const small = at.map((l) => l.map((p) => ({ px: p.px / 40, py: p.py / 40 })));
    expect(pilotWordsAt(notes, small).map((p) => p !== null)).toEqual([true, false, true]);
  });
});
