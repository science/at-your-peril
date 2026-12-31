/** node:crypto: a SHA-1 that answers at once (the browser's own is a promise), and randomInt. */
export function createHash(kind: string) {
  if (kind !== "sha1") throw new Error(`no ${kind} here`);
  const h = new Uint32Array([0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476, 0xc3d2e1f0]), w = new Int32Array(80), block = new Uint8Array(64);
  let held = 0, total = 0;
  const turn = (b: Uint8Array, at: number): void => {
    for (let i = 0; i < 16; i++) w[i] = (b[at + 4 * i]! << 24) | (b[at + 4 * i + 1]! << 16) | (b[at + 4 * i + 2]! << 8) | b[at + 4 * i + 3]!;
    for (let i = 16; i < 80; i++) { const x = w[i - 3]! ^ w[i - 8]! ^ w[i - 14]! ^ w[i - 16]!; w[i] = (x << 1) | (x >>> 31); }
    let a = h[0]! | 0, b2 = h[1]! | 0, c = h[2]! | 0, d = h[3]! | 0, e = h[4]! | 0;
    for (let i = 0; i < 80; i++) {
      const [f, k] = i < 20 ? [(b2 & c) | (~b2 & d), 0x5a827999] : i < 40 ? [b2 ^ c ^ d, 0x6ed9eba1] : i < 60 ? [(b2 & c) | (b2 & d) | (c & d), 0x8f1bbcdc] : [b2 ^ c ^ d, 0xca62c1d6];
      const t = (((a << 5) | (a >>> 27)) + f + e + k + w[i]!) | 0;
      e = d; d = c; c = (b2 << 30) | (b2 >>> 2); b2 = a; a = t;
    }
    h[0]! += a; h[1]! += b2; h[2]! += c; h[3]! += d; h[4]! += e;
  };
  const eat = (b: Uint8Array): void => {
    total += b.length;
    let at = 0;
    if (held) { const n = Math.min(64 - held, b.length); block.set(b.subarray(0, n), held); held += n; at = n; if (held < 64) return; turn(block, 0); held = 0; }
    for (; at + 64 <= b.length; at += 64) turn(b, at);
    block.set(b.subarray(at)); held = b.length - at;
  };
  const me = {
    update(d: string | Uint8Array) { eat(typeof d === "string" ? new TextEncoder().encode(d) : d); return me; },
    digest(_as: "hex"): string {
      const bits = total * 8, end = new Uint8Array((held < 56 ? 56 : 120) - held + 8);
      end[0] = 0x80;
      const v = new DataView(end.buffer);
      v.setUint32(end.length - 8, Math.floor(bits / 2 ** 32)); v.setUint32(end.length - 4, bits >>> 0);
      eat(end);
      return [...h].map((x) => x.toString(16).padStart(8, "0")).join("");
    },
  };
  return me;
}
export const randomInt = (a: number, b?: number): number => { const [lo, hi] = b === undefined ? [0, a] : [a, b]; return lo + (crypto.getRandomValues(new Uint32Array(1))[0]! % (hi - lo)); };
export default { createHash, randomInt };
