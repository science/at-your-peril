/**
 * The language model: the top tier of the layered parse, for lines the lexicon and Jev cannot
 * place (compound orders, unusual phrasing). It only translates words into a Reply. It never
 * decides what is possible; the engine validates whatever it returns.
 *
 * The output schema is flat (one object per order with nullable fields) rather than a union, so
 * it stays within what structured outputs accept and is easy to validate.
 */
import { z } from "zod";
import type { Intent, IntentKind } from "../orders/directive.ts";
import { herVessel, type ParseContext } from "./context.ts";
import type { Reply } from "./reply.ts";
import { canonicalSails } from "../ship/groups.ts";
import { findStationDistance } from "./slots.ts";
import { normalise } from "./normalise.ts";

export interface ModelInterpreter {
  interpret(line: string, ctx: ParseContext): Promise<Reply>;
}

const KINDS = ["steer", "full-and-by", "tack", "wear", "heave-to", "make-sail", "handle-sail", "carry-sail", "beat-to", "sail-course", "round", "make-for",
  "bring-to", "keep-station", "match-course", "keep-speed", "lay-aboard", "belay"] as const satisfies readonly IntentKind[];
const SIDE = z.enum(["larboard", "starboard"]).nullable();

const OrderSchema = z.object({
  kind: z.enum(KINDS),
  course_kind: z.enum(["absolute", "relative", "wind"]).nullable(),
  degrees: z.number().nullable(),
  tack: SIDE,
  preset: z.string().nullable(),
  sail_work: z.enum(["clew-up", "furl", "set", "let-fly", "reef"]).nullable(),
  sails: z.string().nullable(),
  bearing: z.number().nullable(),
  distance_nm: z.number().nullable(),
  mark: z.string().nullable(),
  side: SIDE,
  station_mode: z.enum(["match", "station", "close", "separate"]).nullable(),
  rate_kn: z.number().nullable(),
  until_words: z.string().nullable(),
  station_part: z.enum(["astern", "ahead", "bow", "beam", "quarter"]).nullable(),
  station_side: z.enum(["larboard", "starboard", "lee", "weather"]).nullable(),
  station_range_words: z.string().nullable(),
  // Not nullable: the API refuses a schema with more than 16 fields of a union type, and counts 15
  // here already (test/command/taught-verbs.test.ts). So the newer orders share fields: rate_kn
  // holds a speed, station_side her side by the wind.
  with_speed: z.boolean(),
});

export const ModelOutputSchema = z.object({
  kind: z.enum(["directive", "clarify", "no-order"]),
  orders: z.array(OrderSchema),
  clarify_about: z.enum(KINDS).nullable(),
  words: z.string(),
});

export type ModelOutput = z.infer<typeof ModelOutputSchema>;

export const MODEL = "claude-opus-5-5";

export const SYSTEM_PROMPT = `You interpret orders given by the captain of a Royal Navy sailing frigate, about 1800, to his officers. You translate the captain's words into structured orders. You never judge whether an order is wise or possible; the ship's officers do that.

Return one of:
- kind "directive": the captain gave one or more orders. Put them in "orders" in the sequence they are to be carried out ("tack, then make for No. 1" is two orders).
- kind "clarify": the captain gave an order but left out something the officers need (which mark, what course, what sail), or it could mean two different orders. Set "clarify_about" to the order kind, and put the officer's short question in "words".
- kind "no-order": the words are not one of the orders below: a question, a greeting or remark, an order NOT to do something, or an order of a kind not listed (gunnery, attacking or engaging an enemy, the crew, signals, meals). "Attack her" or "engage her" is a "no-order", even with a vessel in sight.
Always put the officer's short reply, in period voice, in "words". The officer knows nothing you are not told here: never state a fact about the ship, the wind, the sea, the enemy or the crew, and never say that anything will be done for a "no-order". For a "no-order", say only that it is not an order the officer can carry out, or for a question, that the captain should ask it of the officer who keeps that reckoning; for a greeting, return it.

The order kinds and their fields (set every field not used to null, and with_speed to false):
- "steer": course_kind and degrees, and distance_nm if the captain gives a distance to run on the course ("steer ESE for 9.3 cables"), else null. A cable is a tenth of a nautical mile, so 9.3 cables is 0.93.
  - course_kind "absolute": degrees true (0 = north, 90 = east). Compass points are 11.25 degrees each: NNE 22.5, NE 45, NW by N 326.25; "a quarter north" adds or subtracts 2.8125 towards north, "half" 5.625.
  - course_kind "relative": a turn from the present heading, + to starboard (right), - to larboard (port, left). "Two points to starboard" is +22.5.
  - course_kind "wind": a turn relative to the wind, + towards the wind (luff, bring her up), - away from it (bear away, keep her away). One point unless an amount is given.
  - "Steady", "keep her so": relative 0.
- "full-and-by": sail close-hauled; tack "larboard" or "starboard" if a tack is named, else null.
- "tack" (bow through the wind: come about, go about), "wear" (stern through the wind, also gybe or veer), "heave-to" (stop by backing sails; also lie to, bring her to).
- "make-sail": preset, which must be exactly one of the sail plans listed in the situation.
- "handle-sail": work on particular sails, named singly or by kind, leaving the others as they are (not a whole sail plan). sail_work: "clew-up" (clew up, haul up, brail up, haul down: gathered up into its gear, not furled), "furl" (furl, hand, stow), "set" (set, sheet home), "let-fly" (let fly or let go its sheets or halyards), or "reef" (take a reef in one sail). sails: one of "royals", "topgallants", "topsails", "courses", "headsails", "staysails", "spanker", "jib", "everything", or a single sail such as "fore topsail", "main topgallant", "main course" (the mainsail), "fore course" (the foresail), "main staysail".
- "carry-sail": a standing order to carry as much sail as she safely can, the master choosing the sail and changing it as the wind changes ("make all sail she can carry", "crack on"). It names no sail plan.
- "beat-to": work to windward to a point at bearing (degrees true) and distance_nm (nautical miles; a bare number is miles).
- "sail-course": sail the rest of the marked trial course.
- "round": round a mark; mark is its id from the situation; side "larboard" or "starboard" if the captain says which side to leave it, else null.
- "make-for": sail to a mark; mark is its id.
- "bring-to": sail to a mark and heave to close by it; mark is its id.
- "keep-station": keep the ship placed against a vessel under way (only a mark listed as a vessel); mark is the vessel's id. station_mode:
  - "match": match her speed, keep pace or company with her; the captain keeps the helm. rate_kn only if the captain wants so many knots over her speed ("give us a knot on the hoy": 1) or under it ("half a knot slower than her", "let her gain a knot on us": negative), else null. No other station field.
  - "station": keep a station on her ("follow the hoy", with no more said, is station_part "astern" and station_range_words "two cables"): station_part "astern", "ahead", "bow", "beam" or "quarter" if named (abeam is "beam"), station_side "larboard", "starboard", "lee" or "weather" if named, and station_range_words the distance as the captain said it ("two cables", "half a cable", "pistol shot"), else null.
  - "close": close on her, chase her, come up with her; rate_kn the knots to close at if given, and until_words the distance to stop at, as the captain said it ("a cable", "half musket shot", "200 yards"), else null.
  - "separate": open the distance, draw off, let her draw ahead; rate_kn and until_words as for "close".
- "match-course": steer the same course as a vessel, parallel to her, as she alters it ("match course with the hoy", "sail parallel to her"); mark is the vessel's id; with_speed true if her speed is to be matched as well ("match her course and speed"). A compass course is "steer", not this.
- "keep-speed": hold a speed of our own through the water, the officers making and shortening sail for it, with no vessel named ("make four knots", "slow to three knots"); rate_kn the knots.
- "lay-aboard": bring the ship right alongside a vessel so that she can be grappled ("lay her aboard", "come alongside the hoy"); mark is the vessel's id; side is the side of HER that we come alongside, if said: "on her starboard side" is side "starboard"; "starboard side to" means our starboard side against her, so side "larboard". If her side is named by the wind ("on her weather side", "to leeward of her"), set station_side "weather" or "lee" and leave side null. Preparing, mustering or sending the boarders ("prepare boarders", "stand by to board") is not this order: it is a "no-order".
- "belay": cancel the last order.

Only name marks and sail plans listed in the situation. If the captain names a mark that is not listed, or one that fits several, return "clarify".
"Her", with no vessel named, means the vessel the situation says. If the situation says no vessel for "her", or the vessel named is not listed as a vessel in sight, return "clarify" with clarify_about the order kind, and in "words" ask which vessel, naming every vessel in sight by its name: "Which vessel, sir, the hoy or the cutter?", or with one in sight "Which vessel, sir? I see only the hoy."
Never drop part of an order. If the captain gives something these orders cannot hold, such as a speed for any order but "keep-station" and "keep-speed" ("steer east at 4 knots"), or a time ("for twenty minutes"), return "clarify" and ask about it.`;

/** The situation the captain can see, for the user turn. */
function situation(ctx: ParseContext): string {
  const marks = ctx.marks.map((m) => `- id "${m.id}": ${[m.name, ...m.aliases].join(", also called ")}`).join("\n") || "- none in sight";
  const her = herVessel(ctx);
  const vessels = ctx.vessels?.length
    ? `\nVessels in sight: ${ctx.vessels.map((v) => `"${v}"`).join(", ")}.${her ? ` "Her", with no vessel named, means "${her}".` : ' "Her" alone names no one of them.'}`
    : "\nVessels in sight: none.";
  return `Sail plans: ${ctx.presets.map((p) => `"${p}"`).join(", ")}\nMarks in sight:\n${marks}${vessels}`;
}

/** What identifies a request, for recorded answers: a changed prompt misses its recording. */
export function modelRequestKey(line: string, ctx: ParseContext) {
  return { model: MODEL, system: SYSTEM_PROMPT, situation: situation(ctx), line };
}

type Order = ModelOutput["orders"][number];

/** One order from the model as an Intent, or the kind of order whose values are missing. */
function toIntent(o: Order): Intent | { missing: IntentKind } {
  const need = <T>(v: T | null): v is T => v !== null;
  switch (o.kind) {
    case "steer":
      if (!need(o.course_kind) || !need(o.degrees)) return { missing: "steer" };
      return need(o.distance_nm)
        ? { kind: "steer", course: { kind: o.course_kind, deg: o.degrees }, distanceNm: o.distance_nm }
        : { kind: "steer", course: { kind: o.course_kind, deg: o.degrees } };
    case "full-and-by": return o.tack ? { kind: "full-and-by", tack: o.tack } : { kind: "full-and-by" };
    case "make-sail": return need(o.preset) ? { kind: "make-sail", preset: o.preset } : { missing: "make-sail" };
    case "handle-sail": {
      const sails = need(o.sails) ? canonicalSails(o.sails) : null;
      return need(o.sail_work) && sails ? { kind: "handle-sail", work: o.sail_work, sails } : { missing: "handle-sail" };
    }
    case "beat-to":
      return need(o.bearing) && need(o.distance_nm) ? { kind: "beat-to", bearing: o.bearing, distanceNm: o.distance_nm } : { missing: "beat-to" };
    case "round":
      if (!need(o.mark)) return { missing: "round" };
      return o.side ? { kind: "round", mark: o.mark, side: o.side } : { kind: "round", mark: o.mark };
    case "make-for": return need(o.mark) ? { kind: "make-for", target: o.mark } : { missing: "make-for" };
    case "bring-to": return need(o.mark) ? { kind: "bring-to", target: o.mark } : { missing: "bring-to" };
    case "keep-station": {
      if (!need(o.mark) || !need(o.station_mode)) return { missing: "keep-station" };
      // Distances come back in the captain's words and are read as the lexicon reads them.
      const metres = (words: string | null) => (words === null ? undefined : findStationDistance(normalise(words).text)?.m ?? null);
      const until = metres(o.until_words), range = metres(o.station_range_words);
      if (until === null || range === null) return { missing: "keep-station" };
      const intent: Intent = { kind: "keep-station", target: o.mark, mode: o.station_mode };
      if (o.station_mode === "station" && o.station_part) {
        intent.position = { part: o.station_part };
        if (o.station_side) intent.position.side = o.station_side;
        if (range !== undefined) intent.position.range = range;
      }
      if (o.station_mode === "close" || o.station_mode === "separate") {
        if (need(o.rate_kn)) intent.rateKn = o.rate_kn;
        if (until !== undefined) intent.until = until;
      }
      if (o.station_mode === "match" && need(o.rate_kn) && o.rate_kn !== 0) intent.gainKn = o.rate_kn;
      return intent;
    }
    case "match-course":
      if (!need(o.mark)) return { missing: "match-course" };
      return o.with_speed ? { kind: "match-course", target: o.mark, speed: true } : { kind: "match-course", target: o.mark };
    case "keep-speed": return need(o.rate_kn) ? { kind: "keep-speed", kn: o.rate_kn } : { missing: "keep-speed" };
    case "lay-aboard":
      if (!need(o.mark)) return { missing: "lay-aboard" };
      if (o.side) return { kind: "lay-aboard", target: o.mark, side: o.side };
      return o.station_side === "lee" || o.station_side === "weather" ? { kind: "lay-aboard", target: o.mark, of: o.station_side } : { kind: "lay-aboard", target: o.mark };
    default: return { kind: o.kind };
  }
}

/** The model's output as a Reply. */
export function toReply(out: ModelOutput): Reply {
  if (out.kind === "no-order") return { kind: "no-order", message: out.words };
  if (out.kind === "clarify" || out.orders.length === 0) {
    const r: Reply = { kind: "clarify", question: out.words || "Beg pardon, sir?" };
    if (out.clarify_about) r.verb = out.clarify_about;
    return r;
  }
  const intents = out.orders.map(toIntent);
  const missing = intents.find((i): i is { missing: IntentKind } => "missing" in i);
  if (missing) return { kind: "clarify", verb: missing.missing, question: out.words || "Beg pardon, sir?" };
  const [first, ...rest] = intents as Intent[];
  let directive = { intent: first! } as Extract<Reply, { kind: "directive" }>["directive"];
  const head = directive;
  for (const i of rest) { directive.then = { intent: i }; directive = directive.then; }
  return { kind: "directive", directive: head };
}

/** Claude through the Anthropic SDK. Reads ANTHROPIC_API_KEY unless a key is given. */
export class ClaudeInterpreter implements ModelInterpreter {
  #client: Promise<{ beta: { messages: { parse: (p: unknown) => Promise<{ parsed_output: unknown; stop_reason: string }> } } }>;
  #format: Promise<unknown>;

  constructor(opts: { apiKey?: string } = {}) {
    this.#client = import("@anthropic-ai/sdk").then(({ default: Anthropic }) => new Anthropic({ apiKey: opts.apiKey }) as never);
    this.#format = import("@anthropic-ai/sdk/helpers/beta/zod").then(({ betaZodOutputFormat }) => betaZodOutputFormat(ModelOutputSchema));
  }

  async interpret(line: string, ctx: ParseContext): Promise<Reply> {
    const client = await this.#client;
    const res = await client.beta.messages.parse({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low", format: await this.#format },
      system: [{ type: "text", text: SYSTEM_PROMPT, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content: `${situation(ctx)}\n\nThe captain says: "${line}"` }],
    });
    if (res.stop_reason === "refusal" || !res.parsed_output) return { kind: "clarify", question: "Beg pardon, sir? I didn't catch that." };
    return toReply(ModelOutputSchema.parse(res.parsed_output));
  }
}
