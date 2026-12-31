/**
 * The career between levels (the-career-frame.md, "The career flow"; src/cli/career-flow.ts): a new career's
 * background and name, the intro pages before the first command, the choice after an honest attempt that did
 * not pass, the skip, the scenes and their choices, mission 2's landing night begun, and an ended career.
 */
import { describe, expect, it } from "vitest";
import { bookOpen, flowLine, openCareer, type CareerFlow, type FlowResult } from "../../src/cli/career-flow.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { acquaintance, newCareer, personIn, type Career } from "../../src/exercise/career.ts";
import { recordAttempt, recordOutcome } from "../../src/exercise/standing.ts";
import { papers } from "../../src/exercise/papers.ts";

function memory(start: Career | null = null): CareerStore & { saved: Career[]; now(): Career | null } {
  let kept = start;
  const saved: Career[] = [];
  return { where: "(memory)", saved, now: () => kept, load: () => (kept ? structuredClone(kept) : null), save: (c) => { kept = structuredClone(c); saved.push(kept); } };
}

/** Lines typed one after another; every result's lines together, and the last result. */
function type(f: CareerFlow, ...lines: string[]): { text: string; last: FlowResult } {
  const out: string[] = [];
  let last: FlowResult = { lines: [] };
  for (const l of lines) { last = flowLine(f, l); out.push(...last.lines); }
  return { text: out.join("\n"), last };
}

/** Enter until the level begins or the menu comes back (at most 20). */
function toEnd(f: CareerFlow): { text: string; last: FlowResult } {
  const out: string[] = [];
  let last: FlowResult = { lines: [] };
  for (let i = 0; i < 20 && !last.then; i++) { last = flowLine(f, ""); out.push(...last.lines); }
  return { text: out.join("\n"), last };
}

describe("a new career", () => {
  it("asks his birth, then his name, saves the career, and reads the intro's pages before the first command", () => {
    const store = memory();
    const { flow, lines } = openCareer(store);
    expect(lines.join("\n")).toContain("How were you born, sir?");
    expect(lines.join("\n")).toMatch(/2\. A peer's younger son/);
    const named = type(flow, "2", "  Thomas   Hale ");
    expect(named.text).toContain("Your name, sir");
    expect(store.now()!.name).toBe("Thomas Hale");
    expect(store.now()!.background).toBe("peer");
    expect(named.text).toContain("THE COMMISSION  (1 of 4)");
    const end = toEnd(flow);
    expect(end.text).toContain("A sail, sir!");
    expect(end.last.then).toEqual({ level: "first-command" });
  });

  it("Enter takes a parson's son and the default name; a choice it cannot read is asked again", () => {
    const store = memory();
    const { flow } = openCareer(store);
    expect(type(flow, "7").text).toMatch(/Choose 1 to 3/);
    type(flow, "", "");
    expect(store.now()).toMatchObject({ name: "James Darrow", background: "parson" });
  });

  it("skip at the pages goes straight to sea", () => {
    const { flow } = openCareer(memory(newCareer("Thomas Hale")));
    expect(type(flow, "skip").last.then).toEqual({ level: "first-command" });
  });

  it("with a career saved at the first command, opens at its pages without asking", () => {
    const { lines } = openCareer(memory(newCareer("Thomas Hale")));
    expect(lines.join("\n")).toContain("The career of Thomas Hale, commander.");
    expect(lines.join("\n")).toContain("(1 of 4)");
  });
});

describe("after an honest attempt that did not pass", () => {
  const tried = () => recordOutcome(newCareer("Thomas Hale"), "first-command", "empty", {});

  it("offers to play it again, skip it, or go back to the levels", () => {
    const { flow, lines } = openCareer(memory(tried()));
    expect(lines.join("\n")).toMatch(/tried once, and not yet done/);
    expect(lines.join("\n")).toMatch(/2\. Skip it: it will count as par/);
    // Straight to sea, not through the pages again (T83, C2).
    const again = type(flow, "1");
    expect(again.text).toContain("The day again, from daybreak");
    expect(again.last.then).toEqual({ level: "first-command" });
    expect(openCareer(memory(tried())).flow && type(openCareer(memory(tried())).flow, "3").last.then).toEqual({ menu: true });
  });

  it("an attempt quit after 30 minutes is offered the same", () => {
    const { lines } = openCareer(memory(recordAttempt(newCareer("Thomas Hale"), "first-command")));
    expect(lines.join("\n")).toMatch(/Skip it/);
  });

  it("skipped: counted as par, the par letter shown, Mr Ashby at the inn that afternoon, and Sir Edmund sends for him", () => {
    const store = memory(tried());
    const { flow } = openCareer(store);
    const r = type(flow, "2");
    expect(r.text).toMatch(/skipped, and taken to have gone fairly/);
    expect(r.text).toMatch(/great satisfaction/);
    expect(r.text).toContain("The Fountain, Plymouth Dock, the afternoon of 21 October 1796");
    expect(store.now()!.missions["first-command"]!.outcome).toBe("skipped");
    expect(type(flow, "1", "2", "1", "1").text).toContain("THE SUMMONS  (The Cambridge, Hamoaze, 22 October 1796)");
    expect(store.now()!.path[0]).toBe("flagship");
  });
});

describe("the interlude, played", () => {
  it("each scene's pages and choices, written as chosen, then mission 2's page and the menu", () => {
    const store = memory(recordOutcome(newCareer("Thomas Hale", "peer"), "first-command", "gazetted", {}));
    const { flow, lines } = openCareer(store);
    expect(lines.join("\n")).toContain("The Fountain, Plymouth Dock");
    expect(type(flow, "1", "2", "1", "1").text).toContain("THE SUMMONS");
    let r = type(flow, "", "1", "1");          // the summons; the talk with Sir Edmund (T213)
    while (bookOpen(flow)) r = type(flow, "1");  // and marines asked for
    expect(r.text).toMatch(/sergeant's party/);
    expect(r.text).toContain("YOUR ORDERS");
    expect(type(flow, "").text).toContain("THE LETTERS");
    r = type(flow, "");                    // the Gazette page, then the agent's choice
    expect(r.text).toMatch(/1\. Leave the money/);
    expect(type(flow, "9").text).toMatch(/Choose 1 to 3/);
    r = type(flow, "2");                       // borrow: the reply, then the dockyard
    expect(r.text).toMatch(/at five per cent/);
    // Mr Ashby, spoken for, sails; Mr Lisle is moved up (T216).
    expect(r.text).toContain("MR ASHBY GOES");
    r = type(flow, "1");
    expect(personIn(store.now()!, "first-lieutenant")!.short).toBe("Mr Lisle");
    expect(r.text).toContain("THE DOCKYARD");
    expect(store.now()!.path[0]).toBe("dockyard");
    expect(store.now()!.money.debt).toBe(100);
    r = type(flow, "1");                       // the beef condemned; then the defaulter (K5c)
    expect(r.text).toMatch(/Josiah Pengelly/);
    r = type(flow, "1");                       // a dozen lashes: told in words, then Jersey
    expect(r.text).toMatch(/witness punishment/);
    expect(store.now()!.fittings.filter((x) => /launch|cutter/.test(x))).toEqual([]);
    expect(acquaintance(store.now()!, "brockwell")!.regard).toBeLessThan(0);
    // Mission 2's opening scenes (T84, T219): Mont Orgueil, and no pilot asked for, nor taken when he is offered; the cable
    // tier; the chevalier refused; the first lieutenant told all; the chart; the boat to go in at one in the morning.
    expect(r.text).toContain("GOREY  (Gorey roads, Jersey, November 1796)");
    r = type(flow, "");
    expect(r.text).toContain("MONT ORGUEIL  (Mont Orgueil, Jersey, the 24th of November 1796)");
    r = type(flow, "1", "1", "1", "5", "2");
    expect(r.text).toContain("THE PASSENGERS  (The Pelican, Gorey roads, November 1796)");
    r = type(flow, "3", "5", "2", "1");
    expect(r.text).toContain("THE CHART");
    r = type(flow, "2", "2");
    expect(r.text).toMatch(/weighs from Gorey roads/);
    expect(store.now()!.service).toEqual({ berth: "cable-tier", nephew: "refused", told: "all", pilot: "master", hour: "middle-watch" });
    const end = r;
    expect(end.text).toMatch(/A PARTICULAR SERVICE/);
    expect(end.last.then).toEqual({ level: "landing", service: true });
    const c = store.now()!;
    expect(c.path).toEqual(["a-particular-service"]);
    expect(c.letters.at(-1)!.from).toBe("Admiral Sir Edmund Carrow");
  });

  it("papers, at any prompt, shows his papers and leaves him where he was", () => {
    const store = memory(recordOutcome(newCareer("Thomas Hale"), "first-command", "gazetted", {}));
    const { flow } = openCareer(store);
    expect(type(flow, "papers").text).toContain("THE PAPERS OF THOMAS HALE, COMMANDER");
    expect(type(flow, "").text).toMatch(/It was no more than the truth/);
    type(flow, "1", "2", "1", "1");
    expect(type(flow, "").text).toMatch(/Wait until he turns round/);
  });

  it("a career waiting at mission 2 begins its landing night (mission-2-joined.md)", () => {
    const { lines, then } = openCareer(memory({ ...newCareer("Thomas Hale"), path: ["a-particular-service"] }));
    expect(lines.join("\n")).toMatch(/A PARTICULAR SERVICE/);
    expect(then).toEqual({ level: "landing", service: true });
  });
});

describe("an ended career", () => {
  const dismissed = () => {
    const c0 = newCareer("Thomas Hale", "merchant");
    const { checkpoint: _c, ...at } = c0;
    return recordOutcome({ ...c0, checkpoint: at }, "first-command", "dismissed", {});
  };

  it("offers the day again from where it began, the skip, a new career, or the levels", () => {
    const { lines } = openCareer(memory(dismissed()));
    expect(lines.join("\n")).toMatch(/Your career has ended: you were dismissed the service/);
    expect(lines.join("\n")).toMatch(/1\. Play the day again/);
  });

  it("again: the career as it was when the day began, the attempts kept", () => {
    const store = memory(dismissed());
    const { flow } = openCareer(store);
    // Straight to sea, not through the pages again (T83, C2).
    const again = type(flow, "1");
    expect(again.text).toContain("The day again, from daybreak");
    expect(again.last.then).toEqual({ level: "first-command" });
    const c = store.now()!;
    expect(c.ended).toBeUndefined();
    expect(c.path[0]).toBe("first-command");
    expect(c.background).toBe("merchant");
    expect(c.missions["first-command"]!.attempts).toBe(1);
  });

  it("skipped: par, and the interlude begins", () => {
    const store = memory(dismissed());
    const { flow } = openCareer(store);
    expect(type(flow, "2").text).toContain("The Fountain, Plymouth Dock");
    expect(store.now()!.ended).toBeUndefined();
    expect(store.now()!.missions["first-command"]!.outcome).toBe("skipped");
  });

  it("a new career asks his birth again", () => {
    const { flow } = openCareer(memory(dismissed()));
    expect(type(flow, "3").text).toContain("How were you born, sir?");
  });
});

// J6's UAT: after the pickup the career said only "There is no more of the career yet." (mission-2-joined.md, J7 3).
describe("mission 2 closed", () => {
  it("Gorey and Mont Orgueil, Sir Edmund's answer with d'Auvergne's letter, and then there is no more yet (T110)", async () => {
    const { pickupEnded } = await import("../../src/exercise/service.ts");
    const { createWeek } = await import("../../src/exercise/week.ts");
    const week = createWeek(3);
    week.targets.erquy = "destroyed";
    const before: Career = { ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { part: "pickup", landed: "landed", week } };
    const store = memory(pickupEnded(before, "taken-off"));
    const { flow, lines } = openCareer(store);
    // Each question answered with its first choice; a page read goes on with any line.
    const said: string[] = [];
    for (let i = 0, r: FlowResult = { lines: [] }; i < 12 && !r.then; i++) { r = flowLine(flow, "1"); said.push(...r.lines); }
    const all = [...lines, ...said].join("\n");
    expect(all).toMatch(/GOREY ROADS/);
    expect(all).toMatch(/MONT ORGUEIL/);
    expect(all).toMatch(/SIR EDMUND'S LETTER/);
    expect(all).toMatch(/nothing of it goes in\s+the Gazette/);
    expect(all).toMatch(/brought\s+your\s+second\s+service\s+to\s+its\s+end[^]*There is no more of the career yet\.[^]*papers/);
    // Esteem in the service in place of the Gazette, and the letters kept.
    expect(papers(store.now()!).join(" ")).toMatch(/Spoken of in the service: a particular service on the Breton coast, 1796\./);
    expect(store.now()!.letters.at(-1)!.from).toBe("Admiral Sir Edmund Carrow");
  });
});
