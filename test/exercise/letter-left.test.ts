/**
 * Vessels that struck and were left (docs/review/mission-1-newcomer.md, question 3; the user, 2027-01-01): a muddled captain brought four merchantmen to, sent no boat to any of
 * them, and the letter said nothing at all of it. It has one sentence on them now: that they struck, that no boat was sent, and that they were gone when the fog came down.
 */
import { describe, expect, it } from "vitest";
import { newCareer } from "../../src/exercise/career.ts";
import { COMMISSIONED, FOUGHT, ORDERED } from "../../src/exercise/calendar.ts";
import { theDay } from "../../src/exercise/evening.ts";
import { createFirstCommand } from "../../src/exercise/first-command.ts";
import { mattersOf, wordingsOf, wrongOf } from "../../src/exercise/letter-words.ts";
import { DAY, DAYS } from "../support/letter-days.ts";

const c = newCareer("James Darrow", "parson");
const words = (m: "telling" | "fault", d = DAY) => wordingsOf(m, d, c).map((w) => w.words);

/** Days from the one date of the calendar to the other. */
const days = (from: string, to: string) => (Date.parse(`${to} UTC`) - Date.parse(`${from} UTC`)) / 86_400_000;
const plain = (d: string) => d.replace(/^the (\d+)\w+ of (\w+),/, "$1 $2");

describe("how long he had commanded them", () => {
  it("a fortnight by the day on his commission, and less by the day he read it aboard: the letter says not a fortnight", () => {
    expect(days(plain(COMMISSIONED), FOUGHT)).toBe(14);
    expect(days(plain(ORDERED), FOUGHT)).toBe(10); // he had read himself in before these orders were given him
    expect(wordingsOf("dead", DAY, c).map((w) => w.words).join(" ")).toContain("I had not commanded them a fortnight, and I find I knew them all.");
  });
});

describe("the letter on vessels that struck and were left", () => {
  it("the day has them, and not one that a boat was on her way to", () => {
    const w = createFirstCommand(1), cv = (id: string) => w.convoy!.vessels.find((x) => x.id === id)!;
    cv("marie-jeanne").state = "struck"; cv("deux-freres").state = "struck";
    w.boardPrize = { target: "deux-freres" } as unknown as NonNullable<typeof w.boardPrize>;
    w.convoy!.ended = "fog";
    expect(theDay(w)!.left).toEqual(["Marie-Jeanne"]);
  });

  it("it is the fault to be told, where nothing worse is: owned, or with a reason, or left out", () => {
    expect(wrongOf(DAYS.left)).toMatchObject({ kind: "ran", name: "Deux Frères and Providence", many: true });
    const [owned, reason, silent] = words("fault", DAYS.left);
    expect(owned).toBe("The Deux Frères and Providence struck to me also. I ought to have sent a boat to them, and did not, and they were gone when the fog came down.");
    expect(reason).toBe("The Deux Frères and Providence struck to me also. While we were engaged with the escort no boat could be got to them, and they were gone when the fog came down.");
    expect(silent).toBe("");
  });

  it("where the letter has something worse to tell, every wording of the day has the sentence", () => {
    const d = DAYS["colours and left"];
    expect(mattersOf(d)).toContain("fault");
    expect(wrongOf(d)!.kind).toBe("colours");
    for (const w of words("telling", d)) expect(w).toContain("The Marie-Jeanne, Deux Frères and Providence struck to me. No boat was sent to them, and they were gone when the fog came down.");
  });

  it("the day ended by going home, it does not speak of the fog; and a day with none left says nothing", () => {
    expect(words("fault", { ...DAYS.left, ended: "port" })[0]).toBe("The Deux Frères and Providence struck to me also. I ought to have sent a boat to them, and did not, and they are not in my hands.");
    for (const w of words("telling")) expect(w).not.toMatch(/No boat was sent/);
  });

  it("an escort that got away is lost to sight in the fog, and it is no evening fog", () => {
    expect(words("fault")[1]).toBe("The Furet hauled off, and I could not come up with her before she was lost to sight in the fog.");
  });
});
