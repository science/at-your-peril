/** As much of Node's Buffer as the game uses. */
export class Buffer extends Uint8Array<ArrayBuffer> {
  constructor(length: number) { super(new ArrayBuffer(length)); }
  static override from(d: ArrayLike<number> | Iterable<number>): Buffer { const b = new Buffer((d as ArrayLike<number>).length); b.set(d as ArrayLike<number>); return b; }
  static concat(parts: Uint8Array[]): Buffer { const b = new Buffer(parts.reduce((n, p) => n + p.length, 0)); let at = 0; for (const p of parts) { b.set(p, at); at += p.length; } return b; }
  readInt16LE(at: number): number { return ((this[at]! | (this[at + 1]! << 8)) << 16) >> 16; }
  override toString(): string { return new TextDecoder().decode(this); }
}
export default { Buffer };
