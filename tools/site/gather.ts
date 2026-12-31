/**
 * What may go on the public site, and nothing else (docs/design/the-public-site.md, "The gate"). Every file is named here, by itself or by the kind that its folder holds; one that
 * is not stops the build, and so does one with anything in it that is not for the public. Pure: build.ts copies.
 */

/** Files by their paths on the site. A star is any name with no folder in it. */
export const ALLOWED: readonly string[] = [
  "index.html", "site.css", "play.css", "page.js", "site.json", "credits/index.html", "play/index.html", "assets/*.js",
  "deck/index.html", "deck/NOTICES.txt", "deck/assets/*.js", "deck/assets/*.css", "deck/bunting/bunting.json", "deck/bunting/bunting.bin", "deck/people/people.json", "deck/people/people.bin",
  "scene/index.html", "scene/letter.html", "scene/scene.html", "scene/week.html", "scene/flagship.html", "scene/NOTICES.txt", "scene/assets/*.js", "scene/assets/*.css",
  "scene/bunting/bunting.json", "scene/bunting/bunting.bin", "scene/carrow-standing/sheet.json", "scene/carrow-standing/*.webp", "scene/fonts/IMFeENrm28P.ttf", "scene/fonts/IMFeENit28P.ttf", "scene/fonts/OFL.txt",
  "scene/harbour/land.bin", "scene/harbour/shapes.json", "scene/harbour/SOURCES.txt", "scene/mix/*.webp", "scene/stills/*.webp",
  "scene/plates/*/layout.json", "scene/plates/*/meta.json", "scene/plates/*/ids.png", "scene/plates/*/depth.png", "scene/plates/*/*.webp",
  "coast/saint-brieuc.packed", "coast/saint-brieuc.chart.json", "coast/saint-brieuc.json", "coast/streams.json", "coast/tide-saint-malo.json", "coast/tide-saint-quay.json",
];
/** In the pages' builds, and known to be no part of the site. */
export const LEFT_BEHIND: readonly string[] = ["scene/scenes.html"];

const asPattern = (glob: string): RegExp => new RegExp(`^${glob.split("*").map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&")).join("[A-Za-z0-9_.-]+")}$`);
const PATTERNS = ALLOWED.map(asPattern);
export const allowed = (path: string): boolean => PATTERNS.some((p) => p.test(path)) && !path.split("/").some((s) => s.startsWith("."));

/** A picture of the game's is some hundreds of kilobytes: one of many megabytes has not been made ready. */
export const PICTURE_MOST = 3e6;
const PICTURE = /\.(webp|png|jpe?g)$/, WORDS = /\.(html|js|css|json|txt|svg)$/;
/** These carry their makers' own notices, with their makers' own addresses. */
const NOTICES = new Set(["credits/index.html", "deck/NOTICES.txt", "scene/NOTICES.txt", "scene/fonts/OFL.txt"]);

const KEYS: readonly [RegExp, string][] = [
  [/\bsk-[A-Za-z0-9_-]{16,}/, "a key"], [/\b(?:ghp|gho|ghs|ghu|github_pat)_[A-Za-z0-9_]{16,}/, "a key of GitHub's"], [/\bAKIA[0-9A-Z]{16}\b/, "a key of Amazon's"], [/\bAIza[0-9A-Za-z_-]{30,}/, "a key of Google's"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, "a key of Slack's"], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a private key"], [/\beyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}/, "a signed token"],
  [/\b(?:TYPESAFE|ANTHROPIC|OPENAI)_API_KEY["']?\s*[:=]\s*["'][^"']{8,}/, "a key"], [/\bBearer [A-Za-z0-9._-]{20,}/, "a key"],
];
/** What is wrong with a file's words; nothing, if it may go. */
export function wrongIn(path: string, text: string): string[] {
  const out: string[] = [], found = (re: RegExp, what: string) => { const m = re.exec(text); if (m) out.push(`${path}: ${what} (${m[0].slice(0, 60)})`); };
  found(/\/(?:home|Users)\/[A-Za-z][\w.-]*|[A-Z]:\\\\?Users\b/, "a path of somebody's machine");
  found(/sourceMappingURL=/, "a map of the source");
  if (!NOTICES.has(path)) found(/[A-Za-z0-9][A-Za-z0-9._%+-]*@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[a-z]{2,}\b/, "an email address");
  for (const [re, what] of KEYS) found(re, what);
  return out;
}
/** What is wrong with a file of the site: where it lies, how large it is, and what is in it. `text` is asked for only of a file of words. */
export function wrongWith(path: string, bytes: number, text: () => string): string[] {
  if (!allowed(path)) return [`${path}: not on the list of what the site holds (tools/site/gather.ts)`];
  if (PICTURE.test(path)) return bytes > PICTURE_MOST ? [`${path}: a picture of ${(bytes / 1e6).toFixed(1)} MB, which has not been made ready for the site`] : [];
  return WORDS.test(path) ? wrongIn(path, text()) : [];
}
