/**
 * The pictures made ready for the page: tools/slides/pictures/*.png to public/pictures/*.webp, 2560 wide, by the browser the
 * tests use. Some are made from another by painting something out of it, for a day on which it was not there (PAINTED). Only those
 * that have changed are made again. Neither folder is ever committed.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright";
import { PAINTED, type Paint, type Pressed } from "./src/painted.ts";

const from = join(import.meta.dirname, "pictures"), to = join(import.meta.dirname, "public", "pictures"), rules = join(import.meta.dirname, "src", "painted.ts");
mkdirSync(to, { recursive: true });
const plain = existsSync(from) ? readdirSync(from).filter((f) => f.endsWith(".png")).map((f) => f.slice(0, -4)) : [];
const jobs: { name: string; file: string; paint: Paint[]; pressed?: Pressed }[] = [
  ...plain.filter((n) => !PAINTED[n]).map((n) => ({ name: n, file: join(from, `${n}.png`), paint: [] })),
  ...Object.entries(PAINTED).map(([name, p]) => ({ name, file: join(from, `${p.from}.png`), paint: p.paint, pressed: p.pressed })).filter((j) => existsSync(j.file)),
];
const data = (f: string) => `data:image/png;base64,${readFileSync(f).toString("base64")}`;
const age = (f: string) => (existsSync(f) ? statSync(f).mtimeMs : 0);
const stale = jobs.filter((j) => age(join(to, `${j.name}.webp`)) < Math.max(age(j.file), j.paint.length || j.pressed ? age(rules) : 0));
if (stale.length) {
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.addInitScript("globalThis.__name = (f) => f");
  await page.goto("about:blank");
  for (const j of stale) {
    const url = await page.evaluate(async ({ src, paint, pressed, others }) => {
      const load = async (src: string) => { const im = new Image(); im.src = src; await im.decode(); return im; }, im = await load(src);
      const W = 2560, H = Math.round((2560 * im.height) / im.width), sheet = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; };
      const c = sheet(), g = c.getContext("2d")!; g.imageSmoothingQuality = "high"; g.drawImage(im, 0, 0, W, H);
      const shape = (g: CanvasRenderingContext2D, at: number[][]) => { g.beginPath(); at.forEach(([x, y], i) => (i ? g.lineTo(x! * W, y! * H) : g.moveTo(x! * W, y! * H))); g.closePath(); };
      for (const p of paint) {
        // What goes over it, cut to its shape with a soft edge.
        const over = sheet(), o = over.getContext("2d")!, cut = sheet(), k = cut.getContext("2d")!;
        if (p.fill === "dark") { o.fillStyle = "rgb(9,6,4)"; o.fillRect(0, 0, W, H); }
        else { const [x, y, w, h] = p.fill.of, [tx, ty, tw, th] = p.fill.to; const it = p.fill.from ? await load(others[p.fill.from]!) : c, iw = it.width, ih = it.height; o.imageSmoothingQuality = "high"; if (p.fill.flip) { o.translate((2 * tx + tw) * W, 0); o.scale(-1, 1); } o.drawImage(it, x * iw, y * ih, w * iw, h * ih, tx * W, ty * H, tw * W, th * H); o.setTransform(1, 0, 0, 1, 0, 0); }
        k.filter = `blur(${p.soft * W}px)`; k.fillStyle = "#000"; shape(k, p.shape); k.fill();
        o.globalCompositeOperation = "destination-in"; o.drawImage(cut, 0, 0);
        g.globalAlpha = p.over ?? 1; g.drawImage(over, 0, 0); g.globalAlpha = 1;
      }
      if (pressed) for (const [by, colour, blend] of [[1.8, "rgba(255,120,90,.55)", "screen"], [-1.4, "rgba(10,0,0,.7)", "multiply"], [0, "rgba(40,2,2,.35)", "multiply"]] as const) {
        g.globalCompositeOperation = blend; g.strokeStyle = colour; g.lineWidth = by ? pressed.wide * 0.62 : pressed.wide; g.lineCap = g.lineJoin = "round"; g.filter = "blur(.8px)";
        for (const l of pressed.lines) { g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(x! * W + by, y! * H + by) : g.moveTo(x! * W + by, y! * H + by))); g.stroke(); }
        g.globalCompositeOperation = "source-over"; g.filter = "none";
      }
      return c.toDataURL("image/webp", 0.92);
    }, { src: data(j.file), paint: j.paint, pressed: j.pressed ?? null, others: Object.fromEntries(j.paint.flatMap((p) => (p.fill !== "dark" && p.fill.from ? [[p.fill.from, data(join(from, `${p.fill.from}.png`))]] : []))) });
    writeFileSync(join(to, `${j.name}.webp`), Buffer.from(url.split(",")[1]!, "base64"));
    console.log(`  ${j.name}`);
  }
  await browser.close();
}
writeFileSync(join(to, "there.json"), JSON.stringify(jobs.map((j) => j.name)));
console.log(plain.length ? `${jobs.length} pictures ready, ${Object.keys(PAINTED).length} of them painted from others.` : "There are no pictures: put them in tools/slides/pictures.");
