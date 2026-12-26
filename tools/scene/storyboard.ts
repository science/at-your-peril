/**
 * A storyboard of a scene in paintings, drawn from its book and nothing else (docs/design/the-lightbox.md, "The storyboard"):
 *   npx tsx tools/scene/storyboard.ts <book>... [--out <folder>]        castle, passengers, council, flagship, or any book of src/exercise/books; `all` for every one;
 *                                                                       or breakfast, the officers' council, on one of its mornings (council-trials.ts): breakfast=wounded; or a night with the boats: cutting-out=sand, battery=castle
 * One HTML sheet for each, whole in itself: every moment in the order it is come to, each line a framed panel with its painting, or, where that is not made yet, with what is to be seen in it
 * (cards.json); beneath it what is told; then what the captain may say, how each is answered, what it does, and where it leads; and what else he may be taken to mean in his own words.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { BOOKS } from "../../src/exercise/books/index.ts";
import { bookNamed } from "../../src/exercise/council-trials.ts";
import { PASSENGERS, RENOUF } from "../../src/exercise/jersey.ts";
import type { Act, Book, Change, Consequence, Line, When } from "../../src/exercise/lightbox.ts";
import type { Effect } from "../../src/exercise/scenes.ts";

const HERE = dirname(fileURLToPath(import.meta.url)), STILLS = join(HERE, "public", "stills");
interface Card { title: string; who: string[]; seen: string }
export interface Pictures { cards: Readonly<Record<string, Card>>; people: Readonly<Record<string, string>>; /** The painting, as an address with the whole of it inside; null where there is only a card, or nothing. */ painted: (name: string) => string | null }

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"([^"]*)"/g, "\u201c$1\u201d").replace(/"/g, "\u201c").replace(/'/g, "\u2019");
const short = (s: string, n = 46) => (s.length > n ? `${s.slice(0, n).replace(/\s+\S*$/, "")}...` : s);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const PEOPLE: Record<string, string> = { dauvergne: "Captain d'Auvergne", carrow: "Sir Edmund", people: "the ship's people", ...Object.fromEntries([...PASSENGERS, RENOUF].map((p) => [p.id, p.short])) };
const person = (id: string) => PEOPLE[id] ?? `the ${id.replace(/-/g, " ")}`;

/** What a consequence does, said shortly; null for what the player need not be shown, that somebody is met. */
export function effectWords(e: Effect): string | null {
  if ("meet" in e) return null;
  if ("regard" in e) return `${capital(person(e.regard))} thinks ${Math.abs(e.by) > 1 ? "much " : ""}${e.by > 0 ? "better" : "worse"} of him (${e.by > 0 ? "+" : ""}${e.by})`;
  if ("spent" in e) return `He is ${e.spent} pounds the poorer`;
  if ("paid" in e) return `He pays ${person(e.paid)} the ${e.pounds} pounds he owed`;
  if ("ledger" in e) return `Written in the ledger: ${e.ledger.cause}`;
  if ("service" in e) return `For the service: ${Object.entries(e.service).map(([k, v]) => `${k}, ${String(v).replace(/-/g, " ")}`).join("; ")}`;
  if ("fitting" in e) return `The ship gets ${e.fitting}`;
  if ("letter" in e) return `A letter for his papers, from ${e.letter.from}`;
  const [k, v] = Object.entries(e)[0]!; return `${capital(k)}: ${typeof v === "object" ? JSON.stringify(v) : String(v)}`;
}

/** What he says, or does, that does this. */
const saidOf = (b: Book, act: string): string => { for (const m of Object.values(b.moments)) for (const s of m.says ?? []) if (s.act === act) return s.words; for (const m of Object.values(b.moments)) for (const x of m.own?.means ?? []) if (x.act === act) return x.meant; return act; };
/** A condition in words: how the scene was come to by the trial's own name for it, and a count by what he has said to move it. */
export function whenWords(b: Book, w: When | undefined): string {
  if (!w) return "";
  if ("fact" in w) return [w.is].flat().map((v) => b.trials.find((t) => Object.keys(t.facts).length === 1 && t.facts[w.fact] === v)?.words.replace(/^(With|Lately|As|Without|After)/, (x) => x.toLowerCase()) ?? `if \u201c${w.fact}\u201d is \u201c${v}\u201d`).join(", or ");
  if ("all" in w) return w.all.map((x) => whenWords(b, x)).join(", and "); if ("any" in w) return w.any.map((x) => whenWords(b, x)).join(", or "); if ("not" in w) return `not (${whenWords(b, w.not)})`;
  const up = Object.entries(b.acts).filter(([, a]) => a.changes?.some((c) => c.count === w.count && c.by > 0)).map(([id]) => id), from = b.counts[w.count]?.from, by = up.length && up.length <= 2 ? up.map((a) => `\u201c${short(saidOf(b, a).replace(/^\(|\)$/g, ""), 40)}\u201d`).join(" or ") : "";
  if (from === 0 && by && w.least === 1 && w.most === undefined) return `once he has said ${by}`; if (from === 0 && by && w.most === 0 && w.least === undefined) return `until he has said ${by}`;
  // A count that one thing alone brings to just this is only the book's way of saying that he has said it (the officers' council, whose every act has its number).
  const { least, most } = w, just = least !== undefined && least === most && least > 0 && from === 0 ? Object.entries(b.acts).filter(([, a]) => a.changes?.some((c) => c.count === w.count && c.by === least)) : [];
  if (just.length === 1 && up.length > 1) return `after \u201c${short(saidOf(b, just[0]![0]).replace(/^\(|\)$/g, ""), 60)}\u201d`;
  const no = b.counts[w.count]?.least ?? (from === 0 && !Object.values(b.acts).some((a) => a.changes?.some((c) => c.count === w.count && c.by < 0)) ? 0 : -Infinity);
  return `with \u201c${w.count}\u201d at ${least !== undefined && most !== undefined ? (least === most ? least : `${least} to ${most}`) : least !== undefined ? `${least} or more` : most === no ? most : `${most} or less`}`;
}

const one = (shows: string | readonly string[] | undefined, b: Book): string[] => (shows === undefined ? [] : typeof shows === "string" ? [...(b.gallery[shows] ?? [shows])] : [...shows]);
/** The names a sentence of the book has in it, put in. */
const named = (b: Book, s: string) => s.replace(/\{(\w+)\}/g, (all, n: string) => b.names[n] ?? all);

/** The moments in the order they are come to. */
export function inOrder(b: Book): string[] { const seen: string[] = [], go = (at: string) => { if (seen.includes(at)) return; seen.push(at); for (const n of b.moments[at]!.next ?? []) go(n.to); }; go(b.first); return [...seen, ...Object.keys(b.moments).filter((m) => !seen.includes(m))]; }

const title = (id: string) => capital((/[ ,]/.test(id) ? id : id.replace(/([A-Z])/g, " $1").toLowerCase()).replace(/-/g, " "));
const colour = (words: string) => (/["\u201c]/.test(words) ? "" : " told");

function frame(b: Book, pics: Pictures, name: string | undefined, others = 0): string {
  const more = others > 0 ? `<i class="more">or ${others} other${others > 1 ? "s" : ""}</i>` : "";
  if (!name) return `<div class="frame same"><span>The same picture</span></div>`;
  const src = pics.painted(name), card = pics.cards[name];
  if (src) return `<div class="frame" role="img" aria-label="${esc(card?.title ?? name)}" style="background-image:var(--${name})">${more}</div>`;
  const who = card?.who.map((w) => pics.people[w]?.split(/[,:]/)[0]).filter(Boolean).join(", ");
  return `<div class="frame card"><b>${esc(card?.title ?? name)}</b><p>${esc(card?.seen ?? "Not described yet.")}</p><i>${esc(who ? `In it: ${who}.` : "Nobody in it.")}</i>${more}</div>`;
}
const cond = (b: Book, w: When | undefined) => (w ? `<p class="when">${esc(capital(named(b, whenWords(b, w))))}</p>` : "");
const does = (b: Book, effects: readonly Consequence[] | undefined, changes: readonly Change[] | undefined): string => {
  const out = (effects ?? []).flatMap((c) => { const w = effectWords(c.effect); return w ? [`${named(b, w)}${c.when ? `, ${named(b, whenWords(b, c.when))}` : ""}`] : []; });
  for (const c of changes ?? []) for (const g of b.goals) if ("count" in g.when && g.when.count === c.count && (g.when.least ?? 0) >= 1 && c.by > 0) out.push(`Towards: ${named(b, g.words)}`);
  return out.length ? `<ul class="does">${out.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>` : "";
};
function panel(b: Book, pics: Pictures, l: Line, i: number, shows: readonly string[], tag = ""): string {
  return `<figure class="panel"><div class="top"><span class="no">${tag}${i + 1}</span></div>${frame(b, pics, shows[0], shows.length - 1)}<figcaption>${cond(b, l.when)}<p class="words${colour(l.words)}">${esc(named(b, l.words))}</p></figcaption></figure>`;
}
function answers(b: Book, pics: Pictures, a: Act): string {
  let had = ""; const otherwise = (l: Line) => (a.answers.length > 1 && !l.when ? `<p class="when">Otherwise</p>` : cond(b, l.when));
  return a.answers.map((l) => { let s = one(l.shows, b); if (s[0] === had) s = []; else had = s[0] ?? had; return `<div class="answer">${s.length ? frame(b, pics, s[0], s.length - 1) : ""}<div>${otherwise(l)}<p class="words${colour(l.words)}">${esc(named(b, l.words))}</p></div></div>`; }).join("");
}

/** It may be said until it has been. */
const onceOnly = (b: Book, act: string, w: When | undefined) => !!w && "count" in w && w.most === 0 && w.least === undefined && !!b.acts[act]!.changes?.some((c) => c.count === w.count && c.by > 0) && Object.values(b.acts).filter((a) => a.changes?.some((c) => c.count === w.count && c.by > 0)).length === 1;

/** The sheet of one book. */
export function storyboard(b: Book, pics: Pictures): string {
  const order = inOrder(b), scene = (id: string) => order.indexOf(id) + 1, link = (id: string) => `<a href="#${id}">${scene(id)}. ${title(id)}</a>`;
  const leads = (id: string) => (b.moments[id]!.next ?? []).map((n) => `<li>${n.to === id ? "Stays here" : link(n.to)}${n.when ? ` <span class="if">${esc(named(b, whenWords(b, n.when)))}</span>` : ""}</li>`).join("");
  const all = [...new Set([b.opens, ...Object.values(b.gallery).flat(), ...Object.values(b.moments).flatMap((m) => [...one(m.shows, b), ...m.lines.flatMap((l) => one(l.shows, b))]), ...Object.values(b.acts).flatMap((a) => a.answers.flatMap((l) => one(l.shows, b)))])], painted = all.filter((n) => pics.painted(n)).length;
  const moment = (id: string): string => {
    const m = b.moments[id]!; let had = "";
    const panels = m.lines.map((l, i) => { const s = one(l.shows, b), shows = s.length ? s : i === 0 ? one(m.shows, b) : [], first = shows[0] === had ? [] : shows; if (shows[0]) had = shows[0]; return panel(b, pics, l, i, first, `${scene(id)}.`); }).join("");
    const says = (m.says ?? []).map((s, i) => { const act = b.acts[s.act]!; return `<li class="say"><div class="said"><span class="no">${i + 1}</span><p>${esc(named(b, s.words))}</p>${onceOnly(b, s.act, s.when) ? `<p class="when">Once only</p>` : cond(b, s.when)}</div>${s.told ? `<p class="words told">${esc(named(b, s.told))}</p>` : ""}${answers(b, pics, act)}${does(b, act.effects, act.changes)}${act.stays ? `<p class="stays">Answered, and the question stands.</p>` : ""}</li>`; }).join("");
    const written = new Set((m.says ?? []).map((s) => s.act)), free = (m.own?.means ?? []).filter((x) => !written.has(x.act));
    const own = m.own ? `<section class="own"><h3>Or in his own words</h3><p>Besides what is written above, he may be taken to mean any of these. ${free.length ? "" : "There is nothing besides."}</p><dl>${free.map((x) => `<div><dt>${esc(x.meant)}${x.when ? ` <span class="if">${esc(named(b, whenWords(b, x.when)))}</span>` : ""}</dt><dd>${b.acts[x.act]!.answers.map((l) => `${l.when ? `<span class="if">${esc(capital(named(b, whenWords(b, l.when))))}: </span>` : ""}${esc(named(b, l.words))}`).join("<br>")}${does(b, b.acts[x.act]!.effects, b.acts[x.act]!.changes)}</dd></div>`).join("")}</dl>
      ${m.own.means.some((x) => x.check) ? `<p class="asked"><b>If he only seems to have decided, he is asked outright:</b> ${m.own.means.flatMap((x) => (x.check ? [esc(named(b, x.check.words))] : [])).join(" <i>Or:</i> ")}</p>` : ""}<p class="asked"><b>If it cannot be told what he means:</b> ${m.own.unsure.map((l) => esc(named(b, l.words))).join(" <i>Then:</i> ")}</p><p class="asked"><b>If nobody foresaw it:</b> ${m.own.beside.map((l) => esc(named(b, l.words))).join(" <i>Then:</i> ")}</p></section>` : "";
    return `<section class="moment" id="${id}"><header><h2><span>${scene(id)}</span>${title(id)}</h2></header>${panels ? `<div class="strip">${panels}</div>` : `<div class="strip">${panel(b, pics, { words: "(Nothing is told: it is the last picture.)" }, 0, one(m.shows, b), `${scene(id)}.`)}</div>`}${says ? `<h3>He may say</h3><ol class="says">${says}</ol>` : ""}${own}${m.next ? `<div class="leads"><h3>And then</h3><ul>${leads(id)}</ul></div>` : ""}</section>`;
  };
  const ends = b.ends.filter((e) => e.lines.length || e.when), end = ends.length ? `<section class="moment"><header><h2>How it ends</h2></header><ol class="says">${ends.map((e) => `<li class="say">${cond(b, e.when) || (ends.length > 1 ? `<p class="when">Otherwise</p>` : "")}${e.lines.map((l) => `<p class="words${colour(l.words)}">${esc(named(b, l.words))}</p>`).join("")}</li>`).join("")}</ol></section>` : "";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(b.title)}: storyboard</title><style>${STYLE}:root{${all.flatMap((n) => { const src = pics.painted(n); return src ? [`--${n}:url("${src}")`] : []; }).join(";")}}</style></head>
<body><header class="head"><div><p class="which">Storyboard</p><h1>${esc(b.title)}</h1><p>${esc(named(b, b.place))}</p></div>
<dl><div><dt>Pictures</dt><dd>${painted} painted, ${all.length - painted} still to paint</dd></div><div><dt>He may come away with</dt><dd>${b.goals.map((g) => esc(named(b, g.words))).join("<br>") || "Nothing is set"}</dd></div>${b.trials.length > 1 ? `<div><dt>It may be come to</dt><dd>${b.trials.map((t) => esc(t.words)).join("<br>")}</dd></div>` : ""}</dl></header>
<nav aria-label="The moments"><ol>${order.map((id) => `<li>${link(id)}${b.moments[id]!.own ? `<span title="He may say his own words here">own words</span>` : ""}</li>`).join("")}</ol></nav>
<main>${order.map(moment).join("")}${end}</main></body></html>
`;
}

/** Blue pencil for the directions, as on any storyboard; ink for what the player reads; red for the conditions. */
const STYLE = `
:root{--paper:#e9ebec;--sheet:#f8f9f9;--ink:#1d2329;--soft:#59636c;--blue:#2a6a9e;--red:#a4382a;--rule:#c3c9cd;--card:#2a2f33;--card-ink:#dfe4e6;--prose:"Iowan Old Style","Palatino Linotype",Palatino,"Book Antiqua",Georgia,serif;--label:"Avenir Next Condensed","Roboto Condensed","Arial Narrow","Liberation Sans Narrow",Arial,sans-serif}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:4rem}body{margin:0;background:var(--paper);color:var(--ink);font:17px/1.5 var(--prose)}
p,ul,ol,dl,dd,figure,h1,h2,h3{margin:0;padding:0}ul,ol{list-style:none}a{color:var(--blue)}a:focus-visible{outline:2px solid var(--blue);outline-offset:2px}
.head{display:flex;flex-wrap:wrap;gap:1.5rem 4rem;justify-content:space-between;padding:2.2rem clamp(1rem,4vw,3.5rem) 1.6rem}.head h1{font-size:clamp(2rem,4vw,3rem);line-height:1.05;font-weight:600}.which,.head dt{font:600 .82rem/1.4 var(--label);color:var(--blue)}.head>div>p:last-child{color:var(--soft);margin-top:.35rem}
.head dl{display:flex;flex-wrap:wrap;gap:1rem 2.4rem;font-size:.92rem;line-height:1.4}.head dl>div{max-width:19rem}
nav{position:sticky;top:0;z-index:2;background:var(--ink);padding:.6rem clamp(1rem,4vw,3.5rem);overflow-x:auto}nav ol{display:flex;gap:1.6rem;white-space:nowrap;font:600 .95rem/1.5 var(--label)}nav a{color:#fff;text-decoration:none}nav a:hover{text-decoration:underline}nav span{color:#8fc0e6;font-weight:400;margin-left:.45rem;font-size:.85em}
main{padding:0 clamp(1rem,4vw,3.5rem) 5rem}.moment{background:var(--sheet);margin-top:2rem;padding:1.4rem clamp(1rem,2.4vw,2rem) 2rem;border-top:4px solid var(--ink)}
h2{font-size:1.65rem;line-height:1.2;font-weight:600}h2 span{color:var(--blue);margin-right:.6rem}h3{font:600 1.05rem/1.3 var(--label);color:var(--blue);margin:2rem 0 .8rem}
.strip{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,21rem),1fr));gap:1.6rem 1.4rem;margin-top:1.1rem}.top{margin-bottom:.3rem}.no{font:600 .9rem/1 var(--label);color:var(--blue)}
.frame{position:relative;aspect-ratio:16/9;border:2px solid var(--ink);overflow:hidden;background:var(--card) center/cover}.frame .more{position:absolute;right:0;bottom:0;background:var(--ink);color:#fff;font:.78rem/1 var(--label);padding:.3rem .45rem}
.card{color:var(--card-ink);padding:.8rem .95rem;overflow:auto;font-size:.84rem;line-height:1.38}.card b{display:block;font-size:1.08rem;line-height:1.25;margin-bottom:.35rem;color:#fff}.card>i:not(.more){display:block;margin-top:.4rem;color:#a9b3b9}
.same{background:none;border:1.5px dashed var(--rule);aspect-ratio:auto;padding:.5rem .8rem;color:var(--soft);font:.88rem/1.4 var(--label)}
figcaption{padding-top:.6rem}.words{max-width:68ch}.told{font-style:italic}.when{font:.9rem/1.35 var(--label);color:var(--red);margin-bottom:.25rem}.if{font:.92rem/1.35 var(--label);color:var(--red);font-style:normal}
.says{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,25rem),1fr));gap:1.4rem}.say{border-top:1px solid var(--rule);padding-top:.8rem}.said{display:grid;grid-template-columns:1.3rem 1fr;gap:0 .4rem;font-weight:600;margin-bottom:.6rem}.said .no{padding-top:.42rem}.said .when{grid-column:2;font-weight:400}
.answer{display:grid;gap:.6rem;margin-top:.6rem}.answer .frame{width:min(100%,21rem)}.answer+.answer{margin-top:1.1rem}
.does{margin-top:.7rem;padding-left:.8rem;border-left:3px solid var(--blue);font:.93rem/1.45 var(--label);color:var(--ink);font-style:normal}.stays{font:.93rem/1.4 var(--label);color:var(--soft);margin-top:.5rem}
.own{margin-top:2rem;border-top:1px solid var(--rule)}.own h3{margin-top:1.2rem}.own>p{color:var(--soft);font-size:.95rem;max-width:75ch}.own dl{margin:1rem 0}.own dl>div{display:grid;grid-template-columns:minmax(0,19rem) minmax(0,1fr);gap:.3rem 1.6rem;padding:.7rem 0;border-top:1px solid var(--rule);font-size:.95rem}.own dt{font:.95rem/1.4 var(--label)}.own dd{max-width:68ch}.asked{margin-top:.5rem}.asked b{font:600 .95rem/1.4 var(--label)}.asked i{color:var(--blue)}
.leads ul{display:flex;flex-direction:column;gap:.3rem}
@media(max-width:40rem){.own dl>div{grid-template-columns:1fr}}
@media print{nav{display:none}.moment{break-inside:auto;background:none}.panel,.say{break-inside:avoid}}
`;

/** The pictures as they are on disk: a painting made small enough to go in the sheet; a stand-in card is no painting (cards.py). */
export function onDisk(): Pictures {
  const { pictures, people } = JSON.parse(readFileSync(join(HERE, "cards.json"), "utf8")) as { pictures: Record<string, Card>; people: Record<string, string> }, had = new Map<string, string | null>();
  const small = `import sys,io,base64\nfrom PIL import Image\nim=Image.open(sys.argv[1])\nif im.size==(1600,900): sys.exit(0)\nim=im.convert("RGB"); im.thumbnail((900,900)); o=io.BytesIO(); im.save(o,"WEBP",quality=74); sys.stdout.write(base64.b64encode(o.getvalue()).decode())`;
  const painted = (name: string): string | null => { const f = join(STILLS, `${name}.webp`); if (!had.has(name)) { const it = existsSync(f) ? execFileSync("python3", ["-c", small, f], { maxBuffer: 1 << 26 }).toString() : ""; had.set(name, it ? `data:image/webp;base64,${it}` : null); } return had.get(name)!; };
  return { cards: pictures, people, painted };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const args = process.argv.slice(2), at = args.indexOf("--out"), out = at < 0 ? join(HERE, "boards") : args.splice(at, 2)[1]!, one = (w: string) => { const [id, morning] = w.split("="); return bookNamed(id!, { morning }); }, want = args.includes("all") ? Object.keys(BOOKS) : args, bad = want.filter((w) => !one(w));
  if (!want.length || bad.length) { console.error(`${bad.length ? `There is no book called ${bad.join(" or ")}. ` : ""}Name a book: ${Object.keys(BOOKS).join(", ")}, or all.`); process.exit(1); }
  mkdirSync(out, { recursive: true }); const pics = onDisk(); for (const w of want) { const f = join(out, `${w}.html`); writeFileSync(f, storyboard(one(w)!, pics)); console.log(f); }
}
