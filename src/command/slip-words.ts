/**
 * The cable slipped with a buoy on it, or buoyed and slipped: one piece of work, for the buoy is bent to the cable's end before the cable goes (orders/anchors.ts, `slip`), or the anchor is not found again.
 * Read as two orders, "slip the cable and put a buoy on it" let it go and then kept the buoy for the next anchor (docs/review/plain-wordings.md).
 * To buoy it only to be ready ("buoy the cable, ready to slip") is left as it is.
 */
const NAME = "(best bower|small bower|sheet|stream|kedge|bower)";
/** What is slipped or buoyed: "it", "our cable", "the small bower's cable", "the end of it"; the anchor's name captured. */
const THING = `(?:it|them|(?:the |its |our |her )?(?:end(?: of (?:it|the cable))?|cable(?:'s)?(?: end)?|anchor(?: cable)?|${NAME}(?: anchor)?(?:'s)?(?: cable| hawser)?))`;
const LET_GO = `(slip|cut)(?: ${THING})?`;
const BUOY = `(?:buoy(?: ${THING})?|(?:put|leave|bend|pass|tie|make fast|have|get) a buoy(?: (?:on|to|onto) ${THING})?)`;
const AND = ",? (?:and then|and|then|but)(?: first)? ";
const BOTH = new RegExp(`(?<=^|\\bthen )(?:${LET_GO}(?:${AND}${BUOY}|,? with a buoy(?: (?:on|to) ${THING})?)|${BUOY}${AND}${LET_GO})(?: first)?(?= then\\b|$)`, "g");

/** The line with each such pair said as the one order that it is. Two anchors named are two orders, and are left. */
export function slipWithBuoy(text: string): string {
  return text.replace(BOTH, (all: string, ...groups: unknown[]) => {
    const said = groups.slice(0, -2).filter((g): g is string => typeof g === "string"), verb = said.find((g) => g === "slip" || g === "cut")!, names = new Set(said.filter((g) => g !== verb));
    if (names.size > 1) return all;
    const [name] = names, cable = name ? `the ${name}'s cable` : "the cable";
    return verb === "cut" ? `cut ${cable}` : `slip ${cable} and buoy it`;
  });
}
