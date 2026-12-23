/** The afternoon going down behind Mr Ashby's talk (tools/slides), an answer at a time. Pure. */
import type { Shown } from "./pictures.ts";

/** How far it has gone, each from 0 to 1: the daylight, the candle, and the lamps of the harbour. */
export interface Hour { sky: number; candle: number; lamps: number }
export const NOON: Hour = { sky: 0, candle: 0, lamps: 0 };

/** The daylight after each answer: the frame says dusk after the third, and the rest is the last of the light going. */
const SKY = [0, 0.2, 0.45, 0.74, 0.88, 1];
/** `said`: how many times the captain has spoken; `told`: whether the words have come to the candle being seen to. */
export function hourOf(f: Pick<Shown, "hour">, said: number, told = false): Hour {
  const dusk = f.hour === "dusk" || f.hour === "night", sky = Math.max(SKY[Math.min(said, SKY.length - 1)]!, dusk ? SKY[3]! : 0);
  return { sky, candle: dusk || told ? 1 : 0, lamps: dusk ? 1 : 0 };
}

/** On by so many seconds. The light goes as light does, too slowly to be seen going; the candle is lit; and the lamps come out after it. */
export function on(now: Hour, to: Hour, dt: number): Hour {
  const near = (a: number, b: number, rate: number) => (Math.abs(b - a) < 0.002 ? b : a + (b - a) * (1 - Math.exp(-dt * rate)));
  return { sky: near(now.sky, to.sky, 0.14), candle: near(now.candle, to.candle, 0.9), lamps: near(now.lamps, now.candle > 0.95 || !to.candle ? to.lamps : now.lamps, 0.3) };
}
