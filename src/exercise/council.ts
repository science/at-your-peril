/**
 * The officers' council (docs/design/the-council.md, C3; T227): on a morning of the week the captain asks his officers to breakfast, and they tell him what they know, differ about it, and go away
 * with something settled. It is made each morning as an ordinary book for the lightbox (lightbox.ts), out of what they know (council-facts.ts), what they would do (council-plans.ts) and how each of
 * them says it (council-words.ts), so that the page, the terminal and the book test play it as they do any other. What it settles, and what has been said in it, are written in the week when it is over.
 * Another mission would supply its own facts, plans and words, and have the same scene.
 */
import { councilFacts, type Company, type Seat, type Sitter } from "./council-facts.ts";
import { agreeNext, lookDraws, objections, planStands, proposals, settled, type Objection, type Plan } from "./council-plans.ts";
import * as W from "./council-words.ts";
import type { Book, Act, Jot, Line, Moment, Play, Saying, When, Own, Whereabouts } from "./lightbox.ts";
import { aimsLaid } from "./council-legs.ts";
import { heardOn } from "./week-feint.ts";
import { weekChart } from "./week-chart.ts";
import { morningChoices, type Choice } from "./week-day.ts";
import { lastDeed, newsDeed } from "./week-three.ts";
import type { DistrictId } from "./week-bay.ts";
import { keepNotes, memoOf, onTheSheet, type Noting } from "./council-notes.ts";
import { numberWords } from "../core/words.ts";
import type { Jetty } from "./week-jetty.ts";
import type { Week } from "./week.ts";

export interface Council {
  book: Book;
  /** For each way it may end with something settled: the plan, who is against it, and the thing said by which the captain heard that. */
  plans: Record<string, { plan: Plan; against?: Sitter; heard?: string }>;
  /** For each moment and each thing said, which ways of saying things are used up by it. */
  uses: Record<string, string[]>;
  /** For each of the same, what is worth noting of it (council-notes.ts; T309). */
  notes: Record<string, Noting[]>;
  /** Where the first lieutenant says of a raid at Erquy that it is too near the cove: heard here, he does not say it again at the chart (`Week.coveTold`). */
  cove: string[];
  /** The same of where he hears that the coast is sitting up for her since the last raid (`Week.sittingTold`). */
  sitting: string[];
  /** Who has spoken of the jetty at Saint-Quay this morning, if anybody has: it is on the chart after that (week-jetty.ts). */
  jetty?: Jetty["by"];
}

/** The most choices of his own that the captain is offered at once. */
const OWN = 6;

/** Everything that he may do and nobody has proposed: first a raid, a look, a sight of her, each where it would tell, and to stay where he is; then the rest, which he has to name for himself. */
function others(week: Week, plans: readonly Plan[]): Choice[] {
  const firsts = plans.flatMap((p) => [p.aims[0]!, planStands(week, p).today]).map((c) => JSON.stringify(c)), free = morningChoices(week).filter((c) => !firsts.includes(JSON.stringify(c))), of = (k: Choice["kind"], n: number) => free.filter((c) => c.kind === k).slice(0, n);
  const first = [...of("take", 1), ...of("raid", 2), ...of("look", 2), ...of("stand", 2), ...of("anchorage", 1), ...of("show", 1), ...of("offing", 1), ...of("show", 3).slice(1), ...of("raid", 5).slice(2)];
  return [...first.slice(0, OWN), ...free.filter((c) => !first.slice(0, OWN).includes(c))];
}

export function councilOf(week: Week, company: Company): Council {
  const chart = weekChart(week), facts = councilFacts(week, company, chart), said = week.council?.said ?? {}, built: Record<string, number> = {}, uses: Council["uses"] = {}, notes: Council["notes"] = {}, cove: string[] = [], sitting: string[] = [];
  const ofCove = (o: Objection | undefined, c: Choice, where: string): void => { if (o?.why === "sitting-up") sitting.push(where); if (o?.why === "near-the-cove" && o.sitter.role === "first-lieutenant" && c.kind === "raid" && c.battery === "erquy") cove.push(where); };
  let noted: string[] = [], jotted: Noting[] = [], shared = 1;
  const miles = (d: DistrictId) => numberWords(Math.round(chart.places.find((p) => p.id === d)!.fromCove.miles)), deed = newsDeed(week), done = deed && "district" in deed.choice ? deed.choice.district : undefined;
  // Each note goes with the line that it is a note of: those made since the last line, with the next (`W.Ctx.made`). `here`: the place that is being spoken of; `stray`: those of a man who had then nothing to say.
  let pending: Jot[] = [], last: { jots?: readonly Jot[]; by?: string } | undefined, here: DistrictId | undefined; const stray: Record<string, Jot[]> = {};
  const note = (n: Noting): void => { jotted.push(n); const { from: _, at, ...jot } = n; pending.push({ ...jot, ...(at ? { at } : {}) }); };
  const close = (): void => { if (last && pending.length) { last.jots = [...(last.jots ?? []), ...pending]; pending = []; } };
  const made = <L extends Line | undefined>(line: L, on?: Whereabouts): L => {
    if (!line) { close(); return line; }
    const ats = [...new Set(pending.flatMap((n) => (n.at ? [n.at] : [])))], where = on ?? line.on ?? (ats.length === 1 ? { place: ats[0]! } : here ? { place: here } : undefined), out = { ...line, ...(where ? { on: where } : {}), ...(pending.length ? { jots: [...(line.jots ?? []), ...pending] } : {}) };
    pending = []; last = out; return out;
  };
  const use = (id: string): void => { built[id] = (built[id] ?? 0) + shared; noted.push(id); const m = memoOf(week, id, miles, done), by = m && company.sitters.find((s) => s.seat === m.seat)?.name; if (m && by) { const { seat: _, ...n } = m; note({ ...n, by, from: id }); } }, tired = (id: string) => (said[id] ?? 0) * 10 + (built[id] ?? 0) * 15;
  const stands = planStands(week), mine = proposals(week, company, facts);
  const x: W.Ctx = {
    week, company, chart, facts, mine,
    pick: (key, ways) => { const i = ways.findIndex((_, k) => !tired(`${key}#${k}`)); if (i < 0) return undefined; use(`${key}#${i}`); return ways[i]; },
    turn: (key, ways) => { const i = ways.map((_, k) => k).sort((a, b) => tired(`${key}#${a}`) - tired(`${key}#${b}`) || a - b)[0]!; use(`${key}#${i}`); return ways[i]!; },
    note, made,
  };
  /** What is worth his remembering of it, kept under where it will be heard. */
  const noting = <T>(where: string, f: () => T): T => { jotted = []; pending = stray[where] ?? []; last = undefined; delete stray[where]; const out = f(); close(); if (pending.length) stray[where] = pending; pending = []; if (jotted.length) notes[where] = [...(notes[where] ?? []), ...jotted]; return out; };
  /** What is written, noted under where it will be heard. */
  const at = <T>(where: string, f: () => T): T => { noted = []; const out = noting(where, f); if (noted.length) uses[where] = [...(uses[where] ?? []), ...noted]; return out; };

  // Every thing said has a number, which is what `to` counts while it is answered, so that each moment knows where to go on to; and it is nothing again on coming anywhere.
  type Say = Saying & { to: string };
  const moments: Record<string, Moment> = {}, acts: Record<string, Act> = {}, plans: Council["plans"] = {}, ends: string[] = ["nothing", ...(week.hours ? ["chart"] : [])], numbers: string[] = [];
  const by = (id: string): number => { if (!numbers.includes(id)) numbers.push(id); return numbers.indexOf(id) + 1; }, did = (id: string): When => ({ count: "to", least: by(id), most: by(id) }), never = (count: string): When => ({ count, most: 0 });
  const act = (id: string, answers: readonly Line[], ...changes: { count: string; by: number }[]): void => { acts[id] = { answers, changes: [{ count: "to", by: by(id) }, ...changes] }; };
  const moment = (id: string, shows: string, lines: readonly Line[], says: readonly Say[], own: { own: Own; beyond: readonly Say[] } | null, ...enters: { count: string; by: number }[]): void => {
    moments[id] = { shows, lines, enters: [{ count: "to", by: -999 }, ...enters], says: says.map(({ to: _, ...s }) => s), ...(own ? { own: { ...own.own, means: own.own.means.flatMap((m) => { const s = [...says, ...own.beyond].find((y) => y.act === m.act); return s ? [{ ...m, ...(s.when ? { when: s.when } : {}) }] : []; }) } } : {}), next: [...says, ...(own?.beyond ?? []).filter((s) => s.to)].flatMap((s) => (s.act === "advise" ? [{ to: "plans", when: { all: [did(s.act), never("heard")] } }, { to: "weighing", when: did(s.act) }] : [{ to: s.to, when: did(s.act) }])) };
  };
  const end = (id: string): { count: string; by: number } => { ends.push(id); return { count: "end", by: ends.length - 1 }; };

  const leave: Say = { act: "leave", words: "That will do, gentlemen. I am obliged to you.", to: "left" }, advise: Say = { act: "advise", words: "What would you have me do?", to: "plans" };
  const of = (c: Choice | undefined): Pick<Saying, "on"> => { const on = W.whereOf(week, c); return on ? { on } : {}; };
  const kept: Say[] = stands && stands.state !== "broken" && stands.state !== "done" ? [{ act: "keep", words: W.agrees(week, stands), ...of(stands.next ?? stands.today), to: "settled" }] : [];
  const ask = chart.places.map((p): Say => ({ act: `ask-${p.id}`, words: `What of ${p.name}?`, on: { place: p.id }, when: never(p.id), to: `at-${p.id}` })), more: Say = { act: "bay", words: "And elsewhere in the bay?", when: { count: "asked", most: 5 }, to: "bay" };

  // By hours, he may have a plan of his own on the chart already, and ask what they say to it (T290, WP5).
  const his = aimsLaid(week), ofHis: Say[] = his.length ? [{ act: "mine", words: "I have laid something off already. What do you say to it?", when: never("shown"), to: "mine" }] : [];
  // The breakfast begins, and the captain comes back to the chart between one place and another.
  const stood = (): Line[] => { if (!stands || (stands.why === "beaten" && lastDeed(week)?.outcome === "beaten-off")) return []; // The first lieutenant has just said as much of yesterday.
    const s = W.standing(x, stands); return [made<Line>({ words: s.words, shows: W.face(s.by, s.mood), by: s.by }, s.on)]; };
  moment("table", "breakfast-table", at("table", () => [...W.opening(x), ...stood()]), [...ofHis, ...kept, ...ask, advise, leave], null);
  // A line for each time he comes back to it: the same two were told every time (found in play, 2026-12-26).
  const TIMES = 5, each = (f: () => Line) => Array.from({ length: TIMES }, (_, i): Line => ({ ...f(), when: { count: "asked", ...(i ? { least: i + 1 } : {}), ...(i < TIMES - 1 ? { most: i + 1 } : {}) } }));
  act("bay", at("said bay", () => each(() => W.elsewhere(x))));
  moment("bay", "breakfast-table", at("bay", () => each(() => W.back(x))), [...ofHis, ...kept, ...ask, advise, leave], null);

  // Each place: the master's hours, then whoever has the most to say of it, and the rest if they are asked, in any order.
  const seats = company.sitters.map((s) => s.seat).filter((s) => s !== "surgeon"), first: Seat = seats.includes("master") ? "master" : seats[0]!, after = (["french", "pilot", "order"] as const).filter((s) => s !== first && seats.includes(s));
  chart.places.forEach((p, i) => {
    here = p.id;
    act(`ask-${p.id}`, at(`said ask-${p.id}`, () => W.onPlace(x, first, p).slice(0, 1)), { count: p.id, by: 1 }, { count: "asked", by: 1 });
    const news = (s: Seat) => facts.some((f) => f.about === p.id && f.by === s && (["told", "broken", "beaten"].includes(f.id) || f.from === "seen" || f.from === "fisherman")), k = i % Math.max(1, after.length);
    const order = [...new Set([...after.filter(news), ...after.slice(k), ...after.slice(0, k)])];
    let speaks: Line[] = [], who: Seat | undefined;
    for (const s of order) if (!speaks.length) { speaks = at(`at-${p.id}`, () => W.onPlace(x, s, p)); if (speaks.length) who = s; }
    const rest = order.filter((s) => s !== who).flatMap((s) => { const id = `${p.id}-${s}`, lines = at(`said ${id}`, () => { const ls = W.onPlace(x, s, p); return ls.length === 1 ? [...ls, W.beat(x)] : ls; }); return lines.length ? [{ id, name: W.nameOf(x, s)!, lines }] : []; });
    for (const r of rest) act(r.id, [r.lines[0]!]);
    // Where he stands is who has been asked, and which of them spoke last.
    const come = (asked: readonly string[], shows: string, lines: readonly Line[]): string => {
      const last = asked.at(-1), called = (r: string) => rest.find((y) => y.id === r)!.name, id = last ? `at-${p.id}, ${[...asked].sort().map(called).join(" and ")} asked${asked.length > 1 ? `, ${called(last)} last` : ""}` : `at-${p.id}`;
      if (!moments[id]) moment(id, shows, lines, [...rest.filter((r) => !asked.includes(r.id)).map((r, j): Say => ({ act: r.id, words: j ? `And you, ${r.name}?` : `What do you say, ${r.name}?`, to: come([...asked, r.id], W.face(r.name, "plain"), r.lines.slice(1)) })), more, advise, leave], null);
      return id;
    };
    come([], "breakfast-table", speaks.length ? speaks : at(`at-${p.id}`, () => [W.beat(x)]));
  });

  here = undefined;

  // What each of them would do, what is said against it, and what the captain has in his own mind.
  const spoken: string[] = [], men: string[] = []; let answered = 0;
  const contra = mine.map((plan, i): Line | undefined => {
    const all = objections(week, company, plan.aims[0]!, plan.by, facts), o = all.find((y) => !spoken.includes(y.why) && !men.includes(y.sitter.name)) ?? all.find((y) => !spoken.includes(y.why)) ?? all[0], heard = i ? "said against" : "plans";
    if (o) { spoken.push(o.why); if (i) men.push(o.sitter.name); }
    plans[`plan-${i + 1}`] = { plan, ...(o ? { against: o.sitter, heard } : {}) };
    ofCove(o, plan.aims[0]!, heard);
    return o && at(heard, () => (i && mine.length > 2 ? W.about(W.against(x, o, plan.aims[0]!), plan.aims[0]!, answered++ > 0) : W.against(x, o, plan.aims[0]!)));
  });
  // Asked, in his own words, about one of the plans: something that has not been said against it yet.
  mine.forEach((plan, i) => {
    const o = objections(week, company, plan.aims[0]!, plan.by, facts).find((y) => !spoken.includes(y.why)); if (o) spoken.push(o.why); ofCove(o, plan.aims[0]!, `said doubt-${i + 1}`);
    const said = W.nothingMore(x, plan); acts[`doubt-${i + 1}`] = { answers: at(`said doubt-${i + 1}`, () => [o ? W.against(x, o, plan.aims[0]!) : said]), stays: true, again: o ? said : W.askedTwice(x, plan) };
  });
  if (mine.some((p) => (p.aims[0]!.kind === "show" && p.aims[1]?.kind === "raid") || lookDraws(week, p.aims[0]!))) sitting.push("plans");
  const [soonest, ...theirs] = contra, answers = [...theirs.filter((l): l is Line => !!l), ...at("weighed", () => [W.beat(x), W.beat(x)])];
  // What was only spoken of is not offered beside a man's plan that is for the same thing, in the same words.
  const weigh: Say[] = [
    ...(stands?.after && mine.some((p) => JSON.stringify(planStands(week, p).today) === JSON.stringify(stands.today) && JSON.stringify(p.aims[0]) === JSON.stringify(stands.next)) ? [] : kept), ...mine.map((plan, i): Say => ({ act: `take-${i + 1}`, words: W.takes(x, plan, planStands(week, plan)), ...of(plan.aims[0]), to: "settled" })),
    { act: "against", words: `And what is to be said against the other${mine.length > 2 ? "s" : ""}?`, when: never("con"), to: "weighed" }, ...(week.hours ? [{ act: "chart", words: `Pencil ${mine.length > 1 ? "them" : "it"} on the chart for me, and I'll look at ${mine.length > 1 ? "them" : "it"} there.`, to: "chart" }] : []), ...ofHis,
    { act: "own", words: "I have something else in mind.", to: "own" }, { ...more, words: "Let me hear more of the bay first." }, leave,
  ];
  act("advise", at("said advise", () => [W.plansLine(x)]));
  // Here he gives his decision, and here he may give it in his own words (the-lightbox.md, "In his own words"). A plan of his own that he names is answered before it is settled, as when he chooses it.
  const wants = others(week, mine), hears = { beyond: [...wants.map((_, i): Say => ({ act: `own-${i + 1}`, words: "", to: `own-${i + 1}` })), ...mine.map((_, i): Say => ({ act: `doubt-${i + 1}`, words: "", to: "" }))], own: W.decision(x, mine.map((plan) => ({ plan, stands: planStands(week, plan) })), wants, stands) };
  // The first plan is answered before the next is put, so that nobody can mistake what is being spoken against.
  const [opens, ...rest] = at("plans", () => mine.map((plan) => W.planWords(x, plan, planStands(week, plan))));
  moment("plans", "breakfast-table", [opens!, ...(soonest ? [soonest] : []), ...rest], weigh, hears, { count: "heard", by: 1 });
  act("against", [answers[0]!], { count: "con", by: 1 });
  moment("weighed", "breakfast-table", [answers[1]!], weigh.filter((s) => s.act !== "against"), hears);
  moment("weighing", "breakfast-table", [W.inShort(x, mine)], weigh, hears);
  mine.forEach((plan, i) => act(`take-${i + 1}`, at(`said take-${i + 1}`, () => [W.taken(x, plan)]), end(`plan-${i + 1}`)));
  if (kept.length) act("keep", at("said keep", () => [W.keptLine(x, stands?.after, stands?.next ?? stands?.today)]), end("kept"));

  const captain = company.captain, again: Say = { act: "again", words: "No. Let me think of yours again.", to: "weighing" };
  act("own", at("said own", () => [W.waitingLine(x)]));
  act("again", at("said again", () => [W.beat(x)]));
  moment("own", "breakfast-table", at("own", () => [W.ownLine(x)]), [...wants.slice(0, OWN).map((c, i): Say => ({ act: `own-${i + 1}`, words: `We'll ${W.doing(week, c)}.`, ...of(c), to: `own-${i + 1}` })), again, leave], null);
  // He will hear only one of these, or two: so what was said on another morning counts for more than what is written here for the others.
  shared = 0.1;
  wants.forEach((c, i) => {
    const [o] = objections(week, company, c, "captain", facts), id = `own-${i + 1}`, plan: Plan = { by: "captain", name: captain, aims: [c], day: week.day };
    ofCove(o, c, `said ${id}`);
    act(id, at(`said ${id}`, () => [o ? W.against(x, o, c) : W.beat(x)])); plans[id] = { plan, ...(o ? { against: o.sitter, heard: `said ${id}` } : {}) };
    moment(id, "breakfast-table", at(id, () => [W.yours(x)]), [{ act: `do-${i + 1}`, words: `I have heard you, and we'll ${W.doing(week, c)}.`, ...of(c), to: "settled" }, { ...again, words: "Then let me think of yours again." }, leave], null);
    act(`do-${i + 1}`, at(`said do-${i + 1}`, () => [W.taken(x, plan)]), end(id));
  });
  shared = 1;
  if (week.hours) { act("chart", at("said chart", () => [W.pencilled(x)]), { count: "end", by: 1 }); moments.chart = { shows: "breakfast-after", lines: at("chart", () => [W.leftLine(x, true)]) }; }
  if (his.length) {
    const { lines, against } = noting("said mine", () => W.againstHis(x, his)), plan: Plan = { by: "captain", name: captain, aims: his, day: week.day }; plans.mine = { plan, ...(against ? { against, heard: "said mine" } : {}) };
    act("mine", at("said mine", () => [lines[0] ?? W.beat(x)]), { count: "shown", by: 1 });
    moment("mine", "breakfast-table", [...lines.slice(1), ...at("mine", () => [W.yours(x)])], [{ act: "stands", words: "I have heard you, and it stands as I have it.", to: "settled" }, { ...advise, words: "What would you have me do instead?" }, { ...more, words: "Let me hear more of the bay first." }, leave], null);
    act("stands", at("said stands", () => [W.taken(x, plan)]), end("mine"));
  }
  act("leave", at("said leave", () => [W.veryGood(x)]));
  moments.settled = { shows: "breakfast-after", lines: at("settled", () => [W.settledLine(x)]) }; moments.left = { shows: "breakfast-after", lines: at("left", () => [W.leftLine(x)]) };

  // Asked at any time, and answered by the master's reckoning: whether she will be back at the cove when she is wanted.
  const home = noting("said home", () => { const { first, again } = W.backInTime(x); return { first: made(first), again }; }); acts.home = { answers: [home.first], stays: true, again: home.again };
  for (const m of Object.values(moments)) if (m.says) m.asides = ["home"];
  const book: Book = {
    chart: { week: chart, notes: onTheSheet(week) },
    id: "breakfast", title: "The officers at breakfast", place: `The ${company.ship}'s cabin, ${chart.date}`, enter: "Sit down with them", leave: "Go on deck",
    opens: "breakfast-table", with: "first-lieutenant", names: { captain: "Darrow", ship: company.ship }, gallery: {}, facts: {}, trials: [{ words: `The morning of ${chart.date}`, facts: {} }],
    counts: { to: { from: 0, least: 0 }, asked: { from: 0 }, heard: { from: 0, most: 1 }, shown: { from: 0, most: 1 }, con: { from: 0 }, end: { from: 0 }, ...Object.fromEntries(chart.places.map((p) => [p.id, { from: 0 }])) },
    first: "table", moments, acts, goals: [{ id: "plan", words: "A plan for the week.", when: { count: "end", least: 1 } }],
    ends: ends.map((id, i) => ({ id, when: { count: "end", least: i, most: i }, lines: [] })), after: [],
  };
  return { book, plans, uses, notes, cove, sitting, ...(uses.table?.includes("jetty#0") ? { jetty: company.sitters.some((s) => s.seat === "royalist") ? "royalist" as const : "pilot" as const } : {}) };
}

const beenTo = (p: Play): string[] => [...p.passed, ...p.said.map((s) => `said ${s.act}`)];
/** What has been heard, put with the notes of the councils before it. */
function takeNotes(week: Week, council: Council, been: readonly string[]): void {
  keepNotes((week.council ??= { held: 0, said: {} }), Object.keys(council.notes).filter((where) => been.includes(where)).flatMap((where) => council.notes[where]!), week.day, week.hours?.at);
}
/** The week as it would be read for its notes while they are still sitting: a copy, with what has been said so far in it. */
export function soFar(week: Week, council: Council, p: Play): Week { const w = structuredClone(week); takeNotes(w, council, beenTo(p)); return w; }

/** The council broken off: nothing is settled, it does not count as held, and they will say it all again if they are called; but what he has heard he keeps, for his notes and on the chart. */
export function councilBroken(week: Week, council: Council, p: Play): void { const been = beenTo(p); takeNotes(week, council, been); tellOfJetty(week, council, been); }
const tellOfJetty = (week: Week, council: Council, been: readonly string[]): void => { if (council.jetty && been.includes("table")) week.jetty ??= { by: council.jetty, day: week.day }; };

/** The council over: what was settled written in the week, with whoever the captain heard against it; and what was said, so that it is not said again. For one that was broken off, `councilBroken`. */
export function councilClosed(week: Week, council: Council, p: Play): void {
  if (!p.end) return;
  const been = beenTo(p), held = (week.council ??= { held: 0, said: {} });
  held.held++; held.day = week.day; if (week.hours) held.at = week.hours.at; held.dead = week.killed;
  for (const where of new Set(been)) for (const id of council.uses[where] ?? []) held.said[id] = (held.said[id] ?? 0) + 1;
  takeNotes(week, council, been);
  if (council.cove.some((where) => been.includes(where))) week.coveTold = true;
  if (council.sitting.some((where) => been.includes(where))) week.sittingTold = heardOn(week)!;
  tellOfJetty(week, council, been);
  for (const c of week.counsel ?? []) if (c.came) c.told = true;
  if (p.end === "kept") agreeNext(week);
  const it = council.plans[p.end], heard = (c: Council["plans"][string]) => (c.against && c.heard && been.includes(c.heard) ? c.against : undefined);
  // What they put to him is to be looked at on the chart, however it ended.
  if (week.hours) { delete week.put; if (been.includes("plans")) { const put = Object.entries(council.plans).filter(([k]) => k.startsWith("plan-")).map(([k, c]) => ({ k, plan: structuredClone(c.plan), ...(heard(c) ? { against: heard(c)! } : {}) })), on = put.findIndex((y) => y.k === p.end); week.put = { at: week.hours.at, plans: put.map(({ k: _, ...y }) => y), ...(on >= 0 ? { on } : {}), ...(week.hours.legs.length ? { own: structuredClone(week.hours.legs) } : {}) }; } }
  if (it) settled(week, structuredClone(it.plan), it.against && it.heard && been.includes(it.heard) ? [it.against] : []);
}
