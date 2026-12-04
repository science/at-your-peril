/** The captain's written orders for each sea trial, generated from the trial itself. */
import { describe, expect, it } from "vitest";
import { createTrial, TRIALS } from "../../src/exercise/trials.ts";
import { trialOrders } from "../../src/exercise/orders.ts";

const text = (name: string, par: number | null = 85 * 60 + 20) => {
  const w = createTrial(name, 1, { par: false });
  w.exercise!.par = par;
  return trialOrders(w).join("\n");
};

describe("the orders for a sea trial", () => {
  it("windward and leeward is the first trial", () => {
    expect(Object.keys(TRIALS)[0]).toBe("windward-leeward");
  });

  it("read as orders from the Port Admiral, and end with the formula of the service", () => {
    const t = text("windward-leeward");
    expect(t).toMatch(/^By the Port Admiral at Plymouth/);
    expect(t).toMatch(/His Majesty's Ship Apollo/);
    expect(t).toMatch(/first of her trials/);
    expect(t).toMatch(/hereof nor you nor any of you may fail, as you will answer the contrary at your peril\.$/i);
  });

  it("set out the course from the trial's own buoys: where each lies, which hand to leave it on, the gate and the line", () => {
    const t = text("windward-leeward");
    expect(t).toMatch(/between the mark boat and the pin buoy/);
    expect(t).toMatch(/No\. 1, a red can buoy, .*a mile and a half to windward, bearing NE/);
    expect(t).toMatch(/leaving it on your larboard hand/);
    expect(t).toMatch(/between the left gate buoy and the right gate buoy/);
    expect(t).toMatch(/cross the line again/);
    expect(t).toMatch(/two minutes shall be added/i);
    expect(t).toMatch(/performed it in 1 hour 25 minutes/);
  });

  it("speak of the wind's direction for a reach, the stream when one runs, and the sail plan when it is not plain sail", () => {
    expect(text("out-and-back")).toMatch(/No\. 1, a red can buoy, .*a mile, bearing SE.*starboard hand/s);
    expect(text("out-and-back")).not.toMatch(/stream/);
    expect(text("out-and-back-tide")).toMatch(/stream running .*1½ knots/);
    expect(text("narrows")).toMatch(/under topsails/);
    expect(text("narrows")).toMatch(/between the far mark boat and the far pin buoy/);
  });

  it("a mark the course turns round is to be rounded; one it runs past, passed", () => {
    expect(text("narrows")).toMatch(/to pass No\. 1, a red can buoy, .*leaving it on your larboard hand/);
    expect(text("narrows")).not.toMatch(/round No\./);
    expect(text("windward-leeward")).toMatch(/to round No\. 1/);
  });

  it("for bringing to: the boat, the distance and the time to hold her there", () => {
    const t = text("bring-to");
    expect(t).toMatch(/the mark boat, .*a mile to windward/);
    expect(t).toMatch(/within a cable of her/);
    expect(t).toMatch(/three minutes/);
  });

  it("say nothing of a time when there is no par", () => {
    expect(text("triangle", null)).not.toMatch(/performed it/);
  });
});
