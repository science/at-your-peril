/** What is said of the jolly boat in the pilot's channel, and of the two lights (channel-lead.ts; the-pilots-channel.md, PC7). By docs/references/period-language.md. Invented. */
import { numberWords } from "../core/words.ts";
import type { GuideAnswer } from "../orders/channel-lead.ts";

/** An event of hers, told. */
export function jollyWords(what: string): string {
  switch (what) {
    case "lying": return "The jolly boat's light, sir, right down the channel: she's lying at the bar. And there's a light on the white rock, astern of us. (how do the lights stand?)";
    case "leading": return "The jolly boat's in her place, sir, two hundred yards ahead, and showing us her light. And there's a light on the white rock, astern of us. (how do the lights stand?)";
    case "close": return "We're coming up on the jolly boat, sir: she can't pull so fast as this. Have some way off her.";
    case "way-on": return "The jolly boat can't take our line, sir, with this way on us. Shall we heave to for her? (heave to)";
    default: return "The jolly boat's alongside, sir, and the pilot's come aboard.";
  }
}

/** The answer to the order that sends her. */
export function guideWords(want: "lie" | "lead", r: GuideAnswer): string {
  if (!r.ok) {
    switch (r.why) {
      case "no channel": return "There's no channel here to send her down, sir.";
      case "not in it": return "We're not in the channel, sir: she'd be no use to us out here.";
      case "way on": return "We've too much way on to lower her, sir.";
      case "at it": return want === "lie" ? "She's at it now, sir, or on her way there." : "She's leading us now, sir, or getting to her place.";
    }
  }
  const takes = `${numberWords(r.minutes)} minute${r.minutes === 1 ? "" : "s"}`, go = "The jolly boat, aye aye, sir, with the pilot in her, a pole and a dark lantern.";
  return want === "lie" ? `${go} She'll want about ${takes} to get down to the bar, sounding as she goes, and she'll show her light to us and to nobody else.`
    : `${go} She'll be in her place in about ${takes}, and keep two hundred yards ahead of us. She pulls two knots and a half, sir, and no better: we mustn't go faster.`;
}

/** "How do the lights stand?" */
export function lightsWords(l: { off: number; hand: string; toward: string }): string {
  return Math.abs(l.off) < ON_THE_LINE ? "The two lights are opposite each other, sir: she's on the line."
    : `They both lie to ${l.hand}, sir: she wants to go to the ${l.toward}.`;
}
/** So near the line (m), nobody could say that the lights are not opposite. ESTIMATE: a degree or so, half-way between them. */
const ON_THE_LINE = 15;
