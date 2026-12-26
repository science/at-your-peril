/**
 * The week's demo script (docs/design/the-week.md, "Demo script"; WK9), every day left to the officers until the
 * episodes are built: played through the flow as a player would, the place chosen on the chart and then the thing (T227).
 * Seed 132: a moderate breeze on the first day, a privateer in Saint-Quay roads, and the blow on the fourth day.
 */
import { describe, expect, it } from "vitest";
import { openWeek, weekLine, type WeekFlow } from "../../src/cli/week-flow.ts";
import type { FlowResult } from "../../src/cli/career-flow.ts";

const DEMO_SEED = 132;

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
  it("six days on the coast, each reported that evening, and the week's report on the seventh morning", () => {
    const { flow, lines } = openWeek(DEMO_SEED);
    expect(lines.join("\n")).toMatch(/Nothing yet from the shore/);
    // Day 1: show her off Bréhat, far to the west of the cove.
    let r = choose(flow, lines, /Bréhat,/, /Show her off Bréhat/);
    expect(text(r)).toMatch(/We stood in off Bréhat with the last of the light, at half past three in the afternoon, sir, and were seen: the smoke went up/);
    // Day 2: look into Saint-Quay roads: the privateer at anchor.
    r = choose(flow, r.lines, /Saint-Quay,/, /Look into Saint-Quay\./);
    expect(text(r)).toMatch(/a privateer lugger at anchor/);
    expect(text(r)).toMatch(/We know of a privateer lugger at anchor in Saint-Quay/);
    // Day 3: cut her out, the boats in after dark.
    r = choose(flow, r.lines, /Saint-Quay,/, /Cut out the privateer lugger in Saint-Quay/);
    expect(text(r)).toMatch(/Will you settle with us how it's to be done/);
    r = weekLine(flow, "2"); // left to them (played through in test/cli/night-flow.test.ts)
    expect(text(r)).toMatch(/THE NIGHT/);
    expect(text(r)).toMatch(/The boats .* the privateer in Saint-Quay at/);
    // Day 4: it blows onto the land; the master questions standing in, and she keeps the sea.
    expect(text(r)).toMatch(/It's blowing onto the land: I'd keep the sea today, sir\./);
    r = choose(flow, r.lines, /Saint-Brieuc,/, /Raid the battery on the Pointe du Roselier/);
    expect(text(r)).toMatch(/Master: With the wind where it is, sir, I'd keep her off the land today\./);
    r = weekLine(flow, "2");
    expect(text(r)).toMatch(/A quiet day in the offing/);
    // Day 5: show her off Fréhel, east of the cove; day 6: the offing, out of sight, closing the cove.
    r = choose(flow, r.lines, /Fréhel,/, /Show her off Fréhel/);
    r = pick(flow, r.lines, /Lie in the offing/);
    // The seventh morning.
    expect(text(r)).toMatch(/THE WEEK'S END/);
    expect(text(r)).toMatch(/Wednesday 30 November: showed her off Bréhat\./);
    expect(text(r)).toMatch(/Thursday 1 December: looked into Saint-Quay\./);
    expect(text(r)).toMatch(/Saturday 3 December: lay in the offing\./);
    expect(text(r)).toMatch(/First lieutenant: .*Erquy/);
    expect(text(r)).not.toMatch(/\d\.\d/);
    expect(r.then).toEqual({ menu: true });
  });
});
