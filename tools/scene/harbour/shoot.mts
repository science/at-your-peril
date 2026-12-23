/**
 * Pictures of the inn's harbour from its bench: npx tsx tools/scene/harbour/shoot.mts <folder> <name=eye,word,seconds,hour>... [--time] [--size 1920x1080]
 * Eyes: table (from the chair), stand (at the window), glass:<deg right>:<deg up>[:fov] (through a telescope at the window), wide (no wall).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { createServer } from "vite";
const args = process.argv.slice(2), size = args.includes("--size") ? args[args.indexOf("--size") + 1]! : "1920x1080", [w, h] = size.split("x").map(Number) as [number, number], time = args.includes("--time"), list = args.filter((a) => a.includes("=")), folder = args[0]!;
mkdirSync(folder, { recursive: true });
const server = await createServer({ configFile: new URL("../vite.config.ts", import.meta.url).pathname, server: { port: 5197, strictPort: false, hmr: false }, logLevel: "error" }); await server.listen();
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] });
try {
  const page = await browser.newPage({ viewport: { width: w, height: h } }); page.on("console", (m) => { const t = m.text(); if (m.type() === "error" || m.type() === "warning") console.log(m.type(), t.slice(0, 1800)); }); page.on("pageerror", (e) => console.log("page:", e.message, e.stack?.slice(0, 900)));
  const faults: string[] = []; page.on("console", (m) => { if (m.type() === "error" && /Shader|WebGL/.test(m.text())) faults.push(m.text().slice(0, 600)); });
  await page.goto(`${server.resolvedUrls!.local[0]}harbour/index.html${args.includes("--roofs") ? "?roofs=../mix/inn-roofs.webp" : ""}`); await page.waitForFunction("window.loaded !== undefined", null, { timeout: 90000 }); console.log("loaded in", Math.round(await page.evaluate("window.loaded") as number), "ms");
  for (const a of list) {
    // near-roofs=near:<how far out, m>:<half its width, a tangent>:<its top, a tangent>: the near roofs on green (bench.ts).
    if (a.includes("=near:")) { const [name, what] = a.split("=") as [string, string], [, off, across, top] = what.split(":").map(Number); const url = await page.evaluate((q) => (window as never as { near(...q: number[]): string }).near(...q), [w, h, off!, across!, top!]); writeFileSync(`${folder}/${name}.png`, Buffer.from(url.slice(url.indexOf(",") + 1), "base64")); console.log(name); continue; }
    const [name, what] = a.split("=") as [string, string], [eye, word, seconds, hour] = what.split(",") as [string, string, string, string], g = eye.split(":"), s = { word: ({ lying: "flagship-lying", sailing: "flagship-sailing", quiet: "quiet" } as Record<string, string>)[word]!, seconds: +seconds, hour: +hour, w, h, mask: eye !== "wide", ...(g[0] === "glass" ? { eye: [-0.1, 1.55, 1.55], look: [+g[1]!, +g[2]!], fov: +(g[3] ?? 7) } : eye === "table" ? { eye: [0, 0, 1.2], look: [0, 3], fov: 44 } : eye === "wide" ? { eye: [0, 2.3, 1.2], look: [0, -1], fov: 40 } : { eye: [-0.1, 1.55, 1.55], look: [0, -3], fov: 40 }) };
    await page.evaluate(async (q) => { const f = (window as never as { shot(s: unknown, dt?: number): void }).shot; f(q); await new Promise((ok) => setTimeout(ok, 60)); for (let i = 0; i < 6; i++) f({ ...q, seconds: q.seconds + i * 0.03 }); }, s);
    const url = await page.evaluate("document.querySelector('canvas').toDataURL('image/png')") as string; writeFileSync(`${folder}/${name}.png`, Buffer.from(url.slice(url.indexOf(",") + 1), "base64")); console.log(name);
    if (time) console.log(name, JSON.stringify(await page.evaluate((q) => (window as never as { timed(s: unknown): Promise<unknown> }).timed(q), s)));
  }
  console.log(JSON.stringify(await page.evaluate("({calls: window.info.render.calls, tris: window.info.render.triangles, tex: window.info.memory.textures, geo: window.info.memory.geometries})")));
  if (faults.length) { console.log("FAULTS:\n" + [...new Set(faults)].join("\n")); process.exitCode = 1; }
} finally { await browser.close(); await server.close(); }
