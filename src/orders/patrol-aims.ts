/** The aims of the night with the patrol lugger about (docs/design/the-patrol-lugger.md): the landing's, and the ship's own while her boat is in. */
import { landingStep, lyingOff } from "./landing-aims.ts";
import { bearingWords } from "./bearing-words.ts";
import { choosingBerth } from "./patrol-counsel.ts";
import { onErrand } from "./landing.ts";
import { eveningHour } from "../core/clock.ts";
import { reckonedOf } from "./dead-reckoning.ts";
import type { LevelStep } from "./level-orders.ts";
import { ours, type World } from "./world.ts";

/** He speaks of closing the land again so long before the friends' second hour (s), and gives them up so long after it. ESTIMATES. */
const CLOSE_AGAIN = 4500, GIVES_UP = 3600;

export function patrolStep(world: World): LevelStep | null {
  const n = world.patrol, sv = world.service;
  if (!n) return landingStep(world);
  if (sv?.ended) return landingStep(world);
  if (n.taken) return { aim: "The boat is taken. Get the ship clear of the land before daylight." };
  const party = world.shoreParties?.find((p) => p.id === sv?.party), lantern = world.lanterns?.[0], me = ours(world);
  if (onErrand(world, "land")) return { aim: n.roused ? "The coast is up: get the boat back, and get clear." : "Keep the ship unseen, and be where the boat can find you when she comes off." };
  // The alarm given with the passengers still aboard: the friends' second hour is left. Whether the coast has gone quiet, and
  // whether they will come, nobody aboard can know: the aim is the same either way.
  if (party?.where === "ship" && (n.roused || (n.before && (n.before.over || !n.before.again || lantern?.watch?.reported === undefined)))) return secondHour(world);
  const cove = world.shorePlaces?.[0];
  if (cove && lantern && world.t < lantern.from && choosingBerth(world) && !lyingOff(world, cove)) {
    return { aim: `Choose where she is to lie while the boat is in, and be there, dark, by ${eveningHour(lantern.from).hour}.`, remind: `Where shall we lie, sir, while the boat's in? By my reckoning ${(n.berths ?? []).map((b) => `${b.name} bears ${bearingWords(world, reckonedOf(world), b)}`).join("; ")}. (make for ${n.berths?.[0]?.name ?? "the cove"})` };
  }
  if (lantern && world.t < lantern.from && me.crew.moored && party?.where === "ship") return { aim: `Lie at your anchor, dark, and watch for the friends' light at ${eveningHour(lantern.from).hour}.` };
  return landingStep(world);
}

function secondHour(world: World): LevelStep {
  const n = world.patrol!, second = n.second, t = world.t, over = { aim: "There is no landing tonight. Be out of sight of the land by daylight.", remind: "They'll not come down now, sir, and we've the daylight to think of. Shall we stand out? (stand out to sea; or come back tomorrow)" };
  if (second === undefined || t > second + GIVES_UP || n.before?.over || (n.before?.again && n.roused)) return over;
  const h = eveningHour(second).hour, cove = world.shorePlaces?.[0];
  if (t < second - CLOSE_AGAIN) return { aim: `The coast is roused. Keep out of sight of it, and be off the cove again, dark, by ${h}, when the friends will show their light if the beach is quiet.` };
  const near = !!cove && lyingOff(world, cove);
  return {
    aim: `Be off the cove, dark, by ${h}, and watch for the friends' light: they will show it if the beach is quiet.`,
    ...(near || !cove ? {} : { remind: `If we mean to try them again we should be closing the land, sir. The cove bears ${bearingWords(world, reckonedOf(world), cove)}. (make for ${n.berths?.[0]?.name ?? "the cove"})` }),
  };
}
