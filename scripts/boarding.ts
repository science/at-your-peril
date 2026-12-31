/**
 * The deck fight measured by hundreds against the accounts (docs/design/boarding-while-fighting.md, B1). The odd-numbered small ships by default; --held-back adds the even ones
 * (no check any more: they have been opened); --large plays the larger ships instead, which were the check, run once (the plan, "The new check").
 *
 *   scripts/gate.sh --mb 400 --cores 1 --label "boarding" -- npx tsx scripts/boarding.ts [--seeds 200] [--held-back] [--large] [--case 51]
 */
import { Rng } from "../src/core/rng.ts";
import { BAND_WIDTH, CORE, PAR_TEMPER, type ShockKind } from "../src/crew/company.ts";
import { shockOdds } from "../src/orders/nerve.ts";
import { across, createFight, join, lash, nerveOf, ownLoss, partyBy, send, stepFight, type DeckFight, type Party, type Place, type Way } from "../src/orders/deck-fight.ts";
import { ASIDE, CASES, LARGE, type Band, type Case, type Lie } from "./boarding-cases.ts";

const flag = (n: string, or: string) => { const i = process.argv.indexOf(n); return i < 0 ? or : process.argv[i + 1]!; };
const seeds = Number(flag("--seeds", "200")), one = flag("--case", ""), held = process.argv.includes("--held-back");

const way = (id: string, ours: Place, hers: Place, perMin: number): Way => ({ id, name: id, ours, hers, perMin });
const WAYS: Record<Lie, Way[]> = {
  side: [way("gangway", "waist", "waist", 25), way("fore", "forecastle", "forecastle", 10), way("after", "quarterdeck", "quarterdeck", 10)],
  "our-bow-on-her-quarter": [way("bowsprit", "forecastle", "quarterdeck", 12)],
  "her-bow-on-us": [way("bowsprit", "waist", "forecastle", 8)],
  "our-fore-chains": [way("chains", "forecastle", "waist", 10), way("bowsprit", "forecastle", "forecastle", 8)],
  "her-bow-on-our-quarter": [way("quarter", "quarterdeck", "forecastle", 20)],
};

/** How many of a ship's fit people are on her open deck: the rest are at the guns below. A frigate's share is the Apollo's quarter bill (130 of 264 at her upper deck's guns); a two-decker's an ESTIMATE. */
const onDeck = (b: Band, fit: number): number => Math.min(b.onDeck ?? Infinity, Math.round(fit * (b.gundecks === 2 ? 0.35 : b.gundecks ? 0.5 : 1)));
/** Of those below so many are called up to repel boarders (Smyth: four from each gun's crew), and are there so long (s) after the first man is over (MUSTER_S). */
const CALLED = 1 / 3, CALLED_S = 60;
/** Her people at quarters: the soldiers aft with their muskets, and the rest three parts in ten aft, nine in twenty amidships, a quarter forward. */
function people(side: "ours" | "hers", b: Band, fit: number, more: Partial<Party> = {}): Party[] {
  const soldiers = Math.min(b.soldiers ?? 0, fit), rest = fit - soldiers, temper = { ...PAR_TEMPER, quality: b.quality ?? 0 };
  const share: [Place, number][] = [["quarterdeck", 0.3], ["waist", 0.45], ["forecastle", 0.25]];
  const out = share.map(([place, x]) => ({ id: `${side}:${place}`, side, name: place, men: Math.max(1, Math.round(rest * x)), arms: "cutlass", muskets: Math.round(rest * x * 0.2), temper, at: { deck: side, place }, ...(place === "quarterdeck" ? { leader: { name: "the lieutenant", up: b.captain !== false } } : {}), ...more }) as unknown as Party);
  if (soldiers) out.push({ id: `${side}:soldiers`, side, name: "the marines", men: soldiers, arms: "bayonet", muskets: soldiers, temper, at: { deck: side, place: "quarterdeck" } } as unknown as Party);
  return out;
}

function play(c: Case, seed: number) {
  const rng = new Rng(seed * 7919 + Math.round(c.n * 10)), ways = WAYS[c.lie].map((w, i) => (c.att.perMin && i === 0 ? { ...w, perMin: c.att.perMin } : w)), from = ways[0]!;
  // What the accounts do not say of a crew is not known: a band poorer, ordinary or a band better, by equal odds (the plan, D).
  const unknown = (b: Band): Band => ({ ...b, quality: b.quality ?? [-BAND_WIDTH, 0, BAND_WIDTH][Math.floor(rng.next() * 3)]! });
  c = { ...c, att: { ...c.att, ...unknown(c.att) }, def: { ...c.def, ...unknown(c.def) } };
  const fit = c.att.company - c.att.before, parties = people("hers", c.def, onDeck(c.def, c.def.company - c.def.before) - (c.def.rushed ?? 0), c.def.surprised ? { arms: "tools", guns: true } : {});
  // Side by side, men go over wherever they can, in proportion to what each way will pass; otherwise by the one way there is.
  const over = c.lie === "side" ? ways : [from], rate = over.reduce((n, w) => n + w.perMin, 0);
  const party = (id: string, men: number): Party[] => over.map((w, i) => ({ id: i ? `${id}:${w.id}` : id, side: "ours", name: id, men: Math.max(1, Math.round((men * w.perMin) / rate)), arms: "cutlass", muskets: Math.round((men * w.perMin * 0.3) / rate), temper: { ...PAR_TEMPER, quality: c.att.quality ?? 0 }, at: { deck: "ours", place: w.ours }, leader: { name: "the leader", up: !c.att.unled } }) as unknown as Party);
  parties.push(...party("first", c.att.first));
  if (c.att.second) parties.push(...party("second", c.att.second.men));
  if (c.def.rushed) parties.push(...over.map((w, i) => ({ id: i ? `theirs:${w.id}` : "theirs", side: "hers", name: "theirs", men: Math.max(1, Math.round((c.def.rushed! * w.perMin) / rate)), arms: "cutlass", muskets: Math.round((c.def.rushed! * w.perMin * 0.3) / rate), temper: { ...PAR_TEMPER, quality: c.def.quality ?? 0 }, at: { deck: "hers", place: w.hers }, leader: { name: "their leader", up: true } }) as unknown as Party));
  parties.push(...people("ours", c.att, Math.max(3, onDeck(c.att, fit) - c.att.first - (c.att.second?.men ?? 0))));
  const f: DeckFight = createFight({ decks: { ours: c.att, hers: c.def }, ways, parties, coded: ["hers"], ...(c.def.grape ? { guns: [{ id: "g", side: "hers", at: "quarterdeck", bears: { deck: "ours", place: from.ours }, party: "hers:quarterdeck", need: 3, ready: 0 }] } : {}) });
  // What the account says had just befallen her people: a party that breaks has gone below, but for its core.
  const shocks: ShockKind[] = [...(c.def.captain === false ? ["captain-down" as const] : []), ...(c.def.officers ? ["officers-down" as const] : []), ...Array.from({ length: c.def.raked ?? 0 }, () => "raked" as const)];
  for (const p of f.parties) if (p.side === "hers" && shocks.some((k) => rng.next() < shockOdds(k, nerveOf(f, p), p.temper))) { p.men = Math.max(1, Math.round(p.men * CORE)); p.began = p.men; }
  if (c.def.grape) partyBy(f, "hers:quarterdeck")!.guns = true;
  const of = (id: string) => over.map((w, i) => ({ p: partyBy(f, i ? `${id}:${w.id}` : id)!, w, men: Math.max(1, Math.round(((id === "first" ? c.att.first : c.att.second?.men ?? 0) * w.perMin) / rate)) }));
  const firsts = of("first"), sendAll = (id: string) => { for (const { p, w } of of(id)) if (!p.gone) { p.at = { deck: "ours", place: w.ours }; send(p, { deck: "hers", place: w.hers }, { way: w.id, on: true }); } };
  // Their own rush, which failed: played by those who made it. Null when it does not fail, for in truth it did.
  if (c.def.rushed) {
    const theirs = f.parties.filter((p) => p.name === "theirs");
    for (const p of theirs) send(p, { deck: "ours", place: ways.find((w) => w.hers === p.at.place)!.ours }, { on: true });
    let t = 0;
    const going = () => theirs.some((p) => !p.gone && !p.broken && p.task.kind === "take");
    for (; t < 600 && !f.over && going(); t++) stepFight(f, 1, rng);
    if (f.over || going() || f.apart) return null;
    for (const { p } of of("first")) if (p.gone || p.broken) return null; // they who go over in their turn have to be there
  }
  const downAt = { ours: f.decks.ours.down, hers: f.decks.hers.down };
  const first0 = partyBy(f, "first")!; let ledDown = false;
  let rushes = 0, went = -1, beaten = false, across1 = false, ended = 0, again = 0;
  let boarded = -1;
  for (let t = 0; t < 45 * 60 && !f.over; t++) {
    if (boarded >= 0 && t === boarded + CALLED_S && c.def.gundecks) {
      const fitNow = c.def.company - c.def.before, men = Math.round((fitNow - onDeck(c.def, fitNow)) * CALLED);
      f.parties.push({ ...people("hers", c.def, 4)[1]!, id: "hers:from below", name: "from below", men, began: men, muskets: 0, loaded: true, lost: c.def.before / c.def.company, task: { kind: "hold" }, jolts: 0, tired: 0 });
    }
    if (c.att.second && t === c.att.second.after) sendAll("second");
    const home = firsts.every(({ p }) => p.gone || (p.at.deck === "ours" && !p.crossing && p.task.kind === "hold"));
    if (t >= again && rushes < (c.att.rushes ?? 1) && home) {
      if (rushes > 0) for (const { p, men } of firsts) { // those who will come again, made up from the rest of her people
        const rest = partyBy(f, "ours:waist")!, more = Math.min(men - p.men, Math.max(0, rest.men - 3));
        if (p.gone && more > 0) { delete p.gone; p.men = 0; }
        if (p.gone) continue;
        join(p, Math.max(0, more), ownLoss(rest)); rest.men -= Math.max(0, more); if (!p.leader?.up) p.leader = { name: "another", up: true };
      }
      rushes++; again = t + 240; sendAll("first"); across1 = false; if (went < 0) went = t;
    }
    if (f.lashings.length < 2 && !f.apart) lash(f, "ours");
    if (stepFight(f, 1, rng).some((e) => e.type === "leader-down" && e.party === "first")) ledDown = true;
    const on = f.parties.filter((p) => p.side === "ours").reduce((n, p) => n + across(p), 0);
    if (on > 0) { across1 = true; if (boarded < 0) boarded = t; }
    // Beaten when they are home, taken or down: not when the first man over is cut down and the rest are still coming.
    if (across1 && on === 0 && !f.over && rushes === 1 && firsts.every(({ p }) => p.gone || p.task.kind !== "take")) beaten = true;
    // Those who went are home, or will not go; and nobody is to go again: it is over.
    if (on === 0 && rushes >= (c.att.rushes ?? 1) && t > again - 180 && !f.parties.some((p) => p.side === "ours" && p.crossing)) break;
    ended = t;
  }
  const carried = !!f.over && f.over.side === "hers";
  return { carried, first: carried && !beaten, minutes: (ended - went) / 60, ours: f.decks.ours.down - downAt.ours, hers: f.decks.hers.down - downAt.hers, leader: !first0.leader!.up || ledDown };
}

const mid = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)]! : NaN; };
const mean = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / Math.max(1, xs.length);
const all: { c: Case; beat: number; carried: number }[] = [];
const large = process.argv.includes("--large");
const aside = process.argv.includes("--aside");
for (const c of aside ? ASIDE : large ? LARGE : CASES) {
  if (one ? String(c.n) !== one : Math.floor(c.n) % 2 === 0 && !held && !large && !aside) continue;
  const r: NonNullable<ReturnType<typeof play>>[] = [];
  for (let s = 1; r.length < seeds && s < seeds * 20; s++) { const x = play(c, s); if (x) r.push(x); }
  const n = r.length;
  const won = r.filter((x) => x.carried), lost = r.filter((x) => !x.carried);
  const p = (x: number) => `${Math.round((100 * x) / n)}`.padStart(3);
  all.push({ c, beat: 1 - r.filter((x) => x.first).length / n, carried: won.length / n });
  console.log(`${String(c.n).padStart(4)} ${c.name.padEnd(38)} first rush beaten ${p(n - r.filter((x) => x.first).length)} (it was ${c.first}); carried in the end ${p(won.length)} (it was ${c.end}); ${mid(won.map((x) => x.minutes)).toFixed(1)} min when carried; ` +
    `down when beaten ${mean(lost.map((x) => x.ours)).toFixed(0)} of the boarders' ship, ${mean(lost.map((x) => x.hers)).toFixed(0)} of the other; its leader down in ${p(r.filter((x) => x.leader).length)}`);
}
const f = all.filter((x) => x.c.first === "beaten"), g = all.filter((x) => x.c.first === "carried"), pc = (x: number) => Math.round(100 * x);
console.log(`Where the first rush was beaten, the model beats it ${pc(mean(f.map((x) => x.beat)))} in 100 (${f.length} cases); where it carried her, the model carries her at the first ${pc(1 - mean(g.map((x) => x.beat)))} in 100 (${g.length}). Over all, beaten ${pc(mean(all.map((x) => x.beat)))} in 100.`);
