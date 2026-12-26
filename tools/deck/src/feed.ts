/**
 * Drawing between frames (docs/design/the-captains-view.md, CV7; the user's answer 3: the picture
 * is smoothed at every rate). The game sends the captain's frame up to twenty times a wall second.
 * The page keeps the last two and draws the moment between them that the clock has reached: game
 * time runs on at the clock's rate from the older frame, and never past the newer. So the picture
 * runs one frame behind the game, and moves smoothly at ×1 and at ×20 alike.
 */
import type { PovFrame, SeenThing } from "../../../src/present/captain-frame.ts";
import { lerpAngle } from "./geometry.ts";

export interface Feed {
  /** A frame from the game, with the clock's rate and whether it is paused. */
  push(frame: PovFrame, rate: number, paused: boolean): void;
  /** Advance by `wallSeconds` of the page's time and give the frame to draw (null before the first). */
  at(wallSeconds: number): PovFrame | null;
  /** The newest frame (the words, the slate and the ribbon read it, not the blend). */
  latest(): PovFrame | null;
}

/**
 * `catchUp` (the new view): after a hitch the picture runs a little quicker until it is up with the game again, and if it is far
 * behind it goes there at once. Without it the picture stays behind by as much as every hitch has cost.
 */
export function createFeed(o: { catchUp?: boolean } = {}): Feed {
  let older: PovFrame | null = null, newer: PovFrame | null = null;
  let t = 0, rate = 1, paused = false, lastWall = 0;
  return {
    push(frame, r, p) {
      rate = r; paused = p;
      if (!newer || frame.t < newer.t) {
        // The first frame, or a new game: start again from it.
        older = frame; newer = frame; t = frame.t;
        return;
      }
      older = blendAt(older!, newer, t); // from where the picture is now, so it never jumps back
      newer = frame;
      t = older.t;
    },
    at(wall) {
      if (!older || !newer) return null;
      const dt = Math.max(0, wall - lastWall);
      lastWall = wall;
      const late = (newer.t - t) / Math.max(rate, 1e-6);
      if (o.catchUp && late > 4) t = newer.t - 0.5 * rate;
      t = paused ? newer.t : Math.min(newer.t, t + dt * rate * (o.catchUp ? 1 + 0.3 * Math.min(1, Math.max(0, 3 * (late - 0.55))) : 1));
      return blendAt(older, newer, t);
    },
    latest: () => newer,
  };
}

function blendAt(a: PovFrame, b: PovFrame, t: number): PovFrame {
  const span = b.t - a.t;
  return blend(a, b, span > 0 ? Math.min(1, Math.max(0, (t - a.t) / span)) : 1);
}

const mix = (x: number, y: number, s: number) => x + (y - x) * s;

/** A frame a share `s` of the way from `a` to `b`: the ship's motion and things' offsets blended, everything else as in `b`. */
export function blend(a: PovFrame, b: PovFrame, s: number): PovFrame {
  if (s >= 1) return b;
  return {
    ...b,
    t: mix(a.t, b.t, s),
    own: {
      ...b.own,
      heading: lerpAngle(a.own.heading, b.own.heading, s),
      speed: mix(a.own.speed, b.own.speed, s),
      heel: mix(a.own.heel, b.own.heel, s),
      roll: mix(a.own.roll, b.own.roll, s),
      pitch: mix(a.own.pitch ?? 0, b.own.pitch ?? 0, s),
      rudder: mix(a.own.rudder, b.own.rudder, s),
      trim: Object.fromEntries(Object.entries(b.own.trim).map(([g, tb]) => {
        const ta = a.own.trim[g as keyof typeof a.own.trim];
        return [g, ta ? { ...tb, brace: mix(ta.brace, tb.brace, s) } : tb];
      })) as PovFrame["own"]["trim"],
    },
    things: blendThings(a, b, s),
    ...(b.lights ? { lights: blendLights(a, b, s) } : {}),
    // The land (the-coast.md, CS11) moves with her as the things do: its place blended where both frames have it.
    ...(a.land && b.land ? { land: { dx: mix(a.land.dx, b.land.dx, s), dy: mix(a.land.dy, b.land.dy, s), tide: mix(a.land.tide, b.land.tide, s) } } : {}),
  };
}

/** The lights known by name, where their ships are drawn: else, with the game's time run on, a ship was in one place and her light in another, and she was named twice. */
function blendLights(a: PovFrame, b: PovFrame, s: number): NonNullable<PovFrame["lights"]> {
  return b.lights!.map((lb) => {
    const la = lb.id === undefined ? undefined : a.lights?.find((x) => x.id === lb.id);
    return la ? { ...lb, dx: mix(la.dx, lb.dx, s), dy: mix(la.dy, lb.dy, s) } : lb;
  });
}

function blendThings(a: PovFrame, b: PovFrame, s: number): SeenThing[] {
  const before = new Map(a.things.map((x) => [x.id, x]));
  return b.things.map((tb) => {
    const ta = before.get(tb.id);
    if (!ta) return tb;
    return { ...tb, dx: mix(ta.dx, tb.dx, s), dy: mix(ta.dy, tb.dy, s), heading: lerpAngle(ta.heading, tb.heading, s), heel: tb.heel === undefined || ta.heel === undefined ? tb.heel : mix(ta.heel, tb.heel, s) };
  });
}
