/**
 * The raid's orders on deck and its council at the prompt (docs/design/batteries.md, models 8 and 9; BA8b).
 * "Storm the battery" opens the council (raid-council.ts); while it is open every line the captain types goes to it
 * and the game stands still: a number changes an item (and a second number sets it), "carry on" sends the party,
 * "belay" gives it up. "Recall the party" brings them down to the boats.
 */
import { belayCouncil, carryOn, councilItems, councilOptions, councilPick, gunGoes, openCouncil, royalistsGo } from "../orders/raid-council.ts";
import { recallRaid } from "../orders/raid-ashore.ts";
import { MOST_ROYALISTS, OURS_WITH_THEM } from "../orders/raid.ts";
import { royalistsAtCouncil, type RoyalistsSaid } from "../command/royalist-words.ts";
import { normalise } from "../command/normalise.ts";
import { countWords } from "../core/words.ts";
import { ours, type World } from "../orders/world.ts";
import { boatAlongside, boatName } from "../orders/boats.ts";
import { councilAskLines, councilLines } from "../present/raid-words.ts";
import { spoken } from "../present/speaker.ts";
import { clockTime } from "../present/text.ts";

/** "Storm the battery": the council opened, or why it cannot be. */
export function stormAnswer(world: World, order: { battery?: string; work?: "spike" | "destroy"; place?: string; royalists?: RoyalistsSaid }): string[] {
  const r = openCouncil(world, { ...(order.battery ? { battery: order.battery } : {}), ...(order.work ? { work: order.work } : {}), ...(order.place ? { place: order.place } : {}), ...(order.royalists !== undefined ? { royalists: order.royalists } : {}) });
  if (r.ok) return order.royalists === undefined ? councilLines(world) : [...tooMany(world, order.royalists), ...councilLines(world)];
  if (r.why === "no battery") return ["There's no battery here to take, sir."];
  if (r.why === "raid on") return ["We've a party on that errand already, sir."];
  return ["There's nowhere to put a party ashore for it, sir."];
}

/** More of the royalists asked for than there are. */
function tooMany(world: World, said: RoyalistsSaid): string[] {
  const aboard = world.raidGround?.royalists ?? 0;
  if (!aboard) return said === 0 ? [] : [spoken("first-lieutenant", "We've no royalists aboard, sir.")];
  if (typeof said === "number" && said > MOST_ROYALISTS && aboard > MOST_ROYALISTS) return [spoken("first-lieutenant", `${countWords(MOST_ROYALISTS).replace(/^./, (c) => c.toUpperCase())} of them is the most I can use, sir: they fill the boats, with ${countWords(OURS_WITH_THEM)} of ours.`)];
  return typeof said === "number" && said > aboard ? [spoken("first-lieutenant", `There are but ${countWords(aboard)} of them fit to go, sir.`)] : [];
}

/** "Recall the party". */
export function withdrawAnswer(world: World): string[] {
  const r = world.raid;
  if (!r || r.stage === "over") return ["We've no party ashore, sir."];
  if (r.stage === "boats") return recallRaid(world) ? ["Aye aye, sir: the boat's recalled. They'll come back aboard."] : ["They're coming back already, sir."];
  if (!recallRaid(world)) return ["They're coming down already, sir."];
  return ["Aye aye, sir: the recall. They'll fall back to the boat."];
}

const CARRY_ON = /^(?:carry on|make it so|send them|very good|aye|yes|go|proceed|so be it)$/;
const BELAY = /^(?:belay(?: that| it)?|0|no|never mind|cancel|give it up)$/;

const GUN = "(?:(?:12 (?:pounder|pdr) )?carronade|launch's (?:carronade|gun))", INTO = "(?: (?:in|into|in to|on|aboard)(?: bows? of)? launch(?:'s)?(?: bows?)?)?";
const GUN_STAYS = new RegExp(`^(?:(?:go |we'll go |i'll go )?without ${GUN}|no ${GUN}|(?:leave|keep) ${GUN}(?: (?:aboard|behind|here|in ship|out|out of launch|on board))?|(?:take|get) ${GUN} out(?: of launch)?)$`);
const GUN_GOES = new RegExp(`^(?:(?:put|ship|mount|fit|take|bring|send|use|have|with|we'll have|i'll have|let us have)(?: in| up)? ${GUN}${INTO}(?: (?:shipped|mounted|in|too|as well))?|${GUN}(?: (?:goes|too))?)$`);
/** The launch's carronade to go, or to stay, said across the table (T292); null where the words are not of it. */
export const carronadeAtCouncil = (said: string): boolean | null => (GUN_STAYS.test(said) ? false : GUN_GOES.test(said) ? true : null);

/** What the council waits for, and the lines that answer it, as an alert (T145): its plan, or the thing in it that is being changed; null when none sits. */
export function councilOpen(world: World): { text: string; answers: string[] } | null {
  const c = world.council;
  if (!c) return null;
  const [said] = c.asking ? councilAskLines(world, c.asking) : councilLines(world), number = (_: unknown, i: number) => String(i + 1);
  return {
    text: said!.replace(/^First lieutenant: /, "").split("\n").map((l) => l.trim()).join("\n"),
    answers: c.asking ? councilOptions(world, c.asking).map(number) : ["carry on", ...councilItems(world).map(number), "belay"],
  };
}

/** A line typed while the council is open. */
export function councilAnswer(world: World, text: string): string[] {
  const said = text.toLowerCase().replace(/[.!,]+$/g, "").replace(/^mr [a-z]+, /, "").trim();
  if (BELAY.test(said)) { belayCouncil(world); return [spoken("first-lieutenant", "Very good, sir. We'll leave the battery be.")]; }
  if (CARRY_ON.test(said)) {
    const { at, royalists } = world.council!.plan;
    const r = carryOn(world);
    if (r.waiting) {
      // A boat on her way into the water (hoisted out, not yet afloat), or none at all.
      const coming = boatAlongside(world);
      if (r.out) return [spoken("first-lieutenant", `Aye aye, sir. I'll have the ${boatName(ours(world).cls, r.out)} out, and they'll go down into her as soon as she's alongside.`)];
      return [spoken("first-lieutenant", coming
        ? `Aye aye, sir. They'll go down into the ${boatName(ours(world).cls, coming)} as soon as she's in the water.`
        : "Aye aye, sir. They'll go down into the boat as soon as a boat is alongside: there's none on the boat rope now.")];
    }
    return [spoken("first-lieutenant", at !== undefined && at > world.t ? `Aye aye, sir. They'll go in after dark, at about ${clockTime(at)}.` : royalists ? `Aye aye, sir. The party's going down into the boats. ${world.raidGround?.unled ? "The Bretons asked for the first of them, and they have it" : "M. de Kergoat asked for a place in the first of them, and he has it"}.` : "Aye aye, sir. The party's going down into the boat.")];
  }
  // How many of the royalists, in plain words; and a number too great to be one of the choices, when it is they who are asked about.
  if (world.raidGround?.royalists) {
    const plain = normalise(text).text.replace(/\bthe /g, ""), asked = world.council!.asking === "royalists" && /^\d+$/.test(plain) && Number(plain) > councilOptions(world, "royalists").length ? Number(plain) : royalistsAtCouncil(plain);
    if (asked !== null) { royalistsGo(world, asked); return [...tooMany(world, asked), ...councilLines(world)]; }
  }
  // The launch's carronade, in plain words; not when she is stove, and it is no part of the plan.
  if (councilItems(world).includes("carronade")) {
    const gun = carronadeAtCouncil(normalise(text).text.replace(/\bthe /g, ""));
    if (gun !== null) { gunGoes(world, gun); return councilLines(world); }
  }
  const n = /^\d+$/.test(said) ? Number(said) : NaN;
  if (!Number.isNaN(n)) {
    const r = councilPick(world, n);
    if ("asking" in r) return councilAskLines(world, r.asking);
    if ("set" in r) return councilLines(world);
    return [spoken("first-lieutenant", "Beg pardon, sir: a number from the list.")];
  }
  return [spoken("first-lieutenant", "Beg pardon, sir: a number to change the plan, \"carry on\" to send them, or \"belay\".")];
}
