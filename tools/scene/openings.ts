/**
 * Photographs the two rooms from the player's own place, wider than the screen, for the paintings that the talks open and close on (docs/design/the-stills.md):
 *   npx tsx tools/scene/openings.ts [name...]      writes raw/stills/<name>.png, 2048 by 1152, which paint.ts is given
 */
import { mkdirSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";
import { OPENINGS } from "./src/openings.ts";

const out = fileURLToPath(new URL("raw/stills", import.meta.url)), wanted = process.argv.slice(2); mkdirSync(out, { recursive: true });
const server = eveningServer(undefined, null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist"] }), at = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;
for (const [name, o] of Object.entries(OPENINGS)) {
  if (wanted.length && !wanted.includes(name)) continue;
  const page = await browser.newPage({ viewport: { width: 2048, height: 1152 } }); page.on("pageerror", (e) => console.error(String(e)));
  await page.goto(at + o.page); if (o.page.startsWith("flagship")) await page.waitForFunction(() => (window as any).cabin?.opened, undefined, { timeout: 60000 }); else { await page.waitForSelector("#begin:not([disabled])", { timeout: 60000 }); await page.click("#begin"); } await page.waitForTimeout(2500);
  await page.addStyleTag({ content: "#words,#tools,#label,#card,#aside,#album{display:none!important}" });
  await page.evaluate(([o]) => {
    const w = window as any, room = w.scene ?? w.cabin;
    if (w.scene) { room.wide({ yaw: o!.yaw, pitch: o!.pitch, fov: o!.fov }); room.goHour(15.75); room.watch(30); } else Object.assign(room.LOOK, { yaw: o!.yaw, pitch: o!.pitch, fov: o!.fov });
    for (let i = 0; i < 90; i++) room.draw(0.04);
  }, [o] as const);
  await page.screenshot({ path: `${out}/${name}.png` }); console.log(name); await page.close();
}
await browser.close(); server.close(); process.exit(0);
