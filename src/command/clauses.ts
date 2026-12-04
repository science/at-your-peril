/**
 * Step 2 of the layered parse: split a normalised line into clauses, one order each.
 * "tack then make for no 1" → ["tack", "make for no 1"]. Only "then" and "and then" split, for
 * now: "and" alone also joins the parts of one order ("three hundred and thirty", "meet her and
 * steady"), so a line joined by "and" alone is left whole for the classifier or the model.
 */
export function splitClauses(text: string): string[] {
  return text.split(/\s*\b(?:and then|then)\b\s*/).map((c) => c.trim()).filter(Boolean);
}
