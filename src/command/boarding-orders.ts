/**
 * The orders of a captain with an enemy fast alongside (docs/design/boarding-while-fighting.md, B1), in the words he would use. Read before anything else while she
 * is fast, and nowhere else: there "fire at her quarterdeck" is grape, "hold on" is said to the men across, and "how is he doing?" is asked of Mr Lisle.
 */
import type { DeckFightIntent, Intent } from "../orders/directive.ts";
import type { ParseContext } from "./context.ts";

type Place = NonNullable<DeckFightIntent["at"]>;

const PLACES: [RegExp, Place][] = [
  [/\b(?:fore ?castle|fo'?c'?s'?le|foc ?sle|bows?|head|forward|fore part|front)\b/, "forecastle"],
  [/\b(?:waist|midships|amidships|gangways?|middle|main ?deck)\b/, "waist"],
  [/\b(?:quarter ?deck|aft|stern|poop|after part|wheel|helm|back)\b/, "quarterdeck"],
];
const placeOf = (s: string): Place | undefined => PLACES.find(([re]) => re.test(s))?.[1];

const SECOND = /\b(?:second (?:party|lot|wave|boarders|division)|(?:mr )?coombe|boatswain|bosun|bo'?sun|other (?:party|lot|half)|the rest(?: of (?:them|the boarders))?|reserves?|reinforcements?|more (?:men|hands|boarders)|everybody else)\b/;
const MARINES = /\b(?:marines?|soldiers|jollies|red ?coats|lobsters|sergeant|musketry|muskets|musket men|sharpshooters)\b/;
const FIRST = /\b(?:first (?:party|lot)|(?:mr )?lisle|boarders|boarding party)\b/;
/** Over she goes: any way of sending men across. */
const GO = /\b(?:away|over (?:you go|the bows?|her bows?|her rail|with (?:you|them)|the side|the rail|there)|(?:go|get|send|jump|follow|charge|rush|board|attack|storm|cross|lead)\b.*|go|board(?: her| them)?|at (?:them|her)|after (?:him|them|her)|follow him|across)\b/;

/** Soldiers carried in our own ship (orders/soldiers.ts): where they are, what they are to fire at, and over with them. */
const TROOPS = /\b(?:soldiers?|troops|royalists?|chouans|infantry(?:men)?)\b/, HER_TROOPS = /\b(?:her|their|the enemy'?s?|enemy) (?:soldiers?|troops|infantry(?:men)?)\b/;
function readTroops(s: string): DeckFightIntent | null {
  if (!TROOPS.test(s) || HER_TROOPS.test(s)) return null;
  const at = placeOf(s), k = (what: DeckFightIntent["what"], where: typeof at = undefined): DeckFightIntent => ({ kind: "deck-fight", what, who: "soldiers", ...(where ? { at: where } : {}) });
  if (/^(?:how|what|where|who|is|are|has|have (?:they|we|you)|can|report)\b/.test(s)) return k("how");
  if (/\b(?:do not|don'?t|never|cheer|pumps?)\b/.test(s)) return null;
  if (/\b(?:man|work|serve|load|help|haul|to)\b.*\b(?:guns?|carronades?|braces|sails|sweeps|yards)\b/.test(s)) return k("work");
  if (/\b(?:stand up|on (?:your|their) feet|get up|rise)\b/.test(s)) return k("stand-up");
  if (/\b(?:recall|come back|(?:call|bring|get|fetch|pull|fall) .*\bback|back aboard|retreat|withdraw|retire)\b/.test(s)) return k("recall");
  if (/\b(?:lie|lay|crouch|kneel|duck|heads? down|cover|flat)\b/.test(s)) return k("lie-down");
  if (/\b(?:stand by|ready|prepare|muster|assemble|form|fall in|on deck|up)\b/.test(s) && !/\bher\b/.test(s)) return k("stand-by");
  if (/\b(?:below|under hatches|hatch(?:es|way|ways)?|hold(?=$)|out of (?:the )?(?:sight|way)|hide|hidden|down)\b/.test(s)) return k("below");
  if (/\b(?:fire|firing|shoot|shot|volleys?|muskets?|musketry|aim|sweep|clear|pick off)\b/.test(s)) return k("muskets", at);
  if (/\b(?:hold|halt|stand fast|stay|stop)\b/.test(s)) return k("hold");
  if (/\b(?:her|their|the enemy'?s?)\b/.test(s) && at) return k("away", at);
  if (/\b(?:over|away|board|aboard|across|after|follow|charge|attack|storm|rush|at (?:them|her)|go)\b/.test(s)) return k("away", at);
  if (/\b(?:rail|side|hammocks?|bulwarks?|nettings?)\b/.test(s)) return k("stand-up");
  return at || /\brepel\b/.test(s) ? k("post", at) : null;
}

/** Whether it is time, or may be done: a question to the first lieutenant, and the ship is not run aboard of her for it (T315). */
const WHETHER = /^(?:can|could|may|might|shall|should|ought|do|does|is|are|when|dare)\b.*\b(?:board(?:ed|ing)?|send (?:them|the (?:men|people|boarders)|our (?:men|people)) (?:over|across))\b/;
const ASKED: Intent = { kind: "ask", about: "task" };
/** The people of the ship by a landsman's words, sent across or got ready for it. */
const HANDS = "(?:(?:the |our |all (?:the |our )?|your )*(?:men|people|hands|crew|lads|sailors)|them|them all|everyone|everybody|all of them)";
const SENT_OVER = new RegExp(`^(?:(?:send|get|put|throw) )?${HANDS} (?:over|across|aboard(?: of)?(?: her)?|on ?to her(?: deck)?)(?: there| to her| now)?$|^send (?:everyone|everybody|them all)$|^(?:get|go|jump|leap|climb|swarm) (?:over there|across|aboard(?: her)?|on ?to her(?: deck)?)$|^(?:capture|seize) her$`);
const MADE_READY = new RegExp(`^(?:get|make|have) ${HANDS} ready(?: to (?:board(?: her)?|go (?:over|across)))?$|^arm ${HANDS}$`);

/** Null unless it is one of them. */
export function readDeckFight(text: string, ctx: ParseContext): DeckFightIntent | Extract<Intent, { kind: "ask" }> | null {
  // With nobody to fight the soldiers aboard are asked after, and not ordered.
  if (ctx.troopsAboard && /^(?:how|where|what|report)\b/.test(text) && readTroops(text)) return { kind: "deck-fight", what: "how", who: "soldiers" };
  if (!ctx.fast) return null;
  const s = text.replace(/^(?:mr (?:ashby|lisle|coombe|tilley|penhallow) )?(?:please |now |then |and |right |very well |quick(?:ly)? )*/, (m) => (/lisle|coombe/.test(m) ? m : "")).trim();
  const at = placeOf(s), who = SECOND.test(s) ? "second" as const : MARINES.test(s) ? "marines" as const : FIRST.test(s) ? "first" as const : undefined;
  const k = (what: DeckFightIntent["what"], more: Partial<DeckFightIntent> = {}): DeckFightIntent => ({ kind: "deck-fight", what, ...more });

  if (ctx.troops) { const theirs = readTroops(s); if (theirs) return theirs; }
  if (WHETHER.test(s)) return ASKED as Extract<Intent, { kind: "ask" }>;
  if (/^(?:who(?:'s| is)|are (?:we|they)) winning$/.test(s)) return k("how");
  if (SENT_OVER.test(s)) return k("away");
  if (MADE_READY.test(s)) return k("stand-by");
  if (/^(?:tie|rope|fasten|bind) (?:her|us|them)(?: (?:up|on|to (?:us|her)|together))*$|\b(?:do not|don'?t|never) let go\b/.test(s)) return k("keep-fast");
  // What is none of these, though it has their words in it.
  if (/\b(?:cheer|under way|how fast|surgeon|cutter|launch)\b/.test(s) || (/^load\b/.test(s) && !/\bgrape\b/.test(s))) return null;
  if (/\b(?:i|i'll|i shall|i'm|me|myself|captain)\b.*\b(?:lead|go|going|board|cross|join|over)\b|\bfollow me\b/.test(s) && !/\b(?:let|tell) me\b/.test(s)) return k("lead");
  // Together again after a rush has failed.
  if (/\brally\b|\b(?:make|fill) up (?:the |his |their |our )?(?:boarders|boarding part(?:y|ies)|part(?:y|ies)|numbers|losses|men)\b|\b(?:get|bring|put|form) (?:them|the boarders|the men|our (?:people|men)|both parties|the (?:two )?parties) (?:together|up) ?(?:again|once more)?$|\b(?:another|a new|somebody to|someone to|who (?:can|will)) (?:officer|leader|lead)\b|\b(?:give|find) them (?:a|another|somebody|someone|an)\b/.test(s)) return k("rally");
  // Asked how it goes.
  if (/^(?:how|what|where|who|is|are|has|have (?:they|we|you|our)|can you see)\b/.test(s)) {
    return /\b(?:lisle|boarders|they|it|he|our (?:people|men)|marines|coombe|boatswain|party|fight|fighting|over there|going|happening)\b/.test(s) && /\b(?:do(?:ing)?|does|goes?|going|fare|faring|getting on|stand|happening|news|holding|see|see of|are|is|winning|like)\b/.test(s)
      && !/\b(?:advise|suggest|wind|course|speed|time|damage|men have we lost|many (?:men )?have we)\b/.test(s) ? k("how") : null;
  }
  if (/^(?:report|any (?:news|word)\b.*|what news\b.*)$/.test(s)) return k("how");

  if (/^(?:i |we |we'll |i'll )?(?:strike(?: (?:to (?:her|them)|(?:our|the) (?:colours|ensign|flag)))?|surrender(?: (?:to (?:her|them)|the ship))?|give (?:her |the ship )?up|haul down our (?:colours|ensign|flag))$/.test(s)) return k("strike");
  // Where ours are to stand on their own deck.
  if (/\brepel\b|\bpikes?(?:men)?\b/.test(s)) return k("post", { ...(who ? { who } : {}), ...(at ? { at } : {}) });
  if (ctx.repels && at && !/\bher\b|\btheir\b/.test(s) && !/\b(?:fire|grape|canister|guns?|shoot|sweep)\b/.test(s) && (who || /\b(?:to|on|at)\b|^(?:clear|hold|retake|take|defend|drive|man|reinforce|help|save|get|send)\b/.test(s))) return k("post", { ...(who ? { who } : {}), at });

  // Cutting her clear, and keeping her.
  if (/\b(?:do not|don'?t|never) (?:let|allow) (?:her|them)\b/.test(s)) return k("keep-fast");
  if (/\b(?:cut|cast|chop|hack)\b.*\b(?:clear|loose|free|adrift|off|away|lashings?|grapnels?|lines|ropes)\b|\b(?:break|get|shove|push|sheer|bear|fend) (?:us |her |ourselves )?(?:clear|off|away)\b|^cast off$|^let (?:her|go of her|them) go$|\b(?:axes|separate)\b/.test(s)) return k("cut-clear");
  if (/\b(?:keep|hold|make|lash|tie|secure|bind) (?:her|the ships?|us|them)\b.*\b(?:fast|together|alongside|close|there|to us|again)\b|\b(?:another|more|new|fresh|pass(?: a| the)?|renew(?: the)?|double(?: the)?|see to the|mend(?: the)?|replace(?: the)?) (?:lashings?|grapnels?|lines?|ropes?)\b|^(?:lash|grapple|make fast)(?: her)?$|\bdon'?t let her (?:go|get away|break away)\b|^lash her\b|\b(?:haul|pull|draw|heave) (?:her|them) (?:in|back|close|alongside)\b|\bgrapnels?\b/.test(s)) return k("keep-fast");

  // Into the tops with muskets, and down.
  if (/\b(?:tops?|aloft|cross ?trees|fighting tops?)\b/.test(s) && !/\b(?:her|their|enemy'?s?) tops?\b|\btop(?:sails?|men|gallants?)\b/.test(s)) return k("tops", /\b(?:down|out of|come|back|recall|return)\b/.test(s) ? { down: true } : {});
  // Her officers.
  if (/\b(?:officers?|captain|lieutenants?|epaulettes?)\b/.test(s) && /\b(?:fire|shoot|aim|pick|mark|drop|hit|bring down|take down)\b/.test(s)) return k("muskets", { at: at ?? "quarterdeck", officers: true });

  // Calling them home.
  if (/\b(?:recall|call (?:back|off)|call .* back|bring .* (?:back|home)|fetch .* back|fall back|come back|back aboard|get .* back|pull .* back|retreat|withdraw|retire|sound the recall|return)\b/.test(s)) return k("recall");

  // Down, and up.
  if (/\b(?:lie|lay|get|keep|stay|take|crouch|kneel|duck)\b.*\b(?:down|cover|low|flat)\b|^(?:down|cover|heads down|crouch|kneel)\b/.test(s)) return k("lie-down");
  if (/\b(?:stand up|on your feet|get up|up with (?:you|them)|rise)\b/.test(s)) return k("stand-up");

  // The guns: anything fired but muskets.
  if (/^(?:cease|stop|check|hold (?:your |the )?|no more|belay|vast) ?(?:the )?(?:fir(?:e|ing)|grape|guns?)\b/.test(s)) return k("cease");
  const fires = /\b(?:fire|firing|shoot|shot|grape|canister|guns?|carronades?|broadside|sweep|clear|rake|pour|blast|give (?:her|them)|open (?:up )?on|aim|pick off|volley)\b/.test(s);
  if (fires && !/\bfire(?:s)? (?:in|on board|below)\b/.test(s)) {
    // "Clear her waist" said to a party that is over there is an order to go on.
    if (who === "marines") return k("muskets", at ? { at } : {});
    if (/\b(?:pick off|volley|small arms)\b/.test(s)) return k("muskets", at ? { at } : {});
    if (!who) return k("grape", at ? { at } : {});
  }

  // Standing by.
  if (/^(?:the )?(?:boarders|boarding party)$/.test(s)) return k("stand-by");
  if (/\b(?:stand by|ready|prepare|muster|assemble|form|call|turn (?:up|out)|make ready|get .* ready|gather|arm)\b/.test(s) && (who || /\bboard(?:ers|ing)?\b/.test(s)) && who !== "marines") return k("stand-by", who === "second" ? { who } : {});

  // Hold there.
  if (/^(?:hold|stay|stop|stand fast|halt|keep)\b.*\b(?:what (?:you|they|he)(?:'ve| have| has|'s)?|on|there|where (?:you|they)|fast|ground|it|got|(?:her|the) (?:quarter ?deck|fore ?castle|waist))\b|^(?:hold|halt|hold fast|stand fast|no further)$/.test(s)) return k("hold");

  // Over, and where to.
  if (/^every(?:one|body) over\b|^all (?:hands )?over\b/.test(s)) return k("away");
  if (at && who && who !== "marines" && /\b(?:to|on to|onto|into|for|at|in)\b/.test(s)) return k("away", { who, at });
  if (/^(?:take|seize|carry|clear|storm|rush|attack|go for|get|push|press|make for|drive|advance|on to|on)\b/.test(s) && (at || who || /\b(?:her|on|them|deck|ship)\b/.test(s))) return k("away", { ...(who ? { who } : {}), ...(at ? { at } : {}) });
  if ((who || /\bboard\b|^away|^over|^at (?:them|her)|^after|^go\b|^follow|^charge/.test(s)) && GO.test(s)) return k("away", { ...(who ? { who } : {}), ...(at ? { at } : {}) });
  return null;
}

/** Where an enemy is boarded, by the part of her that is named. */
const AT: [RegExp, NonNullable<Extract<Intent, { kind: "lay-aboard" }>["at"]>][] = [
  [/\b(?:quarters?|quarter ?deck|aft|astern|stern|after part|poop)\b/, "quarter"],
  [/\b(?:waist|midships|amidships|gangway|middle|abreast)\b/, "waist"],
  [/\b(?:bows?|forward|fore ?castle|fo'?c'?s'?le|head|fore part)\b/, "bow"],
];
/** To run our side against hers: any way of saying it that is not a boat's business, or a sail's. */
const PLAINLY = /^(?:take her by boarding|(?:jump|leap|climb|swarm) aboard(?: (?:of )?her)?|(?:storm|capture|seize) her|run in ?to her|tie (?:us |her )?up to (?:her|us)|(?:get|put|bring) (?:us|the men|our men) on ?to her (?:deck|ship))$/;
const LAY = /\bboard\b(?! (?:the )?(?:fore|main) ?tack)|\b(?:lay|run|put|bring|get|take|go|come|range|sheer)\b.*\b(?:aboard|alongside)\b|\bram\b/;
/**
 * The orders of an open-sea fight in which she may be laid aboard, while she is not fast yet (laying-on.ts): where the master is to lay us against her, and
 * who is told off to board or to repel boarders. What is said to the guns and the sails is left alone.
 */
export function readLayingOn(text: string, ctx: ParseContext): Intent | null {
  if (!ctx.foe || ctx.fast) return null;
  const fight = readDeckFight(text, { ...ctx, fast: true });
  if (fight?.kind === "ask") return fight;
  if (/^load (?:(?:the |our )?guns )?(?:with )?grape(?: ?shot)?,? and hold (?:it|them|your fire|fire)\b/.test(text)) return { kind: "load", shot: "grape" };
  if (fight && (fight.who === "soldiers" || fight.what === "lead" || fight.what === "post" || fight.what === "stand-by")) return fight;
  if (!(LAY.test(text) || PLAINLY.test(text)) || /\b(?:boat|cutter|jolly|launch|prize crew|tacks?|do not|don'?t|how|what|when|should|can|could|is|are)\b/.test(text)) return null;
  // Another vessel named is another order.
  if (ctx.marks.some((m) => m.id !== ctx.foe && [m.name.replace(/^the /i, ""), ...m.aliases].some((n) => new RegExp(`\\b${n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text)))) return null;
  const to = /\b(larboard|port|starboard) side to\b/.exec(text)?.[1], hers = to ? undefined : /\b(lee|leeward|weather|windward|larboard|port|starboard)\b/.exec(text)?.[1];
  const at = AT.find(([re]) => re.test(text))?.[1];
  const side = to ? (to === "starboard" ? "larboard" as const : "starboard" as const) : hers === "larboard" || hers === "port" ? "larboard" as const : hers === "starboard" ? "starboard" as const : undefined;
  const of = hers === "lee" || hers === "leeward" ? "lee" as const : hers === "weather" || hers === "windward" ? "weather" as const : undefined;
  return { kind: "lay-aboard", target: ctx.foe, ...(side ? { side } : {}), ...(of ? { of } : {}), ...(at ? { at } : {}) };
}
