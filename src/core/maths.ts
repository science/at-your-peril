/**
 * The sums that the language leaves to each browser, done here, so that the same orders give the same game everywhere (docs/design/sharing-the-game.md; T296).
 *
 * `+ - * /`, `Math.sqrt`, `abs`, `floor`, `round`, `min`, `max` and the like are laid down to the last digit by the standard. `Math.sin`, `exp`, `pow`, `hypot` and the rest of those below are
 * not: they differ in the last digit between Chromium, Firefox and Safari, and may between versions of one. A game is a long chain of such sums, and a last digit becomes another game.
 * So nothing in `src` calls `Math`'s (test/architecture.test.ts): `import * as Maths from "../core/maths.ts"`, and `Maths.sin(x)`. `x ** 2` may stand, being `x * x` everywhere; any
 * other power is `Maths.pow`.
 *
 * Everything here is made of exact steps only. The methods are published ones, and those that Node 24 itself uses, so that the game as it was before is the game as it is:
 *  - all but `hypot` and `pow` are Sun's fdlibm, as V8 has it (src/base/ieee754.cc). Its tests of the high word of a double are written here as comparisons with the number that has
 *    that high word: they part the numbers at the same places, and are quicker;
 *  - `hypot` is V8's (src/builtins/math.tq);
 *  - `pow` is Arm's, which is also glibc's: tables in maths-tables.ts. Where glibc has the processor multiply and add with one rounding, the same is done here in exact pieces.
 *
 * Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved. Developed at SunSoft, a Sun Microsystems, Inc. business. Permission to use, copy, modify, and distribute this software is
 * freely granted, provided that this notice is preserved. Copyright 2006-2016 the V8 project authors (BSD licence). Copyright (c) 1999-2022, Arm Limited (MIT licence). The licences in full:
 * maths-notices.txt, which the public site's page of credits has too.
 */
import { EXP_SCALE, EXP_TAIL, LOG_C, LOG_C_TAIL, LOG_INVC } from "./maths-tables.ts";

/** One double, and its two halves: [0] the low word, [1] the high. (Every machine that runs a browser keeps the low word first.) Working space: nothing is kept in it from one call to the next. */
const F = new Float64Array(1), W = new Int32Array(F.buffer);
/** What `reduce` leaves: the angle less so many quarter turns, and what was lost in rounding it. */
const Y = new Float64Array(2);

/** 2^k is POW2[k + 1074], for every k that a double can hold. */
const POW2 = Float64Array.from({ length: 2098 }, (_, i) => { let p = 1; for (let k = i - 1074; k > 0; k--) p *= 2; for (let k = i - 1074; k < 0; k++) p /= 2; return p; });
const two = (k: number): number => POW2[k + 1074]!;

/** The number with the low half of its digits taken off. */
function head(x: number): number { F[0] = x; W[0] = 0; return F[0]!; }
const highWord = (x: number): number => { F[0] = x; return W[1]!; };

// ---- Angles

const PIO2_1 = 1.57079632673412561417e+00, PIO2_1T = 6.07710050650619224932e-11, PIO2_2 = 6.07710050630396597660e-11, PIO2_2T = 2.02226624879595063154e-21;
const PIO2_3 = 2.02226624871116645580e-21, PIO2_3T = 8.47842766036889956997e-32, INV_PIO2 = 6.36619772367581382433e-01;
/** The high words of the first 32 quarter turns. */
const NPIO2_HIGH = new Int32Array([
  0x3ff921fb, 0x400921fb, 0x4012d97c, 0x401921fb, 0x401f6a7a, 0x4022d97c, 0x4025fdbb, 0x402921fb, 0x402c463a, 0x402f6a7a, 0x4031475c, 0x4032d97c, 0x40346b9c, 0x4035fdbb, 0x40378fdb, 0x403921fb,
  0x403ab41b, 0x403c463a, 0x403dd85a, 0x403f6a7a, 0x40407e4c, 0x4041475c, 0x4042106c, 0x4042d97c, 0x4043a28c, 0x40446b9c, 0x404534ac, 0x4045fdbb, 0x4046c6cb, 0x40478fdb, 0x404858eb, 0x404921fb,
]);
/** 2/π, twenty-four binary digits at a time. */
const TWO_OVER_PI = new Int32Array([
  0xa2f983, 0x6e4e44, 0x1529fc, 0x2757d1, 0xf534dd, 0xc0db62, 0x95993c, 0x439041, 0xfe5163, 0xabdebb, 0xc561b7, 0x246e3a, 0x424dd2, 0xe00649, 0x2eea09, 0xd1921c, 0xfe1deb, 0x1cb129, 0xa73ee8,
  0x8235f5, 0x2ebb44, 0x84e99c, 0x7026b4, 0x5f7e41, 0x3991d6, 0x398353, 0x39f49c, 0x845f8b, 0xbdf928, 0x3b1ff8, 0x97ffde, 0x05980f, 0xef2f11, 0x8b5a0a, 0x6d1f6d, 0x367ecf, 0x27cb09, 0xb74f46,
  0x3f669e, 0x5fea2d, 0x7527ba, 0xc7ebe5, 0xf17b3d, 0x0739f7, 0x8a5292, 0xea6bfb, 0x5fb11f, 0x8d5d08, 0x560330, 0x46fc7b, 0x6babf0, 0xcfbc20, 0x9af436, 0x1da9e3, 0x91615e, 0xe61b08, 0x659985,
  0x5f14a0, 0x68408d, 0xffd880, 0x4d7327, 0x310606, 0x1556ca, 0x73a8c9, 0x60e27b, 0xc08c6b,
]);
/** π/2, twenty-four binary digits at a time. */
const PIO2 = [
  1.57079625129699707031e+00, 7.54978941586159635335e-08, 5.39030252995776476554e-15, 3.28200341580791294123e-22, 1.27065575308067607349e-29, 1.22933308981111328932e-36,
  2.73370053816464559624e-44, 2.16741683877804819444e-51,
];

/** Less of an angle than this left over from its quarter turns, as a part of it, and more of π is wanted than sin and cos have to hand: `reduce` has it. */
const ENOUGH = 0.0000152587890625;

/** An angle past an eighth of a turn, finite: the quarter turns in it, and the rest in Y. */
function reduce(x: number): number {
  const a = Math.abs(x);
  let n: number, y0: number, r: number, w: number;
  if (a < 2.3561935424804688) { // three eighths of a turn
    n = 1; r = a - PIO2_1; w = PIO2_1T;
    if (a >= 1.570796012878418 && a < 1.5707969665527344) { r -= PIO2_2; w = PIO2_2T; } // hard by a quarter
    y0 = r - w;
  } else if (a < 1647100) {
    n = (a * INV_PIO2 + 0.5) | 0;
    r = a - n * PIO2_1; w = n * PIO2_1T; y0 = r - w;
    // So much may have gone in the subtraction that more of π is wanted.
    if (Math.abs(y0) < a * ENOUGH) {
      const ix = highWord(a), j = ix >> 20;
      if (!(n < 32 && ix !== NPIO2_HIGH[n - 1]) && j - ((highWord(y0) >> 20) & 0x7ff) > 16) {
        let t = r;
        w = n * PIO2_2; r = t - w; w = n * PIO2_2T - ((t - r) - w); y0 = r - w;
        if (j - ((highWord(y0) >> 20) & 0x7ff) > 49) { t = r; w = n * PIO2_3; r = t - w; w = n * PIO2_3T - ((t - r) - w); y0 = r - w; }
      }
    }
  } else {
    n = reduceHuge(a);
    if (x < 0) { Y[0] = -Y[0]!; Y[1] = -Y[1]!; return -n; }
    return n;
  }
  const y1 = (r - y0) - w;
  if (x < 0) { Y[0] = -y0; Y[1] = -y1; return -n; }
  Y[0] = y0; Y[1] = y1;
  return n;
}

/** The same for an angle of more than a million: by as many digits of 2/π as it takes. */
function reduceHuge(a: number): number {
  const e0 = (highWord(a) >> 20) - 1046, x: number[] = [];
  let z = e0 > 1000 ? a / two(1000) / two(e0 - 1000) : a / two(e0);
  for (let i = 0; i < 2; i++) { x[i] = Math.trunc(z); z = (z - x[i]!) * 16777216; }
  x[2] = z;
  let nx = 3;
  while (x[nx - 1] === 0) nx--;
  const JK = 4, jx = nx - 1, jv = Math.max(0, Math.trunc((e0 - 3) / 24));
  let q0 = e0 - 24 * (jv + 1), jz = JK, n = 0, ih = 0;
  const f: number[] = [], q: number[] = [], iq: number[] = [], fq: number[] = [];
  const term = (i: number): number => { let fw = 0; for (let j = 0; j <= jx; j++) fw += x[j]! * f[jx + i - j]!; return fw; };
  for (let i = 0; i <= jx + JK; i++) { const j = jv - jx + i; f[i] = j < 0 ? 0 : TWO_OVER_PI[j]!; }
  for (let i = 0; i <= JK; i++) q[i] = term(i);
  for (;;) {
    z = q[jz]!;
    for (let i = 0, j = jz; j > 0; i++, j--) { const fw = Math.trunc(5.96046447753906250000e-08 * z); iq[i] = Math.trunc(z - 16777216 * fw); z = q[j - 1]! + fw; }
    z = z * two(q0);
    z -= 8 * Math.floor(z * 0.125);
    n = Math.trunc(z); z -= n; ih = 0;
    if (q0 > 0) { const i = iq[jz - 1]! >> (24 - q0); n += i; iq[jz - 1]! -= i << (24 - q0); ih = iq[jz - 1]! >> (23 - q0); }
    else if (q0 === 0) ih = iq[jz - 1]! >> 23;
    else if (z >= 0.5) ih = 2;
    if (ih > 0) {
      n += 1;
      let carry = 0;
      for (let i = 0; i < jz; i++) { const j = iq[i]!; if (carry === 0) { if (j !== 0) { carry = 1; iq[i] = 0x1000000 - j; } } else iq[i] = 0xffffff - j; }
      if (q0 === 1) iq[jz - 1]! &= 0x7fffff; else if (q0 === 2) iq[jz - 1]! &= 0x3fffff;
      if (ih === 2) { z = 1 - z; if (carry !== 0) z -= two(q0); }
    }
    if (z !== 0) break;
    let any = 0;
    for (let i = jz - 1; i >= JK; i--) any |= iq[i]!;
    if (any !== 0) break;
    let k = 1;
    while (JK >= k && iq[JK - k] === 0) k++;
    for (let i = jz + 1; i <= jz + k; i++) { f[jx + i] = TWO_OVER_PI[jv + i]!; q[i] = term(i); }
    jz += k;
  }
  if (z === 0) { jz -= 1; q0 -= 24; while (iq[jz] === 0) { jz--; q0 -= 24; } }
  else {
    z = z * two(-q0);
    if (z >= 16777216) { const fw = Math.trunc(5.96046447753906250000e-08 * z); iq[jz] = Math.trunc(z - 16777216 * fw); jz += 1; q0 += 24; iq[jz] = fw; }
    else iq[jz] = Math.trunc(z);
  }
  let fw = two(q0);
  for (let i = jz; i >= 0; i--) { q[i] = fw * iq[i]!; fw *= 5.96046447753906250000e-08; }
  for (let i = jz; i >= 0; i--) { let s = 0; for (let k = 0; k <= JK && k <= jz - i; k++) s += PIO2[k]! * q[i + k]!; fq[jz - i] = s; }
  fw = 0;
  for (let i = jz; i >= 0; i--) fw += fq[i]!;
  Y[0] = ih === 0 ? fw : -fw;
  fw = fq[0]! - fw;
  for (let i = 1; i <= jz; i++) fw += fq[i]!;
  Y[1] = ih === 0 ? fw : -fw;
  return n & 7;
}

const S1 = -1.66666666666666324348e-01, S2 = 8.33333333332248946124e-03, S3 = -1.98412698298579493134e-04, S4 = 2.75573137070700676789e-06, S5 = -2.50507602534068634195e-08, S6 = 1.58969099521155010221e-10;
/** The sine of x + y, x within an eighth of a turn and y its small remainder. */
function sinOf(x: number, y: number): number {
  if (Math.abs(x) < 7.450580596923828e-9) return x;
  const z = x * x, v = z * x, r = S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)));
  return x - ((z * (0.5 * y - v * r) - y) - v * S1);
}
const C1 = 4.16666666666666019037e-02, C2 = -1.38888888888741095749e-03, C3 = 2.48015872894767294178e-05, C4 = -2.75573143513906633035e-07, C5 = 2.08757232129817482790e-09, C6 = -1.13596475577881948265e-11;
/** And the cosine. */
function cosOf(x: number, y: number): number {
  const a = Math.abs(x);
  if (a < 7.450580596923828e-9) return 1;
  const z = x * x, r = z * (C1 + z * (C2 + z * (C3 + z * (C4 + z * (C5 + z * C6)))));
  if (a < 0.2999999523162842) return 1 - (0.5 * z - (z * r - x * y));
  // A quarter of it, to twenty binary digits.
  const qx = a >= 0.7812504768371582 ? 0.28125 : a < 0.5 ? Math.floor(a * 4194304) / 16777216 : Math.floor(a * 2097152) / 8388608;
  return (1 - qx) - ((0.5 * z - qx) - (z * r - x * y));
}

export function sin(x: number): number {
  const a = Math.abs(x);
  if (a < 0.7853984832763672) {
    if (a < 7.450580596923828e-9) return x;
    const z = x * x, v = z * x;
    return x + v * (S1 + z * (S2 + z * (S3 + z * (S4 + z * (S5 + z * S6)))));
  }
  // Nearly every angle there is comes this way: what `reduce` does, done here without the call.
  let n = 0, y0 = 0, y1 = 0;
  if (a < 1647100) { n = (a * INV_PIO2 + 0.5) | 0; const r = a - n * PIO2_1, w = n * PIO2_1T; y0 = r - w; y1 = (r - y0) - w; }
  if (!(Math.abs(y0) >= a * ENOUGH)) {
    if (!(a < Infinity)) return NaN;
    n = reduce(a); y0 = Y[0]!; y1 = Y[1]!;
  }
  const s = (n & 1) === 0 ? sinOf(y0, y1) : cosOf(y0, y1);
  return (n & 2) !== 0 === x < 0 ? s : -s;
}

export function cos(x: number): number {
  const a = Math.abs(x);
  if (a < 0.7853984832763672) return cosOf(a, 0);
  let n = 0, y0 = 0, y1 = 0;
  if (a < 1647100) { n = (a * INV_PIO2 + 0.5) | 0; const r = a - n * PIO2_1, w = n * PIO2_1T; y0 = r - w; y1 = (r - y0) - w; }
  if (!(Math.abs(y0) >= a * ENOUGH)) {
    if (!(a < Infinity)) return NaN;
    n = reduce(a); y0 = Y[0]!; y1 = Y[1]!;
  }
  const c = (n & 1) === 0 ? cosOf(y0, y1) : sinOf(y0, y1);
  return ((n + 1) & 2) !== 0 ? -c : c;
}

const T0 = 3.33333333333334091986e-01, T1 = 1.33333333333201242699e-01, T2 = 5.39682539762260521377e-02, T3 = 2.18694882948595424599e-02, T4 = 8.86323982359930005737e-03, T5 = 3.59207910759131235356e-03;
const T6 = 1.45620945432529025516e-03, T7 = 5.88041240820264096874e-04, T8 = 2.46463134818469906812e-04, T9 = 7.81794442939557092300e-05, T10 = 7.14072491382608190305e-05, T11 = -1.85586374855275456654e-05, T12 = 2.59073051863633712884e-05;
/** The tangent of x + y, or less one over it. */
function tanOf(x: number, y: number, over: boolean): number {
  const a = Math.abs(x), below = x < 0;
  if (a < 3.725290298461914e-9) {
    if (!over) return x;
    if (a === 0 && y === 0) return -1 / x;
    const w = x + y;
    return lessOneOver(w, y - (head(w) - x));
  }
  const far = a >= 0.6743354797363281;
  if (far) { if (below) { x = -x; y = -y; } x = (7.85398163397448278999e-01 - x) + (3.06161699786838301793e-17 - y); y = 0; }
  const z = x * x, w = z * z;
  let r = T1 + w * (T3 + w * (T5 + w * (T7 + w * (T9 + w * T11))));
  const v = z * (T2 + w * (T4 + w * (T6 + w * (T8 + w * (T10 + w * T12))))), s = z * x;
  r = y + z * (s * (r + v) + y); r += T0 * s;
  const t = x + r;
  if (far) { const k = over ? -1 : 1; return (below ? -1 : 1) * (k - 2 * (x - (t * t / (t + k) - r))); }
  return over ? lessOneOver(t, r - (head(t) - x)) : t;
}
/** -1 / w, with care: `v` is what w's head leaves of the true sum. */
function lessOneOver(w: number, v: number): number {
  const a = -1 / w, t = head(a), s = 1 + t * head(w);
  return t + a * (s + t * v);
}

export function tan(x: number): number {
  const a = Math.abs(x);
  if (a < 0.7853984832763672) return tanOf(x, 0, false);
  if (!(a < Infinity)) return NaN;
  const n = reduce(x);
  return tanOf(Y[0]!, Y[1]!, (n & 1) === 1);
}

const PIO2_HI = 1.57079632679489655800e+00, PIO2_LO = 6.12323399573676603587e-17;
/** The part that asin and acos have in common. */
const arcPart = (z: number): number =>
  (z * (1.66666666666666657415e-01 + z * (-3.25565818622400915405e-01 + z * (2.01212532134862925881e-01 + z * (-4.00555345006794114027e-02 + z * (7.91534994289814532176e-04 + z * 3.47933107596021167570e-05)))))) /
  (1 + z * (-2.40339491173441421878e+00 + z * (2.02094576023350569471e+00 + z * (-6.88283971605453293030e-01 + z * 7.70381505559019352791e-02))));

export function asin(x: number): number {
  const a = Math.abs(x);
  if (a < 0.5) return a < 7.450580596923828e-9 ? x : x + x * arcPart(x * x);
  if (!(a < 1)) return a === 1 ? x * PIO2_HI + x * PIO2_LO : NaN;
  const t = (1 - a) * 0.5, s = Math.sqrt(t), r = arcPart(t);
  let y: number;
  if (a >= 0.9749999046325684) y = PIO2_HI - (2 * (s + s * r) - PIO2_LO);
  else {
    const w = head(s), c = (t - w * w) / (s + w);
    y = 7.85398163397448278999e-01 - ((2 * s * r - (PIO2_LO - 2 * c)) - (7.85398163397448278999e-01 - 2 * w));
  }
  return x > 0 ? y : -y;
}

export function acos(x: number): number {
  const a = Math.abs(x);
  if (a < 0.5) return a < 6.938900521352129e-18 ? PIO2_HI + PIO2_LO : PIO2_HI - (x - (PIO2_LO - x * arcPart(x * x)));
  if (!(a < 1)) return x === 1 ? 0 : x === -1 ? Math.PI + 2 * PIO2_LO : NaN;
  const z = (1 - a) * 0.5, s = Math.sqrt(z), r = arcPart(z);
  if (x < 0) return Math.PI - 2 * (s + (r * s - PIO2_LO));
  const df = head(s), c = (z - df * df) / (s + df);
  return 2 * (df + (r * s + c));
}

/** The arc tangent of a number not below nothing. */
function atanOf(a: number): number {
  let hi = 0, lo = 0, x = a;
  if (a >= 0.4375) {
    if (a < 1.1875) {
      if (a < 0.6875) { hi = 4.63647609000806093515e-01; lo = 2.26987774529616870924e-17; x = (2 * a - 1) / (2 + a); }
      else { hi = 7.85398163397448278999e-01; lo = 3.06161699786838301793e-17; x = (a - 1) / (a + 1); }
    } else if (a < 2.4375) { hi = 9.82793723247329054082e-01; lo = 1.39033110312309984516e-17; x = (a - 1.5) / (1 + 1.5 * a); }
    else if (a < 73786976294838206464) { hi = PIO2_HI; lo = PIO2_LO; x = -1 / a; }
    else return PIO2_HI + PIO2_LO;
  } else if (a < 7.450580596923828e-9) return a;
  const z = x * x, w = z * z;
  const s1 = z * (3.33333333333329318027e-01 + w * (1.42857142725034663711e-01 + w * (9.09088713343650656196e-02 + w * (6.66107313738753120669e-02 + w * (4.97687799461593236017e-02 + w * 1.62858201153657823623e-02)))));
  const s2 = w * (-1.99999999998764832476e-01 + w * (-1.11111104054623557880e-01 + w * (-7.69187620504482999495e-02 + w * (-5.83357013379057348645e-02 + w * -3.65315727442169155270e-02))));
  return a < 0.4375 ? x - x * (s1 + s2) : hi - ((x * (s1 + s2) - lo) - x);
}

export function atan(x: number): number { return x > 0 ? atanOf(x) : x < 0 ? -atanOf(-x) : x; }

const PI_LO = 1.2246467991473531772e-16;
export function atan2(y: number, x: number): number {
  const q = Math.abs(y / x);
  let z: number;
  if (q > 1e-17 && q < 1e17) z = atanOf(q);
  else {
    // One is nothing, or without end, or beyond all measure of the other; or one is no number.
    if (x !== x || y !== y) return NaN;
    const west = x < 0 || Object.is(x, -0), south = y < 0 || Object.is(y, -0);
    let a: number;
    if (y === 0) return west ? (south ? -Math.PI : Math.PI) : y;
    if (x === 0) a = PIO2_HI;
    else if (x === Infinity || x === -Infinity) a = y === Infinity || y === -Infinity ? (west ? 3 * 7.8539816339744827900e-01 : 7.8539816339744827900e-01) : west ? Math.PI : 0;
    else if (y === Infinity || y === -Infinity) a = PIO2_HI;
    else {
      const k = ((highWord(y) & 0x7fffffff) - (highWord(x) & 0x7fffffff)) >> 20;
      a = k > 60 ? PIO2_HI + 0.5 * PI_LO : west && k < -60 ? 0 : atanOf(q);
      if (west && k <= 60) a = Math.PI - (a - PI_LO);
    }
    return south ? -a : a;
  }
  if (x < 0) return y < 0 ? (z - PI_LO) - Math.PI : Math.PI - (z - PI_LO);
  return y < 0 ? -z : z;
}

// ---- Lengths

export function hypot(x: number, y: number, z?: number): number {
  const a = Math.abs(x), b = Math.abs(y);
  if (z === undefined) {
    if (a === Infinity || b === Infinity) return Infinity;
    const long = a < b ? b : a, r = (a < b ? a : b) / long;
    return long > 0 ? Math.sqrt(1 + r * r) * long : a + b;
  }
  const c = Math.abs(z);
  if (a === Infinity || b === Infinity || c === Infinity) return Infinity;
  const long = Math.max(a, b, c);
  if (!(long > 0)) return long;
  const ra = a / long, rb = b / long, rc = c / long, pa = ra * ra, pb = rb * rb;
  return Math.sqrt(pa + pb + (rc * rc - ((pa + pb) - pa - pb))) * long;
}

// ---- Growth and its logarithm

const LN2_HI = 6.93147180369123816490e-01, LN2_LO = 1.90821492927058770002e-10, INV_LN2 = 1.44269504088896338700e+00;
export function exp(x: number): number {
  const a = Math.abs(x);
  let hi = 0, lo = 0, k = 0, r = x;
  if (a >= 0.3465735912322998) {
    if (a >= 709.7822265625) {
      if (x > 7.09782712893383973096e+02) return Infinity;
      if (x < -7.45133219101941108420e+02) return 0;
    }
    if (a < 1.0397205352783203) {
      if (x === 1) return Math.E;
      if (x > 0) { hi = x - LN2_HI; lo = LN2_LO; k = 1; } else { hi = x + LN2_HI; lo = -LN2_LO; k = -1; }
    } else { k = (INV_LN2 * x + (x < 0 ? -0.5 : 0.5)) | 0; hi = x - k * LN2_HI; lo = k * LN2_LO; }
    r = hi - lo;
  } else if (a < 3.725290298461914e-9) return 1 + x;
  else if (x !== x) return NaN;
  const t = r * r, c = r - t * (1.66666666666666019037e-01 + t * (-2.77777777770155933842e-03 + t * (6.61375632143793436117e-05 + t * (-1.65339022054652515390e-06 + t * 4.13813679705723846039e-08))));
  if (k === 0) return 1 - ((r * c) / (c - 2) - r);
  const y = 1 - ((lo - (r * c) / (2 - c)) - hi);
  if (k >= -1021) return k === 1024 ? y * 2 * 8.98846567431157953865e+307 : y * two(k);
  return y * two(k + 1000) * 9.33263618503218878990e-302;
}

const Q1 = -3.33333333333331316428e-02, Q2 = 1.58730158725481460165e-03, Q3 = -7.93650757867487942473e-05, Q4 = 4.00821782732936239552e-06, Q5 = -2.01099218183624371326e-07;
/** exp(x) - 1, for x between -44 and 44 (for tanh and cosh alone). */
function expm1(x: number): number {
  const a = Math.abs(x);
  let c = 0, k = 0;
  if (a < 5.551115123125783e-17) return x;
  if (a >= 38.81622314453125 && x < 0) return -1;
  if (a >= 0.3465735912322998) {
    let hi: number, lo: number;
    if (a < 1.0397205352783203) { if (x > 0) { hi = x - LN2_HI; lo = LN2_LO; k = 1; } else { hi = x + LN2_HI; lo = -LN2_LO; k = -1; } }
    else { k = (INV_LN2 * x + (x < 0 ? -0.5 : 0.5)) | 0; hi = x - k * LN2_HI; lo = k * LN2_LO; }
    x = hi - lo; c = (hi - x) - lo;
  }
  const hfx = 0.5 * x, hxs = x * hfx, r1 = 1 + hxs * (Q1 + hxs * (Q2 + hxs * (Q3 + hxs * (Q4 + hxs * Q5)))), t = 3 - r1 * hfx;
  let e = hxs * ((r1 - t) / (6 - x * t));
  if (k === 0) return x - (x * e - hxs);
  e = x * (e - c) - c; e -= hxs;
  if (k === -1) return 0.5 * (x - e) - 0.5;
  if (k === 1) return x < -0.25 ? -2 * (e - (x + 0.5)) : 1 + 2 * (x - e);
  if (k <= -2 || k > 56) return (1 - (e - x)) * two(k) - 1;
  if (k < 20) return ((1 - two(-k)) - (e - x)) * two(k);
  return ((x - (e + two(-k))) + 1) * two(k);
}

const LG1 = 6.666666666666735130e-01, LG2 = 3.999999999940941908e-01, LG3 = 2.857142874366239149e-01, LG4 = 2.222219843214978396e-01, LG5 = 1.818357216161805012e-01, LG6 = 1.531383769920937332e-01, LG7 = 1.479819860511658591e-01;
export function log(x: number): number {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return x;
  let k = 0;
  if (x < 2.2250738585072014e-308) { k = -54; x *= 18014398509481984; }
  let hx = highWord(x);
  const e = (hx >> 20) - 1023;
  hx &= 0xfffff;
  // The number becomes 2^k times one between 0.7 and 1.4.
  const up = ((hx + 0x95f64) & 0x100000) >> 20;
  x *= two(-e - up);
  k += e + up;
  const f = x - 1;
  if ((0xfffff & (2 + hx)) < 3) {
    if (f === 0) return k === 0 ? 0 : k * LN2_HI + k * LN2_LO;
    const R = f * f * (0.5 - 0.33333333333333333 * f);
    return k === 0 ? f - R : k * LN2_HI - ((R - k * LN2_LO) - f);
  }
  const s = f / (2 + f), z = s * s, w = z * z, R = z * (LG1 + w * (LG3 + w * (LG5 + w * LG7))) + w * (LG2 + w * (LG4 + w * LG6));
  if (((hx - 0x6147a) | (0x6b851 - hx)) > 0) {
    const h = 0.5 * f * f;
    return k === 0 ? f - (h - s * (h + R)) : k * LN2_HI - ((h - (s * (h + R) + k * LN2_LO)) - f);
  }
  return k === 0 ? f - s * (f - R) : k * LN2_HI - ((s * (f - R) - k * LN2_LO) - f);
}

export function log2(x: number): number {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return x;
  if (x === 1) return 0;
  let k = 0;
  if (x < 2.2250738585072014e-308) { k = -54; x *= 18014398509481984; }
  const hx = highWord(x), e = (hx >> 20) - 1023, up = (((hx & 0xfffff) + 0x95f64) & 0x100000) >> 20;
  x *= two(-e - up);
  k += e + up;
  const f = x - 1, h = 0.5 * f * f, s = f / (2 + f), z = s * s, w = z * z;
  const r = s * (h + (z * (LG1 + w * (LG3 + w * (LG5 + w * LG7))) + w * (LG2 + w * (LG4 + w * LG6))));
  const hi = head(f - h), lo = (f - hi) - h + r, vh = hi * 1.44269504072144627571e+00, sum = k + vh;
  return ((lo + hi) * 1.67517131648865118353e-10 + lo * 1.44269504072144627571e+00 + ((k - sum) + vh)) + sum;
}

export function log10(x: number): number {
  if (!(x > 0)) return x === 0 ? -Infinity : NaN;
  if (x === Infinity) return x;
  if (x === 1) return 0;
  let k = 0;
  if (x < 2.2250738585072014e-308) { k = -54; x *= 18014398509481984; }
  const e = (highWord(x) >> 20) - 1023;
  k += e;
  const i = k < 0 ? 1 : 0, y = k + i;
  // Between 1 and 2, or half of that for a number below 1.
  x *= two(-e - i);
  return (y * 3.69423907715893078616e-13 + 4.34294481903251816668e-01 * log(x)) + y * 3.01029995663611771306e-01;
}

export function cbrt(x: number): number {
  const a = Math.abs(x);
  if (!(a > 0 && a < Infinity)) return x;
  // Roughly, by a third of its exponent; then by a polynomial, to 23 binary digits; then by one step of Newton's.
  F[0] = a < 2.2250738585072014e-308 ? a * 18014398509481984 : a;
  W[1] = Math.floor(W[1]! / 3) + (a < 2.2250738585072014e-308 ? 696219795 : 715094163); W[0] = 0;
  let t = F[0]!, r = (t * t) * (t / a);
  t = t * ((1.87595182427177009643 + r * (-1.88497979543377169875 + r * 1.621429720105354466140)) + ((r * r) * r) * (-0.758397934778766047437 + r * 0.145996192886612446982));
  F[0] = t;
  const low = W[0]! >>> 0;
  if (low >= 0x80000000) W[1] = W[1]! + 1;
  W[0] = (low + 0x80000000) & 0xc0000000;
  t = F[0]!;
  r = a / (t * t);
  r = (r - t) / (t + t + r);
  t = t + t * r;
  return x < 0 ? -t : t;
}

export function tanh(x: number): number {
  const a = Math.abs(x);
  if (x !== x) return NaN;
  if (a < 3.725290298461914e-9) return x;
  let z = 1;
  if (a < 1) { const t = expm1(-2 * a); z = -t / (t + 2); } else if (a < 22) { const t = expm1(2 * a); z = 1 - 2 / (t + 2); }
  return x < 0 ? -z : z;
}

export function cosh(x: number): number {
  const a = Math.abs(x);
  if (a < 0.3465735912322998) { const t = expm1(a), w = 1 + t; return a < 2.7755575615628914e-17 ? w : 1 + (t * t) / (w + w); }
  if (a < 22) { const t = exp(a); return 0.5 * t + 0.5 / t; }
  if (a < 709.7822265625) return 0.5 * exp(a);
  if (a <= 710.4758600739439) { const w = exp(0.5 * a); return 0.5 * w * w; }
  return x !== x ? NaN : Infinity;
}

// ---- Powers

/** Veltkamp's constant: a double times it, less what is lost, is the head of the double with 26 digits. */
const SPLIT = 134217729;
/** What is lost when a and b are multiplied and `p` is had (Dekker): p and this are the product exactly. */
function lost(a: number, b: number, p: number): number {
  let t = SPLIT * a;
  const ah = t - (t - a), al = a - ah;
  t = SPLIT * b;
  const bh = t - (t - b), bl = b - bh;
  return al * bl - (((p - ah * bh) - al * bh) - ah * bl);
}

export function pow(x: number, y: number): number {
  if (y === 2) return x * x;
  if (y === 0) return 1;
  let sign = 1, a = x;
  if (!(x > 0 && x < Infinity && y > -Infinity && y < Infinity)) {
    if (x !== x || y !== y) return NaN;
    const ax = Math.abs(x);
    if (y === Infinity || y === -Infinity) return ax === 1 ? NaN : (ax > 1) === (y > 0) ? Infinity : 0;
    const whole = Math.floor(y) === y, odd = whole && Math.abs(y) < 9007199254740992 && y % 2 !== 0;
    if (ax === 0 || ax === Infinity) { const z = (ax === 0) === (y > 0) ? 0 : Infinity; return odd && (x < 0 || Object.is(x, -0)) ? -z : z; }
    if (!whole) return NaN;
    if (odd) sign = -1;
    a = ax;
  }
  if (y === 0.5) return Math.sqrt(a);
  if (a === 1) return sign;
  // Beyond these the answer is 1, or nothing, or without end; within them nothing below can overflow.
  const ay = Math.abs(y);
  if (ay < 2.710505431213761e-20) return a > 1 ? 1 + y : 1 - y;
  if (ay >= 9223372036854775808) return (a > 1) === (y > 0) ? Infinity : 0;

  // The logarithm of a, in two parts: a is 2^k times z, and z is close to a c whose logarithm is in the table.
  let k = 0;
  if (a < 2.2250738585072014e-308) { a *= 4503599627370496; k = -52; }
  const from = highWord(a) - 0x3fe69555, i = (from >> 13) & 127, e = from >> 20;
  const z = a * two(-e), invc = LOG_INVC[i]!;
  k += e;
  // Exact: z in two pieces, each short enough to be multiplied without loss.
  const zh = (z + 6442450944) - 6442450944, r = (zh * invc - 1) + (z - zh) * invc;
  const t1 = k * 0.6931471805598903 + LOG_C[i]!, t2 = t1 + r, ar = -0.5 * r, ar2 = r * ar, lhi = t2 + ar2;
  const p = (r * ar2) * (-2 * 0.3333333333333339 + r * (-2 * -0.25000000000000033) + ar2 * (4 * 0.1999999998830994 + r * (4 * -0.16666666658719348) + ar2 * (-8 * 0.14286370355743763 + r * (-8 * -0.12500519079594427))));
  const llo = (k * 5.497923018708371e-14 + LOG_C_TAIL[i]!) + (t1 - t2 + r) + lost(ar, r, ar2) + (t2 - lhi + ar2) + p;
  const l = lhi + llo, tail = lhi - l + llo;

  // y times it, in two parts; and 2 to that, by the nearest 128th.
  const h = y * l, rest = lost(y, l, h) + y * tail, ah = Math.abs(h);
  if (ah < 5.551115123125783e-17) return sign * (1 + h);
  if (ah >= 1024) return h < 0 ? sign * 0 : sign * Infinity;
  const kd = (h * 184.6649652337873 + 6755399441055744) - 6755399441055744, j = kd & 127, n = (kd - j) / 128;
  const s = h - kd * 0.005415212348111709 - kd * 1.2864023111638346e-14 + rest, s2 = s * s;
  const more = EXP_TAIL[j]! + s + s2 * (0.49999999999996786 + s * 0.16666666666665886) + s2 * s2 * (0.0416666808410674 + s * 0.008333335853059549);
  const scale = EXP_SCALE[j]!, part = scale * more, sum = scale + part;
  // One rounding, of the exact sum of the two.
  const v = sum + ((scale - sum + part) + lost(scale, more, part));
  if (n > -1022 && n < 1024) return sign * v * two(n);
  if (n >= 1024) return sign * v * two(1023) * two(n - 1023);
  // Below the smallest whole double: rounded once, to the digits there is room for.
  const w = scale * two(n + 1022);
  let q = w + w * more;
  if (q < 1) { const o = 1 + q, under = 1 - o + q + (w - q + w * more); q = (o + under) - 1; }
  return sign * q * 2.2250738585072014e-308;
}
