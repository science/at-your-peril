/**
 * Playtest (2026-12-11, game 5 and the probe game): "put ten men on the pumps" with eight there added eight
 * more; "send the waisters to the pumps" at eight said no more could get at the handles, and the next order
 * added eight; "secure the pumps" sent the men back to their quarters when she was not at quarters. A number
 * of men is the number at the pumps in all; full is not most; and the men go back to what they were doing.
 */
import { describe, expect, it } from "vitest";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { fullPumpCrew, manPumps, menAtPumps, mostPumpCrew, pumpsWords, stopPumpsWords } from "../../src/orders/water.ts";
import { ours, type World } from "../../src/orders/world.ts";

function atQuarters(): World {
  const w = createFirstCommand(1);
  beatToQuarters(w);
  ours(w).quarters!.readyAt = w.t;
  return w;
}

describe("the pumps: how many men", () => {
  it("ten men on the pumps, eight there already: two more, ten in all", () => {
    const w = atQuarters(), us = ours(w);
    manPumps(w, us);
    expect(menAtPumps(us)).toBe(fullPumpCrew(us.cls));
    const r = manPumps(w, us, 10);
    expect(menAtPumps(us)).toBe(10);
    expect(r).toMatchObject({ ok: true, men: 2 });
  });

  // T147, 11 (the agent's UAT of 2026-12-20, game a; the coordinator's default, for the user to overrule): after "More
  // can get at the handles, if you name how many", a number no more than are there means that many more.
  it("a number no more than are there: that many more, and he says the total", () => {
    const w = atQuarters(), us = ours(w);
    manPumps(w, us);
    const r = manPumps(w, us, 4, "trimmers");
    expect(menAtPumps(us)).toBe(fullPumpCrew(us.cls) + 4);
    expect(pumpsWords(r)).toBe("Four more men to the pumps, aye aye, sir, from the sail trimmers: twelve in all. She'll be slower in stays and at the braces.");
  });

  it("a number above those there is the number in all, and he says the total", () => {
    const w = atQuarters(), us = ours(w);
    manPumps(w, us);
    expect(pumpsWords(manPumps(w, us, 16, "trimmers"))).toBe("Eight more men to the pumps, aye aye, sir, from the sail trimmers: sixteen in all. She'll be slower in stays and at the braces.");
  });

  it("none there yet: no 'more' and no total", () => {
    const w = atQuarters(), us = ours(w);
    expect(pumpsWords(manPumps(w, us, 8, "trimmers"))).toBe("Eight men to the pumps, aye aye, sir, from the sail trimmers. She'll be slower in stays and at the braces.");
  });

  it("at full crews, more men may still be sent: he says so; at the most, nobody more can get at the handles", () => {
    const w = atQuarters(), us = ours(w);
    manPumps(w, us);
    expect(pumpsWords(manPumps(w, us))).toBe("The pumps have their full crews, sir: eight men. More can get at the handles, if you name how many.");
    manPumps(w, us, mostPumpCrew(us.cls));
    expect(pumpsWords(manPumps(w, us, 30))).toBe("The pumps are fully manned, sir: no more men can get at the handles.");
  });

  it("secured, not at quarters: the men go back to their work, not to quarters", () => {
    expect(stopPumpsWords(8, false)).toBe("Secure the pumps, aye aye, sir: the men back to their work.");
    expect(stopPumpsWords(8, true)).toBe("Secure the pumps, aye aye, sir: the men back to their quarters.");
  });
});
