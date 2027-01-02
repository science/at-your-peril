/** The painting of what he sees through the glass, while the clock stands still (tools/deck/src/glimpse.ts). */
import { expect, it } from "vitest";
import { upNow } from "../../tools/deck/src/glimpse.ts";

it("is up only while the clock stands still, and once put away does not come back", () => {
  expect(upNow("m3-frigate", true, null)).toBe("m3-frigate");
  expect(upNow("m3-frigate", false, null)).toBeNull();
  expect(upNow(undefined, true, null)).toBeNull();
  expect(upNow("m3-frigate", true, "m3-frigate")).toBeNull();
  expect(upNow("m3-frigate", true, "m3-frigate-far")).toBe("m3-frigate");
});
