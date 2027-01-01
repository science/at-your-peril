/**
 * The chart on the road home with the news (docs/design/level-3-the-news.md; a prototype, started by name, `the-news`): the captain below at the chart book, wherever the
 * Pelican then lies, and the order by which a passage laid off on it is carried out. What comes between one chart and the next is in news-flow.ts.
 */
import { norm360 } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { toLatLon } from "../core/geo.ts";
import { PELICAN_PEOPLE } from "../exercise/career.ts";
import { afterThePicket, beginsAt, isIn, newNews, type AfterThePicket, type News, type PassageOrder } from "../exercise/news.ts";
import { between, frenchAt, overLand, PORTS, portAt, windAt, type PortId, type SailsIn } from "../exercise/news-road.ts";
import { clockWords, dayWords, embarked, inTheRoad, onTheTable, ORDERS, VESSEL_NAMES } from "../exercise/news-words.ts";
import { plotBrief } from "../orders/chart.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { createOfficers } from "../orders/officers.ts";
import { estimateWeatherliness, issueOrder } from "../orders/orders.ts";
import { createWorld, ours, type World } from "../orders/world.ts";
import { craftOf } from "../present/sailing-frame.ts";
import { ALBATROSS } from "../ship/classes/albatross.ts";
import { carryAway } from "../ship/ship.ts";
import { beaufortForce } from "../weather/beaufort.ts";

/** The road at Gorey, and where the privateer lies round at St Helier. */
const GOREY: LatLon = { lat: 49.192, lon: -1.998 }, HELIER: LatLon = { lat: 49.17, lon: -2.115 };
/** Eight in the morning of the 16th, from which the ship's clock is counted: hours before midnight of the 17th. */
const CLOCK = 16;
/** How near to where a vessel lies (miles) a passage for her must begin: the far side of Jersey from Gorey. */
const BEGINS_BY = 12;
/** A cutter of eighty tons lies nearer the wind than a lugger of that size by so much (deg): by it she is some two hours sooner at Portsmouth. ESTIMATE: the game has no such class. */
const CUTTER_CLOSER = 2.8125;

/** What a bad fight has carried away: the main topgallant mast and the jib-boom with all that they set, and the topsails and the fore course holed. */
const SHOT_AWAY = ["main-topgallant", "main-royal", "main-topgallant-studding", "jib", "flying-jib", "main-topmast-staysail"];
const SHOT_THROUGH: Readonly<Record<string, number>> = { "fore-topsail": 0.35, "main-topsail": 0.3, "fore-course": 0.3 };

const lies = (n: News): LatLon => (n.at.kind === "sea" ? { lat: n.at.lat, lon: n.at.lon } : n.at.port === "jersey" ? GOREY : PORTS.find((p) => p.id === (n.at as { port: PortId }).port)!);

export function newsLevel(seed = 1, o: { news?: News; after?: AfterThePicket } = {}): World {
  const n = o.news ?? newNews(seed, o.after ?? afterThePicket()), blow = windAt(n.t), wind = { from: blow.from, kn: blow.kn }, ashore = n.at.kind === "port";
  const world = createWorld({
    cls: ALBATROSS, name: "Pelican", preset: ashore ? "bare poles" : "topsails", heading: norm360(wind.from + (ashore ? 0 : 75)), speedKn: ashore ? 0 : 3, wind, seed,
    weatherliness: estimateWeatherliness(ALBATROSS, ALBATROSS.sailLadder[0]!, wind.kn), origin: lies(n), t: (n.t + CLOCK) * 3600, epoch: Date.UTC(1796, 11, 16, 8, 0),
  });
  const me = ours(world);
  const { aloft } = n.after;
  if (aloft) {
    for (const id of aloft.gone) carryAway(me.ship, ALBATROSS, id);
    for (const [id, x] of Object.entries(aloft.sails)) Object.assign(me.ship.sails[id]!, x);
  } else if (n.after.hurt) {
    for (const id of SHOT_AWAY) me.ship.sails[id]!.lost = true;
    for (const [id, holes] of Object.entries(SHOT_THROUGH)) me.ship.sails[id]!.holes = holes;
  }
  if (!ashore) issueOrder(world, { kind: "steer", heading: norm360(wind.from + 75) });
  world.people = PELICAN_PEOPLE.map(({ role, name, short, french }) => ({ role, name, short, ...(french ? { french } : {}) }));
  world.cabin = { at: "below", moving: null, log: { t: world.t, kn: ashore ? 0 : 3 }, wind: { t: world.t, from: wind.from, kn: wind.kn, force: beaufortForce(wind.kn) } };
  world.toldOf = [
    ...(n.after.hermine && !n.sent.some((s) => s.vessel === "hermine") ? [{ id: "hermine", name: VESSEL_NAMES.hermine, kind: "brig-corvette", by: "Mr Penhallow", ...(n.after.hermine.left !== undefined ? { left: n.after.hermine.left } : {}) }] : []),
    ...(n.at.kind === "port" && n.at.port === "jersey" ? [
      ...(isIn(n, "aristocrat") ? [{ id: "aristocrat", name: VESSEL_NAMES.aristocrat, kind: "lugger", by: "her master" }] : []),
      ...(isIn(n, "mail") ? [{ id: "mail", name: "the Weymouth packet", kind: "mail cutter", by: "Mr Penhallow", closer: CUTTER_CLOSER }] : []),
      ...(isIn(n, "privateer") ? [{ id: "privateer", name: VESSEL_NAMES.privateer, kind: "privateer cutter", by: "Captain d'Auvergne", closer: CUTTER_CLOSER }] : []),
    ] : []),
  ];
  world.aims = ["Let those know of the Brest fleet who can do something about it", "See M. de Kergoat and his men landed"];
  const table = onTheTable(n), orders = ORDERS.lines(embarked(n)), again = n.came.length + n.sent.length > 0 || n.t > beginsAt(n.after) + 0.01, now = { head: `At ${clockWords(n.t)} on ${dayWords(n.t)}`, text: ashore ? "You are aboard again in the road at Gorey, with the chart before you." : "You have the chart before you again, and Mr Ashby has the deck." };
  world.levelOrders = {
    id: "the-news", from: ORDERS.from, heads: again ? [] : ORDERS.heads, lines: again ? [] : orders,
    notes: [
      // Once he has read his orders, what is new lies open, and they are folded with the rest.
      ...(again ? [now, ...(ashore ? inTheRoad(n) : []), ...orders.map((text, i) => ({ head: `Your orders: ${ORDERS.heads[i]!.toLowerCase()}`, text, shut: true as const })), ...table.slice(1).map((x) => ({ ...x, shut: true as const }))] : table),
      { head: "What may be ordered", text: `(A prototype: this level is in no menu and no career, and counts for nothing. At the chart take up the tool Passage, and click where she lies, each place that she is to go by, and the last place twice. Lay off as many as you like. Page Up and Page Down turn to the other sheets. When you have decided, press Carry it out beside the one you choose.${ashore ? " ashore takes you to Captain d'Auvergne again." : ""} orders, or Alt+R, has these papers again.)` },
    ],
  };
  world.road = { news: n };
  world.officers = createOfficers(world);
  plotBrief(world); // where she lies, on the sheet that he finds open
  return world;
}

/** The news as it stands, with the hours that he has let go by on deck or at the chart. */
export const newsNow = (world: World): News => ({ ...world.road!.news, t: Math.max(world.road!.news.t, world.t / 3600 - CLOCK) });

/** How a vessel on his chart sails in a wind of so many knots: by the same figures as the chart's tool has. */
export const sailsOf = (world: World, craft: string): SailsIn => (kn) => craftOf(world, { kn }).find((c) => c.id === craft)!;

const NUMBER = /^-?\d+(\.\d+)?,-?\d+(\.\d+)?$/;
/** "carry out passage ship 48.45,-6 49.18,-2.1": the passage ordered, or why it cannot be. Ports may be given by name. Whoever sails her brings her to where the passage begins, if that is near. */
export function readPassage(world: World, words: readonly string[]): { order: PassageOrder } | { refused: string } {
  const [craft, ...places] = words[0] === "ship" || world.toldOf?.some((x) => x.id === words[0]) ? words : ["ship", ...words], n = world.road!.news;
  if (words[0] && /^(aristocrat|mail|privateer|hermine)$/.test(words[0]) && craft !== words[0]) return { refused: "Master: She is not here to be sent, sir." };
  const points = places.filter((w) => w !== "to").map((w): LatLon | null => { if (NUMBER.test(w)) { const [lat, lon] = w.split(",").map(Number); return { lat: lat!, lon: lon! }; } const p = PORTS.find((q) => q.id === w.toLowerCase()); return p ? { lat: p.lat, lon: p.lon } : null; });
  if (!points.length || points.some((p) => !p)) return { refused: "(Lay the passage off on the chart with the tool Passage, and press Carry it out beside it.)" };
  const way = points as LatLon[], me = reckonedOf(world), here = craft === "privateer" ? HELIER : n.at.kind === "port" ? lies(n) : toLatLon(world.origin, me);
  if (way.length > 1) {
    if (between(here, way[0]!).miles > BEGINS_BY) return { refused: `Master: That one begins ${Math.round(between(here, way[0]!).miles)} miles from where she lies, sir.` };
    way.shift();
  }
  const end = way.at(-1)!, port = portAt(end), french = port ? null : frenchAt(end);
  if (between(here, end).miles < 2 || (port && n.at.kind === "port" && n.at.port === port.id)) return { refused: "Master: She is there already, sir." };
  // A letter wants somebody to read it.
  if (craft !== "ship" && !port) return { refused: "Master: There is nobody there to give a letter to, sir." };
  if (french) return { refused: `Master: That brings her up in ${french}, sir, among the French.` };
  const land = overLand([here, ...way]);
  if (land) return { refused: `Master: Your line runs over ${land}, sir. She'd want another mark to go round by.` };
  return { order: { craft: craft as PassageOrder["craft"], from: here, points: way, ends: port?.id ?? null } };
}
