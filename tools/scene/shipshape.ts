/**
 * Writes the shape of the game's own ship, as the page draws her (tools/deck/src/fine), for the photographed scenes on her deck (docs/design/the-jersey-scenes.md; blender/shots/deck.py):
 *   npx tsx tools/scene/shipshape.ts <out.obj> [day of tools/deck/fine/days, forenoon] [built page, tools/deck/dist]
 * With THEM=1 it is the other ship of the day that is written out (the frigate far off of blender/hulldown.py); with SOFT=1 the page draws on the processor and leaves the graphics card alone.
 * In metres, x forward, y to larboard, z up, from her own origin. Each material is named by its colour in the page, and "sail-" before it for what is set aloft; ropes are lines (l).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { chromium } from "playwright";
import { play } from "../deck/fine/serve.ts";

const [out = "ship.obj", day = "forenoon", dist] = process.argv.slice(2);
const browser = await chromium.launch({ channel: "chromium", args: [...(process.env.SOFT ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu"]), "--mute-audio"] });
const server = await play(day, { paused: true, at: 20, ...(dist ? { dist } : {}) }), page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on("pageerror", (e) => console.log("page error:", e.message));
await page.goto(`${server.url}?view=new`);
await page.waitForFunction(() => (window as any).__deck?.latest() && (window as any).__deck.renders > 8, null, { timeout: 120000 });
await page.evaluate("globalThis.__name = (f) => f");
const text = await page.evaluate((them) => {
  const scene = (window as any).__deck.sceneOf(), ships = scene.children.filter((o: any) => o.type === "Group" && o.visible && o.children.length > 3).sort((a: any, b: any) => b.children.length - a.children.length);
  const ship = them ? ships.sort((a: any, b: any) => b.position.length() - a.position.length())[0] : ships[0];
  scene.updateMatrixWorld(true);
  const home = ship.matrixWorld.clone().invert(), lines: string[] = []; let base = 1, part = 0;
  const f = (n: number) => n.toFixed(4), put = (m: any, x: number, y: number, z: number) => { const e = m.elements; return [e[0] * x + e[4] * y + e[8] * z + e[12], e[1] * x + e[5] * y + e[9] * z + e[13], e[2] * x + e[6] * y + e[10] * z + e[14]] as const; };
  const say = (m: any, x: number, y: number, z: number) => { const p = put(m, x, y, z); lines.push(`v ${f(p[0])} ${f(-p[2])} ${f(p[1])}`); };
  const go = (o: any) => {
    if (!o.visible) return;
    const g = o.geometry, mat = Array.isArray(o.material) ? o.material[0] : o.material, m = home.clone().multiply(o.matrixWorld);
    if (g?.attributes.position && mat) {
      const p = g.attributes.position, n = p.count, name = `${g.attributes.aSail || (mat.map && n === 253) ? "sail-" : ""}${mat.color?.getHexString?.() ?? "none"}${mat.map ? "-map" : ""}`;
      if (o.type === "LineSegments") {
        lines.push(`o rope${part++}`, `usemtl rope-${name}`); for (let i = 0; i < n; i++) say(m, p.getX(i), p.getY(i), p.getZ(i));
        for (let i = 0; i + 1 < n; i += 2) lines.push(`l ${base + i} ${base + i + 1}`); base += n;
      } else if (mat.type !== "ShaderMaterial") {
        const each = o.isInstancedMesh ? Array.from({ length: o.count }, (_, k) => { const q = o.matrixWorld.clone(); o.getMatrixAt(k, q); return m.clone().multiply(q); }) : [m];
        for (const q of each) {
          lines.push(`o part${part++}`, `usemtl ${name}`); for (let i = 0; i < n; i++) say(q, p.getX(i), p.getY(i), p.getZ(i));
          const ix = g.index, c = ix ? ix.count : n, at = (i: number) => base + (ix ? ix.getX(i) : i);
          for (let i = 0; i + 2 < c; i += 3) lines.push(`f ${at(i)} ${at(i + 1)} ${at(i + 2)}`);
          base += n;
        }
      }
    }
    for (const c of o.children) go(c);
  };
  go(ship); return lines.join("\n");
}, !!process.env.THEM);
mkdirSync(dirname(resolve(out)), { recursive: true }); writeFileSync(out, text + "\n");
console.log(out, (text.match(/^o /gm) ?? []).length, "parts,", (text.match(/^f /gm) ?? []).length, "faces");
await browser.close(); server.close(); process.exit(0);
