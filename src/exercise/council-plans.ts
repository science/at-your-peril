/**
 * The plans at the captain's council (docs/design/the-council.md, C3 and C5; Decided 3 and 4; T227): what each man would do and what may be said against it, out of the week as
 * they know it (council-facts.ts); how a plan that was settled stands on a later morning; and, by what came of it, who is proved right. Pure, but for `settled` and
 * `judged`, which write in the week given them. The words are council-words.ts.
 */
import { councilFacts, type Company, type CouncilFact, type Seat, type Sitter } from "./council-facts.ts";
import type { CouncilNote } from "./council-notes.ts";
import { COVE_DISTRICT } from "./week-attention.ts";
import { DISTRICTS, passageHours, reachable, type DistrictId } from "./week-bay.ts";
import { fitted, whole } from "./council-legs.ts";
import { DUSK, homeward, LATEST, morningChoices, NO_LANDING_FORCE, shelters, type Choice } from "./week-day.ts";
import { FULL, onList, shortOfHands } from "./royalists.ts";
import { drawnTo, heardOn, seenOff, sitUpFor, wouldDraw } from "./week-feint.ts";
import { choicesLeft, lastDeed, whenDone } from "./week-three.ts";
import type { Leg } from "./week-hours.ts";
import { isLeeShore, weekDays, type DayLog, type Outcome, type Week } from "./week.ts";

/**
 * What was settled for the week: whose it was, what is to be done, in order, and the morning it was settled. When all of it is done, she keeps out of sight. The captain settled the first of it; whatever
 * comes after that he was only told of, until he has said yes to it (`agreed`).
 */
export interface Plan { by: Seat | "captain"; name: string; role?: Sitter["role"]; aims: Choice[]; day: number; agreed?: Choice[] }
/** A plan settled at a council, and who spoke against it there; and, when it has been tried, how it came out. */
export interface Counsel { plan: Plan; against: Sitter[]; came?: "right" | "wrong"; on?: number; told?: true }
/** What the week keeps of its councils: how many, the day of the last, and how often each thing has been said (council-words.ts), so that nobody says it twice. */
/** `dead`: her people killed or taken by the last one, so that those lost since are spoken of at the next. */
/** `at`: in a week by hours, the hour of the last. `notes`: what was told at all of them, for the chart (council-notes.ts; T309); none in a week whose councils were held before there were any. */
export interface CouncilsHeld { held: number; day?: number; at?: number; dead?: number; said: Record<string, number>; notes?: CouncilNote[] }

/** The plans that they put at the last council of a week by hours, and who was heard against each, to be looked at on the chart until she is under way again; and which of them is laid off there now. `own`: what he had laid off before it. */
export interface Put { at: number; plans: { plan: Plan; against?: Sitter }[]; on?: number; own?: Leg[] }

const same = (a: Choice, b: Choice) => JSON.stringify(a) === JSON.stringify(b);
const apartOf = (d: DistrictId) => Math.abs(DISTRICTS.findIndex((x) => x.id === d) - DISTRICTS.findIndex((x) => x.id === COVE_DISTRICT));
/** Far enough from the cove that a noise there draws the soldiers away from it (week-attention.ts, `raise`). */
export const isFar = (d: DistrictId): boolean => apartOf(d) >= 2;
const today = (week: Week) => week.weather[week.day - 1]!;
const daysLeft = (week: Week) => weekDays(week) - week.day + 1;

/** Why a plan is not simply gone on with this morning. */
export type Why = "lee-shore" | "no-landing" | "far" | "too-far" | "beaten" | "corvette" | "soldiers" | "late" | "no-hands";
export interface Stands {
  plan: Plan;
  /** It can be done today; it must wait; there is news that puts it in doubt; it is off; or all of it is done. */
  state: "stands" | "wait" | "doubt" | "broken" | "done";
  /** The part of it that is next. */
  next?: Choice;
  why?: Why;
  /** What was settled is done, and this is what the man would do after it: the captain has not agreed to it yet. */
  after?: true;
  /** In a week of three choices (T260): it waits only until tomorrow, the second day of this one, and is ordered this morning. */
  tomorrow?: true;
  /** What the plan comes to today: always something that the morning offers. */
  today: Choice;
}

const OFFING: Choice = { kind: "offing" };
/** Guns spiked by a raid that was left to chance: the noise has been made, and nobody would go back to the same place for the rest. */
const spikedByNight = (l: DayLog): boolean => !!l.raid && l.outcome === "spiked";
/** Whether a part of the plan has been done; a harbour looked into is followed by whatever armed vessel was found there. */
function left(week: Week, plan: Plan): { next?: Choice; failed?: true } {
  const since = week.log.filter((l) => l.day >= plan.day && !l.between && l.outcome !== "kept-off"), tried = (c: Choice, ...o: Outcome[]) => since.some((l) => same(l.choice, c) && (!o.length || o.includes(l.outcome)));
  for (const aim of plan.aims) {
    if (aim.kind === "raid") { if (week.targets[aim.battery] !== "destroyed" && !since.some((l) => same(l.choice, aim) && spikedByNight(l))) return { next: aim, ...(tried(aim, "beaten-off") ? { failed: true as const } : {}) }; }
    else if (aim.kind === "take") { if (week.temptations.find((t) => t.id === aim.temptation)?.state === "there") return { next: aim, ...(tried(aim, "failed", "avoided") ? { failed: true as const } : {}) }; }
    else if (aim.kind === "look") {
      if (!tried(aim, "looked")) return { next: aim };
      const t = week.temptations.find((x) => x.harbour === aim.harbour && x.known !== undefined && x.state === "there" && x.kind !== "convoy");
      if (t) { const take: Choice = { kind: "take", district: aim.district, temptation: t.id }; return { next: take, ...(tried(take, "failed") ? { failed: true as const } : {}) }; }
    } else if (aim.kind === "offing" && week.hours) { if (week.day <= plan.day) return { next: aim }; } // it is time that is spent, and is not written down as a deed
    else if (!tried(aim)) return { next: aim };
  }
  return {};
}

/** How a plan stands this morning; by itself, the week's own, or null if none was settled. */
export function planStands(week: Week): Stands | null;
export function planStands(week: Week, plan: Plan): Stands;
export function planStands(week: Week, plan: Plan | undefined = week.plan): Stands | null {
  if (!plan) return null;
  const s = howItStands(week, plan); if (!s.next || same(s.next, plan.aims[0]!) || plan.agreed?.some((c) => same(c, s.next!))) return s;
  // Nobody can call that off which was never on.
  return s.state === "broken" ? { plan, state: "done", today: OFFING } : { ...s, after: true };
}
/** The captain has said yes to what comes next in the week's plan. */
export function agreeNext(week: Week): void { const s = planStands(week); if (s?.after) (week.plan!.agreed ??= []).push(s.next!); }

function howItStands(week: Week, plan: Plan): Stands {
  // What the captain has ordered this morning is what is done today: he has heard what there is against it, and another man's plan is never settled for him.
  const own = plan.aims[0]!; if (plan.by === "captain" && plan.day === week.day && morningChoices(week).some((c) => same(c, own))) return { plan, state: "stands", next: own, today: own };
  const { next, failed } = left(week, plan), w = today(week), last = lastDeed(week);
  if (!next) return { plan, state: "done", today: OFFING };
  if (next.kind === "offing") return { plan, state: "stands", next, today: next };
  if (next.kind === "anchorage") return shelters(w) ? { plan, state: "stands", next, today: next } : { plan, state: "done", today: OFFING };
  const off = (why: Why): Stands => ({ plan, state: "broken", next, why, today: OFFING }), wait = (why: Why, now: Choice): Stands => ({ plan, state: "wait", next, why, today: now });
  if (failed) return off("beaten");
  if (next.kind === "raid" && shortOfHands(week)) return off("no-hands");
  if (last?.met?.corvette && last.day >= plan.day && "district" in last.choice && last.choice.district === next.district) return off("corvette");
  if (daysLeft(week) <= 1 && plan.day < week.day) return off("late");
  // By hours nothing is for today or for tomorrow: whether she would be in time is for the chart.
  if (week.hours) return w.force >= NO_LANDING_FORCE && (next.kind === "raid" || next.kind === "take") ? wait("no-landing", next) : doubted(week, plan, next) ? { plan, state: "doubt", next, why: "soldiers", today: next } : { plan, state: "stands", next, today: next };
  const when = week.three && whenDone(week, next); if (when && when.day) return { ...wait(when.why, next), tomorrow: true };
  if (isLeeShore(w.from)) return wait("lee-shore", OFFING);
  if (!reachable(week.station, w).includes(next.district)) { const stand: Choice = { kind: "stand", district: next.district }; return morningChoices(week).some((c) => same(c, stand)) ? wait("far", stand) : wait("too-far", OFFING); }
  if (w.force >= NO_LANDING_FORCE && (next.kind === "raid" || next.kind === "take")) return wait("no-landing", shelters(w) ? { kind: "anchorage" } : OFFING);
  if (doubted(week, plan, next)) return { plan, state: "doubt", next, why: "soldiers", today: next };
  return { plan, state: "stands", next, today: next };
}

/** The fisherman has put soldiers there since it was settled. */
const doubted = (week: Week, plan: Plan, next: Choice): boolean => "district" in next && week.known.some((k) => k.how === "fisherman" && k.about === next.district && k.day >= plan.day);

/** Where a wind or a night will take her soonest, first. */
function nearest<T extends { district: DistrictId }>(week: Week, xs: T[]): T[] {
  const w = today(week), reach = reachable(week.station, w), h = (x: T) => (reach.includes(x.district) ? 0 : 100) + passageHours(week.station, x.district, w);
  return [...xs].sort((a, b) => h(a) - h(b));
}
const CASTLE = "la-latte";
type Raid = Extract<Choice, { kind: "raid" }>; type Look = Extract<Choice, { kind: "look" }>;
/** The batteries still standing that nobody has yet been beaten off from. */
const standing = (week: Week): Raid[] => DISTRICTS.flatMap((d) => d.batteries.map((battery): Raid => ({ kind: "raid", district: d.id, battery }))).filter((r) => week.targets[r.battery] === "standing" && !week.log.some((l) => same(l.choice, r) && (l.outcome === "beaten-off" || spikedByNight(l))));

/** What the men at the table would do: two or three plans, each put forward by him who believes in it, and no two of them alike. */
export function proposals(week: Week, company: Company, facts: readonly CouncilFact[] = councilFacts(week, company)): Plan[] {
  const w = today(week), sitter = (s: Seat) => company.sitters.find((x) => x.seat === s), out: Plan[] = [];
  const put = (seat: Seat, ...aims: (Choice | undefined)[]): void => {
    const s = sitter(seat), all = aims.filter((a): a is Choice => !!a), good = week.hours ? fitted(week, { aims: all, by: seat }) : all, first = good[0]; if (!first) return;
    // On the last day there is no waiting for a wind.
    if (week.three && first && !whenDone(week, first)) return;
    if (days <= 1 && first?.kind === "look" && !reachable(week.station, w).includes(first.district)) return;
    if (s && good.length && !out.some((p) => p.by === seat || same(p.aims[0]!, good[0]!))) out.push({ by: seat, name: s.name, ...(s.role ? { role: s.role } : {}), aims: good, day: week.day });
  };
  // On a coast that has been warned of her they are proposed as ever, and spoken against (`awake`, below). A castle is only for a party that has many royalists in it, where there are royalists at all (the-royalists.md).
  const many = (week.royalists?.fit ?? 0) >= FULL, all = nearest(week, shortOfHands(week) ? [] : standing(week)).filter((r) => r.battery !== CASTLE || !week.royalists || many), far = all.filter((r) => isFar(r.district)), near = all.filter((r) => !isFar(r.district)), broken = Object.values(week.targets).filter((t) => t === "destroyed").length;
  const enough = broken >= 2 || (broken >= 1 && week.prizes.length > 0), days = daysLeft(week), can = (d: DistrictId) => !!whenDone(week, { kind: "show", district: d });
  // In a week of three choices a wind onto the land, or a place too far, may be waited out until tomorrow.
  const nowhere = week.three ? !DISTRICTS.some((d) => can(d.id)) : !reachable(week.station, w).some((s) => s !== "offing"), foul = isLeeShore(w.from) && (!week.three || nowhere), berth: Choice = week.hours ? OFFING : { kind: "anchorage" }, rest = shelters(w) || foul, last = week.three ? choicesLeft(week) <= 1 : days <= 1;
  const told = facts.find((f) => f.id === "told"), there: Look | undefined = told && { kind: "look", district: told.about!, harbour: told.harbour! };
  const armed = nearest(week, facts.filter((f) => f.id === "lies" && f.kind !== "convoy").map((f): Extract<Choice, { kind: "take" }> => ({ kind: "take", district: f.about!, temptation: week.temptations.find((t) => t.harbour === f.harbour)!.id })).filter((c) => !week.log.some((l) => same(l.choice, c))));
  const unseen = nearest(week, facts.filter((f) => f.id === "unseen" && isFar(f.about!) && f.harbour !== told?.harbour).map((f): Look => ({ kind: "look", district: f.about!, harbour: f.harbour! })));

  // With the wind on the land nobody goes near it, and it is the master who says so first.
  if (foul) put("master", OFFING);
  // The feint (the user, 2026-12-29; week-feint.ts): a raid, the ship shown at a third place to draw the soldiers there, and a raid where they have gone from. It is of no use where every battery has been warned.
  const [one, two] = far, ways = week.three && !week.alarmed ? choicesLeft(week) : 0, sits = !!one && !!sitUpFor(week, one.district), drawn = !!one && !!drawnTo(week, one.district), been = week.log.find((l) => l.day === heardOn(week))?.choice as Raid | undefined;
  const off = (...not: (DistrictId | undefined)[]): Choice | undefined => { const ds = nearest(week, DISTRICTS.filter((d) => d.id !== COVE_DISTRICT && !not.includes(d.id)).map((d) => ({ kind: "show" as const, district: d.id }))); return [...ds.filter((c) => isFar(c.district)), ...ds.filter((c) => !isFar(c.district))].find((c) => ways > 2 || can(c.district)); };
  const again = !enough && days > 2 && ways === 2 && sits && !nowhere ? off(been?.district, one.district) : undefined;
  // The first lieutenant has the orders by heart: noise, far from the cove, early in the week, and then quiet. The feint is put by the master, if he is not there to put it.
  if (again) put(sitter("order") ? "order" : "master", again, one); else if (enough || days <= 1 || !far.length || (days <= 2 && broken && !drawn)) put("order", OFFING); else if (nowhere || shelters(w)) put("order", OFFING, week.three && last ? undefined : far[0]); else if (ways > 2 && two && heardOn(week) === undefined) put("order", one, off(one!.district, two.district), two);
  else put("order", one, (week.three ? !last && !ways : days >= 4) ? two : undefined);
  // The surgeon speaks for his wounded when there are enough of them.
  if (onList(week) >= 3) put("surgeon", OFFING, week.three && last ? undefined : far[0]);
  // Their officer would have the castle, with people enough for it.
  if (many && !enough && days > 1 && !rest && (week.three || w.force < NO_LANDING_FORCE)) put("royalist", all.find((r) => r.battery === CASTLE && (week.three ? !!whenDone(week, r) : reachable(week.station, w).includes(r.district))));
  // The master would do what the weather lets him.
  const show = nearest(week, DISTRICTS.filter((d) => isFar(d.id) && !week.log.some((l) => "district" in l.choice && l.choice.district === d.id && (l.choice.kind === "show" || seenOff(l) || l.outcome === "destroyed"))).map((d): Extract<Choice, { kind: "show" }> => ({ kind: "show", district: d.id })));
  const master = (): void => { if (shelters(w)) put("master", berth, week.three && last ? undefined : far[0]); else if (foul) put("master", OFFING); else if (nowhere && days > 1) put("master", far[0] ?? show[0]); else put("master", ...(show.length && !again ? [show.find((s) => s.district !== (out[0]?.aims[0] as Raid | undefined)?.district) ?? show[0]] : [OFFING])); };
  if (rest || nowhere) master();
  put("pilot", there);
  // The second lieutenant wants a fight, and failing one, to go and find it.
  put("french", armed[0], armed.length && !(week.three && last) ? far[0] : undefined); put("french", there); if (again || (drawn && !enough && days > 1 && !nowhere && !sitter("order"))) put("french", one); put("french", unseen[0]); put("french", near[0] ?? far[0]);
  if (out.length < 3) master();
  if (out.length < 2) put("order", OFFING);
  if (out.length < 2) put("master", OFFING);
  if (out.length < 2) put("french", ...nearest(week, DISTRICTS.map((d): Choice & { district: DistrictId } => ({ kind: "show", district: d.id }))));
  return out.slice(0, 3);
}

/** Whether a look into a harbour would do for a showing of her: after a raid, with one still to come at another place. */
export const lookDraws = (week: Week, aim: Choice): boolean => aim.kind === "look" && choicesLeft(week) > 1 && !shortOfHands(week) && standing(week).some((r) => isFar(r.district) && wouldDraw(week, aim.district, r.district));

export type Against = "sitting-up" | "no-landing" | "lee-shore" | "near-the-cove" | "awake" | "late" | "hurt" | "long-way" | "all-night" | "prize-crew" | "forbidden" | "wakes-them" | "shoal-water" | "nobody-looked" | "only-paint" | "a-day-lost" | "cable" | "men-on-a-beach" | "for-nothing" | "back-in-time" | "seen-already";
export interface Objection { sitter: Sitter; why: Against }

/** With fewer hours over than this, coming home is what the master speaks of. */
const NEAR_THING = 6;
/** What may be said against a thing, the weightiest first, each by a man whose matter it is; never by him who proposed it. */
export function objections(week: Week, company: Company, aim: Choice, by: Plan["by"], facts: readonly CouncilFact[] = councilFacts(week, company)): Objection[] {
  const w = today(week), out: Objection[] = [], days = daysLeft(week), noisy = aim.kind === "raid" || aim.kind === "take";
  const say = (why: Against, so: boolean, ...seats: Seat[]): void => { if (!so) return; const s = seats.map((x) => company.sitters.find((y) => y.seat === x)).find((x) => !!x && x.seat !== by && !out.some((o) => o.sitter === x)); if (s) out.push({ sitter: s, why }); };
  const d = "district" in aim ? aim.district : undefined, news = (id: CouncilFact["id"]) => facts.some((f) => f.id === id && f.about === d);
  say("lee-shore", !!d && isLeeShore(w.from), "master");
  // She goes back to the cove on the night after the last day: a passage that would not bring her there is the master's to speak of, before the day is chosen.
  // In a week of three choices she may be off it only tomorrow, and be wanted the night after.
  const when = week.three ? whenDone(week, aim) : null, laid = week.hours && d ? whole(week, { aims: [aim], by }) : undefined;
  say("back-in-time", laid ? laid.home.spare < NEAR_THING : !!d && (week.three ? !!when && week.day + when.day === weekDays(week) && homeward(week, d, noisy ? LATEST : DUSK).late : (days === 1 && homeward(week, d, noisy ? LATEST : DUSK).late) || (days === 2 && aim.kind === "stand" && homeward(week, d, LATEST).late)), "master", "order");
  say("seen-already", aim.kind === "look" && week.log.filter((l) => same(l.choice, aim) && l.outcome === "looked").at(-1)?.missed === undefined && week.log.some((l) => same(l.choice, aim) && l.outcome === "looked"), "french", "order", "master");
  say("no-landing", noisy && w.force >= NO_LANDING_FORCE, "master");
  say("forbidden", aim.kind === "take" && week.temptations.find((t) => t.id === aim.temptation)?.kind === "convoy", "order", "master");
  say("near-the-cove", !!d && !isFar(d), "order", "pilot", "master");
  say("sitting-up", aim.kind === "raid" && !!sitUpFor(week, aim.district), "order", "french", "master");
  // The fisherman's soldiers are not held against a place where we have looked since, and seen none.
  const guard = facts.find((f) => f.id === "guard" && f.about === d), word = facts.filter((f) => f.id === "soldiers" && f.about === d).at(-1), soldiers = !!word && !(guard && !guard.n && guard.day! >= word.day!);
  say("awake", noisy && (soldiers || !!guard?.n || news("craft") || news("beaten") || news("corvette") || (aim.kind === "raid" && !!week.alarmed)), ...(week.alarmed ? ["royalist" as const] : []), "french", "pilot", "order");
  const last = week.three ? choicesLeft(week) <= 1 : days <= 2;
  say("late", !!d && last, "order", "master");
  say("hurt", noisy && onList(week) >= 2, "surgeon", "master");
  // Out of reach by dark, what is against it is the night, and not the hour at which she would get there.
  const there = !d || !!week.hours || week.station === d || reachable(week.station, w).includes(d);
  say("all-night", !there, "master", "order");
  say("long-way", laid ? laid.legs.some((r) => (r.passage?.hours ?? 0) > 6) : !!d && there && passageHours(week.station, d, w) > 6, "master", "order");
  say("prize-crew", aim.kind === "take", "order", "master");
  // Far from the cove it is what the first lieutenant wants, that they should be woken; and nobody speaks against it while they are sitting up at the place that is to be raided next, for it draws them off.
  say("wakes-them", aim.kind === "look" && !lookDraws(week, aim), ...(d && isFar(d) ? [] : ["order" as const]), "pilot", "master", "order");
  const been = week.log.some((l) => (l.choice.kind === "look" || l.choice.kind === "raid" || l.choice.kind === "take") && l.choice.district === d && l.outcome !== "avoided");
  say("shoal-water", !been && (aim.kind === "look" || aim.kind === "raid") && d !== "frehel" && d !== "saint-cast", "master", "order");
  say("nobody-looked", aim.kind === "raid" && (week.hours ? !!laid?.legs.some((r) => r.why.includes("unseen")) : facts.some((f) => f.id === "unseen" && f.about === d)), "pilot", "french");
  say("only-paint", aim.kind === "show", "french", "order", "pilot");
  say("cable", aim.kind === "anchorage", "order", "pilot");
  say("a-day-lost", aim.kind === "offing" && (week.three ? !last : days > 1), "french", "pilot", "order", "master");
  say("for-nothing", aim.kind === "offing", "french", "pilot", "order", "master");
  say("men-on-a-beach", noisy, "master", "order", "french");
  return out;
}

/** A plan settled at the council, kept in the week, with those who spoke against it. */
export function settled(week: Week, plan: Plan, against: readonly Sitter[]): void {
  week.plan = plan;
  (week.counsel ??= []).push({ plan, against: against.filter((s) => s.seat !== plan.by).map((s) => ({ ...s })) });
}

const RIGHT: readonly Outcome[] = ["destroyed", "taken", "rode-it-out"], WRONG: readonly Outcome[] = ["beaten-off", "failed", "lost-anchor"];
/** How a day came out for whoever advised it: a look is right if something was found. */
function came(week: Week, l: DayLog): "right" | "wrong" | null {
  if (l.choice.kind === "look" && l.outcome === "looked") { const { harbour } = l.choice; return week.temptations.some((t) => t.harbour === harbour && t.known === l.day) ? "right" : "wrong"; }
  if (l.choice.kind === "raid" && l.outcome === "withdrawn" && l.how === "reported" && !l.raid) return "wrong";
  return RIGHT.includes(l.outcome) ? "right" : WRONG.includes(l.outcome) ? "wrong" : null;
}

/** A man judged by the result: whether he was heeded, and whether he was right. */
export interface Judged { who: Sitter; heeded: boolean; right: boolean; day: number; aim: Choice; outcome: Outcome }

/**
 * The days since it was last asked, judged by what came of them (Decided 3): he whose plan was taken is proved right or wrong by the first part of it that comes to something; those who spoke against a plan are proved
 * right when it fails, but for a harbour with nothing in it, which nobody foretold. Nothing is written for a man who was heard and not heeded, unless he is proved right.
 */
export function judged(week: Week): Judged[] {
  const out: Judged[] = [], counsel = week.counsel ?? [];
  for (const l of week.log) {
    if (l.day <= (week.judged ?? 0)) continue;
    week.judged = l.day;
    const c = counsel.filter((x) => x.plan.day <= l.day).at(-1), how = came(week, l);
    if (!c || c.came || !how) continue;
    // Only what the plan came to that day; the vessel cut out that was found by looking is a part of it.
    const found = l.choice.kind === "take" && c.plan.aims.some((a) => a.kind === "look" && a.district === (l.choice as { district: DistrictId }).district);
    if (!found && !c.plan.aims.some((a) => same(a, l.choice))) continue;
    c.came = how; c.on = l.day;
    const judge = (who: Sitter, heeded: boolean, right: boolean) => out.push({ who, heeded, right, day: l.day, aim: l.choice, outcome: l.outcome });
    if (how === "wrong" && l.choice.kind !== "look") for (const s of c.against) judge(s, false, true);
    if (c.plan.by !== "captain") judge({ seat: c.plan.by, name: c.plan.name, ...(c.plan.role ? { role: c.plan.role } : {}) }, true, how === "right");
  }
  return out;
}
