/**
 * The week played at the terminal (docs/design/the-week.md, model 9; WK9; chosen by place since T227,
 * the-council.md, C1): each morning's report and the bay place by place, what is known and may be done at each, the
 * evening's report, the master's question on a lee-shore day, and the week's end.
 */
import { describe, expect, it } from "vitest";
import { createWeek } from "../../src/exercise/week.ts";
import { playedInHand } from "../../src/exercise/service.ts";
import { openWeek, weekLine, weekLines, weekOpen } from "../../src/cli/week-flow.ts";
import { royalistsOf } from "../../src/exercise/royalists.ts";

const text = (ls: string[]) => ls.join("\n");
/** The offing, the first of what is offered apart from the places. */
const OFFING = "7";

/** A week opened at a seed with every day a moderate westerly. */
function westerly(seed = 1) {
  const r = openWeek(seed, { three: false });
  r.flow.week.weather = r.flow.week.weather.map(() => ({ from: 270, force: 4 }));
  return r;
}

describe("the week at the terminal", () => {
  it("opens on the first morning: the date, the master and the first lieutenant, and the bay place by place", () => {
    const { lines } = westerly();
    expect(text(lines)).toMatch(/The Pelican lies in the offing at first light/);
    expect(text(lines)).toMatch(/THE MORNING OF WEDNESDAY 30 NOVEMBER 1796 {2}\(day 1 of 6\)/);
    expect(text(lines)).toMatch(/Master: The wind's/);
    expect(text(lines)).toMatch(/What are your orders for the day, sir\?/);
    const said = text(lines).replace(/\s+/g, " ");
    expect(said).toMatch(/She lies in the offing; .*the night of Tuesday 6 December/);
    expect(said).toMatch(/1\. Bréhat, 24 miles northwest by west of the cove: about seven and a half hours from here, beating to windward\. .*2\. Saint-Quay.*3\. Saint-Brieuc.*4\. Erquy, 1 mile east-southeast of the cove: about four hours from here\..*5\. Fréhel.*6\. Saint-Cast/);
    expect(said).toMatch(/7\. Lie in the offing, out of sight of the land\./);
    expect(said, "what may be done at a place is not in the list").not.toMatch(/\d\. (Show|Look|Raid)/);
    expect(lines.length, "a screen or so, the opening and the first morning's words with it").toBeLessThan(60);
  });

  it("a week begun with royalist soldiers aboard, or on a coast that was warned, says so at its opening, and without them says nothing (the-royalists.md)", () => {
    const opening = (as?: Parameters<typeof openWeek>[1]) => text(openWeek(3, as).lines).split("THE MORNING OF")[0]!.replace(/\s+/g, " ");
    expect(opening()).not.toMatch(/soldier|Kergoat|sand/);
    expect(opening({ royalists: royalistsOf(100) })).toMatch(/M\. de Kergoat.*a hundred.*[Tt]wenty/);
    expect(opening({ royalists: royalistsOf(120) })).not.toMatch(/left|behind/);
    expect(opening({ royalists: royalistsOf(0) })).toMatch(/hundred and twenty.*still there/);
    expect(opening({ royalists: royalistsOf(16), alarmed: true })).toMatch(/sixteen.*until it was light/);
    expect(openWeek(3, { royalists: royalistsOf(16), alarmed: true }).flow.week).toMatchObject({ alarmed: true, royalists: { came: 16, left: 104 } });
  });

  it("a place chosen by number or name shows what is known there and what may be done, with a way back", () => {
    const { flow } = westerly();
    const said = text(weekLine(flow, "4").lines).replace(/\s+/g, " ");
    expect(said).toMatch(/ERQUY.*By the chart: A lookout post and a battery on the Cap d'Erquy.*Nobody has looked into the harbours of Erquy and Dahouët yet\./);
    expect(said).toMatch(/1\. Show her off Erquy\. 2\. Look into Erquy\. 3\. Look into Dahouët\. 4\. Raid the battery on the Cap d'Erquy\. 5\. Back to the chart/);
    expect(text(weekLine(flow, "5").lines)).toMatch(/1\. Bréhat/);
    expect(text(weekLine(flow, "erquy").lines)).toMatch(/ERQUY/);
    expect(text(weekLine(flow, "binic").lines), "from one place to another").toMatch(/SAINT-QUAY/);
    expect(text(weekLine(flow, "back").lines)).toMatch(/1\. Bréhat/);
    expect(flow.week.day).toBe(1);
    weekLine(flow, "4");
    expect(text(weekLine(flow, "3").lines).replace(/\s+/g, " ")).toMatch(/THE EVENING .*We looked into Dahouët at noon/);
    expect(flow.week.day).toBe(2);
  });

  it("takes the day's choice typed outright, from the chart or from another place", () => {
    const { flow } = westerly();
    expect(text(weekLine(flow, "look into binic").lines)).toMatch(/We looked into Binic at noon/);
    weekLine(flow, "1");
    expect(text(weekLine(flow, "lie in the offing").lines)).toMatch(/A quiet day in the offing/);
  });

  it("lists a place she cannot reach with the master's reason, and offers only to stand for it through the night (T227)", () => {
    const { flow } = westerly();
    flow.week.station = "saint-cast";
    flow.week.weather[0] = { from: 270, force: 6 };
    const morning = text(weekLine(flow, "back").lines).replace(/\s+/g, " ");
    expect(morning).toMatch(/1\. Bréhat, 24 miles northwest by west of the cove: out of reach today\. Master: About eleven and a half hours' beating to windward, sir/);
    for (const l of ["1", "raid brehat"]) expect(text(weekLine(flow, l).lines), l).toMatch(/Master: About eleven/);
    expect(flow.week.day).toBe(1);
    expect(text(weekLine(flow, "1").lines), "a number is now one of what may be done there").toMatch(/We kept the sea all day/);
    expect(flow.week.station).toBe("brehat");
  });

  it("tells the sheet's page where the week stands: the chart, the question asked, and the evening before", () => {
    const { flow } = westerly();
    expect(weekOpen(flow)).toMatchObject({ key: "1", chart: { day: 1 }, says: expect.arrayContaining(["Raid the battery on the Cap d'Erquy."]) });
    expect(weekOpen(flow)!.days).toBeUndefined();
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    weekLine(flow, "raid fort-la-latte");
    expect(weekOpen(flow)).toMatchObject({ key: "1 questioned", question: { words: [expect.stringMatching(/^Master: With the wind where it is/)], answers: ["Stand in all the same.", "Keep the sea."] }, says: ["1", "2"] });
    weekLine(flow, "2");
    expect(weekOpen(flow)).toMatchObject({ key: "2", days: [{ date: "Wednesday 30 November", words: expect.stringMatching(/A quiet day/) }] });
  });

  it("a choice is reported that evening, and the next morning follows", () => {
    const { flow, lines } = westerly();
    expect(text(lines).replace(/\s+/g, " ")).toMatch(/First lieutenant: We have six days before the pickup, sir.* Showing her off a place, we stand in by day to be seen/);
    const r = weekLine(flow, OFFING);
    expect(text(r.lines), "said once").not.toMatch(/Showing her off a place/);
    expect(text(r.lines)).toMatch(/THE EVENING/);
    expect(text(r.lines)).toMatch(/First lieutenant: A quiet day in the offing/);
    expect(text(r.lines)).toMatch(/THE MORNING OF THURSDAY 1 DECEMBER 1796 {2}\(day 2 of 6\)/);
    expect(r.then).toBeUndefined();
  });

  it("asks again for a number it cannot take, and the day does not pass", () => {
    const { flow } = westerly();
    for (const l of ["the battery", "9", "0", ""]) expect(text(weekLine(flow, l).lines), l).toMatch(/^\(A place, by its number or its name, or 7 to lie in the offing/);
    expect(flow.week.day).toBe(1);
  });

  it("on a day blowing onto the land the master questions standing in; keeping the sea is the offing", () => {
    const { flow } = westerly();
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    const q = weekLine(flow, "show her off brehat");
    expect(text(q.lines)).toMatch(/Master: With the wind where it is, sir, I'd keep her off the land today\./);
    expect(flow.week.day).toBe(1);
    const r = weekLine(flow, "2");
    expect(text(r.lines)).toMatch(/A quiet day in the offing/);
    expect(flow.week.day).toBe(2);
  });

  it("on such a day, the captain's word stands: she goes in", () => {
    const { flow } = westerly();
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    weekLine(flow, "show her off brehat");
    const r = weekLine(flow, "1");
    expect(text(r.lines)).toMatch(/We stood in off Bréhat/);
  });

  it("the master's question may be answered by going back to the chart", () => {
    const { flow } = westerly();
    flow.week.weather[0] = { from: 0, force: 6, blow: true };
    weekLine(flow, "raid erquy");
    expect(text(weekLine(flow, "back").lines)).toMatch(/1\. Bréhat/);
    expect(flow.questioned).toBeUndefined();
    expect(flow.week.day).toBe(1);
  });

  it("tells the sheet's page the same question of a raid, and takes its answers", () => {
    const { flow } = westerly();
    weekLine(flow, "raid fort-la-latte");
    expect(weekOpen(flow)).toMatchObject({
      key: "1 asking", question: { of: "Raid Fort-la-Latte.", words: expect.arrayContaining([expect.stringMatching(/Will you settle with us/)]), answers: [expect.stringMatching(/^Settle with your officers/), expect.stringMatching(/^Leave all of it to them/), expect.stringMatching(/^Back/)] }, says: ["1", "2", "3"],
    });
    weekLine(flow, "3");
    expect(weekOpen(flow)).toMatchObject({ key: "1" });
    expect(weekOpen(flow)!.question).toBeUndefined();
    weekLine(flow, "raid fort-la-latte");
    weekLine(flow, "2");
    expect(weekOpen(flow)).toMatchObject({ key: "2", days: [{ night: true, note: expect.stringMatching(/in his own way/), words: expect.stringMatching(/^First lieutenant: I /) }] });
  });

  it("ends on the seventh morning with the week's report, and goes back to the menu", () => {
    const { flow } = westerly();
    let r = weekLine(flow, OFFING);
    for (let i = 0; i < 5; i++) r = weekLine(flow, OFFING);
    expect(text(r.lines)).toMatch(/THE WEEK'S END/);
    expect(text(r.lines)).toMatch(/The morning of Tuesday 6 December 1796: the week is done\./);
    expect(r.then).toEqual({ menu: true });
  });

  it("quit leaves the week for the menu", () => {
    const { flow } = westerly();
    expect(weekLine(flow, "quit").then).toEqual({ menu: true });
  });
});

// The user's playtest, 2026-12-25 (T233): credited with destroying Fort-la-Latte, and could not tell how. "We can engage in metagaming here: we can
// identify that you can choose to play the raid or leave it to chance."
describe("how a raid is to be done", () => {
  const flat = (lines: string[]) => text(lines).replace(/\s+/g, " ");
  const career = (inHand = true) => { const { flow } = westerly(); if (inHand) flow.inHand = playedInHand; flow.firstLieutenant = "Mr Ashby"; return flow; };

  it("no raid on any battery is settled by choosing it: it asks first, outside the story", () => {
    for (const where of ["brehat", "saint-quay", "saint-brieuc", "erquy", "fort-la-latte"]) for (const inHand of [true, false]) {
      const flow = career(inHand);
      const r = weekLine(flow, `raid ${where}`);
      expect(flat(r.lines), where).toMatch(where === "erquy" ? /Leave it to chance: your first lieutenant, Mr Ashby, leads it, the dice decide, and you hear of it this evening\./ : /Leave all of it to them: your first lieutenant, Mr Ashby, leads the party in his own way, and you hear of it when it is over\./);
      expect(flow.week.day, where).toBe(1);
      expect(flow.play).toBeUndefined();
    }
  });

  // Question 35 of the night of 2026-12-27: the pickup is from the cove under that cape, and nobody said so where the raid is chosen.
  it("of a raid at Erquy the first lieutenant says, once, that it rouses the cove; and there is still the way back", () => {
    const ROUSES = /First lieutenant: The cove is under that same cape, sir/;
    const flow = career(), asked = flat(weekLine(flow, "raid erquy").lines);
    expect(asked).toMatch(ROUSES);
    expect(asked.indexOf("First lieutenant"), "before the question outside the story").toBeLessThan(asked.indexOf("(Outside the story)"));
    expect(weekOpen(flow)!.question!.words[0], "the chart's page is told it too, however often it asks").toMatch(ROUSES);
    expect(weekOpen(flow)!.question!.words[0]).toMatch(ROUSES);
    expect(flat(weekLine(flow, "back").lines)).toMatch(/1\. Bréhat/);
    expect(flow.week.day).toBe(1);
    expect(flat(weekLine(flow, "raid erquy").lines), "said once").not.toMatch(ROUSES);
    expect(JSON.stringify(weekOpen(flow)!.question!.words)).not.toMatch(ROUSES);
  });

  it("he says it after the master's question on a lee shore, and of no other battery; and with him away the master says it", () => {
    const lee = career(); lee.week.weather[0] = { from: 0, force: 4 };
    expect(flat(weekLine(lee, "raid erquy").lines)).not.toMatch(/that same cape/);
    expect(flat(weekLine(lee, "1").lines)).toMatch(/that same cape/);
    for (const where of ["fort-la-latte", "saint-brieuc"]) expect(flat(weekLine(career(), `raid ${where}`).lines), where).not.toMatch(/that same cape/);
    const away = career(); away.week.officers = [{ role: "first-lieutenant", fate: "wounded", until: 5 }];
    expect(flat(weekLine(away, "raid erquy").lines)).toMatch(/Master: The cove is under that same cape/);
  });

  it("the battery on the Cap d'Erquy may be played, by day or by night; or left to chance", () => {
    const flow = career(), asked = flat(weekLine(flow, "raid erquy").lines);
    expect(asked).toMatch(/1\. Play it.* 2\. Leave it to chance.* 3\. Back to the chart of the bay/);
    expect(flat(weekLine(flow, "1").lines)).toMatch(/by day or by night\?/);
    expect(weekLine(flow, "2").then).toEqual({ level: "raid-night", service: true });
    const chance = career();
    weekLine(chance, "raid erquy");
    const r = weekLine(chance, "2");
    expect(r.then).toBeUndefined();
    expect(chance.week.log[0]).toMatchObject({ how: "reported", choice: { kind: "raid", battery: "erquy" } });
  });

  it("back from by day or by night is the question before it, and from that the chart", () => {
    const flow = career();
    weekLine(flow, "raid erquy"); weekLine(flow, "play it");
    expect(flat(weekLine(flow, "back").lines)).toMatch(/Leave it to chance/);
    expect(flat(weekLine(flow, "back").lines)).toMatch(/1\. Bréhat/);
    expect(flow.asking).toBeUndefined();
  });

  it("on a battery that cannot be played it is the first lieutenant who asks, and it may be settled with him or left to him (T227)", () => {
    const flow = career(), asked = flat(weekLine(flow, "raid fort-la-latte").lines);
    expect(asked).toMatch(/Fort-la-Latte, sir, tonight\. Will you settle with us how it's to be done\?.*1\. Settle with your officers.* 2\. Leave all of it to them.* 3\. Back to the chart of the bay/);
    expect(flat(weekLine(flow, "play it").lines)).toMatch(/^\(1 to settle how it is done, 2 to leave it to them/);
    expect(flow.week.day).toBe(1);
  });

  it("the evening says who led it, by name, of one that was left to them", () => {
    const flow = career();
    weekLine(flow, "raid fort-la-latte");
    const r = flat(weekLine(flow, "leave it to chance").lines);
    expect(r).toMatch(/THE NIGHT \(Your first lieutenant, Mr Ashby, led the raid on Fort-la-Latte, in his own way\. You were aboard your ship\.\) First lieutenant: I /);
  });

  it("with the first lieutenant hurt, the second leads it; with both of them hurt, the master's mate, and there is nobody to settle it with", () => {
    const flow = career();
    flow.week.officers = [{ role: "first-lieutenant", fate: "wounded", until: 5 }];
    expect(flat(weekLine(flow, "raid fort-la-latte").lines)).toMatch(/2\. Leave all of it to them: your second lieutenant, Mr Lisle, leads the party/);
    expect(flat(weekLine(flow, "2").lines)).toMatch(/\(Your second lieutenant, Mr Lisle, led the raid on Fort-la-Latte, in his own way\. You were aboard your ship\.\) Master: The second lieutenant /);
    const both = career();
    both.week.officers = [{ role: "first-lieutenant", fate: "wounded", until: 5 }, { role: "second-lieutenant", fate: "wounded", until: 5 }];
    const asked = flat(weekLine(both, "raid fort-la-latte").lines);
    expect(asked).toMatch(/1\. Leave all of it to them: the master's mate leads the party.* 2\. Back/);
    expect(asked).not.toMatch(/Settle with your officers/);
    expect(flat(weekLine(both, "7").lines)).toMatch(/^\(1 to leave it to them, 2 or back/);
    expect(flat(weekLine(both, "1").lines)).toMatch(/The master's mate led the raid on Fort-la-Latte/);
  });

  it("in force 6 the question warns that no boat can land, and left to chance nobody is sent", () => {
    const flow = career();
    flow.week.weather[0] = { from: 270, force: 6 };
    expect(flat(weekLine(flow, "raid erquy").lines)).toMatch(/It blows a strong breeze, force 6\. In force 6 or more no boat can land a party on this coast/);
    const r = flat(weekLine(flow, "2").lines);
    expect(r).toMatch(/nobody was sent, and nobody's hurt/i);
    expect(flow.week.log[0]).toMatchObject({ how: "reported", outcome: "withdrawn" });
  });

  it("in force 5 there is no such warning", () => {
    const flow = career();
    flow.week.weather[0] = { from: 270, force: 5 };
    expect(flat(weekLine(flow, "raid erquy").lines)).not.toMatch(/no boat can land/);
  });
});

describe("the first morning", () => {
  it("counts the days to the pickup from the night they were landed (T242, P7: landed on the 28th, it said six for seven)", () => {
    expect(weekLines({ week: createWeek(3, 28) }).join(" ").replace(/\s+/g, " ")).toMatch(/landed at the cove last night; in seven days she goes back for them/);
    expect(weekLines({ week: createWeek(3, 29) }).join(" ").replace(/\s+/g, " ")).toMatch(/landed at the cove last night; in six days she goes back for them/);
  });
});
