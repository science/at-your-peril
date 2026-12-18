/**
 * The week's demo script (docs/design/the-week.md, "Demo script"; WK9), every day left to the officers until the
 * episodes are built: played through the flow as a player would, choosing by the words of each morning's list.
 * Seed 132: a moderate breeze on the first day, a privateer in Saint-Quay roads, and the blow on the fourth day.
 */
import { describe, expect, it } from "vitest";
import { openWeek, weekLine, type WeekFlow } from "../../src/cli/week-flow.ts";
import type { FlowResult } from "../../src/cli/career-flow.ts";

const DEMO_SEED = 132;

/** The number of the morning's choice whose words match, from the last morning's list; the line typed for it. */
function choose(flow: WeekFlow, lines: string[], label: RegExp): FlowResult {
  const morning = lines.slice(lines.lastIndexOf("What are your orders for the day, sir?"));
  const hit = morning.find((l) => /^\s+\d+\. /.test(l) && label.test(l));
  if (!hit) throw new Error(`not offered: ${label}\n${morning.join("\n")}`);
  return weekLine(flow, hit.trim().split(".")[0]!);
}

const text = (r: FlowResult) => r.lines.join(" ").replace(/\s+/g, " ");

describe("the week, the demo script", () => {
  it("six days on the coast, each reported that evening, and the week's report on the seventh morning", () => {
    const { flow, lines } = openWeek(DEMO_SEED);
    expect(lines.join("\n")).toMatch(/Nothing yet from the shore/);
    // Day 1: show her off Bréhat, far to the west of the cove.
    let r = choose(flow, lines, /Show her off Bréhat/);
    expect(text(r)).toMatch(/We stood in off Bréhat at noon, sir, and were seen: the smoke went up/);
    // Day 2: look into Saint-Quay roads: the privateer at anchor.
    r = choose(flow, r.lines, /Look into Saint-Quay\./);
    expect(text(r)).toMatch(/a privateer lugger at anchor/);
    expect(text(r)).toMatch(/We know of a privateer lugger at anchor in Saint-Quay/);
    // Day 3: cut her out, the boats in at first light.
    r = choose(flow, r.lines, /Cut out the privateer lugger in Saint-Quay/);
    expect(text(r)).toMatch(/We sent the boats into Saint-Quay at first light/);
    // Day 4: it blows onto the land; the master questions standing in, and she keeps the sea.
    expect(text(r)).toMatch(/It's blowing onto the land: I'd keep the sea today, sir\./);
    r = choose(flow, r.lines, /Raid the battery on the Pointe du Roselier/);
    expect(text(r)).toMatch(/Master: With the wind where it is, sir, I'd keep her off the land today\./);
    r = weekLine(flow, "2");
    expect(text(r)).toMatch(/A quiet day in the offing/);
    // Day 5: show her off Fréhel, east of the cove; day 6: the offing, out of sight, closing the cove.
    r = choose(flow, r.lines, /Show her off Fréhel|Lie in the offing/);
    r = choose(flow, r.lines, /Lie in the offing/);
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
