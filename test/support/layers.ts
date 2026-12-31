/**
 * Layer ranks for the dependency rule (see docs/design/milestone-1-a-ship-that-sails.md).
 * A module may import only from its own layer or lower ones.
 */
export const LAYER_RANK: Record<string, number> = {
  core: 0,
  weather: 1,
  sea: 1,
  ship: 1,
  objects: 1,
  coast: 1,
  sailing: 2,
  contact: 2,
  ballistics: 2,
  crew: 3,
  orders: 4,
  trials: 4,
  exercise: 4,
  time: 5,
  present: 6,
  inspect: 6,
  learn: 6,
  cli: 7,
  command: 7,
};

const IMPORT_RE = /^\s*(?:import|export)\b[^"']*from\s+["'](\.{1,2}\/[^"']+)["']/;

/** Returns human-readable violations for one file's lines. `file` is relative to src/. */
export function checkImports(file: string, lines: string[]): string[] {
  const parts = file.split("/");
  const fromLayer = parts[0]!;
  const fromRank = LAYER_RANK[fromLayer];
  if (fromRank === undefined) return [];
  const violations: string[] = [];
  for (const line of lines) {
    const m = IMPORT_RE.exec(line);
    if (!m) continue;
    const target = resolve(parts.slice(0, -1), m[1]!);
    const toLayer = target[0]!;
    const toRank = LAYER_RANK[toLayer];
    if (toRank !== undefined && toRank > fromRank) {
      violations.push(`${file} imports ${target.join("/")} (${fromLayer} → ${toLayer})`);
    }
  }
  return violations;
}

function resolve(dir: string[], spec: string): string[] {
  const out = [...dir];
  for (const seg of spec.split("/")) {
    if (seg === "..") out.pop();
    else if (seg !== ".") out.push(seg);
  }
  return out;
}
