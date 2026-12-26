/**
 * The career's inspect command for UAT (the-career-frame.md, "The inspect command"): the hidden values
 * the papers never show as numbers, printed whole.
 */
import { describe, expect, it } from "vitest";
import { careerAtService, inspectCareer, inspectLog } from "../../src/cli/career.ts";
import { flowLine, openCareer } from "../../src/cli/career-flow.ts";
import { faultsIn } from "../../src/exercise/career-log.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { applyEffects } from "../../src/exercise/scenes.ts";
import { recordOutcome } from "../../src/exercise/standing.ts";

describe("npx tsx src/cli/career.ts show", () => {
  it("prints his standing, each person's regard, the ledger, the money and where the career stands", () => {
    const c = newCareer("Thomas Hale", "peer");
    const text = inspectCareer(c).join("\n");
    expect(text).toContain("Thomas Hale, commander: a peer's younger son");
    expect(text).toMatch(/social status\s+2/);
    expect(text).toMatch(/seamanship stature\s+0/);
    expect(text).toMatch(/Lord Hatherleigh\s+\+2/);
    expect(text).toMatch(/Vice-Admiral Sir Rowland Thorpe\s+-2/);
    expect(text).toMatch(/Mr Henry Lisle \(second lieutenant\)\s+\+1/);
    expect(text).toMatch(/grudge\s+thorpe: your father took the county's seat/);
    expect(text).toMatch(/private 200/);
    expect(text).toContain("path: first-command");
  });

  it("prints the company's spirits, and each yard's favour with and without the grudges of friends there (T76)", () => {
    const c = { ...newCareer("A"), spirits: 1, yards: { plymouth: 1 },
      ashore: [{ id: "brockwell", name: "Mr Elias Brockwell", short: "Mr Brockwell", who: "a contractor", regard: -2, friendsAt: ["plymouth" as const] }],
      ledger: [{ who: "brockwell", kind: "grudge" as const, cause: "you had his beef condemned", when: "dockyard" }] };
    const text = inspectCareer(c).join("\n");
    expect(text).toMatch(/the company's spirits\s+\+1/);
    expect(text).toMatch(/The yard at Plymouth Dock\s+0 \(its own \+1\)/);
  });

  it("says when the career has ended", () => {
    const c = { ...newCareer("A"), path: [], ended: "dismissed the service" };
    expect(inspectCareer(c).join("\n")).toContain("ended: dismissed the service");
  });
});

describe("npx tsx src/cli/career.ts log (T214, E6)", () => {
  const c = applyEffects(recordOutcome(newCareer("Thomas Hale", "peer"), "first-command", "gazetted", {}), [{ regard: "carrow", by: -1 }, { regard: "master", by: 1 }],
    "flagship", { kind: "choice", choice: { moment: "The great cabin", taken: "Ask him for marines." } });

  it("prints every event in order, with its facts, what was chosen, and what each man made of it", () => {
    const text = inspectLog(c).join("\n");
    expect(text).toMatch(/e1 +background: birth \(background peer\)[\s\S]*Sir Rowland Thorpe \(thorpe\) +-2, now -2; heard/);
    expect(text).toMatch(/e2 +first-command: mission-ended \(outcome gazetted\)[\s\S]*Carrow \(carrow\) +\+1, now \+1; heard/);
    expect(text).toMatch(/e3 +flagship: choice, "Ask him for marines\." \(The great cabin\)[\s\S]*Carrow \(carrow\) +-1, now 0; saw/);
    expect(text).toContain("Every regard is the sum of its causes.");
  });

  it("with --who, prints only what that person knows of, and what it came to", () => {
    const text = inspectLog(c, "carrow").join("\n");
    expect(text).toContain("Admiral Sir Edmund Carrow (carrow): regard 0. He knows of 2 of the 3 events.");
    expect(text).not.toContain("birth");
    expect(text).not.toContain("Penhallow");
    expect(text).toMatch(/e3 +flagship/);
  });

  it("says in one line that all his people saw a thing, and gives it to each of them", () => {
    const d = structuredClone(c); d.log.events.push({ id: "e4", when: "first-command", t: 5400, kind: "escort-struck", facts: { vessel: "Vigilante" } }); d.log.accounts.push({ of: "e4", to: "people", how: "saw" });
    expect(inspectLog(d).join("\n")).toMatch(/e4 +first-command, 90 min: escort-struck \(vessel Vigilante\)\n +his ship's people +saw\n\n/);
    expect(inspectLog(d, "master").join("\n")).toMatch(/escort-struck[^\n]*\n[^\n]*Penhallow \(master\) +0, now 0; saw/);
  });

  it("says of a thing the captain left out who left it out, and does not count it as known", () => {
    const d = structuredClone(c); d.log.events.push({ id: "e4", when: "first-command", kind: "prize-ran" }); d.log.accounts.push({ of: "e4", to: "carrow", how: "leftout", by: "captain" });
    const text = inspectLog(d, "carrow").join("\n");
    expect(text).toContain("He knows of 2 of the 4 events.");
    expect(text).toMatch(/e4 +first-command: prize-ran\n[^\n]*left out by captain; he does not know of it/);
    d.log.accounts.push({ of: "e4", to: "carrow", how: "heard", by: "others" });
    expect(inspectLog(d, "carrow").join("\n")).toMatch(/left out by captain, heard from others\n/);
  });

  it("says who there are when it is asked for somebody the captain has not met, and says so when a regard is not its sum", () => {
    expect(inspectLog(c, "dauvergne").join("\n")).toMatch(/nobody called dauvergne.*carrow.*hatherleigh.*first-lieutenant/s);
    const bad = structuredClone(c); bad.people[0]!.regard += 1;
    expect(inspectLog(bad).join("\n")).toMatch(/FAULT: first-lieutenant/);
  });
});

describe("npx tsx src/cli/career.ts service", () => {
  it("begins a career that stands at the second mission, the first counted as par, and it is played on from there", () => {
    const c = careerAtService("Thomas Hale");
    expect(c.missions["first-command"]).toMatchObject({ attempts: 1, honest: true }); expect(c.path).toContain("a-particular-service"); expect(c.path).not.toContain("first-command"); expect(faultsIn(c)).toEqual([]);
    let kept = c; const { flow, lines } = openCareer({ load: () => kept, save: (x: Career) => { kept = x; }, where: "" } as never);
    expect(lines.join("\n")).toMatch(/Plymouth Dock/); expect(flowLine(flow, "1").lines.join("\n")).toMatch(/Ashby/);
  });
});
