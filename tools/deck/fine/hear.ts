/**
 * Keeps what the page's sound gives out while a recorded day is played, and measures it: nobody hears it (docs/design/the-naval-view.md, "The sound").
 *
 *   npx tsx tools/deck/fine/hear.ts <out.wav> [new|now] [--day d] [--at s] [--for s] [--yaw n]
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { play } from "./serve.ts";

const a = process.argv.slice(2), opt = (n: string, d: string) => (a.includes(n) ? a[a.indexOf(n) + 1]! : d), out = a[0]!, secs = Number(opt("--for", "15"));
const server = await play(opt("--day", "forenoon"), { at: Number(opt("--at", "20")), paused: false });
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--mute-audio", "--autoplay-policy=no-user-gesture-required"] }), page = await browser.newPage({ viewport: { width: 640, height: 360 } });
page.on("pageerror", (e) => console.log("page error:", e.message)); page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) console.log("page:", m.text().slice(0, 300)); });
await page.goto(server.url + (a[1] === "now" ? "?view=old" : "?view=new")); await page.waitForFunction("window.__deck?.renders > 5", null, { timeout: 60000 });
await page.evaluate(`window.__deck.look.yaw = ${opt("--yaw", "0")}; window.__deck.sound.start()`); await page.waitForTimeout(3500); server.at(Number(opt("--at", "20")), false); await page.waitForTimeout(1500);
const kept = (await page.evaluate(`(async () => {
  const s = window.__deck.sound, to = s.tap ? s.tap() : (() => { const d = s.ctx.createMediaStreamDestination(); s.master.connect(d); return d.stream; })(), rec = new MediaRecorder(to, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 256000 }), bits = [];
  rec.ondataavailable = (e) => bits.push(e.data); rec.start(); await new Promise((ok) => setTimeout(ok, ${secs * 1000})); await new Promise((ok) => { rec.onstop = ok; rec.stop(); });
  const b = new Uint8Array(await new Blob(bits).arrayBuffer()); let t = ""; for (let i = 0; i < b.length; i += 8192) t += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(t);
})()`)) as string;
await browser.close(); server.close(); writeFileSync(`${out}.webm`, Buffer.from(kept, "base64"));
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", `${out}.webm`, out]);
const said = (f: string) => { try { return execFileSync("ffmpeg", ["-hide_banner", "-nostats", "-i", out, "-af", f, "-f", "null", "-"], { stdio: ["ignore", "pipe", "pipe"] }).toString(); } catch (e) { return String(e); } }; void said;
const run = (f: string) => execFileSync("sh", ["-c", `ffmpeg -hide_banner -nostats -i "$0" -af "$1" -f null - 2>&1`, out, f]).toString();
const loud = run("ebur128=peak=true"); console.log("loudness", /I:\s+(-?[\d.]+ LUFS)/.exec(loud.slice(loud.indexOf("Summary")))?.[1], " range", /LRA:\s+([\d.]+ LU)/.exec(loud.slice(loud.indexOf("Summary")))?.[1], " peak", /Peak:\s+(-?[\d.]+ dBFS)/.exec(loud)?.[1]);
console.log("by octave (dB):", [63, 125, 250, 500, 1000, 2000, 4000, 8000].map((f) => `${f}: ${/mean_volume: (-?[\d.]+)/.exec(run(`bandpass=f=${f}:width_type=o:w=1,bandpass=f=${f}:width_type=o:w=1,volumedetect`))?.[1]}`).join("  "));
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", out, "-lavfi", "showspectrumpic=s=1200x420:mode=separate:scale=log:fscale=log:stop=12000:legend=1:drange=90", `${out}.png`]);
process.exit(0);
