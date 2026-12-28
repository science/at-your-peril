/**
 * A game played by a captain who knows nothing of the sea (T218): he asks "what do I do now?", does what the first
 * lieutenant says in brackets, says yes to his officers, and waits. One player, for the test that each night of
 * mission 2 is won by the officers' own guidance (test/cli/plain-captain.test.ts) and for the golden check, which
 * plays a whole night on the coast this way (golden.ts).
 */
import type { Session } from "../src/cli/session.ts";

/** The order an officer put in brackets at the end of what he said of his own accord, in what was last printed: "That's the cutter, looking for us. (show one light)". */
const offeredIn = (printed: string): string | undefined => printed.split("\n").flatMap((l) => (/^\[\d\d:\d\d\] .*\(([^()]+)\)$/.exec(l)?.[1] ?? "").split(/;| or /)[0]!.trim() || []).filter((x) => !/^(orders|next|\d)/.test(x)).at(-1);

/** Play on until the day is ended, 150 turns are played (or `turns`), or fourteen hours are gone. `say` types a line and gives what was printed. `heeds`: he also gives an order an officer puts in brackets as he speaks (`offeredIn`). */
export function doAsTold(s: Session, say: (line: string) => string, turns = 150, heeds = false): void {
  const w = s.clock.world, t0 = w.t;
  let last = "", printed = "";
  for (let i = 0; i < turns && !s.dayEnded && w.t - t0 < 14 * 3600; i++) {
    const q = w.officers.inquiry;
    if (q) {
      // The one question whose right answer is no: "shall we risk it, or come back tomorrow?".
      say(q.kind === "surf-counsel" ? "come back tomorrow" : "yes");
      if (!s.dayEnded && !w.officers.inquiry) printed = say("next 10");
      continue;
    }
    const offered = heeds ? offeredIn(printed) : undefined;
    if (offered) { printed = ""; say(offered); if (!s.dayEnded && !w.officers.inquiry) printed = say("next 20"); continue; }
    // The raid's plan as his first lieutenant has it.
    if (w.council) { say("carry on"); continue; }
    const told = [...say("what do I do now?").matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split("; then ")[0]!.split(";")[0]!.trim();
    if (told && told !== last && told !== "next") { last = told; say(told); } else last = "";
    if (!s.dayEnded && !w.officers.inquiry) printed = say("next 20");
  }
}
