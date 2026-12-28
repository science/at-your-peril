/**
 * The officers' choices put to Jev (docs/design/orders-as-aims.md, A7; docs/review/officers-judged.md): the corpus made from seeded games, asked and scored.
 *
 *   npx tsx scripts/officer-corpus.ts generate              play the games and write test/fixtures/officers/choices.jsonl (free)
 *   npx tsx scripts/officer-corpus.ts cost [--sample N]     how many are not yet asked, and what asking them would cost (free)
 *   LIVE_JEV=1 npx tsx scripts/officer-corpus.ts jev [--sample N]   ask Jev about those not yet recorded (paid)
 *   npx tsx scripts/officer-corpus.ts report [-v]           where he agrees with the coded rules and where he does not (free)
 *   npx tsx scripts/officer-corpus.ts show <id>             one choice as he is asked it, and what he answered (free)
 *
 * The games: the ship's cutter and the anchors in every state of the orders table (test/support/order-table.ts), given orders aloud and
 * quietly; and whole levels at several seeds, with the boats away. In all of them the game goes by the coded rules, and the captain says no
 * to every question a minute after it is put.
 */
import { doAsTold } from "./plain-captain.ts";
import { agreementOf, CHOICES_FILE, distinct, DOLLARS_PER_MTOK, estimateOf, groupOf, JEV_FILE, readChoices, sampleOf, thinned, writeChoices, type CorpusChoice } from "../src/cli/officer-corpus.ts";
import { SCENARIOS } from "../src/cli/scenarios.ts";
import { createSession, execute } from "../src/cli/session.ts";
import { loadKeys } from "../src/command/keys.ts";
import { officerKey, officerRequest, RecordedJevOfficer, TypeSafeOfficer } from "../src/command/officer-mind.ts";
import { Recording } from "../src/command/recorded.ts";
import { awayBoat, carryOutSignal, officerOf } from "../src/orders/boat-officer.ts";
import { boatVessel } from "../src/orders/boats.ts";
import { startJudging } from "../src/orders/judged.ts";
import { ours, type World } from "../src/orders/world.ts";
import { sayMatters } from "../src/present/judged-words.ts";
import { ANCHOR_ROWS, away, BOAT_ROWS, roped } from "../test/support/order-table.ts";

/** The most of any one kind of choice that the corpus keeps. */
const MOST = 16;

export interface CorpusGame { id: string; seed: number; make: () => World; /** Orders, and "wait N" between. */ lines: string[]; /** Run on so long after the last (min). */ minutes: number; /** He is this long about his answer (min; 1). */ slow?: number; /** Or played to its end by a captain who does as he is told. */ told?: true }

/** Play one game by the coded rules, and give every choice that came. */
export function playedFor(g: CorpusGame): CorpusChoice[] {
  const s = createSession(g.make(), { autoPause: "off", seed: g.seed }), w = s.clock.world, j = startJudging(w, "note", g.seed);
  s.observers.push(() => { for (const m of j.made) sayMatters(w, m.facts); });
  if (g.told) doAsTold(s, (l) => execute(s, l).join("\n"));
  else for (const line of [...g.lines, `wait ${g.minutes}`]) {
    const wait = line.match(/^wait (\d+)$/);
    if (!wait) { execute(s, line); continue; }
    for (let i = 0; i < Number(wait[1]) && !s.dayEnded; i++) {
      const asked = w.officers.inquiry;
      if (asked && w.t - asked.at >= 60 * (g.slow ?? 1)) execute(s, "no");
      execute(s, "wait 1");
    }
  }
  return j.made.map(({ choice, options, coded, settled, facts, raised, id }) => ({ id: `${g.id}#${id}`, game: g.id, seed: g.seed, t: raised, choice, options, coded, ...(settled ? { settled } : {}), facts }));
}

const darkened = (w: World): World => { ours(w).lights = "darkened"; return w; };
const follow = () => ({ kind: "follow" }) as const;
/** A level at a seed, par not worked out. */
const level = (name: string, seed: number, lines: string[], minutes: number, told?: true): CorpusGame => ({ id: `${name} ${seed}`, seed, make: () => SCENARIOS[name]!.create(seed, { par: false }), lines, minutes, ...(told ? { told } : {}) });

export function games(): CorpusGame[] {
  const out: CorpusGame[] = [];
  const table = (id: string, make: () => World, lines: string[], minutes = 25) => out.push({ id, seed: 3, make, lines, minutes });
  for (const r of BOAT_ROWS) for (const line of ["recall the cutter", "recall the cutter quietly", "signal the cutter to heave to"]) table(`${line} | ${r.state}`, r.make, [line]);
  for (const r of ANCHOR_ROWS) table(`left alone | ${r.state}`, r.make, []);
  for (const m of [926, 1852, 3704, 5556]) for (const kn of [0, 3, 5]) for (const hour of [8, 23]) {
    const at = `${m} m, ${kn} kn, ${hour} h`, o = { m, hour, ...(kn ? { kn } : {}) };
    table(`recall | ${at}`, () => away("leading", follow, o), ["recall the cutter"]);
    table(`steer north | ${at}`, () => away("leading", null, o), ["signal the cutter to steer north"]);
    if (hour === 23) for (const l of ["recall the cutter", "signal the cutter to heave to"]) table(`darkened, ${l} | ${at}`, () => darkened(away("leading", follow, o)), [l]);
    if (kn) table(`make sail, then recall | ${at}`, () => away("leading", follow, o), ["recall the cutter", "wait 8", "steer east", "set plain sail"]);
  }
  for (const seed of [1, 2, 3]) {
    out.push(level("demo", seed, ["hoist out the cutter", "wait 15", "away the cutter", "wait 12", "make sail topsails", "steer west", "wait 8", "recall the cutter"], 40));
    out.push(level("landing", seed, [], 0, true));
    out.push(level("pickup", seed, [], 0, true));
    // A captain slow to answer, his boat away in a rising wind, and the sails his own: his officers' matters come due together.
    for (const slow of [1, 5]) for (const l of ["recall the cutter", "recall the cutter quietly", "signal the cutter to heave to"]) for (const m of [926, 4500]) {
      out.push({ id: `sail-drill ${seed}, ${l}, ${m} m, ${slow} min`, seed, slow, make: () => sentOff(SCENARIOS["sail-drill"]!.create(seed, { par: false }), m, []), lines: ["steer east", "set the topsails", "set the topgallants", "set the courses", "wait 2", l], minutes: 45 });
      out.push({ id: `sail-drill ${seed}, all plain sail, ${l}, ${m} m, ${slow} min`, seed, slow, make: () => sentOff(SCENARIOS["sail-drill"]!.create(seed, { par: false }), m, []), lines: ["steer east", "set the royals", "set the topsails", "set the topgallants", "set the courses", "wait 10", l], minutes: 30 });
    }
    for (const m of [1852, 5000]) {
      for (const l of ["recall the cutter", "recall the cutter quietly", "signal the cutter to heave to"]) out.push({ id: `first-command ${seed}, false colours, ${l}, ${m} m`, seed, slow: 3, make: () => sentOff(SCENARIOS["first-command"]!.create(seed, { par: false }), m, ["hoist french colours"], 200), lines: [l], minutes: 25 });
      for (const l of ["recall the cutter", "signal the cutter to heave to"]) out.push({ id: `landing ${seed}, ${l}, ${m} m`, seed, slow: 3, make: () => sentOff(SCENARIOS.landing!.create(seed, { par: false }), m, [], 0), lines: [l, "wait 20", "darken ship"], minutes: 60 });
    }
  }
  return out;
}

/** Her cutter hoisted out as she lies hove to, and put so far off (m) on a bearing from the ship, out on her errand: as the orders table puts her (`away`). */
function sentOff(w: World, m: number, lines: string[], bearing = 45): World {
  const s = createSession(w, { autoPause: "off" });
  for (const l of [...lines, "heave to", "hoist out the cutter"]) execute(s, l);
  for (let i = 0; i < 60 && (!roped(w) || !!ours(w).boats.work); i++) { if (w.officers.inquiry) execute(s, "no"); execute(s, "wait 1"); }
  const me = ours(w), a = (bearing * Math.PI) / 180, far = { x: me.ship.x + 9000 * Math.sin(a), y: me.ship.y + 9000 * Math.cos(a) };
  if (!awayBoat(w, undefined, [far]).ok) throw new Error("not sent away");
  const o = officerOf(w)!, b = boatVessel(w)!;
  me.boatRope = null;
  Object.assign(o, { duty: "leading", clear: true, from: { x: me.ship.x, y: me.ship.y }, course: [far], leg: 0, sheer: 0 });
  Object.assign(b.ship, { x: me.ship.x + m * Math.sin(a), y: me.ship.y + m * Math.cos(a), u: 0, v: 0 });
  carryOutSignal(w, b, [{ kind: "heave-to" }], null);
  return w;
}

const flag = (args: string[], n: string): string | undefined => { const i = args.indexOf(n); return i < 0 ? undefined : args[i + 1]; };
const MONEY = (d: number): string => `$${d.toFixed(5)}`;

async function main(cmd: string | undefined, args: string[]): Promise<void> {
  const rec = new Recording(JEV_FILE), cs = readChoices(), n = Number(flag(args, "--sample") ?? Infinity);
  const wanted = sampleOf(cs, n).filter((c) => !rec.get(officerKey(officerRequest(c))));
  if (cmd === "generate") {
    const all: CorpusChoice[] = [];
    const only = flag(args, "--only");
    for (const g of games().filter((x) => !only || x.id.includes(only))) { const got = playedFor(g); all.push(...got); console.log(`${String(got.length).padStart(3)}  ${g.id}`); }
    const different = distinct(all), once = thinned(different, MOST);
    if (!only) writeChoices(once);
    console.log(`${all.length} choices in ${games().length} games, ${different.length} of them different questions; ${once.length} kept, at most ${MOST} of a kind, in ${CHOICES_FILE}`);
    const by = new Map<string, number>();
    for (const c of once) by.set(groupOf(c), (by.get(groupOf(c)) ?? 0) + 1);
    for (const [g, k] of [...by].sort()) console.log(`${String(k).padStart(4)}  ${g}`);
  } else if (cmd === "cost") {
    const e = estimateOf(wanted);
    console.log(`${e.calls} calls to make, about ${e.tokens} tokens: ${MONEY(e.dollars)}`);
  } else if (cmd === "jev") {
    if (process.env.LIVE_JEV !== "1") throw new Error("Asking Jev costs money: run with LIVE_JEV=1, and only within what the user has allowed.");
    if (!loadKeys().typesafe) throw new Error("No TypeSafe key: set TYPESAFE_API_KEY or put it in credentials/env.production.");
    const e = estimateOf(wanted);
    console.log(`${e.calls} calls to make, about ${e.tokens} tokens: ${MONEY(e.dollars)}`);
    const live = new TypeSafeOfficer(), jev = new RecordedJevOfficer(rec, live), t0 = performance.now();
    try { for (const c of wanted) await jev.ask(officerRequest(c)); } finally {
      for (const c of n === Infinity ? cs : []) rec.get(officerKey(officerRequest(c)));
      rec.save({ prune: n === Infinity }); // the whole corpus asked for: answers to questions no longer in it are dropped
      console.log(`${live.calls} calls made, ${live.tokens} tokens by the service's count: ${MONEY((live.tokens * DOLLARS_PER_MTOK) / 1e6)}; ${Math.round((performance.now() - t0) / Math.max(1, live.calls))} ms each`);
    }
  } else if (cmd === "report") {
    const a = agreementOf(cs, rec), pct = (t: { n: number; agree: number }) => (t.n ? `${t.agree} of ${t.n} (${Math.round((100 * t.agree) / t.n)}%)` : "none");
    console.log(`open to a judge in play: ${pct(a.open)} agree\nsettled by a rule:       ${pct(a.settled)} agree\nnot asked: ${a.unasked}; an option gains ${a.leaning.toFixed(3)} by being put first`);
    for (const g of [...a.groups].sort((x, y) => x.group.localeCompare(y.group))) console.log(`  ${pct(g).padEnd(18)} mean odds for the coded rule ${g.mean.toFixed(2)}  ${g.settled ? "[settled] " : ""}${g.group}`);
    if (args.includes("-v")) for (const r of a.rows.filter((x) => !x.agrees).sort((x, y) => x.coded - y.coded)) console.log(`  ${r.coded.toFixed(2)} for ${r.c.coded}, Jev ${r.jev}: ${r.c.id}`);
  } else if (cmd === "show") {
    const c = cs.find((x) => x.id === args.join(" "));
    if (!c) throw new Error("No such choice.");
    console.log(JSON.stringify(officerRequest(c), null, 1), "\ncoded:", c.coded, c.settled ? "(settled)" : "", "\nJev:", JSON.stringify(rec.get(officerKey(officerRequest(c)))));
  } else console.log("usage: npx tsx scripts/officer-corpus.ts generate | cost [--sample N] | jev [--sample N] | report [-v] | show <id>");
}

if (import.meta.url === `file://${process.argv[1]}`) await main(process.argv[2], process.argv.slice(3));
