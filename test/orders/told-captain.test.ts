/**
 * The boats got ready in the pool, and the four landed, by a captain who takes the first answer under every question and otherwise gives the order that he is told (the channel's night played so on the page,
 * 2027-01-01: the four sat in the jolly boat, he was told that they were in the cutter, the order that went with it was refused, and the ship was lost waiting for the tide).
 */
import { describe, expect, it } from "vitest";
import { alertsOf, type Session } from "../../src/cli/session.ts";
import { boatOfficerOf } from "../../src/orders/boat-officer.ts";
import type { World } from "../../src/orders/world.ts";
import { at, four, inPool, say } from "../support/pool.ts";

/** One turn of his: what he says, and what he hears. */
function turn(s: Session, last: string): { said: string; told: string } {
  const q = alertsOf(s).find((a) => a.kind === "question");
  if (q) return { said: `> ${q.answers![0]}\n${say(s, q.answers![0]!)}`, told: "" };
  const what = say(s, "what do I do now?"), told = [...what.matchAll(/\(([^()]+)\)/g)].map((m) => m[1]!).filter((x) => !/^orders|1st Lieut|Master/.test(x))[0]?.split(";")[0]!.trim() ?? "";
  const does = told && told !== last ? `\n> ${told}\n${say(s, told)}` : "";
  return { said: `${what}${does}${alertsOf(s).some((a) => a.kind === "question") ? "" : `\n> next 20\n${say(s, "next 20")}`}`, told: does ? told : "" };
}
function asTold(s: Session, done: (w: World) => boolean, most: number): string {
  let all = "", last = "";
  for (let i = 0; i < most && !done(s.clock.world); i++) { const t = turn(s, last); last = t.told; all += `\n${t.said}`; }
  return all;
}

describe("a captain who does as he is told", () => {
  it("has the four ashore, whichever of the boats they were put into", () => {
    const { s, w } = inPool(at(16, 10)); w.officers.silenced = [];
    say(s, "autopause normal"); const said = asTold(s, () => four(w).where === "ashore", 60);
    expect(four(w).where, said).toBe("ashore");
    expect(said).not.toMatch(/The four are in the .* boat, sir, and go in her/);
  }, 300_000);
});

describe("the four in the jolly boat", () => {
  const seated = () => {
    const { s, w } = inPool(at(16, 10)); say(s, "hoist out the cutter"); say(s, "put the four into the jolly boat");
    for (let i = 0; i < 40 && !(w.shoreParties && JSON.stringify(w.ships[0]!.boats.seats ?? null).includes('"going":0')); i++) say(s, "wait 1");
    const l = w.lanterns![0]!; l.watch = { reported: w.t, at: w.t } as never; l.answered = w.t;
    return { s, w };
  };
  it("are said to be in her, and go in her by the order that names no boat", () => {
    const { s, w } = seated(), what = say(s, "what do I do now?");
    expect(what).toMatch(/passengers are in the jolly boat, sir: are they to go in\?/);
    expect(say(s, "land the passengers at the cove")).toMatch(/The four are in her, and she's shoving off now/); expect(w.ships.find((v) => boatOfficerOf(v)?.landing?.how === "land")?.id).toBe("jolly-boat");
  });
  it("an order that names another boat is told where they are", () => {
    const { s } = seated(); expect(say(s, "land the passengers in the cutter")).toMatch(/The four are in the jolly boat, sir, and go in her\. \(send the jolly boat ashore\)/);
  });
});
