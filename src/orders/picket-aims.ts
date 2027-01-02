/** The aim of the moment with the corvette that ran ahead of her fleet (docs/design/level-3-the-fight.md). */
import { compassWords } from "../core/angles.ts";
import { boatOfficerOf } from "./boat-officer.ts";
import type { LevelStep } from "./level-orders.ts";
import { knownOf, spokenName } from "./known.ts";
import { friendName, frigateUpon } from "./picket-friend.ts";
import { prizeCourse } from "./picket-watch.ts";
import { prizeDuty } from "./prizes.ts";
import { hoistsOf } from "./signals.ts";
import { ours, type World } from "./world.ts";

/** Less way than this on us (m/s), and we are not going anywhere: a knot and a half. */
const LYING = 0.77;
/**
 * What is to be done about her once she has struck, one thing after another (an independent play, 2027-01-01: the aim was to put his people into her, and sixty of them were there already):
 * `through`, our people are in her and making her ours; `boat`, a boat is going to do it; `unmanned`, nobody is; then she is ours, and is to be signalled; we are to get under way; and both are `going`.
 */
export type PrizeStage = "through" | "boat" | "unmanned" | "signal" | "make-sail" | "going";
export function prizeStage(world: World): PrizeStage | null {
  const p = world.picket, me = ours(world), her = p && world.ships.find((v) => v.id === p.her), state = p && world.convoy?.vessels.find((x) => x.id === p.her)?.state;
  if (!p || !her || p.watch?.over) return null;
  if (state === "struck") {
    if (p.watch?.possess !== undefined) return "through";
    return me.boats.sendTo?.vessel === her.id || world.ships.some((v) => { const o = boatOfficerOf(v); return o?.duty === "possessing" && o.prize === her.id; }) ? "boat" : "unmanned";
  }
  if (state !== "taken") return null;
  if (prizeDuty(her).kind === "standing" && !hoistsOf(me).some((h) => h.kind === "prize" && h.down === undefined && h.to?.includes(her.id))) return "signal";
  return me.ship.u < LYING ? "make-sail" : "going";
}
/** The frigate, while she is to be seen and has not given us up. */
export function frigateInSight(world: World) {
  const p = world.picket, v = p && world.ships.find((x) => x.id === p.frigate), k = v && knownOf(ours(world), v.id);
  return v && k && (k.deck || k.masthead) && p.friend.mood !== "back" ? v : null;
}

function prizeAim(world: World, stage: PrizeStage, name: string): LevelStep {
  const course = compassWords(prizeCourse(world));
  switch (stage) {
    case "through": return { aim: `Stay by ${name}. Your people are going through her, and she will be yours in a few minutes.` };
    case "boat": return { aim: `Stay by ${name} until the boat has put your people into her.` };
    // No captain is told to put a boat's crew into her under the frigate's guns: what Mr Ashby says that there is to choose between, when he is asked (picket-words.ts).
    case "unmanned": if (frigateUpon(world)) return { aim: `${name.charAt(0).toUpperCase()}${name.slice(1)} has struck, and nobody of yours is in her. Fight ${friendName(world) ?? "the frigate"}, or get clear of her.` };
      return { aim: `Send a boat to take possession of ${name}, or lay her aboard.` };
    case "signal": return { aim: `Get away with ${name}: signal her to follow you, and stand to the ${course}.`, same: "away with her" };
    case "make-sail": return { aim: `Get under way, to the ${course}. ${name.charAt(0).toUpperCase()}${name.slice(1)} will follow you.`, same: "under way with her" };
    case "going": return { aim: frigateInSight(world) && friendName(world) ? `Hold on with ${name} until ${friendName(world)} is out of sight.` : `Hold on with ${name} until you are sure that nothing is after you.` };
  }
}

export function picketStep(world: World): LevelStep | null {
  const p = world.picket;
  if (!p) return null;
  const w = p.watch, said = spokenName(world, p.her) ?? "the strange sail", name = /^(the|a) /i.test(said) ? said : `the ${said}`;
  if (w?.over) return { aim: w.over.how === "away" ? "She is taken, and you are away with her." : w.over.how === "taken" ? "The ship is lost." : `${name.charAt(0).toUpperCase()}${name.slice(1)} is gone.` };
  const stage = prizeStage(world);
  if (stage) return prizeAim(world, stage, name);
  if (p.action !== undefined) return { aim: `Take ${name}: beat her with the guns, or lay her aboard.` };
  return knownOf(ours(world), p.her) ? { aim: `Stop ${name}, or let her by.` } : { aim: "See what the daylight shows you." };
}
