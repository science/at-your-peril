/**
 * Records the scene's sounds in a browser and measures them, for whoever cannot hear them: the level of each part, whether
 * anything clips, and that the mute is silent. A picture of the spectrum goes to the folder named.
 *   npx tsx tools/scene/listen.ts <folder>
 * It says nothing of whether they sound right. That needs a person.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { chromium } from "playwright";
import { eveningServer } from "../../src/cli/evening.ts";

const out = process.argv[2] ?? "sound";
mkdirSync(out, { recursive: true });
const at = process.argv.indexOf("--dist"), server = eveningServer(at < 0 ? undefined : process.argv[at + 1]);
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const browser = await chromium.launch({ args: ["--use-angle=gl", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage();
await page.addInitScript(() => {
  const w = window as any, was = AudioNode.prototype.connect as any;
  w.heard = []; w.taking = false;
  AudioNode.prototype.connect = function (this: AudioNode, to: any, ...more: any[]) {
    if (to instanceof AudioDestinationNode) {
      const c = this.context as AudioContext;
      if (!w.tap) { w.tap = c.createScriptProcessor(4096, 1, 1); w.rate = c.sampleRate; w.tap.onaudioprocess = (e: AudioProcessingEvent) => { if (w.taking) w.heard.push(...e.inputBuffer.getChannelData(0)); }; was.call(w.tap, to); }
      was.call(this, w.tap);
    }
    return was.call(this, to, ...more);
  } as any;
});
await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/?day=costly&still`);
await page.waitForSelector("#begin:not([disabled])", { timeout: 30000 });
await page.evaluate(() => { const s = (window as any).scene.sound; s.start(); s.place({ day: false, pumps: true }); });
await page.waitForTimeout(2500);
async function take(name: string, seconds: number, during: string): Promise<void> {
  await page.evaluate((js) => { const w = window as any; w.heard = []; w.taking = true; w.eval(js); }, during);
  await page.waitForTimeout(seconds * 1000);
  const { data, rate } = await page.evaluate(() => { const w = window as any; w.taking = false; const a = new Uint8Array(new Float32Array(w.heard).buffer); let s = ""; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return { data: btoa(s), rate: w.rate as number }; });
  const raw = Buffer.from(data, "base64"), v = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4);
  let peak = 0, sum = 0; for (const x of v) { peak = Math.max(peak, Math.abs(x)); sum += x * x; }
  const db = (x: number) => (x > 1e-7 ? (20 * Math.log10(x)).toFixed(1) : "silent");
  console.log(`${name}: ${(v.length / rate).toFixed(1)} s, loudest ${db(peak)} dB, mean ${db(Math.sqrt(sum / v.length))} dB${peak >= 1 ? ", CLIPS" : ""}`);
  writeFileSync(`${out}/${name}.f32`, raw);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", `${out}/${name}.f32`, "-lavfi", "showspectrumpic=s=900x300:legend=0:scale=log:fscale=log:drange=80", `${out}/${name}.png`]);
  execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(rate), "-ac", "1", "-i", `${out}/${name}.f32`, `${out}/${name}.wav`]);
}
await take("night-with-pumps", 9, "0");
await take("pen", 5, "let on=true; window.pen=setInterval(()=>scene.sound.nib(on=!on),140)");
await take("seal", 2, "clearInterval(pen); scene.sound.nib(false); scene.sound.knock(150,0.16,0.12); scene.sound.rustle(0.10,2300,0.7)");
await take("morning", 9, "scene.sound.place({day:true,pumps:false})");
await take("inn", 14, "scene.sound.inn()");
for (const k of ["gun", "bell", "pipe", "hail", "capstan", "canvas"]) await take(`harbour-${k}`, k === "gun" ? 5 : 4, `scene.sound.heard({at:1,kind:"${k}",strokes:4,far:450})`);
await page.evaluate(() => (window as any).scene.sound.mute(true)); await page.waitForTimeout(1200);
await take("muted", 2, "0");
await browser.close(); server.close();
