/**
 * Has a staged still (shots.json, unreal/still.py) finished by OpenAI's image model, as the inn was (docs/design/the-stills.md).
 *   npx tsx tools/scene/paint.ts <job.json> <name,name | all>
 * The job: { "out": folder, "quality": "high", "size": "2048x1152", "pictures": { name: { "prompt": words, "from": [the still first, then what it is to be like] } } }
 * IT COSTS MONEY (about 7 cents a picture): the user, 2026-12-24, "now you can use the model regularly". It stops at LIMIT in all, by the ledger in
 * raw/stills/spent.jsonl; ask before raising that. The key is read from this folder's credentials/env.production, where the user put it, and is never printed or kept.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const LIMIT = 20;
/** More than any one picture should cost ($): kept back for each being painted, and what one costs that does not say. */
export const WORST = 0.6;
interface Usage { input_tokens_details?: { image_tokens?: number; text_tokens?: number }; output_tokens?: number }
/** What an answer cost: dollars for a million tokens, as OpenAI's page had them on 2026-12-23. */
export function cost(u: Usage | undefined): number {
  if (!u?.input_tokens_details || u.output_tokens === undefined) return WORST;
  return ((u.input_tokens_details.image_tokens ?? 0) * 8 + (u.input_tokens_details.text_tokens ?? 0) * 5 + u.output_tokens * 30) / 1e6;
}
const sum = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
export const mayPaint = (spent: readonly number[], now: number): boolean => sum(spent) + (now + 1) * WORST <= LIMIT + 1e-9;

const KEYS = join(dirname(fileURLToPath(import.meta.url)), "../../credentials/env.production"), HERE = dirname(fileURLToPath(import.meta.url)), LEDGER = join(HERE, "raw/stills/spent.jsonl");
const MODEL = "gpt-image-2.6-sunburst";
interface Job { out: string; /** Said after every picture's own words. */ style?: string; quality?: string; size?: string; pictures: Record<string, { prompt: string; from: string[] }> }
interface Answer { data?: { b64_json?: string }[]; usage?: Usage; error?: { message?: string } }
const kind = (f: string) => (f.endsWith(".webp") ? "image/webp" : f.endsWith(".jpg") ? "image/jpeg" : "image/png");

async function main(): Promise<void> {
  const key = readFileSync(KEYS, "utf8").match(/^(?:export )?OPENAI_API(?:_KEY)?=["']?([^"'\s]+)/m)?.[1];
  if (!key) { console.log("no OpenAI key in the file: nothing painted, nothing spent"); process.exitCode = 3; return; }
  const job = JSON.parse(readFileSync(process.argv[2]!, "utf8")) as Job, only = process.argv[3]?.split(",").filter(Boolean), unknown = only?.filter((n) => n !== "all" && !job.pictures[n]);
  // An empty list is a slip somewhere, and not a wish for all of them (2026-12-24: eight pictures asked for by one).
  if (!only?.length || unknown?.length) { console.log(`say which: ${Object.keys(job.pictures).join(",")}, or all${unknown?.length ? ` (there is no ${unknown.join(", ")})` : ""}`); process.exitCode = 2; return; }
  const spent = existsSync(LEDGER) ? readFileSync(LEDGER, "utf8").trim().split("\n").filter(Boolean).map((l) => (JSON.parse(l) as { cost: number }).cost) : [];
  mkdirSync(job.out, { recursive: true }); mkdirSync(dirname(LEDGER), { recursive: true });
  const queue = Object.entries(job.pictures).filter(([n]) => only.includes("all") || only.includes(n)); let now = 0;
  const paint = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, p] = next;
      if (!mayPaint(spent, now)) { console.log(`${name}: not painted, the money is at its end`); continue; }
      now++;
      const form = new FormData(), began = Date.now();
      for (const [k, v] of Object.entries({ model: MODEL, prompt: job.style ? `${p.prompt} ${job.style}` : p.prompt, size: job.size ?? "2048x1152", quality: job.quality ?? "high", output_format: "png" })) form.append(k, v);
      for (const f of p.from) form.append("image[]", new Blob([readFileSync(f)], { type: kind(f) }), basename(f));
      let paid = WORST, said = "";
      try {
        const r = await fetch("https://api.openai.com/v1/images/edits", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(400_000) });
        const a = (await r.json()) as Answer, b = a.data?.[0]?.b64_json;
        if (r.ok && b) { writeFileSync(join(job.out, `${name}.png`), Buffer.from(b, "base64")); paid = cost(a.usage); said = "painted"; }
        else { paid = r.ok ? WORST : 0; said = `refused: ${r.status} ${(a.error?.message ?? "").replaceAll(key, "***").slice(0, 300)}`; }
      } catch (e) { said = `failed: ${String(e).replaceAll(key, "***").slice(0, 200)}`; }
      now--; spent.push(paid);
      appendFileSync(LEDGER, `${JSON.stringify({ at: new Date().toISOString(), name, cost: paid, said })}\n`);
      console.log(`${name}: ${said}, $${paid.toFixed(3)}, ${Math.round((Date.now() - began) / 1000)} s; $${sum(spent).toFixed(2)} of $${LIMIT}`);
    }
  };
  await Promise.all(Array.from({ length: 7 }, paint));
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) await main();
