/** What is told as the channel's night closes (src/present/night-out-words.ts): the men left ashore are not to be fetched another night, and nobody says that they are. */
import { expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { nightOutWords } from "../../src/present/night-out-words.ts";

it("the soldiers left ashore have only until daybreak, and nobody says that they will be there again", () => {
  const w = pilotsLevel(1); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; soldiersOf(w)!.ferried!.aboard = 22;
  const told = nightOutWords(w).join(" "); expect(told).toMatch(/ninety-eight who are still ashore/); expect(told).toMatch(/the wood is to be beaten at daybreak/); expect(told).not.toMatch(/coming back for them/);
});
