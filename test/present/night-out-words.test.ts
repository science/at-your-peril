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
  // A touch, and off again, is no part of it.
  ours(w).layAground = { from: 10 * 3600, to: 10 * 3600 + 300 }; expect(nightLostWords(w).join(" ")).not.toMatch(/sand from/);
});

it("with only a load of them come down to the beach, the last page does not have them all waiting on it", () => {
  const w = pilotsLevel(1); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; soldiersOf(w)!.ferried!.most = 22;
  expect(nightOutWords(w).join(" ")).toMatch(/Twenty-two of the hundred and twenty came down to the beach, and waited for your boats until you were gone\. The rest had not left the wood, and they have only until daybreak/);
});
