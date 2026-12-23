/**
 * The eight fixed views of the deck, photographed the same way each time so that one version can be laid beside another
 * (docs/design/the-naval-view.md): npx tsx tools/deck/fine/views.ts <folder> [new|now] [--only a,b] [--size WxH] [--run view:seconds] [--perf]
 * `--day dusk` takes any view on that day.
 * `--run` films a view, ten pictures a second, to look for shimmer and repeats. `--perf` measures instead of photographing;
 * `--free` with it takes off the cap on pictures a second, so that the card runs at its full clock and its times can be compared.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";
import { play } from "./serve.ts";

export const VIEWS: Record<string, { day?: string; at: number; yaw: number; pitch: number; glass?: boolean; station: number; aim?: boolean }> = {
  ahead: { at: 20, yaw: 4, pitch: -5, station: 0 },
  windward: { at: 24, yaw: -88, pitch: -9, station: 0 },
  leeward: { at: 30, yaw: 52, pitch: -9, station: 0 },
  astern: { at: 36, yaw: 166, pitch: -13, station: 4 },
  aloft: { at: 40, yaw: 14, pitch: 42, station: 0 },
  enemy: { at: 44, yaw: 0, pitch: 0.5, station: 1, aim: true },
  glass: { at: 44, yaw: 0, pitch: 1.6, glass: true, station: 3, aim: true },
  dusk: { day: "dusk", at: 30, yaw: 40, pitch: -3, station: 0 },
  night: { day: "night", at: 30, yaw: 40, pitch: -3, station: 0 },
  moonless: { day: "moonless", at: 30, yaw: 40, pitch: -3, station: 0 },
  lamp: { day: "moonless", at: 30, yaw: 8, pitch: -9, station: 2 },
  nightguns: { day: "night", at: 62.0, yaw: 52, pitch: -5, station: 1 },
  fog: { day: "fog", at: 30, yaw: 52, pitch: -5, station: 0 },
  shrouds: { at: 36, yaw: -55, pitch: -14, station: 4 },
  broadside: { at: 61.0, yaw: 52, pitch: -5, station: 1 },
  smoke: { at: 63.0, yaw: 70, pitch: -2, station: 1 },
  officer: { at: 24, yaw: 28, pitch: -12, station: 0 },
  helm: { at: 24, yaw: 150, pitch: -14, station: 0 },
  waist: { at: 28, yaw: 12, pitch: -14, station: 2 },
  hers: { at: 91.6, yaw: 0, pitch: 1.6, glass: true, station: 3, aim: true },
};

const a = process.argv.slice(2), opt = (n: string) => { const i = a.indexOf(n); return i < 0 ? undefined : a[i + 1]; };
const out = a[0]!, which = a[1] === "now" ? "?view=old" : `?view=new${opt("--fine") ? `&fine=${opt("--fine")}` : ""}`, [w, h] = (opt("--size") ?? "1600x900").split("x").map(Number) as [number, number];
const only = opt("--only")?.split(","), run = opt("--run")?.split(":");
mkdirSync(out, { recursive: true });
const browser = await chromium.launch({ channel: "chromium", args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--mute-audio", ...(a.includes("--free") ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])] });
for (const day of opt("--day") ? [opt("--day")!] : ["forenoon", "dusk", "night", "moonless", "fog"]) {
  const names = Object.keys(VIEWS).filter((n) => (opt("--day") || (VIEWS[n]!.day ?? "forenoon") === day) && (run ? n === run[0] : !only || only.includes(n)));
  if (!names.length) continue;
  const server = await play(day, { paused: true, at: VIEWS[names[0]!]!.at });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const told = new Set<string>();
  page.on("console", (m) => { if (told.has(m.text().slice(0, 60)) || /404/.test(m.text())) return; told.add(m.text().slice(0, 60)); if (m.type() === "error" || (m.type() === "warning" && /shader|WebGL|THREE/i.test(m.text()))) console.log("page:", m.text().slice(0, 900)); });
  page.on("pageerror", (e) => console.log("page error:", e.message, e.stack?.split("\n")[1] ?? ""));
  await page.goto(server.url + which);
  await page.waitForFunction(() => (window as never as { __deck: { renders: number; latest(): unknown } }).__deck?.latest() && (window as never as { __deck: { renders: number } }).__deck.renders > 5, null, { timeout: 60000 });
  await page.addStyleTag({ content: "body > *:not(#view):not(canvas):not(script) { visibility: hidden !important }" });
  if (opt("--yaw")) for (const n of names) VIEWS[n]!.yaw = Number(opt("--yaw"));
  for (const n of names) {
    const v = VIEWS[n]!;
    // Run up to the moment at real pace, so that the wake, the foam and the smoke are what they would be.
    server.at(v.at - 6, false);
    const f = await page.evaluate((v) => {
      const d = (window as never as { __deck: { look: Record<string, unknown>; latest(): { own: { heading: number }; things: { dx: number; dy: number }[] } } }).__deck;
      const h = d.latest().things[0];
      if (v.aim && h) v.yaw += ((Math.atan2(h.dx, h.dy) * 180) / Math.PI - d.latest().own.heading + 540) % 360 - 180;
      Object.assign(d.look, { yaw: v.yaw, pitch: v.pitch, eyePitch: v.pitch, glass: !!v.glass, station: v.station });
      return d.latest().own.heading;
    }, v);
    void f;
    if (run) {
      await page.waitForTimeout(Number(opt("--wait") ?? 3000));
      const k = Math.round(Number(run[1] ?? 2) * 10), t0 = Date.now();
      for (let i = 0; i < k; i++) { await page.screenshot({ path: `${out}/${n}-${String(i).padStart(2, "0")}.jpg`, type: "jpeg", quality: 92 }); await page.waitForTimeout(Math.max(0, t0 + (i + 1) * 100 - Date.now())); }
      console.log(n, "filmed at", ((k * 1000) / (Date.now() - t0)).toFixed(1), "a second");
    } else if (a.includes("--perf")) {
      await page.waitForTimeout(2500);
      // As words, not a function: the runner's own helpers do not go into the page.
      const p = (await page.evaluate(`(async () => {
        const at = []; let last = performance.now();
        await new Promise((ok) => { requestAnimationFrame(function step() { const n = performance.now(); at.push(n - last); last = n; if (at.length < 150) requestAnimationFrame(step); else ok(); }); });
        at.sort((x, y) => x - y);
        return { median: at[75], p95: at[142], gpu: window.__deck.gpu ? await window.__deck.gpu() : null };
      })()`)) as { median: number; p95: number; gpu: Record<string, number> | null };
      console.log(n.padEnd(10), `frame ${p.median.toFixed(1)} ms, 95th ${p.p95.toFixed(1)}`, p.gpu ? JSON.stringify(p.gpu) : "");
    } else {
      await page.waitForTimeout(5000);
      // The picture runs a little behind the newest frame: wait for the moment itself to be drawn.
      await page.waitForFunction(`!window.__deck.fine || window.__deck.fine.now >= ${server.begins + v.at}`, null, { timeout: 15000, polling: 30 }).catch(() => console.log(n, "never came to its moment"));
      if (which === "") await page.waitForTimeout(900);
      await page.screenshot({ path: `${out}/${n}.png` });
      if (a.includes("--say")) console.log(n, await page.evaluate("(() => { const d = window.__deck, f = d.latest(); return JSON.stringify({ t: f.t, shot: f.shot.length, smoke: d.fine ? d.fine.smoke.mesh.geometry.instanceCount : null }); })()"));
    }
  }
  if (a.includes("--perf")) writeFileSync(`${out}/perf.txt`, "");
  await page.close();
  server.close();
}
await browser.close();
process.exit(0);
