/**
 * Officers who play by rule (docs/design/the-cutter-game.md, "The scripted officers"): they are given what a man in the stern sheets could judge, a little late and
 * a little wrong, and they are how the sea states are weighed. `careless` does what The Lifeboat of 1855 calls "following the natural impulse".
 */
import * as Maths from "../../core/maths.ts";
import { Rng } from "../../core/rng.ts";
import type { Stroke } from "./boat.ts";
import { depthOff } from "./seas.ts";
import { arrives, bowToSea, inHand, looking, nextOver, offSquare, type Input, type Order, type Run } from "./run.ts";

export type Officer = "careless" | "hasty" | "careful" | "careful, stern first" | "careful, with the kedge" | "expert";
export const OFFICERS: readonly Officer[] = ["careless", "hasty", "careful", "careful, stern first", "careful, with the kedge", "expert"];

interface Ways { waits: boolean; rests: boolean; backs: boolean; stern: boolean; kedge: boolean; lag: number; error: number; hail: boolean; picks: boolean }
const WAYS: Readonly<Record<Officer, Ways>> = {
  careless: { waits: false, rests: false, backs: false, stern: false, kedge: false, lag: 0.7, error: 0.1, hail: false, picks: false },
  hasty: { waits: false, rests: true, backs: true, stern: false, kedge: false, lag: 0.9, error: 0.13, hail: false, picks: false },
  careful: { waits: true, rests: true, backs: true, stern: false, kedge: false, lag: 0.6, error: 0.07, hail: true, picks: true },
  "careful, stern first": { waits: true, rests: true, backs: true, stern: true, kedge: false, lag: 0.6, error: 0.07, hail: true, picks: true },
  "careful, with the kedge": { waits: true, rests: true, backs: true, stern: true, kedge: true, lag: 0.6, error: 0.07, hail: true, picks: true },
  expert: { waits: true, rests: true, backs: true, stern: false, kedge: false, lag: 0.3, error: 0.025, hail: true, picks: true },
};

const wrap = (a: number): number => Maths.atan2(Maths.sin(a), Maths.cos(a));

/** An officer for one run: called every step with the run, he gives back the helm and the orders. */
export function officer(kind: Officer, seed: number): (r: Run) => Input {
  const w = WAYS[kind], rng = new Rng(seed * 7919 + 13);
  let think = 0, helm = 0, wrong = 0, heavies = 0, lastHeavy = -99, countedTo = -1, go = false, since = 0, left = 0, said: Stroke | null = null;
  return (r) => {
    // He makes up his mind afresh so many times a second, and is a little wrong each time in the same direction for a while.
    for (const c of r.seas.crests) if (c.n > countedTo && c.x < r.outer + 12) { countedTo = c.n; if (c.heavy) { heavies++; lastHeavy = r.t; } }
    if (r.t < think) return { helm };
    think = r.t + w.lag * rng.range(0.7, 1.3);
    wrong = 0.8 * wrong + 0.6 * w.error * rng.normal();
    const b = r.boat, orders: Order[] = [];
    const pull = (s: Stroke): void => { if (s !== said || b.ordered !== s) { orders.push(s); said = s; } };
    const steer = (to: number): void => { helm = Math.max(-1, Math.min(1, 3 * wrap(to + wrong - b.heading) - 3.2 * b.turning)); };
    // The next sea that will matter where she is.
    const coming = r.seas.crests.map((c) => ({ c, in: arrives(b, c) })).filter((s) => s.in > -0.9 && s.in < 9).sort((a, z) => a.in - z.in);
    // A sea that will be breaking when it comes to her, or near it; a hasty man sees only the big ones.
    const next = coming.find((s) => s.c.height > (kind === "hasty" ? 0.7 : 0.52) * depthOff(b.x) && s.c.height > 0.4 || s.c.heavy && s.c.height > 0.45), slant = next ? -next.c.angle * 0.4 : 0;

    if (r.stage === "lights") {
      // The lights in one, laid off for the set that carries her along.
      const crab = Maths.asin(Math.min(0.5, r.sea.along / 1.4));
      steer(-Math.max(-0.45, Math.min(0.45, b.y * 0.035)) - crab * 0.85);
      pull(w.rests && looking(r) ? "oars" : "give way");
      return { helm, orders };
    }
    if (r.stage === "break") {
      if (since === 0) { since = r.t; heavies = 0; }
      if (w.hail && r.hailed === null && r.t > r.patrol.until) orders.push("hail");
      const smooth = !r.seas.crests.some((c) => c.heavy && c.x > b.x - 5 && c.x < b.x + 110);
      const ready = !w.stern || bowToSea(b) && offSquare(b) < 0.25;
      if (!w.waits) go = true;
      // A set has gone by, the last of it is inside of her, and he can see no other astern.
      if (!go && ready && heavies >= 2 && smooth && r.t - lastHeavy > 1 && r.t - since > 6) go = true;
      if (r.t - since > 170 && smooth && ready) go = true;
      const off = -Math.max(-0.4, Math.min(0.4, b.y * 0.04)), line = r.kedge && b.y;
      if (!go) {
        const at = r.outer + 13, head = w.stern ? Math.PI + (bowToSea(b) ? -off * 0.7 + 0.15 : 0) : off - 0.18;
        steer(head);
        if (w.stern && !bowToSea(b)) pull("oars");
        else if (w.kedge && !r.kedge && r.kedges > 0 && ready) orders.push("kedge");
        else { const out = w.stern ? "give way" : "back", inn = w.stern ? "back" : "give way"; pull(b.x < at - 5 ? out : b.x > at + 7 ? inn : r.kedge ? "oars" : Math.abs(b.y) > 8 ? out : "oars"); }
        void line;
        if (w.rests && looking(r)) { orders.splice(0); pull("oars"); }
        return { helm, orders };
      }
    }
    if (r.stage === "break" || r.stage === "in") {
      const off = -Math.max(-0.3, Math.min(0.3, b.y * 0.03)), square = next && next.in < 4;
      if (w.stern) { steer(Math.PI + (square ? slant : off + 0.1)); pull(next && next.in < 3.2 ? (r.kedge ? "oars" : "give way") : "back"); return { helm, orders }; }
      steer(square ? slant : off - 0.1);
      pull(!w.backs ? "pull hard" : next && next.in < (kind === "hasty" ? 2 : 4.4) && next.in > -0.3 ? (-b.vx > 0.35 ? "back" : "oars") : kind === "expert" && coming.length === 0 && b.breath > 0.4 ? "pull hard" : "give way");
      return { helm, orders };
    }
    if (r.stage === "ashore") {
      steer(b.heading > Math.PI / 2 || w.stern ? Math.PI : 0);
      if (r.bag === "adrift" && r.fetching === null) orders.push(coming.some((s) => s.c.heavy) && w.picks ? "let it go" : "after it");
      const clear = !w.picks || !r.seas.crests.some((c) => c.heavy && c.x > b.x - 4 && c.x < b.x + 34) || r.t > r.patrol.back - 20;
      if (inHand(r) && !r.going && r.fetching === null && r.bag !== "adrift") {
        if (nextOver(r)) { if (clear) orders.push("over"); } else {
          steer(Math.PI);
          if (bowToSea(b) && offSquare(b) < 0.3 && (!w.waits || !r.seas.crests.some((c) => c.heavy && c.x > b.x && c.x < b.x + 60) || r.t > r.patrol.back)) orders.push(w.backs ? "give way" : "pull hard");
        }
      }
      return { helm, orders };
    }
    if (r.stage === "out") {
      steer(Math.PI + (next && next.in < 4 ? slant : b.y * 0.012));
      if (left === 0) left = r.t;
      // Inside of the place where they fall there is only the white water of them: there he waits for the smooth, and goes through it hard.
      const inside = b.x > r.outer * 0.5 && b.x < r.outer * 0.68, set = r.seas.crests.some((c) => c.heavy && c.x > b.x + 4 && c.x < b.x + 125);
      if (w.waits && inside && set && r.outer > 40 && r.t - left < 95) pull(b.x > r.outer * 0.62 || b.vx > 0.7 ? "oars" : "give way");
      else pull(!w.waits ? "pull hard" : b.breath > 0.2 ? "pull hard" : "give way");
    }
    return { helm, orders };
  };
}
