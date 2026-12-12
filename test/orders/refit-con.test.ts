/**
 * Ticket T26 (the playtest, seed 3 real, 10:09): "haul off and refit" hands the ship to the master, so the con
 * and his intentions say he has her and what he is about; he orders the turn away once, not again each step
 * while the wear is in hand (the wheel shot away, it was ordered afresh every half second); and an enemy
 * coming within reach while he refits is told, hove to with an offer to stand away again.
 */
import { describe, expect, it } from "vitest";
import { KNOT } from "../../src/core/units.ts";
import { createTrial } from "../../src/exercise/trials.ts";
import { conOf } from "../../src/orders/con.ts";
import { answerInquiry } from "../../src/orders/officers.ts";
import { issueOrder } from "../../src/orders/orders.ts";
import { beatToQuarters } from "../../src/orders/quarters.ts";
import { rulingsOf } from "../../src/orders/rulings.ts";
import { reachOf } from "../../src/orders/tactics.ts";
import { ours, type GameEvent, type World } from "../../src/orders/world.ts";
import { intentions, whoHasTheShip } from "../../src/present/con.ts";
import { describeEvent } from "../../src/present/text.ts";
import { outOfAction } from "../../src/trials/damaged.ts";
import { sail } from "./support.ts";

const circe = (w: World) => w.ships.find((v) => v.id === "circe")!;
const reach = (w: World) => reachOf(circe(w).cls).long;
const said = (w: World, es: GameEvent[], type: string) => es.filter((e) => e.type === type).map((e) => describeEvent(e, w));

/** The sham fight at quarters, the Apollo cut about aloft, and the Circe lying to (no mind of her own) `share` of her long reach off, bearing `bearing`. */
function cutAboutHer(share: number, bearing = 0): World {
  const w = createTrial("sham-fight", 1, { par: false });
  const a = ours(w), c = circe(w), b = (bearing * Math.PI) / 180;
  delete c.officer;
  issueOrder(w, { kind: "heave-to" }, c);
  c.ship.x = a.ship.x + share * reach(w) * Math.sin(b); c.ship.y = a.ship.y + share * reach(w) * Math.cos(b); c.ship.u = 0; c.ship.v = 0;
  a.ship.heading = 90; a.ship.u = 5 * KNOT;
  issueOrder(w, { kind: "steer", heading: 90 });
  beatToQuarters(w);
  w.officers.silenced.push("spares-below", "spare-wanted", "refit-wanted");
  outOfAction(a.ship, ["fore-topsail", "main-topsail"]);
  rulingsOf(a).cut = [{ group: "fore", done: 0 }, { group: "main", done: 0 }, { group: "mizzen", done: 0 }];
  return w;
}

describe("the con while hauling off to refit (T26)", () => {
  it("standing away, the master has the ship and says what he is about", () => {
    const w = cutAboutHer(0.8);
    issueOrder(w, { kind: "refit" });
    expect(conOf(w)).toMatchObject({ helm: "master", sails: "master", helmWork: "refit", sailWork: "refit" });
    expect(intentions(w)).toBe("Sir, I intend to stand away from Circe out of her reach, then heave to and refit.");
    expect(whoHasTheShip(w)).toBe("I have the ship, sir. I intend to stand away from Circe out of her reach, then heave to and refit.");
  });

  it("hove to, he lies to while the work is done; refitted, the ship is the captain's again", () => {
    const w = cutAboutHer(2);
    issueOrder(w, { kind: "refit" });
    expect(ours(w).order?.refit).toBe("lying-to");
    expect(intentions(w)).toBe("Sir, I intend to lie to while the new sails are bent and the rigging knotted, and report her refitted.");
    sail(w, 90 * 60, (types) => types.includes("Refitted"));
    expect(conOf(w)).toMatchObject({ helm: "captain", sails: "captain" });
  });
});

describe("the turn away is ordered once (T26)", () => {
  it("with the wheel shot away and the wear slow, it is not begun again each step", () => {
    const w = cutAboutHer(0.8, 90), a = ours(w);
    rulingsOf(a).wheel = { tackles: w.t + 600, repaired: w.t + 1200 };
    issueOrder(w, { kind: "refit" });
    sail(w, 5);
    const m = a.crew.manoeuvre;
    expect(m?.kind).toBe("wear");
    sail(w, 30);
    expect(a.crew.manoeuvre).toBe(m);
  });
});

describe("an enemy within reach while he refits (T26)", () => {
  it("hove to, the master says she is closing and offers to stand away again; yes is the refit order, and he stands away", () => {
    const w = cutAboutHer(2), a = ours(w);
    issueOrder(w, { kind: "refit" });
    expect(a.order?.refit).toBe("lying-to");
    const c = circe(w);
    c.ship.x = a.ship.x; c.ship.y = a.ship.y + 0.8 * reach(w);
    const es = sail(w, 120, (types) => types.includes("Inquiry"));
    expect(said(w, es, "Inquiry")).toEqual([expect.stringMatching(/^Master: Circe's within reach of us, sir, \w+(?: and a half)? cables? off\. Shall I stand away out of her reach\?$/)]);
    const yes = answerInquiry(w, true);
    expect(yes).toEqual({ kind: "refit" });
    issueOrder(w, yes!);
    expect(a.order?.refit).toBe("opening");
  });

  it("standing away and not getting clear of her, he says so once, and goes on", () => {
    const w = cutAboutHer(0.8), a = ours(w);
    issueOrder(w, { kind: "refit" });
    a.order!.refitFrom = w.t - 10 * 60;
    const es = sail(w, 120);
    expect(said(w, es, "Remark")).toEqual(["Master: Circe's keeping within reach of us, sir: I'll not get clear of her to refit while she follows."]);
    expect(a.order?.refit).toBe("opening");
  });
});
