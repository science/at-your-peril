/** D'Auvergne's written order for the pilot's channel (the user, 2026-12-29): the facts, as a real order of the time has them, and the task left to the captain. The why of it comes from his officers, the pilot and M. de Kergoat. */
import { describe, expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { ferryWords } from "../../src/present/service-answers.ts";

const lo = pilotsLevel(1).levelOrders!, order = lo.lines.join(" "), notes = lo.notes!.map((n) => n.text).join(" ");

describe("the order for the pilot's channel", () => {
  it("is short: no part of it is over a hundred words", () => {
    for (const l of lo.lines) expect(l.replace(/\n\nGiven.*/s, "").split(/\s+/).length).toBeLessThanOrEqual(100);
    expect(order.split(/\s+/).length).toBeLessThan(340); expect(lo.heads).toHaveLength(lo.lines.length);
  });
  it("has what he must know from it alone: the night and no other, whom to land and to bring off, the signal and its answer, out before the bar shuts, and the log", () => {
    for (const fact of [/28th/, /no other/, /four persons/, /hundred and twenty/, /three flashes/, /half past five/, /one light/, /bar before the ebb/, /[Yy]our log/, /charge of her remains with you/]) expect(order).toMatch(fact);
  });
  it("explains nothing that somebody will tell him", () => { expect(order).not.toMatch(/patrol|disperse|battalion|shot|driven|water for one trip|two hours|so that/i); });
  it("the hour that the water leaves the beach is the master's to give", () => { expect(notes).toMatch(/half past seven.*too little water for a boat to come to (?:the|that) beach/s); });
  it("M. de Kergoat says what becomes of those who are left", () => {
    expect(ferryWords({ load: 16, left: 104, aboard: 16, name: "cutter", how: "again", officer: true })).toMatch(/Kergoat.*disperse and hide.*beaten at daybreak.*three battalions/s);
  });
});
