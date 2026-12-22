/**
 * The apparent wind made quicker (T173 part 5): a step works the ship's motion over the ground and the
 * trigonometry once (`windFrame`), and reads the apparent wind at each sail's height from that (`apparentIn`).
 * It must give the same figures, to the last bit, as the long way, which worked everything again for every sail.
 * The game must not change at all, so these compare with `Object.is`, never closely.
 */
import { describe, expect, it } from "vitest";
import { norm180, toDeg, toRad } from "../../src/core/angles.ts";
import { Rng } from "../../src/core/rng.ts";
import { apparentIn, apparentWind, windFrame, type ApparentWind } from "../../src/sailing/apparent.ts";

/** apparentWind as it was before the frame: every sine and cosine taken again at each call. */
function longWay(s: { heading: number; u: number; v: number }, wind: { dir: number; speed: number }, current: { east: number; north: number }, heightFactor = 1): ApparentWind {
  const tws = wind.speed * heightFactor;
  const a = toRad(wind.dir);
  const w = { east: -tws * Math.sin(a), north: -tws * Math.cos(a) };
  const h0 = toRad(s.heading);
  const g = {
    north: s.u * Math.cos(h0) - s.v * Math.sin(h0) + current.north,
    east: s.u * Math.sin(h0) + s.v * Math.cos(h0) + current.east,
  };
  const ae = w.east - g.east;
  const an = w.north - g.north;
  const h = toRad(s.heading);
  const bodyX = an * Math.cos(h) + ae * Math.sin(h);
  const bodyY = -an * Math.sin(h) + ae * Math.cos(h);
  const aws = Math.hypot(bodyX, bodyY);
  const awa = aws < 1e-9 ? 0 : toDeg(Math.atan2(-bodyY, -bodyX));
  return { awa, aws, twa: norm180(wind.dir - s.heading), tws, bodyX, bodyY };
}

const same = (got: ApparentWind, want: ApparentWind) => (Object.keys(want) as (keyof ApparentWind)[]).every((k) => Object.is(got[k], want[k]));

describe("the apparent wind from a frame worked once a step", () => {
  it("is the same to the last bit as the long way, at every height, for ships and winds of every kind", () => {
    const rng = new Rng(11);
    let compared = 0;
    for (let trial = 0; trial < 4000; trial++) {
      const still = trial % 50 === 0, calm = trial % 77 === 0;
      const s = { heading: rng.range(0, 360), u: still ? 0 : rng.range(-3, 7), v: still ? 0 : rng.range(-1.5, 1.5) };
      const wind = { dir: rng.range(0, 360), speed: calm ? 0 : rng.range(0, 30) };
      const current = trial % 3 === 0 ? { east: 0, north: 0 } : { east: rng.range(-1.5, 1.5), north: rng.range(-1.5, 1.5) };
      const frame = windFrame(s, wind, current);
      for (const height of [undefined, 1, 0.72, Math.pow(27.3 / 10, 1 / 7), Math.pow(1 / 10, 1 / 7), 1.31]) {
        const want = longWay(s, wind, current, height);
        const framed = height === undefined ? apparentIn(frame) : apparentIn(frame, height);
        const whole = height === undefined ? apparentWind(s, wind, current) : apparentWind(s, wind, current, height);
        if (!same(framed, want)) expect({ s, wind, current, height, got: framed }).toEqual({ s, wind, current, height, got: want });
        if (!same(whole, want)) expect({ s, wind, current, height, got: whole }).toEqual({ s, wind, current, height, got: want });
        compared++;
      }
    }
    expect(compared).toBe(24_000);
  });

  it("is the same for a ship lying head to wind, beam on and stern on, at whole compass points", () => {
    for (const heading of [0, 90, 180, 270, 360, 45, 22.5]) {
      for (const dir of [0, 90, 180, 270, 337.5]) {
        const s = { heading, u: 2.5, v: -0.25 }, wind = { dir, speed: 9 }, current = { east: 0.3, north: -0.2 };
        expect(same(apparentIn(windFrame(s, wind, current), 1.1), longWay(s, wind, current, 1.1))).toBe(true);
      }
    }
  });
});
