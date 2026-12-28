/** What is told as the channel's night closes (src/present/night-out-words.ts): the men left ashore are not to be fetched another night, and nobody says that they are. */
import { expect, it } from "vitest";
import { pilotsLevel } from "../../src/cli/pilots-level.ts";
import { soldiersOf } from "../../src/orders/ferry.ts";
import { nightOutWords } from "../../src/present/night-out-words.ts";

it("the soldiers left ashore will not come down to that beach again, and he does not say that they will", () => {
  const w = pilotsLevel(1); w.shoreParties!.find((p) => p.kind === "passengers")!.where = "ashore"; soldiersOf(w)!.ferried!.aboard = 22;
  const told = nightOutWords(w).join(" "); expect(told).toMatch(/ninety-eight who are still ashore/); expect(told).toMatch(/not come down to that beach a second time/); expect(told).not.toMatch(/coming back for them/);
});
