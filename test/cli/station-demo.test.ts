/**
 * Keeping station on the hoy, played through the REPL as a player would type it
 * (docs/design/keeping-station.md, "Demo script"): chase her to two cables; keep station on her lee
 * beam; match her speed while the captain steers; close at half a knot, lay her aboard, grapple
 * and board her; cast off and open the distance at a knot to three cables.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { bearingTo } from "../../src/core/relative.ts";
import { norm180 } from "../../src/core/angles.ts";
import { ours } from "../../src/orders/world.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 60) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("keeping station on the hoy, played through the REPL", () => {
  it("chase her, keep station on her beam, match her speed, close and lay her aboard, then open the distance", () => {
    const s = createSession(SCENARIOS.hoy!.create(1));
    const w = s.clock.world, ex = w.exercise!;
    if (ex.kind !== "board") throw new Error("a boarding");
    const hoy = () => w.objects.find((o) => o.id === "hoy")!;
    const range = () => Math.hypot(hoy().x - ours(w).ship.x, hoy().y - ours(w).ship.y);
    const log: string[] = [];

    say(s, "beat to quarters", log);
    say(s, "make sail topsails", log);
    say(s, "sail the course", log);
    until(s, "next 5", () => ex.progress.started, log);
    until(s, "next 2", () => has(log, /slipped|slips/i), log, 10);

    // 1. Chase her until two cables off: he judges her, closes, and says so.
    let from = log.length;
    expect(say(s, "chase the hoy until two cables off", log).join("\n")).toMatch(/Close the hoy to 2 cables, aye aye, sir\./);
    until(s, "next 5", () => has(log, /Closed to two cables of the hoy, sir\./, from), log);
    expect(has(log, /I make the hoy .* knots, sir, steering|making next to no way/, from)).toBe(true);
    expect(range()).toBeGreaterThan(300);
    expect(range()).toBeLessThan(450);

    // 2. Keep station on her lee beam, half a cable off: he moves up, spilling, and reports on station.
    from = log.length;
    say(s, "keep station on her lee beam, half a cable off", log);
    until(s, "next 5", () => has(log, /On station, sir: half a cable on the hoy's (larboard|starboard) beam\./, from), log);
    expect(has(log, /On station, sir/, from)).toBe(true);
    expect(range()).toBeLessThan(140);

    // 3. Match her speed: the helm is the captain's; she holds her bearing as he steers her course.
    expect(say(s, "match her speed", log).join("\n")).toMatch(/Match the hoy's speed, aye aye, sir\./);
    say(s, `steer ${Math.round(hoy().heading)}`, log);
    const bearing = () => norm180(bearingTo(ours(w).ship, hoy()) - hoy().heading);
    const b0 = bearing();
    say(s, "wait 5", log);
    expect(Math.abs(norm180(bearing() - b0))).toBeLessThan(25);
    expect(range()).toBeLessThan(250);

    // 4. Close on her at half a knot, then lay her aboard, grapple her and board her.
    from = log.length;
    say(s, "close on her at half a knot until a quarter cable off", log);
    until(s, "next 5", () => has(log, /Closed to a quarter of a cable of the hoy, sir\./, from), log);
    expect(has(log, /Closed to a quarter of a cable/, from)).toBe(true);
    from = log.length;
    say(s, "lay her aboard", log);
    until(s, "next 5", () => has(log, /Alongside, sir/, from), log);
    say(s, "grapple her", log);
    until(s, "next 1", () => ex.progress.fast, log);
    say(s, "boarders away", log);
    until(s, "next 1", () => ex.progress.finished, log);
    expect(ex.progress.taken).toBe(true);

    // 5. Cast off, and open the distance at a knot to three cables.
    say(s, "cast off", log);
    from = log.length;
    expect(say(s, "separate from the hoy at 1 knot until 3 cables off", log).join("\n")).toMatch(/Open from the hoy at 1 knot to 3 cables, aye aye, sir\./);
    until(s, "next 5", () => has(log, /Three cables off the hoy, sir\./, from), log);
    expect(has(log, /Three cables off the hoy, sir\./, from)).toBe(true);
    expect(range()).toBeGreaterThan(450);
  }, 180_000);
});
