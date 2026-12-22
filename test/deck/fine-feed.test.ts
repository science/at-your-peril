import { describe, expect, it } from "vitest";
import type { PovFrame } from "../../src/present/captain-frame.ts";
import { createFeed } from "../../tools/deck/src/feed.ts";

const frame = (t: number) => ({ t, own: { heading: 0, speed: 0, heel: 0, roll: 0, rudder: 0, trim: {} }, things: [] }) as unknown as PovFrame;

/** How far the picture is behind the newest frame, `after` seconds from a page that stood still for `hitch` seconds while the game went on. */
function behind(hitch: number, after: number, o?: { catchUp: boolean }): number {
  const feed = createFeed(o); let at = 0, wall = 0;
  feed.push(frame(0), 1, false); feed.at(0);
  for (let t = 0.5; t <= hitch; t += 0.5) feed.push(frame(t), 1, false);
  at = Math.floor(hitch * 2) / 2;
  for (let k = 1; k <= after * 60; k++) { wall = k / 60; while (at + 0.5 <= hitch + wall) feed.push(frame((at += 0.5)), 1, false); feed.at(wall); }
  return at - feed.at(wall)!.t;
}

describe("the picture after a hitch", () => {
  it("in the view as it is, stays as far behind as the hitch was long", () => { expect(behind(2, 10)).toBeGreaterThan(1.4); });
  it("in the new view, comes up with the game again", () => { expect(behind(2, 10, { catchUp: true })).toBeLessThan(0.75); });
  it("in the new view, goes at once to the game's time if it is far behind", () => { expect(behind(60, 0.2, { catchUp: true })).toBeLessThan(1); });
  it("never runs back or past the newest frame", () => {
    const feed = createFeed({ catchUp: true }); let was = 0;
    feed.push(frame(0), 1, false); feed.at(0); for (let t = 0.5; t <= 8; t += 0.5) feed.push(frame(t), 1, false);
    for (let k = 1; k < 900; k++) { const t = feed.at(k / 60)!.t; expect(t).toBeGreaterThanOrEqual(was); expect(t).toBeLessThanOrEqual(8); was = t; }
  });
});
