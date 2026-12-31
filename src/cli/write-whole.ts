/**
 * A file written whole or not at all: beside itself, and then put in its own place in one step. A save written straight over the old one is empty for a moment, and whoever read it then, or a crash or a
 * full disk, lost the career that was in it (found 2026-12-31). Everything that keeps a player's save goes by this. On the public site a rename is the stand-in's (tools/site/shims/fs.ts).
 */
import { renameSync, rmSync, writeFileSync } from "node:fs";

/** `write`: how it is written, for a test of one that fails. */
export function writeWhole(file: string, data: string | Uint8Array, write: (to: string, data: string | Uint8Array) => void = writeFileSync): void {
  // By the program's own number, so that two games on one save do not take each other's away.
  const beside = `${file}.${process.pid ?? 0}.new`;
  try { write(beside, data); renameSync(beside, file); } catch (err) { rmSync(beside, { force: true }); throw err; }
}
