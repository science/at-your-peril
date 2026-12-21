/**
 * The first command's French known by name from the start, as they were before T144 (strangers-as-they-close.md):
 * for the tests of other matters (signals, boats, prizes, the guns), which name the French ships in their orders and
 * are not about making them out. The demo and strategy scripts, and test/orders/strangers.test.ts, play them as
 * strangers.
 */
import type { Session } from "../../src/cli/session.ts";
import { ours, type World } from "../../src/orders/world.ts";

/** Her names known: the briefing dropped, and any sail already in the book known by name. */
export function knowTheFrenchIn<W extends World>(w: W): W {
  const book = ours(w).known;
  for (const id of w.briefing?.strangers ?? []) {
    const k = book?.list[id];
    if (k) { k.named = true; delete k.supposed; }
  }
  delete w.briefing;
  return w;
}

export function knowTheFrench(s: Session): Session {
  knowTheFrenchIn(s.clock.world);
  return s;
}

/** A level started (startLevel's result), the French known by name in it. */
export function knownLevel<R>(r: R): R {
  if (r && typeof r === "object" && "session" in r) knowTheFrench((r as { session: Session }).session);
  return r;
}
