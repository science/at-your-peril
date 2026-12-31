/** A word to be passed to somebody of what he does already: the surgeon told to be ready, and the boat's officer to wait for Mademoiselle Corlay's hand (present/word-passed-words.ts answers). */
import type { DeckIntent } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";

const SURGEON = "(?:(?:the |our )?(?:surgeon|doctor)|mr rennie)";
const READY = "(?:(?:to |should |must |is to )?(?:get|be|make|stand|have|hold|prepare)(?: (?:himself|everything|his (?:people|mates|instruments|things|table)))*(?: (?:ready|by|prepared))?|ready|standing by|prepared)";
const FOR = "(?: (?:for|to (?:receive|take|treat)) (?:(?:the|some|our|any|more|a|many|few|lot of) )*(?:wounded|hurt|casualties|men|them|sick|work|action|fight)(?: men)?)?(?: (?:below|now|please|at once))*";
const TOLD = [
  new RegExp(`^(?:tell|warn|have|get|ask|order|let|bid|want|i want|see that) ${SURGEON} (?:is )?${READY}${FOR}$`),
  new RegExp(`^${SURGEON} (?:is to|must|should|had better) ${READY}${FOR}$`),
  new RegExp(`^(?:warn|alert) ${SURGEON}$|^let ${SURGEON} know$|^(?:send|pass|give) (?:the |a )?word (?:to|for) ${SURGEON}(?: ${READY}${FOR})?$`),
];
/** Of the readying words, those that say nothing of being ready: "have the surgeon get", "tell the surgeon to be". */
const SAID_READY = /\b(?:ready|stand(?:ing)? by|prepared?|warn|alert|know|word)\b/;

const WOMAN = "(?:mademoiselle corlay|mlle corlay|miss corlay|mademoiselle|(?:the )?(?:young )?(?:woman|lady))";
const HAND = `(?:(?:${WOMAN}(?:'s)? (?:hand|signal|sign|wave))|her hand|(?:${WOMAN}|she) (?:shows?|holds up|puts up|raises|lifts|waves|gives|makes)(?: (?:him|them|us))?(?: (?:with|a|the))?(?: (?:her|hand|signal|sign))*)`;
const WAITS = new RegExp(`\\b(?:wait|waits|stay|stays|hold|keep|keeps|lie)\\b.*\\b(?:for|till|until) ${HAND}$`);

/** Null unless it is one of them; her hand, only where there are people to be landed. */
export function readWordPassed(said: string, ctx: ParseContext): DeckIntent | null {
  if (SAID_READY.test(said) && TOLD.some((t) => t.test(said))) return { kind: "word", to: "surgeon" };
  return ctx.service && WAITS.test(said) ? { kind: "word", to: "her-hand" } : null;
}
