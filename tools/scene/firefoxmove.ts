/**
 * Measures in the Firefox installed here, unseen and with a profile of its own, whether a painting's slow move is drawn by parts of a pixel (album.ts):
 *   npx tsx tools/scene/firefoxmove.ts [path to firefox]
 * One row of the painting is read off frame by frame, and how far it has gone from frame to frame is found from the picture itself.
 */
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eveningServer } from "../../src/cli/evening.ts";

const [exe = "firefox"] = process.argv.slice(2), server = eveningServer(undefined, null); await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const profile = mkdtempSync(join(tmpdir(), "paintings-firefox-")), port = 9400 + Math.floor(Math.random() * 400), wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ff = spawn(exe, ["--headless", "--no-remote", "--profile", profile, "--remote-debugging-port", String(port), "--width", "1600", "--height", "900"], { stdio: "ignore" }); let ws!: WebSocket;
for (let i = 0; ; i++) { try { ws = new WebSocket(`ws://127.0.0.1:${port}/session`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); break; } catch (e) { if (i > 60) throw e; await wait(250); } }
let n = 0; const open = new Map<number, (m: any) => void>(); ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id) open.get(d.id)?.(d); };
const call = (method: string, params: object) => new Promise<any>((r, j) => { const id = ++n; open.set(id, (d) => (d.type === "error" ? j(new Error(`${method}: ${d.message}`)) : r(d.result))); ws.send(JSON.stringify({ id, method, params })); });
try {
  await call("session.new", { capabilities: {} }); const context = (await call("browsingContext.getTree", {})).contexts[0].context as string;
  const js = async (expression: string) => { const r = await call("script.evaluate", { expression, target: { context }, awaitPromise: true, userActivation: true }); if (r.type === "exception") throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result?.value; };
  await call("browsingContext.navigate", { context, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/scene.html?book=flagship`, wait: "complete" });
  for (let i = 0; i < 100 && (await js("document.getElementById('begin').disabled")); i++) await wait(200);
  await js("document.getElementById('begin').click()"); await wait(1500);
  // A move straight across, so that one row tells it; each frame it is drawn, and read back before it is shown.
  const got = JSON.parse(await js(`new Promise((ok) => {
    const a = scene.album, r = a.r, gl = r.getContext(), w = a.el.width, y = Math.round(a.el.height * 0.45), rows = [], times = [], said = [];
    a.up.move = { from: { x: 0.40, y: 0.5, z: 1.5 }, to: { x: 0.46, y: 0.5, z: 1.5 }, seconds: 28 }; a.up.since = 0; a.up.hand = null;
    const draw = a.draw.bind(a); a.draw = () => { draw(); const b = new Uint8Array(w * 4); gl.readPixels(0, y, w, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); rows.push(Array.from({ length: 700 }, (_, i) => b[(i + 200) * 4] + b[(i + 200) * 4 + 1] + b[(i + 200) * 4 + 2])); times.push(performance.now()); said.push(a.up.view.x);
      if (rows.length === 90) { const d = rows.slice(1).map((q, k) => { const p = rows[k]; let g = 0, h = 0; for (let i = 1; i < 699; i++) { const s = (p[i + 1] - p[i - 1]) / 2; g += s * (q[i] - p[i]); h += s * s; } return g / h; });
        ok(JSON.stringify({ d, ms: times.slice(1).map((t, i) => t - times[i]), far: (said.at(-1) - said[0]) * a.el.width * 1.5 })); } }; a.wake(); })`)) as { d: number[]; ms: number[]; far: number };
  const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length, m = mean(got.d);
  console.log(`it went ${got.far.toFixed(1)} pixels in ${got.d.length} frames, as told; by the picture, ${(m * got.d.length).toFixed(1)}`);
  console.log(`from frame to frame ${m.toFixed(3)} of a pixel, the least ${Math.min(...got.d).toFixed(3)} and the most ${Math.max(...got.d).toFixed(3)}; ${(1000 / mean(got.ms)).toFixed(0)} frames a second, the longest ${Math.max(...got.ms).toFixed(0)} ms`);
  console.log(Math.min(...got.d) > 0 && Math.max(...got.d) < m * 2.5 ? "all well" : "BAD: it goes by jerks");
} finally { ws.close(); ff.kill(); server.close(); await wait(500); rmSync(profile, { recursive: true, force: true }); process.exit(); }
