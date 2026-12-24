/**
 * Opens the scene in the Firefox installed here, unseen and with a profile of its own, and goes through the first steps in real time:
 *   npx tsx tools/scene/firefox.ts <folder> [costly|clean] [path to firefox]
 * Says what graphics card it drew with, how many pictures a second it managed, and anything the page complained of.
 */
import { spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { eveningServer } from "../../src/cli/evening.ts";

const [out = "shots", day = "costly", exe = "firefox"] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const server = eveningServer();
await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
const profile = mkdtempSync(join(tmpdir(), "evening-firefox-")), port = 9400 + Math.floor(Math.random() * 400);
const ff = spawn(exe, ["--headless", "--no-remote", "--profile", profile, "--remote-debugging-port", String(port), "--width", "1600", "--height", "900"], { stdio: "ignore" });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ws!: WebSocket;
for (let i = 0; ; i++) {
  try { ws = new WebSocket(`ws://127.0.0.1:${port}/session`); await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; }); break; } catch (e) { if (i > 40) throw e; await wait(250); }
}
let n = 0;
const open = new Map<number, (m: any) => void>(), said: string[] = [];
ws.onmessage = (m) => { const d = JSON.parse(String(m.data)); if (d.id) open.get(d.id)?.(d); else if (d.method === "log.entryAdded" && d.params.level !== "info" && d.params.level !== "debug") said.push(String(d.params.text).slice(0, 240)); };
const call = (method: string, params: object) => new Promise<any>((r, j) => { const id = ++n; open.set(id, (d) => (d.type === "error" ? j(new Error(`${method}: ${d.message}`)) : r(d.result))); ws.send(JSON.stringify({ id, method, params })); });
try {
  await call("session.new", { capabilities: {} });
  await call("session.subscribe", { events: ["log.entryAdded"] });
  const context = (await call("browsingContext.getTree", {})).contexts[0].context as string;
  const js = async (expression: string) => (await call("script.evaluate", { expression, target: { context }, awaitPromise: true, userActivation: true })).result?.value;
  const snap = async (name: string) => writeFileSync(`${out}/firefox-${day}-${name}.png`, Buffer.from((await call("browsingContext.captureScreenshot", { context })).data, "base64"));
  const until = async (what: string, s: number) => { for (let i = 0; i < s * 5; i++) { if (await js(what)) return; await wait(200); } throw new Error(`never: ${what}; ${said.join("; ")}`); };
  await call("browsingContext.navigate", { context, url: `http://127.0.0.1:${(server.address() as AddressInfo).port}/?day=${day}&room=live`, wait: "complete" });
  await until("!document.getElementById('begin').disabled", 20);
  console.log("card:", await js("(()=>{const g=document.createElement('canvas').getContext('webgl2');return g?g.getParameter(g.RENDERER):'no WebGL 2'})()"));
  await js("document.getElementById('begin').click()");
  await until("scene.ready", 20);
  await js("document.getElementById('on').click()"); await until("scene.frame.beat==='about' && scene.moved>=1", 15); await wait(1500);
  console.log("pictures a second:", await js("new Promise(r=>{let k=0,t0=performance.now();const f=t=>{k++;t-t0>3000?r((k/(t-t0)*1000).toFixed(0)):requestAnimationFrame(f)};requestAnimationFrame(f)})"));
  await snap("about");
  await js("document.getElementById('on').click()"); await until("scene.view==='paper' && scene.moved>=1 && scene.ready", 40); await wait(800); await snap("how");
  console.log(said.length ? `page said: ${[...new Set(said)].join("\n  ")}` : "nothing complained of");
} finally { ws.close(); ff.kill(); server.close(); await wait(500); rmSync(profile, { recursive: true, force: true }); }
