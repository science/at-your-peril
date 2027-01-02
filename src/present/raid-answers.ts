/**
 * "Are we close enough?", "how close can we get?", asked with a battery to be taken from the land side (a newcomer's play of mission 2, 2026-12-28):
 * the first lieutenant on the boats' pull and the enemy's guns, by the figures of the written orders, and the master on what water she has nearer in.
 * By docs/references/period-language.md. Invented.
 */
import * as Maths from "../core/maths.ts";
import { ALARM_RANGE, REACH } from "../orders/battery-commander.ts";
import { bearingWords } from "../orders/bearing-words.ts";
import { colours } from "../orders/colours.ts";
import { nearWhy } from "../orders/compile.ts";
import { reckonedOf } from "../orders/dead-reckoning.ts";
import { landingPlace, standInPoint } from "../orders/level-orders.ts";
import { NEAR_ENOUGH, noCloser, pullWords } from "../orders/raid-aims.ts";
import { ours, type World } from "../orders/world.ts";
import { countWords, numberWords, upperFirst } from "../core/words.ts";
import { royalistsToGo } from "../orders/raid-council.ts";
import type { Pt } from "../core/shapes.ts";
import { CABLE, NAUTICAL_MILE } from "../core/units.ts";

/** "How many royalists have we aboard?" (the-royalists.md, R4): and how many may go, or are gone. */
export function royalistsAnswer(world: World): string {
  const all = world.raidGround?.royalists ?? 0, r = world.raid, gone = r && r.stage !== "over" ? r.plan.royalists ?? 0 : 0, most = royalistsToGo(world);
  if (!all) return "We've no royalists aboard, sir.";
  const here = all - gone, count = here ? upperFirst(countWords(here)) : "None";
  if (gone) return `${count}, sir: ${countWords(gone)} of them are gone with the party${world.raidGround?.unled ? "" : ", and M. de Kergoat with them"}.`;
  return `${count}, sir, ${world.raidGround?.unled ? "with nobody of their own to command them" : "under M. de Kergoat"}, and fit to go. ${most < all ? `I'd send no more than ${countWords(most)} of them with the party` : "I'd send all of them with the party"}: they know the country, and speak as its people do.`;
}

const apart = (a: Pt, b: Pt): number => Maths.hypot(a.x - b.x, a.y - b.y);
/** "about 4½ miles", without the bearing. */
const far = (world: World, a: Pt, b: Pt): string => bearingWords(world, a, b).replace(/^.*, about /, "about ");

/** The two answers, or null where there is no party to land. */
export function raidCloseAnswer(world: World): { boats: string; water: string } | null {
  const plan = world.raid?.plan ?? world.raidDue?.plan, place = landingPlace(world), batteries = world.batteries ?? [];
  if (!place || !batteries.length) return null;
  const at = reckonedOf(world), d = apart(at, place), near = d <= NEAR_ENOUGH, back = !near && noCloser(world, place.id);
  const aim = batteries.find((b) => b.id === (plan?.battery ?? world.raidLevel?.battery)) ?? batteries[0]!, guns = Math.min(...batteries.map((b) => apart(at, b)));
  const away = !!world.raid && world.raid.stage !== "over";
  const where = `We're ${bearingWords(world, place, at).replace(/^(.*), about (.*)$/, "about $2 $1")} of ${place.name}, and ${far(world, at, aim)} from ${aim.name}`;
  const pull = `The boat would be ${pullWords(d)} pulling ${away ? "out to us" : "in"} from ${away ? "there" : "here"}${near ? "" : back ? ", for the master has been turned back twice by the lead, and won't take her closer" : ": within three miles would do"}.`;
  const reach = guns <= REACH ? "We're within reach of their guns, which carry a mile and a half."
    : guns <= ALARM_RANGE && colours(ours(world)) !== "french" ? "We're out of reach of their guns, which carry a mile and a half, but they may know us for a ship of war at two miles."
    : "Their guns carry a mile and a half, and I'd lie outside that.";
  const next = away ? "" : near || back ? guns <= REACH ? "" : " (heave to; then hoist out the cutter)" : ` (make for ${place.name.replace(/ (?:under|below|on) .*/, "")})`;
  // The water: as near as he would lay her on the side of it she is now, with room to get out again.
  const p = standInPoint(world, place, 0), room = apart(p, place), under = batteries.some((b) => apart(p, b) <= REACH);
  const say = room < CABLE ? "a cable" : room < NAUTICAL_MILE ? `${numberWords(Math.round(room / CABLE))} cables` : far(world, p, place);
  const water = d < room - CABLE ? `We're closer in than I like, sir: I'd lie no nearer ${place.name} than ${say}, for ${nearWhy(world)}.`
    : `There's water for her to within ${say} of ${place.name}, sir, and no nearer: ${nearWhy(world)}.${under && guns > REACH ? " That's well under their guns." : ""}`;
  return { boats: `${near ? "Near enough, sir, for the boats" : back ? "As near as we can come, sir" : "Not yet, sir, for the boats"}. ${where}. ${pull} ${reach}${next}`, water };
}
