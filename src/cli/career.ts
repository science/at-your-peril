/**
 * The career's inspect command for UAT (the-career-frame.md, "The inspect command"):
 * `npx tsx src/cli/career.ts show [--save name]` prints the career save whole, with the hidden values
 * the papers tell only in words: his standing, each person's regard, the ledger, the money, the missions
 * and where the career stands. The career lives between levels, outside any world, so the god view has
 * nothing to show it in; this is the UAT's window instead.
 *
 * `npx tsx src/cli/career.ts log [--who carrow] [--save name]` (T214, E6) prints the career's event log: every event in
 * order, with who was moved by it and how he knew of it; with --who, only what that person knows.
 *
 * `npx tsx src/cli/career.ts service --save <new name>` begins a career that stands at the second mission, the first counted
 * as par by the game's own skip, so that the second may be played without the half hour of the first that a skip asks for.
 */
import * as Maths from "../core/maths.ts";
import { waiting } from "../exercise/hooks.ts";
import { BACKGROUNDS, newCareer, type Career } from "../exercise/career.ts";
import { skipMission } from "../exercise/standing.ts";
import { YARDS, yardFavour } from "../exercise/yards.ts";
import { finishedMissions, spiritsOf, TREATMENT_HALVES } from "../exercise/treatment.ts";
import { accountsTo, because, everybody, faultsIn, knownTo, type Account, type CareerEvent } from "../exercise/career-log.ts";
import { owed } from "../exercise/promises.ts";
import { careerStore } from "./saves.ts";

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const col = (label: string, value: string | number, width = 44) => `  ${label.padEnd(width)} ${value}`;

/** The career's lines, numbers and all. */
export function inspectCareer(c: Career): string[] {
  const bg = BACKGROUNDS.find((b) => b.id === c.background);
  const out = [`${c.name}, ${c.rank}: ${(bg?.title ?? c.background).toLowerCase()}. The ${c.ship.name} (${c.ship.cls}).`, ""];
  out.push("Standing (hidden):", col("social status", c.standing.social), col("seamanship stature", c.standing.seamanship),
    col("the company's spirits", `${signed(spiritsOf(c))} (begun at ${signed(c.spirits)})`), "");
  out.push("Yards' favour (hidden; with the grudges of friends there):");
  for (const y of Object.keys(YARDS) as (keyof typeof YARDS)[]) out.push(col(YARDS[y].name, `${signed(yardFavour(c, y))} (its own ${signed(c.yards[y] ?? 0)})`));
  out.push("");
  out.push("Regard (hidden):");
  for (const p of c.ashore) out.push(col(p.name, signed(p.regard)));
  for (const p of c.people) out.push(col(`${p.name} (${p.role.replace("-", " ")})`, `${signed(p.regard)}${p.skill !== undefined ? `, skill ${signed(p.skill)}` : ""}${p.noted ? `, named in the Gazette ${p.noted}` : ""}`));
  out.push("", "Ledger:");
  if (!c.ledger.length) out.push("  (empty)");
  for (const e of c.ledger) out.push(`  ${e.kind.padEnd(8)} ${e.who}: ${e.cause} (${e.when})`);
  out.push("", "The people's treatment (K5; each weighs half as much for each mission finished since):");
  if (!c.treatment?.length) out.push("  (none)");
  for (const e of c.treatment ?? []) {
    const now = e.by * Maths.pow(TREATMENT_HALVES, Math.max(0, finishedMissions(c) - e.at));
    out.push(`  ${e.kind.padEnd(10)} ${signed(e.by)} now ${now.toFixed(2)}: ${e.cause} (after mission ${e.at})`);
  }
  const m = c.money;
  out.push("", `Money: owed ${m.owed}, paid ${m.paid}, private ${m.private}, debt ${m.debt}`);
  out.push(`Fittings: ${c.fittings.join(", ") || "(none)"}`);
  out.push(`Gazetted: ${c.gazetted.join("; ") || "(none)"}`, `Stains: ${c.stains.join("; ") || "(none)"}`);
  out.push(`Letters kept: ${c.letters.length}`, "", "Missions:");
  const missions = Object.entries(c.missions);
  if (!missions.length) out.push("  (none begun)");
  for (const [id, r] of missions) out.push(`  ${id}: ${r.attempts} attempt${r.attempts === 1 ? "" : "s"}${r.honest ? ", honest" : ""}${r.outcome ? `, ${r.outcome}` : ""}${r.skipped && r.outcome !== "skipped" ? ", skipped" : ""}`);
  out.push("", `path: ${c.path.join(" > ") || "(none)"}`);
  if (c.ended) out.push(`ended: ${c.ended}${c.checkpoint ? " (a checkpoint is kept)" : ""}`);
  return out;
}

/** An event in one line: its id, when, its kind, and its facts or what was chosen. */
function eventLine(e: CareerEvent): string {
  const facts = Object.entries(e.facts ?? {}).map(([k, v]) => `${k} ${Array.isArray(v) ? v.join(" and ") || "nobody" : v}`).join(", ");
  return `${e.id.padEnd(4)} ${e.when}${e.t !== undefined ? `, ${Math.round(e.t / 60)} min` : ""}: ${e.kind}${e.of ? ` of ${e.of}` : ""}${e.choice ? `, "${e.choice.taken}" (${e.choice.moment})` : ""}${facts ? ` (${facts})` : ""}${e.who?.length ? `, with ${e.who.join(", ")}` : ""}`;
}

/** One account of an event in words: "heard", "owned by captain", "left out by captain", "told by surgeon (killed 15, wounded 38)". */
function accountWords(a: Account): string {
  const how = a.how === "leftout" ? "left out" : a.how, said = Object.entries(a.said ?? {}).map(([k, v]) => `${k} ${v}`).join(", ");
  return `${how}${a.by ? ` ${a.how === "heard" ? "from" : "by"} ${a.by}` : ""}${said ? ` (${said})` : ""}`;
}

/** The career's event log, every event in order with what each man made of it; or only what `who` knows of. */
export function inspectLog(c: Career, who?: string): string[] {
  const all = everybody(c), him = all.find((p) => p.id === who), n = c.log.events.length;
  if (who !== undefined && !him) return [`There is nobody called ${who} in this career. There are: ${all.map((p) => p.id).join(", ")}.`];
  const known = him && new Set(knownTo(c, him.id).map((k) => k.event.id));
  const out = [him ? `${him.name} (${him.id}): regard ${signed(him.regard)}. He knows of ${known!.size} of the ${n} events.` : `The log of ${c.name}, of the ${c.ship.name}: ${n} events.`, ""];
  const came = new Map<string, number>();
  for (const e of c.log.events) {
    if (him && !accountsTo(c, him.id, e.id).length) continue;
    out.push(eventLine(e));
    const people = !him && c.log.accounts.find((a) => a.of === e.id && a.to === "people");
    if (people) out.push(col("   his ship's people", people.how, 64));
    for (const p of him ? [him] : all) {
      const moved = because(c, p.id).filter((x) => x.event.id === e.id), has = accountsTo(c, p.id, e.id);
      if (!has.length || (people && has.includes(people) && has.length === 1 && !moved.length)) continue;
      const by = moved.reduce((s, x) => s + x.by, 0), now = (came.get(p.id) ?? 0) + by;
      came.set(p.id, now);
      out.push(col(`   ${p.name} (${p.id})`, `${signed(by)}, now ${signed(now)}; ${has.map(accountWords).join(", ")}${knownTo(c, p.id).some((k) => k.event.id === e.id) ? "" : "; he does not know of it"}`, 64));
    }
  }
  // What the career waits to bring back (hooks.ts): for UAT, and never shown to a player.
  if (!him) for (const w of waiting(c)) out.push(`Waits: ${w.about.map((e) => `${e.kind}${e.facts?.vessel ? ` (${e.facts.vessel})` : ""}`).join(", ")}, kept from Sir Edmund; comes out at ${w.hook.places[w.at]!.join(" or ")}.`);
  if (!him) for (const e of owed(c)) out.push(`Owed: to ${all.find((p) => p.id === e.who?.[0])?.name ?? "somebody"} (${e.who?.[0]}), ${e.facts?.what}, by ${e.facts?.by}; ${e.id}.`);
  const faults = faultsIn(c);
  out.push("", ...(faults.length ? faults.map((f) => `FAULT: ${f}`) : ["Every regard is the sum of its causes."]));
  return out;
}

/** A career that stands at the second mission: the first tried once and skipped, which counts as par. */
export function careerAtService(name: string, service?: Career["service"]): Career {
  const c = newCareer(name);
  const at = skipMission({ ...c, missions: { "first-command": { attempts: 1, honest: true } } }, "first-command");
  return service ? { ...at, service: { ...at.service, ...service } } : at;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [cmd, ...rest] = process.argv.slice(2);
  const after = (flag: string, none?: string) => { const at = rest.indexOf(flag); return at >= 0 ? rest[at + 1] ?? "" : none; };
  const save = after("--save", "captain"), who = after("--who");
  if (cmd === "service") {
    const store = careerStore(save!);
    if (!save || rest.indexOf("--save") < 0 || store.load()) { console.log(!save || rest.indexOf("--save") < 0 ? "Name the new career's save: career.ts service --save <name>" : `There is a career at ${store.where} already. Choose another name; nothing was changed.`); process.exit(1); }
    store.save(careerAtService("James Darrow", rest.includes("--channel-night") ? { channel: true } : undefined));
    console.log(`A career that stands at the second mission is kept at ${store.where}.\nPlay it: npm start -- --save ${save}, then Your career.`);
    process.exit(0);
  }
  if ((cmd !== "show" && cmd !== "log") || !save || who === "") {
    console.log("Usage: npx tsx src/cli/career.ts show [--save name]\n       npx tsx src/cli/career.ts log [--who carrow] [--save name]\n       npx tsx src/cli/career.ts service --save <new name> [--channel-night]");
    process.exit(1);
  }
  const store = careerStore(save);
  const c = store.load();
  console.log(c ? (cmd === "log" ? inspectLog(c, who) : inspectCareer(c)).join("\n") : `No career saved at ${store.where}.`);
}
