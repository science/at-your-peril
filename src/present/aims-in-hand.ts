/**
 * The captain's orders in hand that want an outcome (kept.ts, T247), in words: what was wanted, and how it stands. Shown with his
 * written orders, on the page and in the text game. Only what he has ordered: a boat coming back of herself is not among them.
 */
import { toHoistIn, toVeer } from "../crew/boats.ts";
import { anchorName } from "../ship/ground-tackle.ts";
import { courseWords } from "../core/angles.ts";
import { boatDistanceWords, boatOfficerOf, BOAT_KEEP_MILES } from "../orders/boat-officer.ts";
import { lyingFast } from "../orders/anchor-watch.ts";
import { boatName, boatVessel } from "../orders/boats.ts";
import { tackleOf } from "../orders/anchors.ts";
import { ANCHORS, type KeptAim } from "../orders/kept.ts";
import { partyOf } from "../orders/landing.ts";
import type { PrizeStep } from "../orders/prizes.ts";
import { comingBackNow, unansweredTo } from "../orders/seeing-done.ts";
import { LINE } from "../orders/to-the-line.ts";
import { ours, type World } from "../orders/world.ts";
import { runInHand } from "./keep-on-words.ts";
import { minutesWords } from "./view.ts";

export interface AimWords { id: string; at: number; words: string; stands: string }

function stepWords(world: World, step: PrizeStep): string {
  const who = (id: string) => (id === "us" || id === ours(world).id ? "us" : `the ${world.ships.find((v) => v.id === id)?.ship.name ?? "vessel"}`);
  switch (step.kind) {
    case "follow": return "to follow us";
    case "heave-to": return "to lie to";
    case "course": return `to steer ${courseWords(step.heading)}${step.miles ? ` for ${boatDistanceWords(step.miles)}` : ""}`;
    case "keep-from": return `to keep ${boatDistanceWords(step.miles ?? BOAT_KEEP_MILES)} from ${who(step.vessel)}`;
    case "lie-by": return `to lie by ${who(step.vessel)}`;
    default: return "to do as she was signalled";
  }
}

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

function boatStands(world: World, a: KeptAim): string {
  const o = boatOfficerOf(boatVessel(world, a.about));
  if (unansweredTo(world, a.about)) return `our ${a.want === "alongside" ? "recall" : "signal"} is flying, and she has not answered it`;
  if (o?.toRead !== undefined) return "she is standing toward us to make out our signal";
  if (a.want === "told") return "she is about it";
  const now = comingBackNow(world, a.about);
  if (now.state === "unseen") return "she is out of sight";
  const off = lyingFast(ours(world)) ? "the tide slackens" : "the way is off us";
  return now.state === "moving" ? `she is on her way${o?.standingOff ? `, and will not come alongside till ${off}` : ""}` : now.state === "standing-by" ? `she is standing by till ${off}` : `she has got no nearer these ${minutesWords(world.t - now.since)}`;
}

export function aimsInHand(world: World): AimWords[] {
  const me = ours(world);
  const lit: AimWords[] = (me.boats.landAfter ?? []).filter((l) => l.light).map((land) => ({ id: land.boat, at: land.at ?? 0, words: `The ${boatName(me.cls, land.boat)} to ${land.how === "land" ? "land" : "take off"} ${partyOf(world, land.party)?.name ?? "the party"}`, stands: "she waits for their light on the shore" }));
  const run = runInHand(world);
  return (run ? [run] : []).concat(lit, (world.kept ?? []).filter((a) => !a.own).map((a) => {
    if (a.want === "weigh") return { id: a.about, at: a.at, words: `To weigh, with her head turned first to ${courseWords(a.heading!)}`, stands: "the sweeps are bringing her round" };
    if (a.turnOnly) return { id: a.about, at: a.at, words: `Her head to be turned to ${courseWords(a.heading!)}`, stands: "the sweeps are bringing it round" };
    if (a.want === "moor") return { id: a.about, at: a.at, words: `To be moored, with her head ${courseWords(a.heading!)}`, stands: a.turning !== undefined ? "the sweeps are bringing her round" : tackleOf(me).some((x) => x.where === "down") ? "the sweeps are going out" : "she is being brought to" };
    if (a.want === "shift") return { id: a.about, at: a.at, words: "Her berth to be shifted, farther from the bank", stands: tackleOf(me).some((x) => x.where === "down") ? "the anchor is coming up" : "the sweeps are pulling her down the channel" };
    if (a.want === "lay-out") return { id: a.about, at: a.at, words: `${capital(anchorName(a.anchor!))} to be carried out${a.where?.way ? ` ${a.where.way}` : ""}`, stands: "the launch is wanted for it, and is not free yet" };
    if (a.about === ANCHORS) return { id: a.about, at: a.at, words: `${capital(anchorName(a.anchor!))} to be let go`, stands: "its cable is being bent" };
    if (a.about === LINE) return { id: a.about, at: a.at, words: a.then?.length ? "Sail to be set, once she is on the pilot's line" : "To be pulled up to the pilot's line", stands: "the sweeps are pulling her up to it" };
    const then = toHoistIn(me.boats).includes(a.about) ? ", and be hoisted in" : toVeer(me.boats).includes(a.about) ? ", and be veered astern" : "";
    const words = a.want === "alongside" ? `to come alongside${then}` : a.step ? stepWords(world, a.step) : a.prize ? `to take possession of the ${world.ships.find((v) => v.id === a.prize)?.ship.name ?? "prize"}` : "to do as she was signalled";
    return { id: a.about, at: a.at, words: `The ${boatName(me.cls, a.about)} ${words}`, stands: boatStands(world, a) };
  }));
}
