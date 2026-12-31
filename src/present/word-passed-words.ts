/**
 * The answer to an order for what is done already: the surgeon told to be ready, by what is true then, and the boat's officer to wait for Mademoiselle Corlay's hand (he keeps
 * the others in the boat till she shows it: `ServiceReport`, text.ts). Nothing is changed by either. Speech by docs/references/period-language.md.
 */
import { countWords } from "../core/words.ts";
import { boatOfficerOf } from "../orders/boat-officer.ts";
import { boatOfficerName, shoreBoat } from "../orders/boats.ts";
import { soldiersGone, soldiersOf } from "../orders/ferry.ts";
import { hurtLeft } from "../orders/hurt-first.ts";
import { onErrand } from "../orders/landing.ts";
import { friendsGone } from "../orders/lanterns.ts";
import { clearedForAction } from "../orders/quarters.ts";
import { ours, type World } from "../orders/world.ts";
import { partyAnswer } from "./service-answers.ts";
import { spoken } from "./speaker.ts";

/** "Tell the surgeon to get ready". */
export function surgeonTold(world: World): string {
  if (world.wounded) return spoken("surgeon", "I'm at my work already, sir, and you are part of it. You must lie still.");
  const me = ours(world), named = world.people?.find((p) => p.role === "surgeon")?.short, he = named ?? "The surgeon", him = named ?? "the surgeon";
  const say = (line: string) => spoken("first-lieutenant", line);
  // The hurt of the pilot's beach, once their officer has told of them.
  const have = soldiersOf(world)?.ferried?.hurtAboard ?? 0, come = soldiersGone(world) ? 0 : hurtLeft(world);
  if (have) return say(`${he} is at work already, sir, with ${countWords(have)} of the hurt aboard. ${come ? `I'll tell him to look for ${countWords(come)} more.` : "I'll tell him that you asked."}`);
  if (come) return say(`I'll have ${him} told, sir: there are ${countWords(come)} hurt to come to him, and he'll make ready for them below.`);
  const wounded = world.damage === "real" && (me.rulings?.wounded ?? 0) > 0;
  if (me.quarters) {
    if (!clearedForAction(world, me)) return say(`${he} is told, sir. At quarters his place is below, and he's going down to the cockpit now.`);
    return say(wounded ? `${he} is in the cockpit, sir, and has wounded under his hands already.` : `${he} is told, sir. He's in the cockpit with his mates, and ready.`);
  }
  if (wounded) return say(`${he} is told, sir. He has our wounded under his hands already.`);
  return say(`${he} shall be told, sir, and will lay out his instruments below. I'll call nobody else to quarters for it. (beat to quarters)`);
}

/** "Tell him to wait for Mademoiselle Corlay's hand". */
export function herHand(world: World): string {
  const say = (line: string) => spoken("first-lieutenant", line), sv = world.service;
  const four = world.shoreParties?.find((p) => p.kind === "passengers" && p.names?.includes("the young woman")), light = four && (world.lanterns ?? []).find((l) => l.party === four.id);
  // None to be landed, or no more tonight: where they are is all there is to tell.
  if (!sv || !four || !light || sv.how === "take-off" || sv.goldLost) return say(partyAnswer(world));
  const away = onErrand(world, "land") || four.where === "boat", boat = world.ships.find((v) => boatOfficerOf(v)?.landing)?.id ?? shoreBoat(world), he = boatOfficerName(ours(world).cls, boat);
  if (away) return say(`${he} has his orders for that already, sir: she goes up the sand by herself, and he keeps the others in the boat till she shows him her hand. He can have no word of ours now, unless it's to come back. (recall the cutter)`);
  if (four.where === "ashore") return say(four.met === true ? "He did, sir: she went up the sand by herself, and he kept the others in the boat till she showed him her hand." : four.met === false ? "There was nobody on the beach to meet them, sir, and so he had no hand to wait for. They all went up together." : partyAnswer(world));
  if (sv.ended || friendsGone(world)) return say(partyAnswer(world));
  const does = `${he} will do that, sir. She goes up the sand by herself to find their friends, and he keeps the others in the boat till she shows him her hand.`;
  if (light.answered !== undefined) return say(does);
  const seen = light.watch?.reported !== undefined;
  return say(`${does} But their friends don't look for the boat till we've answered their light, and if there's nobody there he has no hand to wait for. ${seen ? "(answer with one light)" : "(wait for the light)"}`);
}
