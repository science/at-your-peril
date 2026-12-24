/**
 * Photographs the harbour from the place of each staged still, for its window panes (docs/design/the-stills.md):
 *   npx tsx tools/scene/panes.ts [name...]      writes raw/stills/panes/<name>.rgba, 1920 by 1080, which unreal/still.py puts behind the glass
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const here = fileURLToPath(new URL(".", import.meta.url)), out = `${here}raw/stills/panes`, wanted = process.argv.slice(2);
const shots = JSON.parse(readFileSync(`${here}shots.json`, "utf8")) as Record<string, { room: string; eye: number[]; at: number[]; fov: number }>;
/** The page that has each room's harbour, the hour, and how long the talk has gone on. */
const ROOMS: Record<string, [page: string, ready: string, hour: number]> = { inn: ["?talk=named&quick&still", "scene", 15.75], flagship: ["flagship.html?quick&still", "cabin", 10] };
mkdirSync(out, { recursive: true });
const server = eveningServer(undefined, null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const [room, [address, name, hour]] of Object.entries(ROOMS)) {
  const mine = Object.entries(shots).filter(([n, s]) => s.room === room && (!wanted.length || wanted.includes(n))); if (!mine.length) continue;
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } }); page.on("pageerror", (e) => console.error(String(e)));
  await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/${address}`);
  await page.waitForFunction((n) => (window as any)[n]?.photograph && ((window as any)[n].harbour ?? (window as any)[n].port), name, { timeout: 60000 });
  for (const [n, s] of mine) { writeFileSync(`${out}/${n}.rgba`, Buffer.from(await page.evaluate(([w, v, h]) => (window as any)[w].photograph(v, h, 40), [name, s, hour] as const), "base64")); console.log(n); }
  await page.close();
}
await browser.close(); server.close(); process.exit(0);
