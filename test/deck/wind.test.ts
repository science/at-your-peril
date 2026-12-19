/**
 * The wind dial (tools/deck/src/wind.ts; the user's UAT of the first command, 2026-12-17): bow always
 * up, the true wind's arrow against her, the wedge of where the captain looks, a tick for north.
 */
import { describe, expect, it } from "vitest";
import { dialPoint, horizontalField, noGoZone, onDial, viewWedge, windArrow, windWords } from "../../tools/deck/src/wind.ts";

describe("the wind dial", () => {
  it("puts a bearing clockwise from her bow, which is always up", () => {
    expect(onDial(45, 0)).toBeCloseTo(45);
    expect(onDial(10, 350)).toBeCloseTo(20);
    expect(onDial(350, 10)).toBeCloseTo(340);
    expect(onDial(270, 270)).toBeCloseTo(0);
  });

  it("puts north's tick where north lies from her head: heading east, on her larboard beam", () => {
    expect(onDial(0, 90)).toBeCloseTo(270);
    expect(onDial(0, 180)).toBeCloseTo(180);
  });

  it("draws points with x to the right and y down", () => {
    const p = dialPoint(90, 10), q = dialPoint(0, 10);
    expect(p.x).toBeCloseTo(10); expect(p.y).toBeCloseTo(0);
    expect(q.x).toBeCloseTo(0); expect(q.y).toBeCloseTo(-10);
  });

  it("flies the wind's arrow in from the rim where the true wind comes, across her", () => {
    // Heading north, a wind from the east: on her starboard beam, the tail at the right of the rim.
    const a = windArrow(90, 0, 30);
    expect(a.tail.x).toBeCloseTo(30); expect(a.tail.y).toBeCloseTo(0);
    expect(a.head.x).toBeLessThan(0); expect(Math.abs(a.head.y)).toBeLessThan(1e-9);
    // Heading east, the same wind is dead ahead: the tail at the top.
    const b = windArrow(90, 90, 30);
    expect(b.tail.x).toBeCloseTo(0); expect(b.tail.y).toBeCloseTo(-30);
    // Heading west, it is right aft.
    const c = windArrow(90, 270, 30);
    expect(c.tail.y).toBeCloseTo(30);
  });

  it("centres the wedge on where the captain looks, as wide as his field", () => {
    expect(viewWedge(0, 0, 80)).toEqual({ from: -40, to: 40 });
    const astern = viewWedge(180, 0, 10);
    expect(astern.from).toBeCloseTo(175); expect(astern.to).toBeCloseTo(185);
    // Heading west and looking north: the wedge on her starboard beam.
    const beam = viewWedge(0, 270, 60);
    expect(beam.from).toBeCloseTo(60); expect(beam.to).toBeCloseTo(120);
  });

  it("takes the field from the picture: its height's angle and its shape; the glass's eight times narrower", () => {
    expect(horizontalField(60, 1)).toBeCloseTo(60);
    expect(horizontalField(60, 1400 / 860)).toBeGreaterThan(80);
    expect(horizontalField(60 / 8, 1400 / 860)).toBeLessThan(13);
  });

  it("gives the wind's knots and force as the slate does", () => {
    expect(windWords(13.6, 4)).toBe("14 kn, force 4");
  });

  it("marks the points she cannot sail: a zone centred on the true wind, each side as far off it as she lies close-hauled (T121)", () => {
    // Heading north, the wind from the east and she lying 60° off it: the zone from 30° to 150° on the dial.
    expect(noGoZone(90, 0, 60)).toEqual({ from: 30, to: 150 });
    // Running before it, heading west with the wind from the east: the zone is right astern.
    const run = noGoZone(90, 270, 65);
    expect(run!.from).toBeCloseTo(115); expect(run!.to).toBeCloseTo(245);
    // Close-hauled, 60° off a north wind on the starboard tack (heading 060): her head at the zone's edge.
    const close = noGoZone(0, 60, 60);
    expect(close!.to).toBeCloseTo(360);
  });

  it("marks no zone in a calm, where there is no wind's eye to keep out of", () => {
    expect(noGoZone(90, 0, 0)).toBeNull();
  });
});
