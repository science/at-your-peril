/**
 * How a coded captain judges boarding (docs/design/boarding-while-fighting.md, B7): whether to lay the other ship aboard, whether she means to board him, and what to
 * do about either. The same for either ship. He goes by what he has seen of her and by what he has been told of his own ship, and never by the truth of hers.
 *
 * The judgement is here; the ships are brought together, and the fight on deck begun, by laying-on.ts. In an open-sea fight where a ship may be laid aboard while she
 * still fights, and nowhere else (`openEnemy`). Every figure is an ESTIMATE, written down in the plan before the first measure.
 */
import * as Maths from "../core/maths.ts";
import { CABLE, KNOT } from "../core/units.ts";
import { billFor } from "../crew/quarter-bill.ts";
import { exchangeOf } from "./captain-rules.ts";
import type { Look } from "./captain.ts";
import { captainOf } from "./captain.ts";
import { clarity, vesselTarget } from "./clarity.ts";
import { onDeck } from "./musketry.ts";
import { atHome, drawParty, partyMen, partyOf, releaseParty } from "./parties.ts";
import { menOut, rulingsOf } from "./rulings.ts";
import { HOLES_SEEN_RANGE, MEN_SEEN_RANGE } from "./seen.ts";
import { sightOf } from "./sight.ts";
import { fitSoldiers, soldiersSeen } from "./soldiers.ts";
import { menBelow, toldOf } from "./strike.ts";
import { ours, type Vessel, type World } from "./world.ts";

/** The men he has called from their stations to board: a party of the quarter bill's. */
export const BOARDERS = "boarders";

/** What he keeps in his head about it from one look to the next. */
export interface BoardMind {
  /** How far off he is in counting people on another deck: one draw for the fight, 1 being right. */
  eye: number;
  /** What he last saw of her: people standing on her deck and those with muskets, by his count. Absent, he goes by her size. */
  saw?: { people: number; muskets: number };
  /** How many of hers he has seen fall, and how many were down when he last looked, near or far. */
  fell: number;
  down: number;
  /** Her captain seen carried below; her guns seen dismounted, a third or more; a mast or her bowsprit gone. */
  captain?: true;
  guns?: true;
  crippled?: true;
  /** When he called his boarders, this time; and that he has been said to have tried for a while and not got there. */
  called?: number;
  baffled?: true;
  /** When he began to come at her, when he last gave it up, and how often he has tried. */
  comes?: number;
  gave?: number;
  tries: number;
  /** When he first saw it as he sees it now, if that is not what he is doing: he acts on it when he has seen it so for his time to think. */
  thinks?: number;
  /** How things stood when he made up his mind to come: he turns back only if they are much changed. */
  began?: { odds: number; below: number };
  /** Why he last gave it up. */
  why?: GaveUp;
  /** He would sooner fight her on deck than get away from her; he would keep her people at a distance. Each with the odds when he last changed his mind about it. */
  lets?: true;
  letsAt?: number;
  shy?: true;
  shyAt?: number;
  /** She comes at him and he will not have it: since when, and when he last saw it. He can't get away from her: he waits for her. */
  fears?: { since: number; last: number };
  stands?: true;
  /** As he last weighed it, for the god view. */
  weighed?: Weighed;
  /** What has been told of him, once. */
  said: Partial<Record<"shies" | "waits", true>>;
}

export const createMind = (eye: number, down = 0): BoardMind => ({ eye, fell: 0, down, tries: 0, said: {} });

/** A lower mast gone, or her bowsprit: she can't be handled, and everybody can see it. */
export const crippled = (v: Vessel): boolean => ["fore", "main", "mizzen"].some((m) => v.ship.sectionsLost[`${m}-lower`]) || !!v.ship.sectionsLost.bowsprit;

/** How far off he sees her (m), by what his ship knows of her and not by the truth; null when she is lost to sight. */
export function seenAt(world: World, v: Vessel, her: Vessel): number | null {
  const s = sightOf(world, v, her);
  return s && s.lost === undefined ? Maths.hypot(s.x - v.ship.x, s.y - v.ship.y) : null;
}

/** He looks her over: what he can see from where he is. */
export function lookOver(world: World, v: Vessel, her: Vessel, m: BoardMind): void {
  const range = seenAt(world, v, her) ?? Infinity, clear = clarity(world, v, "deck", vesselTarget(her)) > 0, down = menOut(her), more = Math.max(0, down - m.down);
  m.down = down;
  if (!clear) return;
  if (crippled(her)) m.crippled = true;
  if (range > HOLES_SEEN_RANGE) return;
  if (captainOf(her)?.down || (her === ours(world) && world.wounded)) m.captain = true;
  if (rulingsOf(her).dismounted.length >= Math.max(1, (her.cls.armament?.length ?? 0) / 3)) m.guns = true;
  if (range > MEN_SEEN_RANGE) return;
  m.fell += more;
  const at = onDeck(her), people = at.reduce((n, [, men]) => n + men, 0) + partyMen(partyOf(her, BOARDERS)) - menBelow(world, her);
  const troops = soldiersSeen(her, range);
  m.saw = { people: Math.max(0, people + troops.people) * m.eye, muskets: ((at.find(([id]) => id === "marines")?.[1] ?? 0) + troops.muskets) * m.eye };
}

/** One ship's people as he reckons them: how many, how many of them with muskets, and the share of the company lost. */
export interface Side { people: number; muskets: number; lost: number }
export interface BoardFacts {
  careful: boolean;
  /** His own; and the share of them who have run below. */
  mine: Side & { below: number };
  hers: Side;
  /** She has lost a mast or her bowsprit; her fire has slackened, or her captain is down. */
  crippled: boolean;
  slack: boolean;
  /** The height of the sea (m). */
  sea: number;
}

/** What marines a ship of her class carries: anybody knows it from her size. */
const marinesOf = (v: Vessel): number => billFor(v.cls).groups.find((g) => g.kind === "marines")?.men ?? 0;
const musketsOf = (v: Vessel): number => onDeck(v).find(([id]) => id === "marines")?.[1] ?? 0;

/** Everything he weighs, from what he has seen and been told. */
export function factsFor(world: World, v: Vessel, her: Vessel, m: BoardMind, careful: boolean): BoardFacts {
  const r = rulingsOf(v), all = v.cls.complement, c = captainOf(v);
  // Our own ship's losses are reported in words (damage.ts): her captain has them as they fall.
  const lost = v === ours(world) ? menOut(v) : toldOf(r).men, below = menBelow(world, v), fire = c?.exchange ? exchangeOf({ world, v, c, enemy: her } as Look)?.herFire ?? null : null;
  return {
    careful, sea: world.sea.waveHeight,
    mine: { people: Math.max(0, all - lost - below) + fitSoldiers(v), muskets: musketsOf(v) + fitSoldiers(v), lost: lost / all, below: below / all },
    hers: { ...(m.saw ?? { people: her.cls.complement, muskets: marinesOf(her) }), lost: Math.max(0, (m.fell * (2 - m.eye)) / her.cls.complement) },
    crippled: !!m.crippled, slack: !!m.captain || !!m.guns || (fire !== null && fire <= SLACK),
  };
}

/** Half as strong again as she is; so many of hers seen to fall; her fire so much of what it was; his loss greater than hers by so much. */
export const NUMBERS = 1.5, SHAKEN = 1 / 6, SLACK = 0.5, LOSING_BY = 0.1;
/** He is winning as he is: so many of hers down, and so many times his own share. */
const WINNING = 0.1, WINNING_BY = 2;
/** He does not go at a stronger crew; an eager man who is losing will, at this. Nor with so many of his own below, nor in such a sea (m). */
const DESPERATE = 0.75, UNWILLING = 1 / 3, SEA = 2.5;
/** Weaker than she is by this, and with no mind to board, he keeps so far off (m). */
export const SHY = 0.75, SHY_RANGE = 2 * CABLE;

/** A man with a musket and bayonet counts for two. */
const strength = (s: Side): number => s.people + s.muskets;
export const oddsOn = (f: BoardFacts): number => strength(f.mine) / Math.max(1, strength(f.hers));

export type Reason = "numbers" | "shaken" | "slack" | "losing";
export type Against = "weaker" | "unwilling" | "sea";
export interface Weighed { goes: boolean; odds: number; for: Reason[]; against: Against[] }

/** Whether he lays her aboard. */
export function weigh(f: BoardFacts): Weighed {
  const odds = oddsOn(f), losing = f.mine.lost - f.hers.lost >= LOSING_BY, winning = f.hers.lost >= WINNING && f.hers.lost >= WINNING_BY * f.mine.lost;
  const reasons: Reason[] = [], against: Against[] = [];
  if (odds >= NUMBERS) reasons.push("numbers");
  if (f.hers.lost >= SHAKEN || f.crippled) reasons.push("shaken");
  if (f.slack) reasons.push("slack");
  if (losing) reasons.push("losing");
  if (odds < (losing && !f.careful ? DESPERATE : 1)) against.push("weaker");
  if (f.mine.below >= UNWILLING) against.push("unwilling");
  if (f.sea > SEA) against.push("sea");
  return { goes: !against.length && reasons.length >= (f.careful ? (winning ? 3 : 2) : 1), odds, for: reasons, against };
}

/**
 * His time to think (s), an alarm's (`THINK_ALARM`, captain.ts), before he acts on what he sees. And having made up his mind he keeps to it while nothing much changes, as
 * he does with a plan (captain-by-the-labels.md, V3): the odds a tenth worse than when he began, which is about what a heavy ruling against him is (`HEAVY`), or a tenth more
 * of his people run below. A reason to begin that is gone is no reason to turn back. ESTIMATES.
 */
export const THINKS_S = 10;
const CHANGED = 0.1;
export type GaveUp = Against | "time" | "too far" | "lost to sight";

/** He is coming at her: what he now sees that turns him back, if anything. */
export function turnsBack(began: { odds: number; below: number }, f: BoardFacts): Against | null {
  const odds = oddsOn(f);
  if (odds < 1 && odds <= began.odds * (1 - CHANGED)) return "weaker";
  if (f.mine.below >= UNWILLING && f.mine.below >= began.below + CHANGED) return "unwilling";
  return f.sea > SEA * (1 + CHANGED) ? "sea" : null;
}

/** Whether he would let her come, and whether he keeps out of her people's reach: changed only by a tenth in the odds since he last changed it. */
export function settle(m: BoardMind, f: BoardFacts): void {
  const odds = oddsOn(f), moved = (at?: number): boolean => at === undefined || Math.abs(odds / at - 1) >= CHANGED;
  if (welcomes(f) !== !!m.lets && moved(m.letsAt)) { m.letsAt = odds; if (m.lets) delete m.lets; else m.lets = true; }
  if (shyOf(f) !== !!m.shy && moved(m.shyAt)) { m.shyAt = odds; if (m.shy) delete m.shy; else m.shy = true; }
}

/** She comes at him: whether he would sooner fight her on deck than get away. */
export const welcomes = (f: BoardFacts): boolean => oddsOn(f) >= (f.careful ? NUMBERS : 1) && f.mine.below < UNWILLING;

/** He means to keep his distance from her people. */
export const shyOf = (f: BoardFacts): boolean => oddsOn(f) < SHY && !weigh(f).goes;


/** She comes at him: within so far (m), or their courses bring them within so far of each other (m) in so long (s) from no further than this (m). */
const UPON_HIM = 80, WOULD_PASS = 50, IN_S = 120, FROM = 1.5 * CABLE;
/** He can get away with so much way on (m/s); still so near (m) after so long (s) of it, he can't. The sign gone for so long (s), it was nothing. */
const WAY = 2 * KNOT, STILL_NEAR = 60, TRIED_S = 90, FORGETS_S = 60;

/**
 * What he does about her coming at him, at each look: `lets` her come, for he would sooner fight her on deck; `hauls` off from her, as any captain does who is come too near;
 * or `stands`, for he can't get away: his broadside to her, and pikes at the rail. Null while she does not come.
 */
export function answersHer(l: Look): "lets" | "hauls" | "stands" | null {
  const m = l.c.mind!, { f, world: { t } } = l;
  // By what he sees of her now, for she is near.
  settle(m, factsFor(l.world, l.v, l.enemy, m, l.c.temperament === "careful"));
  if (m.lets) { delete m.fears; delete m.stands; return "lets"; }
  if (f.range <= UPON_HIM || (f.range <= FROM && f.cpa.inSeconds > 0 && f.cpa.inSeconds < IN_S && f.cpa.distance < WOULD_PASS)) m.fears = { since: m.fears?.since ?? t, last: t };
  if (!m.fears) return null;
  if (t - m.fears.last > FORGETS_S) { delete m.fears; delete m.stands; return null; }
  const held = l.v.ship.u < WAY || crippled(l.v) || (t - m.fears.since >= TRIED_S && f.range < STILL_NEAR);
  if (held) m.stands = true; else if (f.range > UPON_HIM) delete m.stands;
  return m.stands ? "stands" : "hauls";
}

/** Three in ten of his people go (B2's), half of them from the guns and half from the braces: what he calls from their stations as he comes near. How many. */
const TAKES = 0.3;
export function callBoarders(world: World, v: Vessel): number {
  if (partyOf(v, BOARDERS)) return 0;
  const fit = v.cls.complement - menOut(v), n = Math.round(fit * TAKES), trims = Math.min(Math.ceil(n / 2), Math.floor(atHome(v, "sail-trimmers") / 2));
  const got = [drawParty(world, v, BOARDERS, n - trims, "guns"), drawParty(world, v, BOARDERS, trims, "trimmers")];
  return got.reduce((sum, x) => sum + (x.ok ? x.men : 0), 0);
}
/** And back to them, whatever has come of it. */
export const sendBack = (v: Vessel): void => { releaseParty(v, BOARDERS); };
