/**
 * How the people hold themselves (docs/design/the-naval-view.md, "The people"): from what a man is doing, the way she lies and the
 * moment, where each of his bones is. His feet are planted, and his body stands as the world hangs and not as the deck does. Pure, so it
 * is unit tested (test/deck/fine-pose.test.ts). His own axes: x the way he faces, y up from the deck, z to his right; metres.
 */
import { Matrix4, Quaternion, Vector3 } from "three";

/** The body's bones, and one more for what he carries. */
export const BONES = 24;
export type Kind = "easy" | "folded" | "hips" | "behind" | "musket" | "glass" | "aloft" | "gun" | "wheel";

export interface Stance {
  kind: Kind;
  /** Seconds, and a number of his own (0 to 1) that keeps him from moving with his neighbour. */
  t: number;
  seed: number;
  /** Which way is up in the world, in his axes. */
  up: Vector3;
  /** Walking (0 to 1), and how far through a full pace (two steps). */
  stride: number;
  phase: number;
  /** Standing ready at it, the fall of its tackle in his hands (0 to 1); absent: not. */
  ready?: number;
  /** Down by the gun (0 to 1), and at work on it (0 to 1). */
  low: number;
  work: number;
  /** Sitting: how high his hips are above his feet's floor (m), and how far he leans forward (rad). Absent: on his feet. */
  sit?: { height: number; lean: number };
  /** In a fight on deck (../band-pose.ts, B9): his hips' height (m), how far he has stepped forward, his lean (rad) and how far each leg is swung before him (rad). Absent: not in one. */
  held?: { hip: number; on: number; lean: number; legs: readonly [number, number] };
  /** Where he turns his head (rad, + to his right). */
  look: number;
  /** Where his wrists are to be, left and right, if on something. */
  hands: [Vector3, Vector3] | null;
  /** How far his fingers are closed (rad at each joint). */
  curl: number;
}

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1);
const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const ease = (k: number) => k * k * (3 - 2 * k);
/** Slow and never quite repeating, -1 to 1. */
const drift = (t: number, s: number) => (Math.sin(t * 0.37 + s * 40) + Math.sin(t * 0.61 + s * 91) * 0.7 + Math.sin(t * 0.17 + s * 17)) / 2.7;

interface Limb { a: number; b: number; c: number; /** its bend's side as he was made */ side: Vector3; pole: Vector3; l1: number; l2: number; d1: Vector3; d2: Vector3 }

export class Bones {
  readonly at: Vector3[];
  readonly parent: number[];
  private readonly names = new Map<string, number>();
  readonly arm: [Limb, Limb];
  readonly leg: [Limb, Limb];
  /** For each hand, the line its fingers close about. */
  readonly hinge: [Vector3, Vector3];
  /** For each hand as he was made: which way its palm faces, and where a rope lies in it. */
  readonly inward: [Vector3, Vector3];
  readonly palm: [Vector3, Vector3];
  constructor(made: { name: string; parent: number; at: [number, number, number] }[]) {
    this.at = made.map((b) => new Vector3(...b.at)); this.parent = made.map((b) => b.parent); made.forEach((b, i) => this.names.set(b.name, i));
    const limb = (a: string, b: string, c: string, pole: Vector3): Limb => {
      const [i, j, k] = [this.of(a), this.of(b), this.of(c)], d1 = this.at[j]!.clone().sub(this.at[i]!), d2 = this.at[k]!.clone().sub(this.at[j]!), l1 = d1.length(), l2 = d2.length();
      return { a: i, b: j, c: k, l1, l2, d1: d1.normalize(), d2: d2.normalize(), pole, side: this.at[k]!.clone().sub(this.at[i]!).cross(pole).normalize() };
    };
    this.arm = [limb("uarmL", "farmL", "handL", v(-1, 0, -0.15)), limb("uarmR", "farmR", "handR", v(-1, 0, 0.15))];
    this.leg = [limb("thigL", "shinL", "footL", X), limb("thigR", "shinR", "footR", X)];
    const hinge = (s: "L" | "R") => {
      const h = this.at[this.of(`hand${s}`)]!, f = this.at[this.of(`fing${s}`)]!.clone().sub(h).normalize(), t = this.at[this.of(`thum${s}`)]!.clone().sub(h); t.addScaledVector(f, -t.dot(f)).normalize();
      const palm = f.clone().cross(t).multiplyScalar(s === "L" ? 1 : -1); return f.clone().cross(palm).normalize();
    };
    this.hinge = [hinge("L"), hinge("R")];
    const fingers = (s: "L" | "R") => this.at[this.of(`fing${s}`)]!.clone().sub(this.at[this.of(`hand${s}`)]!);
    this.inward = [this.hinge[0].clone().cross(fingers("L").normalize()), this.hinge[1].clone().cross(fingers("R").normalize())];
    this.palm = [this.at[this.of("handL")]!.clone().addScaledVector(fingers("L"), 0.85).addScaledVector(this.inward[0], 0.022), this.at[this.of("handR")]!.clone().addScaledVector(fingers("R"), 0.85).addScaledVector(this.inward[1], 0.022)];
  }
  of(n: string): number { const i = this.names.get(n); if (i === undefined) throw new Error(`no bone ${n}`); return i; }
}

const frame = (d: Vector3, side: Vector3, m: Matrix4) => { const s = side.clone().addScaledVector(d, -side.dot(d)).normalize(); return m.makeBasis(d, s, d.clone().cross(s)); };
/** The turn that takes one line and its side to another. */
function turnTo(d0: Vector3, s0: Vector3, d1: Vector3, s1: Vector3): Quaternion { const a = frame(d0, s0, new Matrix4()), b = frame(d1, s1, new Matrix4()); return new Quaternion().setFromRotationMatrix(b.multiply(a.transpose())); }

/** Writes each bone's place (three rows of four, taking a point of the man as he was made to where it is now) into `out` from row `o`. */
export function pose(b: Bones, s: Stance, out: Float32Array, o: number): void {
  const q: Quaternion[] = [], p: Vector3[] = [], n = b.at.length, t = s.t + s.seed * 100, low = ease(s.low), walk = s.stride * (1 - low), still = 1 - s.stride;
  const [L, R] = b.leg, up = s.up.clone().normalize();
  // He bends to her no further than a man can.
  const tilt = up.angleTo(Y); if (tilt > 0.42) up.lerpVectors(Y, up, 0.42 / tilt).normalize();

  // --- Where his body is: over his feet as the world hangs, his weight on one leg and then the other.
  const root = b.of("root"), hip = b.at[root]!, shift = still * (1 - low) * 0.028 * Math.tanh(2.5 * drift(t * 0.55, s.seed)), breath = Math.sin(t * 1.55);
  const work = s.work * (1 - low), ready = (s.ready ?? 0) * (1 - low) * (1 - s.work) * (1 - walk), heave = 0.5 + 0.5 * Math.sin(t * 2.1), beat = 2 * Math.PI * s.phase;
  const height = mix(hip.y - 0.012 - 0.010 * Math.abs(shift) / 0.028 - 0.05 * work - 0.03 * ready, 0.335, low) - walk * (0.018 - 0.016 * Math.cos(2 * beat));
  const at = v(mix(hip.x + 0.012 * drift(t * 0.7, s.seed + 0.3), -0.13, low) + work * mix(0.10, -0.14, heave), height, shift);
  if (s.held) at.set(s.held.on, Math.min(hip.y - 0.012, hip.y + (s.held.hip - 0.86) - (walk ? walk * (0.018 - 0.016 * Math.cos(2 * beat)) : 0)), 0);
  if (s.sit) at.set(0, s.sit.height, 0); else { at.x += (up.x / up.y) * height * 0.95; at.z += (up.z / up.y) * height * 0.95; }

  // --- His feet: planted, or stepping.
  const foot = (l: Limb, side: -1 | 1): { at: Vector3; pitch: number } => {
    const f = b.at[l.c]!.clone(); let pitch = 0;
    if (s.sit) return { at: v(0.50 + side * 0.03 * s.seed, f.y + 0.02, side * (0.10 + 0.03 * s.seed)), pitch: 0.2 };
    // His feet as his legs are swung from his hips, bent if they will not go under him straight.
    if (s.held) { const w = s.held.legs[side < 0 ? 0 : 1]; f.x = mix(f.x + 0.86 * Math.sin(w), f.x, walk); f.z = side * 0.12; f.y = Math.max(f.y, f.y + (s.held.hip - 0.86 * Math.cos(w)) * (1 - walk)); }
    f.x += side * 0.035 * (s.seed - 0.5) * 2 * still; f.z += side * 0.02 * s.seed;
    f.lerp(v(0.03 + side * 0.05, f.y + 0.035, side * 0.15), low); pitch -= 0.45 * low;
    f.x += side * (work + 0.7 * ready) * -0.2; f.z += side * (work + ready) * 0.03;
    if (walk > 0) {
      const u = (((s.phase + (side > 0 ? 0.5 : 0)) % 1) + 1) % 1; // the first six tenths he stands on it, going back under him at the pace he makes
      let x: number, y = 0;
      if (u < 0.6) { x = 0.42 - 1.4 * u; pitch += walk * (u < 0.1 ? 0.22 * (1 - u / 0.1) : u > 0.45 ? -0.5 * ((u - 0.45) / 0.15) : 0); y = u > 0.45 ? 0.05 * ((u - 0.45) / 0.15) : 0; }
      else { const k = (u - 0.6) / 0.4; x = mix(-0.42, 0.42, ease(k)); y = 0.05 * (1 - k) + 0.09 * Math.sin(Math.PI * k); pitch += walk * mix(-0.5, 0.22, ease(k)); }
      f.x = mix(f.x, x, walk); f.y += y * walk; f.z = mix(f.z, side * 0.085, walk);
    }
    return { at: f, pitch };
  };
  const feet = [foot(L, -1), foot(R, 1)] as const;

  // --- His trunk. It stoops to the gun and to the work, and turns a little against his legs as he walks.
  const stoop = s.sit ? s.sit.lean : s.held ? s.held.lean : low * 0.62 + work * mix(0.42, -0.10, heave) + ready * (0.10 + 0.14 * s.seed) + walk * 0.05 + (s.kind === "wheel" ? 0.05 : 0) + 0.015 * drift(t, s.seed + 0.7) * still, twist = walk * 0.10 * Math.sin(beat) + still * 0.05 * drift(t * 0.6, s.seed + 0.9);
  const stand = new Quaternion().setFromUnitVectors(Y, up), turn = (stoopBy: number, twistBy: number, roll: number) => stand.clone().multiply(new Quaternion().setFromAxisAngle(Y, twistBy)).multiply(new Quaternion().setFromAxisAngle(Z, -stoopBy)).multiply(new Quaternion().setFromAxisAngle(X, roll));
  const roll = -1.6 * shift; // the hip he stands on is the higher
  const whole = (name: string, r: Quaternion) => { const i = b.of(name); q[i] = r; };
  whole("root", turn(stoop * 0.45, -twist, roll)); whole("spine", turn(stoop * 0.75, 0, roll * 0.2)); whole("chest", turn(stoop - 0.012 * breath * 0.6, twist, -roll * 0.7));
  const nod = 0.05 * drift(t * 0.9, s.seed + 0.5) - 0.02;
  whole("neck", turn(stoop * 0.55 + nod * 0.4, twist * 0.5 - s.look * 0.45, 0)); whole("head", turn(stoop * 0.15 + nod, -s.look, 0.03 * drift(t * 0.8, s.seed + 0.2)));
  // Low enough that both feet reach the deck.
  p[root] = at;
  for (let k = 0; k < 5; k++) for (const [l, f] of [[L, feet[0]], [R, feet[1]]] as const) {
    const h = b.at[l.a]!.clone().sub(hip).applyQuaternion(q[root]!).add(at), far = h.distanceTo(f.at), can = (l.l1 + l.l2) * 0.9985;
    if (far > can) at.y -= (far - can) * 1.02 / Math.max(0.5, (h.y - f.at.y) / far);
  }
  const joint = (i: number) => { const par = b.parent[i]!; return (p[i] = b.at[i]!.clone().sub(b.at[par]!).applyQuaternion(q[par]!).add(p[par]!)); };
  for (const name of ["spine", "chest", "neck", "head"]) joint(b.of(name));

  /** Two bones laid so that their end comes to `to`, bending toward `pole`. */
  const reach = (l: Limb, to: Vector3, pole: Vector3) => {
    const a = joint(l.a), line = to.clone().sub(a), far = Math.min((l.l1 + l.l2) * 0.9995, Math.max(Math.abs(l.l1 - l.l2) + 0.02, line.length())); line.normalize();
    const side = line.clone().cross(pole); if (side.lengthSq() < 1e-6) side.copy(line).cross(v(0.3, 0.2, 0.9)); side.normalize();
    const c = Math.min(1, Math.max(-1, (l.l1 * l.l1 + far * far - l.l2 * l.l2) / (2 * l.l1 * far))), toward = side.clone().cross(line).normalize(); // square to the line, on the pole's side
    if (toward.dot(pole) < 0) toward.negate();
    const d1 = line.clone().multiplyScalar(c).addScaledVector(toward, Math.sqrt(1 - c * c)), end = a.clone().addScaledVector(line, far);
    q[l.a] = turnTo(l.d1, l.side, d1, side); const e = joint(l.b), d2 = end.sub(e).normalize(); q[l.b] = turnTo(l.d2, l.side, d2, side); joint(l.c);
  };
  // --- His legs.
  [L, R].forEach((l, i) => {
    const f = feet[i]!, out_ = i ? 1 : -1; reach(l, f.at, s.sit ? v(0.5, 1, out_ * 0.25) : v(1, 0, out_ * mix(0.16, 0.55, low)));
    q[l.c] = new Quaternion().setFromAxisAngle(Y, -out_ * mix(0.10, 0.25, low)).multiply(new Quaternion().setFromAxisAngle(Z, f.pitch));
  });

  // --- His arms: `on` a thing at a place on the deck, or somewhere about his own body.
  const chest = b.of("chest"), body = (x: number, y: number, z: number) => v(x, y, z).sub(b.at[chest]!).applyQuaternion(q[chest]!).add(p[chest]!), way = (x: number, y: number, z: number) => v(x, y, z).applyQuaternion(q[chest]!);
  const swing = walk * 0.24 * Math.cos(beat), hang = (side: -1 | 1): [Vector3, Vector3] => {
    // Arms hang as the world does, whatever he does with his back.
    const sh = p[chest]!.clone().add(b.at[b.arm[side < 0 ? 0 : 1].a]!.clone().sub(b.at[chest]!).applyQuaternion(q[chest]!)), w = b.at[b.arm[side < 0 ? 0 : 1].c]!.clone().sub(b.at[b.arm[side < 0 ? 0 : 1].a]!), sw = side * swing;
    return [sh.add(v(w.x + sw + 0.03 * drift(t * 0.8, s.seed + side), w.y + Math.abs(sw) * 0.35 + 0.012, w.z + side * 0.015).applyQuaternion(stand)), way(-1, 0, side * 0.25)];
  };
  const places = (side: -1 | 1): [Vector3, Vector3] => {
    switch (s.kind) {
      case "folded": return side < 0 ? [body(0.235, 1.165, 0.075), way(-0.1, -1, -0.8)] : [body(0.225, 1.215, -0.055), way(-0.1, -1, 0.8)];
      case "hips": return [body(0.045, 1.045, side * 0.215), way(-0.55, 0, side)];
      case "behind": return side < 0 ? [body(-0.175, 0.985, 0.015), way(-0.5, 0, -1)] : [body(-0.200, 1.005, -0.01), way(-0.5, 0, 1)];
      case "musket": return side < 0 ? [body(0.135, 0.925, -0.225), way(-1, 0, -0.35)] : hang(1);
      case "glass": return side < 0 ? [body(0.235, 1.125, -0.150), way(-1, -0.5, -0.4)] : hang(1);
      case "aloft": return side > 0 ? [body(0.20, 1.62 + 0.02 * drift(t, s.seed), 0.30), way(0, -0.6, 1)] : [body(0.30, 1.25, -0.24), way(-0.3, -1, -0.5)];
      default: return hang(side);
    }
  };
  b.arm.forEach((l, i) => {
    const side = i ? 1 : -1; let [to, pole] = places(side);
    if (walk > 0 && s.kind !== "musket" && s.kind !== "glass") { const h = hang(side); to = to.lerp(h[0], walk); pole = pole.lerp(h[1], walk); }
    // At quarters, with nothing to do yet: the fall in his hands, and waiting.
    if (ready > 0) { const fall = v(0.43 + 0.06 * s.seed + side * 0.09, 0.94 + 0.05 * s.seed - side * 0.03, side * 0.06 + 0.02).add(v(at.x - hip.x, 0, at.z)); to = to.clone().lerp(fall, ease(ready)); pole = pole.clone().lerp(way(-0.5, -0.7, side), ready); }
    // Hauling on the tackle: both hands on the fall, hand by hand toward him.
    if (work > 0) { const haul = v(mix(0.62, 0.30, heave), mix(0.72, 0.98, heave), side * 0.05 + 0.02).addScaledVector(X, side * 0.07).add(v(at.x - hip.x, 0, at.z)); to = to.clone().lerp(haul, ease(work)); pole = pole.clone().lerp(way(-0.4, -0.6, side), work); }
    // Down by the gun: his forearms on his knees.
    if (low > 0) { const k = p[b.leg[i]!.b]!.clone().add(v(0.07, 0.075, -side * 0.03)); to = to.clone().lerp(k, low); pole = pole.clone().lerp(way(-0.6, 0.1, side), low); }
    if (s.sit && !s.hands) { to = p[b.leg[i]!.b]!.clone().add(v(-0.05, 0.075, -side * 0.02)); pole = way(-0.6, -0.4, side); }
    if (s.hands) { to = s.hands[i]!.clone(); pole = way(-0.35, -1, side * 0.75); }
    const S = i ? "R" : "L"; reach(l, to, pole);
    // What he holds lies in his palm, which is beyond the wrist and goes where the forearm points: the arm is laid again until the palm is there.
    if (s.hands) { const palm = b.at[b.of(`fing${S}`)]!.clone().sub(b.at[l.c]!).multiplyScalar(0.8), wrist = to.clone(); for (let k = 0; k < 8; k++) { wrist.copy(to).sub(palm.clone().applyQuaternion(q[l.b]!)); reach(l, wrist, pole); } }
    // The hand goes on from the forearm; but on a rope the palms face each other, the fingers go under it and the thumb lies along it to the gun. Half the turn is the forearm's.
    const on = b.of(`hand${S}`), rope = Math.max(work, ready) * (1 - low); q[on] = q[l.b]!.clone();
    if (rope > 0) {
      const f = b.at[b.of(`fing${S}`)]!.clone().sub(b.at[l.c]!), hold = turnTo(f, b.inward[i]!, v(0.22, -0.97, -side * 0.10), v(0, -side * 0.1, -side)), arm = b.at[l.c]!.clone().sub(b.at[l.b]!).normalize().applyQuaternion(q[l.b]!);
      const all = hold.clone().multiply(q[l.b]!.clone().invert()), about = arm.dot(v(all.x, all.y, all.z)), roll = 2 * Math.atan2(about, all.w), turn = Math.atan2(Math.sin(roll), Math.cos(roll));
      q[on].slerp(hold, rope); q[l.b]!.premultiply(new Quaternion().setFromAxisAngle(arm, turn * 0.5 * rope));
    }
    const hinge = b.hinge[i]!, close = mix(s.curl, 1.15, Math.max(work, ready, s.kind === "wheel" || s.kind === "aloft" || s.held || (s.sit && s.hands) ? 1 : 0)), bent = (r: Quaternion, a: number) => r.clone().multiply(new Quaternion().setFromAxisAngle(hinge, a));
    for (const [name, k] of [[`fing${S}`, 1], [`tips${S}`, 2.1], [`thum${S}`, 0.35]] as const) { q[b.of(name)] = bent(q[on]!, close * k); joint(b.of(name)); }
  });

  // --- Written out.
  const m = new Matrix4(), put = (i: number, r: Quaternion, from: Vector3, to: Vector3) => {
    m.makeRotationFromQuaternion(r); const e = m.elements, k = o + i * 12, x = to.x - (e[0]! * from.x + e[4]! * from.y + e[8]! * from.z), y = to.y - (e[1]! * from.x + e[5]! * from.y + e[9]! * from.z), z = to.z - (e[2]! * from.x + e[6]! * from.y + e[10]! * from.z);
    out[k] = e[0]!; out[k + 1] = e[4]!; out[k + 2] = e[8]!; out[k + 3] = x; out[k + 4] = e[1]!; out[k + 5] = e[5]!; out[k + 6] = e[9]!; out[k + 7] = y; out[k + 8] = e[2]!; out[k + 9] = e[6]!; out[k + 10] = e[10]!; out[k + 11] = z;
  };
  for (let i = 0; i < n; i++) put(i, q[i]!, b.at[i]!, p[i]!);
  // What he carries: a musket upright at his left shoulder, or a glass under his left arm.
  if (s.kind === "musket") put(n, q[chest]!.clone().multiply(new Quaternion().setFromAxisAngle(Z, 0.05)), v(0, 0, 0), body(0.105, 0.86, -0.235));
  else put(n, q[chest]!.clone().multiply(new Quaternion().setFromAxisAngle(Z, -Math.PI / 2 - 0.12)), v(0, 0, 0), body(0.09, 1.155, -0.205));
}
