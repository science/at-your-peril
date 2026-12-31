/** node:path, for the one kind of path there is here. */
export const sep = "/";
export function normalize(p: string): string {
  const out: string[] = [];
  for (const s of p.split("/")) { if (s === "..") out.pop(); else if (s && s !== ".") out.push(s); }
  return `${p.startsWith("/") ? "/" : ""}${out.join("/")}` || ".";
}
export const join = (...p: string[]): string => normalize(p.filter(Boolean).join("/"));
export const resolve = (...p: string[]): string => { let at = "/"; for (const s of p) at = s.startsWith("/") ? s : `${at}/${s}`; return normalize(at); };
export const dirname = (p: string): string => p.slice(0, Math.max(1, p.lastIndexOf("/")));
export const basename = (p: string): string => p.slice(p.lastIndexOf("/") + 1);
export const extname = (p: string): string => /[^/](\.[^./]*)$/.exec(p)?.[1] ?? "";
export default { sep, normalize, join, resolve, dirname, basename, extname };
