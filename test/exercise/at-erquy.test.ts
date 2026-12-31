/** The captain had been at Erquy (docs/design/the-weeks-plan.md, "The captain at Erquy"; the user, 2026-12-30): a volunteer with Sir Sidney Smith in March 1796, he landed there and went up to the guns, and so that raid is his to command. */
import { describe, expect, it } from "vitest";
import { raidLevel } from "../../src/cli/raid-level.ts";
import { openWeek, weekLine } from "../../src/cli/week-flow.ts";
import { newCareer } from "../../src/exercise/career.ts";
import { introPages } from "../../src/exercise/intro.ts";

describe("the captain has been at Erquy", () => {
  it("his commission's page says so, and no longer that he was ashore all the time since 1794", () => {
    const page = introPages(newCareer("Thomas Hale")).find((p) => p.title === "The commission")!.lines.join(" ").replace(/\s+/g, " ");
    expect(page).toMatch(/In March .* volunteer in the Diamond.*Erquy/); expect(page).not.toMatch(/waited ashore on half pay ever since/);
  });
  it("the orders for the raid in the service say that he knows the ground; those of the level by itself do not", () => {
    expect(raidLevel(1, { orders: "service" }).levelOrders!.lines.join(" ")).toMatch(/you went up to those guns in March/i);
    expect(raidLevel(1).levelOrders!.lines.join(" ")).not.toMatch(/in March/);
  });
  it("the raid that is played is offered as his to command, and the first lieutenant says why", () => {
    const asked = (inHand: boolean) => { const { flow } = openWeek(3); if (inHand) flow.inHand = ((c) => c.kind === "raid") as typeof flow.inHand; flow.week.weather = flow.week.weather.map(() => ({ from: 270, force: 4 })); return weekLine(flow, "raid erquy").lines.join(" ").replace(/\s+/g, " "); };
    const told = asked(true);
    expect(told).toMatch(/Play it yourself, by day or by night.*you command it from the deck/s); expect(told).toMatch(/First lieutenant: You've been up to those guns yourself, sir/);
    expect(asked(false)).toMatch(/How is the raid/); expect(asked(false)).not.toMatch(/been up to those guns/);
  });
});
