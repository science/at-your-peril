/**
 * What each test file runs, function by function, written when REACH_LOG names a folder: V8's own coverage, taken
 * when a test file ends. One JSON line for each test file: the functions of src/, scripts/ and test/ it called, by
 * file and place in the compiled script.
 */
import { afterAll, beforeAll } from "vitest";
import { Session } from "node:inspector/promises";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, writeFileSync } from "node:fs";

const kept = new WeakMap<object, Session>();
/** The compiled scripts already kept, by V8's id: the hash that names each. */
const texts = new WeakMap<Session, Map<string, string>>();
const session = (): Session | undefined => kept.get(globalThis);

if (process.env.REACH_LOG && !session()) {
  const s = new Session();
  s.connect();
  kept.set(globalThis, s);
  texts.set(s, new Map());
  await s.post("Profiler.enable");
}

/** Started afresh for each file: in this mode V8 names a function once, the first time it is found to have run. */
beforeAll(async () => { await session()?.post("Profiler.startPreciseCoverage", { callCount: false, detailed: false }); });

afterAll(async (suite) => {
  const s = session();
  if (!s) return;
  const { result } = await s.post("Profiler.takePreciseCoverage");
  await s.post("Profiler.stopPreciseCoverage");
  const file = (suite as { filepath?: string }).filepath ?? suite.name;
  const calls: Record<string, { script: string; ran: number[] }> = {}, have = texts.get(s)!;
  await s.post("Debugger.enable");
  for (const script of result) {
    if (!/\/(src|scripts|test)\/[^?]*\.ts/.test(script.url) || script.url.includes("node_modules")) continue;
    const ran = script.functions.filter((f) => f.ranges[0]!.count > 0).map((f) => f.ranges[0]!.startOffset);
    if (!ran.length) continue;
    let hash = have.get(script.scriptId);
    if (!hash) {
      const { scriptSource } = await s.post("Debugger.getScriptSource", { scriptId: script.scriptId });
      hash = createHash("sha1").update(scriptSource).digest("hex").slice(0, 16);
      have.set(script.scriptId, hash);
      const at = `${process.env.REACH_LOG}/${hash}.js`;
      if (!existsSync(at)) writeFileSync(at, scriptSource);
    }
    calls[script.url] = { script: hash, ran };
  }
  await s.post("Debugger.disable");
  appendFileSync(`${process.env.REACH_LOG}/reach.jsonl`, `${JSON.stringify({ file, pid: process.pid, calls })}\n`);
});
