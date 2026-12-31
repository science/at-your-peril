/** The files the game reads and writes, in memory: put there before the game's own modules load, and told of each write, or of a file taken away (null), so that they may be kept (src/keep.ts). */
import { Buffer } from "./buffer.ts";
const files = new Map<string, Uint8Array | string>();
/** Folders whose every file is taken to exist: the built pages, which the host serves and the game only asks after. */
const served: string[] = [];
let told: (path: string, text: string | null) => void = () => {};
const enoent = (p: string) => Object.assign(new Error(`ENOENT: no such file, open '${p}'`), { code: "ENOENT" });
const utf8 = new TextDecoder(), bytes = new TextEncoder();
export const seedFile = (path: string, data: Uint8Array | string): void => void files.set(path, data);
export const serveFolder = (path: string): void => void served.push(path);
export const onWrite = (f: typeof told): void => { told = f; };

export const existsSync = (p: string): boolean => files.has(p) || served.some((d) => p.startsWith(d)) || [...files.keys()].some((k) => k.startsWith(`${p}/`));
export function readFileSync(p: string, enc?: string): string | Buffer {
  const f = files.get(p);
  if (f === undefined) throw enoent(p);
  if (enc) return typeof f === "string" ? f : utf8.decode(f);
  return Buffer.from(typeof f === "string" ? bytes.encode(f) : f);
}
export function writeFileSync(p: string, data: string): void { files.set(p, data); told(p, data); }
export function appendFileSync(p: string, data: string): void { writeFileSync(p, `${(files.get(p) as string | undefined) ?? ""}${data}`); }
export const mkdirSync = (): void => {};
export const rmSync = (p: string): void => { if (files.delete(p)) told(p, null); };
/** Told as the new one and then the old one gone, in one breath, so that both are kept in the one transaction (src/keep.ts). */
export function renameSync(from: string, to: string): void { const f = files.get(from); if (f === undefined) throw enoent(from); writeFileSync(to, f as string); rmSync(from); }
/** The names of the files that are in the folder itself, as the careers put by are looked for (saves.ts). */
export const readdirSync = (p: string): string[] => [...files.keys()].filter((k) => k.startsWith(`${p}/`) && !k.slice(p.length + 1).includes("/")).map((k) => k.slice(p.length + 1)).sort();
export const statSync = () => ({ mtimeMs: 1, isFile: () => true, isDirectory: () => false });
const no = (what: string) => (): never => { throw new Error(`${what} is not to be had in the browser`); };
export const openSync = no("openSync"), closeSync = no("closeSync"), readSync = no("readSync"), writeSync = no("writeSync"), mkdtempSync = no("mkdtempSync");
/** node:fs/promises, all that viz-server.ts asks of it. */
export const readFile = async (p: string): Promise<string | Buffer> => readFileSync(p);
export const writeFile = async (p: string, d: string): Promise<void> => writeFileSync(p, d);
export const mkdir = async (): Promise<void> => {};
export default {};
