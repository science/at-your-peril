/**
 * The con, in words (docs/design/the-con.md, C1, C2, C4): what the master says when the helm, the
 * sails or the ship changes hands, his answer to "who has the helm?", and his answer to "what are
 * your intentions?". The words are the period's: the helm (conning is directing it), the sails,
 * and the ship for both together.
 */
import { letsHerLie } from "../orders/keep-off.ts";
import { numberWords, possessive } from "../core/words.ts";
import { FATHOM } from "../ship/ground-tackle.ts";
import { easySail } from "../ship/ship.ts";
import { courseName } from "../core/angles.ts";
import { alongsideStage } from "../crew/alongside.ts";
import { planOf } from "../crew/under-way.ts";
import { envOf } from "../orders/world.ts";
import { conOf, sameHands, type Con } from "../orders/con.ts";
import { nearestFoe } from "../orders/refit.ts";
import { trackedVessel } from "../orders/tracked.ts";
import { ours, type World } from "../orders/world.ts";
import { describeOrder, forWords } from "./view.ts";

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** A vessel's name, as the order named her or as she is known. */
function named(world: World, id: string): string {
  return trackedVessel(world, id)?.name ?? world.objects.find((o) => o.id === id)?.name ?? id;
}

/**
 * What the master means to do with what he holds: one phrase for the helm's work and one for the
 * sails' (one, when they are one piece of work). `brief`, for a line of status: each phrase stands
 * alone ("hold the hoy's speed").
 */
function aims(world: World, con: Con, brief = false): string[] {
  const v = ours(world), { crew } = v;
  const out: string[] = [];
  let her: string | null = null; // the vessel the first phrase named: the second says "her"
  if (con.helmWork === "alongside" && crew.task?.kind === "alongside") {
    const task = crew.task, name = named(world, task.vessel), side = task.side;
    const phase = task.reported ? "alongside" : alongsideStage(task, v.ship).phase;
    out.push(phase === "chasing" ? `come up astern of ${name}, range up on her ${side} side at her speed and lay her aboard`
      : phase === "crossing" ? `pass under ${possessive(name)} stern, range up on her ${side} side at her speed and lay her aboard`
      : phase === "ranging" ? `range up on ${possessive(name)} ${side} side at her speed and lay her aboard`
      : phase === "dropping" ? `drop back until ${name} is abreast of us on her ${side} side, and lay her aboard`
      : phase === "closing" ? `close ${possessive(name)} ${side} side and lay her aboard`
      : `keep ${name} alongside until she is grappled`);
    return out;
  }
  if (con.helmWork === "refit" && v.order?.spec.kind === "refit") {
    const o = nearestFoe(world, v);
    out.push(v.order.refit === "opening" ? `stand away from ${o ? named(world, o.id) : "the enemy"} out of her reach, then heave to and refit`
      : "lie to while the new sails are bent and the rigging knotted, and report her refitted");
    return out;
  }
  if (con.helmWork === "anchoring" && v.anchorThere) return ["bring her to an anchor"];
  if (con.helmWork === "anchoring" && v.comingTo) {
    const c = v.comingTo;
    out.push(c.phase === "veering" ? "veer the cable and see her brought up"
      : c.depth !== undefined ? `bring her to an anchor in ${numberWords(Math.max(1, Math.round(c.depth / FATHOM)))} fathoms`
      : "bring her to an anchor here");
    return out;
  }
  if (con.helmWork === "anchoring" && v.layingBack) {
    out.push("lay her back on her cable till the anchor bites, and see her brought up");
    return out;
  }
  if (con.sailWork === "keep-off" && world.keepOff) {
    out.push(letsHerLie(world) ? "let her lie as she is while there's the boat to wait for" : `keep her off ${world.keepOff.spec.name}, and work her back as the stream sets her away`);
    return out;
  }
  if (con.helmWork === "under-way" && crew.underWay) {
    out.push(underWayAim(world) ?? "get her under way");
    return out;
  }
  if (con.helmWork === "her-course" && crew.herCourse) {
    her = crew.herCourse.vessel;
    out.push(`steer ${possessive(named(world, her))} course`);
  } else if (con.helmWork && v.order) out.push(describeOrder(v.order.spec));
  else if (con.helmWork === "station" && crew.station) out.push(`keep station on ${named(world, crew.station.vessel)}`);
  else if (con.helmWork) out.push(con.helmWork === "beat" ? "beat up to the mark" : "sail the course");
  if (con.sailWork === "station" || con.sailWork === null) return out;
  if (con.sailWork === "her-speed" && crew.station) {
    const name = named(world, crew.station.vessel);
    const spec = v.sailOrder?.spec;
    const words = (spec?.kind === "keep-station" ? describeOrder(spec) : `match ${possessive(name)} speed`).replace(/^match /, "");
    out.push(`hold ${her === crew.station.vessel && !brief ? words.replace(possessive(name), "her") : words}${brief ? "" : " with the sails"}`);
  } else if (con.sailWork === "own-speed" && v.sailOrder) out.push(`${describeOrder(v.sailOrder.spec).replace(/^make /, "hold ")}${brief ? "" : " with the sails"}`);
  else if (con.sailWork === "carry-sail") out.push("carry all the sail she will bear");
  else if (con.sailWork === "plan") out.push(`carry what serves her, and no more than ${world.officers.carrying?.ceiling?.name ?? "your plan"}`);
  return out;
}

const TACK = (t: 1 | -1) => (t > 0 ? "starboard" : "larboard");

/**
 * What the master means to do to get her under way, from how she lies now (under-way.md, U1): "box
 * her off onto the larboard tack and sail her full and by", "fill away and steer W". Null when he is
 * not getting her under way.
 */
export function underWayAim(world: World): string | null {
  const v = ours(world), task = v.crew.underWay;
  if (!task) return null;
  const env = envOf(world);
  const m = v.crew.manoeuvre;
  const plan = planOf(task, v.ship, env, v.crew.weatherliness.closeHauledTwa);
  const first = !task.madeSail || task.t !== 0 ? "" : task.madeSail === easySail(v.cls) ? `set the ${task.madeSail}, ` : `make ${task.madeSail}, `;
  const working = !!m && !m.done && m.kind !== "heave-to";
  // The tack a manoeuvre in hand puts her on, or the one his plan does.
  const onto: 1 | -1 = working ? (m.targetTwa >= 0 ? 1 : -1) : plan.onto;
  // The tack she ends on is said once: with the box-off or the wear when it is the same tack.
  const ends = plan.aim.kind === "wind" && plan.aim.twa < 0 ? -1 : 1;
  const said = (working || plan.first !== "fill") && ends === onto;
  const after = plan.aim.kind === "course" ? `steer ${courseName(plan.aim.heading)}` : `sail her full and by${said ? "" : ` on the ${TACK(ends)} tack`}`;
  if (working) {
    const doing = m.phase === "box-haul" ? "box-haul her round" : m.phase === "box off" ? `box her off onto the ${TACK(onto)} tack` : task.doing === "wear" ? `wear her round onto the ${TACK(onto)} tack` : task.doing === "tack" ? `go about onto the ${TACK(onto)} tack` : "bring her round";
    return `${doing} and ${after}`;
  }
  // Onto the other tack, by tacking once she has way, or by wearing: said as it will be done (J6: from hove to he said
  // "fill away and steer NW by N", and wore her).
  const round = `${task.about ? "go about" : "wear her round"} onto the ${TACK(onto)} tack${plan.aim.kind === "course" ? ` to ${after}` : ""}`;
  if (m?.kind === "heave-to") return plan.first === "wear" ? `${first}fill away on this tack and ${round}` : `${first}fill away and ${after}`;
  if (plan.first === "box off") return `${first}box her off onto the ${TACK(onto)} tack and ${after}`;
  if (plan.first === "wear") return `${first}fill on this tack and ${round}`;
  return `${first}fill and ${after}`;
}

const join = (parts: string[]) => (parts.length > 1 ? `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}` : parts[0] ?? "");

/** What the master means to do with what he holds, in one phrase: "steer the hoy's course and hold her speed with the sails". */
export const intended = (world: World, con: Con = conOf(world)): string => join(aims(world, con));

/** "I intend to steer the hoy's course and hold her speed with the sails." */
function intend(world: World, con: Con): string {
  return `I intend to ${intended(world, con)}.`;
}

/** The captain's own order that stands for the helm and for the sails (null where none does, or the master has it). */
function captains(world: World, con: Con): { helm: string | null; sails: string | null } {
  const v = ours(world), sail = v.sailOrder?.spec, steered = v.crew.helm.order;
  // His order done (a course steadied on), the helm goes on as it left her.
  // Riding to an anchor she is not hove to, whatever the helm was left at as she came to (the deck worker's play).
  const asLeft = v.crew.manoeuvre?.kind === "heave-to" ? (v.crew.moored ? "riding to her anchor" : "hove to") : steered.kind === "course" ? `steer ${courseName(steered.heading)}` : steered.kind === "wind" ? "full and by" : null;
  return {
    helm: con.helm !== "captain" ? null : [v.order ? describeOrder(v.order.spec) : asLeft, v.keepOn?.order.spec.kind === "keep-on" ? forWords(v.keepOn.order.spec) : null].filter(Boolean).join(" ") || null,
    sails: con.sails === "captain" && sail ? (sail.kind === "make-sail" ? sail.preset : describeOrder(sail)) : null,
  };
}

/** The captain's own orders that stand: "Your orders stand: steer SW by W; topsails." (nothing, if none do). */
function standing(world: World, con: Con): string {
  const mine = captains(world, con), parts = [mine.helm, mine.sails].filter(Boolean);
  return parts.length ? ` Your orders stand: ${parts.join("; ")}.` : "";
}

/**
 * Who has the helm and the sails, in a line for the status report and the god view: "helm the
 * captain (steer SW by W); sails the master (hold the hoy's speed)", "the master has the ship (keep
 * station a cable astern of the hoy)".
 */
export function conLine(world: World): string {
  const con = conOf(world);
  const his = aims(world, con, true);
  if (con.helm === "master" && con.sails === "master") return `the master has the ship (${his.join("; ")})`;
  const mine = captains(world, con);
  const part = (what: "helm" | "sails") => {
    const words = con[what] === "master" ? his[0] : mine[what];
    return `${what} the ${con[what]}${words ? ` (${words})` : ""}`;
  };
  return `${part("helm")}; ${part("sails")}`;
}

/** The master's answer to "what are your intentions?". */
export function intentions(world: World): string {
  const con = conOf(world);
  if (con.helm === "captain" && con.sails === "captain") return `I have no intentions of my own, sir: you have the ship.${standing(world, con)}`;
  const rest = con.helm === "captain" ? " The helm is yours." : con.sails === "captain" ? " The sails are yours." : "";
  return `Sir, ${intend(world, con)}${rest}`;
}

/** The master's answer to "who has the helm?" (the con, the sails, the ship). */
export function whoHasTheShip(world: World): string {
  const con = conOf(world);
  if (con.helm === "captain" && con.sails === "captain") return `You have the ship, sir.${standing(world, con)}`;
  const who = con.helm === "master" && con.sails === "master" ? "I have the ship, sir."
    : con.sails === "master" ? "The helm is yours, sir; I have the sails."
    : "I have the helm, sir; the sails are yours.";
  return `${who} ${intend(world, con)}`;
}

/** How she is steered when the helm comes back to the captain: ": she steers W by N". */
function steering(world: World): string {
  const o = ours(world).crew.helm.order;
  if (ours(world).crew.moored) return ""; // at her anchor she steers nothing
  // Up with the mark he was to bring to by: she is coming up into the wind, and steers nothing (she "steers E by N" for a minute, and nobody knew that she was stopping; 2026-12-30).
  if (ours(world).crew.manoeuvre?.kind === "heave-to" && !ours(world).crew.manoeuvre!.done) return ": I'm heaving her to";
  return o.kind === "course" ? `: she steers ${courseName(o.heading)}` : o.kind === "wind" ? ": she is full and by" : "";
}

/**
 * What the master says when the helm or the sails change hands. In the reply to an order: `lead`
 * follows the acknowledgement's first sentence (he takes the ship), `tail` ends the reply. Null
 * when no holder changed. `how`: "report", said by itself with no order just acknowledged, so he
 * also says what he means to do with what he takes, and how she steers when he gives the helm
 * back; "step", the same as a sequence goes on, when the line before has said what comes next.
 */
export function handsWords(was: Con, now: Con, world: World, how: "reply" | "report" | "step" | "both-read-back" = "reply"): { lead?: string; tail?: string } | null {
  if (sameHands(was, now)) return null;
  const gotHelm = was.helm === "captain" && now.helm === "master", gotSails = was.sails === "captain" && now.sails === "master";
  const lostHelm = was.helm === "master" && now.helm === "captain", lostSails = was.sails === "master" && now.sails === "captain";
  const report = how !== "reply";
  if (now.helm === "master" && now.sails === "master") {
    // The ship is his: he says what he means to do with her, unless the order just acknowledged (or told, in a sequence) was the whole of it.
    const added = (gotHelm ? 1 : 0) + (gotSails ? 1 : 0) === 1 && now.helmWork !== now.sailWork && how !== "both-read-back";
    return { lead: `I have the ship now, sir.${how === "report" || added ? ` ${intend(world, now)}` : ""}` };
  }
  const meaning = how === "report" ? ` ${intend(world, now)}` : "";
  if (gotHelm) return { tail: `I have the helm, sir${lostSails ? "; the sails are yours" : ""}.${meaning}` };
  if (gotSails) return { tail: `I have the sails, sir${lostHelm ? "; the helm is yours" : ""}.${meaning}` };
  const she = report && lostHelm ? steering(world) : "";
  if (lostHelm && lostSails) return { tail: `You have the ship, sir${she}.` };
  if (lostHelm) return { tail: `The helm is yours, sir${she}${now.sails === "master" ? "; I keep the sails" : ""}.` };
  return { tail: `The sails are yours, sir${now.helm === "master" ? "; I keep the helm" : ""}.` };
}

/**
 * The reply to an order, with the change of hands it caused. What he takes is said straight after
 * the order read back ("Lay the hoy aboard, aye aye, sir.", and the one given with it), before her
 * figure or his plan; after any other acknowledgement it ends the reply. What he gives back ends
 * the reply, joined to "I leave off ..." when the order ended a piece of his work.
 */
export function replyWithHands(said: string, left: string, was: Con, world: World): string {
  const first = /^[^.!]*, aye aye, sir\.(?: And [^.]*\.)?/.exec(said);
  // A helm order and a sail order read back together ("Match the hoy's speed, aye aye, sir. And steer the hoy's course.") say all he means to do.
  const h = handsWords(was, conOf(world), world, first?.[0].includes(". And ") ? "both-read-back" : "reply");
  if (!h) return said + left;
  const words = h.lead ?? h.tail!;
  if (words.startsWith("I have")) {
    const at = first ? first[0].length : said.length;
    return `${said.slice(0, at)} ${words}${said.slice(at)}${left}`;
  }
  if (left) return `${said}${left.replace(/\.$/, "")}: ${lower(words)}`;
  return `${said} ${words}`;
}
