/**
 * Quarters, played through the REPL (docs/design/quarters.md, Q5): the first lieutenant asks to
 * beat to quarters; the captain steers for the hoy by hand, and the master says nothing of her
 * being close, only of her buoy, which is a danger, and of running aboard of her hard; the master
 * lays her aboard the rest of the way; she is grappled and boarded, cleared for action by then;
 * the first lieutenant asks to beat the retreat.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("quarters, played through the REPL", () => {
  it("the drum, a chase by hand with the master quiet about the hoy, the hard-blow warning, the boarders, and the retreat", () => {
    const s = createSession(SCENARIOS.hoy!.create(1));
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    const log: string[] = [];

    // 1. A minute in, the first lieutenant asks; yes beats to quarters, and names the time to clear for action.
    say(s, "next 2", log);
    expect(has(log, /First lieutenant: We shall be closing the hoy, sir\. Shall I beat to quarters, sir\?/)).toBe(true);
    expect(say(s, "yes", log).join("\n")).toMatch(/Beat to quarters, aye aye, sir! She'll be cleared for action in six minutes\./);
    expect(say(s, "status", log).join("\n")).toMatch(/At quarters, clearing for action: \w+ minutes more\./);

    // 2. Topsails, over the start line: she slips.
    say(s, "make sail topsails", log);
    say(s, "sail the course", log);
    for (let i = 0; i < 30 && !ex.progress.started; i++) say(s, "next 1", log);
    expect(ex.progress.started).toBe(true);

    // 3. The captain steers for her himself, every half minute, until the master warns of a hard blow.
    const chase = log.length, hoy = w.objects.find((o) => o.kind === "hoy")!;
    for (let i = 0; i < 60 && !has(log, /coming up on the hoy too fast/, chase); i++) {
      const sh = ours(w).ship;
      say(s, `steer ${Math.round(((Math.atan2(hoy.x - sh.x, hoy.y - sh.y) * 180) / Math.PI + 360) % 360)}`, log);
      say(s, "wait 0.5", log);
    }
    expect(has(log, /The hoy's buoy is .*, sir\. As she lies/, chase)).toBe(true); // her buoy is a danger still
    expect(has(log, /Master: The hoy is .*, sir\. As she lies/, chase)).toBe(false); // the hoy herself is meant to be close
    expect(has(log, /Master: We're coming up on the hoy too fast, sir\. As she goes, we shall run aboard of her hard\. Shall I shiver the main topsail, sir\?/, chase)).toBe(true);
    expect(say(s, "yes", log).join("\n")).toMatch(/Shiver the main topsail, aye aye, sir\./);

    // 4. The master lays her aboard; grapple; boarders away, cleared for action by now; taken.
    const aboard = log.length;
    say(s, "lay her aboard", log);
    for (let i = 0; i < 40 && !has(log, /Alongside, sir/, aboard); i++) say(s, "next 2", log);
    expect(say(s, "grapple her", log).join("\n")).toMatch(/Grapnels away, sir!/);
    for (let i = 0; i < 20 && !ex.progress.fast; i++) say(s, "next 1", log);
    expect(has(log, /Cleared for action, sir, and the sails wetted\./, chase)).toBe(true);
    expect(say(s, "boarders away", log).join("\n")).toMatch(/Away boarders, aye aye, sir!/);
    for (let i = 0; i < 20 && !ex.progress.finished; i++) say(s, "next 1", log);
    expect(ex.progress.taken).toBe(true);

    // 5. Nothing left to engage: the first lieutenant asks to beat the retreat; yes stands her down.
    const after = log.length;
    for (let i = 0; i < 10 && !has(log, /Shall I beat the retreat/, after); i++) say(s, "next 1", log);
    expect(has(log, /First lieutenant: The hoy is ours, sir\. Shall I beat the retreat, sir\?/, after)).toBe(true);
    expect(say(s, "yes", log).join("\n")).toMatch(/Beat the retreat, aye aye, sir\./);
    expect(say(s, "status", log).join("\n")).not.toMatch(/quarters/);
  }, 120_000);
});
