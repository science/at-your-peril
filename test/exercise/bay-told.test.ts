/** What is told of the pilot's bay in a career that has his channel, and was so of the older cove alone (docs/design/the-night-joined.md, "Where the bay lies"): she rides out a blow under the land, and in no cove; and it is the tide and not the moon that puts the boat's hour later from one night to the next. */
import { expect, it } from "vitest";
import { openCareer } from "../../src/cli/career-flow.ts";
import type { CareerStore } from "../../src/cli/saves.ts";
import { newCareer, type Career } from "../../src/exercise/career.ts";
import { anchorageEnded, channelNightEnded, dayInHand, landingEnded, pickupEnded, weekDone } from "../../src/exercise/service.ts";
import { dayDone, type AnchoragePlayed } from "../../src/exercise/week-day.ts";

const atNight = (channel: boolean): Career => ({ ...newCareer("Thomas Hale"), path: ["a-particular-service"], service: { ...(channel ? { channel: true } : {}), pilot: "smuggler" } });
const inWeek = (channel: boolean): Career => (channel ? channelNightEnded(atNight(true), { landed: true, brought: 60 }, 3) : landingEnded(atNight(false), "landed", 3));
const blow = (c: Career, outcome: AnchoragePlayed["outcome"]) => anchorageEnded(dayInHand(c, { kind: "anchorage" }, false), { outcome, killed: 0, cablesLost: 0 });

it.each(["rode-it-out", "dragged", "lost-anchor", "put-to-sea"] as const)("a blow ridden out at anchor (%s) is told as under the land by the bay, and in the cove by the cove", (outcome) => {
  const bay = blow(inWeek(true), outcome), cove = blow(inWeek(false), outcome), said = (c: Career) => `${c.service!.evening} ${dayDone(c.service!.week!.log.at(-1)!, c.service!.week!)}`;
  expect(said(bay)).not.toMatch(/\bcove\b/); expect(said(bay)).toMatch(/under the land/);
  expect(said(cove)).toMatch(/the cove/);
});
it("and so is a day at anchor left half played", () => {
  const words = (c: Career) => openCareer({ where: "", load: () => dayInHand(c, { kind: "anchorage" }, false), save: () => {} } as unknown as CareerStore).lines.join(" ");
  expect(words(inWeek(true))).toContain("The blow, at anchor under the land"); expect(words(inWeek(false))).toContain("The blow, at anchor in the cove");
});
it("the pickup put off, the water serves later in the bay, and the moon sets later at the cove", () => {
  const next = (channel: boolean) => pickupEnded(weekDone(inWeek(channel)), "refused").service!.evening!;
  expect(next(true)).not.toMatch(/moon/); expect(next(true)).toMatch(/water for the boat an hour later/); expect(next(false)).toMatch(/the moon sets an hour later/);
});
