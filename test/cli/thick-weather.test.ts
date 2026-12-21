/**
 * The captain's view's acceptance test (the-captains-view.md, demo script, steps 2 to 8): the
 * thick-weather level played through the REPL as the deck page plays it, checking the officers'
 * words and the captain's frame the page draws from at each step.
 */
import { describe, expect, it } from "vitest";
import { thickWeather } from "../../src/cli/thick-weather.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { captainFrame } from "../../src/present/captain-frame.ts";

const say = (s: Session, line: string, log: string[]) => {
  const out = execute(s, line);
  log.push(`> ${line}`, ...out);
  return out;
};
/** Wait some minutes at a time until a line matching `re` has been said. */
const waitFor = (s: Session, re: RegExp, log: string[], limit = 40, step = 5) => {
  for (let i = 0; i < limit && !log.some((l) => re.test(l)); i++) say(s, `wait ${step}`, log);
  expect(log.some((l) => re.test(l)), log.slice(-40).join("\n")).toBe(true);
};
const frame = (s: Session) => captainFrame(s.clock.world);

describe("the captain's view, the demo script (thick weather)", () => {
  it("plays from the quarterdeck: the buoy steered for and lost, the hail, the brig made out in stages", () => {
    const s = createSession(thickWeather(1), { scenario: "thick-weather", seed: 1, autoPause: "normal" });
    const log: string[] = [];
    // 2. On the quarterdeck: No. 1 in sight on the larboard bow; nothing else.
    const start = frame(s);
    expect(start.things.map((t) => t.id)).toEqual(["no1"]);
    expect(start.things[0]!.dx).toBeLessThan(0); // to the westward
    // 3. "Steer for number one": the master answers, and she bears away for it.
    expect(say(s, "make for number one", log).join("\n")).toMatch(/Master: Make for No\. 1 buoy, aye aye, sir/);
    // 4. The fog bank drifts across: No. 1 is lost, and its ghost stays where it was, with a region.
    waitFor(s, /We have lost No\. 1 buoy in the fog, sir\./, log);
    const lost = frame(s);
    expect(lost.things.some((t) => t.id === "no1")).toBe(false);
    expect(lost.ghosts.find((g) => g.id === "no1")).toMatchObject({ name: "No. 1 buoy", kind: "mark" });
    // 5. "Sail ho!" from the masthead: a sail the deck cannot see, her bearing marked.
    waitFor(s, /Lookout: Sail ho! /, log);
    const hailed = frame(s);
    expect(hailed.reported.find((r) => r.id === "sylphe")).toMatchObject({ name: "the strange sail", ago: 0 });
    expect(hailed.things.some((t) => t.id === "sylphe")).toBe(false);
    expect(JSON.stringify(hailed)).not.toMatch(/Sylphe|albatross/);
    // 8. `next` runs on to the next report that stops the clock.
    const next = say(s, "next", log).join("\n");
    expect(next).toMatch(/sir|Sail|lost/i);
    // 6. She is seen from the deck as a plain sail, then made out: a brig, her colours, her force.
    // A minute at a time (T141): the sloops close faster since the recalibration, and five minutes on her name is read.
    waitFor(s, /The strange sail is a brig, sir\./, log, 300, 1);
    // Her force is made out a minute or two after (T141; before it, in the same minute): she is the brig-sloop (T27: one
    // name at each stage).
    for (let i = 0; i < 5 && frame(s).things.find((t) => t.id === "sylphe")?.name === "the brig"; i++) say(s, "wait 1", log);
    const brig = frame(s).things.find((t) => t.id === "sylphe");
    expect(brig).toMatchObject({ shape: "albatross", name: "the brig-sloop" });
    // She answers to "the brig" now, and is chased by that name, never her own (make-for-and-intercept.md).
    expect(say(s, "make for the brig", log).join("\n")).toMatch(/Make for the brig-sloop, aye aye, sir\./);
    // She is to windward, standing towards us: heave to and let her close.
    expect(say(s, "heave to", log).join("\n")).toMatch(/aye aye, sir/i);
    waitFor(s, /The brig is showing French colours, sir\./, log, 40, 2);
    expect(frame(s).things.find((t) => t.id === "sylphe")).toMatchObject({ colours: "french" });
    waitFor(s, /The brig is a brig-sloop of 18 guns, sir\./, log, 40, 2);
    // Never her name, in the words or the frame.
    expect(log.join("\n")).not.toMatch(/Sylphe/);
    expect(JSON.stringify(frame(s))).not.toMatch(/Sylphe/);
  }, 600_000);
});
