/**
 * What understanding returns for a line the captain says. See docs/design/command-system.md,
 * "The Directive".
 */
import { canonicalSails, SAIL_WORK } from "../ship/groups.ts";
import type { Directive, Intent, IntentKind } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";

export type Reply =
  | { kind: "directive"; directive: Directive }
  /** Understood in part: the officer needs one more fact. `verb` is the order he understood. */
  | { kind: "clarify"; verb?: IntentKind; question: string; options?: IntentKind[] }
  /** Not an order the ship can carry out: a question, a remark, a negated order, or unknown words. */
  | { kind: "no-order"; message: string };

const SIDES = new Set(["larboard", "starboard"]);

function validIntent(i: Intent, ctx: ParseContext): boolean {
  const mark = (id: string) => ctx.marks.some((m) => m.id === id);
  switch (i.kind) {
    case "steer":
      return ["absolute", "relative", "wind"].includes(i.course.kind) && Number.isFinite(i.course.deg)
        && (i.course.kind !== "absolute" || (i.course.deg >= 0 && i.course.deg < 360))
        && (i.distanceNm === undefined || i.distanceNm > 0);
    case "full-and-by": return i.tack === undefined || SIDES.has(i.tack);
    case "make-sail": return ctx.presets.includes(i.preset);
    case "shift-sail": return ["less", "more", "reef", "unreef"].includes(i.by);
    case "handle-sail": return SAIL_WORK.includes(i.work) && canonicalSails(i.sails) === i.sails;
    case "beat-to": return i.bearing >= 0 && i.bearing < 360 && i.distanceNm > 0;
    case "round": return mark(i.mark) && (i.side === undefined || SIDES.has(i.side));
    case "make-for":
    case "bring-to": return mark(i.target);
    case "lay-aboard": return mark(i.target) && (i.side === undefined || SIDES.has(i.side)) && (i.of === undefined || i.of === "lee" || i.of === "weather");
    case "match-course": return mark(i.target) && (i.speed === undefined || i.speed === true);
    case "keep-speed": return typeof i.kn === "number" && i.kn > 0 && i.kn <= 15;
    case "keep-station":
      return mark(i.target) && ["match", "station", "close", "separate"].includes(i.mode)
        && (i.gainKn === undefined || (i.mode === "match" && typeof i.gainKn === "number" && i.gainKn !== 0 && Math.abs(i.gainKn) <= 6))
        && (i.follow === undefined || (i.follow === true && i.mode === "station" && (i.position === undefined || i.position.part === "astern")))
        && (i.rateKn === undefined || i.rateKn > 0) && (i.until === undefined || i.until > 0)
        && (i.position === undefined || (["astern", "ahead", "bow", "beam", "quarter"].includes(i.position.part)
          && (i.position.side === undefined || ["larboard", "starboard", "lee", "weather"].includes(i.position.side))
          && (i.position.range === undefined || i.position.range > 0)));
    case "ask": return i.about === "con" || i.about === "intentions";
    case "tack": case "wear": case "heave-to": case "sail-course": case "carry-sail": case "belay": return true;
  }
}

/** Is this a directive the engine could act on in this context? */
export function isValidDirective(d: Omit<Directive, "to">, ctx: ParseContext): boolean {
  return validIntent(d.intent, ctx) && (d.then === undefined || isValidDirective(d.then, ctx));
}
