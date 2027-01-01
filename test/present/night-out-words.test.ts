/** What is told as the channel's night closes (src/present/night-out-words.ts): the men left ashore are not to be fetched another night, and nobody says that they are. */
import { expect, it } from "vitest";
import { ours } from "../../src/orders/world.ts";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { nightLostWords, nightOutWords } from "../../src/present/night-out-words.ts";

it("the soldiers left ashore have only until daybreak, and nobody says that they will be there again", () => {
  const w = pilotsLevel(1); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; soldiersOf(w)!.ferried!.aboard = 22;
  const told = nightOutWords(w).join(" "); expect(told).toMatch(/ninety-eight who are still ashore/); expect(told).toMatch(/Republicans are hunting/); expect(told).not.toMatch(/to be beaten/); expect(told).not.toMatch(/coming back for them/);
});

// The night of two groundings (a newcomer's play, 2026-12-29): its last page did not say that she had been on the sand, nor that they waited while she lay there. The log
// says nothing of it either, and is meant not to.
it("a ship that lay on the sand while they waited is told of on the last page, and not in the log", () => {
  const w = pilotsLevel(1), four = w.shoreParties!.find((p) => p.kind === "passengers")!, sand = /on the sand from a quarter past six until four o'clock in the morning/;
  w.t = 23 * 3600; four.where = "ashore";
  expect(nightOutWords(w).join(" ")).not.toMatch(/sand/);
  ours(w).layAground = { from: 10 * 3600 + 540, to: 20 * 3600 };
  const told = nightOutWords(w); expect(told.join(" ")).toMatch(sand); expect(told.at(-1)).toMatch(/log/); expect(told.at(-1)).not.toMatch(/sand/);
  four.where = "ship"; w.service!.ended = "refused"; expect(nightLostWords(w).join(" ")).toMatch(sand);
  // Those who waited are those who were left, and nobody else (a night's play, 2027-01-01: all but ten were aboard).
  four.where = "ashore"; const p = soldiersOf(w)!; ours(w).layAground = { from: 10 * 3600 + 540, to: 20 * 3600 }; const waited = (n: number) => { p.ferried!.aboard = n; return nightOutWords(w).join(" "); };
  expect(waited(p.count - 10)).toMatch(/, while ten of the men whom you had come for waited upon the beach\./); expect(waited(p.count - 10)).not.toMatch(/while the men whom/); expect(waited(p.count - 1)).toMatch(/, while one of the men whom/);
  four.where = "ship";
  // A touch, and off again, is no part of it.
  ours(w).layAground = { from: 10 * 3600, to: 10 * 3600 + 300 }; expect(nightLostWords(w).join(" ")).not.toMatch(/sand from/);
});

it("with only a load of them come down to the beach, the last page does not have them all waiting on it", () => {
  const w = pilotsLevel(1); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; soldiersOf(w)!.ferried!.most = 22;
  expect(nightOutWords(w).join(" ")).toMatch(/Twenty-two of the hundred and twenty came down to the beach, and waited for your boats until you were gone\. The rest had not left the wood, and they have only until daybreak/);
});

// Two in three of them hurt (docs/design/the-wounded-first.md; the user, 2026-12-30).
it("the hurt are told of on the last page: those between decks, and those who are still ashore", () => {
  const w = pilotsLevel(1), p = soldiersOf(w)!, f = p.ferried!; w.shoreParties!.find((x) => x.kind === "passengers")!.where = "ashore";
  p.count = 180; f.hurt = 120; delete f.unknown; f.leader = "ashore";
  const at = (n: number) => { f.aboard = n; f.hurtAboard = Math.min(120, n); p.where = n === 180 ? "ship" : "ashore"; return nightOutWords(w).join(" "); };
  // He goes back to his men in the next boat, and nobody has brought him off again: he can have given the captain nobody's name (a night's play, 2027-01-01).
  expect(at(91)).toMatch(/Ninety-one of the hundred and eighty are aboard, all of them hurt or sick.*step over.*the three sisters/); expect(at(91)).toMatch(/eighty-nine are still ashore, twenty-nine of them hurt/); expect(at(91)).not.toMatch(/Kergoat has been round|names of/);
  f.leader = "aboard";
  expect(at(91)).toMatch(/M\. de Kergoat has been round.*names of the eighty-nine who are still ashore, twenty-nine of them hurt/);
  expect(at(123)).toMatch(/hundred and twenty who are hurt or sick.*the three sound men/); expect(at(123)).toMatch(/names of the fifty-seven who are still ashore, all of them sound/);
  expect(at(180)).toMatch(/the sixty sound men.*M\. de Kergoat.*takes a lantern/); expect(at(180)).not.toMatch(/still ashore/);
});
it("where the captain refused them, that is why there is nobody, and not the tide (orders/kergoat-leave.ts)", () => {
  const w = pilotsLevel(1), p = soldiersOf(w)!, f = p.ferried!; w.shoreParties!.find((x) => x.kind === "passengers")!.where = "ashore";
  p.count = 180; f.hurt = 120; delete f.unknown; f.leave = { stage: "refused", at: w.t, off: true, ashore: true };
  const said = nightOutWords(w).join(" "); expect(said).toMatch(/M\. de Kergoat and his men, the hurt and the sound together, are back in the wood/); expect(said).not.toMatch(/until the tide left/);
});
it("a night lost before any of them could tell it: it is heard afterwards how many they were", () => {
  const w = pilotsLevel(1); w.service!.ended = "refused";
  expect(nightLostWords(w).join(" ")).toMatch(/a hundred and eighty of them.*hurt/);
});
