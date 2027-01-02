/**
 * Brings the sketches of the officers in (docs/design/the-council.md, "On the chart"; T321): `npx tsx tools/scene/sketches.ts <folder> [name...]`, with the cut-out drawings (`sketch-<man>-<mood>.<version>.cut.png`) in the folder. Each is made a
 * webp among the stills and put in the list of cards.json. With no name, all of them: one for every picture in lightbox/faces.ts. Then `SKETCHED` is turned there. `--dry` only says what it would do; `--to <folder>` puts the pictures elsewhere, and no
 * line in the list (to look at those that are not approved).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { FACES, sketchOf } from "./src/lightbox/faces.ts";

/** Which version of each was chosen: d, but for these, whose d is faulty. */
const CHOSEN: Readonly<Record<string, string>> = { "lisle-telling": "e", "renouf-remembering": "e", "rennie-plain": "f" };
/** They are all made smaller by the same, so that one man's head is as large as another's. On a large screen of fine pixels a sketch is some 480 of them wide. */
const SMALLER = 0.66;
/** The paper that they were all painted on, which still shows at their edges and in their linen. It is taken out (each colour is divided by it), so that they are laid on any paper as paint and pencil are: what was bare is the paper under it, and they are multiplied into that (lightbox.css). */
const GROUND = [238, 227, 195], bare = (c: "r" | "g" | "b", i: number) => `${c}='min(255,${c}(X,Y)*255/${GROUND[i]})'`;

const args = process.argv.slice(2), dry = args.includes("--dry"), at = args.indexOf("--to"), to = at >= 0 ? args[at + 1]! : "tools/scene/public/stills", [from, ...only] = args.filter((a, i) => !a.startsWith("--") && !(at >= 0 && i === at + 1));
if (!from) { console.error("npx tsx tools/scene/sketches.ts <folder of the cut-out drawings> [ashby-plain ...] [--dry] [--to <folder>]"); process.exit(1); }
interface Card { title: string; seen: string }
const LIST = "tools/scene/cards.json", cards = JSON.parse(readFileSync(LIST, "utf8")) as { pictures: Record<string, Card>; sketches?: Record<string, { of: string; title: string; seen: string }> };
const sketches = { ...cards.sketches }, missing: string[] = []; if (at >= 0) mkdirSync(to, { recursive: true });
for (const picture of Object.keys(FACES)) {
  const name = picture.replace("breakfast-", ""), file = join(from, `sketch-${name}.${CHOSEN[name] ?? "d"}.cut.png`); if (only.length && !only.includes(name)) continue;
  if (!existsSync(file)) { missing.push(file); continue; }
  console.log(`${file} -> ${join(to, sketchOf(picture))}`); if (dry) continue;
  execFileSync("ffmpeg", ["-v", "error", "-y", "-i", file, "-vf", `format=rgba,geq=${bare("r", 0)}:${bare("g", 1)}:${bare("b", 2)}:a='alpha(X,Y)',scale=iw*${SMALLER}:-1:flags=lanczos`, "-c:v", "libwebp", "-pix_fmt", "yuva420p", "-quality", "92", "-compression_level", "6", join(to, sketchOf(picture))]);
  if (at < 0) sketches[sketchOf(picture).replace(/\.webp$/, "")] = { of: picture, title: cards.pictures[picture]?.title ?? name, seen: "The same man in the same mood, drawn in pencil with a little watercolour, and no more of him than the head and shoulders; nothing behind him but the paper." };
}
if (!dry && at < 0) writeFileSync(LIST, `${JSON.stringify({ ...cards, sketches: Object.fromEntries(Object.entries(sketches).sort(([a], [b]) => (a < b ? -1 : 1))) }, null, 1)}\n`);
if (missing.length) { console.error(`Not there:\n${missing.join("\n")}`); process.exit(1); }
