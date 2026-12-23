/** The head, the lantern and the candle (tools/scene/src/view.ts). */
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { flicker, fitted, held, pictureOf, plumb } from "../../tools/scene/src/view.ts";

const band = [-78, 78, -54, 42] as const;
/** Whether a window's corner, looking so, is on the band of the sphere that was painted. */
function cornersOn(g: { yaw: number; pitch: number; fov: number }, aspect: number): boolean {
  const r = Math.PI / 180, ty = Math.tan((g.fov * r) / 2), tx = ty * aspect, p = g.pitch * r;
  for (const x of [-tx, 0, tx]) for (const y of [-ty, 0, ty]) {
    const f = Math.cos(p) - y * Math.sin(p), u = Math.sin(p) + y * Math.cos(p);
    const lon = g.yaw + Math.atan2(x, f) / r, lat = Math.atan2(u, Math.hypot(x, f)) / r;
    if (lon < band[0] || lon > band[1] || lat < band[2] || lat > band[3]) return false;
  }
  return true;
}
describe("his head", () => {
  it("never turns past the edge of the picture, in windows of any shape", () => {
    for (const aspect of [0.6, 1, 1.5, 16 / 9, 2.35]) for (const yaw of [-90, -20, 0, 35, 90]) for (const pitch of [-80, -20, 0, 60]) {
      const fov = fitted(54, 84, aspect);
      expect(cornersOn(held({ yaw, pitch, fov }, aspect, band), aspect), `${aspect} ${yaw} ${pitch}`).toBe(true);
    }
  });
});
describe("which picture shows the room", () => {
  const room = { day: false, hole: false, ensign: true };
  it("follows what is in it: the hole in every view, the ensign and the sword in the one that shows them", () => {
    expect(pictureOf("wide", room)).toBe("evening-clean");
    expect(pictureOf("wide", { ...room, ensign: false })).toBe("evening-clean-none");
    expect(pictureOf("wide", { ...room, hole: true, ensign: false })).toBe("evening-costly-none");
    expect(pictureOf("paper", { ...room, hole: true, ensign: false })).toBe("evening-paper-costly");
    expect(pictureOf("wide", { day: true, hole: true, ensign: false })).toBe("morning-costly");
  });
  // The pictures come to a branch after the code does.
  it.skipIf(!existsSync(new URL("../../tools/scene/public/plates", import.meta.url)))("is a picture there is, for every room and view there can be", () => {
    for (const day of [false, true]) for (const hole of [false, true]) for (const ensign of [false, true]) for (const v of day ? ["wide", "paper"] : ["wide", "paper", "fold", "wax", "sealed", "cover", ...(hole ? ["hole"] : [])])
      expect(existsSync(new URL(`../../tools/scene/public/plates/${pictureOf(v, { day, hole, ensign })}/meta.json`, import.meta.url)), pictureOf(v, { day, hole, ensign })).toBe(true);
  });
});
describe("the lights", () => {
  it("swings the lantern gently and never far", () => { for (let t = 0; t < 300; t += 0.1) expect(Math.abs(plumb(t))).toBeLessThan(0.07); });
  it("never flashes: the candle keeps near its own light", () => { for (let t = 0; t < 600; t += 0.05) { expect(flicker(t)).toBeGreaterThan(0.78); expect(flicker(t)).toBeLessThan(1.06); } });
});
