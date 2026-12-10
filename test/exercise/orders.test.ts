/** The captain's written orders for each sea trial: the task, generated from the trial itself; how to sail it is his affair. */
import { describe, expect, it } from "vitest";
import { createTrial, TRIALS } from "../../src/exercise/trials.ts";
import { trialOrders } from "../../src/exercise/orders.ts";

const text = (name: string, limit: number | null = 9000) => {
  const w = createTrial(name, 1, { par: false });
  w.exercise!.limit = limit;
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

  it("set out the task in order from the trial's own buoys: the start, the gate, No. 1 and the hand to keep it on, back through the gate, the finish", () => {
    const t = text("windward-leeward");
    const at = (re: RegExp) => t.search(re);
    expect(at(/sail between the mark boat and the pin buoy/)).toBeGreaterThan(0);
    expect(at(/through the gate, between the left gate buoy and the right gate buoy/)).toBeGreaterThan(at(/sail between the mark boat/));
    expect(at(/round No\. 1, a red can buoy a mile and a half NE of the start, keeping it on your larboard hand/)).toBeGreaterThan(at(/through the gate/));
    expect(at(/return through the gate/)).toBeGreaterThan(at(/round No\. 1/));
    expect(at(/finish between the mark boat and the pin buoy/)).toBeGreaterThan(at(/return through the gate/));
  });

  it("give the time allowed and the penalty for a touch", () => {
    const t = text("windward-leeward");
    expect(t).toMatch(/in under 2½ hours from crossing the start/);
    expect(t).toMatch(/touching any buoy or boat adds 15 minutes to your time/i);
    expect(text("triangle", null)).not.toMatch(/in under/);
  });

  it("say what is to be done, never how: no sailing directions, and no master's time to copy", () => {
    for (const name of Object.keys(TRIALS)) {
      const t = text(name);
      expect(t, name).not.toMatch(/to windward|to leeward|beat|tack|close-hauled|reach|run down|across the wind|performed it/i);
    }
  });

  it("other trials: the hand for a mark rounded, a buoy merely passed, the stream, a sail plan, a far finish", () => {
    expect(text("out-and-back")).toMatch(/round No\. 1, a red can buoy a mile SE of the start, keeping it on your starboard hand/);
    expect(text("out-and-back")).not.toMatch(/stream/);
    expect(text("out-and-back-tide")).toMatch(/stream running .*1½ knots/);
    expect(text("narrows")).toMatch(/under topsails/);
    expect(text("narrows")).toMatch(/pass No\. 1, a red can buoy three cables SE of the start, keeping it on your larboard hand/);
    expect(text("narrows")).not.toMatch(/round No\./);
    expect(text("narrows")).toMatch(/finish between the far mark boat and the far pin buoy/);
  });

  it("for bringing to: the boat, where she lies, how close and for how long", () => {
    const t = text("bring-to");
    expect(t).toMatch(/1\. sail between the larboard start buoy and the starboard start buoy, which mark the start;/);
    expect(t).toMatch(/2\. work up to the mark boat, a moored boat with a flag, seven cables NE of the start;/);
    expect(t).toMatch(/bring to within two cables of her and hold her there three minutes/);
  });
});

describe("the sail she carries is the captain's to answer for", () => {
  const DISPATCH = "You are to use all possible dispatch in this service, having at the same time a due regard for the safety of His Majesty's ship, her masts, her sails and her people, for all which you will answer.";

  it("every trial that names no sail says so in the Admiralty's way: dispatch, and due regard for the ship, and the blame his either way", () => {
    for (const name of Object.keys(TRIALS)) {
      const t = text(name);
      if (/You are to sail it under/.test(t) || name === "great-guns") continue;
      expect(t, name).toContain(DISPATCH);
      expect(t, name).not.toMatch(/left to your judgement/);
    }
  });

  it("the hoy is one of them: nothing in her orders keeps the captain to topsails", () => {
    const t = text("hoy");
    expect(t).toContain(DISPATCH);
    expect(t).not.toMatch(/topsails/);
  });

  it("a trial that names its sail keeps to the plain rule, and is not told to use dispatch against it", () => {
    const t = text("narrows");
    expect(t).toMatch(/You are to sail it under topsails\./);
    expect(t).not.toContain(DISPATCH);
  });
});

describe("the orders for the great guns at a mark", () => {
  it("say it is a trial of accuracy, not of speed, and that the rounds need not all be fired from one station; no call for dispatch", () => {
    const t = text("great-guns");
    expect(t).toMatch(/a trial of the accuracy of your fire, not of its speed/);
    expect(t).toMatch(/your time, from your first gun to the fall of your last shot, is not judged, only that it be under/);
    expect(t).toMatch(/nor are you bound to fire all your rounds from the one station/);
    expect(t).toMatch(/due regard for the safety of His Majesty's ship/);
    expect(t).not.toMatch(/all possible dispatch/);
  });
});

describe("the orders for boarding the hoy", () => {
  it("the single trial: the hoy moored for the purpose, not buoys laid", () => {
    const t = text("hoy");
    expect(t).toMatch(/moored the dockyard hoy/);
    expect(t).not.toMatch(/laid buoys/);
  });

  it("on the board's second part: the Port Admiral orders laying a vessel aboard and working with her boats, the hoy and the cutter", async () => {
    const { createBoard } = await import("../../src/exercise/board.ts");
    const { boardOrders } = await import("../../src/exercise/orders.ts");
    const w = createBoard(1, { par: false, part: 2 });
    const t = boardOrders(w).join("\n");
    expect(t).toMatch(/laying a vessel aboard/);
    expect(t).toMatch(/moored the dockyard hoy/);
    expect(t).not.toMatch(/laid buoys/);
    expect(t).toMatch(/and at working with her boats/);
    expect(t).toMatch(/1\. Board the hoy/);
    expect(t).toMatch(/2\. Follow the cutter/);
    expect(t).not.toMatch(/3\. /);
  });
});
