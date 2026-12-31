/**
 * Has a staged still (shots.json, unreal/still.py) finished by OpenAI's image model, as the inn was (docs/design/the-stills.md).
 *   npx tsx tools/scene/paint.ts <job.json> <name,name | all>
 * The job: { "out": folder, "quality": "high", "size": "2048x1152", "pictures": { name: { "prompt": words, "from": [the still first, then what it is to be like] } } }
 * IT COSTS MONEY (about 7 cents a picture): the user, 2026-12-24, "now you can use the model regularly". It stops at LIMIT in all ($20; $10 more by the user on 2026-12-29; $5 more on 2026-12-30: "Your budget can increase by $5 for the ongoing paint work if you need it", and that evening: "can add $10 to your budget for photos and AI work"), by the ledger in
 * raw/stills/spent.jsonl; ask before raising that. Git ignores raw/, so the ledger is in the main checkout alone: run from there, and nowhere else will it paint (T215). The key is read from this folder's credentials/env.production, where the user put it, and is never printed or kept.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const LIMIT = 45;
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

/** What each line of the ledger says was paid. */
export const spentIn = (ledger: string): number[] => ledger.trim().split("\n").filter(Boolean).map((l) => (JSON.parse(l) as { cost: number }).cost);
/** Where the ledger is, how the service is asked, and where the words go: given by a test, which asks nobody. */
interface Desk { ledger?: string; send?: (url: string, init: RequestInit) => Promise<Response>; say?: (line: string) => void }

const alive = (pid: number) => { if (!(pid > 0)) return false; try { process.kill(pid, 0); return true; } catch { return false; } };
/** Has the one place at the easel, or says who has it. The lock lies by the ledger, which two jobs would else both count from; one left by a job that died is taken over. */
function sitDown(lock: string): number | null {
  for (let i = 0; i < 2; i++) {
    try { writeFileSync(lock, String(process.pid), { flag: "wx" }); return null; } catch (e) { if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e; }
    const who = Number(readFileSync(lock, "utf8")); if (alive(who)) return who;
    unlinkSync(lock);
  }
  return -1;
}

/** Paints what the arguments ask for, and answers with the exit code. */
export async function paint(argv: readonly string[], desk: Desk = {}): Promise<number> {
  const { ledger = LEDGER, say = console.log } = desk, lock = join(dirname(ledger), "painting.lock");
  // With no ledger the limit would be counted from nothing, and the whole of it allowed again (T215).
  if (!existsSync(ledger)) { say(`no ledger of what is spent (${ledger}): nothing painted, nothing spent. Run it from the main checkout, where the ledger is kept`); return 4; }
  const other = sitDown(lock);
  if (other !== null) { say(`another paint job is running (process ${other}): nothing painted, nothing spent. Wait for it`); return 5; }
  try { return await paintNow(argv, { ledger, send: desk.send ?? fetch, say }); } finally { unlinkSync(lock); }
}

async function paintNow(argv: readonly string[], { ledger, send, say }: Required<Desk>): Promise<number> {
  const key = readFileSync(KEYS, "utf8").match(/^(?:export )?OPENAI_API(?:_KEY)?=["']?([^"'\s]+)/m)?.[1];
  if (!key) { say("no OpenAI key in the file: nothing painted, nothing spent"); return 3; }
  const job = JSON.parse(readFileSync(argv[0]!, "utf8")) as Job, only = argv[1]?.split(",").filter(Boolean), unknown = only?.filter((n) => n !== "all" && !job.pictures[n]);
  // An empty list is a slip somewhere, and not a wish for all of them (2026-12-24: eight pictures asked for by one).
  if (!only?.length || unknown?.length) { say(`say which: ${Object.keys(job.pictures).join(",")}, or all${unknown?.length ? ` (there is no ${unknown.join(", ")})` : ""}`); return 2; }
  const spent = spentIn(readFileSync(ledger, "utf8"));
  mkdirSync(job.out, { recursive: true });
  const queue = Object.entries(job.pictures).filter(([n]) => only.includes("all") || only.includes(n)); let now = 0;
  const work = async (): Promise<void> => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [name, p] = next;
      if (!mayPaint(spent, now)) { say(`${name}: not painted, the money is at its end`); continue; }
      now++;
      const form = new FormData(), began = Date.now();
      for (const [k, v] of Object.entries({ model: MODEL, prompt: job.style ? `${p.prompt} ${job.style}` : p.prompt, size: job.size ?? "2048x1152", quality: job.quality ?? "high", output_format: "png" })) form.append(k, v);
      for (const f of p.from) form.append("image[]", new Blob([readFileSync(f)], { type: kind(f) }), basename(f));
      let paid = WORST, said = "";
      try {
        const r = await send("https://api.openai.com/v1/images/edits", { method: "POST", headers: { authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(400_000) });
        const a = (await r.json()) as Answer, b = a.data?.[0]?.b64_json;
        if (r.ok && b) { writeFileSync(join(job.out, `${name}.png`), Buffer.from(b, "base64")); paid = cost(a.usage); said = "painted"; }
        else { paid = r.ok ? WORST : 0; said = `refused: ${r.status} ${(a.error?.message ?? "").replaceAll(key, "***").slice(0, 300)}`; }
      } catch (e) { said = `failed: ${String(e).replaceAll(key, "***").slice(0, 200)}`; }
      now--; spent.push(paid);
      appendFileSync(ledger, `${JSON.stringify({ at: new Date().toISOString(), name, cost: paid, said })}\n`);
      say(`${name}: ${said}, $${paid.toFixed(3)}, ${Math.round((Date.now() - began) / 1000)} s; $${sum(spent).toFixed(2)} of $${LIMIT}`);
    }
  };
  await Promise.all(Array.from({ length: 7 }, work));
  return 0;
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exitCode = await paint(process.argv.slice(2));
