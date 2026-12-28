/**
 * How each man takes what came of the council (docs/design/the-council.md, C5 and Decided 3; T227). To hear a man and do otherwise costs nothing. When a thing has been tried, he who was trusted and proved right
 * grows; he who spoke against it, was not heeded and is proved right, remembers it; and he who was wrong is not punished for it, but he knows it. Through the career's own log and regard.
 */
import type { Career } from "./career.ts";
import { happened, moveRegard, tell } from "./career-log.ts";
import { judged } from "./council-plans.ts";
import type { Week } from "./week.ts";

const SERVICE = "a-particular-service";

/** What has come of the days since this was last asked, written into the career; and into the week, that they have been judged. A man moves once each way in a week at most. */
export function counselJudged(c: Career, week: Week): void {
  for (const j of judged(week)) {
    // The royalists' officer is a guest in the ship, and is not among those whom the career knows.
    if (j.who.seat === "royalist") continue;
    const who = j.who.role ?? "renouf", moves = j.right ? (j.heeded ? 1 : -1) : 0;
    const before = c.log.events.some((e) => e.when === SERVICE && e.kind === "counsel" && e.who?.includes(who) && e.facts?.right === true && e.facts.heeded === j.heeded);
    const id = happened(c, { when: SERVICE, kind: "counsel", who: [who], facts: { heeded: j.heeded, right: j.right, day: j.day, aim: j.aim.kind, ...("district" in j.aim ? { place: j.aim.district } : {}), outcome: j.outcome } });
    if (moves && !before) moveRegard(c, who, moves, id, "saw"); else tell(c, id, who, "saw");
  }
}
