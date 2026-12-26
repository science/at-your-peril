/**
 * What comes of a captain's plan when three French vessels come out to look at him (docs/design/called-on-deck.md, "Measured"):
 * each plan played over many seeds, giving its orders as a player does and acting only on what is told on deck.
 *
 *   npx tsx scripts/called-on-deck.ts [plan...] [--seeds 1-12] [-v]
 */
import { calledOnDeckLevel } from "../src/cli/called-on-deck-level.ts";
import { createSession, execute, type Session } from "../src/cli/session.ts";
import { NAUTICAL_MILE, toKnots } from "../src/core/units.ts";
import { rangeTo } from "../src/core/relative.ts";
import { compassWords } from "../src/core/angles.ts";
import { ours, type GameEvent } from "../src/orders/world.ts";
import { shipOf, sortieDoing, sortieShip } from "../src/orders/sortie.ts";
import { sortieOutcome, type CounselFacts, type Seen } from "../src/orders/sortie-watch.ts";
import { depthAt } from "../src/coast/coast.ts";
import { harmOf } from "../src/orders/captain.ts";
import { runTo } from "../src/time/controller.ts";
import { meetingReport } from "../src/present/sortie-words.ts";
import { describeEvent } from "../src/present/text.ts";

interface Hand { s: Session; told: GameEvent[]; note: Record<string, number | string | undefined>; say: (line: string) => void }
type Plan = (h: Hand) => void;
const w0 = (h: Hand) => h.s.clock.world;
const heard = (h: Hand, what: string) => h.told.find((e) => e.type === "SeaMeeting" && e.data!.what === what);
const once = (h: Hand, key: string, f: () => void) => { if (h.note[key] === undefined) { h.note[key] = w0(h).t; f(); } };
const NAME: Record<string, string> = { sentinelle: "Sentinelle", bergeronnette: "Bergeronnette", "deux-soeurs": "Deux Soeurs" };
const WORD: Record<string, string> = { sentinelle: "gun-brig", bergeronnette: "lugger", "deux-soeurs": "chasse-marée" };
const state = (h: Hand, id: string) => w0(h).convoy!.vessels.find((x) => x.id === id)?.state;
const range = (h: Hand, id: string) => rangeTo(ours(w0(h)).ship, shipOf(w0(h), id)!.ship);

/** The colours and the drum, once. */
const ready = (h: Hand) => once(h, "ready", () => { h.say("hoist our colours"); h.say("beat to quarters"); });
/** After one of them: crowd sail and make for her, and in gunshot lie on her beam at half a cable and fire as the guns bear. Struck, the cutter takes her, when no other of them is at her guns close by; that one is answered first. In or gone, he stands out to sea. */
function after(h: Hand, id: string): void {
  const gone = (x: string) => ["taken", "struck"].includes(state(h, x) ?? "") || sortieShip(w0(h), x)!.ashore !== undefined;
  const other = ["sentinelle", "bergeronnette"].find((x) => x !== id && !gone(x) && range(h, x) < 3 * 185);
  if (gone(id) && other) { after(h, other); return; }
  if (state(h, id) === "struck") { once(h, `sent ${id}`, () => { h.say("heave to"); h.say(`send the cutter to take possession of the ${NAME[id]}`); }); return; }
  if (heard(h, "all-in")) h.note.allIn = 1;
  if (gone(id) || (h.note.allIn && !h.note.goesIn && range(h, id) > 800)) { once(h, "leaves", () => { h.say("cease fire"); h.say("steer northeast"); h.say("make all sail"); }); return; }
  if (h.note.leaves !== undefined) return;
  if (h.note.after !== id) { h.note.after = id; h.note.close = undefined; h.say("make all sail"); h.say(`make for the ${NAME[id]}`); }
  if (h.note.close === undefined && range(h, id) < 4 * 185) { h.note.close = 1; h.say(`engage the ${NAME[id]}`); h.say("run out the guns"); h.say(`fire at the ${NAME[id]} as they bear`); }
}
/** Off on the course the master names, to have them the furthest from their guns. */
function away(h: Hand, sail: string): void {
  const f = heard(h, "counsel")?.data!.facts as CounselFacts | undefined;
  if (!f) return;
  once(h, "go", () => { h.say(`steer ${compassWords(f.draw.heading)}`); h.say(`set ${sail}`); });
}
/** The one worth going for, as the officers name them: the furthest from home of those they say can be cut off. */
const pick = (e: GameEvent) => [...((e.data!.seen ?? []) as Seen[])].filter((x) => x.cut).sort((a, b) => b.cut!.off - a.cut!.off)[0]?.id;

const PLANS: Record<string, Plan> = {
  /** Heaves to and looks at them, and does nothing whatever they do. */
  nothing: (h) => once(h, "go", () => h.say("heave to")),
  /** Makes off under all sail and does not come back. */
  runs: (h) => away(h, "plain sail"),
  /** Goes straight at the gun-brig, and whatever she does goes after her. */
  "goes at the brig": (h) => { once(h, "go", () => ready(h)); after(h, state(h, "sentinelle") === "taken" ? "bergeronnette" : "sentinelle"); },
  /** The same, and follows her in under her battery if she gets there. */
  "follows her in": (h) => { h.note.goesIn = 1; PLANS["goes at the brig"]!(h); },
  /** Off under easy sail; as soon as he is told one can be cut off, turns on her. */
  "draws them off": (h) => {
    away(h, "topsails");
    const cue = heard(h, "could-cut") ?? heard(h, "home");
    if (cue && h.note.prey === undefined) h.note.prey = pick(cue);
    if (heard(h, "fighting")) h.note.prey ??= "sentinelle";
    if (h.note.prey) { ready(h); after(h, String(h.note.prey)); }
  },
  /** The same, and lets her look a slack ship when they follow. */
  "draws them, looking slack": (h) => { if (heard(h, "following")) once(h, "slack", () => h.say("look like a slack ship")); PLANS["draws them off"]!(h); },
  /** The same, but holds on another mile and a half after he is told so, or until they turn. */
  "draws them further": (h) => {
    away(h, "topsails");
    if (heard(h, "could-cut")) h.note.told ??= w0(h).t;
    const turned = heard(h, "home");
    if (turned) h.note.prey ??= pick(turned);
    if (heard(h, "fighting") || (h.note.told !== undefined && w0(h).t - Number(h.note.told) > 1500)) h.note.prey ??= "sentinelle";
    if (h.note.prey) { ready(h); after(h, String(h.note.prey)); }
  },
  /** Makes for the shore side of them from the first, after the lugger's or the chasse-marée's way home. */
  "cuts off the chasse-marée": (h) => { once(h, "go", () => ready(h)); after(h, state(h, "deux-soeurs") === "taken" || state(h, "deux-soeurs") === "escaped" ? "bergeronnette" : "deux-soeurs"); },
  /** French colours, and lies to till they come within hail; then his own, and at the brig. */
  "French colours": (h) => {
    once(h, "go", () => { h.say("hoist French colours"); h.say("heave to"); h.say("beat to quarters"); });
    if (heard(h, "looking") || h.told.some((e) => e.type === "EscortAlerted") || range(h, "sentinelle") < 700) once(h, "own", () => h.say("hoist our colours"));
    if (h.note.own !== undefined) after(h, "sentinelle");
  },
  /** The same, with the midshipman muddling his flags when she makes the private signal. */
  "French colours, gaining time": (h) => {
    if (h.told.some((e) => e.type === "PrivateSignal")) { h.note.gained = 0; }
    if (h.note.gained !== undefined && h.note.own === undefined && Number(h.note.gained) < 3) { h.note.gained = Number(h.note.gained) + 1; h.say("gain time"); }
    PLANS["French colours"]!(h);
  },
};

const args = process.argv.slice(2), v = args.includes("-v"), at = args.indexOf("--seeds"), [a, b] = (at >= 0 ? args[at + 1]! : "1-12").split("-").map(Number);
const names = args.filter((x, i) => PLANS[x] && i !== at + 1), plans = names.length ? names : Object.keys(PLANS);
for (const plan of plans) {
  const rows: string[] = [];
  for (let seed = a!; seed <= (b ?? a!); seed++) {
    const s = createSession(calledOnDeckLevel(seed), { scenario: "called-on-deck", seed, autoPause: "normal" }), w = s.clock.world;
    const h: Hand = { s, told: [], note: {}, say: (line) => { const said = execute(s, line); if (v) console.log(`   [${((w.t - 10800) / 60).toFixed(0)}] > ${line}\n     ${said.join("\n     ")}`); } };
    let events: GameEvent[] = [], stops = 0, quiet = 0, last = w.t;
    s.observers.push((_w, es) => { events.push(...es); });
    while (!w.convoy!.ended && w.t < 9 * 3600) {
      h.told = events; events = [];
      // The pilot and the master minded when they would keep her off the ground, as any captain would.
      if (h.told.some((e) => e.type === "Inquiry") && /Shoal water ahead|aground if/.test(h.told.map((e) => describeEvent(e, w) ?? "").join(" "))) h.say("yes");
      PLANS[plan]!(h);
      for (const e of h.told) { if (e.type === "SeaMeeting" && e.data!.stop) { stops++; quiet = Math.max(quiet, e.t - last); last = e.t; } if (v) { const t = describeEvent(e, w); if (t && e.significance >= 1 && !/Leadsman/.test(t)) console.log(`   [${((e.t - 10800) / 60).toFixed(0)}] ${t}`); } }
      if (v && w.t % 120 < 30) console.log(`   [${((w.t - 10800) / 60).toFixed(0)}] ${w.sortie!.mood}: ${[ours(w), ...w.sortie!.ships.map((x) => shipOf(w, x.id)!)].map((x) => `${x.ship.name.slice(0, 5)} ${x.ship.x.toFixed(0)},${x.ship.y.toFixed(0)} ${toKnots(x.ship.u).toFixed(1)}kn ${depthAt(w, x.ship).toFixed(0)}m hurt ${harmOf(x).men}/${harmOf(x).guns} ${w.sortie!.ships.some((y) => y.id === x.id) ? sortieDoing(w, x.id).split(";")[0] : ""}`).join(" | ")}`);
      runTo(s.clock, w.t + 30);
    }
    if (v) console.log(meetingReport(w).join("\n"));
    const o = sortieOutcome(w), so = w.sortie!;
    rows.push(`  ${String(seed).padStart(2)} wind ${String(w.wind.meanDir.toFixed(0)).padStart(3)} ${toKnots(w.wind.meanSpeed).toFixed(0).padStart(2)}kn daring ${so.daring.toFixed(2)} leash ${(so.leash / NAUTICAL_MILE).toFixed(1)}: ${((w.t - 10800) / 60).toFixed(0).padStart(3)} min, ${w.convoy!.ended}/${so.watch.over?.how ?? "-"} home:${so.why ?? "-"} taken [${[...o.taken, ...o.struck].map((x) => WORD[x]).join(", ")}] ashore [${o.ashore.map((x) => WORD[x]).join(", ")}] men ${o.men} spars ${o.masts.join("+") || 0} guns W${o.west} C${o.near} stops ${stops} quiet ${(quiet / 60).toFixed(0)}`);
  }
  console.log(`${plan}\n${rows.join("\n")}`);
}
