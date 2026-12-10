/**
 * What the ship knows, through the REPL on the thick-weather level (the-captains-view.md, CV4):
 * a buoy lost in the fog and found again, the masthead's hail, the `marks` lines, and orders about
 * a thing out of sight.
 */
import { describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
/** Wait a few minutes at a time until a line matching `re` has been said. */
const waitFor = (s: Session, re: RegExp, log: string[], limit = 30) => {
  for (let i = 0; i < limit && !log.some((l) => re.test(l)); i++) say(s, "wait 5", log);
  expect(log.some((l) => re.test(l)), log.join("\n")).toBe(true);
};

describe("what the ship knows, on the thick-weather level", () => {
  it("loses No. 1 in the fog, hails the strange sail from the masthead, and says where a lost sail was", () => {
    const s = createSession(thickWeather(1));
    const log: string[] = [];
    // No. 1 is in sight on the larboard bow; the brig is beyond everyone's sight.
    const opening = say(s, "marks", log).join("\n");
    expect(opening).toMatch(/No\. 1 buoy .*larboard bow/);
    expect(opening).not.toMatch(/Sylphe|sail/i);
    // The fog bank drifts across: No. 1 is lost in it, and the marks say when and where it was.
    waitFor(s, /Officer of the watch: We have lost No\. 1 buoy in the fog, sir\./, log);
    expect(say(s, "marks", log).join("\n")).toMatch(/No\. 1 buoy: lost in the fog .*, last seen [NESW]/);
    waitFor(s, /No\. 1 buoy again, sir/, log);
    // The masthead hails a sail the deck cannot see.
    waitFor(s, /Lookout: Sail ho! /, log);
    const reported = say(s, "marks", log).join("\n");
    expect(reported).toMatch(/The strange sail: reported from the masthead/);
    expect(reported).not.toMatch(/Sylphe/);
    // Her name is not known aboard: an order by it is not carried out.
    expect(say(s, "make for the Sylphe", log).join("\n")).not.toMatch(/Aye/);
    // Lost in the second bank: an order about her is answered with where she was last seen.
    waitFor(s, /We have lost the strange sail in the fog, sir\./, log, 20);
    const order = say(s, "make for the strange sail", log).join("\n");
    expect(order, log.join("\n")).toMatch(/The strange sail was last seen [NESW].* ago, sir\. I cannot work on her till she is in sight again\./);
  });
});
