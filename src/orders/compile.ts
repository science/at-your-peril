/**
 * Compiling a Directive (the order as understood, whatever words the captain used) into the
 * `OrderSpec`s the crew carries out. Courses given relative to her head or to the wind are
 * resolved here, against the ship as she is when the order is given; marks are named as the
 * captain knows them. A sequence ("wear, then steer south") becomes its orders in turn.
 */
import { norm180, norm360 } from "../core/angles.ts";
import type { Course, Directive, Intent } from "./directive.ts";
import type { OrderSpec } from "./types.ts";
import { nextPlan, type Refusal, type SailMap } from "../ship/plans.ts";
import { presetSet, resolvePreset } from "../ship/ship.ts";
import { envOf, type World } from "./world.ts";

export type Compiled = { specs: OrderSpec[] } | { belay: true } | { error: string };

export function compileDirective(world: World, d: Directive): Compiled {
  if (d.intent.kind === "belay") return d.then ? { error: BELAY_IN_SEQUENCE } : { belay: true };
  const specs: OrderSpec[] = [];
  for (let step: Directive | undefined = d; step; step = step.then) {
    const spec = compileIntent(world, step.intent);
    if (typeof spec === "string") return { error: spec };
    specs.push(spec);
  }
  return { specs };
}

const BELAY_IN_SEQUENCE = "Belay what, sir? Give me the orders without it.";

function compileIntent(world: World, i: Intent): OrderSpec | string {
  const named = (id: string) => world.objects.find((o) => o.id === id)?.name ?? null;
  const unseen = (id: string) => `I see no ${id} hereabouts, sir.`;
  switch (i.kind) {
    case "steer": {
      const heading = resolveCourse(world, i.course);
      return i.distanceNm === undefined ? { kind: "steer", heading } : { kind: "steer", heading, distanceNm: i.distanceNm };
    }
    case "full-and-by": return i.tack ? { kind: "full-and-by", tack: i.tack } : { kind: "full-and-by" };
    case "tack": case "wear": case "heave-to": return { kind: i.kind };
    case "make-sail": return { kind: "make-sail", preset: i.preset };
    case "carry-sail": return { kind: "carry-sail" };
    case "shift-sail": {
      const next = nextPlan(world.cls, sailsNow(world), i.by);
      return "preset" in next ? { kind: "make-sail", preset: next.preset } : NO_STEP[next.none];
    }
    case "beat-to": return { kind: "beat-to", bearing: i.bearing, distanceNm: i.distanceNm };
    case "sail-course": return world.exercise ? { kind: "sail-course" } : "There's no course laid out, sir.";
    case "round": {
      const name = named(i.mark);
      if (!name) return unseen(i.mark);
      return i.side ? { kind: "round", mark: i.mark, name, side: i.side } : { kind: "round", mark: i.mark, name };
    }
    case "make-for":
    case "bring-to": {
      const name = named(i.target);
      return name ? { kind: i.kind, target: i.target, name } : unseen(i.target);
    }
    case "lay-aboard": {
      const o = world.objects.find((x) => x.id === i.target);
      if (!o) return unseen(i.target);
      if (!o.motion) return `${o.name.charAt(0).toUpperCase()}${o.name.slice(1)} is no vessel to lay aboard, sir.`;
      return i.side ? { kind: "lay-aboard", target: i.target, name: o.name, side: i.side } : { kind: "lay-aboard", target: i.target, name: o.name };
    }
    case "belay": return BELAY_IN_SEQUENCE;
  }
}

const NO_STEP: Record<Refusal, string> = {
  "no-sail": "She has no sail left to shorten, sir.",
  "all-set": "She has every stitch she owns set, sir.",
  "close-reefed": "The topsails are close-reefed already, sir.",
  "no-topsails": "She has no topsails set to reef, sir.",
  "no-reef": "There's no reef in the topsails to shake out, sir.",
};

/**
 * The sail a relative sail order steps from: the plan the hands are making if a change is in
 * hand, else the plan she has set (lost sails aside), else the sails as they stand.
 */
function sailsNow(world: World): SailMap {
  const { cls, ship } = world;
  const plan = world.crew.sails.target ?? presetSet(ship, cls);
  if (plan) return resolvePreset(cls, plan);
  return Object.fromEntries(cls.sails.map((s) => {
    const now = ship.sails[s.id]!;
    return [s.id, { set: now.set && !now.lost, reef: now.reef }];
  }));
}

/**
 * Degrees true. A relative course is off the course the helmsman is steering, or off her head
 * if he is steering by the wind; a course relative to the wind turns toward it (+) or away (−), on
 * whichever side the wind is.
 */
function resolveCourse(world: World, c: Course): number {
  if (c.kind === "absolute") return norm360(c.deg);
  const helm = world.crew.helm.order;
  const base = helm.kind === "course" ? helm.heading : Math.round(world.ship.heading);
  if (c.kind === "relative") return norm360(base + c.deg);
  const windSide = norm180(envOf(world).wind.dir - world.ship.heading) >= 0 ? 1 : -1; // +1: wind on the starboard side
  return norm360(base + windSide * c.deg);
}
