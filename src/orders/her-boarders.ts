/**
 * A French captain who sends his people over (docs/design/boarding-while-fighting.md, B2): what he has planned, when each body goes and where, and what he does when
 * they are beaten back. The fight itself is deck-fight.ts, which knows no sides; the captain's own part in it is boarding.ts.
 */
import type { Rng } from "../core/rng.ts";
import { FLAGGING } from "./nerve.ts";
import { across, menIn, nerveOf, PLACES, send, sideIn, standing, waysTo, type DeckFight, type Party, type Place } from "./deck-fight.ts";

/** One body of his, to go to a place of ours at a time (s of the fight). */
export interface Wave { party: string; to: Place; at: number }
export interface HerAttack {
  plan: "together" | "two-ends" | "forward" | "after-them";
  waves: Wave[];
  tries: number;
  /** When the last of them was beaten back. */
  beaten?: number;
  /** He has given it up, and is cutting himself clear. */
  over?: true;
}

/** They go so soon (s) after she touches; the second body so long after the first, by his plan. */
export const GOES_S = 8, SECOND_S = { together: 20, "two-ends": 20, forward: 60 } as const;
/** Beaten, he tries again after so long, with so many whose nerve is over this. */
export const RALLY_S = 240, RALLY_MEN = 20, RALLY_NERVE = 0.5;
/** Beaten a second time, he gives it up after so long. */
export const LEAVES_S = 60;
/** A rush of ours beaten, an eager captain follows it so soon (s), if their nerve is over this. */
export const FOLLOWS_S = 20, FOLLOWS_NERVE = FLAGGING;

export const THEIR_BOARDERS = "their boarders", THEIR_SOLDIERS = "their soldiers";

/** His plan, by one draw. */
export function drawPlan(rng: Rng): HerAttack["plan"] { const x = rng.next(); return x < 0.4 ? "together" : x < 0.75 ? "two-ends" : "forward"; }

/** The bodies as the plan sends them, from the moment she touches. */
export function planned(plan: "together" | "two-ends" | "forward", from: number, f?: DeckFight): HerAttack {
  // The widest way over, and the next: our quarterdeck and our waist, as she lies in the level.
  const [wide = "quarterdeck", other = f ? wide : "waist"] = (f?.ways ?? []).map((w) => w.ours);
  const [first, second]: [Place, Place] = plan === "together" ? [wide, wide] : plan === "two-ends" ? [wide, other] : [other, wide];
  return { plan, tries: 1, waves: [{ party: THEIR_BOARDERS, to: first, at: from + GOES_S }, { party: THEIR_SOLDIERS, to: second, at: from + GOES_S + SECOND_S[plan] }] };
}

/** Where a body gathers for the place it is to take: at her end of the quickest way there. */
export const gathersAt = (f: DeckFight, to: Place): Place => waysTo(f, { deck: "ours", place: to }).sort((a, b) => b.perMin - a.perMin)[0]!.hers;

/** So long (s) with nobody of either in the other, and her captain does something. ESTIMATE: nobody in the record lay fast and did nothing, and the rushes come some minutes apart. */
export const STILL_S = 600;
/** He sends his people if he has so many on deck for each of ours he can see there: an eager man, and a careful one. ESTIMATES. */
const WORTH_IT = { eager: 1, careful: 2 } as const;
/** It has stood still so long: he sends the fullest body that will go, once, if he likes the look of it, and else cuts himself clear. Null while there is nothing to decide. */
export function standsStill(f: DeckFight, careful: boolean, tried: boolean): Wave | "leaves" | null {
  if (f.still === undefined || f.t - f.still < STILL_S || f.apart || f.parting !== undefined || f.cuts === "hard") return null;
  const w = tried ? null : followers(f);
  if (w && standing(f, "hers") >= WORTH_IT[careful ? "careful" : "eager"] * (standing(f, "ours") + (f.hands?.ours ?? 0))) return { ...w, at: f.t };
  f.cuts = "hard";
  return "leaves";
}

const fit = (f: DeckFight, p: Party | undefined, nerve: number): p is Party => !!p && !p.gone && !p.broken && !p.crossing && !across(p) && nerveOf(f, p) >= nerve;

/** One step of what he does: the bodies that are due are sent, and a beaten one is sent again once. What there is to tell of it, if anything. */
export function stepAttack(f: DeckFight, a: HerAttack): "again" | "leaves" | null {
  a.waves = a.waves.filter((w) => {
    if (f.t < w.at) return true;
    const p = f.parties.find((x) => x.id === w.party && x.side === "hers");
    if (fit(f, p, FLAGGING)) { if (p.arms === "tools") p.arms = "cutlass"; p.guns = false; send(p, { deck: "ours", place: w.to }, { on: true }); }
    return false;
  });
  if (a.waves.length || f.apart || a.over) return null;
  const his = f.parties.filter((p) => p.side === "hers" && (p.id === THEIR_BOARDERS || p.id === THEIR_SOLDIERS || p.embarked));
  if (his.some((p) => !p.gone && (across(p) || p.crossing || p.task.kind !== "hold"))) { delete a.beaten; return null; }
  a.beaten ??= f.t;
  if (f.t - a.beaten < (a.tries >= 2 ? LEAVES_S : RALLY_S)) return null;
  const again = his.filter((p) => fit(f, p, RALLY_NERVE));
  if (a.tries >= 2 || again.reduce((n, p) => n + p.men, 0) < RALLY_MEN) { a.over = true; if (a.plan !== "after-them") f.cuts = "hard"; return a.plan === "after-them" ? null : "leaves"; }
  // Where he sees fewest of us.
  const to = PLACES.filter((place) => waysTo(f, { deck: "ours", place }).length > 0).sort((x, y) => sideIn(f, "ours", { deck: "ours", place: x }) - sideIn(f, "ours", { deck: "ours", place: y }))[0]!;
  a.tries++; delete a.beaten;
  a.waves = again.map((p, i) => ({ party: p.id, to, at: f.t + i * SECOND_S.together }));
  return "again";
}

/** His people who may be sent after a beaten rush of ours: the fullest body that stands at her end of a way and is not at its guns. */
export function followers(f: DeckFight): { party: string; to: Place } | null {
  const free = f.parties.filter((p) => p.side === "hers" && !p.guns && p.men >= RALLY_MEN && fit(f, p, FOLLOWS_NERVE)).sort((a, b) => b.men - a.men);
  for (const p of free) { const w = f.ways.filter((x) => x.hers === p.at.place).sort((a, b) => b.perMin - a.perMin)[0]; if (w && menIn(p, p.at)) return { party: p.id, to: w.ours }; }
  return null;
}
