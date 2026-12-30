/**
 * After dark no direction of any of the pilot's marks is to be had by asking, however it is asked, and not by account either (the user, 2026-12-29: "There should be no bearing
 * possible after dark for this or other landmarks"). By day they are answered as before; and so by night are the entry, the pool, the bar and the cove, which are no landmarks.
 */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { createSession, execute } from "../../src/cli/session.ts";
import { onTheLine, PILOTS_LINE } from "../../src/coast/pilots-bay.ts";
import { ours } from "../../src/orders/world.ts";
import { keptWorld } from "../support/kept.ts";

const start = keptWorld(() => pilotsLevel(1));
/** Under way out, a cable and a half from the pool, at such an hour: what is said to a line. */
function asked(line: string, hour: number): string {
  const w = start(), v = ours(w);
  delete w.channel!.planning; Object.assign(v.ship, onTheLine(-300), { heading: PILOTS_LINE + 180, u: 1.5, v: 0, r: 0 }); w.t = (hour - 8) * 3600;
  if (hour > 18) w.sky = { ...w.sky!, dark: true, moonUp: false };
  return execute(createSession(w, { scenario: "pilots-channel", seed: 1, autoPause: false }), line).join("\n");
}
/** By account, as "where is the cove?" is answered: too dark, and it is on the chart. */
const BY_ACCOUNT = ["where is *?", "where's *", "where does * lie?", "where away is *?", "where lies *", "which way is *?", "how far off is *?", "how far to *"];
/** By a bearing taken of it. */
const BY_SIGHT = ["how does * bear?", "how bears *?", "what does * bear?", "what's the bearing of *?", "point me to *", "point me towards *", "point out *", "show me *", "what direction is *?", "in which direction is *?", "which direction does * lie?",
  "tell me where * is", "tell me where * lies", "can you see *?", "do you see *?"];
const MARKS = ["the white rock", "the mill", "the ruined spire", "the lone tree"];
const POINTS = /\b(?:north|south|east|west|degrees|miles?|cables?)\b|larboard|starboard|bows?\b|ahead|astern/;

describe("after dark", () => {
  it.each(MARKS)("no wording has a direction of %s", (mark) => {
    for (const f of [...BY_ACCOUNT, ...BY_SIGHT]) {
      const said = asked(f.replace("*", mark), 19);
      expect(said, f).toMatch(/It's too dark to (?:say where .* bears, sir\. It's on the chart\.|take a bearing of .*, sir\.)/); expect(said, f).toContain(mark); expect(said.split("\n")[0], f).not.toMatch(POINTS);
    }
  });
  it("the entry, the pool, the bar, the cove and the land are answered as they were", () => {
    expect(asked("where is the entry?", 19)).toMatch(/The entry's on no chart/);
    expect(asked("where is the pool?", 19)).toMatch(/The pool's nineteen cables up from us/);
    expect(asked("where is the bar?", 19)).toMatch(/It lies across the mouth of the channel/);
    expect(asked("where is the cove?", 19)).toMatch(/The cove bears south, 2 miles, by account, sir\./);
    expect(asked("how far is the land?", 19)).toMatch(/The nearest land bears .* by account, sir\./);
  });
});

describe("by day", () => {
  it.each(MARKS)("%s is answered as before, by account or by a bearing taken", (mark) => {
    for (const f of BY_ACCOUNT) expect(asked(f.replace("*", mark), 14), f).toMatch(/ bears [a-z -]+, .* by account, sir\./);
    for (const f of BY_SIGHT) expect(asked(f.replace("*", mark), 14), f).toMatch(/ bears [a-z -]+, \d+ degrees?, sir\./);
  });
});
