/** A sheet of every hand on the same words, to choose by eye: npx tsx tools/scene/fonts/hands.ts <out.html> */
import { readFileSync, writeFileSync } from "node:fs";
import { write, type Hand } from "../src/pen.ts";
const T = "Sir, I have the honour to acquaint you that His Majesty's sloop under my command, at daybreak this morning, the fog breaking, fell in with a French convoy. Our loss is 9 killed and 21 wounded.";
const base: Hand = { size: 0.05, leading: 1.25, slant: 0, stretch: 1, space: 0.32, hair: 0.014, full: 0.06, loose: 1, speed: 6, dip: 60 };
let svg = "", y0 = 0;
for (const f of ["League","Allure","Invite","Society","DecorousScript","Pepita","Felix","HersheyScript"]) {
  const font = JSON.parse(readFileSync(new URL(`./${f}.json`, import.meta.url), "utf8"));
  const w = write(font, base, T, { left: 0.05, right: 1.35, y: 0.06 + y0, indent: 0.05 }, 3);
  svg += `<text x="2" y="${(y0+0.02)*1000}" font-size="14" fill="red">${f} ${w.seconds.toFixed(0)}s</text>`;
  for (const s of w.strokes) for (let i = 1; i < s.length; i++) { const a = s[i-1]!, b = s[i]!; svg += `<line x1="${(a.x*1000).toFixed(1)}" y1="${(a.y*1000).toFixed(1)}" x2="${(b.x*1000).toFixed(1)}" y2="${(b.y*1000).toFixed(1)}" stroke-width="${(b.w*1000).toFixed(2)}" stroke="rgb(${[30,22,14].map(c=>Math.round(c+(1-b.ink)*150)).join()})"/>`; }
  y0 = w.y - 0.02;
}
writeFileSync(process.argv[2]!, `<html><body style="margin:0;background:#e6dcc0"><svg width="1400" height="${y0*1000}" stroke-linecap="round">${svg}</svg></body></html>`);
