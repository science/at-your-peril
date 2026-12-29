/**
 * The raid on Erquy's battery with royalist soldiers aboard (docs/design/the-royalists.md, R4): how many came off the
 * beach is an option of the level, and the first lieutenant's plan, the captain's words and the report go by it.
 */
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseArgs } from "../../src/cli/args.ts";
import { main, readGame, resumeGame } from "../../src/cli/play.ts";
import { raidDayOf, raidLevel, raidOptionsFor } from "../../src/cli/raid-level.ts";
import { createSession, execute, type Session } from "../../src/cli/session.ts";
import { councilOpen } from "../../src/cli/raid-deck.ts";
import { hoistOut } from "../../src/orders/boats.ts";
import { placeOf } from "../../src/orders/landing.ts";
import { raidLetter, raidReportWords } from "../../src/present/raid-words.ts";
import { ours, stepWorld } from "../../src/orders/world.ts";
import { describeEvent } from "../../src/present/text.ts";
import { eventSpeaker } from "../../src/present/speaker.ts";

describe("the royalists aboard, an option of the raid (R4)", () => {
  it("--royalists says how many, and none is asked for by default", () => {
    expect(parseArgs(["raid", "--royalists", "60"]).royalists).toBe(60);
    expect(parseArgs(["raid"]).royalists).toBeUndefined();
    expect(() => parseArgs(["raid", "--royalists", "many"])).toThrow(/whole number/);
    expect(() => parseArgs(["raid", "--royalists"])).toThrow(/whole number/);
  });

  it("they are aboard the level's ship, and with none its ground is as it was", () => {
    expect(raidLevel(1).raidGround).not.toHaveProperty("royalists");
    expect(raidLevel(1, { royalists: 0 }).raidGround).toEqual(raidLevel(1).raidGround);
    expect(raidLevel(1, { royalists: 60 }).raidGround!.royalists).toBe(60);
    // Kept apart from the career's day, as the marines are, and passed on where the career gives them.
    expect(raidDayOf({ royalists: 60 })).toBeUndefined();
    expect(raidOptionsFor({ fittings: [] }, { royalists: 60 }).royalists).toBe(60);
  });

  it("the game's header keeps them, so that a game played again has them aboard", async () => {
    const dir = mkdtempSync(join(tmpdir(), "ayp-raid-")), file = join(dir, "raid.jsonl");
    await main(["new", "raid", "--seed", "3", "--royalists", "60", "--game", file], dir);
    const log = readGame(readFileSync(file, "utf8"));
    expect(log.header.royalists).toBe(60);
    expect(resumeGame(log).session.clock.world.raidGround!.royalists).toBe(60);
  });
});

/** The level with so many aboard, a mile off the cove, the cutter alongside; and what the captain says to it. */
function atCouncil(royalists: number, { stove = [], ...opts }: { marines?: number; stove?: string[] } = {}): { s: Session; say: (line: string) => string } {
  const w = raidLevel(2, { royalists, ...opts });
  w.officers.enabled = false;
  for (const b of stove) ours(w).boats.boats[b] = { stage: "stove" } as never;
  const cove = placeOf(w, "cove")!;
  Object.assign(ours(w).ship, { x: cove.x - 1200, y: cove.y - 775 });
  delete w.reckoned;
  if (!hoistOut(w, "first-cutter").ok) throw new Error("no boat");
  for (let i = 0; i < 3600 && ours(w).boats.boats["first-cutter"]?.stage !== "afloat"; i++) stepWorld(w);
  const s = createSession(w, { scenario: "raid", seed: 2, autoPause: "off" });
  return { s, say: (line) => execute(s, line).join("\n") };
}
const plan = (s: Session) => s.clock.world.council!.plan;

describe("the council, with royalists aboard (R4)", () => {
  it("the first lieutenant sends fifty at the most, with twenty of ours, and says that the boats are full", () => {
    const { s, say } = atCouncil(60, { marines: 12 }), said = say("storm the battery");
    expect(plan(s)).toMatchObject({ men: 8, marines: 12, royalists: 50 });
    expect(said).toMatch(/2\. How many: eight men and the twelve marines/);
    expect(said).toMatch(/6\. The royalists: fifty of them, under M\. de Kergoat, in one trip of the boats/);
    expect(said).toMatch(/First lieutenant: I'd leave the other ten aboard, sir: the boats carry seventy, and that fills them\./);
    expect(said).not.toMatch(/trips/);
    say("all the royalists");
    expect(plan(s).royalists).toBe(50);
  });

  it("a boat stove, he sends what goes in one trip, and says how long a second would keep the first of them on the beach", () => {
    const { s, say } = atCouncil(60, { stove: ["second-cutter"] }), said = say("storm the battery");
    expect(plan(s)).toMatchObject({ men: 20, royalists: 35 });
    expect(said).toMatch(/First lieutenant: I'd leave the other twenty-five aboard, sir\. To go back for fifteen more would keep the first of the party about .* upon that beach\./);
    const all = say("all the royalists");
    expect(plan(s).royalists).toBe(50);
    expect(all).toMatch(/6\. The royalists: fifty of them, under M\. de Kergoat, in two trips of the boats/);
    expect(all).toMatch(/Master: The boats carry fifty-five, sir, so it's two trips/);
    expect(all).not.toMatch(/I'd leave the other/);
  });

  it("with few of them, more of ours make up the party that would have gone", () => {
    const { s, say } = atCouncil(4);
    say("storm the battery");
    expect(plan(s)).toMatchObject({ men: 26, royalists: 4 });
  });

  it("with none aboard the council is as it was: five things, and no word of them", () => {
    const { s, say } = atCouncil(0), said = say("storm the battery");
    expect(plan(s)).not.toHaveProperty("royalists");
    expect(said).not.toMatch(/royalist|Kergoat|6\./);
    expect(councilOpen(s.clock.world)!.answers).toEqual(["carry on", "1", "2", "3", "4", "5", "belay"]);
    expect(say("sixty royalists")).toMatch(/Beg pardon/);
  });

  it("changed by number: fifty, half of that, or none; and with a boat stove, one trip or two", () => {
    const { s, say } = atCouncil(120);
    say("storm the battery");
    expect(councilOpen(s.clock.world)!.answers).toContain("6");
    const asked = say("6");
    expect(asked).toMatch(/1\. fifty of them, under M\. de Kergoat, in one trip of the boats/);
    expect(asked).toMatch(/2\. twenty-five of them/);
    expect(asked).toMatch(/3\. none of them/);
    say("2");
    expect(plan(s).royalists).toBe(25);
    const short = atCouncil(40, { stove: ["second-cutter"] });
    short.say("storm the battery");
    expect(short.say("6")).toMatch(/1\. all forty, under M\. de Kergoat, in two trips of the boats[\s\S]*2\. thirty-five of them, under M\. de Kergoat, in one trip/);
  });

  it("said in plain words, at the council", () => {
    const { s, say } = atCouncil(100);
    say("storm the battery");
    const at = (line: string) => { say(line); return plan(s).royalists ?? 0; };
    for (const [line, n] of [["sixty royalists", 50], ["send forty of the royalists", 40], ["take fifty of them", 50], ["half the royalists", 50], ["all of them", 50], ["leave the royalists aboard", 0],
      ["take the royalists", 50], ["no royalists", 0], ["send M. de Kergoat's men", 50], ["thirty of M. de Kergoat's men", 30], ["none of them", 0], ["two hundred royalists", 50]] as const) expect(at(line), line).toBe(n);
    // Left aboard, our own make up the party again.
    say("no royalists");
    expect(plan(s).men).toBe(30);
    say("6");
    expect(at("40")).toBe(40);
    expect(say("sixty royalists")).toMatch(/First lieutenant: Fifty of them is the most I can use, sir/);
  });

  it("said in the order itself", () => {
    for (const [line, n] of [["storm the battery with thirty royalists", 30], ["storm the battery with sixty royalists", 50], ["storm the battery with all the royalists", 50], ["land the party to destroy the battery with forty of the royalists", 40],
      ["send forty royalists to take the battery", 40], ["land the royalists to destroy the battery", 50], ["storm the battery without the royalists", 0], ["send the royalists in", 50], ["land forty royalists at the cove", 40],
      ["send twenty seamen and forty royalists to take the battery", 40]] as const) {
      const { s, say } = atCouncil(100);
      say(line);
      expect(s.clock.world.council, line).toBeDefined();
      expect(plan(s).royalists ?? 0, line).toBe(n);
      if (/destroy/.test(line)) expect(plan(s).work, line).toBe("destroy");
      if (/cove/.test(line)) expect(plan(s).place, line).toBe("cove");
    }
    const { say } = atCouncil(0);
    expect(say("storm the battery with sixty royalists")).toMatch(/We've no royalists aboard, sir\.[\s\S]*1\. Who leads/);
  });

  it("how many there are is told when he asks, before the council and after they have gone", () => {
    const fresh = (n?: number) => createSession(raidLevel(3, n ? { royalists: n } : {}), { scenario: "raid", seed: 3, autoPause: "off" });
    const asks = ["how many royalists have we aboard?", "how many soldiers are aboard?", "how many royalists are there?", "have we any royalists aboard?", "where are the royalists?"];
    for (const line of asks) expect(execute(fresh(60), line).join("\n"), line).toMatch(/Sixty, sir, under M\. de Kergoat.*fifty/);
    expect(execute(fresh(40), asks[0]!).join("\n")).toMatch(/Forty, sir.*all of them/);
    expect(execute(fresh(), asks[0]!).join("\n")).toMatch(/We've no royalists aboard, sir/);
    const s = fresh(60); s.clock.world.raid = { stage: "climb", plan: { royalists: 50 } } as never;
    expect(execute(s, asks[0]!).join("\n")).toMatch(/Ten, sir.*fifty.*with the party/);
  });

  it("the captain is told of them as the level begins, and the written orders do not name them", () => {
    const lines = raidLevel(3, { royalists: 60 }).levelOrders!.lines;
    expect(lines.at(-1)).toMatch(/\(Sixty royalist soldiers are aboard.*no written order.*\)$/);
    expect(lines.join("\n").replace(/\([^()]*\)/g, "")).not.toMatch(/royalist/i);
    expect(raidLevel(3).levelOrders!.lines.join("\n")).not.toMatch(/royalist/i);
  });

  it("the trips and what the boats hold are told when he asks", () => {
    const { say } = atCouncil(60);
    expect(say("how many can the boats carry?")).toMatch(/seventy/i);
    expect(say("how many trips will it take?")).toMatch(/^First lieutenant: One, sir/);
  });

  it("carried on, M. de Kergoat has the first boat, and the captain hears of each trip", () => {
    const { s, say } = atCouncil(60, { stove: ["second-cutter"] });
    say("storm the battery with all the royalists");
    expect(say("carry on")).toMatch(/going down into the boats\. M\. de Kergoat/);
    const said = say("wait 100");
    expect(said).toMatch(/The first of the party are ashore at the/);
    expect(said + say("wait 60")).toMatch(/The boats are back, sir\. Fifty-five are ashore, and the last fifteen are going down into them\./);
    expect(s.clock.world.raid!.loads).toHaveLength(2);
  });
});

describe("the raid played through with royalists, as it is typed", () => {
  it("from the council to the letter: the report tells theirs apart, and the letter has none of them", () => {
    const { s, say } = atCouncil(60);
    s.clock.world.raidGround!.marchS = Infinity; // the troops of the village out of it: what they do is in raid-royalists.test.ts
    for (const k of Object.keys(s.clock.world.raidGround!.marchFrom ?? {})) s.clock.world.raidGround!.marchFrom![k] = Infinity;
    say("have the cables bent"); say("come to an anchor"); // hove to so near, she would be on the drying bank before they were back
    say("storm the battery"); say("carry on");
    let told = "";
    for (let i = 0; i < 12 && !s.clock.world.raidLevel!.ended; i++) told += `${say("wait 20")}\n`;
    expect(s.clock.world.raidLevel!.ended).toBe("back");
    expect(told).toMatch(/First lieutenant: We (?:carried|were beaten back)[\s\S]*(?:royalists|without loss)[\s\S]*M\. de Kergoat/);
    const letter = told.slice(told.indexOf("Your letter to")).replace(/\s+/g, " ");
    expect(letter).toMatch(/^Your letter to the admiral/);
    expect(letter).toMatch(/I sent my first lieutenant with twenty seamen/);
    expect(letter).not.toMatch(/royalist|Kergoat/i);
  });
});

describe("the report, with royalists in the party", () => {
  const D = { name: "the battery on the cape", taken: true, done: true, work: "spike", lost: 12, dead: "brought-off", own: { killed: 1, wounded: 2, taken: 0 }, royalists: { killed: 3, wounded: 6, taken: 0 } };
  it("ours and theirs are told apart, and what was done with the dead", () => {
    const said = raidReportWords(D);
    expect(said).toMatch(/three of ours and nine of the royalists killed and wounded/);
    expect(said).toMatch(/brought our dead off with us/);
    // The deck has heard the firing: what they did not know of was the party, until it was among them.
    expect(said).toMatch(/^We carried the battery on the cape, and were in among the guns before they knew of us, and spiked them, sir\./);
    expect(raidReportWords({ ...D, discovered: true })).toMatch(/^We carried the battery on the cape, though they had seen us coming, and spiked its guns, sir\./);
    expect(raidReportWords({ ...D, dead: "left", taken: false })).toMatch(/had to leave (?:our|the) dead/);
    expect(raidReportWords({ ...D, own: { killed: 0, wounded: 0, taken: 0 }, lost: 9 })).toMatch(/none of ours, and nine of the royalists/);
    expect(raidReportWords({ ...D, royalists: { killed: 3, wounded: 6, taken: 14 }, own: { killed: 1, wounded: 2, taken: 2 } })).toMatch(/[Ss]ixteen .*(?:left|taken)/);
  });
  it("the officer who led them killed or taken, M. de Kergoat's account is brought by the officer of the watch", () => {
    const w = raidLevel(2), d = { ...D, leader: "first-lieutenant", led: "taken" };
    expect(raidReportWords(d)).toMatch(/^The first lieutenant is not come off, sir\. M\. de Kergoat gives this account of it\. /);
    expect(raidReportWords(d)).not.toMatch(/calling his people's names/);
    expect(raidReportWords({ ...d, led: "killed" })).toMatch(/^The first lieutenant is killed, sir\./);
    expect(eventSpeaker({ t: 0, type: "RaidReported", significance: 2, data: d }, w)).toBe("officer-of-the-watch");
    expect(eventSpeaker({ t: 0, type: "RaidReported", significance: 2, data: { ...d, led: undefined } }, w)).toBe("first-lieutenant");
  });
  it("some brought off and the rest lost, he does not say that nobody came down", () => {
    const said = describeEvent({ t: 0, type: "RaidPartyLost", significance: 3, data: { where: "beach", part: true } }, raidLevel(2));
    expect(said).toMatch(/those we had not brought off/);
    expect(said).not.toMatch(/nobody's come down/);
  });
  it("the letter has no royalists in it, neither among those sent nor in the loss", () => {
    const { s, say } = atCouncil(60);
    say("storm the battery"); say("carry on");
    const w = s.clock.world, r = w.raid!;
    r.loads!.forEach((l) => { l.landed = true; });
    Object.assign(r, { stage: "over", taken: true, done: true, lost: 4, fallen: [{ who: "royalist", u: 0.1, off: "raiders" }, { who: "royalist", u: 0.2, off: "raiders" }, { who: "royalist", u: 0.3, off: "raiders" }, { who: "seaman", u: 0.9, off: "raiders" }] });
    for (const l of r.loads!) l.off = l === r.loads![0] ? { officer: 1, marine: 0, seaman: 18, royalist: 41 } : { officer: 0, marine: 0, seaman: 0, royalist: 16 };
    const letter = raidLetter(w).join(" ");
    expect(letter).not.toMatch(/royalist|Kergoat|French gentlem/i);
    expect(letter).toMatch(/with twenty seamen/);
    expect(letter).toMatch(/Our loss is no(?:ne)? killed and one wounded|one wounded/);
    // The officer who led them, if he fell, is named in it, as an officer always was.
    r.fallen!.push({ who: "officer", u: 0.01, off: "raiders" }); r.lost = 5; w.people = [{ role: "first-lieutenant", name: "Mr Henry Lisle", short: "Mr Lisle" }];
    expect(raidLetter(w).join(" ").replace(/\s+/g, " ")).toMatch(/Our loss is [\w -]+ killed and [\w -]+ wounded; and I have to regret the death of Mr Henry Lisle, who led them\./);
  });
});
