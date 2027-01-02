/**
 * What understanding returns for a line the captain says. See docs/design/command-system.md,
 * "The Directive".
 */
import { canonicalSails, SAIL_WORK } from "../ship/groups.ts";
import { ASK_ABOUT, type DepartureBy, type Directive, type Intent, type IntentKind } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";
import { WAIT_THINGS } from "../orders/waits.ts";
import { BOAT_IDS } from "./deck-lexicon.ts";

const ANCHOR_WHATS = new Set(["bend", "come-to", "let-go", "veer", "heave-in", "weigh", "slip", "cut", "buoy", "spring", "kedge", "recover", "lay-back", "make-fast", "moor", "shift"]);
const ANCHOR_IDS = new Set(["best-bower", "small-bower", "sheet", "stream", "kedge"]);

export type Reply =
  | { kind: "directive"; directive: Directive }
  /** Understood in part: the officer needs one more fact. `verb` is the order he understood. */
  /** `confirm`: the order asked about ("Beg pardon, sir: cease firing?"), carried out on a yes (T148). */
  | { kind: "clarify"; /** The master's to ask, and not the officer of the watch's. */ by?: "master"; verb?: IntentKind; question: string; options?: IntentKind[]; confirm?: Directive;
      /** The line the answer completes, "her" for what was asked (T150 item 5), and the ways given, to the sail each names. */
      complete?: string; ways?: Record<string, string>;
      /** The line with "___" where the answer goes: "weigh then pull her ahead ___ then let go the anchor". */
      blank?: string }
  /** Not an order the ship can carry out: a question, a remark, a negated order, or unknown words. */
  | { kind: "no-order"; message: string };

const SIDES = new Set(["larboard", "starboard"]);
const SHOTS = new Set(["round", "double", "bar", "chain", "grape", "canister"]);
const TRIM = new Set(["fore", "main", "mizzen", "spanker"]);

function validIntent(i: Intent, ctx: ParseContext): boolean {
  const mark = (id: string) => ctx.marks.some((m) => m.id === id);
  const known = (id: string) => Object.values(ctx.watch?.names ?? {}).includes(id);
  const side = (s: string | undefined) => s === undefined || SIDES.has(s);
  switch (i.kind) {
    case "steer":
      return ["absolute", "relative", "wind", "toward"].includes(i.course.kind) && Number.isFinite(i.course.deg)
        && (i.course.kind !== "absolute" || (i.course.deg >= 0 && i.course.deg < 360))
        && (i.distanceNm === undefined || i.distanceNm > 0);
    case "full-and-by": return (i.tack === undefined || SIDES.has(i.tack)) && (i.distanceNm === undefined || i.distanceNm > 0) && (i.minutes === undefined || i.minutes > 0);
    case "keep-on": return ((i.distanceNm ?? 0) > 0) !== ((i.minutes ?? 0) > 0) && (i.hold === undefined || i.hold === "course" || i.hold === "tack");
    case "make-sail": return ctx.presets.includes(i.preset);
    case "shift-sail": return ["less", "more", "reef", "unreef"].includes(i.by);
    case "handle-sail": return SAIL_WORK.includes(i.work) && canonicalSails(i.sails) === i.sails;
    case "beat-to": return i.bearing >= 0 && i.bearing < 360 && i.distanceNm > 0;
    case "round": return mark(i.mark) && (i.side === undefined || SIDES.has(i.side));
    case "make-for":
    case "intercept":
    case "rake":
    case "bring-to": return mark(i.target);
    case "lay-aboard": return mark(i.target) && (i.side === undefined || SIDES.has(i.side)) && (i.of === undefined || i.of === "lee" || i.of === "weather") && (i.at === undefined || i.at === "quarter" || i.at === "waist" || i.at === "bow");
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
    case "ask": return (ASK_ABOUT as readonly string[]).includes(i.about) && (i.side === undefined || (i.about === "guns" && ["starboard", "larboard", "lee", "weather"].includes(i.side)) || ((i.about === "guns-ready" || i.about === "sight") && ["starboard", "larboard"].includes(i.side)));
    case "under-way": return i.tack === undefined || i.tack === "larboard" || i.tack === "starboard";
    case "tack": case "wear": case "heave-to": case "round-up": case "refit": case "stand-out": case "stand-in": case "sail-course": case "carry-sail": case "belay": return true;
    // The orders on deck (every-order-understood.md, O3).
    case "quarters": return i.beat === "to" || i.beat === "retreat";
    case "guns": return ["cast-loose", "run-out", "run-in", "secure"].includes(i.work) && side(i.side) && (i.port === undefined || i.port === "bow" || i.port === "stern");
    case "load": return (i.shot === undefined || SHOTS.has(i.shot)) && side(i.side) && (i.fresh === undefined || (i.fresh === true && i.shot === undefined));
    case "gauge": return mark(i.target) && (i.range === undefined || (typeof i.range === "number" && i.range > 0));
    case "fire": if (i.how === "chasers") return (i.port === undefined || i.port === "bow" || i.port === "stern") && (i.target === undefined || mark(i.target) || known(i.target));
      if (i.how === "by-broadside" || i.how === "held") return i.side === undefined && (i.target === undefined || mark(i.target) || known(i.target)) && i.any === undefined && i.within === undefined;
      return (i.how === "as-they-bear" || i.how === "broadside" || i.how === "warning" || i.how === "engage") && side(i.side) && (i.target === undefined || mark(i.target) || known(i.target))
        && (i.any === undefined || (i.any === true && i.how === "as-they-bear" && i.target === undefined)) && (i.within === undefined || (i.within === "effective" && i.how === "as-they-bear"));
    case "aim": return i.aim === "hull" || i.aim === "rigging" || i.aim === "decks";
    case "cease-fire": case "grapple": case "cast-off": return true;
    case "lash": case "cut-clear": return i.target === undefined || mark(i.target) || known(i.target);
    case "hail-boat": return (i.vessel === undefined || mark(i.vessel) || known(i.vessel)) && (i.strike === undefined || i.strike === true) && (i.only === undefined || i.only === true) && (i.boat === undefined || (i.only === true && typeof i.boat === "string"));
    case "repel-boarders": return true;
    case "sweeps": return ["out", "half", "in", "relieve", "ready", "stop"].includes(i.work) && (i.run === undefined || (i.run > 0 && i.run < 50)) && (i.turn === undefined || i.turn === "out" || i.turn === "about" || (i.turn >= 0 && i.turn <= 360)) && (i.to === undefined || (i.to === "line" && i.work === "out")); // `alone` is only ever true
    case "man-guns": return ["marines", "trimmers", "both", "work", "crews"].includes(i.from) && (i.side === undefined || ((i.from === "work" || i.from === "crews") && (i.side === "larboard" || i.side === "starboard")));
    case "tow": return i.what === "cast-off" || (i.what === "take" && typeof i.vessel === "string" && (mark(i.vessel) || known(i.vessel)));
    case "chasers": return i.port === "bow" || i.port === "stern" || i.port === "back";
    case "anchor": return ANCHOR_WHATS.has(i.what) && (i.toward === undefined || (typeof i.toward === "number" && i.toward >= 0 && i.toward < 360)) && (i.anchor === undefined || ANCHOR_IDS.has(i.anchor))
      && (i.fathoms === undefined || (i.fathoms > 0 && i.fathoms <= 200)) && (i.scope === undefined || ["long", "short", "more"].includes(i.scope))
      && (i.outside === undefined || (i.outside === true && i.what === "come-to"))
      && (i.what === "moor" ? i.head === "out" || (typeof i.head === "number" && i.head >= 0 && i.head <= 360) : i.head === undefined)
      && (i.how === undefined || (i.what === "spring" && ["rig", "heave", "bear"].includes(i.how)))
      && (i.target === undefined || (i.how === "bear" && (mark(i.target) || known(i.target))));
    case "lights": return typeof i.on === "boolean";
    case "word": return i.to === "surgeon" || i.to === "her-hand";
    case "wet-sails": case "turn-away": case "meet-outside": case "sound-first": case "take-his-men": case "rock-light": return true;
    case "wait-for": return ["light", "dark", "daylight", "boat", "hour", ...WAIT_THINGS].includes(i.what) && (i.what === "hour" ? typeof i.at === "string" : i.at === undefined) && (i.here === undefined || (i.here === true && i.what === "light"));
    case "lead": return ["keep", "both", "cast", "stop", "deep"].includes(i.what);
    case "night-signal": return ["make", "add", "cask", "slate", "who", "between"].includes(i.what) && (i.target === undefined || (i.what === "between" && (mark(i.target) || known(i.target)))) && (i.guns === undefined || (Number.isInteger(i.guns) && i.guns >= 1 && i.guns <= 9))
      && (i.call === undefined || i.call === "rocket" || i.call === "lanterns") && (i.means === undefined || ["hold", "starboard", "larboard", "bring-to"].includes(i.means));
    case "draw-off": return (i.side === undefined || i.side === "east" || i.side === "west") && (i.ready === undefined || i.ready === true);
    case "guide": return i.want === "lie" || i.want === "lead";
    case "lighten": return (i.what === undefined || i.what === "water" || i.what === "guns") && (i.count === undefined || (Number.isInteger(i.count) && i.count > 0));
    case "lay-off": return ["mark", "master", "how"].includes(i.what) && (i.part === undefined || (["line", "pool", "way", "bar"].includes(i.part) && (i.what !== "mark" || i.part === "pool"))) && (i.at ? i.what === "mark" && departureValid(i.at, mark) : i.what !== "mark");
    case "waypoint": return i.what === "name" ? typeof i.which === "string" && nameValid(i.name) : i.what === "mark" && i.which === undefined && (i.name === undefined || nameValid(i.name)) && (i.at === undefined || departureValid(i.at, mark)) && (i.tack === undefined || i.tack === "starboard" || i.tack === "larboard");
    case "measure": return ["bearing", "angle", "wait", "line", "bar", "bar-place", "weigh-by", "lie-out", "meet-out", "pool", "pool-marks", "jolly-boat"].includes(i.what) && [i.of, i.and].every((x) => x === undefined || mark(x)) && (i.deg === undefined || (i.deg > 0 && i.deg <= (i.what === "wait" && i.and === undefined ? 360 : 180)));
    case "show-light": return Number.isInteger(i.count) && i.count >= 1 && i.count <= 4;
    case "storm": return (i.battery === undefined || typeof i.battery === "string") && (i.work === undefined || i.work === "spike" || i.work === "destroy") && (i.place === undefined || typeof i.place === "string") && (i.royalists === undefined || i.royalists === "all" || i.royalists === "half" || (Number.isInteger(i.royalists) && i.royalists >= 0));
    case "withdraw": return true;
    case "discretion": return true;
    case "make-port": case "another-night": return true;
    case "glass-aloft": case "go-aloft": return i.down === undefined || i.down === true;
    case "disguise": return ["wave", "below", "hail-french", "slack", "up", "end"].includes(i.how);
    case "rally": return (i.how === "hatches" || i.how === "cheer" || i.how === "colours" || i.how === "officer") && (i.how !== "officer" || typeof i.to === "string");
    case "departure": return i.by === null || departureValid(i.by, mark);
    case "embark": return typeof i.boat === "string" && (i.named === undefined || i.named === true) && (i.party === undefined || typeof i.party === "string") && (i.out === undefined || i.out === true) && (i.crew === undefined || i.crew === true) && (i.stay === undefined || i.stay === true);
    case "deck-fight": return ["stand-by", "lie-down", "stand-up", "away", "hold", "recall", "grape", "cease", "muskets", "how", "keep-fast", "cut-clear", "lead", "post", "strike", "rally", "tops", "below", "work"].includes(i.what) && (i.officers === undefined || i.officers === true) && (i.down === undefined || i.down === true) && (i.who === undefined || i.who === "first" || i.who === "second" || i.who === "marines" || i.who === "soldiers") && (i.at === undefined || i.at === "forecastle" || i.at === "waist" || i.at === "quarterdeck");
    case "boat-gun": return typeof i.boat === "string" && (i.out === undefined || i.out === true);
    case "land": case "take-off":
      return typeof i.boat === "string" && (i.named === undefined || i.named === true) && (i.party === undefined || typeof i.party === "string") && (i.place === undefined || typeof i.place === "string") && (i.kind === "land" || i.without === undefined || i.without === true);
    case "gun": return i.to === "leeward" || i.to === "windward";
    case "yaw": return i.target === undefined || mark(i.target);
    case "wreck": return i.how === "save" || i.how === "cut";
    case "repair": return (i.what === undefined || ["holes", "leak", "rigging", "sails", "mast"].includes(i.what)) && (i.section === undefined || (i.what === "mast" && typeof i.section === "string"))
      && (i.men === undefined || (Number.isInteger(i.men) && i.men > 0 && i.men <= 40)) && (i.from === undefined || i.from === "guns" || i.from === "trimmers" || i.from === "idlers");
    case "bend": return i.storm !== undefined ? typeof i.storm === "boolean" && i.sails === undefined && i.up === undefined && i.down === undefined
      : i.up === true ? i.sails === undefined && i.down === undefined : i.down === true ? i.sails === undefined && i.up === undefined
      : i.up === undefined && i.down === undefined && (i.sails === undefined || canonicalSails(i.sails) === i.sails);
    case "signal-vessel": return (i.to === "prizes" || (Array.isArray(i.to) && i.to.length > 0 && i.to.every((id) => known(id) || mark(id) || BOAT_IDS.has(id)))) && Array.isArray(i.steps) && i.steps.length > 0
      && i.steps.every((s) => ["heave-to", "close", "follow", "annul"].includes(s.kind)
        || (s.kind === "course" && Number.isFinite(s.heading) && s.heading >= 0 && s.heading < 360 && (s.miles === undefined || (s.miles > 0 && s.miles <= 60)))
        || (s.kind === "port" && (s.port === undefined || ["Plymouth", "Falmouth", "Portsmouth"].includes(s.port)))
        || (s.kind === "keep-from" && (s.vessel === "us" || known(s.vessel) || mark(s.vessel)) && (s.miles === undefined || (s.miles > 0 && s.miles <= 20)))
        || (s.kind === "tow" && (known(s.vessel) || mark(s.vessel)))
        || (s.kind === "lie-by" && (known(s.vessel) || mark(s.vessel))));
    case "pumps": return (i.men === undefined || (Number.isInteger(i.men) && i.men > 0 && i.men <= 40)) && (i.from === undefined || i.from === "guns" || i.from === "trimmers" || i.from === "spare" || i.from === "idlers") && (i.side === undefined || i.side === "larboard" || i.side === "starboard") && (i.stop === undefined || (i.stop === true && i.men === undefined));
    case "boarders": return (i.what === "away" || i.what === "muster") && (i.target === undefined || mark(i.target) || known(i.target));
    case "hoist": return (i.way === "out" || i.way === "in" || i.way === "clear" || i.way === "secure") && BOAT_IDS.has(i.boat) && (i.tow === undefined || (i.tow === true && i.way === "out"));
    case "boat": return (i.what === "away" || i.what === "recall" || (i.what === "possess" && (i.vessel === undefined || mark(i.vessel) || known(i.vessel)))) && BOAT_IDS.has(i.boat);
    case "signal": return i.what === "answer" || i.what === "repeat" || (i.what === "stall" && (i.ruse === undefined || i.ruse === "wrong" || i.ruse === "foul" || i.ruse === "muddle"));
    case "colours": return i.show === "own" || i.show === "none" || i.show === "french" || i.show === "british";
    case "make-of": return mark(i.vessel) || known(i.vessel);
    case "trim-sail":
      if (i.atOnce !== undefined && (i.atOnce !== true || (i.work !== "back" && i.work !== "stop"))) return false;
      if (i.work === "spill" || i.work === "stop") return i.groups === undefined;
      if (i.groups === undefined) return i.work === "fill";
      // One topsail or several; the spanker is never backed.
      if (i.work === "back") return i.groups.length > 0 && new Set(i.groups).size === i.groups.length && i.groups.every((g) => TRIM.has(g) && g !== "spanker");
      return ["shiver", "fill"].includes(i.work) && i.groups.length > 0 && i.groups.every((g) => TRIM.has(g));
  }
}

/** What he may call a waypoint: a few words of his own. */
const nameValid = (n: unknown): boolean => typeof n === "string" && /^[a-z0-9'¼½¾ ]{1,32}$/i.test(n);

/** Is this a directive the engine could act on in this context? */
export function isValidDirective(d: Omit<Directive, "to">, ctx: ParseContext): boolean {
  return validIntent(d.intent, ctx) && (d.then === undefined || isValidDirective(d.then, ctx));
}

/** A departure's fix reads sensibly: places the orders name, bearings within the compass, a distance and a position at sea. */
function departureValid(by: DepartureBy, mark: (id: string) => boolean): boolean {
  const bearing = (b: number) => Number.isFinite(b) && b >= -180 && b <= 360;
  if (by.kind === "position") return Math.abs(by.lat) <= 90 && Math.abs(by.lon) <= 180;
  if (by.kind === "bearing") return mark(by.place) && bearing(by.bearing) && by.nm > 0 && by.nm <= 30;
  return mark(by.a.place) && mark(by.b.place) && by.a.place !== by.b.place && bearing(by.a.bearing) && bearing(by.b.bearing);
}
