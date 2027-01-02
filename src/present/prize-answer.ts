/**
 * What Mr Ashby says is to be done with the corvette once she has struck, each time with an order that does it (docs/design/level-3-the-fight.md; an independent play, 2027-01-01);
 * and what he says to an order to make for Plymouth, which is in the captain's orders, while the morning is not over.
 */
import { compassWords, norm360 } from "../core/angles.ts";
import { toLatLon } from "../core/geo.ts";
import { rangeTo, relativeBearing } from "../core/relative.ts";
import { NAUTICAL_MILE } from "../core/units.ts";
import { numberWords } from "../core/words.ts";
import { between, portOf } from "../exercise/news-road.ts";
import { knownOf } from "../orders/known.ts";
import { frigateInSight, prizeStage } from "../orders/picket-aims.ts";
import { friendName } from "../orders/picket-friend.ts";
import { minutesOff, prizeCourse } from "../orders/picket-watch.ts";
import { ours, type World } from "../orders/world.ts";
import { picketAdvice, picketWords } from "./picket-words.ts";
import { orderName } from "./sortie-words.ts";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Null unless she has struck. */
export function prizeAnswer(world: World): string | null {
  const stage = prizeStage(world);
  if (!stage) return null;
  const her = orderName(world, world.picket!.her), me = ours(world), course = compassWords(prizeCourse(world));
  switch (stage) {
    case "boat": return `There's a boat going to her, sir. We've only to lie by till our people are in her. (next)`;
    case "make-sail": return `${cap(her)} will follow us, sir, and we've no way on. (steer ${course}; make all sail)`;
    case "going": {
      const f = friendName(world) ? frigateInSight(world) : null;
      // How far off, and when she would be up, as the master has it; and nothing advised upon it.
      if (f) return `${picketWords({ what: "friend-up", rel: relativeBearing(me.ship, f.ship), nm: rangeTo(me.ship, f.ship) / NAUTICAL_MILE, mins: minutesOff(world, f) }, world)} ${cap(her)} has her signal, and is coming with us. (next)`;
      return `${cap(her)} has her signal, sir, and is coming with us, and there's nothing in sight after us. I'd hold on till we're sure of it. (next)`;
    }
    default: return picketAdvice(world);
  }
}

/** "Make for Plymouth", before the morning is over: how far it is, and that it is for the chart; what is to be done with first; and the course that is as near to it as she can lie and be clear. */
export function homeAnswer(world: World): string {
  const p = world.picket!, miles = Math.round(between(toLatLon(world.origin, ours(world).ship), portOf("plymouth")).miles / 10) * 10, far = `Plymouth's ${miles >= 100 ? `a hundred${miles > 100 ? ` and ${numberWords(miles - 100)}` : ""}` : numberWords(miles)} miles off, sir, and we'll lay it off on the chart`, stage = prizeStage(world);
  if (stage) return `${far} when we're clear of this. ${prizeAnswer(world)!.replace(/, sir(?=[,:. ])/, "")}`;
  if (!knownOf(ours(world), p.her)) return `${far} when there's light enough to see what we have about us. (next)`;
  const course = compassWords(norm360(prizeCourse(world)));
  return `${far} when we're clear of ${friendName(world) && frigateInSight(world) ? "the two of them" : orderName(world, p.her)}. If you mean to leave her alone, ${course} is as near to it as I'd go. (steer ${course}; make all sail)`;
}
