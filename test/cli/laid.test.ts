/** What an officer lays before the captain with its orders in brackets, as the page's Alerts show it (docs/design/all-on-the-page.md, P6; alerts.md). */
import { describe, expect, it } from "vitest";
import { cliffLevel } from "../../src/cli/cliff-level.ts";
import { laidIn } from "../../src/cli/laid.ts";
import { alertsOf, createSession, execute, type Session } from "../../src/cli/session.ts";

const any = () => true;
const choices = (s: Session) => alertsOf(s).filter((a) => a.kind === "choice");

describe("the orders an officer puts in brackets", () => {
  it("his words without them, and each order by itself", () => {
    expect(laidIn("[19:30] First lieutenant: They'll be over the beach in six minutes. One light calls her off. (show one light) Or leave her to it. (leave her to it)", 5, any))
      .toEqual({ t: 5, who: "First lieutenant", text: "They'll be over the beach in six minutes. One light calls her off. Or leave her to it.", answers: ["show one light", "leave her to it"] });
    expect(laidIn("Officer of the watch: She's challenging. (show two lights; or slip the cable; or beat to quarters)", 5, any)!.answers).toEqual(["show two lights", "slip the cable", "beat to quarters"]);
  });
  it("an order told with what comes of it is the order alone", () => {
    expect(laidIn("First lieutenant: Shall we leave them? (heave to picks them up; stand out to sea leaves them, and ends the night)", 0, any)!.answers).toEqual(["heave to", "stand out to sea"]);
  });
  it("one order and then another is one button; the same order of several places, a button for each", () => {
    expect(laidIn("First lieutenant: Shall we go? (weigh anchor; steer north by west)", 0, any)!.answers).toEqual(["weigh anchor, then steer north by west"]);
    expect(laidIn("First lieutenant: Shall we go? (weigh anchor; steer north by west)", 0, (x) => !x.includes("then"))!.answers).toEqual(["weigh anchor", "steer north by west"]);
    expect(laidIn("First lieutenant: I'd lie in the outer. (make for the outer berth; make for the inner berth)", 0, any)!.answers).toEqual(["make for the outer berth", "make for the inner berth"]);
  });
  it("words that are no order make no button, and stay in what he says; nor does a call for orders", () => {
    expect(laidIn("First lieutenant: We'll keep a lookout. (that is how a captain waits)", 0, () => false)).toBeNull();
    expect(laidIn("⚑ Officer of the watch: Your orders, sir? (resume to stay the course; belay; or a new order)", 0, any)).toBeNull();
    expect(laidIn("(The night's work is done.)", 0, any)).toBeNull();
  });
});

describe("what is laid before him, under Alerts", () => {
  it("lanterns on the cliff with the boat loading: the choice, with a button for each order, beside the call for orders; gone when he has given one", () => {
    const s = createSession(cliffLevel(2), { scenario: "cliff-path", seed: 2, autoPause: "normal" });
    for (let i = 0; i < 6 && !/A light on the shore/.test(execute(s, "next").join("\n")); i++);
    execute(s, "answer with one light"); execute(s, "land the passengers at the cove");
    let said = "";
    for (let i = 0; i < 8 && !/draw them off/.test(said); i++) said = execute(s, "next").join("\n");
    const [a, ...more] = choices(s);
    expect(more).toEqual([]);
    expect(a).toMatchObject({ who: "First lieutenant", answers: ["call the boat off", "draw them off", "leave her to it"], urgent: false });
    expect(a!.text).toMatch(/over the beach in twenty-nine minutes/);
    expect(a!.text).not.toMatch(/\(/);
    expect(alertsOf(s).some((x) => x.kind === "orders")).toBe(true);
    execute(s, "any lanterns on the cliff?"); // a question leaves it lying there
    expect(choices(s)).toHaveLength(1);
    execute(s, "leave her to it");
    expect(choices(s)).toEqual([]);
  }, 60_000);
  it("the night over with nobody landed: it is said to be night still, and the way out of it is laid before him", () => {
    const s = createSession(cliffLevel(3), { scenario: "cliff-path", seed: 3, autoPause: "normal" }), w = s.clock.world;
    execute(s, "next");
    w.cliff!.roused = { by: "boat", t: w.t, soldiers: w.t } as never;
    w.shoreParties![0]!.where = "ship";
    for (let i = 0; i < 4 && !w.service!.ended; i++) execute(s, "next 5");
    expect(w.service!.ended).toBe("not-landed");
    expect(execute(s, "status").join("\n")).toMatch(/Aim: There is no more to be done of it tonight\. Stand out to sea before daylight\./);
    expect(choices(s)).toMatchObject([{ answers: ["stand out to sea", "quit"] }]);
    expect(execute(s, "next").join("\n")).toMatch(/Shall we stand out to sea\?/);
    expect(choices(s)).toHaveLength(1);
    expect(execute(s, "stand out to sea").join("\n")).toMatch(/The night is over: the landing was not made/);
    // And what came of it is on the last page with it: who was on the cliff.
    expect(s.readings).toMatchObject([{ title: "The night is over", unasked: true }]);
    expect(s.readings[0]!.lines.join(" ")).toMatch(/a letter came from Captain d'Auvergne.*The night is over/);
    expect(alertsOf(s)).toEqual([]);
  }, 60_000);
  it("the night given up by his own word: the letter all the same, and no hour is named for friends who keep none", () => {
    const s = createSession(cliffLevel(3), { scenario: "cliff-path", seed: 3, autoPause: "normal" });
    execute(s, "next");
    const said = execute(s, "come back tomorrow").join("\n");
    expect(said).toMatch(/If they come down again tomorrow night, sir, we'll try it again then/);
    expect(s.readings[0]!.lines.join(" ")).toMatch(/a letter came from Captain d'Auvergne.*The night is over/);
  });
});
