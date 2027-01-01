/**
 * When the news arrives, by every road (docs/design/level-3-the-news.md): npx tsx scripts/news-roads.ts [--hurt] [--seed N]. The passages are carried out as the level carries them out,
 * by the same sailing as the chart's tool has. It is for measuring the level, and nothing of it is shown to the player.
 */
import { newsLevel, readPassage, sailsOf } from "../src/cli/news-level.ts";
import { afterThePicket, clearOn, newNews, sailOwn, send, type News, type VesselId } from "../src/exercise/news.ts";
import { portOf, toLondon, type PortId } from "../src/exercise/news-road.ts";

const hurt = process.argv.includes("--hurt"), k = process.argv.indexOf("--seed"), seed = k > 0 ? Number(process.argv[k + 1]) : 1;
const hour = (t: number): string => { const m = Math.round(t * 60); return `the ${17 + Math.floor(m / 1440)}${m >= 4 * 1440 && m < 5 * 1440 ? "st" : m >= 5 * 1440 && m < 6 * 1440 ? "nd" : "th"} at ${String(Math.floor(m / 60) % 24).padStart(2, "0")}.${String(m % 60).padStart(2, "0")}`; };
const LETTER = { number: "counted", bound: "unknown" } as const;
/** What each goes round by, where a straight line runs over the land. */
const BY: Record<string, string[]> = { "sea>dartmouth": ["50.05,-3.5"], "sea>weymouth": ["50.1,-3.3"], "sea>portsmouth": ["50.1,-3.3", "50.5,-1.02"], "jersey>plymouth": ["49.35,-2.85"], "jersey>falmouth": ["49.35,-2.85"], "jersey>portsmouth": ["49.35,-2.85", "49.6,-2.8", "50.5,-1.02"], "jersey>weymouth": ["49.35,-2.85", "49.6,-2.8", "50.45,-2.3"] };

function passage(n: News, craft: string, to: PortId) {
  const world = newsLevel(seed, { news: n }), by = BY[`${n.at.kind === "sea" ? "sea" : n.at.port}>${to}`] ?? [], read = readPassage(world, [craft, n.at.kind === "sea" ? "48.45,-6" : "jersey", ...by, to]);
  if ("refused" in read) throw new Error(`${craft} to ${to}: ${read.refused}`);
  return { order: read.order, sails: sailsOf(world, craft) };
}
const up = (n: News, port: PortId, t: number): string => {
  const a = toLondon(port, t, () => true), b = toLondon(port, t, () => false);
  return !a || !b ? "" : a.at === b.at ? `London ${hour(a.at)}` : `London ${hour(a.at)} by the telegraph if it is clear, and ${hour(b.at)} if not (this seed: ${hour(toLondon(port, t, clearOn(n))!.at)})`;
};
for (const hermine of [false, true]) {
  const start = newNews(seed, afterThePicket({ hurt, hermine }));
  console.log(`\n${hurt ? "HURT" : "WHOLE"}${hermine ? ", with the corvette taken" : ""}`);
  if (!hermine) for (const to of ["plymouth", "falmouth", "dartmouth", "weymouth", "portsmouth"] as const) {
    const { order, sails } = passage(start, "ship", to), { road } = sailOwn(start, sails, order.from, order.points, to);
    console.log(`- ${portOf(to).name} direct: ${(road.arrives - 11).toFixed(1)} h, ${Math.round(road.miles)} miles, ${hour(road.arrives)}; ${up(start, to, road.arrives)}`);
  }
  else for (const to of ["plymouth", "falmouth", "portsmouth"] as const) {
    const { order, sails } = passage(start, "hermine", to), { road } = send(start, "hermine", sails, order.from, order.points, to, "lisle", LETTER);
    console.log(`- The Hermine to ${portOf(to).name}: ${hour(road.arrives)}; ${up(start, to, road.arrives)}`);
  }
  if (hermine) continue;
  const { order, sails } = passage(start, "ship", "jersey"), { news } = sailOwn(start, sails, order.from, order.points, "jersey");
  console.log(`- Gorey: ${hour(news.t)}`);
  for (const v of ["aristocrat", "mail", "privateer"] as VesselId[]) for (const to of ["plymouth", "falmouth", "weymouth", "portsmouth"] as const) {
    // The packet is in from five in the evening of the 18th.
    const n = v === "mail" ? { ...news, t: Math.max(news.t, 41) } : news, p = passage(n, v, to), { road, news: then } = send(n, v, p.sails, p.order.from, p.order.points, to, "lisle", LETTER);
    console.log(`  - thence the ${v} to ${portOf(to).name}: away ${hour(then.t)}, ${hour(road.arrives)}; ${up(n, to, road.arrives)}`);
  }
}
