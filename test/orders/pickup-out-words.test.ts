/** The pickup's last page (src/present/pickup-out-words.ts): one for each way its night can end, at the older cove and in the pilot's bay. */
import { describe, expect, it } from "vitest";
import { pickupLevel, type PickupNight } from "../../src/cli/landing-level.ts";
import { pickupBayLevel } from "../../src/cli/pickup-bay-level.ts";
import { pickupOutWords } from "../../src/present/pickup-out-words.ts";
import { ours, type World } from "../../src/orders/world.ts";

type Ended = NonNullable<NonNullable<World["service"]>["ended"]>;
function over(make: (night: PickupNight) => World, night: PickupNight, ended: Ended, set: (w: World) => void = () => {}): string {
  const w = make(night);
  w.sky = { dark: true, moonUp: false };
  w.service!.ended = ended;
  set(w);
  return pickupOutWords(w).join("\n");
}
const aboard = (w: World) => { w.shoreParties![0]!.where = "ship"; };

describe("the pickup's last page", () => {
  for (const [name, make] of [["the older cove", (n: PickupNight) => pickupLevel(1, n)], ["the pilot's bay", (n: PickupNight) => pickupBayLevel(1, n)]] as const) {
    it(`tells each way the night can end at ${name}`, () => {
      expect(over(make, 6, "taken-off", aboard)).toMatch(/The four passengers are in your cabin/);
      expect(over(make, 6, "refused", (w) => { w.lanterns![0]!.answer = 2; w.lanterns![0]!.answered = w.t; })).toMatch(/have had your two lights.*again tomorrow night/);
      expect(over(make, 7, "left-ashore", (w) => { w.lanterns![0]!.answer = 1; w.lanterns![0]!.answered = w.t; })).toMatch(/one light from you, and no boat/);
      expect(over(make, 8, "left-ashore")).toMatch(/seen no light from the shore/);
      expect(over(make, 9, "left-ashore")).toMatch(/last of the four nights/);
      expect(over(make, 6, "left-ashore", (w) => { ours(w).ship.aground = { bottom: "sand", lacking: 1 } as never; })).toMatch(/She is fast.*four who are ashore/);
    });
  }
  it("counts three when the nephew is dead, and speaks of the tide only where it matters", () => {
    expect(over((n) => pickupBayLevel(1, n, {}, { nephewKilled: true }), 6, "taken-off", aboard)).toMatch(/The three passengers/);
    expect(over((n) => pickupBayLevel(1, n), 6, "refused")).toMatch(/tide will serve/);
    expect(over((n) => pickupLevel(1, n), 6, "refused")).not.toMatch(/tide/);
  });
  it("left after daybreak, the next night is tonight", () => {
    expect(over((n) => pickupBayLevel(1, n), 7, "left-ashore", (w) => { w.sky = { dark: false, moonUp: false }; })).toMatch(/off the cove again tonight, .* later than it did last night/);
  });
  it("says nothing before the night is over", () => { expect(pickupOutWords(pickupBayLevel(1))).toEqual([]); });
});
