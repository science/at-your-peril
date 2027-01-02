/**
 * The news of the Brest fleet, and who has it when (docs/design/level-3-the-news.md): what the fight left the captain with, where he is and at what hour, the vessels
 * that he has sent and the letters in them, and what came of it all. Plain data and pure functions; the words are in news-words.ts, and the seas in news-road.ts.
 * Hours are counted from midnight before the 17th of December 1796. No figure here is ever shown to the player.
 */
import type { LatLon } from "../core/geo.ts";
import { Rng } from "../core/rng.ts";
import { seedFor } from "../orders/world.ts";
import { carryOut, TELEGRAPH, toLondon, windAt, type PortId, type Road, type SailsIn } from "./news-road.ts";

/** A vessel as she is aloft: her sails that are harmed, the lowest spar gone of each mast and what went with it, and the sails shot away from spars that stand. */
export interface Aloft { sails: Record<string, { lost?: true; holes?: number }>; gone: string[]; away: string[] }
/** What came of the fight, handed on to the road home: by the fight's own level (src/cli/level-three.ts), or as it is taken to have come out (`afterThePicket`). */
export interface AfterThePicket {
  /** Hurt aloft: sails and spars gone. Without `aloft`, as a bad fight is taken to leave her. */
  hurt: boolean; aloft?: Aloft;
  /** What there was in her well when it was over (feet), if it was more than there should be. */
  well?: number;
  /** The corvette is his; `papers`: her captain's desk with her, which says where the fleet is bound. `by`: who has her, with so many men; `left`: the share of her speed that is left her. */
  hermine: { papers: boolean; by?: string; men?: number; left?: number; aloft?: Aloft } | null;
  /** What Mr Hext counted, and how they were steering. */
  counted: { line: number; course: string };
  killed: number; wounded: number;
  /** M. de Kergoat's men aboard, those who are alive; and how many of them are hurt, and were killed. */
  soldiers: number; soldiersHurt?: number; soldiersKilled?: number;
  /** He is hit himself. */
  kergoat?: true;
  /** How the morning came out, where it was played; when (hours, as all here), and where the ship then was. */
  how?: "away" | "left" | "retaken" | "by"; over?: number; where?: LatLon;
  /** The morning's wind (deg true), which goes round to the north before he sits down to the chart. */
  wind?: number;
  /** The frigate: gone back of herself, or only lost sight of; absent where he was never told of one. */
  frigate?: "back" | "lost";
  /** Mr Lisle, if he is not to be had: struck down, or a prisoner in the prize with so many men. */
  lisle?: "hurt" | "taken"; prisoners?: number;
  /** The captain was struck himself. */
  captain?: true;
  /** What was hailed from the masthead of the fleet before it ended: some sail, or the ships of the line told over. */
  hailed?: "sail" | "counted";
}
/** What is taken to have come of it where no fight was played: the plan's own figures for a fight that went well, and for one that did not (ESTIMATES). */
export const afterThePicket = ({ hurt = false, hermine = false }: { hurt?: boolean; hermine?: boolean } = {}): AfterThePicket =>
  ({ hurt, hermine: hermine ? { papers: true } : null, counted: { line: 7, course: "to the westward" }, killed: hurt ? 9 : 3, wounded: hurt ? 31 : 8, soldiers: 50 });

export type VesselId = "aristocrat" | "mail" | "privateer" | "hermine";
export type BearerId = "ashby" | "lisle" | "hext";
/** The facts that he puts in it: how many, and where bound. `counted`, as it was; `all`, more than anybody saw; `some`, that they were many. */
export interface NewsLetter { number: "counted" | "all" | "some"; bound: "unknown" | "papers" | "ireland" | "portugal" }
export interface Carried { port: PortId | null; left: number; arrives: number; letter: NewsLetter }
export interface Sent extends Carried { vessel: VesselId; bearer: BearerId; /** Without waiting for Captain d'Auvergne's own letter. */ hasty?: true }

export type At = { kind: "sea" } & LatLon | { kind: "port"; port: PortId };
export interface News {
  seed: number;
  after: AfterThePicket;
  /** The hour, and where the Pelican is. */
  t: number; at: At;
  sent: Sent[];
  /** What she brought in herself. */
  own?: Carried;
  /** The hours at which she came to a place, from the first. */
  came: { t: number; at: At }[];
  /** How often he has looked for the admiral at sea. */
  looked: number;
  /** He lies at Jersey for orders: there is no more to be done. */
  stays?: true;
}

/** A passage ordered to be carried out: whose, from where, by each place in turn, and the port at its end if there is one. */
export interface PassageOrder { craft: "ship" | VesselId; from: LatLon; points: LatLon[]; ends: PortId | null }
/** What the world has of it while he is at the chart (`World.road`): with an order given, the level is over. */
export interface NewsRoad { news: News; order?: PassageOrder; /** He goes on shore again. */ ashore?: true }

/** Eleven in the forenoon of the 17th, the frigate out of sight: and where the fight was. */
export const BEGINS = 11;
export const FIGHT: LatLon = { lat: 48.45, lon: -6 };
/** So long after the morning is over (h) the deck is fit to be left, and he sits down to the chart. ESTIMATE. */
const PUT_TO_RIGHTS = 1;
/** When he first sits down to it. */
export const beginsAt = (a: AfterThePicket): number => (a.over === undefined ? BEGINS : a.over + PUT_TO_RIGHTS);
export const newNews = (seed: number, after: AfterThePicket): News => ({ seed, after, t: beginsAt(after), at: { kind: "sea", ...(after.where ?? FIGHT) }, sent: [], came: [], looked: 0 });
/** So many wounded that the surgeon wants a hospital for them, and some will not wait. Between the eight and the thirty-one of the two fights that the level takes for granted. ESTIMATE. */
const MANY = 20;
export const manyHurt = (a: AfterThePicket): boolean => a.wounded + (a.soldiersHurt ?? 0) >= MANY;

/** Sir Edward Pellew's own news of it, as the record has it: at Falmouth late on the 20th; in London on the forenoon of the 22nd, and by the same road at Plymouth on the morning of the 21st (the last an ESTIMATE). */
export const PELLEW = { london: 5 * 24 + 10, plymouth: 4 * 24 + 8 } as const;
/** From London down to Plymouth by the post (h). ESTIMATE. */
const POST_DOWN = 32;
/** So long after all the world has it, a captain who knew it first is asked where he was. */
const MARTIAL = PELLEW.london + 24;
/** No search goes on after this: he is met with, and ordered home. */
export const SEARCHED_OUT = 6 * 24;
/** How long he looks about him, when he has come to a place at sea. */
const LOOKS = 6;

/** When each vessel at Jersey is to be had, and how long it takes before she is away (h). The packet leaves Weymouth on a Saturday, and the 17th is one: with the wind at north she is in by dusk on the 18th. ESTIMATES. */
export const VESSELS: Readonly<Record<Exclude<VesselId, "hermine">, { from: number; takes: number }>> = {
  aristocrat: { from: 0, takes: 2 }, mail: { from: 24 + 17, takes: 1.5 }, privateer: { from: 0, takes: 3 },
};
export const isIn = (n: News, v: Exclude<VesselId, "hermine">): boolean => n.t >= VESSELS[v].from && !n.sent.some((s) => s.vessel === v);

const dice = (n: News, what: string): Rng => new Rng(seedFor(new Rng(n.seed), `news:${what}`));
/** Whether the telegraph could be read on a day: less often in such a haze as there was on the 20th. ESTIMATES. */
export const clearOn = (n: News) => (day: number): boolean => dice(n, `air:${day}`).next() < (windAt(day * 24 + 12).haze ? 0.35 : 0.75);

const portHere = (n: News): PortId | null => (n.at.kind === "port" ? n.at.port : null);
/** The Pelican carried along a passage: the news as it then stands, and how she went. `ends`: the port there, if it is one. */
export function sailOwn(n: News, sails: SailsIn, from: LatLon, points: readonly LatLon[], ends: PortId | null): { news: News; road: Road } {
  const road = carryOut(sails, from, points, n.t), at: At = ends ? { kind: "port", port: ends } : { kind: "sea", ...road.at };
  return { road, news: { ...n, t: ends ? road.arrives : road.arrives + LOOKS, at, came: [...n.came, { t: road.arrives, at }], looked: n.looked + (ends ? 0 : 1) } };
}
/** So long after it has come to Jersey a letter of his is at Plymouth, if it is for Captain d'Auvergne to send it on: two hours, and a lugger's passage with the wind at north (h). ESTIMATE. */
const SENT_ON = 28;
/** A vessel sent with a letter. His own day goes on till she is away, and he is where he was. */
export function send(n: News, vessel: VesselId, sails: SailsIn, from: LatLon, points: readonly LatLon[], ends: PortId | null, bearer: BearerId, letter: NewsLetter, hasty = false): { news: News; road: Road } {
  const left = n.t + (vessel === "hermine" ? 0.5 : VESSELS[vessel].takes / (hasty ? 2 : 1)), road = carryOut(sails, from, points, left);
  // Brought to Captain d'Auvergne, it is sent on by him to the admiral they both write to.
  const on = ends === "jersey";
  return { road, news: { ...n, t: left, sent: [...n.sent, { vessel, bearer, letter, port: on ? "plymouth" : ends, left, arrives: road.arrives + (on ? SENT_ON : 0), ...(hasty ? { hasty: true as const } : {}) }] } };
}
/** His own letter given in where he lies. */
export const deliver = (n: News, letter: NewsLetter): News => { const port = portHere(n); return port ? { ...n, own: { port, left: beginsAt(n.after), arrives: n.t, letter } } : n; };
/** Whether anything more is for him to do. */
export const isOver = (n: News): boolean => !!n.own || !!n.stays || (n.at.kind === "sea" && n.t >= SEARCHED_OUT);

/** The news in London: when, how, and by whom first. */
export interface InLondon { at: number; by: "chaise" | "telegraph"; from: Carried & { vessel?: VesselId; bearer?: BearerId } }
export function london(n: News): InLondon | null {
  const all = [...n.sent, ...(n.own ? [n.own] : [])].flatMap((c): InLondon[] => { const up = c.port && toLondon(c.port, c.arrives, clearOn(n)); return up ? [{ ...up, from: c }] : []; });
  return all.reduce<InLondon | null>((a, b) => (a && a.at <= b.at ? a : b), null);
}
/** When a letter of the captain's came into Sir Edmund's hands; null if none did. */
export const atPlymouth = (n: News): number | null => [...n.sent, ...(n.own ? [n.own] : [])].filter((c) => c.port === "plymouth").reduce<number | null>((t, c) => Math.min(t ?? Infinity, c.arrives), null);
/** And when he would have had it from others. */
export const byOthers = (n: News): number => Math.min((london(n)?.at ?? Infinity) + POST_DOWN, PELLEW.plymouth);

export type How = "distinguished" | "approved" | "empty";
export interface CameOfIt {
  martial: boolean;
  admiralty: How;
  carrow: How;
  /** He put it down as a fact, and had only guessed. */
  guessed: ("number" | "ireland" | "portugal")[];
  london: InLondon | null;
  /** Of the badly wounded, who might have been kept if they had been sooner on shore. */
  died: number;
  /** Whether the soldiers are where they were ordered. */
  landed: boolean;
}

/** When there was first a bed on shore for the wounded; undefined while there has been none. */
export const onShoreAt = (n: News): { t: number; port: PortId } | undefined => { const c = n.came.find((x) => x.at.kind === "port"); return c && { t: c.t, port: (c.at as { port: PortId }).port }; };
/** Of the badly wounded, those who have died till then, or till now. */
export const died = (n: News): number => (manyHurt(n.after) ? Math.max(0, Math.floor(((onShoreAt(n)?.t ?? n.t) - beginsAt(n.after)) / 24)) : 0);
/** Why a letter given in at Portsmouth goes up by the road and not by the hill: there is no light to work it by, or none of the hills can be seen; and both, if the next day is as thick. */
export function noTelegraph(n: News, t: number): { dark: boolean; haze: boolean } {
  const h = t % 24, dark = h < TELEGRAPH.from || h > TELEGRAPH.to, day = Math.floor(t / 24) + (h > TELEGRAPH.to ? 1 : 0);
  return { dark, haze: !clearOn(n)(day) };
}

/** What came of it: what each of them makes of it, and none of it in figures to the player (mission-3-plan.md, "What it is all worth"). */
export function cameOfIt(n: News): CameOfIt {
  const up = london(n), letter = up?.from.letter, guessed: CameOfIt["guessed"] = [];
  if (letter?.number === "all") guessed.push("number");
  if (letter?.bound === "ireland" || letter?.bound === "portugal") guessed.push(letter.bound);
  const martial = !up || up.at >= MARTIAL, soon = !!up && up.at < 4 * 24 && letter!.number === "counted", whither = !!up && up.at < 5 * 24 && letter!.bound === "papers";
  const admiralty: How = !up || up.at >= PELLEW.london ? "empty" : letter!.bound === "portugal" ? "empty" : soon || whither ? "distinguished" : "approved";
  const told = atPlymouth(n), first = told !== null && told < Math.min(up?.at ?? Infinity, byOthers(n)), landed = n.own?.port === "plymouth";
  const carrow: How = first ? "distinguished" : landed || (told !== null && told < byOthers(n)) ? "approved" : "empty";
  return { martial, admiralty, carrow, guessed, london: up, died: died(n), landed };
}
