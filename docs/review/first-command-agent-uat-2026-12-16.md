# The first command: an agent's UAT, 2026-12-16

An agent played four games of `first-command` with the play harness (`src/cli/play.ts`), offline,
with real damage, and with the escorts fighting together (the default since T71/T72). Each game was
played as a captain would play it, in plain English, a move at a time, with the officers' words read
before each decision. The games are kept in `games/` (gitignored):

- `docs/review/uat-games/uat-2.jsonl` (seed 2)
- `docs/review/uat-games/uat-5.jsonl` (seed 5)
- `docs/review/uat-games/uat-11.jsonl` (seed 11)
- `docs/review/uat-games/uat-14.jsonl` (seed 14)

Each can be watched again with `npm start -- --replay games/uat-N.jsonl --viz`. The times given
below are game times, so a fault can be found in the replay by its clock. Every game also contains
many "what vessels are in sight?" questions asked with no time run on; they change nothing.

A "move" below means one call of `play.ts move` that ran the clock on. A game took 60 to 75 of them,
because the game stops for a decision or a report about every minute or two in the fight.

## The games

**Note (2026-12-16, later):** game 4 (`uat-14`) was played before T78's mend to the play harness (a kept game
departed from its log once the master kept station). Its log now replays to 10:35 with the day still going, not to the
loss reported below; games 1 to 3 replay as reported (`docs/review/career-uat-2026-12-16.md`).

### Game 1: seed 2, the ruse (`docs/review/uat-games/uat-2.jsonl`)

Plan: close the gun-brig under French colours, hoist British colours inside carronade range, fight.

- 08:00. French colours hoisted, "steer for the Vigilante". The Marie-Jeanne and the Deux Frères came
  to us at once, taking us for a friend.
- 08:10 to 09:06. The two merchants crowded the sloop's bow. We struck the Marie-Jeanne at 08:34. The
  master, who had the helm on "make for the Vigilante", tacked and circled three times (headings SE by
  E, NNW, W by S, SE by E, NE) while the brig lay steadily NE. About half an hour was lost. See the
  faults list.
- 09:12. The Vigilante made the private signal at a mile. Three ruses (the fouled halyard, a wrong
  signal slowly, a gun to leeward) held her about seven minutes in all.
- 09:19. She hoisted her colours and called the convoy in; at 09:20 we hoisted ours. The brig was 6
  cables off, still outside carronade reach.
- 09:20 to 10:10. A long and hard fight. The brig kept two and a half to three cables off, mostly on
  our bow to leeward, where neither broadside could be brought to bear without turning away from her.
  The lugger hung about four to seven cables off on the same side, not on the far quarter. When our
  guns had been silent five minutes the brig bore down (09:50), which let us at her. Her fire
  slackened at 10:10 and she struck the same minute.
- 10:11 to 10:25. Hove to, the cutter took possession of the Vigilante. Meanwhile all four merchants
  ran into the fog once the guns were heard.
- 10:26 to 10:39. Chased the Furet with the bow chasers, got her abeam at a cable and a half, and she
  struck at 10:39 after about three minutes of broadside.
- 10:39. The day ended at once (both escorts struck, every merchant taken or gone). The letter says
  "I could not take possession of the Furet." Loss: four killed, thirteen wounded. The Admiral: "Something
  has been done; but a convoy scattered and its escort crippled offered more."
- Time: 2 h 39 min of game time, about 74 moves.

### Game 2: seed 5, the smart way (`docs/review/uat-games/uat-5.jsonl`)

Plan: French colours to draw the two near merchants; at close range hoist British colours, warning
shot, take them; then fight the escorts.

- 08:00. French colours, beat to quarters, hove to to let the merchants come. They beat up slowly,
  so at 08:27 we ran down to the Marie-Jeanne.
- 08:46. At 2 cables, British colours up and guns run out. She gave the alarm and ran, then struck at
  08:47 with our guns bearing. The cutter took possession at 08:57.
- 08:58 to 09:21. Chased the Deux Frères (running for the brig) with "intercept the Deux Frères" and
  the bow chasers. Two warning shots did not bring her to (a stubborn or unlucky master); a shot from
  the chasers did, at 09:21.
- 09:21 to 09:35. Closed her to half a cable and hailed her to send her own boat. She was ours at
  09:35. Both prizes were signalled to steer west three miles and heave to, and both answered.
- 09:35 to 10:48. The escorts. The brig paced us at five cables, then bore down when our guns had
  been silent. From 09:58 we fought her at two to two and a half cables on a run, keeping her abeam by
  small turns; the Furet stayed four to eight cables off on the same side as the brig. The brig struck
  at 10:48.
- 10:48 to 10:58. Turned on the Furet at three cables. She struck at 10:58.
- 10:59. The day ended at once. "Vigilante and Furet struck to the sloop, but I could not take
  possession of them." Two merchants taken. Loss: ten killed, nine wounded. The Admiral: "great
  satisfaction ... for the Gazette. A creditable first command."
- Time: 2 h 59 min, about 73 moves.

### Game 3: seed 11, the lugger first (`docs/review/uat-games/uat-11.jsonl`)

Plan: go for the Furet first, so that the faster ship cannot choose her range later.

- 08:00 to 08:26. French colours, all sail, making for the Furet. The Marie-Jeanne found us out at a
  cable and a half and gave the alarm; the Deux Frères went for the brig.
- 08:27 to 08:30. Our colours, guns run out, turned to put the Marie-Jeanne on the beam; she struck.
  A warning shot at the Deux Frères (08:30) was fired but nothing was said of its effect.
- 08:33 to 08:49. Hove to, the cutter took the Marie-Jeanne. The Deux Frères hung about four
  cables off and did not run.
- 08:59. With guns bearing at two cables the Deux Frères struck. The cutter was signalled to take her
  (09:10, with the cutter then in tow of her prize, as designed).
- 09:12 to 09:21. Went for the Furet. She closed to three cables; when our starboard broadside bore on
  her (09:15) she hauled off to five cables and the brig came in to three, then two and a half, then
  one and a half, as the guide says. The brig signalled the Furet every two or three minutes.
- 09:21 to 09:43. Fought the brig at one and a half to two cables with both escorts on the starboard
  side. The brig struck at 09:43.
- 09:49 to 10:20. The Furet held at three to four cables, then closed and crossed our bow and stern at
  a cable. She struck at 10:20.
- 10:22. Hailed the Furet to send her boat and hove to. At 10:26 the Sainte-Anne reached the fog and
  the day ended, again with "I could not take possession of them". Loss: four killed, twenty-one
  wounded. Gazette, and "He regrets the sloop's heavy loss."
- Time: 2 h 26 min, about 69 moves. The plan did not really work: the Furet refused to be fought first
  and the brig drew the broadside back, which is what the design intends.

### Game 4: seed 14, honest colours and the brig between us and the lugger (`docs/review/uat-games/uat-14.jsonl`)

Plan: British colours from the start, double shot, close from the east side so that the brig lies
between us and the lugger, and the lugger's guns are masked by her consort.

- 08:00. The merchants ran for the brig at once; the brig and the lugger cleared for action at 08:00
  and 08:06.
- 08:41 to 08:43. Intercepted the Deux Frères; the bow chasers made her strike.
- 08:43 to 09:10. Worked round to the east of the escorts. It worked for a while: from 09:04 to 09:17
  the brig was between us and the Furet, and we fought her at one to three cables. The Sainte-Anne,
  sheltering by the brig, struck to our guns at 09:19.
- 09:17 to 09:30. We outran the brig under all sail and she dropped onto our quarter; we shortened to
  plain sail and turned, but by 09:28 the brig was half a cable on one side and the Furet a cable on the
  other. Men fell fast: at 09:30 two guns could not be worked for want of men, by 09:39 six, by 09:57
  seven, and by 10:08 eight. The main course and main topsail were shot away.
- 09:54. Ordered "haul off and refit"; the master stood away, but the Furet followed ("I'll not get
  clear of her to refit while she follows"). Accepting the master's suggestion to turn against a rake
  ended the refit (10:04).
- 10:08. "The Vigilante's coming to lay us aboard." At 10:14 the French boarded and the sloop was taken.
  Loss: thirty killed, forty-seven wounded. Court martial: honourably acquitted, "lost his ship".
- Time: 2 h 14 min, about 63 moves.

## Faults

Each item gives the game file and the game time to look at in the replay.

### The day ends before struck escorts can be taken

- In all three winning games the day ended the instant the last escort struck or the last merchant
  reached the fog, with three and a half hours of daylight left and a struck escort one or two cables
  off. The letter then says "I could not take possession of them". In game 3 her boat had already been
  hailed across (10:22) when the day ended (10:26). The end condition ("both escorts have struck and
  every merchant is taken or gone") does not wait for struck vessels still to be boarded, so the player
  is never able to take an escort as a prize unless he does it before the other escort strikes.
  `docs/review/uat-games/uat-2.jsonl` 10:39, `docs/review/uat-games/uat-5.jsonl` 10:58, `docs/review/uat-games/uat-11.jsonl` 10:26.

### The master's helm and sail work

- **"Make for the Vigilante" circles among friendly merchants.** Under French colours the two
  merchants that came to us sat on our bow. The master, with the helm, swung 80 degrees off his target
  (08:30 to 08:34), struck the Marie-Jeanne (08:34), then tacked twice and went round in a circle
  (headings NNW 08:50, NE by E 08:51, W by S 08:56, SE by E 09:01, NE 09:06) while the Vigilante lay
  steadily NE. About half an hour lost, and no word from him on why. `docs/review/uat-games/uat-2.jsonl` 08:30 to 09:06.
- **"Keep the Vigilante on our larboard beam at a cable" shortens sail in action until the ship is
  helpless.** He reduced to close-reefed topsails "not to overrun Vigilante" (09:51), so that we lay at
  1.5 knots with one sail set, could not answer the helm when he himself proposed altering course, and
  were raked across the stern. `docs/review/uat-games/uat-2.jsonl` 09:51 to 09:55.
- **"Close the Vigilante" does not close an enemy at five cables.** He answered "Close Vigilante to a
  cable", shortened to plain sail "not to overrun" her, and four minutes later said "We'll overrun
  Vigilante, sir: I cannot hold her under two knots on this course", with her still four and a half
  cables off on the bow. The order that works for a struck merchant does not work for an escort who
  keeps her distance. `docs/review/uat-games/uat-5.jsonl` 09:52 to 09:57.
- **"Make all plain sail" given while hove to shortens sail and leaves the courses up.** Hove to after
  "set all the sail she can carry", the ship showed 16 and then 17 sails set (studding sails among them,
  while hove to). "Make all plain sail" was answered "All hands to shorten sail; the courses stay
  hauled up while she lies to", and when she filled away under "make for the Furet" she sailed seven
  minutes under 12 sails until the order was given again. `docs/review/uat-games/uat-11.jsonl` 08:33 to 08:57.

### Officers saying things wrong or out of order

- **The wind reported as a change when it has not changed.** Many times the master said "The wind's
  come aft, sir: SSW now" or "hauling forward, sir: S by W now" when the status line had shown that
  wind for minutes already, and twice the reported wind disagreed with the status line (08:41 "S by W"
  while the status said S; 10:10 "SW by S" while it said SSW). Examples: `docs/review/uat-games/uat-5.jsonl` 08:21,
  08:41, 08:50; `docs/review/uat-games/uat-11.jsonl` 08:28, 08:35; `docs/review/uat-games/uat-14.jsonl` 08:51, 09:33, 10:10;
  `docs/review/uat-games/uat-2.jsonl` 09:42 and 10:01 (the second just after our own turn).
- **The first lieutenant asks to fish a wounded mast before the carpenter has reported it.** The
  request names the wounded mainmast while the damage list has no wounded mast; the carpenter's own
  report comes two or three minutes later. Seen in three games: `docs/review/uat-games/uat-2.jsonl` 09:34 (carpenter
  09:37), `docs/review/uat-games/uat-5.jsonl` 10:03 (carpenter 10:06), `docs/review/uat-games/uat-11.jsonl` 09:14 (carpenter 09:17).
- **The master offers to bend a split sail before reporting it shot away.** "The main course, the boom
  mainsail and the main staysail are split ... Shall I have them bent?" comes before "The main
  staysail's shot away ... The main course's shot away". `docs/review/uat-games/uat-5.jsonl` 10:50,
  `docs/review/uat-games/uat-11.jsonl` 09:42 and 10:11.
- **The raking warning never names the ship.** "She'll cross our bow within the minute, sir, and rake
  us" was said with both escorts and two or three merchants in sight, and "which ship?" is not
  understood. In a fight with two escorts the player cannot tell which one is meant. Every game, for
  example `docs/review/uat-games/uat-2.jsonl` 09:21, 09:24, 09:32.
- **"The lugger" means the Jeune Adèle, not the Furet.** The far merchant is reported as "a strange
  sail", then "The strange sail is a lugger, sir", and from then on "the lugger has made all sail and is
  running", "the lugger is showing French colours", "Escaped: The lugger". The briefing calls the Furet
  "an armed lugger", so a player reads these as the Furet running or escaping. The letter then names
  her Jeune Adèle. `docs/review/uat-games/uat-2.jsonl` 09:10, 09:19, 09:20; `docs/review/uat-games/uat-5.jsonl` 09:33, 09:42, 09:43.
- **Vessels listed both "in sight" and "escaped".** "the lugger E by S, 4 miles, escaped" and
  "Sainte-Anne ESE, 4 miles, escaped" appear in the in-sight list right after "We've lost the lugger,
  sir: she's away into the fog". `docs/review/uat-games/uat-5.jsonl` 10:43, 10:54. The lists also capitalise "The
  cutter" and "The lugger" mid-sentence.
- **A warning shot's result is not reported.** The first lieutenant fired at the Deux Frères (powder
  1440 to 1439) and never said whether she was brought to; in game 2 he did say "stands on, sir".
  `docs/review/uat-games/uat-11.jsonl` 08:30.
- **The warning-shot refusal says "Beat to quarters" when the ship is at quarters.** "No gun of ours
  bears ahead of her from the broadside, sir. Beat to quarters and shift the bow chasers forward".
  `docs/review/uat-games/uat-5.jsonl` 08:46 and 08:47, `docs/review/uat-games/uat-11.jsonl` 08:27.
- **The fire slackening is said twice.** The officer of the watch says "The Vigilante's fire is
  slackening, sir" and a minute later the first lieutenant says the same with "she has guns
  dismounted". `docs/review/uat-games/uat-5.jsonl` 10:21 and 10:22.
- **The reason given for shortening sail is wrong.** "Shortening sail to reefed topsails, sir. She'll
  not bear more with the wind on the quarter" in force 3; the real reason is the wounded mainmast.
  `docs/review/uat-games/uat-2.jsonl` 09:34.
- **Promised times not kept.** "Shift the bow chasers ... about three minutes" took ten (10:26 to
  10:36, `docs/review/uat-games/uat-2.jsonl`), and "clew up the fore topgallant and fore royal" was reported done six
  minutes after the sails were already shown as taken in (`docs/review/uat-games/uat-11.jsonl` 10:16 to 10:22).
- **The brig's signals to the lugger are very frequent.** "Vigilante has made a signal to Furet, sir"
  came at 09:06, 09:11, 09:13, 09:18, 09:20, 09:25, 09:27, 09:32 in `docs/review/uat-games/uat-14.jsonl`. It never stops
  the game, as designed, but in a close fight it is most of what the officer of the watch says.
- **Declining the boatswain's hands is read back as "We'll not repair the damage"**, though his mates
  go on knotting. `docs/review/uat-games/uat-2.jsonl` 10:02, `docs/review/uat-games/uat-11.jsonl` 09:34. Declining "haul down the
  flying jib" is read back as "We'll not furl the flying jib" (`docs/review/uat-games/uat-14.jsonl` 09:27).
- **The sim runs on after the sloop is taken.** After "The French are aboard. The sloop is taken." and
  the letter from Brest, the master still reports "The new main course is bent, sir, and I'm setting
  it" (`docs/review/uat-games/uat-14.jsonl` 10:17). The guide says one may "sail on as you please", but for a captured
  ship this reads oddly.

### Possible faults, less sure

- **Killed and wounded.** Game 2's count was ten killed and nine wounded; the guide says about one in
  four is killed. The other games were near one in four (4 and 13; 4 and 21; 30 and 47).
  `docs/review/uat-games/uat-5.jsonl`, the letter at 10:59.
- **The carpenter begs twelve men to fother a hole with a dry well.** He asks with "one foot three
  inches in the well, and holding steady", and once for "three shot holes" when two had been reported.
  This matches the rule as written but takes twelve men from the guns for no visible need.
  `docs/review/uat-games/uat-2.jsonl` 09:49, 10:02.
- **The work party of an abandoned refit stays at its work.** After "haul off and refit" was ended by a
  helm order, 28 men from the sail trimmers went on bending new sails; the first lieutenant's line
  "Twenty-eight more are at work about the ship" is the only hint of why the guns had no crews. It may
  be intended, but the player did not see it coming. `docs/review/uat-games/uat-14.jsonl` 09:54 to 10:08.
- **The sailmaker mends a course for seven and three quarter hours while a new one is bent**
  (`docs/review/uat-games/uat-14.jsonl`, "what work is in hand?" at 10:08).

## Orders the game did not understand

Each is the exact text typed and the reply.

- "why are we steering north-north-west?" → "I don't understand, sir." (`docs/review/uat-games/uat-2.jsonl` 08:50,
  during the master's circling)
- "which ship?" (answering the raking warning) → "I don't understand, sir." (`docs/review/uat-games/uat-2.jsonl` 09:24)
- "close the Vigilante to a cable and a half" → "I don't understand, sir." The master himself uses this
  form ("Close Deux Frères to half a cable"), and "close the Vigilante" alone is understood.
  (`docs/review/uat-games/uat-5.jsonl` 09:52)
- "fire another shot across her bows" → "At which vessel, sir? Name her". The previous order had just
  named the Deux Frères. (`docs/review/uat-games/uat-5.jsonl` 09:15)
- "what sail is set?" → "I don't understand, sir." (`docs/review/uat-games/uat-11.jsonl` 08:44)
- "what sail is she carrying?" → answered about the cutter, the last vessel spoken of, not our ship.
  (`docs/review/uat-games/uat-11.jsonl` 08:44)
- "steer for the gun-brig" → "I know of no vessel by that name, sir." (`docs/review/uat-games/uat-14.jsonl` 08:00)
- "steer for the brig" → the same. The guide says a vessel may be named "after her kind ('the brig')".
  (`docs/review/uat-games/uat-14.jsonl` 08:00)
- "send the marines to man the guns", "man the guns with the marines", "put the sail trimmers on the
  guns" → "I don't understand, sir." The first lieutenant himself says "Only men from the sails or the
  marines would man them", so the player is invited to an order that does not exist.
  (`docs/review/uat-games/uat-14.jsonl` 09:30)
- "how many guns can we fight?" → "I don't understand, sir." ("are the guns loaded?" works and says how
  many guns cannot be worked.) (`docs/review/uat-games/uat-14.jsonl` 09:54)
- "prepare to repel boarders" → "I don't understand, sir." with the Vigilante's boarders mustering.
  (`docs/review/uat-games/uat-14.jsonl` 10:08)
- "load the guns with double shot" before cleared for action → "We're not cleared for action yet, sir"
  and the order is dropped rather than kept for when she is. (`docs/review/uat-games/uat-14.jsonl` 08:00)

Orders that worked well and read naturally: "hoist French colours", "foul the signal halyards",
"run up a wrong signal slowly", "fire a gun to leeward", "intercept the Deux Frères", "put a shot
across the Deux Frères' bows", "fire the bow chasers at the Deux Frères", "hail the Deux Frères to
send her boat", "signal the prizes to steer west for three miles and heave to", "shift guns to the bow
ports", "haul off and refit", "load with grape", "what work is in hand?", "are the guns loaded?",
"damage report", "how many men have we lost?".

## Difficulty and fun

- **The escorts together are clearly smarter.** The lugger hauled off when the broadside turned on her
  and the brig closed to draw it back (game 3, 09:15 to 09:21), exactly as the guide describes. The
  brig held our bow to leeward where neither broadside bore unless we turned away (game 1), and in
  game 4 the two of them ended on either side of the sloop at a cable. The first lieutenant's warnings
  about the brig bearing down kept the player informed.
- **The lugger did not usually work to the far quarter.** In games 1, 2 and 3 she stayed four to eight
  cables off on the same side as the brig, firing little, and struck quickly once we turned on her
  (three to ten minutes of broadside each time). The brig did most of the fighting.
- **It is winnable by good play, and losable by a bad turn.** Three wins and one loss. Taking the
  merchants first under French colours, then fighting the escorts one at a time with the brig abeam at
  two cables, won twice with light loss. In game 4 I outran the brig under all sail, let her drop onto
  my quarter, and was caught between the two; within forty minutes the guns had no crews and the sloop
  was taken. That loss felt fair: it came from my own mistake, and the officers warned of it.
- **The brig is the real fight; it takes 40 to 50 minutes.** In each game the brig took 40 to 60 minutes
  of game time and many moves of "resume" with the occasional turn to keep her abeam. Little is told of
  her damage (one "fire is slackening" report before she strikes), so the player cannot tell whether he
  is winning until she strikes. A word from the first lieutenant on how she looks (her sails, her
  rigging, men seen falling) every ten minutes or so would make the long middle less blind.
- **The game stops very often in the fight.** Nearly every minute: a split sail to bend, the boatswain
  asking for hands, the carpenter asking for hands, a rake warning, "several men down". Most stops
  needed "no" or "resume". Under normal auto-pause a fight of an hour took 30 to 40 moves. The offers
  that recur every few minutes (bend a sail, fish a mast, fother a leak) could perhaps ask once and then
  be held, or not stop the game.
- **The opening is the most fun.** The merchants coming to us under false colours, the private signal,
  the ruses buying minutes, the alarm with flag and musket, and the master's "ducklings to the old duck"
  were all good. The warning shots and taking prizes by boat or by their own boat worked smoothly.
- **The ending is the least satisfying.** Every win ended with "I could not take possession of" the
  struck escorts, cutting off the reward for the hardest part of the day.
- **Confusing:** which ship "she" is in the raking warnings; "the lugger" meaning a merchant; the
  master circling under "make for"; the wind reports.
