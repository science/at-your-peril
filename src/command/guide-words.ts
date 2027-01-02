/**
 * The jolly boat called for in the captain's own words, to go ahead of the ship or to lie at the bar with her light (orders/channel-lead.ts): the user, 2026-12-29, asked whether she could
 * be had after a no to the master's offer, and "how flexible is the wording". Six ways of twenty-eight were understood. So it is read by what is in the line, and not by its order:
 * a boat (or the man who goes in her), and what she is to do. A line about anything else that a boat does is left to its own frame.
 */
import type { DeckIntent } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";

/** The boat, and not the word for putting one in the water: "launch the jolly boat". */
const LAUNCH = "launch(?! (?:the|a|our|that|another|1|boat|jolly|cutter|her)\\b)";
const BOAT = new RegExp(`\\b(?:jolly[ -]?boat|(?:a|the|1|another|our|that) boat|send boat|cutter|${LAUNCH}|some(?:one|body)|a man|(?:master's )?mates?|midshipman)\\b`);
const OTHER_BOAT = new RegExp(`\\b(cutter|${LAUNCH})\\b`);
/** Going before the ship: ahead of her, leading her, or sounding for her. */
export const GOES_AHEAD = /\b(?:ahead|(?:in|out|up) front|before us|lead|leads|leading|(?:we'll|we can|us to|we may) follow|guide|guides|guiding|sound|sounds|sounding|soundings|(?:feel|find|feeling|finding|light|lighting|show(?: us)?|showing us) (?:out )?(?:the |our )?(?:way|channel|deep water)|show us|light us|lead ?line|pilot us)\b/;
/** Lying at the bar as a mark. */
const AT_THE_BAR = /\b(?:bar|mouth of (?:the )?channel|end of (?:the )?channel)\b/;
const MARKS_IT = /\b(?:lie|lies|lying|light|lantern|lamp|mark|marks|pole|station|post|wait|anchor|down)\b/;
/** Sent there, and no more said: "send the cutter down to the bar". */
const SENT_THERE = /\b(?:send|get|have|take|put|order|bid|tell)\b.* (?:go )?(?:to|for) (?:the )?bar\b/;
/** What else a boat is sent for, or done with; the ship's own orders, taken one by one; and the boat's own officer called up. */
const ELSE = /\b(?:soldiers?|royalists?|men|beach|shore|ashore|cove|rock|mill|passengers|meet|outside|recall|hoist|tow|towing|astern|signal|hail|come|back|load|weigh|anchor up|steer|course|sails?|topsails?|heave|sweeps|speed|knots|enemy|brig|lugger|draw|noise|water on|prize|board)\b/;
const NOT_ORDERED = /^(?:is|are|was|where|what|how|why|when|who|which|does|do|did|has|have (?:we|you|they)|will|if|don't|do not|never|not|no(?! matter)|belay|avast|cancel|keep)\b|\b(?:don't|do not|never|instead of|no need)\b/;
/** Said of an offer that he has refused: "send her after all". */
const AFTER_ALL = /\b(?:after all|(?:on )?(?:2nd|second) thoughts?|changed (?:my|our) mind|on reflection|thought better of it)\b/;
const SEND_HER = /^(?:(?:yes|very well|all right|right|now|then|ok|okay|well),? )*(?:send|get|lower|launch|man|put|have) (?:the )?(?:jolly[ -]?boat|her)(?: (?:out|off|away|down|now|then|please|in the water))*$/;
const HERSELF = /\b(?:jolly[ -]?boat|her|boat|mate)\b/;

/** Null unless it is that. The cutter or the launch named, the first lieutenant says which boat it shall be. */
export function readGuideWords(said: string, ctx: ParseContext): Extract<DeckIntent, { kind: "guide" }> | null {
  if (!ctx.marks.some((m) => m.place && m.id === "entry") || NOT_ORDERED.test(said)) return null;
  const ahead = GOES_AHEAD.test(said), bar = AT_THE_BAR.test(said) && (MARKS_IT.test(said) || SENT_THERE.test(said));
  if (ctx.guideRefused && !ELSE.test(said) && HERSELF.test(said) && (AFTER_ALL.test(said) || (!ctx.soldiers && SEND_HER.test(said)))) return { kind: "guide", want: ahead ? "lead" : "lie" };
  if (!BOAT.test(said) || ELSE.test(said) || !(ahead || bar)) return null;
  const named = OTHER_BOAT.exec(said)?.[1] as "cutter" | "launch" | undefined;
  // At the bar is where she lies, whatever is said of going down to it; ahead of us, she goes with us.
  return { kind: "guide", want: bar && !/\b(?:lead|leading|guide|of us|before us)\b/.test(said) ? "lie" : "lead", ...(named && !/jolly/.test(said) ? { boat: named } : {}) };
}

/** The whole line kept together where all of it is that one order: "lower the jolly boat and have her feel the way for us". */
export const guideWhole = (text: string, ctx: ParseContext): string[] | null => (/\band\b|,/.test(text) && readGuideWords(text, ctx) ? [text] : null);
