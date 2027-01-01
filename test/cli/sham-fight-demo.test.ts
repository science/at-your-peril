/**
 * The sham fight, played through the REPL as a player would type it (docs/design/gunnery.md, demo
 * script; D11): the Port Admiral's orders and the second lieutenant's rumour; beat to quarters; cross
 * the start, and the Circe fills and comes on; keep station on her beam, and the master lets her come up astern of us; run out; "Starboard guns bear,
 * sir", and fire as they bear; the umpires' reports both ways; the master's word when she would rake us, answered
 * yes the once that he asks, and after that "turn away from the fire" when he says she rakes us; she is ruled beaten and strikes; the master's remark against
 * par; beat the retreat and every ruling is lifted.
 */
import { describe, expect, it } from "vitest";
import { SCENARIOS } from "../../src/cli/scenarios.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { trialOpening } from "../../src/exercise/orders.ts";
import { captainOf } from "../../src/orders/captain.ts";
import { clearedForAction } from "../../src/orders/quarters.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
const until = (s: Session, cmd: string, done: () => boolean, log: string[], limit = 60) => {
  for (let i = 0; i < limit && !done(); i++) say(s, cmd, log);
};
const has = (log: string[], re: RegExp, from = 0) => log.slice(from).some((l) => re.test(l));

describe("the sham fight, played through the REPL", () => {
  it("the orders and the rumour, quarters, the start, the fight with the umpires' reports, her colours, and the retreat", () => {
    // Seed 1: of seeds 1 to 12, four played every step below before the spanker boom was hauled amidships in
    // stays (1, 4, 7, 9) and three after (1, 7, 9); seed 4 lost the Circe trying to rake us. With the imperfect
    // captain (2026-12-18), the Circe judging the range by eye and slow to act, the fight is accomplished at eight
    // seeds of the twelve, against seven just before.
    // Seed 8 since the master asks of her rake once (T261, 2026-12-28): of seeds 1 to 9 this script wins six inside the hour, against seven
    // when he asked each time. Seed 1 took 55 minutes and takes 64; seed 8 takes 43 either way, and has both the question and the order.
    // Seed 11 since the master lets her come up astern (let-her-up.ts, 2027-01-01): at seed 8 she then lay across our stern or bow the once that he asks of it, and never again. Here she
    // comes up astern, and there are both the question and the order, in 49 minutes. Of seeds 1 to 24 this script wins every one, against twenty-two without it.
    const s = createSession(SCENARIOS["sham-fight"]!.create(11));
    const w = s.clock.world, ex = w.exercise!, circe = w.ships[1]!;
    if (ex.kind !== "engage") throw new Error("a sham fight");
    const log: string[] = [];

    // 1. The orders: blank powder, the umpires, the half cable (par, the master and first lieutenant's own fight, is never shown). The rumour.
    expect(say(s, "orders", log).join("\n")).toMatch(/sham fight with blank powder[\s\S]*1789[\s\S]*Circe[\s\S]*umpire[\s\S]*fill and come on as you cross the start[\s\S]*half a cable/);
    expect(say(s, "course", log).join("\n")).toMatch(/engage the Circe until the umpires rule her beaten/);
    expect(trialOpening(w).join(" ")).toMatch(/second lieutenant[\s\S]*lubbers/);

    // 2. Beat to quarters; across the start, she fills and comes on.
    expect(say(s, "beat to quarters", log).join("\n")).toMatch(/cleared for action in six minutes/);
    until(s, "next 1", () => ex.progress.started, log, 20);
    expect(has(log, /across the line, sir/)).toBe(true);
    expect(captainOf(circe)!.fighting).toBe(true);
    expect(has(log, /nothing to engage/)).toBe(false); // the Circe is what she is at quarters for

    // 3. Keep station on her beam, two cables off; once cleared, run out; the lieutenant of
    // the main deck reports that she bears (D10), and the captain orders fire as they bear.
    expect(say(s, "keep station on her beam, two cables off", log).join("\n")).toMatch(/aye aye, sir/i);
    until(s, "next 1", () => clearedForAction(w), log, 20);
    expect(say(s, "run out your guns", log).join("\n")).toMatch(/aye aye/i);
    const ranOut = log.length;
    until(s, "next 1", () => has(log, /guns bear, sir/, ranOut), log, 70);
    expect(has(log, /^(\[[\d:]+\] )?Lieutenant of the main deck: (Starboard|Larboard) guns bear, sir\.$/, ranOut)).toBe(true);
    expect(say(s, "fire as they bear", log).join("\n")).toMatch(/aye aye/i);

    // 4. The fight: our umpire's view of our fire on her, and her umpire's rulings on us through ours.
    // When she is about to rake us, or rakes us, the master asks to turn our broadside to her: yes. He asks once while we keep station on
    // her (T261); after that he says it, and the captain who wants the turn orders it.
    for (let i = 0; i < 200 && !(ex.result !== null || ex.progress.finished); i++) {
      const said = say(s, "next 1", log);
      if (said.some((l) => /rak(e|ing) us.*(?:Shall we alter course|just say so)/.test(l))) say(s, "yes", log);
      else if (said.some((l) => /Master: The Circe .*rak(e|ing) us/.test(l))) say(s, "turn away from the fire", log);
    }
    expect(log.filter((l) => /Master: She's coming up astern of us, sir\./.test(l))).toHaveLength(1);
    expect(has(log, /^> yes$/)).toBe(true); // she tried to rake us (captain-by-the-labels.md)
    expect(has(log, /^> turn away from the fire$/)).toBe(true); // and again, when he only says it
    expect(has(log, /Umpire: I make it \w+ shot through the Circe's side/)).toBe(true);
    expect(has(log, /Umpire: .*of our people ruled out of action, sir, marked with red lead/)).toBe(true);

    // 5. She is ruled beaten and strikes: the master's remark on the time, the losses and the powder, against par.
    expect(has(log, /The umpires rule the Circe beaten, sir\. She has hauled down her colours: cease firing!/)).toBe(true);
    expect(has(log, /The Circe has struck, sir: [\w ]+ from the start.*of our people.*ruled out of action, against [\w-]+ of hers; we fired \d+ rounds of blank\./)).toBe(true);

    expect(say(s, "course", log).join("\n")).toMatch(/result: accomplished, (satisfactory|creditable|highly creditable)/);

    // 6. Beat the retreat: every ruling lifted, aboard both ships.
    expect(say(s, "beat the retreat", log).join("\n")).toMatch(/aye aye/i);
    expect(w.ships[0]!.rulings).toBeUndefined();
    expect(circe.rulings).toBeUndefined();
  }, 300_000);
});
