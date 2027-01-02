/**
 * What is read on the road home with the news (docs/design/level-3-the-news.md): what lies on his table, how a passage went, the scenes at Jersey and in the English
 * ports, the letter, and what came of it. Every word here is invented, and Captain d'Auvergne, Lord Spencer, Lord Bridport, Sir Edward Pellew and Sir Peter Parker lived.
 *
 * Two rules of the user's hold over all of it. Nobody suggests Jersey, or Portsmouth, or a faster vessel: such things are only told where they would be told in any case.
 * And no score is shown.
 */
import { compassName, compassWords, norm180 } from "../core/angles.ts";
import type { LatLon } from "../core/geo.ts";
import { numberWords } from "../core/words.ts";
import { beaufortForce, beaufortName } from "../weather/beaufort.ts";
import { between, portOf, toLondon, type Blow, type PortId, type Road } from "./news-road.ts";
import { wellDepth } from "../orders/water.ts";
import { sectionName } from "../ship/ship.ts";
import { atPlymouth, beginsAt, cameOfIt, clearOn, died, london, manyHurt, noTelegraph, onShoreAt, PELLEW, type Aloft, type BearerId, type News, type NewsLetter, type Sent, type VesselId } from "./news.ts";

export interface Page { title: string; lines: string[]; /** The painting over it, by its name among the scenes' stills; only where it shows what the words say. */ shows?: string }
export interface Note { head: string; text: string; shut?: true }

const cap = (w: string): string => w.charAt(0).toUpperCase() + w.slice(1);
const nth = (d: number): string => `${d}${d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th"}`;
/** The day of an hour: "the 19th". Midnight belongs to the day that it ends. */
export const dayWords = (t: number): string => `the ${nth(17 + Math.floor((Math.round(t) - 1) / 24))}`;
/** An hour of the day, to the nearest: "six in the evening", "noon". */
export function clockWords(t: number): string {
  const h = ((Math.round(t) % 24) + 24) % 24;
  if (h === 0) return "midnight";
  if (h === 12) return "noon";
  return `${numberWords(h > 12 ? h - 12 : h)} ${h < 8 ? "in the morning" : h < 12 ? "in the forenoon" : h < 17 ? "in the afternoon" : h < 21 ? "in the evening" : "at night"}`;
}
/** "Six in the evening of the 19th". */
export const whenWords = (t: number): string => `${clockWords(t)}${/noon$|midnight/.test(clockWords(t)) && !clockWords(t).includes(" ") ? " on" : " of"} ${dayWords(t)}`;
const windWords = (w: Blow): string => `a ${beaufortName(beaufortForce(w.kn))} from the ${compassWords(w.from)}`;

/** The captain's orders, for the whole of level 3: the morning of the fight and the road home (picket-level.ts, news-level.ts). */
export const ORDERS = {
  from: "Captain Philippe d'Auvergne, Prince de Bouillon, at Jersey",
  heads: ["The letters", "The passengers", "The enemy"],
  lines: (soldiers: number): string[] => [
    "You are to proceed with the letters that you will receive herewith to the rendezvous of Vice-Admiral Colpoys, which is eight leagues to the westward of Ushant, and to deliver them into his own hands. If when you have been there a night you have seen nothing of him, you are not to look for him any longer.",
    `You are then to make the best of your way to Plymouth, and to land there M. de Kergoat and ${soldiers ? `the ${numberWords(soldiers)} men of his that you carry, who` : "the officers that you carry with him, who"} are promised to another service and are waited for; and you will there report yourself to Vice-Admiral Sir Edmund Carrow, under whose orders you remain.`,
    "If you should fall in with any of the enemy's ships that you have force enough to master, you will do by her what a King's officer ought. But you are to remember whom you have on board, and what is done with them if they are taken. Hereof you are not to fail, as you will answer the contrary at your peril.",
  ],
};
/** How many of M. de Kergoat's men came aboard at Jersey. */
export const embarked = (n: News): number => n.after.soldiers + (n.after.soldiersKilled ?? 0);

const listed = (xs: readonly string[]): string => xs.join(", ").replace(/, ([^,]*)$/, " and $1");
const sailName = (id: string): string => `the ${id.replace(/-/g, " ")}`;
/** So much of a sail shot into holes is worth the telling. */
const HOLED = 0.05;
/** What a ship wants aloft, in sentences; none, if there is nothing to speak of. */
function aloftWords(a: Aloft): string[] {
  const out: string[] = [], holed = Object.entries(a.sails).filter(([, s]) => !s.lost && (s.holes ?? 0) > HOLED).map(([id]) => sailName(id)), many = a.gone.length > 1;
  if (a.gone.length) out.push(`${cap(listed(a.gone.map((id) => `the ${sectionName(id)}`)))} ${many ? "are" : "is"} gone, with all that ${many ? "they" : "it"} carried.`);
  if (a.away.length) out.push(`${cap(listed(a.away.map(sailName)))} ${a.away.length > 1 ? "have" : "has"} been shot away, and there is no spare that will serve.`);
  if (holed.length) out.push(holed.length > 4 ? "A good many of her sails have been shot through." : `${cap(listed(holed))} ${holed.length > 1 ? "have" : "has"} been shot through.`);
  return out;
}
const dotted = (deg: number): string => `${[...compassName(Math.round(deg / 22.5) * 22.5)].join(".").toUpperCase()}.`;

/** What was seen of the frigate at the last, by how the morning came out. */
function frigateWords(n: News): string {
  const { how, frigate } = n.after;
  if (how === undefined) return "The French frigate was last seen at nine, hull down to the southward, and the masthead has had nothing to report of her since.";
  // He was never told of a frigate that morning.
  if (frigate === undefined && how !== "retaken") return `${how === "away" ? "" : how === "by" ? "The brig has gone to her friends. " : "The brig has her own colours up again, and when you last saw her she was standing away to the southward. "}The masthead has had nothing to report since.`;
  if (how === "left" || how === "retaken") return "The French frigate has the Hermine to put to rights, and when you last saw the two of them they were standing away to the southward together.";
  if (how === "by") return "The brig has gone to her friends, and the French frigate has not thought you worth following.";
  return frigate === "back" ? "The French frigate has gone back to the southward, and the masthead has had nothing to report of her since." : "The French frigate has been out of sight of the masthead this hour and more.";
}
/** The morning's wind, if it was another than he has now. */
function windShifted(n: News): string {
  const w = n.after.wind;
  return w === undefined || Math.abs(norm180(w)) < 12 ? "" : ` The wind was at ${compassWords(Math.round(w / 22.5) * 22.5)} when the sun rose, and has gone round since to the north, where Mr Penhallow thinks that it will stay.`;
}

/**
 * The hour between the fight and the chart: what Mr Hext has on his slate. He has hailed the deck already with most of it, if the fight was long enough for that (picket-watch.ts);
 * if not, the hail comes now.
 */
export function theSlate(n: News): Page {
  const { counted, hailed, captain } = n.after, line = numberWords(counted.line);
  return { title: "MR HEXT'S SLATE", ...(captain ? {} : { shows: "m3-hext-slate" }), lines: [
    hailed === "sail" ? `Mr Hext took a glass up to the crosstrees as soon as those sails were hailed to the southward. When there is nobody left within gunshot he comes down by a backstay, with his slate hung round his neck on a piece of spunyarn.`
      : hailed ? `When there is nobody left within gunshot Mr Hext comes down from the crosstrees by a backstay, with his slate hung round his neck on a piece of spunyarn, and brings it to you ${captain ? "where you lie" : "before he has got his breath"}.`
      : `You are hardly clear when the masthead hails that there is another sail to the southward, and then that there are more than can be told over from there by a man without a glass. Mr Hext takes one up to the crosstrees, and is half an hour there, and comes down by a backstay with his slate hung round his neck on a piece of spunyarn.`,
    `There are ${line} strokes on it in a row, which are ships of the line, every one of them with two decks, and round about them a number of smaller strokes, of which some have been rubbed out and put in again because the frigates would not keep still. An arrow under the whole of it points ${counted.course}. He tells you that they were under easy sail, and did not seem to him to be in any hurry.`,
    `It is the Brest fleet, or a good half of it, which Admiral Colpoys was sent here to keep in, and it is at sea with nobody to follow it. Mr Ashby looks at the slate for some time, and asks if he may have it copied into the log.`,
    ...(captain ? ["Mr Rennie has taken a piece of the hammock rail out of your shoulder. He lets you get up, on your promise that you will do no more than sit at a table."] : []),
  ] };
}

/** So many of the worst wounded are taken on shore at Gorey. */
const HOSPITAL = 4;
/** What lies on his table as it begins: the first three open, and the rest to be taken up. */
export function onTheTable(n: News): Note[] {
  const { hurt, aloft, hermine, counted, killed, wounded, soldiers, soldiersHurt = 0, soldiersKilled = 0, how } = n.after, sent = n.sent.some((s) => s.vessel === "hermine");
  const wants = aloft ? aloftWords(aloft) : [], dead = killed ? `${cap(numberWords(killed))} ${killed > 1 ? "men are" : "man is"} dead` : "Nobody has been killed";
  const his = soldiersKilled || soldiersHurt ? `M. de Kergoat has lost ${soldiersKilled ? `${numberWords(soldiersKilled)} of his men killed` : "none of his men"}${soldiersHurt ? `, and has ${numberWords(soldiersHurt)} hurt, who lie beside yours` : ""}.` : soldiers ? `M. de Kergoat and his ${numberWords(soldiers)} are where they were, and have been sick.` : "M. de Kergoat has been sick.";
  // Four of the worst are in the hospital at Gorey once he has been there, and some may not have lived to see it.
  const gone = died(n), ashore = manyHurt(n.after) && n.came.some((c) => c.at.kind === "port" && c.at.port === "jersey") ? HOSPITAL : 0, below = Math.max(0, wounded - gone - ashore);
  const bill = gone || ashore ? `${cap(numberWords(killed + gone))} ${killed + gone > 1 ? "men are" : "man is"} dead${gone ? `, of whom ${numberWords(gone)} died of ${gone > 1 ? "their" : "his"} wounds since the fight` : ""}. Mr Rennie has ${below ? numberWords(below) : "nobody"} in the cockpit${ashore ? `, and ${numberWords(ashore)} on shore in the hospital at Gorey` : ""}.` : `${dead}, and Mr Rennie has ${wounded ? numberWords(wounded) : "nobody"} in the cockpit${!wounded ? "" : manyHurt(n.after) ? ", and does not like the look of some of them" : wounded > 1 ? ", all of whom he expects to keep" : ", whom he expects to keep"}.`;
  const { well } = n.after, pumped = well ? ` There were ${wellDepth(well)} in the well when it was over. The carpenter has plugged every hole since that he can come at, and ${n.t - beginsAt(n.after) < 3 ? "the pumps have not stopped for this hour, and are gaining on it" : "the pumps have had the better of it since"}.` : "";
  const hers = hermine?.aloft && hermine.left !== undefined && hermine.left < 0.95 ? aloftWords(hermine.aloft) : [];
  return [
    { head: `At ${clockWords(n.t)}`, text: `It is Saturday, the 17th of December 1796. ${frigateWords(n)}${windShifted(n)} You have given the deck to Mr Ashby and come below to the chart, for you know where the Brest fleet is, and as far as you can tell nobody else in the King's service does.` },
    { head: "What was seen of the fleet", text: `Mr Hext counted them from the main topmast crosstrees, and has them on his slate: ${numberWords(counted.line)} of the line in sight together, every one of them with two decks, and frigates and smaller vessels about them that would not keep still to be counted. They were steering ${counted.course} under easy sail. ${hermine?.papers ? "" : "Where they are bound nobody aboard can tell you."}`.trim() },
    { head: "The ship", text: wants.length
      ? `${wants.join(" ")} Mr Coombe has bent what he had and knotted the rest, and Mr Penhallow says that she will neither lie so near the wind as she did nor go so fast.${pumped} ${bill} ${his}`
      : hurt && !aloft
      ? `The main topgallant mast is gone, with all that was above it, and the jib-boom with it, so that there is no jib to set. The topsails and the fore course have been shot through in a good many places. Mr Penhallow says that she will neither lie so near the wind as she did nor go so fast, and that he would not answer for more. ${bill}`
      : `She had some rigging cut up, which Mr Coombe has knotted, and she will carry whatever you like to set.${pumped} ${bill} ${his}` },
    ...(hermine && !sent ? [{ head: "The Hermine", text: `${cap(hermine.by ?? "Mr Lisle")} has her, with ${numberWords(hermine.men ?? 25)} of your people, and she keeps within hail. ${hers.length
      ? `${hers.join(" ")} Mr Penhallow has watched her since she was taken, and says that she neither lies so near the wind nor goes so fast as a whole ship of her kind, and has not the hands to put it right.`
      : "Most of your shot went into her hull, and her masts and sails are very little hurt. Mr Penhallow has watched her since she was taken, and says that she lies as near the wind as we ever did, and no nearer, and that she makes no more fuss about it."}` }] : []),
    ...(hermine?.papers ? [{ head: "From her captain's desk", shut: true as const, text: `He had orders to look into the Channel for the English squadron as far as the Casquets, and to be twelve leagues to the westward of Ushant at daybreak on the 27th Frimaire, which is the 17th of December, there to join. With them was a sealed cover, to be opened if he should lose the fleet, and you have opened it. It names a headland, where he is to cruise for five days. The headland is Mizen Head, and Mr Penhallow, who had to turn over a good many charts to find it, has put his finger on the southwest corner of Ireland.` }] : []),
    { head: "Mr Penhallow's log", shut: true, text: `"Wednesday the 14th, Gorey road. Wind N.E., fresh. At ten the Weymouth packet, cutter, weighed and stood out past us close-hauled. By the compass she lay a point and a half nearer the wind than we can. Out of sight within the hour. Received on board ${embarked(n) ? `${numberWords(embarked(n))} soldiers` : "M. de Kergoat and his officers"}. Thursday the 15th. Wind E. Weighed at daylight. Friday the 16th. Wind E. At noon at the rendezvous. Saw no ship. Lay to until midnight, and then stood to the westward under easy sail. Saturday the 17th. Wind ${dotted(n.after.wind ?? 0)}, having shifted in the middle watch. Saw a strange sail before sunrise."` },
    { head: "A newspaper", shut: true, text: `It was printed at Weymouth ten days ago, came over in the packet, and has been through the gunroom. Lord Bridport lies at Spithead with the ships of the Channel fleet, and has given a dinner. A letter from Paris, which has come round by Hamburg, says that the ships at Brest are ready for sea, and that it is Portugal they are meant for. The new line of telegraphs between the Admiralty and the hill above Portsmouth is now at work, and on a clear day last week a question was sent down and the answer had again in less than a quarter of an hour, which the writer supposes will be the ruin of a great many post-horses. The Postmasters General give notice that the mails for the Islands are made up for the packet that leaves Weymouth every Saturday. A lady in Dorchester has lost a spaniel.` },
    { head: "A note of Captain d'Auvergne's", shut: true, text: `It came off with the letters on Wednesday. "You must forgive the haste of this. My last to Sir Edmund went over on Sunday night in the Aristocrat, with the wind as foul as it could be, and he had it before his dinner on Tuesday, and has answered it already. I wish that all my correspondents were so prompt, or so short. Keep M. de Kergoat from the cutlasses if you can."` },
  ];
}

/** Land by which a passage is told. */
const MARKS: readonly (LatLon & { name: string })[] = [
  { name: "Ushant", lat: 48.46, lon: -5.1 }, { name: "the Isle of Bas", lat: 48.745, lon: -4.01 }, { name: "the Seven Islands", lat: 48.88, lon: -3.49 }, { name: "the Lizard", lat: 49.96, lon: -5.2 }, { name: "Start Point", lat: 50.222, lon: -3.642 },
  { name: "Guernsey", lat: 49.45, lon: -2.6 }, { name: "Scilly", lat: 49.92, lon: -6.3 }, { name: "Portland Bill", lat: 50.514, lon: -2.456 }, { name: "Cape Barfleur", lat: 49.696, lon: -1.266 }, { name: "the Isle of Wight", lat: 50.58, lon: -1.3 },
];
function bearsFrom(p: LatLon): string {
  const m = MARKS.reduce((a, b) => (between(p, a).miles <= between(p, b).miles ? a : b)), { miles, bearing } = between(p, m);
  return `${m.name} bore ${compassWords(bearing)}, ${numberWords(Math.max(1, Math.round(miles)))} mile${Math.round(miles) > 1 ? "s" : ""}`;
}
/** How she went, as the master writes it: noon and midnight, and what the wind did. */
export function passageLog(road: Road, left: number): string[] {
  const out: string[] = [];
  let about = 0, entered = false;
  for (const l of road.log) {
    if (l.what === "about") { about++; continue; }
    if (l.t - left < 3 || road.arrives - l.t < 2) { if (l.what !== "wind") continue; }
    const went = about ? ` She had gone about ${about === 1 ? "once" : about === 2 ? "twice" : `${numberWords(about)} times`}${entered ? " since the last entry" : ""}.` : "";
    if (l.what === "wind") out.push(`At ${whenWords(l.t)} the wind changed, to ${windWords(l.wind)}.`);
    else { out.push(`At ${whenWords(l.t)} ${bearsFrom(l.at)}.${went}`); about = 0; entered = true; }
  }
  return out;
}

const COUNT = (x: NewsLetter, n: News): string => (x.number === "counted" ? `${numberWords(n.after.counted.line)} sail of the line, counted from the masthead, and how they steered` : x.number === "all" ? "the whole of the Brest fleet, seventeen sail of the line" : "a great number of large ships");

/** The letter: what he is asked, and what he may put. */
export const numberAsked = (n: News): { title: string; lines: string[]; choices: { words: string; number: NewsLetter["number"] }[] } => ({
  title: "THE LETTER",
  lines: [`You sit down to write it, with the chart under the paper. Whoever opens it will move ships by what you say, and will want to know first how many of the enemy there are.`],
  choices: [
    { words: `Write that ${numberWords(n.after.counted.line)} of the line were counted together, steering ${n.after.counted.course}, and that there may be more.`, number: "counted" },
    { words: "Write that it is the whole of the Brest fleet, seventeen of the line.", number: "all" },
    { words: "Write that they were a great number of large ships.", number: "some" },
  ],
});
export const boundAsked = (n: News): { title: string; lines: string[]; choices: { words: string; bound: NewsLetter["bound"] }[] } => ({
  title: "THE LETTER",
  lines: ["After that he will want to know where they are going."],
  choices: [
    ...(n.after.hermine?.papers ? [{ words: "Copy out her captain's sealed orders, with the headland in them and the five days, and put the French in with the letter.", bound: "papers" as const }] : []),
    { words: "Write that you don't know it.", bound: "unknown" },
    { words: "Write that they are bound for Ireland.", bound: "ireland" },
    { words: "Write that they are bound for Portugal, which is what the newspaper has from Paris.", bound: "portugal" },
  ],
});

/** Jersey, as he comes to it, or comes on shore there again. */
export function gorey(n: News, first: boolean): Page {
  const night = n.t % 24 < 7 || n.t % 24 >= 22;
  return { title: "GOREY", ...(first && night ? { shows: "m3-gorey" } : {}), lines: first ? [
    `You bring up in the road at Gorey at ${whenWords(n.t)}, and are pulled on shore to Captain d'Auvergne, ${night ? "who comes down to you with his coat over his nightshirt and a candle in his hand" : "who has been told that it is you, and has wondered why"}. He takes you to the room over the gate, shuts the door himself, and reads Mr Hext's figures standing up.`,
    `"I have been telling them since October that they would come out," he says, "and I find that I did not believe it. I have nothing here to send against a single one of these. You are Sir Edmund's officer, Captain, and not mine, and I shall not tell you your business."`,
    `M. de Kergoat, who has come on shore in the same boat, asks whether his men are to get down. ${manyHurt(n.after) ? `${died(n) ? `${cap(numberWords(died(n)))} of the wounded died on the way here. ` : ""}Mr Rennie has asked already for the hospital, and has taken ${numberWords(HOSPITAL)} of his people up to it in blankets.` : ""}`.trim(),
  ] : [`Captain d'Auvergne has a fire in the room over the gate, and has not gone ${night ? "back to bed" : "out"}. It is ${clockWords(n.t)}.${n.sent.some((s) => s.hasty) ? " He has written his own letter all the same, and has it on the table before him with nobody to give it to." : ""}`] };
}
/** What can be seen from his window, and what he says of it when he is asked whose they are. */
export function fromTheWindow(n: News): string[] {
  const gone = (v: VesselId) => n.sent.some((s) => s.vessel === v), packet = n.t >= 41;
  return [
    gone("aristocrat") ? "The Aristocrat's moorings are empty." : `The Aristocrat lies at her moorings under the castle, a lugger of some eighty tons with her boats alongside. "She is hired by the Crown, and she is under my orders," says Captain d'Auvergne.`,
    gone("mail") ? "There is a space off the pier where the packet lay." : packet ? `The Weymouth packet is in. She came round the point at dusk on Sunday, a cutter with a very long boom, and has landed her mail. "She belongs to the Postmasters General," he says, "and there is an agent to tell you so."` : `The Weymouth packet is looked for by dark ${n.t < 24 ? "on Sunday" : "this evening"}, if this wind holds.`,
    gone("privateer") ? "" : `He tells you, as the news of the place, that there is a privateer's cutter round at St Helier, the Brave, with a crew aboard and nowhere to go, because her owner has been told that there's nothing at sea worth taking.`,
  ].filter(Boolean);
}
/** A line of the vessels there, for the chart's notes: those that he can see from his own deck. */
export function inTheRoad(n: News): Note[] {
  return [{ head: "In the island", text: fromTheWindow(n).join(" ") }];
}
/** Ashore, between the letters. */
export const lieHere = "Lie here for orders. You have done what you can.";

/** Whoever's vessel it is, and what he wants for her. */
export function askedFor(n: News, v: VesselId): { title: string; lines: string[]; choices: { words: string; does: "go" | "at-once" | "leave" }[] } | null {
  switch (v) {
    case "aristocrat": return { title: "THE ARISTOCRAT", lines: [`"You shall have her," says Captain d'Auvergne, and sends down to tell them to get their boats in. It will be two hours before they are ready. He would like to read your letter before it goes, and to put one of his own in with it.`], choices: [
      { words: "Let him read it, and wait for his.", does: "go" }, { words: "Tell him that it can't wait for his, and that she must go as soon as she has her anchor up.", does: "at-once" }, { words: "Think better of it.", does: "leave" } ] };
    case "mail": return { title: "THE WEYMOUTH PACKET", lines: [`The agent for the packets is a Mr Bisson, and has to be fetched from his supper. He says that she is the King's mail, that no officer of any service has a right to her, and that he'll lose his place. He says it twice, and then he waits to see what you will do.`], choices: [
      { words: "Give him a paper to say that you have taken her against his will, and take her.", does: "go" }, { words: "Leave the mail where it is.", does: "leave" } ] };
    case "privateer": return { title: "THE BRAVE, PRIVATEER", lines: [`You ride over to St Helier, where her owner keeps a shop. He is called Vardon, and he'll be glad to oblige the King with her for two hundred pounds, which he does not doubt that the Admiralty will pay, and he has written out a paper by which you will pay it if they don't.`], choices: [
      { words: "Put your name to it.", does: "go" }, { words: "Wish him a good evening.", does: "leave" } ] };
    case "hermine": return null;
  }
}
export const VESSEL_NAMES: Readonly<Record<VesselId, string>> = { aristocrat: "the Aristocrat", mail: "the packet", privateer: "the Brave", hermine: "the Hermine" };
/** Whom he sends. */
export function bearerAsked(n: News, v: VesselId): { title: string; lines: string[]; choices: { words: string; bearer: BearerId }[] } {
  // Mr Lisle has the prize, while she is with us.
  const hers = n.after.hermine, inHer = !!hers && (hers.by ?? "Mr Lisle") === "Mr Lisle" && v !== "hermine" && !n.sent.some((s) => s.vessel === "hermine"), gone = (b: BearerId) => (b === "lisle" && (inHer || n.after.lisle !== undefined)) || n.sent.some((s) => s.bearer === b);
  const all: { words: string; bearer: BearerId }[] = [
    { words: "Mr Ashby, who is the surest of them, and whom you can worst spare.", bearer: "ashby" },
    { words: v === "hermine" ? "Mr Lisle, who has her already, and would like nothing better." : "Mr Lisle, who has asked for it twice since he heard of it.", bearer: "lisle" },
    { words: "Mr Hext, who is fifteen, and counted the ships himself.", bearer: "hext" },
  ];
  return { title: "WHO IS TO GO", lines: [`Somebody must go in ${VESSEL_NAMES[v]} with the letter, and put it into the right hand at the end of it. By the custom of the service the officer who brings such news is made, and every one of them knows it.`], choices: all.filter((x) => !gone(x.bearer)) };
}
export const BEARERS: Readonly<Record<BearerId, string>> = { ashby: "Mr Ashby", lisle: "Mr Lisle", hext: "Mr Hext" };
export const awayWords = (s: Sent): string => s.vessel === "hermine"
  ? `${BEARERS[s.bearer]} goes over the side with the letter inside his shirt, and at ${clockWords(s.left)} the Hermine fills and stands away. Her people give you a cheer, in which some of the prisoners are heard to join.`
  : `At ${whenWords(s.left)} ${VESSEL_NAMES[s.vessel]} goes out by the castle with ${BEARERS[s.bearer]} aft in a borrowed oilskin. She lies very close to the wind, and has a good deal of water coming over her, and he looks back once.`;

/** The sun is up over Gorey road between these hours, in December. */
const SUN = { up: 8, down: 16 };
/** The letter sent, and the vessel gone with it. The painting is of a cutter, which the packet and the Brave are, by the sun. */
export function awayPage(n: News, s: Sent): Page {
  const h = s.left % 24, cutter = s.vessel === "mail" || s.vessel === "privateer";
  return { title: "AWAY", ...(cutter && h >= SUN.up && h < SUN.down ? { shows: "m3-cutter-away" } : {}), lines: [letterSays(n, s.letter), awayWords(s)] };
}

/** At sea, where there was nobody. */
export const nobodyHere = (n: News): string[] => [
  `You came to the place at ${whenWords(n.came.at(-1)!.t)}, and stood to and fro over it for six hours with a man at each masthead. They saw ${n.looked > 1 ? "nothing at all" : "a great many gulls, and towards the end of it a Danish brig, who had met with nobody"}. It is now ${whenWords(n.t)}.`,
];
/** When he is met with at last. */
export const metWith = (n: News): string[] => [
  `On ${dayWords(n.t)} you fall in with a frigate of Sir Edward Pellew's, and go aboard of her with your news. Her captain hears you very civilly, and then shows you a newspaper. He has orders for any of Sir Edmund's ships that he may meet with, and they are to go into Plymouth directly.`,
];

/** An English port, as he gives the news in himself. */
export function inPort(n: News, port: PortId): Page {
  const name = portOf(port).name, when = whenWords(n.t), already = n.sent.some((s) => s.port === port && s.arrives < n.t), night = n.t % 24 < 7 || n.t % 24 >= 22;
  // He is painted as he rings, his room in the Dock lit by candles and the sky behind him nearly dark: within two hours of sunset, or as it begins to be light.
  const h = n.t % 24, dusky = (h >= SUN.down + 0.5 && h < SUN.down + 2) || (h >= SUN.up - 1 && h < SUN.up - 0.25);
  if (port === "plymouth") return { title: "PLYMOUTH", ...(dusky && !already ? { shows: "m3-dock" } : {}), lines: [
    `You let go in the Sound at ${when}, and are at Sir Edmund's door in Dock before the sails are furled. ${night ? "The porter has to be knocked up to let you in, and Sir Edmund reads your account of it at the foot of the stairs, by the porter's lantern." : "He reads your account of it without sitting down."} ${already ? "He has had the substance of it already, by your own boat, and wishes to be told the rest." : `Then he ${night ? "has his secretary called" : "rings for his secretary"}, and asks him how soon a man could be on the London road.`}`,
    `"You were sent to find Colpoys, and you have found Morard de Galles," he says. "I do not know that I have ever had an order so much exceeded." ${n.after.soldiers ? night ? "The soldiers are to be landed at the Barbican as soon as it is light, and M. de Kergoat has come on shore already to ask where." : "The soldiers are being landed at the Barbican while he speaks, and M. de Kergoat is heard upon the stairs." : "M. de Kergoat is heard upon the stairs."}` ] };
  const up = port === "portsmouth" ? toLondon(port, n.t, clearOn(n))! : null, why = noTelegraph(n, n.t);
  if (up) return { title: "PORTSMOUTH", lines: [
    `You come in by St Helens at ${when}, and pass under the sterns of Lord Bridport's fleet, which is lying at Spithead with ${night ? "a lantern in every top" : "its washing out"}. Sir Peter Parker, who commands in the port, has you in at once. He reads the paper, and looks out of the window at the hill. ${up.by === "telegraph" && !why.dark ? "Then he sends a lieutenant up it at a run, who is down again within the half-hour to say that London has the whole of it, and has answered." : why.dark ? up.by === "telegraph" ? "There is nothing to be done with it in the dark, and he has a man put there to begin as soon as he can see the next one." : "There is nothing to be done with it in the dark, so he sends for a chaise and four, and your letter is on the London road before you have finished his coffee." : "Then he sends a lieutenant up it at a run, who comes down again to say that there is a haze, and that he can't make out the next station at all. Your letter goes up by the road, in a chaise and four."}`,
    `It has been at work only some weeks, he tells you, and he has not yet had anything to say by it that could not have gone with the fish. He asks under whose orders you are; and when you have told him he says that Sir Edmund will be very much interested to hear of it.` ] };
  return { title: name.toUpperCase(), lines: [`You bring up at ${name} at ${when}, and no admiral lives there. The collector of the customs finds you a chaise and a man to go in it, and by the time that the horses are put to there is a crowd in the street, which has been told that the French have landed.`] };
}

const bearerTells = (n: News): Page | null => {
  const l = london(n), b = l?.from.bearer;
  if (!l || !b) return null;
  const port = portOf(l.from.port!).name, got = `We got in at ${whenWords(l.from.arrives)}`, why = noTelegraph(n, l.from.arrives);
  const went = l.by === "telegraph" ? "They had me up on the hill to see it go, and the whole of it was gone in less time than I have taken to write this; and before I was down again London had answered that it was understood." : `${l.from.port === "portsmouth" ? why.dark ? "It was too dark to work the telegraph, and Sir Peter Parker would not keep me for it. " : "There was a haze, and they could not make out the next hill from the telegraph. " : ""}They gave me a chaise and four, and I was at the Admiralty at ${whenWords(l.at)}.${l.from.port === "portsmouth" && why.dark && why.haze ? " Nothing had come by the telegraph before me, for none of the hills could be seen all that day." : ""}`;
  const text: Record<BearerId, string[]> = {
    ashby: [`"Sir, I have to acquaint you that your letter is delivered. ${got}, with no accident. ${went} I am told that I am to have a commission as commander, and I should be obliged if you would have my chest kept dry until I can send for it. I had not looked to leave her so. I am, Sir, your most obedient humble servant, Robert Ashby."`],
    lisle: [`"Sir, it is done. ${got}, and I was never so wet. ${went} ${l.by === "telegraph" ? "Sir Peter Parker asked me to dine." : "Lord Spencer had me in himself, and asked me to sit down, and asked me what sort of officer you were, and I hope that I did you justice."} They tell me I am to have a step for it, which ought to be yours. Henry Lisle."`],
    hext: [`"Honoured Sir, I have the honour to acquaint you that I have given in the letter. ${got}. The porter took me for somebody's son, and I was half an hour upon the stairs. ${went} A gentleman with a great many papers asked me whether I was certain that it was seven, and I showed him my slate. I have been given five guineas and a pair of gloves. I am, with great respect, Thomas Hext."`],
  };
  return { title: `${BEARERS[b].toUpperCase()} TO YOU, ${port.toUpperCase()}`, lines: text[b] };
};

function spencer(n: News): Page {
  const c = cameOfIt(n), letter = c.london?.from.letter, title = "LORD SPENCER TO YOU, ADMIRALTY";
  const guess = [
    c.guessed.includes("number") ? `You state as a fact that there were seventeen of the line. I have since been told that your own people counted ${numberWords(n.after.counted.line)}. It happens that seventeen sailed; but I would rather have had what you saw.` : "",
    c.guessed.includes("ireland") ? "You say that they were bound for Ireland, and do not say how you knew it. We could do nothing upon that, for three other gentlemen had written that week to tell us as certainly that it was Lisbon, and it is a pity, since you were right." : "",
    c.guessed.includes("portugal") ? "You told us that they were bound for Portugal. Two frigates were sent to Lisbon upon the strength of it. I understand that it was the enemy himself who was at the pains of spreading that report, and I am sorry that he should have found an officer of ours to carry it for him." : "",
  ].filter(Boolean);
  if (c.admiralty === "distinguished") return { title, shows: "m3-spencer", lines: [
    `"Sir, I lost no time in laying your letter before the King. We had it ${c.london!.by === "telegraph" ? "off the roof of this house" : c.london!.from.bearer ? "by your officer's hand" : "by express"} on ${dayWords(c.london!.at)}, and ${PELLEW.london - c.london!.at >= 24 ? "it was more than a day after that" : "the best part of a day went by"} before we had a word of it from any other quarter. ${letter!.bound === "papers" ? "The paper out of the French captain's desk went to Dublin the same night, and was of more use than all the rest together." : "I could wish that you had been able to tell me where they were going, but you say plainly that you do not know, and I have been obliged to you for that as well."}"`,
    ...guess.map((g) => `"${g}"`),
    `"Lord Bridport was ordered to sea within the hour. I am sorry to say that he is at Spithead yet. I have desired that your name may be put before me when the next post ship is to be given away. Spencer."` ] };
  if (c.admiralty === "approved") return { title, shows: "m3-spencer", lines: [
    `"Sir, I have received your letter, and my Lords Commissioners are pleased to approve of your having sent it. It was here on ${dayWords(c.london!.at)}, and Sir Edward Pellew's own account came in ${PELLEW.london - c.london!.at >= 24 ? "a day behind it" : "upon the heels of it"}, so that we had the satisfaction of finding that two officers could agree. ${letter!.number === "some" ? "He had counted them." : letter!.bound === "papers" ? "The French captain's orders, which nobody else could have sent us, have gone to Dublin." : ""}`.trim() + `"`,
    ...guess.map((g) => `"${g}"`) ] };
  return { title: "THE SECRETARY OF THE ADMIRALTY TO YOU", lines: [
    c.london && c.guessed.includes("portugal") ? `"Sir, I am commanded by my Lords Commissioners to acknowledge your letter, which was received on ${dayWords(c.london.at)}."` : `"Sir, I am commanded by my Lords Commissioners of the Admiralty to acknowledge the receipt of your letter concerning the enemy's fleet, and to acquaint you that their Lordships had already been informed. I am, Sir, your very humble servant, Evan Nepean."`,
    ...guess.map((g) => `"I am further to say, by Lord Spencer's direction: ${g}"`) ] };
}

/** What has become of the corvette, if she was taken. */
function prize(n: News): string {
  if (!n.after.hermine) return "";
  const s = n.sent.find((x) => x.vessel === "hermine"), port = s ? s.port : n.own?.port ?? "jersey";
  return !port ? " Of the Hermine I hear nothing at all." : port === "plymouth" ? " The Hermine is in Hamoaze, and the dockyard think well of her." : ` The Hermine is at ${portOf(port).name}, by what I hear, and I should have liked to see her here.`;
}

function carrow(n: News): Page {
  const c = cameOfIt(n), title = "SIR EDMUND CARROW TO YOU, PLYMOUTH DOCK", told = atPlymouth(n), ours = n.own?.port === "plymouth";
  const men = `${c.landed ? "M. de Kergoat's people are on shore here, and have eaten me out of bread." : n.own?.port ? `I understand that M. de Kergoat's people are at ${portOf(n.own.port).name}. I was ordered to have them here, and the officer who waited for them has gone back to his inn.` : "M. de Kergoat's people are at Jersey again, by Captain d'Auvergne's account, and I suppose that they may as well be there as here."}${prize(n)}`;
  if (c.carrow === "distinguished") return { title, lines: [
    `"Sir, I had your letter at ${whenWords(told!)}, and was able to write to their Lordships that an officer of mine had seen the Brest fleet, before they could write and tell me of it. I have been eleven years waiting to do so. ${men}"`,
    ours ? `"You will refit, and give your people some leave. I do not say where you are to go next, because I have not done thinking of it. Edmund Carrow."` : `"I don't inquire how you came to send so many people upon one errand. Edmund Carrow."` ] };
  if (c.carrow === "approved") return { title, lines: [
    `"Sir, ${ours ? "I have had your account from your own mouth, and make no complaint of it, except that I had read it first in a letter from London" : "I have your letter, and am obliged to you for it. It came in by one door as a messenger from Falmouth came in by the other"}. ${men} An admiral likes to be told by his own captains what his own captains have seen. Edmund Carrow."` ] };
  return { title, lines: [
    `"Sir, I learn from ${c.london && c.london.at < 104 - 32 ? "a clerk at the Admiralty" : "Falmouth"} that the Brest fleet is at sea, and that it was you who saw it. ${men} You were under my orders on the 17th of December, and I believe that you are so now. When you have leisure, I should be glad to be told what you have been doing. Edmund Carrow."` ] };
}

function hisPeople(n: News): Page {
  const c = cameOfIt(n), { hurt, how, kergoat, lisle, prisoners } = n.after, lost = c.died ? `${cap(numberWords(c.died))} more of the wounded died before you could bring ${c.died > 1 ? "them" : "him"} to ${portOf(onShoreAt(n)?.port ?? "plymouth").name} and a bed on shore. Mr Rennie gives you the name${c.died > 1 ? "s" : ""}, and says that he can't tell whether he would have kept ${c.died > 1 ? "them" : "him"}, and that he has been asking himself.` : `Mr Rennie has kept every one of those who were alive when you sat down to the chart on the 17th, and has told you so twice, which for him is boasting.`;
  return { title: "ABOARD THE PELICAN", lines: [
    lost,
    `${n.sent.some((s) => s.bearer === "ashby") ? lisle ? "Mr Ashby's chest has gone, and his cabin stands empty." : "Mr Ashby's chest has gone, and Mr Lisle has his cabin, and has hit his head on the same beam that he did." : "Mr Ashby has the decks as they should be, and has asked whether the topgallant masts are to be painted."} ${n.sent.some((s) => s.bearer === "hext") ? "Mr Hext is back, and has to be asked not to wear the gloves." : "Mr Hext has not rubbed out his slate."}${lisle === "taken" ? ` Nothing has been heard yet of Mr Lisle, or of the ${numberWords(prisoners ?? 20)} men who were taken with him.` : lisle === "hurt" ? " Mr Lisle is on his feet again, against Mr Rennie's orders." : ""}`,
    `M. de Kergoat takes his leave of you upon the quarterdeck${kergoat || (hurt && how === undefined) ? ", with his arm in a handkerchief" : ""}. "You had us in sight of seven ships, Captain, and we are all to be hanged by any one of them," he says. "My men wish me to tell you that they were never so sick in their lives, and that they would go with you again."`,
  ] };
}

/** What a vessel cost him that was not his to send. */
function bills(n: News): Page | null {
  const c = cameOfIt(n), out: string[] = [];
  if (n.sent.some((s) => s.vessel === "mail")) out.push(`The Postmasters General have written to the Admiralty to complain of an officer who took His Majesty's packet with the mails for England in her, and ${c.admiralty === "empty" ? "the Admiralty has sent the letter on to you to answer" : "the Admiralty has replied that the mails were never delivered so soon"}.`);
  if (n.sent.some((s) => s.vessel === "privateer")) out.push(`Mr Vardon of St Helier has sent in his paper for two hundred pounds. ${c.admiralty === "empty" ? "The Navy Board can't find that the service was ordered by anybody, and it will be stopped out of your pay." : "The Navy Board has passed it, and wishes to know why it was not two vessels for the same money."}`);
  return out.length ? { title: "TWO SHEETS FROM YOUR AGENT", lines: out } : null;
}

function newspaper(n: News): Page {
  const c = cameOfIt(n), warned = !!c.london && c.london.at < 5 * 24 && c.london.from.letter.bound === "papers";
  return { title: "A NEWSPAPER, THE MIDDLE OF JANUARY", lines: [
    `The French armament has come to nothing. They were off Bantry Bay, in the southwest of Ireland, on the 21st of December, and some of them lay in it for a week, near enough to the beach to see who was standing on it, while it blew a hard gale from the eastward with snow. Not a man was landed. They cut their cables and went home by ones and twos, and some of them have not got there.`,
    warned ? `The General at Cork is praised for having had notice of their coming, by way of Dublin, two days before they were seen. The people had driven their cattle up into the hills, and have now to go and find them again.` : `The General at Cork had the first word of them from a gentleman who saw them out of his bedroom window.`,
    `Lord Bridport got to sea on the 3rd of January, after two of his ships had run foul of two others and a fifth had been aground. Vice-Admiral Colpoys came into Spithead on the 31st, with his ships a good deal shaken, and is to be relieved. He had never seen the enemy. ${n.looked ? "By the track that is printed with it, he was some twenty leagues from where you looked for him." : ""}`.trim(),
    `It is not known what has become of the frigate that had the French admiral in her.`,
  ] };
}

function courtMartial(n: News): Page {
  const sent = n.sent.length > 0;
  return { title: "A COURT MARTIAL, HELD ON BOARD THE CAMBRIDGE IN HAMOAZE", lines: [
    `The court is assembled to inquire into the conduct of the commander of His Majesty's sloop Pelican, who on the 17th of December had the Brest fleet in sight, and was the first officer in the service to know that it was at sea. The news was in London on the 22nd. It was brought by Sir Edward Pellew.`,
    `The Judge Advocate reads out your log${sent ? ", and then the date upon your letter," : ""} day by day, and has nothing to add to it. ${n.looked ? "You tell them that you were looking for the admiral. The president asks whether your orders did not say that you were to look for him for one night." : "You are asked where you were going, and you tell them, and somebody writes it down."} Mr Ashby is called, and says that the ship was at all times in good order.`,
    `They are an hour about it. The sword on the table has its point toward you when you come in again. You are not dismissed the service; you are dismissed your ship.`,
  ] };
}

/** What came of it, a page at a time. */
export function whatCameOfIt(n: News): Page[] {
  const c = cameOfIt(n);
  if (c.martial) return [courtMartial(n), newspaper(n)];
  return [bearerTells(n), spencer(n), carrow(n), bills(n), hisPeople(n), newspaper(n)].filter((p): p is Page => !!p);
}
export const letterSays = (n: News, l: NewsLetter): string => `The letter says that you saw ${COUNT(l, n)}${l.bound === "papers" ? ", and encloses her captain's orders" : l.bound === "unknown" ? ", and that you cannot tell where they are bound" : `, and that they are bound for ${l.bound === "ireland" ? "Ireland" : "Portugal"}`}.`;
