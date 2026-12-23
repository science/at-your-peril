#!/usr/bin/env node
/**
 * Single-stroke SVG fonts (docs/design/scenes-in-pictures.md, "Sources") made into the short JSON the pen reads:
 *   node tools/scene/fonts/convert.mjs <in.svg> <out.json>
 * Each glyph is its advance and its strokes, a stroke being x,y,x,y... in thousandths of an em, y upward.
 */
import { readFileSync, writeFileSync } from "node:fs";
const [, , src, out] = process.argv;
const svg = readFileSync(src, "utf8");
const meta = (k) => svg.match(new RegExp(`${k}:\\s*(.+)`))?.[1]?.trim() ?? "";
const attr = (t, k) => t.match(new RegExp(`(?:^|\\s)${k}="([^"]*)"`))?.[1];
const char = (u) => u.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
  .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, "\"").replace(/&apos;/g, "'");
const em = Number(attr(svg.match(/<font-face[\s\S]*?\/>/)[0], "units-per-em")) / 1000;
const glyphs = {};
for (const g of svg.match(/<glyph[^>]*\/>/g)) {
  const u = attr(g, "unicode");
  if (!u) continue;
  const c = char(u);
  if ([...c].length !== 1 || !/[ -~‘’“”—–£éèêëîïôçàâÉ]/.test(c)) continue;
  const strokes = (attr(g, "d") ?? "").split("M").map((s) => (s.match(/-?[\d.]+(?:e-?\d+)?/gi) ?? []).map((n) => Math.round(Number(n) / em))).filter((s) => s.length >= 4);
  glyphs[c] = [Math.round(Number(attr(g, "horiz-adv-x")) / em), ...strokes];
}
writeFileSync(out, JSON.stringify({ name: meta("Font name"), from: meta("A derivative of"), designer: meta("Designer"), licence: meta("License"), glyphs }));
console.log(out, Object.keys(glyphs).length, "glyphs");
