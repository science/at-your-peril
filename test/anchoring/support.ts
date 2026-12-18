/**
 * A sea floor for the anchoring tests (anchoring.md, A1): built in memory, three kilometres square in
 * 50 m cells about the test origin. The bottom lies in bands from west to east, each 600 m wide:
 * mud, shell, sand, gravel, rock. The depth rises from 5 m below datum at the southern edge to 25 m at
 * the northern, the same in every band, so one place differs from its neighbour band only in its ground.
 */
import { type Bottom, type Coast, BOTTOMS } from "../../src/coast/coast.ts";
import { depthAt } from "../../src/coast/coast.ts";
import { setHelmOrder } from "../../src/crew/helmsman.ts";
import { letGo, rigSpring, tackleOf, type AnchorState } from "../../src/orders/anchors.ts";
import type { GameEvent } from "../../src/orders/types.ts";
import { DT, createWorld, stepWorld, type World } from "../../src/orders/world.ts";
import { ALBATROSS } from "../../src/ship/classes/albatross.ts";
import { F5_WEATHERLINESS } from "../orders/support.ts";
import { TEST_ORIGIN } from "../coast/support.ts";

export const BANDS: readonly Bottom[] = ["mud", "shell", "sand", "gravel", "rock"];
export const BAND_WIDTH = 600;
const HALF = 1500;

/** The middle of a band's ground, east of the origin (m). */
export function bandX(bottom: Bottom): number {
  return -HALF + BAND_WIDTH * (BANDS.indexOf(bottom) + 0.5);
}

/** The depth below datum (m) at a northing. */
export function floorDepth(y: number): number {
  return 5 + (20 * (Math.max(-HALF, Math.min(HALF, y)) + HALF)) / (2 * HALF);
}

export function anchorage(): Coast {
  const cell = 50, cols = 60, rows = 60, x0 = -HALF, y0 = -HALF;
  const depth = new Int16Array(cols * rows);
  const bottom = new Uint8Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const x = x0 + (i + 0.5) * cell, y = y0 + (j + 0.5) * cell;
      depth[j * cols + i] = Math.round(floorDepth(y) * 10);
      bottom[j * cols + i] = BOTTOMS.indexOf(BANDS[Math.min(BANDS.length - 1, Math.floor((x + HALF) / BAND_WIDTH))]!);
    }
  }
  return { name: "test anchorage", origin: TEST_ORIGIN, cell, cols, rows, x0, y0, depth, bottom, dangers: [] };
}

/** The sloop on the test anchorage, at a place, heading and speed, in a wind. */
export function sloopOnTheAnchorage(o: { x?: number; y?: number; heading?: number; speedKn?: number; windKn?: number; windFrom?: number; preset?: string; seed?: number } = {}): World {
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: o.preset ?? "topsails", heading: o.heading ?? 0, speedKn: o.speedKn ?? 0,
    wind: { from: o.windFrom ?? 270, kn: o.windKn ?? 12 }, seed: o.seed ?? 1, weatherliness: F5_WEATHERLINESS,
    origin: TEST_ORIGIN, coast: anchorage(),
  });
  w.ships[0]!.ship.x = o.x ?? bandX("sand");
  w.ships[0]!.ship.y = o.y ?? 0;
  return w;
}

/** Riding: the sloop under bare poles, head to wind, on a bottom, a bower bent and let go with `scope` times the depth veered. */
export function riding(o: { bottom?: Bottom; windKn?: number; scope?: number; sea?: number; seed?: number; y?: number; spring?: 1 | -1 } = {}) {
  const w = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: "bare poles", heading: 270, speedKn: 0,
    wind: { from: 270, kn: o.windKn ?? 20 }, seed: o.seed ?? 1, weatherliness: F5_WEATHERLINESS,
    origin: TEST_ORIGIN, coast: anchorage(), ...(o.sea !== undefined ? { waveHeight: o.sea } : {}),
  });
  const v = w.ships[0]!;
  v.ship.x = bandX(o.bottom ?? "sand");
  v.ship.y = o.y ?? 0;
  setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
  const a = tackleOf(v)[0]!;
  a.bent = true;
  if (o.spring) { a.where = "cock-billed"; rigSpring(w, v, "best-bower", o.spring); }
  const answer = letGo(w, v, "best-bower", (o.scope ?? 7) * depthAt(w, v.ship));
  if (!answer.ok) throw new Error(answer.why);
  return { w, v, a, from: { ...a.at! } };
}

/** Run the world on for `minutes`, collecting the events. */
export function rideFor(w: World, minutes: number): GameEvent[] {
  const out: GameEvent[] = [];
  for (let i = 0; i < (minutes * 60) / DT; i++) out.push(...stepWorld(w));
  return out;
}

/** How far an anchor has moved from where it was let go (m). */
export const moved = (a: AnchorState, from: { x: number; y: number }): number => (a.at ? Math.hypot(a.at.x - from.x, a.at.y - from.y) : Infinity);

/**
 * The sloop aground by the head on the test anchorage's sand, heading south into shoaler water, a light
 * northerly holding her on: the tide set so her forefoot lacks `lack` m. Her bowers, stream and kedge bent.
 */
export function aground(lack: number, o: { sea?: number } = {}) {
  const w = sloopOnTheAnchorage({ heading: 180, speedKn: 0, windKn: 6, windFrom: 0, preset: "bare poles" });
  const v = w.ships[0]!;
  if (o.sea !== undefined) w.sea.waveHeight = o.sea;
  setHelmOrder(v.crew.helm, { kind: "rudder", angle: 0 });
  setTide(w, v.cls.hull.draught - lack - floorDepth(v.ship.y - v.cls.hull.lwl / 2));
  for (const a of tackleOf(v)) a.bent = true;
  rideFor(w, 1);
  if (!v.ship.aground) throw new Error("not aground");
  return { w, v };
}

export function setTide(w: World, z0: number): void {
  w.coast = { ...w.coast!, tide: { port: "test", constants: { z0: 0, terms: {} }, minutes: 0, ratio: 1, z0 } };
}

