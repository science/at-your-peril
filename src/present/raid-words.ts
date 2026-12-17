/**
 * The raid's words (docs/design/batteries.md, model 8): the council as the first lieutenant lays it before the
 * captain, the flaws each officer sees, and the leader's report on his return, in the form that went to the Gazette.
 * (The plan put them in src/exercise/raid-words.ts; the officers' names are the present layer's, so they are here.)
 */
import type { CouncilItem } from "../orders/raid-council.ts";
import { COUNCIL_ITEMS, councilFlaws, councilOptions } from "../orders/raid-council.ts";
import type { FlawId, RaidLeader, RaidPlan } from "../orders/raid.ts";
import { placeOf } from "../orders/landing.ts";
import type { World } from "../orders/world.ts";
import { spoken, type Speaker } from "./speaker.ts";
import { clockTime } from "./text.ts";
import { countWords } from "./view.ts";

const LEADERS: Record<RaidLeader, string> = { "first-lieutenant": "I lead them myself", "second-lieutenant": "the second lieutenant leads", sergeant: "the sergeant of marines leads" };
const LEADER_NAMES: Record<RaidLeader, string> = { "first-lieutenant": "I do, sir", "second-lieutenant": "the second lieutenant", sergeant: "the sergeant of marines" };
const ITEM_NAMES: Record<CouncilItem, string> = { leader: "Who leads", men: "How many", place: "Where", work: "The work", when: "When" };

function placeWords(world: World, id: string): string {
  const name = placeOf(world, id)?.name ?? id, climb = world.raidGround?.climbS[id];
  return climb ? `${name}, a ${countWords(Math.round(climb / 60))}-minute climb` : name;
}

function optionWords(world: World, item: CouncilItem, value: string | number, plan: RaidPlan): string {
  switch (item) {
    case "leader": return LEADER_NAMES[value as RaidLeader];
    case "men": return `${countWords(Number(value))} men${plan.marines ? ` and the ${countWords(plan.marines)} marines` : ""}`;
    case "place": return placeWords(world, String(value));
    case "work": return value === "spike" ? "spike the guns" : "destroy them: spike them, burst them, burn the carriages and blow the magazine";
    case "when": return value === "now" ? "now" : `after dark, about ${clockTime(world.raidDue?.at ?? planAt(world) ?? world.t)}`;
  }
}

function planAt(world: World): number | undefined {
  return world.council?.plan.at;
}

function valueOf(plan: RaidPlan, item: CouncilItem): string | number {
  switch (item) {
    case "leader": return plan.leader;
    case "men": return plan.men;
    case "place": return plan.place;
    case "work": return plan.work;
    case "when": return plan.at === undefined ? "now" : "dark";
  }
}

/** Who says each flaw: the second lieutenant is the officer of the watch's voice. */
const FLAW_SPEAKER: Record<string, Speaker> = { "first-lieutenant": "first-lieutenant", "second-lieutenant": "officer-of-the-watch", master: "master" };

function flawWords(world: World, flaw: FlawId, plan: RaidPlan): string {
  const b = (world.batteries ?? []).find((x) => x.id === plan.battery);
  switch (flaw) {
    case "too-few": return `${capital(countWords(plan.men + plan.marines))} men are few against a guard of ${countWords(b ? b.gunners - b.down : 0)}, sir, if they're ready for us.`;
    case "long-climb": return "It's a long climb, sir, and the troops in the village are not far off. Once they're alarmed they'll be down on the beach before us.";
    case "boats-in-arc": return "The boats will be under the guns at that place, sir.";
    case "daylight": return "By daylight they'll see the boats coming, sir. After dark would serve better.";
    case "moon": return "The moon will be up, sir. They'll see the boats on the water.";
    case "guns-short": return "With the first lieutenant ashore, sir, we'll be short at the guns.";
  }
}

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** The council as it stands: the plan, the officers' doubts, and how to change it. Each line names its speaker. */
export function councilLines(world: World): string[] {
  const c = world.council!, plan = c.plan;
  const b = (world.batteries ?? []).find((x) => x.id === plan.battery);
  const items = COUNCIL_ITEMS.map((item, i) => `  ${i + 1}. ${ITEM_NAMES[item]}: ${optionWords(world, item, valueOf(plan, item), plan)}`);
  const head = `To take ${b?.name ?? "the battery"} from the land side, sir: ${LEADERS[plan.leader]}, as it stands.`;
  const flaws = councilFlaws(world).map((f) => spoken(FLAW_SPEAKER[f.who] ?? "first-lieutenant", flawWords(world, f.flaw, plan)));
  return [spoken("first-lieutenant", [head, ...items, "  Give me a number to change it, sir, \"carry on\" to send them, or \"belay\" to give it up."].join("\n")), ...flaws];
}

/** The options of the item asked, numbered. */
export function councilAskLines(world: World, item: CouncilItem): string[] {
  const plan = world.council!.plan;
  const opts = councilOptions(world, item).map((v, i) => `  ${i + 1}. ${optionWords(world, item, v, plan)}`);
  return [spoken("first-lieutenant", [`${ITEM_NAMES[item]}, sir?`, ...opts].join("\n"))];
}

/** The leader's report on his return, as the Gazette printed such things. */
export function raidReportWords(d: Record<string, unknown>): string {
  const lost = Number(d.lost), name = String(d.name ?? "the battery");
  const loss = lost ? `with the loss of ${countWords(lost)} killed and wounded` : "without loss";
  if (d.recalled && !d.taken) return `We came off as you ordered, sir, ${loss}. ${capital(name)} stands as it was.`;
  if (!d.taken) return `We were beaten back at the top, sir, ${d.discovered ? "for they were ready for us" : "by a guard stronger than we looked for"}, and came off ${loss}. ${capital(name)} stands.`;
  const work = d.destroyed ? "burst its guns, burned the carriages and blew up the magazine" : d.work === "destroy" ? "spiked its guns, but the troops came up before we could burst them" : "spiked its guns";
  return `We carried ${name}${d.discovered ? ", though they had seen us coming," : " before they knew we were there"} and ${work}, sir. We came off ${loss}.`;
}
