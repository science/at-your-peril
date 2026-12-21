/**
 * The captain's remedies for his people's nerve in action (T111, K3; docs/design/the-remedies.md), on 21's K2
 * (nerve.ts), behind `--nerve`:
 *
 * - **The hatches:** a guard at the hatchways holds `GUARD` of a breaking group at its work, for the fight, and the men
 *   turned back can steady again: a breaking or broken group rallies above `STEADY_WITH` in place of K2's RALLY.
 * - **A cheer:** every group lifted `CHEER_LIFT` for `CHEER_S`, half as much within `CHEER_AGAIN_S` of the last.
 * - **The colours stay:** every group lifted for the fight by its belief in him: `COLOURS_LIFT` at belief 3, nothing at -1.
 * - **An officer to a group:** while he stands with it, the group feels only `OFFICER_SLOWS` of what wears it further
 *   (its losses, the ship's, the jolts), and it holds again above `STEADY_WITH` in place of K2's STEADY (`officerAt`
 *   records him). What he saved it stays when he goes.
 * - **His example:** at quarters, on deck, K2's baseline (`NEAR_HIM`, empty, says why); below of his own choice, every
 *   group `BELOW_COST` lower. Struck down, neither: the shock is in
 *   wounded.ts.
 *
 * (The coordinator's default of 2026-12-19, for the user to overrule: the remedies first built as fixed lifts changed no
 * fight, as a flagging crew falls fast under its losses; the period's record is of guards and officers' presence.)
 *
 * What lasts (the wear saved, the colours) is one lift in each group, marked as ours (`of: "remedies"`) and set afresh
 * each step, so that it survives a game kept and restored, and a fresh quarters. A cheer is a lift of its own,
 * lapsing. Orders given before her nerve begins are noted, and take hold when it does.
 */
import { billFor } from "../crew/quarter-bill.ts";
import { officersAway } from "./boats.ts";
import { GUN_KINDS } from "../ship/guns.ts";
import { onDeck, stationOf } from "./cabin.ts";
import { companyOf } from "./company.ts";
import type { DeckIntent } from "./directive.ts";
import { liftNerve, OFFICER_SLOWS, wearOf, whereOf } from "./nerve.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The share of a breaking group a guard at the hatchways holds at its work (ESTIMATE). */
export const GUARD = 0.5;
/** The share of its further wear a group feels while an officer, or the captain, stands with it: nerve.ts's. */
export { OFFICER_SLOWS };
/** The nerve above which a group steadied by an officer holds again, and a group turned back at the hatches rallies
 * (ESTIMATE: "say 0.35", against K2's STEADY 0.5 and RALLY 0.6). */
export const STEADY_WITH = 0.35;
/**
 * The places where the captain's example on deck slows the wearing as an officer's does. Empty: the captain on deck is
 * K2's baseline, against which K2 and K4 were tuned (the after guns flag first under raking fire); the coordinator's
 * default named the after guns and the quarterdeck guns, measured as a variant in the-remedies.md for the user.
 */
export const NEAR_HIM: readonly string[] = Object.freeze([]);
/** A cheer, and how long it lasts (s), and how soon another is worth half (s) (ESTIMATES). */
export const CHEER_LIFT = 0.08;
export const CHEER_S = 180;
export const CHEER_AGAIN_S = 600;
/** The colours nailed, to a crew at belief 3 (ESTIMATE). */
export const COLOURS_LIFT = 0.2;
/** The captain below at the chart in action, of his own choice (ESTIMATE). */
export const BELOW_COST = 0.1;
/** The midshipmen she can spare to stand with the guns (ESTIMATE: a brig-sloop's two or three, one kept for the signals). */
export const MIDSHIPMEN = 2;

/** What the captain has ordered for his people's nerve: kept on the vessel for the rest of the action. */
export interface Remedies {
  hatches?: true;
  colours?: true;
  cheeredAt?: number;
  /** Each officer sent (his post; a midshipman numbered), and the groups he stands with. */
  placed: Record<string, string[]>;
  /** Each group's wear when last looked at, and the wear an officer or the captain has saved it this action. */
  wear?: Record<string, number>;
  saved?: Record<string, number>;
}

type Rally = Extract<DeckIntent, { kind: "rally" }>;
type Lift = { amount: number; until?: number; of?: "remedies" };

export const remediesOf = (v: Vessel): Remedies => (v.remedies ??= { placed: {} });

/** The groups at quarters the captain names: gun crews by deck, and on the upper deck by thirds from forward. */
export function groupsNamed(v: Vessel, words: string): string[] {
  const w = words.toLowerCase().replace(/^the /, "").trim();
  if (w === "sail trimmers" || w === "trimmers") return ["sail-trimmers"];
  if (w === "marines") return ["marines"];
  const bill = billFor(v.cls), crews = bill.groups.filter((g) => g.kind === "gun-crew");
  const upper = crews.filter((g) => g.id.startsWith("upper-")).length;
  const third = (id: string) => (upper ? (Number(id.split("-")[1]) - 1) / upper : 0);
  const on = (deck: string) => crews.filter((g) => g.id.startsWith(`${deck}-`)).map((g) => g.id);
  if (w === "forecastle guns") return on("forecastle");
  if (w === "quarterdeck guns") return on("quarterdeck");
  if (w === "carronades") {
    const carronade = new Set((v.cls.armament ?? []).filter((g) => GUN_KINDS[g.kind]?.carronade).map((g) => `${g.deck}-${g.number}`));
    return crews.filter((g) => carronade.has(g.id)).map((g) => g.id);
  }
  const ups = on("upper");
  if (/^(?:after|aftermost) guns$|^guns aft$/.test(w)) return ups.filter((id) => third(id) >= 2 / 3);
  if (/^(?:forward|foremost) guns$|^guns forward$/.test(w)) return ups.filter((id) => third(id) < 1 / 3);
  if (/^(?:guns in (?:the )?waist|waist guns|waist)$/.test(w)) return ups.filter((id) => third(id) >= 1 / 3 && third(id) < 2 / 3);
  return [];
}

/** The places at quarters she has, as the first lieutenant names them: "The forward guns, ..., the marines or the sail trimmers". */
function placesShe(v: Vessel): string {
  const all = ["forward guns", "guns in the waist", "after guns", "quarterdeck guns", "forecastle guns", "marines", "sail trimmers"];
  const has = all.filter((w) => groupsNamed(v, w).length).map((w) => `the ${w}`);
  const said = has.length > 1 ? `${has.slice(0, -1).join(", ")} or ${has.at(-1)}` : (has[0] ?? "the guns");
  return said[0]!.toUpperCase() + said.slice(1);
}

/** The post words or name of an officer: "Mr Lisle", "the gunner", "a midshipman". */
function nameOf(world: World, post: string): string {
  const role = post.startsWith("midshipman") ? "midshipman" : post;
  const named = world.people?.find((p) => p.role === role)?.short;
  if (named) return named;
  return role === "midshipman" ? "a midshipman" : `the ${role.replace(/-/g, " ")}`;
}

/**
 * The officer the first lieutenant would send to `to` (T139, 3): none when one stands with any of its groups already, or
 * none is free. His name as said, and the words the order names him by.
 */
export function officerToSend(world: World, v: Vessel, to: string): { name: string; who: string } | null {
  const ids = groupsNamed(v, to), r = remediesOf(v);
  if (!ids.length || Object.values(r.placed).some((at) => at.some((id) => ids.includes(id)))) return null;
  const who = whoGoes(world, v, undefined);
  if ("no" in who) return null;
  return { name: nameOf(world, who.post), who: who.post.startsWith("midshipman") ? "midshipman" : who.post.replace(/-/g, " ") };
}

/**
 * A French captain's routine at quarters (T139 part 4): raked, or about to be, he sends an officer to the guns the rake
 * will reach (from astern the after guns, from ahead the forward guns), as our first lieutenant offers to; once for each
 * end, and only while one is free (`officerToSend`).
 */
export function officerToTheRake(world: World, v: Vessel, rake: "bow" | "stern" | null): void {
  if (!world.nerve || !v.nerve || !rake) return;
  const to = rake === "stern" ? "after guns" : "forward guns";
  if (officerToSend(world, v, to)) orderRally(world, { kind: "rally", how: "officer", to }, v);
}

/** Our officers away in the boats or in prizes, by post: the boat each is away in (T158). Other ships' are all aboard. */
function awayPosts(world: World, v: Vessel): Map<string, string> {
  if (v !== ours(world)) return new Map();
  const out = new Map<string, string>();
  for (const [words, boat] of officersAway(world)) {
    const post = world.people?.find((p) => p.short === words)?.role ?? words.replace(/^the /, "").replace(/ /g, "-");
    out.set(post, boat);
  }
  return out;
}

/** Who is to go: his post, or why none can; with why the officer named cannot, when he is away and another goes. */
function whoGoes(world: World, v: Vessel, who: string | undefined): { post: string; away?: string } | { no: string } {
  const named = whoNamed(world, v, who);
  if ("no" in named || !("away" in named)) return named;
  const away = awayPosts(world, v);
  const words = capital(nameOf(world, named.away)), boat = away.get(named.away)!;
  const next = whoNamed(world, v, undefined);
  if ("no" in next) return { no: `${words} is away in the ${boat}, sir, and I've no officer to spare.` };
  return { post: (next as { post: string }).post, away: `${words} is away in the ${boat}, sir.` };
}

const capital = (x: string) => x.charAt(0).toUpperCase() + x.slice(1);

/** Who is to go by the words: his post; or the post of one named who is away; or why none can. */
function whoNamed(world: World, v: Vessel, who: string | undefined): { post: string } | { away: string } | { no: string } {
  const r = remediesOf(v), w = (who ?? "").toLowerCase().replace(/^(?:an?|the) /, "").trim(), away = awayPosts(world, v);
  const free = (post: string) => !r.placed[post] && !away.has(post);
  const midshipman = () => { for (let i = 1; i <= MIDSHIPMEN; i++) if (free(`midshipman-${i}`)) return `midshipman-${i}`; return null; };
  let role: string | null = null;
  if (/^mr |^mister /.test(w)) {
    const short = w.replace(/^mister /, "mr ");
    const p = world.people?.find((x) => x.short.toLowerCase() === short || x.name.toLowerCase() === short);
    if (!p) return { no: `There's no ${short.replace(/^mr /, "Mr ").replace(/ (\w)/g, (_, c: string) => ` ${c.toUpperCase()}`)} in her, sir.` };
    role = p.role;
  } else if (w === "second lieutenant" || w === "lieutenant") role = "second-lieutenant";
  else if (w === "midshipman" || w === "mid") { const m = midshipman(); return m ? { post: m } : { no: "I've no midshipman to spare, sir." }; }
  else if (w === "gunner") role = "gunner";
  else if (w === "boatswain" || w === "bosun") role = "boatswain";
  else if (w === "master") role = "master";
  if (role === "master") return { no: `${nameOf(world, "master").replace(/^the m/, "The m")} has the con, sir: I can't spare him from it.` };
  if (role === "surgeon" || role === "purser") return { no: `${nameOf(world, role).replace(/^the /, "The ")} is wanted below with the wounded, sir.` };
  if (role && away.has(role)) return { away: role };
  if (role) return { post: role };
  // None named, or "an officer": the second lieutenant, then a midshipman, then the gunner.
  if (free("second-lieutenant")) return { post: "second-lieutenant" };
  const m = midshipman();
  if (m) return { post: m };
  if (free("gunner")) return { post: "gunner" };
  return { no: "I've no officer to spare, sir: they're all at their stations." };
}

/** Each group's belief in him as a share of the colours' lift: nothing at -1, all of it at 3. */
function believes(v: Vessel, id: string): number {
  const b = companyOf(v).groups[id]?.belief ?? 0;
  return Math.min(1, Math.max(0, (b + 1) / 4));
}

/** The lasting lifts set afresh, the bars lowered and the guard posted: each step, and at once when an order is given. */
export function refreshRemedies(world: World, v: Vessel): void {
  const n = v.nerve;
  if (!n) return;
  const r = remediesOf(v);
  if (r.hatches && n.guard !== GUARD) n.guard = GUARD;
  const at: Record<string, string> = {};
  for (const [post, ids] of Object.entries(r.placed)) for (const id of ids) at[id] = post.startsWith("midshipman") ? "midshipman" : post;
  if (Object.keys(at).length || n.officerAt) n.officerAt = at;
  const c = stationOf(world), captain = v === ours(world) && !world.wounded;
  // His example (none from a captain struck down, whose fall was its own shock): near him on deck, or felt from below.
  const near = new Set(captain && onDeck(world) ? NEAR_HIM.flatMap((w) => groupsNamed(v, w)) : []);
  const below = captain && c.at === "below" && !c.moving ? -BELOW_COST : 0;
  const wear = (r.wear ??= {}), saved = (r.saved ??= {});
  for (const [id, g] of Object.entries(n.groups)) {
    const now = wearOf(world, v, id), steadied = !!at[id] || near.has(id);
    // Half of what wears it further is saved while he stands there; what passes off (a jolt) gives back what it saved.
    if (steadied && wear[id] !== undefined) saved[id] = Math.max(0, (saved[id] ?? 0) + (1 - OFFICER_SLOWS) * (now - wear[id]!));
    wear[id] = now;
    if (steadied) g.steadyAt = STEADY_WITH; else delete g.steadyAt;
    if (steadied || r.hatches) g.rallyAt = STEADY_WITH; else delete g.rallyAt;
    const amount = (saved[id] ?? 0) + below + (r.colours ? COLOURS_LIFT * believes(v, id) : 0);
    const lifts = (g.lifts ?? []) as Lift[];
    let mine = lifts.find((l) => l.of === "remedies");
    if (!mine && !amount) continue; // none until the remedies carry something
    if (!mine) { mine = { amount: 0, of: "remedies" }; (g.lifts ??= []).push(mine); }
    mine.amount = amount;
  }
}

/** One step of the remedies, after nerve's own (world.ts): ours only, for now. */
export function stepRemedies(world: World): void {
  if (!world.nerve) return;
  // Every ship's: a French captain's officers too (T139 part 4). A ship that has ordered nothing is left as she was.
  for (const v of world.ships) if (v === ours(world) || v.remedies) refreshRemedies(world, v);
}

/** "Lay the hatches", "give them a cheer", "nail the colours to the mast", "Mr Lisle, to the after guns": the first lieutenant's answer. */
export function orderRally(world: World, order: Rally, v: Vessel = ours(world)): string {
  const r = remediesOf(v), n = world.nerve ? v.nerve : undefined;
  let said: string;
  if (order.how === "hatches") {
    r.hatches = true;
    said = "Aye aye, sir: gratings on the hatches, and a midshipman at every ladder to send back any man who comes below without cause.";
  } else if (order.how === "cheer") {
    if (!n) return "Aye aye, sir.";
    const again = r.cheeredAt !== undefined && world.t - r.cheeredAt < CHEER_AGAIN_S;
    liftNerve(world, v, "all", again ? CHEER_LIFT / 2 : CHEER_LIFT, world.t + CHEER_S);
    r.cheeredAt = world.t;
    return again ? "Aye aye, sir. Another cheer, lads!" : "Aye aye, sir. Three cheers, lads, and give it them hearty!";
  } else if (order.how === "colours") {
    if (r.colours) return "They're nailed already, sir, and every man knows it.";
    r.colours = true;
    said = "Aye aye, sir: nailed to the mast. The men have heard it.";
  } else {
    const ids = groupsNamed(v, order.to ?? "");
    if (!ids.length) return `Which, sir? ${placesShe(v)}?`;
    // None named, and an officer stands with those guns already: he says so (T158: asked three times, three were sent).
    const there = order.who ? undefined : Object.keys(r.placed).find((post) => r.placed[post]!.some((id) => ids.includes(id)));
    if (there) return `${capital(nameOf(world, there))} is with ${whereOf(v, r.placed[there]!)} already, sir.`;
    const who = whoGoes(world, v, order.who);
    if ("no" in who) return who.no;
    r.placed[who.post] = ids;
    const name = nameOf(world, who.post), to = whereOf(v, ids);
    const at = n ? "" : " when we beat to quarters";
    said = who.away ? `${who.away} I'll send ${name} to ${to}${at}.`
      : who.post === "first-lieutenant" ? `Aye aye, sir: I'll go to ${to} myself${at}.` : `Aye aye, sir: ${name} to ${to}${at}.`;
  }
  if (n) refreshRemedies(world, v);
  return said;
}
