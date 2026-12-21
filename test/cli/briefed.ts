/**
 * The first command's French known by name from the start, as they were before T144 (strangers-as-they-close.md):
 * for the tests of other matters (the ruse's alarm, the warning shot, possession), which name the French ships in
 * their orders and are not about making them out. The demo and strategy scripts play them as strangers.
 */
import type { Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

export function knowTheFrench(s: Session): Session {
  const w = s.clock.world, book = ours(w).known;
  for (const id of w.briefing?.strangers ?? []) {
    const k = book?.list[id];
    if (k) { k.named = true; delete k.supposed; }
  }
  delete w.briefing;
  return s;
}
