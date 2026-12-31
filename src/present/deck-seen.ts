/**
 * The fight on deck as the captain sees it from his own quarterdeck (docs/design/boarding-while-fighting.md, B9): bodies of men on both decks, how many, what
 * they are about, who are down, the men in the tops and at the ropes, and the guns just fired. For the page to draw (`PovFrame.fight`); nothing in the game reads it.
 *
 * What he cannot tell is not in it: how their hearts are, what her captain means to do, how many exactly. His own deck he sees. Of hers he sees what the officers
 * see (`seenIn`, with its error of the day), only roughly from a distance or through the smoke of a round just fired, and not at all in thick smoke at her far end, in
 * fog, or in the dark beyond the nearest of it. A place he cannot see is named in `unseen`, so that nobody takes it for an empty one.
 */
import * as Maths from "../core/maths.ts";
import type { HandToHand } from "../orders/boarding.ts";
import { contested, PLACES, same, SERVE_S, sideIn, type DeckFight, type Party, type Place, type Side, type Spot } from "../orders/deck-fight.ts";
import { clarity, lightNow, vesselTarget } from "../orders/clarity.ts";
import { ours, type Vessel, type World } from "../orders/world.ts";
import { shapeOf } from "../ship/shape.ts";
import { bodyToWorld } from "../ship/outline.ts";
import { DAYLIGHT_LUX } from "../weather/light.ts";

export type Doing = "guns" | "standing" | "ready" | "massing" | "crossing" | "fighting" | "lying" | "going" | "running" | "back" | "given-up";
export interface SeenBody {
  /** The same body from one frame to the next, so that its men may be followed. */
  id: string;
  side: Side;
  /** What they are, by their dress. The French have no uniform for seamen, and neither have we. */
  look: "seamen" | "marines" | "soldiers" | "afterguard";
  arms: "cutlass" | "bayonet" | "tools";
  at: Spot;
  men: number;
  /** Not counted but guessed at: far off, or through smoke. */
  rough?: true;
  doing: Doing;
  /** Going over: by which way, to where, and how many of them are there already. */
  crossing?: { way: string; to: Spot; over: number };
  /** Going along the deck, or told to go over: where to. */
  to?: Spot;
  /** Where they came into this place from. */
  came?: Spot;
  /** One of our officers at their head, on his feet. */
  lead?: string;
  /** One of theirs is. */
  led?: true;
  /** Firing their muskets, and at which place. */
  fires?: Spot;
}
export interface DeckSeen {
  /** The ship alongside, by her id among the things in sight. */
  enemy: string;
  /** Her side is against ours, or near enough to be crossed. */
  touching: boolean;
  bodies: SeenBody[];
  /** Who lie where they fell. */
  down: { side: Side; deck: Side; men: number }[];
  /** The ways across as she lies. */
  ways: { id: string; ours: Place; hers: Place }[];
  tops: { side: Side; men: number; climbing: number }[];
  /** Men at a rope (what holds them is in `ropes-seen.ts`): and where it is on their own deck (m forward of midships, m to starboard). */
  ropes: { side: Side; at: Spot; what: "axes" | "passing" | "grapnels"; x?: number; y?: number }[];
  /** Rounds of grape fired in the last seconds: from which part of whose deck, into what, and how long ago (s). */
  guns: { id: string; side: Side; at: Place; bears: Spot; ago: number }[];
  /** Parts of either deck that he cannot make out now. */
  unseen: Spot[];
  coloursDown: Side[];
  /** It is settled: who gave in, or that the ships are parted. */
  over?: Side | "parted";
}

/** The smoke of a round hangs about where it was fired and where it struck for so long (s); a round is told of for as long. ESTIMATE. */
export const SMOKE_S = 12;
/** Beyond this (m) men on her deck are guessed at and not counted; beyond the second they are not made out at all; and by night only within the third. ESTIMATES. */
export const COUNTED = 60, MADE_OUT = 400, BY_NIGHT = 16;
type Sight = "plain" | "rough" | "none";

/** The middle of a part of her deck (m forward of midships), the parts being divided as `placeAlong` divides them (contact/bowsprit.ts). */
function middleOf(v: Vessel, place: Place): number {
  const s = shapeOf(v.cls), fore = (s.masts.find((m) => m.id === "fore")?.x ?? v.cls.hull.lwl / 4) - 3, main = (s.masts.find((m) => m.id === "main")?.x ?? 0) + 2, end = v.cls.hull.lwl / 2;
  return place === "forecastle" ? (fore + end) / 2 : place === "waist" ? (fore + main) / 2 : (main - end) / 2;
}

/** The rounds just fired. A gun is ready again so long after it was fired, by the hands it has: so when it was fired is known, near enough, while the smoke is there. */
function fired(f: DeckFight): DeckSeen["guns"] {
  return f.guns.flatMap((g) => {
    const men = f.parties.find((p) => p.id === g.party)?.men ?? 0, ago = SERVE_S * Math.max(1, (g.full ?? 0) / Math.max(1, men)) - (g.ready - f.t);
    return Number.isFinite(ago) && ago >= 0 && ago < SMOKE_S && ago < f.t ? [{ id: g.id, side: g.side, at: g.at, bears: g.bears, ago }] : [];
  });
}

/** The rounds of grape whose smoke hangs about the two decks now. */
export const roundsSeen = (world: World): DeckSeen["guns"] => { const b = world.handToHand; return !b || b.guns !== undefined || b.closes ? [] : fired(b.fight); };

/** How well he makes out each part of the two decks: his own, and hers alongside. */
export function sightOf(world: World, me: Vessel, v: Vessel, guns: DeckSeen["guns"]): (s: Spot) => Sight {
  const dark = lightNow(world) < DAYLIGHT_LUX, clear = clarity(world, me, "deck", vesselTarget(v)), eye = bodyToWorld(me.ship, -0.36 * me.cls.hull.lwl, 0);
  return (s) => {
    const smoky = guns.some((g) => same(g.bears, s) || (g.side === s.deck && g.at === s.place));
    if (s.deck === "ours") return smoky || (dark && s.place !== "quarterdeck") ? "rough" : "plain";
    if (clear <= 0) return "none";
    const p = bodyToWorld(v.ship, middleOf(v, s.place), 0), d = Maths.hypot(p.x - eye.x, p.y - eye.y);
    if (d > MADE_OUT || (dark && d > BY_NIGHT)) return "none";
    const worse = (d > COUNTED || clear < 0.3 ? 1 : 0) + (dark ? 1 : 0) + (smoky ? 1 : 0);
    return worse > 1 ? "none" : worse ? "rough" : "plain";
  };
}

/** Counted by a man who cannot count them: by fives, and a few by threes. */
const roughly = (n: number): number => (n <= 0 ? 0 : n < 8 ? Math.max(1, Math.round(n / 3)) * 3 : Math.round(n / 5) * 5);

const LOOKS: Readonly<Record<string, SeenBody["look"]>> = { marines: "marines", "their soldiers": "soldiers", soldiers: "soldiers", "their troops": "soldiers", aft: "afterguard", "their officers and afterguard": "afterguard" };

function doingOf(b: HandToHand, p: Party): Doing {
  const f = b.fight;
  if (p.gone === "taken" || (f.over?.side === p.side && !p.gone)) return "given-up";
  if (f.over) return "standing";
  if (p.broken) return "running";
  if (p.crossing) return p.task.kind === "home" ? "back" : "crossing";
  if (contested(f, p.at)) return "fighting";
  if (p.task.kind === "home") return "back";
  if (p.moving) return "going";
  if (p.lying) return "lying";
  // Where they stand is seen, and that they stand at the rail; for what, he must judge.
  if (p.task.kind === "take" && p.task.to.deck !== p.at.deck || (b.closes && b.attack?.waves.some((w) => w.party === p.id))) return "massing";
  if (p.guns) return "guns";
  return p.id === "first" || p.id === "second" || (p.side === "hers" && p.arms === "cutlass" && !LOOKS[p.id]) ? "ready" : "standing";
}

/** What men with muskets who are not themselves at it are firing at: near enough as the fight has it (`targetOf`, deck-fight.ts), for a picture. */
function firesAt(f: DeckFight, p: Party): Spot | undefined {
  if (!p.muskets || p.gone || p.crossing || p.moving || p.lying || p.broken || f.over || contested(f, p.at)) return undefined;
  const enemy: Side = p.side === "ours" ? "hers" : "ours", i = PLACES.indexOf(p.at.place), next = (x: Place) => Math.abs(PLACES.indexOf(x) - i) <= 1;
  const near = PLACES.filter((x) => next(x) && x !== p.at.place).map((place): Spot => ({ deck: p.at.deck, place }));
  const over = f.apart ? [] : f.ways.filter((w) => next(w[p.at.deck])).map((w): Spot => { const deck: Side = p.at.deck === "ours" ? "hers" : "ours"; return { deck, place: w[deck] }; });
  const clear = [...near, ...over].filter((s) => sideIn(f, enemy, s) > 0 && sideIn(f, p.side, s) === 0);
  return clear.find((s) => s.place === f.aim[p.side]?.muskets) ?? clear[0];
}

/** Null when there is no fight on deck, or when it has come to the great guns. */
export function deckSeen(world: World): DeckSeen | null {
  const b = world.handToHand, me = ours(world), v = b && world.ships.find((x) => x.id === b.enemy);
  if (!b || !v || b.guns !== undefined) return null;
  const f = b.fight, guns = roundsSeen(world), sight = sightOf(world, me, v, guns), bodies: SeenBody[] = [];
  const count = (side: Side, n: number, how: Sight): number => { const x = side === "hers" ? Math.max(n > 0 ? 1 : 0, Math.round(n * b.guess)) : n; return how === "rough" ? roughly(x) : x; };
  for (const p of f.parties) {
    const taken = p.gone === "taken";
    if ((p.gone && !taken) || p.men < 1) continue;
    const how = sight(p.at), there = p.crossing ? sight(p.crossing.to) : "none", c = p.crossing;
    // Going over, each half is seen as its own place is.
    const left = c ? (how === "none" ? 0 : count(p.side, c.left, how)) : how === "none" ? 0 : count(p.side, p.men, how), over = c && there !== "none" ? count(p.side, p.men - c.left, there) : 0;
    if (left + over < 1) continue;
    const doing = doingOf(b, p), fires = firesAt(f, p);
    bodies.push({
      id: p.id, side: p.side, look: LOOKS[p.id] ?? "seamen", arms: p.arms, at: { ...(c ? c.from : p.at) }, men: left + over, ...((c && over ? there : how) === "rough" ? { rough: true as const } : {}), doing,
      ...(c ? { crossing: { way: c.way, to: { ...c.to }, over } } : {}),
      ...(p.moving ? { to: { deck: p.at.deck, place: p.moving.to } } : doing === "massing" && p.side === "ours" && p.task.kind === "take" ? { to: { ...p.task.to } } : {}),
      ...(p.came ? { came: { ...p.came } } : {}),
      ...(p.leader?.up ? (p.side === "ours" ? { lead: p.leader.name } : { led: true as const }) : {}),
      ...(fires ? { fires } : {}),
    });
  }
  if (b.trimmers > 0) bodies.push({ id: "trimmers", side: "ours", look: "seamen", arms: "tools", at: { deck: "ours", place: "waist" }, men: b.trimmers, doing: "standing" });
  return {
    enemy: b.enemy, touching: !b.closes && !f.apart, bodies, down: downOf(b, sight), ways: f.ways.map((w) => ({ id: w.id, ours: w.ours, hers: w.hers })),
    tops: (["ours", "hers"] as const).flatMap((side) => { const t = f.tops?.[side]; return t && (side === "ours" || sight({ deck: "hers", place: "waist" }) !== "none") ? [{ side, men: t.men, climbing: t.climbing?.men ?? 0 }] : []; }),
    ropes: ropesOf(world, b, me, sight), guns,
    unseen: (["ours", "hers"] as const).flatMap((deck) => PLACES.map((place): Spot => ({ deck, place }))).filter((s) => sight(s) === "none"),
    coloursDown: (["ours", "hers"] as const).filter((s) => !f.decks[s].colours || (f.over?.side === s)),
    ...(f.over ? { over: f.over.side ?? ("parted" as const) } : {}),
  };
}

/** Those who have fallen since the ships met: those of each who lie on the other's deck, and the rest on their own. Of her deck, as he makes it out. */
function downOf(b: HandToHand, sight: (s: Spot) => Sight): DeckSeen["down"] {
  const f = b.fight, out: DeckSeen["down"] = [], dim = PLACES.every((place) => sight({ deck: "hers", place }) === "none");
  for (const deck of ["ours", "hers"] as const) for (const side of ["ours", "hers"] as const) {
    if (deck === "hers" && dim) continue;
    const d = f.decks[side], abroad = f.parties.reduce((n, p) => n + (p.side === side ? p.fallen ?? 0 : 0), 0), n = deck === side ? d.down - d.before - abroad : abroad;
    const men = side === "hers" && deck === "hers" ? Math.round(n * b.guess) : n;
    if (men > 0) out.push({ side, deck, men });
  }
  return out;
}

/** Men with ropes and axes: at the real ropes (holds.ts), or by the fight's own reckoning of its lashings. */
function ropesOf(world: World, b: HandToHand, me: Vessel, sight: (s: Spot) => Sight): DeckSeen["ropes"] {
  const f = b.fight, out: DeckSeen["ropes"] = [], put = (side: Side, place: Place, what: DeckSeen["ropes"][number]["what"], on?: { x: number; y: number }) => { const at: Spot = { deck: side, place }; if (sight(at) !== "none" && !out.some((x) => same(x.at, at))) out.push({ side, at, what, ...(on ? { x: on.x, y: on.y } : {}) }); };
  for (const w of world.holds?.work ?? []) if (w.by === me.id || w.by === b.enemy) for (const p of w.at) put(w.by === me.id ? "ours" : "hers", p.place, w.what === "cut" ? "axes" : w.what === "lash" ? "passing" : "grapnels", p);
  if (b.ropes) return out;
  const near = f.ways[0]?.ours ?? "waist";
  if (f.lashing) put(f.lashing.side, f.lashing.side === "ours" ? near : f.ways[0]!.hers, "passing");
  if (f.axes !== undefined) put("ours", near, "axes");
  return out;
}
