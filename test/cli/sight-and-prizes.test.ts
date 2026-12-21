/**
 * Playtest (2026-12-11): "what vessels are in sight?", "where are the merchants?" and "how many prizes have we?" had no
 * answer. The master names every vessel the deck can see, how she bears, how far off and what she is to us; the
 * first lieutenant names our prizes and what has struck and is not yet boarded.
 */
import { knownLevel } from "../support/briefed.ts";
import { describe, expect, it } from "vitest";
import { startLevel } from "../../src/cli/game.ts";
import { execute, type Session } from "../../src/cli/session.ts";

function play(): Session {
  const r = knownLevel(startLevel("first-command", { seed: 1, autoPause: "off", station: null, save: null, replay: null }));
  if ("error" in r) throw new Error(r.error);
  return r.session;
}
const say = (s: Session, l: string) => execute(s, l).join("\n");

describe("what is in sight, and our prizes", () => {
  it("the master names each vessel in sight with her bearing and distance", () => {
    const s = play();
    say(s, "wait 1");
    const out = say(s, "what vessels are in sight?");
    expect(out).toMatch(/^Mr Penhallow \(Master\): In sight, sir: /m);
    expect(out).toMatch(/Marie-Jeanne [NESW][^,;]*, [^;]*(?:cables|miles?)/);
    expect(out).toContain("Vigilante");
    expect(say(s, "where are the merchants?")).toMatch(/In sight, sir/);
  });

  it("a struck vessel is said to be struck, and a prize ours; the first lieutenant counts them", () => {
    const s = play();
    expect(say(s, "how many prizes have we?")).toContain("Mr Robert Ashby, first lieutenant: No prizes yet, sir.");
    const mj = s.clock.world.convoy!.vessels.find((x) => x.id === "marie-jeanne")!;
    mj.state = "struck";
    say(s, "wait 1");
    expect(say(s, "how many prizes have we?")).toContain("No prizes yet, sir. The Marie-Jeanne has struck and is not yet boarded.");
    expect(say(s, "what's in sight?")).toMatch(/Marie-Jeanne [^;]*, struck/);
  });

  it("a prize taken is \"our prize\", an escort taken too, and a struck one not yet ours \"struck\" (ticket T24; seed 1)", async () => {
    const { takePrize } = await import("../../src/orders/prizes.ts");
    const s = play(), w = s.clock.world;
    for (const id of ["marie-jeanne", "furet"]) {
      w.convoy!.vessels.find((x) => x.id === id)!.state = "taken";
      takePrize(w, w.ships.find((v) => v.id === id)!);
    }
    w.ships.find((v) => v.id === "furet")!.rulings = { ...(w.ships.find((v) => v.id === "furet")!.rulings ?? {}), beaten: true } as never;
    w.convoy!.vessels.find((x) => x.id === "deux-freres")!.state = "struck";
    say(s, "wait 1");
    const out = say(s, "what vessels are in sight?");
    expect(out).toMatch(/Marie-Jeanne [^;]*, our prize/);
    expect(out).not.toMatch(/Furet [^;]*, struck/);
    expect(out).toMatch(/Deux Frères [^;]*, struck/);
  });
});

// Ticket T30, the playtest: "; A strange sail" with a capital mid-list, and an escaped vessel still in sight named
// twice ("Deux Frères ESE, 4 miles; ... Escaped: ... Deux Frères").
describe("the list of vessels in sight (ticket T30)", () => {
  it("a strange sail mid-list is not capitalised", () => {
    const s = play(), w = s.clock.world;
    say(s, "wait 1");
    const book = w.ships[0]!.known!.list;
    const last = Object.keys(book).filter((id) => w.ships.some((v) => v.id === id)).pop()!;
    book[last]!.named = false;
    const out = say(s, "what vessels are in sight?");
    expect(out).toMatch(/; the strange sail /);
    expect(out).not.toMatch(/; (?:A|The) strange sail/);
  });

  // Ticket T30: "Marie-Jeanne SSE, 0 cables".
  it("a vessel lying close is close aboard, not nought cables off", () => {
    const s = play(), w = s.clock.world, us = w.ships[0]!.ship, mj = w.ships.find((v) => v.id === "marie-jeanne")!.ship;
    say(s, "wait 1");
    Object.assign(mj, { x: us.x + 20, y: us.y - 20 });
    const out = say(s, "what vessels are in sight?");
    expect(out).not.toMatch(/\b0 cables/);
    expect(out).toMatch(/Marie-Jeanne [NESW]+[^;]*, close aboard/);
  });

  // Ticket T30, the playtest: vessels that ran or fell astern dropped out of the list without being named.
  it("a vessel run out of sight in clear air is named as lost to sight", () => {
    const s = play(), w = s.clock.world, us = w.ships[0]!.ship;
    say(s, "wait 1");
    Object.assign(w.ships.find((v) => v.id === "marie-jeanne")!.ship, { x: us.x + 30 * 1852, y: us.y });
    say(s, "wait 1");
    const out = say(s, "what vessels are in sight?");
    expect(out).not.toMatch(/In sight, sir: [^.]*Marie-Jeanne/);
    expect(out).toMatch(/Lost to sight: [^.]*Marie-Jeanne/);
  });

  // T81 (the agent's UAT): "the lugger E by S, 4 miles, escaped" in the in-sight list just after "We've lost the lugger,
  // sir: she's away into the fog". Escaped, she is named once, among the escaped, and not as in sight.
  it("an escaped vessel still in sight is named once, as escaped, not in sight", () => {
    const s = play(), w = s.clock.world;
    say(s, "wait 1");
    w.convoy!.vessels.find((x) => x.id === "marie-jeanne")!.state = "escaped";
    const out = say(s, "what vessels are in sight?");
    expect(out.match(/Marie-Jeanne/g)).toHaveLength(1);
    expect(out).not.toMatch(/In sight, sir: [^.]*Marie-Jeanne/);
    expect(out).toMatch(/Escaped: [^.]*Marie-Jeanne/);
  });

  it("the lists of lost and escaped vessels do not capitalise 'the' mid-sentence", () => {
    const s = play(), w = s.clock.world;
    say(s, "wait 1");
    const book = w.ships[0]!.known!.list;
    for (const id of ["marie-jeanne", "deux-freres"]) { if (book[id]) book[id]!.named = false; w.convoy!.vessels.find((x) => x.id === id)!.state = "escaped"; }
    const out = say(s, "what vessels are in sight?");
    expect(out).toMatch(/Escaped: the /);
    expect(out).not.toMatch(/(?:Escaped|Lost to sight): [^.]*The /);
  });
});
