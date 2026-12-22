/**
 * Sails named as the captain names them (docs/design/working-the-sails.md, section 5): singly
 * ("the fore topgallant", "the mainsail") or by kind on every mast ("the topgallants", "the
 * courses", "the headsails", "everything").
 */
import type { SailSpec, ShipClass } from "./types.ts";

/** Work on named sails: clew up into the gear, furl, set, let fly, or take a reef in. */
export type SailWork = "clew-up" | "furl" | "set" | "let-fly" | "reef";
export const SAIL_WORK: readonly SailWork[] = ["clew-up", "furl", "set", "let-fly", "reef"];

export type SailKindName = "royal" | "topgallant" | "topsail" | "course" | "headsail" | "staysail" | "spanker" | "studding";

export interface NamedSails {
  ids: string[];
  /** The words to say them back in: "the topgallants", "the main course", "every sail". */
  name: string;
  plural: boolean;
}

/** What kind of sail it is, by its rig and where it stands. */
export function kindOfSail(spec: SailSpec, cls: ShipClass): SailKindName {
  if (spec.studding) return "studding";
  if (spec.kind === "fore-aft") return spec.trim === "spanker" ? "spanker" : spec.trim === "head" ? "headsail" : "staysail";
  if (/royal$/.test(spec.name)) return "royal";
  const level = cls.sections.find((s) => s.id === spec.section)?.level ?? 0;
  return level >= 2 ? "topgallant" : level === 1 ? "topsail" : "course";
}

/** Kinds named on every mast, with the words for them. */
const GROUPS: { words: string[]; name: string; pick: (spec: SailSpec, cls: ShipClass) => boolean }[] = [
  { words: ["royals", "royal sails"], name: "the royals", pick: (s, c) => kindOfSail(s, c) === "royal" },
  { words: ["topgallants", "topgallant sails", "top-gallants", "top gallants", "t'gallants", "t'gallant sails"], name: "the topgallants", pick: (s, c) => kindOfSail(s, c) === "topgallant" },
  { words: ["topsails", "top sails", "top-sails", "tops'ls"], name: "the topsails", pick: (s, c) => kindOfSail(s, c) === "topsail" },
  { words: ["courses", "lower sails"], name: "the courses", pick: (s, c) => kindOfSail(s, c) === "course" },
  { words: ["headsails", "head sails", "jibs"], name: "the headsails", pick: (s, c) => kindOfSail(s, c) === "headsail" },
  { words: ["staysails", "stay sails", "stays'ls"], name: "the staysails", pick: (s) => /staysail$/.test(s.name) },
  { words: ["studding sails", "stunsails", "stuns'ls", "studdingsails"], name: "the studding sails", pick: (s) => !!s.studding },
  {
    words: ["everything", "all sails", "all the sails", "every sail", "sails", "all canvas", "all the canvas", "the lot"],
    name: "every sail", pick: (s) => !s.studding,
  },
];

/** Other words for a single sail. */
const ALIASES: Record<string, string> = {
  foresail: "fore course", "fore sail": "fore course", mainsail: "main course", "main sail": "main course", driver: "spanker",
  // A brig's boom mainsail stands in the spanker's place, and is the same order.
  "boom mainsail": "spanker", "boom main sail": "spanker",
};

/** The sails the words name, or null if they name none (or more than one group). */
export function sailsNamed(cls: ShipClass, words: string): NamedSails | null {
  const w = words.toLowerCase().trim().replace(/\s+/g, " ").replace(/^the /, "");
  if (!w) return null;
  for (const g of GROUPS) {
    if (!g.words.includes(w)) continue;
    const ids = cls.sails.filter((s) => g.pick(s, cls)).map((s) => s.id);
    return ids.length ? { ids, name: g.name, plural: true } : null;
  }
  const single = ALIASES[w] ?? w;
  const spec = cls.sails.find((s) => s.name === single || (single === "spanker" && s.id === "spanker") || `${s.name} sail` === single || s.name === `${single}s`);
  return spec ? { ids: [spec.id], name: `the ${spec.name}`, plural: !!spec.studding } : null;
}

/**
 * How an officer names these sails: a kind on every mast that carries it ("the topgallants"), one
 * sail ("the main topsail"), or each in turn ("the fore topgallant and the main topgallant").
 */
export function nameOfSails(cls: ShipClass, ids: string[]): { name: string; plural: boolean } {
  const want = [...ids].sort().join(",");
  for (const g of GROUPS) {
    const has = cls.sails.filter((x) => g.pick(x, cls)).map((x) => x.id).sort().join(",");
    if (has === want && ids.length > 1) return { name: g.name, plural: true };
  }
  const names = ids.map((id) => `the ${cls.sails.find((x) => x.id === id)?.name ?? id}`);
  if (names.length === 1) return { name: names[0]!, plural: false };
  return { name: `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`, plural: true };
}

/** Whether canonical sail words name a kind on every mast ("topgallants"), not a single sail. */
export function isSailGroup(canonical: string): boolean {
  return GROUPS.some((g) => g.words[0] === canonical);
}

/** The single sails of a ship-rigged vessel, by name, whatever her class carries (the class decides when the order is compiled). */
const SINGLE_SAILS = [
  "fore course", "main course", "fore topsail", "main topsail", "mizzen topsail", "fore topgallant", "main topgallant",
  "mizzen topgallant", "fore royal", "main royal", "mizzen royal", "spanker", "jib", "flying jib", "fore topmast staysail",
  "main staysail", "main topmast staysail", "mizzen staysail",
];

/**
 * The canonical words for the sails named, independent of any class: a kind on every mast
 * ("topgallants", "everything") or a single sail's name ("main course"); null if none.
 */
export function canonicalSails(words: string): string | null {
  const w = words.toLowerCase().trim().replace(/\s+/g, " ").replace(/^the /, "");
  const group = GROUPS.find((g) => g.words.includes(w));
  if (group) return group.words[0]!;
  const single = ALIASES[w] ?? w.replace(/ sail$/, "");
  return SINGLE_SAILS.includes(single) ? single : null;
}

/**
 * The words for work on sails named `name` ("the courses"): the order, and the report when it is
 * done. A course is hauled up, a staysail or jib hauled down, the spanker brailed up; the rest
 * are clewed up.
 */
export function sailWorkWords(work: SailWork | "shake-out", name: string): { order: string; done: string } {
  switch (work) {
    case "shake-out": return { order: `shake a reef out of ${name}`, done: "shaken out" };
    case "clew-up": {
      // Fighting sail (T147): the courses hauled up and the topgallants taken in, not "hauled up" both.
      const fighting = /^(.+course.*) and the topgallants$/.exec(name);
      if (fighting) return { order: `haul up ${fighting[1]} and take in the topgallants`, done: "hauled up and the topgallants taken in" };
      const how = /course/.test(name) ? "haul up" : /staysail|jib|headsail/.test(name) ? "haul down" : /spanker|boom mainsail/.test(name) ? "brail up" : "clew up";
      return { order: `${how} ${name}`, done: { "haul up": "hauled up", "haul down": "hauled down", "brail up": "brailed up", "clew up": "clewed up" }[how]! };
    }
    // A staysail or jib is hauled down, to its gear or stowed (T86: "We'll not furl the flying jib").
    case "furl": return /staysail|jib|headsail/.test(name) ? { order: `haul down ${name}`, done: "hauled down" } : { order: `furl ${name}`, done: "furled" };
    case "set": return { order: `set ${name}`, done: "set" };
    case "let-fly": return { order: `let fly ${name}`, done: "let fly and clewed up" };
    case "reef": return { order: `take a reef in ${name}`, done: "reefed" };
  }
}
