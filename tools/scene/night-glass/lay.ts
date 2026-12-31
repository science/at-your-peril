/**
 * The captain's night glass laid over a finished square painting (T286): the same shader as the page on which the user chose the look, run in Chromium without a window, so that what they chose is what is drawn.
 *   npx tsx tools/scene/night-glass/lay.ts <look.json> <the square painting.png> <the new picture.png> [guard-boat|vessel|quay|plain|town]
 * The look is the page's settings by name, each 0 to 1. The last word says which part of the painting is far behind, or much nearer, and out of focus (`bg` in glass.frag). The round stands to the left of the middle and the words' place is dark at the right.
 * A real night glass showed everything upside down; that is left out on purpose, for nobody could read it.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const HERE = dirname(fileURLToPath(import.meta.url)), SCENES = ["guard-boat", "vessel", "quay", "plain", "town"] as const, W = 3840, H = 2160, ROUND = { x: 1330, y: 1080, r: 985 };
const [look, from, to, scene = "plain"] = process.argv.slice(2) as [string, string, string, string?];
if (!look || !from || !to || !SCENES.includes(scene as never)) throw new Error("lay.ts <look.json> <painting.png> <new.png> [guard-boat|vessel|quay|plain|town]");
if (existsSync(to)) throw new Error(`${to} is there already`);
const settings = JSON.parse(readFileSync(look, "utf8")) as Record<string, number>, read = (n: string) => readFileSync(join(HERE, n), "utf8");
const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await browser.newPage();
page.on("pageerror", (e) => { throw e; });
await page.setContent("<canvas></canvas>"); await page.addScriptTag({ content: read("dirt.js") + "\nwindow.dirt=dirt;" });
await page.evaluate("globalThis.__name = (f) => f");
const url = await page.evaluate(async (o) => {
  const im = new Image(); im.src = o.src; await im.decode(); if (im.width !== im.height) throw new Error("a square painting is wanted");
  const cv = document.querySelector("canvas")!, gl = cv.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false })!, pr = gl.createProgram()!; cv.width = o.W; cv.height = o.H; gl.viewport(0, 0, o.W, o.H);
  for (const [kind, text] of [[gl.VERTEX_SHADER, "#version 300 es\nvoid main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(p*2.-1.,0,1);}"], [gl.FRAGMENT_SHADER, o.frag]] as const) { const s = gl.createShader(kind)!; gl.shaderSource(s, text); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "the shader"); gl.attachShader(pr, s); }
  gl.linkProgram(pr); gl.useProgram(pr); const at = (n: string) => gl.getUniformLocation(pr, n);
  [im, (window as unknown as { dirt: () => HTMLCanvasElement }).dirt()].forEach((t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, t); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); });
  gl.uniform1i(at("T"), 0); gl.uniform1i(at("D"), 1); gl.uniform1i(at("scene"), o.scene); gl.uniform1f(at("SIZE"), im.width); gl.uniform1f(at("R"), o.round.r); gl.uniform2f(at("C"), o.round.x, o.H - o.round.y); for (const [k, v] of Object.entries(o.settings)) gl.uniform1f(at(k), v);
  gl.drawArrays(gl.TRIANGLES, 0, 3); return cv.toDataURL("image/png");
}, { src: "data:image/png;base64," + readFileSync(from).toString("base64"), frag: read("glass.frag"), scene: SCENES.indexOf(scene as never), settings, W, H, round: ROUND });
writeFileSync(to, Buffer.from(url.slice(url.indexOf(",") + 1), "base64")); await browser.close(); console.log(to);
