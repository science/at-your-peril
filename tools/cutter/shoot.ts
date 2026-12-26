/**
 * Pictures of the cutter game, to be looked at (docs/design/the-cutter-game.md): `npx tsx tools/cutter/shoot.ts <folder> <name>=<query> ...`, with the page
 * served on 5190. A name of its own to every picture: nothing is written over.
 *   npx tsx tools/cutter/shoot.ts /tmp/shots 'wait=sea=heavy&seed=3&officer=careful&at=110&hold&astern'
 */
import { existsSync, mkdirSync } from "node:fs";
import { chromium } from "playwright";

const [folder, ...shots] = process.argv.slice(2);
mkdirSync(folder!, { recursive: true });
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on("console", (m) => { if ((m.type() === "error" || m.type() === "warning") && !m.text().includes("AudioContext")) console.log(`${m.type()}: ${m.text().slice(0, 400)}`); });
page.on("pageerror", (e) => console.log(`page error: ${e.message}`));
for (const shot of shots) {
  const i = shot.indexOf("="), name = shot.slice(0, i), file = `${folder}/${name}.png`;
  if (existsSync(file)) { console.log(`${file} is there already: give it another name`); continue; }
  await page.goto(`http://localhost:5190/?${shot.slice(i + 1)}`);
  await page.waitForFunction(() => (window as unknown as { cutter?: unknown }).cutter !== undefined);
  await page.waitForTimeout(Number(process.env["WAIT"] ?? 1800));
  await page.screenshot({ path: file });
  console.log(file);
}
await browser.close();
