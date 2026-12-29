/**
 * The week's demo script (docs/design/the-week.md, "Demo script"; WK9), every day left to the officers until the
 * episodes are built: played through the flow as a player would, the place chosen on the chart and then the thing (T227).
 * Seed 241: a westerly on the first four days, a privateer in Saint-Quay roads, and a westerly still on the fifth, where there was a gale until T278. By three choices since T260 (docs/design/the-week.md, "Three choices").
 */
import { describe, expect, it } from "vitest";
import { openWeek, weekLine, type WeekFlow } from "../../src/cli/week-flow.ts";
import type { FlowResult } from "../../src/cli/career-flow.ts";

const DEMO_SEED = 241;

/** The number typed for the last thing listed whose words match. */
function pick(flow: WeekFlow, lines: string[], label: RegExp): FlowResult {
  const hit = lines.filter((l) => /^\s+\d+\. /.test(l) && label.test(l)).at(-1);
  if (!hit) throw new Error(`not offered: ${label}\n${lines.join("\n")}`);
  return weekLine(flow, hit.trim().split(".")[0]!);
}
/** A place on the morning's chart, and then what is done there. */
const choose = (flow: WeekFlow, lines: string[], at: RegExp, label: RegExp): FlowResult => pick(flow, pick(flow, lines, at).lines, label);

const text = (r: FlowResult) => r.lines.join(" ").replace(/\s+/g, " ");

describe("the week, the demo script", () => {
  it("three choices in six days on the coast, each day told, and the week's report on the seventh morning", () => {
    const { flow, lines } = openWeek(DEMO_SEED);
    expect(lines.join("\n")).toMatch(/Nothing yet from the shore/);
    // The first choice: look into Saint-Quay roads. The privateer is at anchor there, and may be tried for on the second day.
    let r = choose(flow, lines, /Saint-Quay,/, /Look into Saint-Quay\./);
    expect(text(r)).toMatch(/a privateer lugger at anchor/); expect(text(r)).toMatch(/THE MORNING OF THURSDAY 1 DECEMBER 1796 \(day 2 of 6\).*Will you settle with us how it's to be done/);
    r = weekLine(flow, "2"); // left to them (played through in test/cli/night-flow.test.ts)
    expect(text(r)).toMatch(/THE NIGHT.*The boats .* the privateer in Saint-Quay at.*THE MORNING OF FRIDAY 2 DECEMBER 1796 \(day 3 of 6; the second of three choices\)/);
    // The second: the battery at Bréhat, that night; and Saturday passes.
    r = choose(flow, r.lines, /Bréhat,/, /Raid the battery at Bréhat/); expect(text(r)).toMatch(/Will you settle with us/);
    r = weekLine(flow, "2"); expect(text(r)).toMatch(/THE NIGHT.*on Saturday.*THE MORNING OF SUNDAY 4 DECEMBER 1796 \(day 5 of 6; the third of three choices\)/);
    // The third: a raid again, with her shown nowhere since the last one (T278), which the first lieutenant says before it is settled. No gale takes the day from him.
    r = choose(flow, r.lines, /Saint-Brieuc,/, /Raid the battery on the Pointe du Roselier/); expect(text(r)).toMatch(/They know at every battery on this coast that we've been at Bréhat, sir, and they'll be sitting up for us at Saint-Brieuc\./); expect(text(r)).toMatch(/Will you settle with us/);
    r = weekLine(flow, "2");
    // The seventh morning.
    expect(text(r)).toMatch(/THE WEEK'S END/);
    expect(text(r)).toMatch(/Wednesday 30 November and Thursday 1 December: looked into Saint-Quay, and then tried for the privateer/); expect(text(r)).toMatch(/Friday 2 and Saturday 3 December: \w+ .*Bréhat/); expect(text(r)).toMatch(/Sunday 4 and Monday 5 December: /);
    expect(text(r)).toMatch(/First lieutenant: .*Erquy/); expect(text(r)).not.toMatch(/\d\.\d/); expect(r.then).toEqual({ menu: true });
  });
});
