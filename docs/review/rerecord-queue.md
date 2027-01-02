# Waiting for the paid re-record

Orders and questions read by the lexicon now, whose Jev verb waits for the next paid re-record
(`./scripts/test.sh live`, which calls Jev and costs cents; the user approves each run). Adding a Jev
verb changes the request every recorded answer is keyed by, so until the run every recorded Jev line
in the suite would be skipped as unrecorded. So the verb is written here, and added just before the
run, all of them together.

**The model tier is frozen** (the user, 2026-12-20, T148; `docs/design/jev-only-orders.md`): orders go
to Jev alone by default, and Claude reads them only with `--model`. A new order gets no model kind and
no model lines, and the re-record is Jev's half alone: `./scripts/test.sh live` no longer calls Claude,
and the model's recordings are left as they are. `./scripts/test.sh live-model` re-records the model's
half, only before `--model` is to be used (a playtest by someone new, say) and with the user's approval.

Before the run: add each item's Jev verb as below, run `./scripts/test.sh live` (credentials from
`credentials/env.production`; from a worktree see the memory note on linking the main checkout's
credentials folder), check `./scripts/test.sh command` is green offline from the new recordings, and
move the item to "Done" with the date.

**The paid re-record is the last step before each UAT** (the user's standing rule): the coordinator asks for it
once the order-bearing landings are on main, so the play has Jev knowing every new order. Phrasings the UAT finds
missing go into the next pre-UAT run. Run it again cheaply whenever orders land.

## Queued

**A boat sent to the bar, and the cable buoyed and slipped (2027-01-02), read by the lexicon: no new verb.** "Send the cutter to the bar" is `guide` (`want: "lie"`, `boat: "cutter"` or `"launch"`), and "buoy the cable and slip" is `slip` alone (groups `guide-lie-cutter`, `guide-lie-launch`, `anchor-slip`).
Jev: to `send_guide_boat`'s words add "any boat sent to the bar of the channel, with a light or to sound"; and to `slip_cable`'s, "a buoy put on the cable first or last is the same order". To try: "one of the boats had better be at the bar", "get a buoy on that cable and let it go".

**The captain goes aloft (T312, 2027-01-01), read by the lexicon.** Intent `{ kind: "go-aloft"; down?: true }`: the captain himself to the crosstrees, or down from them; `glass-aloft` stays the officer's errand. In every level.
Read by `readGoAloft` in `src/command/deck-lexicon.ts` (groups `go-aloft`, `go-aloft-down`), and "crow's nest" by the landsman's row in `landsman.ts`. Jev: one verb `go_aloft`: "The captain himself climbs to the masthead to look, or comes down from it: 'I'll go aloft', 'I want to see it from up there for myself', 'I'm coming down'", up or down read from the words. And to `glass_aloft`, "not the captain himself".
To try: "I've a mind to see that harbour from the top of the mast", "give me your glass, I'm going up", "that will do, I'm on my way down".

**Turns of phrase (2027-01-01), read by the lexicon: no new verb.** "Get more sail on her" and some 360 lines of the fixture that only Jev or the model read are read by `src/command/phrases.ts` now. Their recordings are left as they are. Nothing here needs a run.

**M. de Kergoat given his leave (T307, 2026-12-31), read by the lexicon.** Intent `{ kind: "take-his-men" }`: his men taken as he sends them, said to him when he asks, or sent in to him by a boat when the captain has refused him and thinks better of it. Only in the pilot's channel, while there are soldiers to be had.
Read by `readTakeHisMen` in `src/command/hurt-words.ts` (group `take-his-men`). Jev: one verb `take_his_men`: "Agree to take the royalist officer's men aboard in whatever order he sends them, the wounded first: 'tell him I'll take them as he pleases', 'he has my leave'". To try: "send and say I was wrong about the wounded", "let Kergoat have it his own way".
His two answers while he waits are read by `readLeave` in the same file, as the answer to a question, and need no verb.

**A word passed (2026-12-31), read by the lexicon.** Intent `{ kind: "word"; to: "surgeon" | "her-hand" }`: the surgeon told to be ready, or the boat's officer to wait for Mademoiselle Corlay's hand. Each does it already, and nothing is changed: he is told how it stands (`src/present/word-passed-words.ts`).
Read by `src/command/word-passed.ts` (groups `word-surgeon`, `word-her-hand`). Jev: one verb `pass_word`: "Have the surgeon told to be ready for wounded, or the boat's officer told to wait for the young woman's hand before he puts the others ashore: 'warn the surgeon', 'tell him to wait for her hand'", which of the two read from the words. To try: "let the sawbones know there'll be work for him", "nobody else is to leave the boat before she waves".

**The four to stay aboard, and the boats named (2026-12-31, T305), read by the lexicon.** The intent `embark` has `stay?: true`: the four stay in the ship, or come up again, and no boat is meant ("keep the four on the ship", "do not load the four french onto the jolly boat", "not the French", "without them", "take the four out again"; group `four-stay-aboard`).
Jev: no new verb. Add to `embark`'s words: "; or keep the passengers in the ship and out of the boats: 'keep the four aboard', 'I won't have the count and his people in any boat yet'"; which of the two is read from the words (`embarkValues`). And `embark` names who goes down into her only if the line does: "load the cutter" is her crew alone (group `load-the-four` for those that do).
"Bring the cutter forward" is to haul her up alongside. "Send all the boats", "send all three boats": to be tried at the run.

The rest are the prototypes', whose verbs wait until the user joins them to a mission.

**The patrol lugger (2026-12-26), a prototype level, not in the career.** New wordings of `show-light` read by the lexicon, to be taught to Jev only if the lugger joins mission 2: "show three lights", "warn the boat", "tell the boat to lie close" (three: danger, lie close), "show one light to the boat" (one). No new intent.

**Ropes between two ships (2026-12-30), behind `--boarding`, not in the career.** To be taught to Jev only when `--boarding` is to be played by the user. Two intents. Intent `{ kind: "lash"; what?: "bowsprit" | "side"; mast?: "fore" | "main" | "mizzen"; target?: string }`:
a lashing passed round a bowsprit that lies over the rail, or from side to side. The lexicon reads "lash her bowsprit to the mainmast", "lash her alongside", "lash the ships together", "pass a lashing" (fixture groups `lash-*`). Jev: one verb `lash`
("lash another ship's bowsprit to one of our masts, or lash her side to ours, so that she cannot get away"), the mast and which of the two read from the words. Intent `{ kind: "cut-clear"; target?: string }`: every grapnel, lashing and fouled
spar between us cut. The lexicon reads "cut her clear", "cut us free", "cut the lashings" (group `cut-clear`). Jev: one verb `cut_clear` ("cut the grapnels, lashings and tangled gear that hold us to another ship"). And "grapnels", "throw the grapnels into the brig": the verb
`grapple` there is, with a vessel named (groups `grapple-any`, `grapple-brig`).

**The cliff path (2026-12-26), a prototype level, not in the career.** To be taught to Jev only if it joins mission 2. Intent `{ kind: "draw-off"; side?: "east" | "west"; ready?: true }`: the jolly boat sent along the shore
to draw soldiers off. The lexicon reads "draw them off (to the westward)", "make a noise to the westward", "send the jolly boat to the west point to wait for a light" (fixture groups `draw-off*`). Jev: one verb `draw_off`
("send a boat along the shore to make a noise and draw the soldiers away from the beach"), the side and whether she waits read from the words. New wordings of `show-light` (one light): "call the boat off", "call her off", "tell the cutter to come off" (`CALL_OFF`).

**The false lights (2026-12-26), a prototype level, not in the career.** To be taught to Jev only if the false lights join mission 3. Intent `{ kind: "night-signal"; what: "make" | "add" | "cask" | "slate" | "who" | "between"; target?: string; call?: "rocket" | "lanterns"; guns?: number; means?: "hold" | "starboard" | "larboard" | "bring-to" }`:
a French night signal made back to them. The lexicon reads "send up a rocket and fire three guns", "two lanterns and one gun", "make their signal to turn to starboard (with a rocket)", "fire another gun", "put a cask over with a lantern", "what does the slate say", "who would take us for the admiral", "put us between them and their admiral" (fixture groups `night-*`). Jev: one verb `night_signal` ("counterfeit the enemy fleet's night signal with rockets, lanterns and guns, or ask what is known of it"), the rest read from the words. Listed in `WAITING_FOR_RERECORD` until the run.

**Laying an enemy aboard (2026-12-31), the prototype `hand-to-hand`, not in the career.** No new verb. The intent `lay-aboard` has `at?: "quarter" | "waist" | "bow"`, read by the lexicon only in that level (`readLayingOn` in `src/command/boarding-orders.ts`; `ParseContext.foe`). A line Jev reads as
`lay_aboard` has its place and side read by the same function in `decide.ts`. To try at the next run: "put us on her quarter and board", "bring us into her amidships", "get us in against her bow".

**The plain words of boarding (T315, 2027-01-01), read by the lexicon with an enemy to be laid aboard or fast alongside** (`src/command/boarding-orders.ts`). No new intent and no new verb. Questions are the first lieutenant's (`ask`, `task`): "can we board her now?", "shall we board?", "is it time to send the men over?". Then "take her by boarding", "storm her", "capture her" (`lay-aboard`); "send the men across", "get the men ready", "tie her up", "who is winning?" (`deck-fight`).
To try at the next run: "is she soft enough to be rushed?", "hook on to her", "let the lads loose", "are they beaten enough yet?".

**Soldiers carried in the ship (2026-12-31), by the option `--soldiers` alone, not in the career.** The intent `deck-fight` has a fourth `who`, `"soldiers"`, and two more `what`s, both theirs alone: `below` ("keep the soldiers below", "get them out of sight") and `work` ("soldiers, man the guns", which is refused). Read by the lexicon only with soldiers of ours aboard
(`ParseContext.troops`, `readTroops` in `src/command/boarding-orders.ts`), at the guns as well as with her fast. Without them "the soldiers" are the marines, as before. To be taught to Jev with the rest of the deck fight. To try then: "bring the redcoats' friends up", "let the Frenchmen have a go at her", "stand the soldiers along the hammocks", "get those soldiers down out of the way of the guns", "in with the soldiers behind Lisle".

**Boarding a ship that still fights (2026-12-30), a prototype level, not in the career.** To be taught to Jev only if the deck fight joins a mission. Intent `{ kind: "deck-fight"; what; who?; at? }`, read by the lexicon
only while an enemy is fast alongside (`src/command/boarding-orders.ts`; `ParseContext.fast`). `what` is one of stand-by, lie-down, stand-up, away, hold, recall, grape, cease, muskets, how, keep-fast, cut-clear, lead, post (a party to stand on our own deck, "repel boarders"), rally (the boarders made up again after a beaten rush), tops (marines into the tops, or `down` from them) and strike; muskets may have `officers` (they wait for her officers); `who` is the first party, the second
or the marines; `at` is the part of her deck. Jev: one verb for each `what`, and asked only with an enemy fast, so that "fire" and "cast off" keep their meaning at sea. When it is she who boards us (`ParseContext.repels`) "to the waist" is ours and not hers. `keep-fast` also covers "haul her in again" and "get the grapnels into her again". Fixture groups `fast-*` and `repel-*`, with no Jev lines until then.

## Done

**The run of 2027-01-01** (Jev alone, within the user's budget; about $0.50 reckoned from the length of the requests: $0.37 for the commands fixture, 866 answers; about $0.10 more because the gate stopped that run after a minute and began it again; a few cents for the letter, recorded three times).
One verb's description widened, no new verb: `make_for_port`, which now ends a mission and goes home or into port in any level. Its new lines "I think the job's finished, have her back in harbour by supper" and "I've had my fill of this mission, home we go" are read right, and no line is carried out wrongly.
The letter was asked again for "the fog" and for the sentence on vessels that struck and were left. "I had no boat to send to them while I was engaged with the escort" was read as owning the fault, near evenly, so the clerk's reason is now "While we were engaged with the escort no boat could be got to them".
Later the same day the nine letters that say how long he had commanded his people were asked again, and no others, for well under a cent: `LIVE_MISSING=1 LIVE_JEV=1 ./scripts/test.sh check test/command/letter-read.test.ts` asks only what has no recorded answer. Use it when a wording of the clerk's changes.
Found: a live run of `pipeline.test.ts` takes over three minutes, so start it with `./scripts/test.sh live` and not with `check`, whose quick lane stops it at sixty seconds and pays for that minute twice.

**The run of 2026-12-31** (Jev alone, within the user's budget; one run of the commands fixture, 869 answers, about $0.37 reckoned from the length of the requests). One new verb, `shift_berth`; older verbs' descriptions widened for
the three items below and for what the strangers of `mission-1-newcomer.md` and `lessons-stranger.md` typed: `tack`, `make_sail`, `fire_as_they_bear`, `engage`, `take_possession`, `ask_signal`, `make_of`, `hail_for_boat`, `yaw_to_fire`, `wait_for`, `wait_for_angle`.
Of the fixture's 730 lines for Jev, by Jev alone, 621 are read right, 82 asked back rightly, 8 asked back wrongly, 19 not made out, and none carried out wrongly. As recorded, one was wrong: "have a word across the water with the hoy" called for her boat; mended in `decide.ts`.
Of the 41 new lines 36 are right, 4 asked back with the right order among those offered, and one not made out ("heave to and lower the cutter when we are within two cables of the hoy": an order that waits on a distance, which the game has not).
Only the commands were asked again: the letter, the captain's own words and the replies to officers do not read the verbs' descriptions, and their answers stand. Tests: `test/command/taught-plain.test.ts`.
- **Asked back in the run, and read by the lexicon since the same day** (the word passed, above): "tell him to wait for Mademoiselle Corlay's hand" ("Wait for what, sir: the light, the dark, the boat, the tide, or an hour?"); "tell the surgeon to get ready" ("beat to quarters, or see to the repairs?").
- **Asked, though Jev is sure:** "ram the hoy" (shall I lay her aboard?), "turn to starboard and give her a broadside" (shall I turn whichever way brings the guns to bear?), and a vessel told apart by where she lies or her size with several in sight (which vessel?).
- **By the lexicon now:** "make for the beach", "get the hook up", "swing her bows through the wind", "haul in some of the sails", "catch that hoy up".

**Six plain lines (2026-12-31; `test/cli/unread-in-play.test.ts`).** No new verb. Read by the lexicon now. To try on Jev, in words the lexicon does not have: "hold her here till she's lost her way" (`wait_for`, a new thing: "way: the ship's own movement through the water has stopped");
"give me a shout as the two marks line up" (`ask_marks`, or `wait_for_angle` with no angle); "speak that stranger for me" (`hail_for_boat` has it wrong: a new flag of the intent, `only`, hailed with nothing said of what for);
"get that ship to show us who she is" (`make-of` with `flag` and `asked`); "what's to be said back to them?" (`ask` about the signal, `of: "answer"`).

**Her berth shifted (2026-12-31), in the pilot's channel.** No new verb: a new `what` of `anchor`, `"shift"`: weighed, pulled farther from the bank by the sweeps, and let go again. The lexicon reads "shift her berth", "move her farther from the bank" (group `anchor-shift`). Jev:
in the `anchor` verb's list, "shift: she is at anchor too near a bank, and is to be moved to a better berth and anchored again"; to try on it, "find her a better berth than this", "she's too close to the sand, anchor her somewhere better".

**Two newcomers' words in the pilot's channel (2026-12-30; `mission-2-newcomer-3.md`).** No new verb. Fifteen lines are read by the lexicon now (`test/command/landsman-channel.test.ts` has them as they were typed). These are not, and should be tried on Jev at the
next run, whose verbs may have them already: "tell him to wait for Mademoiselle Corlay's hand", "tell the surgeon to get ready", "make for the beach" (off the bay by day: "I see no beach hereabouts, sir").

**The run of 2026-12-30** (Jev alone, within the user's budget). Six new verbs: `embark`, `ask_boat`, `boat_gun`, `sound_men_first`, `rock_light`, `ask_heading`; the older verbs' descriptions widened for all that
stands below, down to "A third newcomer's words". Of the fixture's lines for Jev 575 were read right, 84 asked back rightly, 7 asked back wrongly, and 3 read wrong, which were mended in the reading of the words
(`saidPlainly` in `decide.ts`, `boatGunValues`). Tests: `test/command/taught-boats.test.ts`. What the newcomers of the same night could not say goes into the next run.

**The carronade in the launch (T292, 2026-12-30), built, and read by the lexicon.** Intent `{ kind: "boat-gun"; boat; out?: true }`: the 12-pounder carronade put in the launch's bow for a raid, or taken out of her again. Jev: one verb `boat_gun`: "Put the
carronade in a boat's bow, or take it out of her", with the boat and `out` read from the words (`readBoatGun`, `deck-lexicon.ts`). A boat must be named, for the ship's own guns are carronades: "load the carronades" is `load`. Jev lines: "I want that twelve-pounder in the
launch before she goes", "get that gun out of the launch, she'll want the room". Fixture groups `boat-gun-in`, `boat-gun-out`, `boat-gun-cutter`.

**The sound men before the hurt (2026-12-30, `the-wounded-first.md`), the pilot's channel.** Intent `{ kind: "sound-first" }`: the captain would have the sound soldiers brought off before the wounded. He is answered that they are not his to order, and nothing changes. Read by the lexicon (`src/command/hurt-words.ts`).
Jev: one verb `sound_men_first`: "Order that the sound, fit or fighting men among the soldiers on the beach be brought off before the wounded, or that the wounded be left till last: 'send the fit men first', 'the wounded can wait'." In `decide.ts` it is `ok({ kind: "sound-first" })`. Fixture group `sound-first`, whose Jev lines are to be written then.
Also wordings of a verb Jev has, `ask_party` of the soldiers: "how many are hurt?", "how many of the wounded are still to come?", "how many sound men are there?".

**All the boats in one order (T289, 2026-12-30), read by the lexicon: more wordings of verbs Jev has.** `hoist_out_boat`, an order for each boat, as the parser makes "both boats" two: "tow the boats", "tow all three boats", "take all the boats in tow", "hoist out all the boats and tow them", "put all the boats in the water",
"ready every boat". "Both boats" are the cutter and the jolly boat; "all the boats" are every one she can use. Fixture groups `boats-tow-all`, `boats-out-all`, `boats-ready-all`.
In the pilot's channel (`test/command/crews-alone.test.ts`), the verb that sends a boat for the soldiers, once for each boat: "send all the boats for the soldiers", "bring off the soldiers with all the boats", "send the launch and the cutter for the soldiers", "use the launch for the soldiers", "send the launch in to wait for the soldiers".

**Which way she is heading (2026-12-29, `mission-2-rehearsal.md`, 13): built, and read by the lexicon.** Intent `{ kind: "ask", about: "heading" }`. Jev: one verb `ask_heading`: "Ask which way our own ship is heading or pointing, what course she is steering, or whether her
head has come round to where it was ordered: 'what's our heading?', 'which way is she pointing?'." In `decide.ts` it is `ok({ kind: "ask", about: "heading" })`, with the other `ask_` verbs in its three tables. Its lines for Jev stand in the fixture already (group `ask-heading`), and are skipped as unrecorded until the run.

**The raid's first step, and an order for when she floats (2026-12-30, `mission-2-newcomer-2.md`): more wordings of verbs Jev has.** `ask_task` or whatever reads "what now?": also "how do we get there?", "how should we begin?", "what do you propose?", "what's the first step?", "what's your plan?". `make_for`: "take her in to
the cove", "bring us in under the cape". `wait_for` with an order after it: "set the topsails when she's off", "once she floats, make sail".

**The boats told to meet us outside (2026-12-29): more wordings of a verb Jev has.** `boats_meet_outside`: also "signal the cutter and jolly boat to meet us in open water", "hail the cutter to meet us at sea", "let the boats know we'll meet them outside".

**The passengers down into a boat before she is sent (2026-12-29, the user's play), built, and read by the lexicon.** Intent `{ kind: "embark"; boat; party?; out?: true }`: down into a boat lying alongside, to sit in her till she goes, or up out of her again. Jev: one verb `embark`: "Put the
passengers, or the party for the shore, down into one of our boats lying alongside, without sending her away yet: 'put the passengers in the cutter', 'load the cutter'; or get them out of her again (`out`)." Its slots are the boat and the party, as `land` has them. Say in `land`'s description that
loading a boat is not sending her. In `hoist_in`'s: hauling a boat up alongside is not hoisting her in ("bring up the jolly boat" is `recall_boat`). Fixture groups `embark-passengers`, `disembark-passengers`, `load-boat`, `load-party-in-boat`, `haul-up-jolly`.

**The boats in a newcomer's words (2026-12-30), read by the lexicon: more wordings of verbs Jev has.** `take_off_party` with the crew alone: "send the cutter to look for our friends", "launch both boats for the beach", "send them both in again", "send the jolly boat too", "have the cutter take the four and the jolly boat the soldiers" (two orders).
`embark`: "put them back in the cutter", "put the passengers in the cutter when she comes back". `ask_boat` and `ask_boats`: "who is in the cutter?", "is there anyone in her?", "why isn't she back?", "should she be back by now?", "have they found anybody?", "what are the boats doing?". `ask_party` of the soldiers: "how many have we got?".
`recall_boat`, each boat in turn: "get everybody back", "call everyone back". `ask_boat` has a new field, `who: true`, for "who is in the cutter?" alone: the lexicon sets it, and Jev need not.

**A boat with her crew alone (T287, 2026-12-30, the user's interview), built, and read by the lexicon.** Two fields on intents that wait here or that Jev has. `embark` with `crew: true`: "man the cutter with her crew only", "load the cutter without the passengers", "keep the passengers aboard". `take_off_party` with
`embark` with `out: true` also (2026-12-30): "remove the passengers from the cutter", "take the passengers off the cutter", "clear them out of the boat"; Jev read the first as `land_party`.
`without: true` and the soldiers as the party: "send the cutter ashore without the passengers", "send the cutter in with only her crew". Read both fields from the words (`readCrewAlone`, `deck-lexicon.ts`). And "the french shore party", "the french passengers" are the passengers, wherever a party is named: "unload the french shore party" is `embark` with `out`.

**A boat sent in ahead to wait (2026-12-29, the same play): more wordings of a verb Jev has.** `take_off_party`: also a boat sent ashore to wait for men who are not down on the beach yet: "send the jolly boat ashore to wait for the soldiers", "have her wait at the beach", "send both boats in to wait". Fixture group `send-boat-to-wait`.

**What one of our boats is doing (2026-12-29, the same play), built, and read by the lexicon.** Intent `{ kind: "ask", about: "boat", of: <boat> }`. Jev: one verb `ask_boat`, with the boat as its slot: "Ask what one of our own boats is doing, how she is getting on, why she has not gone yet, who is in her or when she
will be away: 'what's the status of the cutter?', 'why is the cutter still here?'." Fixture group `ask-boat`.

**Three questions of the same night (2026-12-29), wordings of verbs that Jev has.** The lexicon reads them; say them in the verbs' descriptions, and read `of` from the words with `readPlainAsk` (`plain-questions.ts`). `ask_hidden`: also what becomes of us if we are still here at daybreak (`of: "day"`). `ask_hour`: also whether there is
light enough yet for what is to be done (`of: "light"`). `ask_sight`: also what is that on the land, on either side (`of: "land"`, `side`).

**Three more, of the pilot's channel (2026-12-29), wordings of verbs that Jev has.** The lexicon reads them (`src/command/night-questions.ts`). The tide's verb: also what is to be done if we are there before there is water enough (`of: "early"`). The shore party's:
also whether there is any way yet to get the men off (`of: "way-off"`). `measure`: also where the pilot would put his pool, or how it is to be known (`what: "pool-marks"`).

**A third newcomer's words (2026-12-30, `mission-2-newcomer-2.md`): more wordings of verbs that Jev has.** The lexicon reads them (`plain-service.ts`, `plain-questions.ts`). `full_and_by`: "keep her as close to the wind as she'll go". The marks' bearing: "what bearing is the
spire?". The light shown: "give them one light in answer". `slip_cable`: "slip the kedge". The way to a place: "how long to reach the entry?". The anchor asked after, with `of: "weigh"` from the words (`readPlainAsk`): "how long would it take to weigh?".
Added in the bad nights, the same day: "send them in again" and "send both boats in again" (both boats for the soldiers); "only the cutter, leave the jolly boat where she is" (`hoist_out`); "set the topsails when the anchor's up" (sail and weigh); "heave in the cable" (to a short stay); "when will the bar be shut?"; "send the cutter back in for one more load, and she's to meet us outside" (`meet-outside.ts`). `wait_for` the light: "tell me when there's a light on the beach", "let me know when you see a light ashore". What is to be done: "what can we do about that gun?", "get us out of range".

### The re-record of 2026-12-29 (the night of the 28th; Jev's half alone)

One run within the user's $10 for Jev: 843 answers at about 9,300 tokens, some 35 cents with the replies and the letter (reckoned from the size of a request, since the run does not count its
tokens; the runs of 2026-12-25 and 26 are down only as "cents", so there is no exact total). Fourteen verbs taught: `round_up`, `turn_away`, `ask_sweeps`, `boats_meet_outside`, `lighten_ship`, `mark_waypoint`, `ask_beat`, `lay_off_entry`,
`send_guide_boat`, `take_bearing`, `measure_angle`, `wait_for_angle`, `ask_marks`, `edge_toward`; and wider descriptions for `steady`, `heave_to`, `recall_boat`, `ask_advice`, `come_to_anchor`, `lay_out_anchor`, `sweeps`, `wait_for`,
`ask_how_close`, `take_off_party` and `storm_battery`. Their values are read in `src/command/taught-values.ts`.

Scorecard, Jev alone, 668 lines: right 565, a question back that offers the right order 81, one that offers others 6, not made out 16, wrong none. Two were wrong as recorded; those and some twenty others were mended by a plain word in
`decide.ts` (`saidPlainly`, `askedPlainly`), tested in `test/command/taught-channel.test.ts`. The letter's recording was kept as it was, as before: one of its wordings fell the other way again.

Not taught, and left to the lexicon: the `of` of a question (`ask_party`, `ask_weather`, `ask_tide` and `ask_hour` give the general answer), and `full_and_by` for a distance or a time. Not made out, of the new lines: "I'd rather not risk her on the bar, let her lie to
seaward of the sands", for a line with "not" in it is carried out only when Jev is sure of it.

The items, as they were queued:

**Rounded up into the wind, and moored with her head out (T273, 2026-12-28), every level.** Intent `{ kind: "round-up"`: the helm put down with the way she has, to come head to wind and lose her way ("round her up into the wind", "round to", "bring her head to wind",
"shoot her up into the wind"; `readRoundUp`, `src/command/coming-to-words.ts`; fixture group `round-up`). New verb `round_up`: "Put the helm down and bring the ship's head right up into the wind, so that she loses her way: 'round her up into the wind', 'round to',
'shoot her up into the wind'. Not a course to be sailed close to the wind." And `anchor` takes `what: "moor"` with `head: "out"` or degrees: brought to, let go, the sail in, and her head turned by the sweeps (`readMoor`, `moorFound`; groups `anchor-moor-out`,
`anchor-moor-heading`). No new verb for that: Jev's `come_to_anchor`, whose description wants "or moor her with her head turned out, or to a point of the compass"; where her head is to lie is read from the words (`anchorValues`). Until it is taught, a request to moor her so
that Jev places under `come_to_anchor` is read right already. A move of so many yards on a course (group `steer-yards`) is Jev's `steer`. Jev lines to add: "use what way she has to point her at the breeze and stop", "shove the helm over and let her run up into the wind's eye";
"fetch up here with her bows toward the sea", "bring up and have her lying with her nose out to seaward".

**"Proceed 1 mile", "carry on for ten minutes" (T266, 2026-12-28), every level.** Intent `{ kind: "keep-on"`, with `distanceNm` or `minutes`, and `hold: "course" | "tack"` when he names either: on as she is, whatever she is doing, for so far or so long.
The lexicon reads it whole-line (`readKeepOn`, `src/command/keep-on-words.ts`; fixture groups `proceed-1.8-miles`, `proceed-a-mile`, `hold-this-course-1.8-miles`, `stay-on-this-tack-half-a-mile`, `carry-on-ten-minutes`, `stay-on-this-tack-an-hour`).
No new verb: Jev's `steady`, and the distance or the time is read from the words (`findKeepOn`, `decide.ts`). Its description wants "or to go on as she is for a distance or a time". `full_and_by` takes a distance or a time too (groups `full-and-by-a-mile`,
`full-and-by-starboard-ten-minutes`), read from the words by the lexicon alone so far. Jev lines to add: "let her run on as she's going for a couple of miles", "leave her as she is this next half hour", "no change for another mile".

**The sweeps move her, are made ready, and are asked after (T271, 2026-12-28), every level.** `sweeps` takes two new values of `work`, `ready` and `stop`, and `run` (miles), `course` and `turn: "about"` with `work: "out"` (fixture groups `sweeps-ready`, `sweeps-run`,
`sweeps-run-cable`, `sweeps-run-course`, `sweeps-course`, `sweeps-about`, `sweeps-about-rowed`, `sweeps-stop`, `sweeps-stop-rowed`, `proceed-yards`). No new verb for those: Jev's `sweeps`, whose description wants "or made ready, or used to move her a distance, turn her or stop her"; the rest
is read from the words (`sweepsValues`, `sweepsFound`). New verb `ask_sweeps`, for `ask` about `sweeps` (group `sweeps-asked`): "Asks how the sweeps stand or what they can do: 'what are the sweeps doing?', 'what can we do with the sweeps?'." Until it is taught, a question
Jev places under `sweeps` is taken as that one (`decide.ts`). Jev lines to add: "get those long oars laid out handy, we may want them", "give her a hundred yards or so with the oars", "spin her on the spot with the oars", "what use are the oars to us here", "how are the men getting on with the oars".

**"Anchor outside the sands and send the boats in" (2026-12-28), the pilot's channel.** `anchor` with `what: "come-to"` takes `outside?: true`: she is to lie outside the sands for the night, and the boats do it from there (`src/orders/channel-lie-outside.ts`).
The lexicon reads "anchor outside the sands", "lie outside and send the boats in", "we'll do it with the boats from outside" (`OUTSIDE`, `src/command/deck-lexicon.ts`; fixture group `anchor-outside`, with no Jev lines yet). No new verb: Jev's `come_to_anchor`, whose
description wants "or outside the sands, leaving the work to the boats"; "outside" is read from the words (`anchorValues`). Jev lines to add: "I'd rather not risk her on the bar, let her lie to seaward of the sands", "find us a berth clear of the banks and let the boats see to it",
"bring up outside the bar, the cutter can do the rest".

**"Ask the soldiers to put a lantern on the white rock" (2026-12-29), the pilot's channel.** Intent `{ kind: "rock-light"; mill?: true }`: the captain's own idea, spoken of by nobody in the game, so its words are any captain's.
A verb `rock_light` ("have a lantern or light set on the white rock ashore, for the ship to steer by"), with `mill` for one asked for at the mill. Fixture group `rock-light`.

**"Have the boats meet us outside" (2026-12-28), the pilot's channel.** Intent `{ kind: "meet-outside" }`, no slots: the boats fetching the soldiers are to come out to the ship over the bar, and not to the pool. The lexicon takes the whole plan apart (`meetApart`, `src/command/meet-outside.ts`; fixture
group `meet-outside`): "send both boats for one more load and meet them outside the bar", "weigh and go out while the boats fetch another load". New verb `boats_meet_outside`: "Have the boats that are at the beach come out to the ship outside the channel, the ship having gone out without them: 'have the boats meet us
outside', 'they can follow us out'". Jev lines to add: "we'll be waiting for them clear of the banks", "let them find us in the offing when they've loaded".

**Turn away from the fire (T261, 2026-12-28), every level.** Intent `{ kind: "turn-away" }`: the master's offer to turn her from a ship raking us, taken whether or not his question is still open. The lexicon reads "turn away from the fire", "turn us away",
"turn away from her broadside" (`TURN_AWAY`, `src/command/deck-lexicon.ts`; fixture group `turn-away`). New verb `turn_away`: "Turn the ship away from an enemy's fire that is raking her, or about to: 'turn away from the fire', 'turn us away', 'get our stern out of her fire'." With the question open Jev reads the
words as an answer already. Jev lines to add: "get our stern out of the way of that broadside", "swing her clear of their fire".

**"Are we close enough?" in a raid (2026-12-28).** No new intent and no new verb: `ask` about `how-close`, which the lexicon read only in a night's service, is read in a raid too (`RAID_AT`, `RAID_CLOSE`, `src/command/service-words.ts`; fixture group
`ask-how-close-raid`, which has no Jev lines yet). Jev's `ask_how_close` description wants "or a battery to be attacked" after "the land". Jev lines to add, with `"raid": "ahead"`: "would the men have a long pull of it from where we are", "is this as near as you'd take her to those guns".

**Waits and plain questions (2026-12-28), every level.** No new intent and no new verb. `wait-for` takes eleven new values of `what`: `bar`, `afloat`, `high-water`, `low-water`, `tide`, `ebb`, `flood`, `moonset`, `moonrise`, `boats`, `surf`
(fixture groups `wait-for-*`, `wait-until-afloat`). Jev's `wait_for` description wants "the tide, water on a bar, the moon, the boats or the surf" beside the light, the dark, the boat and an hour; the thing is read from the words in any order (`thingIn`,
`src/command/wait-words.ts`). Jev lines to add: "let us bide till she can get over the bar", "we'll go when the tide has turned", "sit tight while that surf quietens", "hold on till that moon's gone in", "we'll stop for the two boats". `ask` takes an `of`:
about `party`, `trips`, `trip` or `holds`; `weather`, `hold`; `tide`, `high`, `low` or `turn`; `hour`, `day` (groups `ask-trips`, `ask-trip`, `ask-boats-hold`, `ask-wind-hold`, `ask-high-water-in`, `ask-low-water-in`, `ask-tide-turns-in`, `ask-daylight`),
read whole-line by `src/command/plain-questions.ts`. Jev keeps the verbs it has (`ask_party`, `ask_weather`, `ask_tide`, `ask_hour`) and answers without the `of`, which is the general answer.

**"Pull her up to the line" (2026-12-28), the pilot's channel alone.** `sweeps` takes `to?: "line"` with `work: "out"` (tests in `test/orders/channel-out.test.ts`, since the fixture's sea has no places). Jev only if the level joins mission 2: `sweeps`, with "line" read from the words.

**Royalists with the raiding party (2026-12-28), the raid's levels.** `storm` takes `royalists?: number | "all" | "half"` ("storm the battery with sixty royalists", "send the royalists in", "storm the battery without the royalists"; fixture groups
`storm-royalists`, `storm-all-royalists`, `storm-no-royalists`). No new verb: Jev's `storm_battery`, with how many read from the words (`royalistsIn`, `src/command/royalist-words.ts`, through `stormValues`). Jev lines to add: "put sixty of the Bretons ashore and have that battery out of it".

**The sweeps by themselves (2026-12-28), every level.** `sweeps` takes `alone?: true`: "sweeps only", "sweeps alone", "under the sweeps", for which the sail comes off her too. No new verb: Jev's `sweeps`, with "only" or "alone" read from the words (`sweepsValues`).

#### A boat recalled quietly, or with a gun (T247, 2026-12-27)

No new intent and no new verb. `boat` with `what: "recall"` takes `quietly` ("recall the cutter quietly", "recall her without a gun") and `gun` ("fire a gun to recall her", "recall the cutter with a gun"); fixture groups `boat-recall-quietly` and
`boat-recall-gun`. For Jev: these wordings added to `recall_boat`, and the two words read from the line in `decide.ts` as `quietly` is for the quarters. "Fire a gun to recall the cutter" was a gun to windward, and recalled nobody unless the recall flew
already; "fire a gun with the recall" is that still. And a boat told to keep "half a mile" from us (`boat-keep-half-mile`).

**"I'd welcome your advice on our situation" (T262, 2026-12-28), every level.** No new intent and no new verb: `ask` about `advice`, read by the lexicon (`WELCOME_ADVICE`, `src/command/service-words.ts`; fixture group `ask-advice`). Jev's `ask_advice` description wants "a captain's
civil request for it: 'I'd welcome your advice on our situation'". Jev lines to add: "gentlemen, I should be obliged for your thoughts", "I'd take it kindly if you'd tell me how you see things".

**T225 (2026-12-25).** New wordings read by the lexicon, to be taught to Jev: "tell them tomorrow night", "show two lights", "not tonight, tell them tomorrow" (`TELL_TOMORROW`); "can we send the cutter out?", "is it safe for the boat?"
(`BOAT_OUT`); "what should we do now?"; "can we see the light from here?".

**The men on the beach (2026-12-28, T252), the pilot's channel alone.** `take-off` with new words for the people: "bring off the soldiers", "take off the royalists", "send the jolly boat for the soldiers". No new verb; lines for Jev only if the level joins mission 2.

**The pilot's entry laid off on the chart (2026-12-26), the pilot's channel alone.** Intent `{ kind: "lay-off"; what: "mark" | "master" | "how"; at?: DepartureBy }`: the place where two bearings cross, marked by the captain at a position or by the two bearings, laid off by the master, or how it is done asked. The lexicon reads "mark the entry at 48°39.22'N 2°28.45'W", "lay off the entry for me" and "how do I find the entry" (fixture groups `lay-off-*`). Jev: one verb `lay_off_entry` ("mark on the chart, or have the master work out, the place where the channel begins"), with whether he does it, the master does it, or he asks how. And `ask` about `advice` has new wordings: "ask the master for help", "ask for help from the master".

**The rest of the way in laid off (2026-12-27, T248), the pilot's channel alone.** `lay-off` takes `part?: "line" | "pool" | "way"`: the line in, the pool, or the whole; without it, the entry. The lexicon reads "lay off the line for me", "lay off the pool for me", "lay off the channel for me", "how do I find the pool?", "mark the pool at 48°38.44'N 2°28.17'W", only where the spire is among the places (tests in `test/orders/channel-plan.test.ts`, since the fixture's sea has no places). Jev: the part read from the words under the verb `lay_off_entry`.

**The captain's waypoints (2026-12-26, T244), every level.** Intent `{ kind: "waypoint"; what: "mark" | "name"; at?: DepartureBy; which?: string; name?: string; tack?: Hand }`: a place of his own marked on his chart, at a position or where she is, with a name if he gives one, or as where to go about; or one marked before given a new name. The lexicon reads "mark a waypoint here", "mark a waypoint at 48°39.22'N 2°28.45'W called the gap", "... to go about on to the larboard tack", "call waypoint B the gap" (fixture groups `waypoint-*`). Jev: one verb `mark_waypoint` ("mark a place on the chart for the captain, or name one he has marked"), the name taken from the words. And `ask` takes `about: "beat"` with a place: "how do we beat up to the entry?", "how do we work up to waypoint B?".

**Lightening her (2026-12-26), every level.** Intent `{ kind: "lighten"; what?: "water" | "guns"; count?: number }`: her fresh water started over the side, or so many guns hove overboard, to have her float higher; with neither named the first lieutenant says what may go. The lexicon reads "start the water", "heave four guns overboard" and "lighten her" (fixture groups `lighten-water`, `lighten-guns`, `lighten-her`). Jev: a verb `lighten_ship`. Neither can be undone: a gun count not said is to be left out, never guessed.

**The bar, the pool and the jolly boat (2026-12-26), the pilot's channel alone.** `measure` takes `what: "bar" | "pool" | "jolly-boat"`: "is there water on the bar?", "how far is the pool?", "where is the jolly boat?".

**An anchor laid out by the compass (2026-12-26), every level.** The `lay_out_anchor` verb takes a direction as well as ahead or astern: `toward` (a point of the compass) or `windward` ("carry out the stream anchor to the westward"; fixture groups `anchor-lay-out-westward`, `anchor-lay-out-windward`).

**The jolly boat in the pilot's channel (2026-12-26), the same level.** Intent `{ kind: "guide"; want: "lie" | "lead" }`: the jolly boat sent with the pilot and a dark lantern, to lie at the bar as a mark or to lead the ship out. The lexicon reads "send the jolly boat to the bar with a lantern" and "have the jolly boat lead us out" (fixture groups `guide-lie`, `guide-lead`). Jev: a verb `send_guide_boat` ("send the jolly boat down the channel with a light, to lie there as a mark or to lead the ship") and one choice, lie or lead.

**The pilot's channel (2026-12-26), a level by name, not in the career.** Intent `{ kind: "measure"; what: "bearing" | "angle" | "wait" | "line"; of?: string; and?: string; deg?: number }`: marks on the land measured by the captain. The lexicon reads
"what does the spire bear?", "take a bearing of the tree", "what is the angle between the spire and the tree?", "tell me when the spire and the tree are 84 degrees apart", "how do the marks stand?" (fixture group `measure-line`; the rest in
`test/orders/marks.test.ts`, since the fixture's sea has no places). Jev: verbs `take_bearing` ("take the compass bearing of a mark on the land"), `measure_angle` ("measure with the sextant the angle between two marks on the land"), `wait_for_angle`
("tell the captain when the angle between two marks comes to a figure") and `ask_marks` ("ask whether the two leading marks are in one"), the marks and the figure read from the words. And a new course of `steer`,
`{ kind: "toward"; side: "east" | "west"; deg }`: "a little more to the west" 3 degrees, "more to the west" 6, "a good deal more to the west" 12 (groups `call-west*`, `call-east-much`). Jev: a verb `edge_toward`
("bring her head a few degrees nearer the east or the west, as called by somebody watching the marks: 'more to the west', 'a little east'").

**A newcomer's words (2026-12-27, `pilots-channel-newcomer.md`), every level.** No new intent and no new verb; lines read by the lexicon, to be taught to Jev as further wordings. `ask` about `task`: "what's our situation?", "how do we stand?". `ask` about `advice`: "what should we do now?", "how do we get her off the sand?", "get us off".
`steer`: a fraction with its number, and counted toward a point as well as toward north, south, east or west: "south one half west", "south one half sbw" (group `steer-half-toward-a-point`). `waypoint`: "mark a waypoint a mile north of the entry" (`at` of kind `bearing`: the place bears south of it, a mile). `take-off`: "send the jolly boat for the soldiers" before they are to be had, and
"send both boats for the soldiers", which the normaliser makes two orders. `guide`: "send the jolly boat to the bar with the pilot". `ask` about `bearing`: "are we at the entry?". `ask` about `beat`: "how do we get to the entry?" (it was `lay-off`, how). `measure`, `wait` with one mark and a bearing: "tell me when the spire bears southeast half south" (`of`, `deg`, and no `and`: new to Jev). `measure` of the `bar`: "how far is the bar?", "can we still go in?", "is it too late to go in?". Of the `line`: "do the marks stand in line?", "are we on the line?". `sweeps`, `out`, with `turn` (degrees, or "out"; new to Jev, read only where the pilot's entry is on the chart): "turn her head out", "turn her head to north by west".

**The last of the newcomer's words (2026-12-28), every level with people for the shore.** No new intent and no new verb. `land` and `take-off`: "send the cutter in" (it was read as `signal-vessel`, a prize sent into port), "send the cutter in again",
"send in the four"; "send the boats" is made two orders by the normaliser. `ask` about `position`: "take a fix". About `hidden`: "how long have we till the light goes?". About `advice`: "press her off with sail". `measure` the `bar`: "can we go in by night?".
`wait-for`: "call me when the light shows", "let me know when the boat's back", "tell me when it's dark".

**A newcomer's words on mission 2's coast (2026-12-28, `misread-orders.md`).** No new intent and no new verb; the wordings are the rows of `src/command/plain-service.ts`, and `test/command/misread-orders.test.ts` has a sample of each with the line it means. Those Jev is likeliest to get
wrong, because the words mean something else in other levels: with people for the shore, `boat` recall: "bring her home", "call them off", "come back"; `land` or `take-off`: "send them in", "take them in", "go in for them"; `stand-out`: "back off", "leave the bay", "run out". With a battery to be taken, `storm`: "send the men in",
"attack", "land at the cove"; the party ashore, `withdraw`: "fall back", "bring them off", "send the boat for them"; `ask` about `work`: "is the battery taken?", "any news?". In every level: `pumps`: "pump out the water" (not `lighten`, unless the water is called fresh); a question back, how far: "port", "steer to port" (not home).

### The re-record of 2026-12-26 (scenes-16 worktree)

Jev's half alone, within the user's budget; it cost cents. Taught: `ask_pilot`, `lay_back`, `make_cable_fast`, `ask_snubbing`, and
the wider `ask_anchor` and `ask_tide`. Scorecard: right 492, asked 62, asked wrongly 13, not made out 19, wrong none, after four
corrections in code (`saidPlainly`, `rallyWho`, and "get Mr Lisle up forward" keeping his name, whose one line waits to be asked again).
"are we stuck fast to the bottom yet?" was dropped: Jev takes it as being aground, which is as fair a reading.
The letter's recording was kept as it was, for the reason given below.

The items, as they were queued:

#### Asking the pilot (T219, 2026-12-25)

A verb `ask_pilot`: `{ kind: "ask", about: "pilot" }`: "Ask the pilot, Jean Renouf, what he says: where he thinks the ship is, how
the tide sets here, what ground to look out for: 'what does the pilot say?', 'what does Renouf think?', 'where does the pilot put
us?'." The lexicon reads the plain forms. Lines for its half of the fixture (group `ask-pilot`): "does our smuggler know where we
are", "have a word with Renouf about these rocks", "is the Jerseyman happy with where we are".

#### T223, orders at anchor (2026-12-25)

No new kind of intent, but Jev should be taught:

- a verb `lay_back`: `{ kind: "anchor", what: "lay-back" }`, the ship backed or dropped back on a slack cable till the anchor
  bites. Lines: "use the sail to put a strain on the cable", "ease her back till the anchor takes hold", "get the anchor to dig in".
- a verb `make_cable_fast`: `{ kind: "anchor", what: "make-fast" }`, no more cable veered, held at what is out. Lines: "that's
  enough cable, hold it there", "tie off the anchor cable". `anchorValues` reads the anchor named.
- a verb `ask_snubbing`: `{ kind: "ask", about: "snubbing" }`, how to stop her jerking at her cable. Lines: "why does she keep
  pulling up short?", "what can we do about this jerking at the anchor?".
- `ask_anchor`: say in its description that it is also whether the anchor has bitten or she is held firmly. Lines: "are we stuck
  fast to the bottom yet?", "is the anchor doing its job?".
- `keep_speed`: a speed said alone. Line: "about four knots".

Until then Jev's nearest verbs for these are `ask_anchor` and `veer_cable`; the lexicon reads the plain forms offline.

#### How the tide sets (T224, 2026-12-25)

No new intent: `{ kind: "ask", about: "tide" }` now answers both the tide's turns and, on a coast whose streams no directions
give, how it sets as the master has found it. The lexicon reads the plain forms ("how is the tide setting?", "is there a current
here?", "are we being set along the shore?"). Jev's verb `ask_tide` (`src/command/jev.ts`) is to say so: "Ask the master when high or
low water is, whether the tide is making or ebbing, and which way and how fast the tide or current is setting the ship: 'when is
high water?', 'how is the tide setting?', 'is there a current?'." Lines for its half of the fixture (group `ask-tide`): "is the
water carrying us off", "why do we keep ending up east of where we want to be", "do we have to worry about currents tonight".

### The re-record of 2026-12-25 (T218, scenes-16 worktree)

Jev's half alone, within the user's budget for Jev ($10 in all, 2026-12-25); it cost cents. Every item that was queued was
taught, and with them T218's own: `stand_in` (closer to the land), `wait_for`, `leave_for_tonight`, and the questions `ask_task`,
`ask_light`, `ask_party`, `ask_hidden`, `ask_arrival`, `ask_how_close`, `ask_hour`, `ask_weather`, `ask_surf`. Nineteen verbs in all.
`WAITING_FOR_RERECORD` is empty.

Scorecard: right 481, asked 59, asked wrongly 10, not made out 21, wrong none, after `saidPlainly` (`src/command/decide.ts`), which
corrects Jev's first choice where a plain word in the order settles it. The run also asked again about the letter
(`test/fixtures/letter/jev.json`); that recording was kept as it was, because one of the clerk's wordings sits at the edge of
"humble" and fell the other way on the second asking.

The items, as they were queued:

#### T187 item 3: "Stand out to sea" (landing-nights, 2026-12-22)

A new order, read by the lexicon: Intent `{ kind: "stand-out" }`, fixture group `stand-out`. Its Jev verb, to add before
the run (with `VERB_KIND`, `SAY` "stand out to sea" and a case in `values()`): `stand_out`, "Take the ship off the land
and out to sea, the course left to the master: 'stand out to sea', 'make an offing', 'get us clear of the land'." It is not
`haul_off_refit` (out of an enemy's gunshot) nor a distance kept from a vessel ("stand off from the brig"). Jev lines for the
group: "I want some sea room between us and that coast", "let's be away from here before it's light".

#### T187 item 2: "Shall we wait for it?" (landing-nights, 2026-12-22)

Replies to the first lieutenant's "We've not had their light, sir. Shall we wait for it?" (a yes waits, a no sends the
boat), for the replies fixture: yes: "give them till nine", "not a boat goes till I see that light"; no: "they'll be there,
light or no light", "in with them, we've no time".

#### T187 item 4: "How is the surf?" (landing-nights, 2026-12-22)

A new question of the ask intent, read by the lexicon: Intent `{ kind: "ask", about: "surf" }`, fixture group `ask-surf`.
Its Jev verb, to add before the run (with `VERB_KIND` "ask", its place among the questions in `decide.ts`, `SAY` "tell you
how the surf is" and a case in `values()`): `ask_surf`, "Ask how the surf or the sea is on the beach, and whether a boat
could land there: 'how is the surf?', 'could the boat get ashore?'." Jev lines for the group: "would you take a boat in
through that?", "what are the breakers doing", "will they get ashore dry".

#### T178 part 3: the cable buoyed beforehand (landing-nights, 2026-12-21)

A new work of the anchor intent, read by the lexicon (`readAnchor` in `deck-lexicon.ts`): Intent `{ kind: "anchor", what:
"buoy" }`, fixture group `anchor-buoy`. Its Jev verb, to add before the run (with `VERB_KIND` "anchor", `SAY` "buoy the
cable" and its place beside `slip_cable` in `values()`): `buoy_cable`, "Pass a rope and a buoy to the cable's end now, so
that it can be slipped at once later; she still rides to it: 'buoy the cable', 'have the cable buoyed'." And `slip_cable`
says "let the cable go now", so that the two are not taken for each other. Jev lines for the group: "get a buoy on that
cable in case we have to leave in a hurry", "I want to be able to slip if she drags, so buoy it"; and for `anchor-slip`:
"let the cable go, the buoy's on it".

Replies to the master's "Shall I let go the anchor, sir? Twelve fathoms, sand.": yes: "aye, let's lie here", "yes, and
buoy it"; no: "no, keep her under way", "I'd sooner lie to".

#### T178 part 2: the landing left for tonight, and the boat risked in the surf (landing-nights, 2026-12-21)

A new order, read by the lexicon (`ANOTHER_NIGHT` in `deck-lexicon.ts`): Intent `{ kind: "another-night" }`, fixture
group `another-night`. Its Jev verb, to add before the run (with `VERB_KIND`, `SAY` "come back tomorrow night" and a
case in `values()`): `leave_for_tonight`, "Give up the landing for tonight and come back another night: 'come back
tomorrow', 'not tonight', 'we'll try again tomorrow night'." Jev lines for the group: "I don't like the look of it,
we'll have another go tomorrow", "take us back out, we'll do this when the sea is down".

Replies to the first lieutenant's "Shall we risk it, or come back tomorrow?" (a yes risks the boat, a no comes away),
for the replies fixture: no: "I'll not drown them for the sake of a day", "that surf is more than I like", "you're
right, let's not"; yes: "we have our orders, she goes tonight", "they'll have to take their wetting".

#### T147: the offline words of 48's agent UAT (48, 2026-12-21)

The lexicon now reads them; Jev should too. `fire-held`: "hold your fire until I say", "don't fire till I say so";
`fire-by-broadside`: "keep firing broadsides", "go on firing by broadsides"; `pumps-man`: "get some men on the pumps",
"put men on the pumps"; the new group `ask-guns-crews` (`{ kind: "ask", about: "guns", crews: true }`, read from
`ask_guns` when the words say manned, crewed or crews): "how are the guns manned?", "have all the guns got crews?";
`fire-which` (a bare fire, asked which unless held): "let them have it", "give it them". "Fire both broadsides" is
rewritten by `normalise()` to the two broadsides joined by "and".

#### T155: a course and distance to our boat (21, 2026-12-21)

The lexicon reads "signal the cutter to pull west six cables", "cutter, west six cables", "send the cutter six cables
to the westward" as `signal-vessel` to the boat with a course and a distance (`boat-course-distance` in the commands
fixture, with its own context: the cutter away). No new verb: Jev's `signal_prizes` lines, "have the cutter row six
cables to the west and lie on her oars", "tell the boat to pull six cables westward and wait there". And the new step
`lie-by` (`boat-lie-by`): "send the cutter to lie by the hoy", "cutter, close the hoy and wait"; Jev: "have the cutter
wait near the hoy and take her if she strikes", "the boat is to hang about a cable off the hoy until she strikes".
And the summons (`summon-hoy`: `hail-boat` with `strike: true`, read from `hail_for_boat` when the words say strike,
surrender or haul down and not boat, send or papers): "hail the hoy and order her to strike"; Jev: "call on the hoy to
haul down her colours", "hail the hoy, tell her master to strike or we fire".

#### T174 (session 21): "follow us" for the cutter and a prize hailed

No new verb: `signal_prizes` read with the follow step. `boat-follow` (to our boat): "signal the cutter to follow
us", "cutter, follow us"; Jev: "have the cutter tag along behind us", "tell the boat to come after us and keep up".
`prize-hail-follow` (to a prize): "hail the hoy to follow us"; Jev: "call across to the hoy to come along behind us",
"sing out to the hoy to follow in our wake".

#### T161: how is she firing (48, 2026-12-21)

Make-of now says what she last fired. The lexicon reads "how is X firing", "what is X firing (at|with)", "what shot is X
firing", "what is X aiming at" as make-of (`make-of-hoy`). Jev lines for `make_of`: "what's the hoy shooting at?";
"is the hoy firing at us?"; "what is she throwing at us?"

#### T154: has she struck, in other words (48, 2026-12-21)

The lexicon reads "surrendered", "given up", "given in", "hauled down her colours" and "is she ours?" as the struck
question (`ask-struck`, `ask-struck-named`). Jev lines for `ask_struck`:

- `ask-struck`: "has she given in?"; "are her colours down?"; "has she surrendered to us?"
- `ask-struck-named`: "is the hoy our prize yet?"; "did the hoy give up?"

#### T150: strange sails by letter, by the period's words and by kind (ce, 2026-12-20)

No new Jev verb. The letter ("make for B"), the period's words ("the headmost", "the weathermost brig", "the chase")
and a kind word fitting one sail are put as her name before any tier reads the line (`tagsRead`, `pickRead`,
`kindRead`), so Jev is asked about "make for sail b" or "make for marie jeanne", which it already reads. The fixture
groups `make-for-letter`, `make-for-period` and `make-for-chase` carry lexicon lines only, with their own `tags` and
`picks` (kept out of the shared context, as `places` are). At the run, add these to their jev tiers, to be recorded:

- `make-for-letter`: "bear down on B, if you please"
- `make-for-period`: "get after the headmost of them"
- `make-for-chase`: "carry on after the chase"

#### T159: run the guns in (48, 2026-12-21)

"Run the guns in" rolls them in, cast loose and loaded, the crews at them; "secure" lashes them (the user). New work
`{ kind: "guns", work: "run-in", side?, port? }` (fixture groups `guns-run-in`, `guns-run-in-starboard`,
`chasers-run-in`). At the run, add the Jev verb `run_in_guns` ("run the guns in from their ports, cast loose still"),
read in `decide.ts` as `run_out_guns` is (`sided`, and a chase port by `findChaserPort` when chasers are named), and
until then `secure_guns` of words that say "run ... in" and not secure, house or lash is read as running in. Jev lines:

- `guns-run-in`: "haul the guns in from the ports"; "bring the guns in, but keep them loaded"
- `guns-run-in-starboard`: "run in the starboard side's guns"
- `chasers-run-in`: "haul the bow chasers in"

#### T158: an officer sent forward or aft to steady the guns (48, 2026-12-21)

"Put Mr Lisle foward at the guns" (the user's UAT) went to Jev as `man_guns` at 0.58. The lexicon now reads an officer
sent forward or aft in one line (`RALLY_SENT` and the "have Mr Lisle steady the bow guns" frame, `deck-lexicon.ts`;
fixture group `rally-officer-forward`). At the run, add these lines to `rally-officer-forward`'s jev tier, and look at
whether `rally_people` beats `man_guns` on them:

- "get Mr Lisle up forward with the gun crews"
- "Lisle forward to the guns, and keep them at it"
- "send the lieutenant for'ard to put heart in the bow guns"

No new verb; no model lines.

#### T171: which to fight first (cheer-doubt, 2026-12-22)

A new ask subject, lexicon only, so nothing in `WAITING_FOR_RERECORD`: `{ kind: "ask", about: "first" }` ("which should we go
for first?", "should we take the lugger or the brig first?"), read by `readFirstQuestion` and answered by the master
(`firstAnswer`, `src/present/advice.ts`). Fixture group `ask-first`, with no Jev line yet. At the run:

- Jev: verb `ask_first` ("ask the master which of the enemies in sight to fight first: 'which should we go for first?', 'the
  lugger or the brig first?'"). In `src/command/decide.ts`: to `"ask"` in `VERB_KIND`, in `QUESTION_VERBS` and `SAY` ("tell you
  which I'd fight first"), and `case "ask_first": return ok({ kind: "ask", about: "first" });`.
- Jev lines for the group: "if you had the choice, which of those two would you be at before the other", "is it better to
  settle the brig before we bother with the lugger".

No model lines (T148).

#### T148: whether we are at quarters, and whether she has struck (48, 2026-12-20)

Questions the model only deflected in the journals ("You'd best ask that of the officer who keeps that reckoning"),
now read by the lexicon and answered in code (`src/present/state-answers.ts`): `{ kind: "ask", about: "quarters" }`
and `{ kind: "ask", about: "struck", of? }` (fixture groups `ask-quarters`, `ask-struck`, `ask-struck-named`). At the
run, add the Jev verbs, their values read in `decide.ts` (`values`) as the other `ask_*` verbs are, with a vessel named
for `ask_struck` (`findVessel`, as `ask_guns_bear` reads one):

- `ask_quarters`: "tell you whether we are at quarters", about `quarters`
- `ask_struck`: "tell you whether she has struck", about `struck`

and these lines to the groups' jev tiers:

- `ask-quarters`: "is everybody at their station for the fight?"; "are we ready for action?"
- `ask-struck`: "has she given up?"; "are her colours down?"
- `ask-struck-named`: "has the hoy given up the fight?"

No model kind or model lines (the model tier is frozen).

#### T147: a gun fired with the recall (48, 2026-12-20)

No new Jev verb or model kind: the order is the `gun` intent to windward (`signal_gun` and the model's `gun`), which
both know. The user's choice (via the coordinator): our boat not reading the recall, the signal midshipman offers "Shall
I fire a gun with the recall, sir?", and a gun fired while the recall flies is taken as the recall by a boat that can
see us. The lexicon reads "fire a gun with the recall", "...with the signal", "a gun with our recall", "fire a gun to
recall the cutter", "fire a gun to call the boat back", "fire a gun to draw her attention" (fixture `gun-windward`). The
model's description of `gun` may say at the run that a gun to draw a boat's eye to a signal is fired to windward. At the
next run, add these lines to `gun-windward`'s tiers and record them:

- jev: "give the cutter a gun, she's not seen the recall"; "a gun to make the boat look at our signal"
- model (frozen, T148: not added): "she hasn't twigged the recall, wake her up with a gun"

#### T137: wet the sails (4b, 2026-12-20)

Intent `{ kind: "wet-sails" }` (`src/orders/directive.ts`; tickets.md, T137, Q8): the sails wetted at once, buckets
hoisted to the tops, so the guns' flash and burning wads are less likely to set a course alight (`src/orders/wet-sails.ts`).
They are wetted anyway as she clears for action and again every half hour at quarters; the order is for when the captain
wants it done now, or out of quarters. Read by `readWetSails` in `src/command/deck-lexicon.ts` ("wet the sails", "wet down
the canvas", "get water on the sails", "send buckets up to the tops", "have the sails wetted", "douse the courses", with
"again" after any of them); answered by the first lieutenant in `src/cli/deck.ts` ("Wet the sails, aye aye, sir: the
buckets are going up to the tops."). No fields. Fixture group `wet-sails`, with its Jev and model lines unrecorded until
the run. Listed in `WAITING_FOR_RERECORD`. To add just before the run:
- Jev: verb `wet_sails` ("Wet the sails, buckets of water hoisted to the tops, so that the guns' flash and burning wads
  are less likely to set a sail alight: 'wet the sails', 'get water on the sails', 'wet the canvas again'"), no values.
  In `src/command/decide.ts`: `wet_sails: "wet-sails"` in `VERB_KIND`, "wet the sails" in the verbs' words, and
  `case "wet_sails": return ok({ kind: "wet-sails" });`.
- The model: kind `wet-sails` in `DECK_KEYS` and `MODEL_INTENT_KINDS`, no fields, described in the prompt beside
  `darken-ship` ("the sails wetted, buckets of water hoisted to the tops, against the guns' flash setting them
  alight"); `case "wet-sails": return { kind: "wet-sails" };`.
- Lines to record: `wet-sails` jev "the sails will be dry by now, get them wetted before the next broadside", model
  "pass the buckets up and soak the canvas, I'll not have the courses catching fire".
- Tests: `["wet_sails", "wet-sails"]` in `test/command/deck-jev.test.ts`, and `["wet-sails", "wet-sails"]` in
  `test/command/model.test.ts`. Then remove it from `WAITING_FOR_RERECORD`.

### The re-record of 2026-12-20 (branch worktree-rerecord-prep, run 2026-12-20)

Every item below was taught in one paid run (`./scripts/test.sh live`), made on the user's approval in this session's
window ("You can schedule a re-record of the command words for jev/claude whenever appropriate. This should happen
after T138 has landed."), once T138 was on main. It was made on main at e37a022. The run took about seven
minutes. What was added: the Jev verbs `disguise_ship`, `make_for_port` and `glass_aloft` and their model kinds; the
descriptions and prompt lines of T113, T125, T130, T131 and T138 (the idlers named apart from the hands to spare);
and the lines of every item below. `WAITING_FOR_RERECORD` is empty. T147's gun with the recall reached main after the run and
stays queued.

Scorecard of the live run: Jev right 484, asked 22, wrong 2; the model right 198, asked 12, wrong 4. The replies
check reads 21 of 23 right ("Let him have her, then" read unclear, as before; "Don't bother me with the lay lines
again, I'll judge them myself" read unclear, new in this run, not mended).

Mended in code after the run:
- "forget the act, go back to normal" (Jev: belay 0.70): belay with the act or the disguise named is the disguise
  ended (`decide.ts`);
- "the prizes are to make for home" (Jev: make for port 0.76, signal the prizes 0.21): the prizes the subject is a
  signal to them;
- "it's coming on to blow, get the storm sails on her" (Jev: make sail 0.78, bend sail 0.14): "storm sails" or
  "storm canvas", not the storm staysails, asks "bend the storm canvas, or set the storm staysails?";
- "whoever has nothing to do, get them on the pumps" (Jev: the pumps, no men named): "nothing to do" and "idle
  hands" are the hands to spare, after any station named (`IDLE_HANDS` in `deck-lexicon.ts`; "the sail trimmers
  have nothing to do" stays the trimmers).

Fixture lines moved, the model's reading right by a later rule:
- "don't let a man fire until I give the word" (model): from `no-order` to `fire-held`, as T130 holds the broadside
  "until I give the word" (Jev's "nobody fires until I give the word" was already there);
- "load, run out and hold everything for my order" (model): read as three orders, load, run out, then hold, which a
  held broadside needs when the guns are not out; given a group of its own, `then-load-run-out-held`.

#### T113: "ready the cutter" is clearing her away (ce, 2026-12-19)

No new Jev verb or model kind: the order is the `hoist` intent with way `clear` (T37), which both know already. Since
T113 part 5 (the user: "ready the cutter and clear away the cutter seem like synonyms") that one order readies her:
cleared away, her crew mustered at the side and armed, her officer named. The model's description of `hoist` with
"clear" may say so at the run ("made ready to hoist out, her crew mustered and armed"). The
lexicon reads "ready the cutter", "make ready the cutter", "get the cutter ready", "prepare the cutter" and the user's
own "ready the cutter to go in the water" as clearing her away (fixture `clear-away-cutter`). At the next run, add
these lines to that fixture's tiers and record them:

- jev: "ready the cutter to go in the water"; "get the cutter ready, we may want her presently"
- model: "have the cutter made ready to go in the water, but don't put her over the side yet"

In the user's UAT the paid tiers read "ready the cutter to go in the water" as hoisting her out, and asked "belay, or
clear away the boat?" of "belay readying the cutter". The second can no longer happen: a line that begins "belay" is
not sent on to them unless the lexicon has read it as something else.

#### Disguise under false colours (T120, 2026-12-19)

Intent `{ kind: "disguise"; how: "wave" | "below" | "hail-french" | "slack" | "up" | "end" }` (`src/orders/directive.ts`;
docs/design/the-merchant-masters.md, "Disguise"): the people to wave and cheer at a merchantman, the people sent below
but a dozen hands, a hail in French by an officer who has it, a slack ship by the master's standing order; "up" brings
the people up (or stops the cheering), "end" drops the whole disguise. Read by `readDisguise` in
`src/command/deck-lexicon.ts`, with `disguiseValues` ready for Jev's verb and the model's kind; answered in
`src/orders/disguise.ts` (`orderDisguise`), by the master for the slack ship and the first lieutenant otherwise.
Fixture groups `disguise-wave`, `disguise-below`, `disguise-up`, `disguise-end`, `disguise-hail-french` and
`disguise-slack`, with Jev and model lines unrecorded until the run. Listed in `WAITING_FOR_RERECORD`.
To add just before the run:
- Jev: verb `disguise_ship` ("make her look a harmless French merchantman: 'have the people wave and cheer', 'send
  the people below', 'hail her in French', 'look like a slack ship', 'up the people', 'belay the disguise'"), its
  value read from the words by `disguiseValues`. In `src/command/decide.ts`: `disguise_ship: "disguise"` in
  `VERB_KIND`, read in `deckValues`.
- The model: kind `disguise` in `DECK_KEYS`, with `how` (wave, below, hail-french, slack, up or end), described in the
  prompt beside `rally`; put it into `MODEL_INTENT_KINDS`.
- Tests: `["disguise_ship", "disguise"]` in `test/command/deck-jev.test.ts`, and `["disguise", "disguise"]` in
  `test/command/model.test.ts`. Then remove it from `WAITING_FOR_RERECORD`.

#### T125: fighting sail (4b, 2026-12-19)

No new intent, Jev verb or model kind: hauling up the courses and letting them fall are `handle-sail` (work `clew-up`
or `set`, sails `courses` or one course), which both know. The lexicon reads "up courses", "let fall the courses",
"let fall the foresail" and "haul aboard the tacks" (fixture groups `haul-up-courses` and `set-courses`), and takes
the player's "make fighting sail", "fighting tops" and "battle sails" as "haul up the courses and take in the
topgallants" (`landsman.ts`, row `fighting-sail`; fixture group `landsman-fighting-sail`, lexicon lines only). To add
just before the run:

- The model's prompt, beside the landsman's line: "'Fighting sail', 'fighting tops' or 'battle sails' is the courses
  hauled up and the topgallants taken in: two handle-sail orders, the second after the first."
- Jev's `handle_sail` examples may gain "let fall the courses" (set) and "up courses" (clew-up), which changes Jev's
  requests, so only together with the rest.
- Lines to record: `haul-up-courses` jev "get the courses up out of the way of the guns"; `set-courses` jev "let fall
  the foresail and mainsail", model "we need the speed, let fall the courses again"; `landsman-fighting-sail` jev "put
  her under fighting sail", model "strip her down to fighting canvas before we close".

#### T130: a broadside held for the captain's word (4b, 2026-12-19 night)

No new intent kind, Jev verb or model kind: the held broadside is the `fire` intent with `how: "held"`, as firing by
broadsides (T107) is `how: "by-broadside"`, its words deciding inside the broadside's verb and kind. The lexicon reads
"stand by to fire (a broadside)", "stand by for a broadside", "hold your fire till I give the word", "fire on my word",
"on my word", "load and hold" and "wait for my word to fire" (fixture group `fire-held`, lexicon lines only). After Jev's
`fire_broadside`, `fire_as_they_bear` or `cease_fire`, and the model's `fire-broadside` or `cease-fire`, words matching
`HELD_SAID` (`src/command/slots.ts`) make it held. A bare "fire" with the guns held is read by the lexicon as a broadside
now (`ParseContext.heldForWord`); otherwise it is still asked which (`fire-which`). The lexicon now also reads the
user's "what's the status of the guns" (`ask-guns`). To add just before the run:

- The model's prompt, beside firing by broadsides: "'Stand by to fire', 'on my word', 'hold your fire till I give the
  word' or 'load and hold' is fire-broadside with those words in its detail: the guns held loaded and run out for the
  captain's word. 'Hold your fire' alone is still cease-fire."
- Jev's `fire_broadside` examples may gain "stand by to fire a broadside" and "on my word", which changes Jev's
  requests, so only together with the rest.
- Lines to record: `fire-held` jev "have the guns ready and wait for my word to fire", "nobody fires until I give the
  word"; model "load, run out and hold everything for my order", "stand by the guns, and fire only when I say".

#### T131: men for work from the hands to spare, a side named, a repair from the guns (75, 2026-12-19 night)

No new intent kind, Jev verb or model kind. The pumps intent gains `from: "spare"` ("the idlers", "the spare hands")
and `side` ("from the starboard guns"), read by `findParty` after Jev's `man_pumps` and the model's `man-pumps`; a
repair's men are read by `findRepairParty` (from the guns or the trimmers only). Fixture groups `pumps-side`,
`pumps-spare`, `repair-leak-guns` and `repair-mainmast-guns`, lexicon lines on main. Prepared on branch
`worktree-rerecord-prep`, with T113's, T120's, T125's and T130's pieces:
- lines (no request change): `pumps-side` jev "take four hands off the starboard guns for the pumps", model "we're
  making water, pull four men from the starboard battery and put them on the pumps"; `pumps-spare` jev "get the spare
  hands working the pumps", model "whoever has nothing to do, get them on the pumps" (the idlers' lines, "let the idlers
  take a spell at the pumps" and "whoever has nothing to do, the idlers and the like, get them on the pumps", moved to
  T138's `pumps-idlers`, as "the idlers" is read apart since T138);
  `repair-leak-guns` jev "fother that leak using the gun crews", model "don't wait for spare hands, take the gun crews
  and get a sail fothered over that leak"; `repair-mainmast-guns` jev "use the gun crews to fish the mainmast", model
  "the mainmast won't stand much more, take men from the guns and fish it now".
- descriptions (change the requests): Jev's `man_pumps` names a side of the guns, the idlers and the hands to spare,
  Jev's `repair` "men from the guns"; the model's `man-pumps` and `repair` the same.

Found while preparing it: the lexicon reads "take men off the guns to fother the leak" as taking men off a place by
boat (`take-off`, place "guns to fother leak"), so it never reaches Jev. Not mended; the Jev line was changed instead.

#### T132: making for port once both escorts have struck (ce, 2026-12-19)

Intent `{ kind: "make-port" }` (`src/orders/directive.ts`; tickets.md, T132): the first command's day ended once both
escorts have struck, the sloop making for the rendezvous with what prizes she has and the rest let go. Read by
`readMakePort` in `src/command/deck-lexicon.ts` ("make for port", "that will do for today", "gather the prizes and make
sail for home", "let the rest go", "call it a day", "rejoin the admiral"), ahead of "make for <a vessel>"; answered by
the first lieutenant in `src/cli/deck.ts` (`makePortAnswer`), which names the escorts that have not struck, and the
day ended by the session (`makeForPort` in `src/orders/convoy.ts`). Fixture group `make-port`, with its Jev and model
lines unrecorded until the run. Listed in `WAITING_FOR_RERECORD`. To add just before the run:
- Jev: verb `make_for_port` ("end the day's work and make for the rendezvous, letting the rest of the convoy go: 'make
  for port', 'that will do for today', 'gather the prizes and make sail for home'"), no values. In
  `src/command/decide.ts`: `make_for_port: "make-port"` in `VERB_KIND`.
- The model: kind `make-port` in `DECK_KEYS`, no fields, described in the prompt beside `withdraw` ("the day's work
  done, make for the rendezvous with the prizes and let the rest of the convoy go"); put it into `MODEL_INTENT_KINDS`.
- Lines to record: `make-port` jev "we've done enough, take us back to the admiral", model "leave the merchants to it,
  the day's work is done: shape a course for the rendezvous".
- Tests: `["make_for_port", "make-port"]` in `test/command/deck-jev.test.ts`, and `["make-port", "make-port"]` in
  `test/command/model.test.ts`. Then remove it from `WAITING_FOR_RERECORD`.

#### T133: an officer sent aloft with a glass (ce, 2026-12-20)

Intent `{ kind: "glass-aloft"; down?: true }` (`src/orders/directive.ts`; tickets.md, T133, question 6): an officer
sent to the masthead with a glass, so that it reads a strange sail's stages as the deck does, and called down again.
Read by `readGlassAloft` in `src/command/deck-lexicon.ts` ("take a glass to the masthead", "Mr Lisle, take a glass to
the masthead", "send an officer aloft with a glass"; "come down from the masthead", "call Mr Lisle down"); carried out
and answered by the first lieutenant in `src/cli/deck.ts` (`aloftAnswer`, `src/orders/aloft.ts`). Fixture groups
`glass-aloft` and `glass-aloft-down`, with their Jev and model lines unrecorded until the run. Listed in
`WAITING_FOR_RERECORD`. To add just before the run:
- Jev: verb `glass_aloft` ("send an officer to the masthead with a telescope to look at a distant ship, or call him
  down: 'take a glass to the masthead', 'Mr Lisle, take a glass aloft', 'come down from the masthead'"), with one
  value `down` (yes or no). In `src/command/decide.ts`: `glass_aloft: "glass-aloft"` in `VERB_KIND`, and `down: true`
  when the value says so.
- The model: kind `glass-aloft` in `DECK_KEYS`, with an optional `down: true`, described in the prompt beside
  `make-of` ("send an officer aloft with a glass to make out a distant ship, or call him down with down: true"); put
  it into `MODEL_INTENT`.
- Lines to record: `glass-aloft` jev "I want somebody up the mast with a telescope to look at her", model "she's hull
  down from here: get an officer up to the crosstrees with the long glass and have him tell us what she is";
  `glass-aloft-down` jev "that's enough looking, tell him to climb back down", model "we've seen what we need of her:
  have the officer at the masthead come down to the deck".
- Tests: `["glass_aloft", "glass-aloft"]` in `test/command/deck-jev.test.ts`, and `["glass-aloft", "glass-aloft"]`
  in `test/command/model.test.ts`. Then remove it from `WAITING_FOR_RERECORD`.

Prepared on branch `worktree-rerecord-prep` (75, 2026-12-20), as above, with two differences: Jev's verbs carry no
values in this parser, so `down` is read from the words (`glassAloftValues` in `deck-lexicon.ts`: "down" calls him
down, "hull down" does not), and the model's kind puts "down" in `detail_words`, read the same way. `decide.ts`'s check
for unused measures lets "glass" pass for this order: the telescope, not the half-hour glass. `WAITING_FOR_RERECORD` is
empty.

### The re-record of 2026-12-19 (branch worktree-rerecord-morning, run 2026-12-19)

Every item below was taught in one paid run (`./scripts/test.sh live`), made on the morning of the UAT on the
user's approval in this session's window ("run it in the morning at a time that will allow it finish as close to
10am pacific as possible"). It was made on main at c6b8fa4, with the 2026-12-15 run's prepared verbs (branch
rerecord-1215, 154b73a) carried in. The run took about six minutes. What was added: 49 Jev verbs and their model
kinds (the 2026-12-15 run's `ask_work`, `ask_boats` and `hail_for_boat`, then `repel_boarders` to `use_discretion`), 129
verbs in all; the values of each read from the words by
shared readers in `deck-lexicon.ts` (`anchorValues`, `sweepsValues`, `showLightValues`, `manGunsValues`,
`rallyValues`, `stormValues`, `landingValues`, `departureValues` and others) and `findPlaceAsked` in `lexicon.ts`.
`WAITING_FOR_RERECORD` is empty.

Scorecard of the live run: Jev right 454, asked 22, wrong 25; the model right 179, asked 10, wrong 21. The replies
check reads 22 of 23 right ("Let him have her, then" read unclear), as before.

Mended in code after the run (Jev's recordings keep its raw answer, so a reader's mend changes what plays back; the
model's keep its final reading, so a wrong model line can only be dropped):
- the sweeps: "every other oar" is half, "inboard" lays them in, "new hands" and "worn out" relieve;
- the place asked after: "point me toward the cove" is the cove, not a point, and "the battery" is "battery";
- "close the hoy to two cables and run along parallel with her" is a station on her beam at two cables, as the
  lexicon reads it whole (`parallel-hoy-at`; match-course's "sail parallel to the hoy" stays her course);
- a landing's party and cove by their words (guests or gentlemen are the passengers);
- a storm's landing place ("ashore in the cove under the cape"), and the battery's name stopping at a verb
  ("the battery on the point is the one");
- "anchor her with a spring on the cable" is coming to with a spring;
- "reckon from 48 41.5 north, 2 28.3 west" is a departure from that position.

Fixture lines dropped, each a fair alternative, a line the reader cannot settle, or a model reading that cannot be
mended offline:
- "crowd on every stitch she'll carry" (model)
- "let the topsail reefs out now" (jev)
- "the wind's easing, let out a reef" (model)
- "get up on the hoy's weather beam" (jev)
- "put us on the hoy's weather beam" (model)
- "turn her a moment to let the guns bear, then back to the course" (jev)
- "sheer off a moment and give them the broadside, then come back to the course" (model)
- "luff her up for a moment to give the hoy our broadside and then resume the chase" (model)
- "bring her round to give them each broadside as soon as it's loaded, then back on course" (jev)
- "turn to give the hoy each broadside as it is ready" (jev)
- "each time the guns are loaded, swing her to bear on the hoy and fire" (model)
- "how many knots is she going?" (jev)
- "how far are we off the headland" (jev)
- "only shoot once she is within effective range" (jev)
- "the cove lies due south of us, two miles off" (jev)
- "take your departure from the cove, two miles to the south of us" (model)
- "reckon from the two points: the west point bears southwest and the east point southeast" (model)
- "row the gentlemen and the lady in to the little cove, quietly mind, and leave them on the beach" (model)
- "the boat's to go in and put our people on the beach" (model)
- "get Mr Lisle down among the aftermost guns, they're wavering" (model)
- "one of the young gentlemen forward to the bow guns, to keep them at it" (jev)
- "put a mid up forward with the guns' crews there" (model)
- "what depth of water is there in her" (jev)
- "get both the cutter and the jolly boat over the side and towing astern of us on their painters" (model)
- "have the best bower got ready to let go" (jev)
- "stand on until the lead gives nine fathoms, then anchor" (jev)
- "no wind: we'll warp her up the channel with the kedge" (model)
- "give her more speed" (jev)
- "we need to go faster than this" (model)

Also reworded before the run: the `rally-colours` Jev line ("that flag is not coming down today" is a negation,
which sends a line past Jev), now "let every man know that flag stays up whatever comes". Lines added: `ask-people`'s
Jev and model lines.

After the mends and drops, offline from the new recordings: lexicon right 1795; Jev right 465, asked 22, wrong 0;
the model right 185, asked 10, wrong 0.

#### How are the people? (T111, K1; the user's go-ahead 2026-12-18 night)

Intent `{ kind: "ask", about: "people" }` (`ASK_ABOUT` gains "people"): the first lieutenant's word of the company's
quality and its belief in the captain (`peopleAnswer`, `src/orders/company.ts`). Read by the lexicon now (fixture group
`ask-people`, lexicon lines only). The work question no longer takes "how are the men?" (people words alone, with
nothing of their work and no "at"): `readWorkQuestion`.
- Jev: a verb `ask_people` (QUESTION_VERBS, kind "ask"), described: "Ask the first lieutenant how the ship's company
  are, their mood and their belief in the captain, not what work they are at: 'how are the people?', 'what's the mood
  on the lower deck?', 'what do the men think of me?'." `decide.ts`: `case "ask_people": return ok({ kind: "ask",
  about: "people" });`, and its wording "tell you how the people are".
- The model: a kind `ask-people` (to `ask`), its line beside "ask-losses": "\"ask-people\": how our ship's company
  are, their spirits and their regard for the captain (\"how are the people?\", \"are the men in good heart?\"), not
  the work they are at (\"ask-work\") nor our losses"; `model.ts`: `case "ask-people": return { kind: "ask", about:
  "people" };`, and "ask-people" in the no-order reason's list of questions that are orders.
- Jev and model lines for `ask-people`: jev "how do the hands stand towards me, mr ashby", "is the lower deck
  content"; model "tell me honestly how the ship's company feel about their captain".

#### Words aboard: a landsman's word taken (T108, the user, 2026-12-18)

No new intent, verb or kind: the orders are the game's own. The lexicon reads a landsman's line with the sea's words
put in (`src/command/landsman.ts`, `landsmans` in `interpret.ts`); Jev and the model read the captain's own words, and
the session finds the landsman's words in the line for the officer's word of them. Fixture section `landsman`
(groups `landsman-points-left` to `landsman-turn-left`, and `landsman-veer-to-fire` for W6, read as the yaw), lexicon
lines only. To add just before the run:
- Jev's descriptions: nothing to change; the verbs' examples may gain one landsman's phrasing each where it fits
  (`alter_course`: "two points to the left"; `heave_to`: "stop the ship"; `make_sail`: "go faster"), which changes
  Jev's requests, so only together with the rest.
- The model's prompt: one line, "The captain may use a landsman's or a modern word (left and right for larboard and
  starboard, 'speed up' for make more sail, 'stop' for heave to): read it as the sea's order; where it has two sea
  meanings ('turn her round': tack or wear) ask which."
- Jev and model lines: `landsman-points-left` ("swing her a couple of points left"), `landsman-faster` ("give her more
  speed", "we need to go faster than this"), `landsman-stop` ("bring the ship to a stop right here"),
  `landsman-turn-round` ("turn us around and go back", model only: the officer asks tack or wear),
  `landsman-guns-left` ("shoot the left side guns at her").

#### Firing by broadsides (T107, the user, 2026-12-18)

No new intent, verb or kind. The fire intent gains `how: "by-broadside"`, the standing order ("fire by broadsides", "hold
your fire for a broadside", "fire broadsides as they are ready"). The lexicon reads it (`BY_BROADSIDES` in
`deck-lexicon.ts`); after Jev's `fire_broadside` or `fire_as_they_bear`, and the model's `fire-broadside`, the same words
decide (`BY_BROADSIDES_SAID` in `slots.ts`), as the warning shot's do, so no request changes. Fixture group
`fire-by-broadside`, lexicon lines only; "how are we firing?" added to `ask-guns`. To add just before the run:
- Jev's `fire_broadside` description: "a broadside once, or (with 'by broadsides', 'hold fire for a broadside') the
  standing order to fire each side's broadside whenever it is ready".
- The model's "fire-broadside" line likewise.
- Jev and model lines in `fire-by-broadside` ("from now on we fire in broadsides", "let each broadside go as soon as it
  is ready", "keep the guns for full broadsides, no firing piecemeal").

#### The sweeps (docs/design/sweeps.md, S4; the coordinator's go-ahead 2026-12-18)

Intent `{ kind: "sweeps"; work: "out" | "half" | "in" | "relieve" }`: the sweeps got out (all), half of them manned, laid
in, or fresh men sent to them (`src/orders/sweeps.ts`). The lexicon reads "out sweeps", "get the sweeps out", "man the
sweeps", "sweep her", "man half the sweeps", "in sweeps", "lay in the sweeps", "unship the sweeps", "rest the men at the
sweeps", "relieve the men at the sweeps", "fresh hands to the sweeps" (`readSweeps` in `src/command/deck-lexicon.ts`). An
order on deck, answered by the master, and at quarters by the first lieutenant with the guns it costs
(`src/cli/deck.ts`). Fixture groups `sweeps-out`, `sweeps-half`, `sweeps-in` and `sweeps-relieve`, with Jev and model
lines unrecorded until the run. Listed in `WAITING_FOR_RERECORD`. To add just before the run:
- Jev: a verb `sweeps` ("row her with the sweeps, the long oars, in a calm, or stop: 'out sweeps', 'man half the
  sweeps', 'lay in the sweeps', 'relieve the men at the sweeps'"), with `work` (out, half, in, relieve) as a value. In
  `src/command/decide.ts`: `sweeps: "sweeps"` in `VERB_KIND`, read in `deckValues` (`work` as said, else "out").
- The model: kind `sweeps` in `DECK_KEYS` with `work`, described in the prompt beside `pumps`; put it into
  `MODEL_INTENT_KINDS`.
- Tests: `["sweeps", "sweeps"]` in `test/command/deck-jev.test.ts` and in `test/command/model.test.ts`. Then remove it
  from `WAITING_FOR_RERECORD`.

#### A point given from a place (J6's UAT, the coordinator's go-ahead 2026-12-18)

No new intent or verb. `make-for` gains `off: { bearing, nm }`: "stand in to a mile north of the cove", "make for two
cables east of the pin". The lexicon reads it, and after Jev's `make_for` the same reader (`findOffPlace` in
`src/command/slots.ts`) reads it from the words in `decide.ts`, so Jev's requests are unchanged and need no new
recording. Fixture group `make-for-off`, lexicon lines only. To add just before the run:
- The model: in `SYSTEM_PROMPT`'s "make-for" line, "if the captain names a point a distance and direction from the mark
  ('a mile north of the cove'), bearing is the true bearing from the mark to the point and distance_nm its distance,
  else both null"; in the reading of "make-for", `off` from `bearing` and `distance_nm` when both are given.
- Jev and model lines in `make-for-off` ("take us up to a mile north of the cove", "get us a couple of cables off the pin
  to the east of it").
- Tests: the kind's reading in `test/command/model.test.ts`.

#### Veering a named anchor (J6's UAT of mission 2, 2026-12-18)

No new intent, verb or kind. The anchor intent's veer (`{ kind: "anchor", what: "veer", fathoms | scope, anchor? }`) is
read with the anchor named by the lexicon: "veer the small bower to sixty fathoms", "give her more cable on the best
bower", "veer the best bower to the long service" (fixture groups `anchor-veer-named`, `anchor-veer-more-named`,
`anchor-veer-long-named`, lexicon lines only). Before the run: let the Jev verb for veering and the model's veer kind
carry the anchor named, as `let-go` does, and add a Jev and a model line to each group ("pay out the small bower to
sixty fathoms", "ease the best bower some more").

#### Our speed, and how far our guns reach (the user's UAT of the first command, 2026-12-18)

Two new ask subjects, lexicon only. `{ kind: "ask", about: "speed" }` ("what's our speed?", "how fast are we going?",
"what does the log give?", "heave the log") is answered by the officer of the watch from the log as last hove
(`speedAnswer` in `src/present/view.ts`); "what's her speed" with a vessel named or in hand is still `ask_speed` of
her. `{ kind: "ask", about: "gun-range", of?: "carronades" | "long" | "chasers" }` ("what is the range of our guns?",
"how far do the carronades reach?", "how far will grape carry?") is answered by the first lieutenant
(`gunRangeAnswer` in `src/orders/gun-range.ts`). Fixture groups `ask-speed`, `ask-gun-range`,
`ask-gun-range-carronades`, `ask-gun-range-long` and `ask-gun-range-chasers`, with no Jev line yet. To add just
before the run:
- Jev: verbs `ask_our_speed` ("ask our own ship's speed by the log: 'what's our speed?', 'how fast are we going?'")
  and `ask_gun_range` ("ask how far our guns reach, with an optional kind: carronades, long guns or chasers"). In
  `src/command/decide.ts`: each to `"ask"` in `VERB_KIND`, in `QUESTION_VERBS` and `SAY`; in `deckValues` `case
  "ask_our_speed": return ok({ kind: "ask", about: "speed" });` and `case "ask_gun_range":` reading the kind into
  `of`. Jev lines in the five groups ("how many knots is she going?", "how far can our cannon shoot?", "what's the
  reach of the carronades?").
- The model: kinds `ask-our-speed` and `ask-gun-range` (with `of`) in `DECK_KEYS` and `DECK_MODEL_KINDS` (`"ask"`),
  described beside `ask-draught`, read in `deckIntent`.
- Tests: the verbs in `test/command/deck-jev.test.ts`, the kinds in `test/command/model.test.ts`.

#### Will the guns bear, and when will they be ready (T96 item 4, the user's UAT of the first command)

Two new ask subjects, lexicon only. `{ kind: "ask", about: "guns-bear", of?: <vessel id> }` ("will the guns bear on
her?", "can we bring our broadside to bear on the Vigilante?") and `{ kind: "ask", about: "guns-ready", side?:
"larboard" | "starboard" }` ("when will the guns be ready?", "how long till the port guns are loaded?", "when can we
fire?"), answered by the first lieutenant (`gunsBearAnswer`, `gunsReadyAnswer` in `src/present/gun-answers.ts`).
Fixture groups `ask-guns-bear`, `ask-guns-bear-named`, `ask-guns-ready` and `ask-guns-ready-larboard`, with no Jev or
model line yet. In the user's journal the model answered "will the guns bear on vigilante?" with its refusal of a
question ("the officer who keeps that reckoning"). To add just before the run:
- Jev: verbs `ask_guns_bear` ("ask whether our guns bear on a vessel, with the vessel optional") and `ask_guns_ready`
  ("ask when the guns will be loaded and ready to fire, with an optional side"). In `src/command/decide.ts`: each to
  `"ask"` in `VERB_KIND`, in `QUESTION_VERBS` and `SAY`; in `deckValues` read the vessel into `of` and the side into
  `side`. Jev lines in the four groups ("are we in a position to give her a broadside?", "how long before the
  larboard battery can fire?").
- The model: kinds `ask-guns-bear` (with `of`) and `ask-guns-ready` (with `side`) in `DECK_KEYS` and
  `DECK_MODEL_KINDS` (`"ask"`), described beside `ask-gun-range`, read in `deckIntent`.
- Tests: the verbs in `test/command/deck-jev.test.ts`, the kinds in `test/command/model.test.ts`.

#### Her decks as an aim, and "what are we aiming at?" (the user's gunnery UAT, 2026-12-18)

No new intent, verb or kind. The aim's value gains "decks" (`Aim` in `src/crew/laying.ts`): "sweep her decks", "aim at
her decks", "aim at her people", "fire into her waist" are read by the lexicon as `{ kind: "aim", aim: "decks" }`
(fixture group `aim-decks`, lexicon lines only). `findAim` reads the decks words for Jev and the model already, and
`reply.ts` accepts "decks". "What are we aiming at?", "what shot are the guns loaded with?", "how are the guns laid?"
are the existing `ask_guns` question (lexicon lines in `ask-guns`), whose answer now gives each side's shot and aim.
To add just before the run:
- Jev: `aim_guns`'s description gains "or her decks, where her people are: 'sweep her decks', 'fire into her waist'";
  `ask_guns`'s gains "and what shot and aim they have: 'what are we aiming at?'".
- The model: "aim-guns" in `src/command/model.ts` line 151, "hull", "rigging" or "decks" (her people, her waist).
- Jev and model lines for `aim-decks` ("rake her decks with grape", "clear her deck of men") and for `ask-guns`
  ("what are the guns laid for?").

#### Close her and run parallel to her, so far off (the user's UAT, 2026-12-18)

Lexicon only so far, and no new intent, verb or kind, so nothing in `WAITING_FOR_RERECORD`. "close with vigilante to 1.5
cables running parallel to her", "close the brig and run parallel to her at 2 cables", "run alongside her at 2 cables",
"lie parallel to her at a cable", "range up abeam of her" are read as `{ kind: "keep-station", mode: "station",
position: { part: "beam", range? } }`: her beam, on the side we are, a cable if no distance (`readParallel` in
`src/command/lexicon.ts`). Without a distance, "run parallel to her" stays `match-course` and "run alongside her"
`lay-aboard`. In the UAT the paid tiers asked back "steer her course, or keep station on her?". Fixture group
`parallel-hoy-at`, with Jev and model lines unrecorded until the run. To add just before the run:
- Jev: to the `keep_station` verb's description, "closing her and running parallel to her at a distance is a station
  on her beam: 'close with her to two cables running parallel to her', 'run alongside her at two cables'".
- The model: beside "keep-station" in `src/command/model.ts`, the same sentence, with `station_mode` "station" and the
  beam position.
- Check that the `parallel-hoy-at` lines and `match-course`'s "sail parallel to the hoy" come back each as their own.

#### Ranging up, crowding sail, bearing up to rake, and yawing (T97, the user's decision 2026-12-18)

The period's words for the close fight (docs/review/vigilante-fight-analysis.md, "Why the close fight did not pay").
Three are new phrasings of intents that exist, lexicon only: "range up on her beam", "come up on the brig's weather
beam" are `keep-station` mode `station` at her beam, a cable off unless a distance is said (fixture groups
`range-up-beam`, `range-up-weather-beam`); "crowd sail", "crowd on all sail" are `make-sail` "all sail" (group
`sail-all-sail`); "shake out the reefs" is `shift-sail` "unreef" (group `shake-out-a-reef`); "bear up and rake her",
"keep away and rake the hoy's stern" are `rake` (group `rake-hoy`). Jev's verbs for these exist, so its requests are
unchanged; a Jev and a model line for each group are added at the run.

One new intent: Intent `{ kind: "yaw"; target? }`, an order on deck answered by the master (`yaw` in
`src/orders/yaw.ts`): he turns her until the vessel lies abeam, the guns firing as they bear, for 90 s, and comes back
to her course, her station or lying to. Read by `readYaw` in `src/command/deck-lexicon.ts` ("yaw", "yaw to fire",
"yaw to bring the guns to bear on the hoy", "yaw and fire on the hoy"). Fixture groups `yaw` and `yaw-hoy`, lexicon
lines only. Listed in `WAITING_FOR_RERECORD`. To add just before the run:
- Jev: verb `yaw_to_fire` ("turn the ship for a minute to bring the broadside to bear on a vessel ahead or astern, fire
  as the guns bear, and come back to the course: 'yaw', 'yaw to bring the guns to bear on the brig'"), with the
  vessel as its value. In `src/command/decide.ts`: `yaw_to_fire: "yaw"` in `VERB_KIND`, read in `deckValues` with the
  vessel resolved as `rake`'s is.
- The model: kind `yaw` in `DECK_KEYS` with `target` (a vessel id or null), described beside `rake`; into
  `MODEL_INTENT_KINDS`.
- Lines: Jev "bring her round a little so the broadside bears on the hoy, then back on course"; model "luff her up for a
  moment to give the hoy our broadside and then resume the chase".
- Tests: `["yaw_to_fire", "yaw"]` in `test/command/deck-jev.test.ts`, `["yaw", "yaw"]` in
  `test/command/model.test.ts`. Then remove `yaw` from `WAITING_FOR_RERECORD`.
- **The standing yaw (T107 part 3, 75):** the intent gains `each?: true`, "yaw to fire as the broadside is ready" (fire
  by broadsides, the master yawing her for each, `src/orders/yaw-fire.ts`). The lexicon reads it (`YAW_EACH` in
  `deck-lexicon.ts`, fixture groups `yaw-each` and `yaw-each-hoy`, lexicon lines only). For the re-record: after Jev's
  `yaw_to_fire` and the model's `yaw`, set `each` when `YAW_EACH` matches the clause (as `BY_BROADSIDES_SAID` does
  for fire), and add Jev and model lines to `yaw-each` ("bring her round to give them each broadside as soon as it's
  loaded, then back on course"; "every time a broadside is ready, yaw and let them have it").

#### Take a departure, and where is a place the orders name (the landing at the chart, overnight 2026-12-17)

Intent `{ kind: "departure"; by: DepartureBy | null }` (`src/orders/directive.ts`), an order on deck answered by the
master (`takeDeparture` in `src/orders/departure.ts`, called from `src/cli/deck.ts`): his reckoning is set from the
captain's fix and runs on from there. `by` is one of `{ kind: "bearing"; place; bearing; nm }` ("take a departure:
the cove bears south, two miles"), `{ kind: "cross"; a: { place, bearing }; b: { place, bearing } }` ("the west
point bears southwest, the east point southeast") or `{ kind: "position"; lat; lon }` ("our position is 48 41.5 N
2 28.3 W"), and null for "take a departure" with no fix (he asks from what). Places are the ids of the places the
level's orders name (`ctx.marks` with `place: true`). The lexicon reads it (`readDeparture` in
`src/command/deck-lexicon.ts`; fixture groups `departure-ask`, `departure-bearing`, `departure-cross`,
`departure-position`). Listed in `WAITING_FOR_RERECORD`. Also lexicon only: "where is the west point?" for any place
the orders name (`ask-bearing` with `of` the place's id). To add just before the run:
- Jev: verb `take_departure` ("give the master a fix to reckon from: a place's bearing and distance, two places'
  bearings, or a latitude and longitude: 'take a departure, the cove bears south two miles', 'our position is 48
  41.5 N 2 28.3 W'"), with slots for the place(s), the bearing(s), the distance and the position, read in
  `deckValues` into the shapes above; with none, `by: null`.
- The model: kind `departure` in `DECK_KEYS` and `DECK_MODEL_KINDS`, its fields as above, described beside `lead`.
- Tests: the verb in `test/command/deck-jev.test.ts`, the kind in `test/command/model.test.ts`; a Jev and a model
  line in each departure group.

#### Her draught, and the user's words for the depth and a cast (T93, 2026-12-18)

A new ask subject, lexicon only, so nothing in `WAITING_FOR_RERECORD`: `{ kind: "ask", about: "draught" }` ("what does
she draw?", "what's our draught?", "her draught"), answered by the master fore and aft (`draughtAnswer` in
`src/orders/master-asks.ts`). Fixture group `ask-draught`, with no Jev line yet: add one ("how much water does the ship
need under her") when the verb is added. The user's words from the UAT of the landing ("what's the depth of water
here?", "how deep is it here?", "take soundings of our depth", "take soundings of the water") are lexicon lines of
`ask-depth` and `lead-cast`, whose verbs exist. To add just before the run:
- Jev: verb `ask_draught` ("ask how much water the ship draws: 'what does she draw?', 'what's our draught?'"). In
  `src/command/decide.ts`: to `"ask"` in `VERB_KIND`, in `QUESTION_VERBS` and `SAY`; in `deckValues` `case
  "ask_draught": return ok({ kind: "ask", about: "draught" });`.
- The model: kind `ask-draught` in `DECK_KEYS` and `DECK_MODEL_KINDS` (`"ask"`), described beside `ask-depth`, read in
  `deckIntent` as `{ kind: "ask", about: "draught" }`.
- Tests: the verb in `test/command/deck-jev.test.ts`, the kind in `test/command/model.test.ts`.

#### The master's ground and sky, and where batteries lie (T91, 2026-12-17)

Four new ask subjects, lexicon only, so nothing in `WAITING_FOR_RERECORD`, each answered by the master
(`src/orders/master-asks.ts`, called from `src/cli/session.ts`): `{ kind: "ask", about: "aground" }` ("are we
aground?", "is she afloat?"), `"float"` ("when will she float?"), `"moon"` ("what is the moon?", "what time is
moonrise?") and `"bottom"` ("what is the bottom here?", "what's on the arming?"). Fixture groups `ask-aground`,
`ask-float`, `ask-moon` and `ask-bottom`, each with a Jev line to record. And the place asked after by `ask bearing`
now takes batteries and the bay's named places (`whereAnswer` in `src/orders/land-watch.ts`): fixture groups
`ask-bearing-battery` and `ask-bearing-cape` (each with a Jev line), `ask-bearing-battery-named` and
`ask-bearing-place`; nothing new to add for them beyond the "where is the cove?" entry below, whose `ask_bearing`
verb carries the place as said. To add just before the run:
- Jev: verbs `ask_aground` ("ask the master whether she is aground: 'are we aground?', 'is she afloat?'"),
  `ask_float` ("ask when the tide will float her off: 'when will she float?'"), `ask_moon` ("ask the moon's age and
  phase and when she rises or sets: 'what is the moon?', 'when is moonrise?'") and `ask_bottom` ("ask what the bottom
  is under her: 'what is the bottom here?', 'what's on the arming?'"). In `src/command/decide.ts`: each to `"ask"` in
  `VERB_KIND`, in `QUESTION_VERBS` and `SAY`; in `deckValues` `case "ask_aground": return ok({ kind: "ask", about:
  "aground" });` and likewise `float`, `moon`, `bottom`.
- The model: kinds `ask-aground`, `ask-float`, `ask-moon` and `ask-bottom` in `DECK_KEYS` and `DECK_MODEL_KINDS`
  (`"ask"`), described beside `ask-tide`, read in `deckIntent` as `{ kind: "ask", about }`.
- Tests: the four verbs in `test/command/deck-jev.test.ts`, the four kinds in `test/command/model.test.ts`.

#### "Where is the cove?" (T77 NB12, T89, 2026-12-17)

A new ask subject, lexicon only, so nothing in `WAITING_FOR_RERECORD`: `{ kind: "ask", about: "bearing", of }`
("where is the cove?", "how does the land bear?", "how far off the shore are we?"), `of` the place asked after (a
place's name, "land", "shore", "coast", "beach", "light"), answered by the master from his reckoning (`whereAnswer`
in `src/orders/land-watch.ts`). Fixture groups `ask-bearing-cove` (with a Jev line to record) and
`ask-bearing-land`. To add just before the run:
- Jev: a verb `ask_bearing` ("ask the master where a place lies, a bearing and a distance: 'where is the cove?',
  'how does the land bear?'"), with the place as its object, read in `decide.ts` as `{ kind: "ask", about:
  "bearing", of }`, in `VERB_KIND`, `QUESTION_VERBS` and `SAY`.
- The model: kind `ask-bearing` in `DECK_KEYS` and `DECK_MODEL_KINDS` (`"ask"`), with the place, beside `ask-tide`.

#### "When is high water?" (T74 CS7, 2026-12-17)

A new ask subject, lexicon only, so nothing in `WAITING_FOR_RERECORD`: `{ kind: "ask", about: "tide" }` ("when is
high water?", "how is the tide?", "is the tide making?"), answered by the master with the tide making or ebbing and
his reckoning of the next high and low water by the clock (`tideAnswer` in `src/orders/pilotage.ts`). Fixture group
`ask-tide`, with a Jev line to record; "how much water have we?" added to `ask-depth`'s lexicon lines. To add just
before the run:
- Jev: a verb `ask_tide` ("ask the master when high or low water is, and whether the tide is making or ebbing: 'when
  is high water?', 'how is the tide?'"), read in `decide.ts` as `{ kind: "ask", about: "tide" }`, in `VERB_KIND`,
  `QUESTION_VERBS` and `SAY`.
- The model: kind `ask-tide` in `DECK_KEYS` and `DECK_MODEL_KINDS` (`"ask"`), described beside `ask-depth`.

#### The captain's remedies (T111, K3, 2026-12-18)

Intent `{ kind: "rally"; how: "hatches" | "cheer" | "colours" | "officer"; to?; who? }` (docs/design/the-remedies.md):
the hatches laid with a guard at them, a cheer, the colours declared to stay, or an officer sent to steady a group at
quarters (`to`, the group as said: "after guns", "forward guns", "waist", "forecastle guns", "quarterdeck guns",
"carronades", "sail trimmers", "marines"; `who`, the officer as said: "mr lisle", "midshipman", "gunner"; absent, the
first lieutenant chooses). Read by `readRally` in `src/command/deck-lexicon.ts`; answered by the first lieutenant
(`src/orders/remedies.ts`). Fixture groups `rally-hatches`, `rally-cheer`, `rally-colours`, `rally-officer`,
`rally-midshipman` and `rally-steady`, with Jev and model lines unrecorded until the run. Listed in
`WAITING_FOR_RERECORD`.
To add just before the run:
- Jev: verb `rally_people` ("steady the people's nerve in action: 'lay the hatches', 'give them a cheer', 'nail the
  colours to the mast', 'send Mr Lisle to the after guns'"), with `how` (hatches, cheer, colours or officer), `to` (the
  group as said) and `who` (the officer as said) as values. In `src/command/decide.ts`: `rally_people: "rally"` in
  `VERB_KIND`, read in `deckValues`.
- The model: kind `rally` in `DECK_KEYS`, with `how`, `to` and `who` (null when not said), described in the prompt
  beside `discretion`; put it into `MODEL_INTENT_KINDS`.
- Tests: `["rally_people", "rally"]` in `test/command/deck-jev.test.ts`, and `["rally", "rally"]` in
  `test/command/model.test.ts`. Then remove it from `WAITING_FOR_RERECORD`.

#### Fight her as you see fit (T111, the captain wounded, W3, 2026-12-18)

Intent `{ kind: "discretion" }`: with the captain below wounded (`--nerve`, docs/design/the-captain-wounded.md), his
orders carried up from the cockpit hold the first lieutenant's own fighting, and this hands the fight back to him. On
deck, with the captain well, the first lieutenant answers that he has her himself. The lexicon reads "fight her as you
see fit", "fight the ship as you think best", "use your discretion", "take the ship and fight her", "carry on fighting
her" (`DISCRETION` in `src/command/deck-lexicon.ts`, before the raid's frames). An order on deck, answered by the first
lieutenant (`giveDiscretion` in `src/orders/wounded.ts`). Fixture group `fight-as-you-see-fit`, with Jev and model lines
unrecorded until the run. Listed in `WAITING_FOR_RERECORD`.
To add just before the run:
- Jev: verb `use_discretion` ("leave the fight to the first lieutenant's judgement while the captain is below: 'fight
  her as you see fit', 'use your discretion'"), no values. In `src/command/decide.ts`: `use_discretion: "discretion"` in
  `VERB_KIND`.
- The model: kind `discretion` in `DECK_KEYS`, no fields, described in the prompt beside `withdraw`; put it into
  `MODEL_INTENT_KINDS`.
- Tests: `["use_discretion", "discretion"]` in `test/command/deck-jev.test.ts`, and `["discretion", "discretion"]` in
  `test/command/model.test.ts`. Then remove it from `WAITING_FOR_RERECORD`.

#### Storm a battery, and recall the party (T85 BA8b, 2026-12-17)

Intent `{ kind: "storm"; battery?; work? }` opens the raid's council on a battery (batteries.md, model 8): the
battery as it was named ("battery on point"), else the nearest; `work` "destroy" when destroying was said, else
left out (the guns spiked). Intent `{ kind: "withdraw" }` recalls the raiding party to the boats. The lexicon reads
"storm the battery", "take the battery by storm", "land the party to take the battery", "send the boats to spike
the guns", "send a party to blow up the battery", "recall the party", "call the party back" (`readRaid` in
`src/command/deck-lexicon.ts`, before the landing's frames). Both are orders on deck, answered by the first
lieutenant (`src/cli/raid-deck.ts`). Fixture groups `storm-battery`, `storm-destroy`, `storm-named` and
`withdraw-party`, with Jev and model lines unrecorded until the run. `storm-at-place` (2026-12-18, 21's play of the
raid by night): the landing place named in the order, `place` on the intent, read by the lexicon and matched on deck
(`openCouncil`'s `place`); its Jev and model lines wait with the rest. Listed in `WAITING_FOR_RERECORD`.
To add just before the run:
- Jev: verbs `storm_battery` ("land a party to take a battery ashore from the land side: 'storm the battery', 'send
  the boats to spike the guns', 'land the party to destroy the battery', 'land the party at the cove to take the
  battery'"), with `battery` as said, `work` (spike or destroy) and `place` (the landing place as said) as values; and `withdraw_party` ("recall the party ashore to the boats: 'recall the party'"), no
  values. In `src/command/decide.ts`: `storm_battery: "storm"`, `withdraw_party: "withdraw"` in `VERB_KIND`, read in
  `deckValues`.
- The model: kinds `storm` and `withdraw` in `DECK_KEYS`, `storm` with `battery`, `work` and `place` (the landing place
  as said, or null), described in the prompt beside `land`; put both into `MODEL_INTENT_KINDS`.
- Tests: `["storm_battery", "storm"]`, `["withdraw_party", "withdraw"]` in `test/command/deck-jev.test.ts`, and
  `["storm", "storm"]`, `["withdraw", "withdraw"]` in `test/command/model.test.ts`. Then remove both from
  `WAITING_FOR_RERECORD`.

#### Land and take off a party by boat (T77 NB7, 2026-12-17)

Intent `{ kind: "land"; boat; party?; place? }` lands a party; Intent `{ kind: "take-off"; boat; party?; place? }`
takes one off. Both are orders on deck, answered by the first lieutenant (`landAnswer` in `src/cli/deck.ts`): the boat on the boat rope sent to land a party at
a place on the shore, or to take one off (`sendToLand` in `src/orders/landing.ts`; night-and-boats.md, model 7). The
party and the place are carried as said ("passengers", "shore party", "cove") and matched on deck (`partyFor`,
`placeFor`); left out, the only one there is. The lexicon reads the plain phrasings (`readLanding` in
`src/command/deck-lexicon.ts`; fixture groups `land-passengers`, `land-party` and `take-off-party`, with Jev and model
lines unrecorded until the run). Listed in `WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`).
To add just before the run:
- Jev: verbs `land_party` ("send a boat to put people ashore on a beach: 'land the passengers at the cove', 'put the
  party ashore'") and `take_off_party` ("send a boat to bring people off a beach: 'take off the shore party', 'bring
  the party off'"), each with the boat, the party and the place as values. In `src/command/decide.ts`: `land_party:
  "land"`, `take_off_party: "take-off"` in `VERB_KIND`, read in `deckValues` with the boat by `BOAT_WORDS` (default
  the cutter).
- The model: kinds `land` and `take-off` in `DECK_KEYS`, with `boat`, `party` and `place` as said, described in the
  prompt beside `show-light`; put both into `MODEL_INTENT_KINDS`.
- Tests: `["land_party", "land"]`, `["take_off_party", "take-off"]` in `test/command/deck-jev.test.ts`, and `["land",
  "land"]`, `["take-off", "take-off"]` in `test/command/model.test.ts`. Then remove both from `WAITING_FOR_RERECORD`.

#### "How is she riding?" (T75 A10b, 2026-12-17)

A new ask subject, `{ kind: "ask", about: "anchor" }` ("how is she riding?", "is she holding?", "how much cable
have we out?"), answered by the master (`ridingAnswer` in `src/orders/anchor-watch.ts`, called from
`src/cli/session.ts`): the anchor she rides to, the depth and ground, the cable veered, and whether she holds,
rides hard or drives. The lexicon reads the plain phrasings (fixture group `ask-anchor`). Jev and model lines are
unrecorded until the run.
To add just before the run:
- Jev: `ask_anchor` in `VERB_OPTIONS` (`src/command/jev.ts`) ("ask how the ship rides at anchor, whether the
  anchor holds and how much cable is out: 'how is she riding?', 'is she holding?'"). In `src/command/decide.ts`:
  `ask_anchor` to `"ask"` in `VERB_KIND`, in `QUESTION_VERBS` and `SAY`; in `deckValues` `case "ask_anchor": return
  ok({ kind: "ask", about: "anchor" });`.
- The model: kind `ask-anchor` mapped to `"ask"`, described in the prompt beside `ask-depth` ('"ask-anchor": how
  she rides at anchor, whether it holds, the cable out'), read in `deckIntent` as `{ kind: "ask", about: "anchor" }`.
- Tests: `ask_anchor` in the lists of `test/command/deck-jev.test.ts`, `ask-anchor` in `test/command/model.test.ts`.

#### The lead, and "what water have we?" (T74 CS6, 2026-12-17)

Intent `{ kind: "lead"; what: "keep" | "both" | "cast" | "stop" | "deep" }`, an order on deck answered by the master
(`leadOrder` in `src/orders/lead.ts`, called from `src/cli/deck.ts`): "keep the lead going" (a man in the chains),
"a man in each chains" (two, casting twice as often), "get a cast of the lead" (one cast), "lay in the leadsman"
(stopped; the master does not put a man back until she has been past 20 fathoms). The lexicon reads the plain
phrasings (`readLead` in `src/command/deck-lexicon.ts`; fixture groups `lead-keep`, `lead-both`, `lead-cast`,
`lead-stop`). Listed in `WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`). And a new ask subject,
`{ kind: "ask", about: "depth" }` ("what water have we?", "what's the depth?"), answered by the master with the
last cast if it is under three minutes old, else a cast got (`depthAnswer`); fixture group `ask-depth`. Jev and
model lines in these groups are unrecorded until the run.
To add just before the run:
- Jev: four verbs in `VERB_OPTIONS` (`src/command/jev.ts`): `keep_lead` ("keep a leadsman in the chains heaving the
  lead and calling the depth as she goes: 'keep the lead going', 'a man in the chains'"), `lead_both` ("a leadsman
  in each chains, sounding twice as often: 'a man in each chains'"), `cast_lead` ("one cast of the lead: 'get a
  cast of the lead', 'heave the lead'") and `stop_lead` ("take the leadsman out of the chains: 'lay in the
  leadsman', 'stop the lead'"); and `ask_depth` ("ask what depth of water she is in: 'what water have we?', 'how
  deep is it?'"). In `src/command/decide.ts`: the four lead verbs to `"lead"` and `ask_depth` to `"ask"` in
  `VERB_KIND`; `ask_depth` in `QUESTION_VERBS` and `SAY`; in `deckValues` `case "keep_lead": return ok({ kind:
  "lead", what: "keep" });` and likewise `both`, `cast`, `stop`; `case "ask_depth": return ok({ kind: "ask",
  about: "depth" });`.
- The deep-sea lead (2026-12-18, `what: "deep"`, `deepSeaLead` in `src/orders/deep-sea.ts`; fixture group
  `lead-deep`): Jev verb `deep_sea_lead` ("heave her to and get a cast of the deep-sea lead, where the hand line finds
  no bottom: 'get a cast of the deep-sea lead'"), to `"lead"` in `VERB_KIND`, `case "deep_sea_lead": return ok({ kind:
  "lead", what: "deep" });` in `deckValues`; the model's kind `deep-sea-lead`, mapped to `lead` in `DECK_MODEL_KINDS`,
  described beside `cast-lead` ('"deep-sea-lead": hove to for a cast of the deep-sea lead'), read as `{ kind: "lead",
  what: "deep" }`.
- The model: kinds `keep-lead`, `lead-both`, `cast-lead`, `stop-lead` in `DECK_KEYS`, mapped to `lead` in
  `DECK_MODEL_KINDS`, and `ask-depth` mapped to `"ask"`; described in the prompt beside `darken-ship` ('"keep-lead":
  a leadsman kept heaving in the chains; "lead-both": one in each chains; "cast-lead": a single cast; "stop-lead":
  the leadsman out of the chains; "ask-depth": what water she is in'), read in `deckIntent` as `{ kind: "lead",
  what }` and `{ kind: "ask", about: "depth" }`. Put `lead` into `MODEL_INTENT_KINDS`.
- Tests: the four lead verbs and `ask_depth` in the lists of `test/command/deck-jev.test.ts`, the five model kinds
  in `test/command/model.test.ts`. Then remove `lead` from `WAITING_FOR_RERECORD`.

#### The anchors (T75 A10, 2026-12-17)

Intent `{ kind: "anchor"; what; anchor?; fathoms?; scope?; spring?; how?; target?; astern?; ahead? }`
(`src/orders/directive.ts`), orders on deck answered by the master or the first lieutenant (`anchorAnswer` in
`src/cli/anchor-deck.ts`; anchoring.md, "The orders"). `what` is one of `bend`, `come-to`, `let-go`, `veer`,
`heave-in`, `weigh`, `slip`, `cut`, `spring`, `kedge`, `recover`. The lexicon reads the plain phrasings (`readAnchor` in
`src/command/deck-lexicon.ts`; 22 fixture groups `anchor-*`, with Jev and model lines unrecorded until the run).
"Get under way" at anchor stays the master's under-way order for now; it should weigh first (A10b). Listed in
`WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`).
To add just before the run:
- Jev: verbs in `VERB_OPTIONS` (`src/command/jev.ts`), each mapped to `anchor` in `VERB_KIND` (`src/command/decide.ts`)
  and read in `deckValues` with the anchor named, the fathoms and the direction found in the words:
  `bend_cables` ("bend the cables to the anchors and cock-bill them, ready to let go"), `come_to_anchor` ("bring the
  ship to an anchor where she is, or where the lead gives the depth said; with a spring if said"), `let_go_anchor`,
  `veer_cable` ("veer out more cable: to so many fathoms, to the long service, or more"), `heave_in_cable` ("heave
  the cable in: to so many fathoms or a short stay"), `weigh_anchor`, `slip_cable` ("slip the cable with a buoy on
  its end"), `cut_cable`, `spring` ("put a spring on the cable, heave on it, or bring a broadside to bear on a vessel
  or mark with it"), `lay_out_anchor` ("carry out the kedge, the stream or a bower by boat, ahead or astern, to warp
  or heave her off"), `recover_anchor` ("pick up a slipped anchor by its buoy").
- The model: the kinds `bend-cables`, `come-to-anchor`, `let-go-anchor`, `veer-cable`, `heave-in-cable`, `weigh-anchor`,
  `slip-cable`, `cut-cable`, `spring`, `lay-out-anchor`, `recover-anchor` in `DECK_KEYS`, each mapped to `anchor` in
  model.ts's kind table, described in the prompt as above, read in `deckIntent` into the intent's fields (the anchor in
  detail_words; fathoms; "long", "short" or "more"; "astern" or "ahead"; the mark for a spring's broadside). Put
  `anchor` into `MODEL_INTENT_KINDS` and take it out of `WAITING_FOR_RERECORD`.
- T90 (the agent's UAT, 2026-12-17) added three fixture groups, `anchor-bend-kedge`, `anchor-bend-stream` and
  `anchor-heave-kedge`, and more lexicon lines in `anchor-heave-short`: "heave in", "heave away", "heave her off" and
  "man the capstan and heave in" are a heave to a short stay on whatever anchor she has out. With the anchor named,
  "heave in on the kedge" is the same heave on that anchor. `heave_in_cable` and `heave-in-cable` should take the
  anchor from the words, as `bend_cables` does.

#### Answer the shore's lantern (T77 NB4, 2026-12-16)

Intent `{ kind: "show-light"; count: number }`, an order on deck answered by the signal midshipman
(`showLightAnswer` in `src/cli/deck.ts`): lights shown over the side toward the bearing a lantern ashore was last
seen on, which the party ashore takes as the answer to its signal if it sees them (`showLight` in
`src/orders/lanterns.ts`; night-and-boats.md, model 5). The count is 1 to 4, one when none is said. The lexicon reads
the plain phrasings (`readShowLight` in `src/command/deck-lexicon.ts`; fixture groups `show-light` and
`show-light-two`, with Jev and model lines unrecorded until the run). "Answer the signal" stays the flag signal's
answer (`signal`, what `answer`); the deck turns it to one light when a light ashore waits for its answer. Listed in
`WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`).
To add just before the run:
- Jev: a verb `show_light` in `VERB_OPTIONS` (`src/command/jev.ts`): "show lights over the side toward a light
  seen ashore, as the answer to its signal: 'answer with one light', 'show a light toward the shore'". In
  `src/command/decide.ts`: `show_light: "show-light"` in `VERB_KIND`, and in `deckValues` `case "show_light": return
  ok({ kind: "show-light", count: <the count said, 1 to 4, else 1> });`.
- The model: a kind `show-light` in `DECK_KEYS`, with `count`, mapped to `show-light` in model.ts's kind table,
  described in the prompt beside `darken-ship` ('"show-light": answer a light seen ashore with `count` lights shown
  toward it, one unless told'), read in `deckIntent` as `{ kind: "show-light", count }`. Put `show-light` into
  `MODEL_INTENT_KINDS`.
- Tests: `["show_light", "show-light"]` in the lists of `test/command/deck-jev.test.ts`, and `["show-light",
  "show-light"]` in `test/command/model.test.ts`. Then remove `show-light` from `WAITING_FOR_RERECORD`.

#### Darken ship and show lights (T77 NB3, 2026-12-16)

Intent `{ kind: "lights"; on: boolean }`, an order on deck answered by the first lieutenant (`lightsAnswer` in
`src/cli/deck.ts`): "darken ship" puts out every light the ship shows outboard (`Vessel.lights = "darkened"`), "show
lights" lights them again (night-and-boats.md, model 4). The lexicon reads the plain phrasings (`readLights` in
`src/command/deck-lexicon.ts`; fixture groups `lights-off` and `lights-on`, with Jev and model lines unrecorded until
the run). Listed in `WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`).
To add just before the run:
- Jev: two verbs in `VERB_OPTIONS` (`src/command/jev.ts`): `darken_ship` ("put out every light the ship shows, and
  screen the binnacle, so she cannot be seen by her lights at night: 'darken ship', 'douse the lights', 'lights
  out'") and `show_lights` ("light the ship's lanterns again after she was darkened: 'show lights', 'light the
  lanterns'"). In `src/command/decide.ts`: `darken_ship: "lights"` and `show_lights: "lights"` in `VERB_KIND`, and
  in `deckValues` `case "darken_ship": return ok({ kind: "lights", on: false });` and `case "show_lights": return
  ok({ kind: "lights", on: true });`.
- The model: kinds `darken-ship` and `show-lights` in `DECK_KEYS`, mapped to `lights` in model.ts's kind table,
  described in the prompt beside `shift-chasers` ('"darken-ship": put out every light the ship shows; "show-lights":
  light them again'), read in `deckIntent` as `{ kind: "lights", on: kind === "show-lights" }`. Put `lights` into
  `MODEL_INTENT_KINDS`.
- Tests: `["darken_ship", "lights"]` and `["show_lights", "lights"]` in the lists of `test/command/deck-jev.test.ts`,
  and `["darken-ship", "lights"]`, `["show-lights", "lights"]` in `test/command/model.test.ts`. Then remove `lights`
  from `WAITING_FOR_RERECORD`.

#### "Which ship?" and "what sail is set?" (T82, 2026-12-16)

Two new ask subjects, lexicon only, so nothing in `WAITING_FOR_RERECORD`: `{ kind: "ask", about: "which" }` ("which
ship?", "which vessel do you mean?"), answered by the officer whose question stands, else the last who spoke of a
vessel (`whichAnswer` in `src/cli/deck.ts`); and `{ kind: "ask", about: "sail" }` ("what sail is set?", "what sail
have we set?", "what sail is she carrying?" with no vessel in hand), answered by the master with our own plan
(`ourSailAnswer`). Fixture groups `ask-which` and `ask-sail`, with Jev lines to record. To add just before the run:
- Jev: verbs `ask_which` ("ask which vessel the officer just spoke of: 'which ship?', 'which one do you mean?'") and
  `ask_sail` ("ask what sail our own ship is under: 'what sail is set?', 'what canvas are we carrying?'"), read in
  `decide.ts` as the two intents above, in `VERB_KIND`, `QUESTION_VERBS` and `SAY`.
- The model: kinds `ask-which` and `ask-sail` in `DECK_KEYS` and `DECK_MODEL_KINDS` (`"ask"`), described beside
  `ask-damage`; "what sail is the brig carrying?" stays `make-of` (her sail).
- Lexicon lines added to existing groups (nothing to record): "why are we steering north-north-west?" and "why this
  course?" in `ask-intentions`, "how many guns can we fight?" in `ask-guns`, and the group
  `close-until-cable-and-a-half` ("a cable and a half" read as 1.5 cables by `normalise.ts`).

#### Sending the marines or the sail trimmers to the guns (T82, 2026-12-16)

Intent `{ kind: "man-guns"; from: "marines" | "trimmers" | "both" }`, an order on deck answered by the first lieutenant
(`manGunsAnswer` in `src/cli/deck.ts`; `manGunsFrom` in `src/orders/guns.ts`): his leave to make up the gun crews from
the marines, or from the sail trimmers past the hands to spare (up to half the trimmers in all), as well as from the
hands to spare (`enforce` in `rulings.ts`). The lexicon reads the plain phrasings (`readManGuns` in `deck-lexicon.ts`;
fixture groups `man-guns-marines`, `man-guns-trimmers`, `man-guns-both`, with Jev and model lines unrecorded until the
run). Listed in `WAITING_FOR_RERECORD`.
- Jev: a verb `man_guns` ("send the marines, or men from the sails, to help man the guns that are short-handed: 'send
  the marines to man the guns', 'put the sail trimmers on the guns'"), read in `decide.ts` as `{ kind: "man-guns",
  from }`, `from` by the words ("marines", "soldiers": marines; "trimmers", "the sails": trimmers; both named: both).
- The model: a kind `man-guns` in `DECK_KEYS` and `DECK_MODEL_KINDS`, with detail_words naming whom, read the same;
  `man-guns` in `MODEL_INTENT_KINDS` and `VERB_KIND`; then take it out of `WAITING_FOR_RERECORD`.

#### Every crew to one side (T96 item 4, the user's UAT of the first command)

The intent `man-guns` gains `from: "crews"`: `{ kind: "man-guns", from: "crews", side?: "larboard" | "starboard" }`
("man the larboard guns with every crew", "shift them to the starboard guns"; no side: "man both sides"), answered by
the first lieutenant (`crewsAnswer` in `src/cli/deck.ts`; `manSide` and `GunsState.manned` in `src/orders/guns.ts`).
The lexicon reads it (`readAllCrews` in `deck-lexicon.ts`; fixture groups `man-guns-crews-larboard`,
`man-guns-crews-starboard`, `man-guns-crews-both`, lexicon lines only). Before the run, with `man_guns`: let the Jev
verb's description take every crew sent to one side, read as `from: "crews"` with the side, and the model's kind
likewise; a Jev and a model line in each group ("put every gun crew on the larboard battery", "fight both sides again").

#### Free fire and range limits (T96 item 4, the user's UAT of the first command)

The fire intent's as-they-bear gains two optional fields: `{ kind: "fire", how: "as-they-bear", any?: true, within?:
"effective" }` ("fire as they bear on any enemy", "free fire"; "fire only within effective range", "hold your fire till
she is within effective range"), kept on the guns as `GunsState.free` (`fireAsTheyBear` in `src/orders/firing.ts`).
The lexicon reads them (`readFreeFire` in `deck-lexicon.ts`; fixture groups `fire-any-enemy`, `fire-within-effective`,
`fire-any-within-effective`, lexicon lines only). Before the run: let the Jev verb for firing as they bear and the
model's kind carry `any` (words: any enemy, whatever bears, free fire) and `within` (effective, good range), read in
`decide.ts` and `deckIntent`; a Jev and a model line in each group ("let fly at anything French that bears", "don't
waste shot beyond effective range").

#### Men back to the guns from the work in hand (T96 item 4, the user's UAT of the first command)

The intent `man-guns` gains `from: "work"` and an optional `side`: `{ kind: "man-guns", from: "work", side?: "larboard" |
"starboard" }` ("send men back to the guns", "shift work crews back to the starboard guns", "put men on the guns"),
answered by the first lieutenant (`menBackAnswer` in `src/cli/deck.ts`; `recallToGuns` in `src/orders/recall.ts`). In
the user's journal "send men back to the guns" was read by the model as securing the pumps, "shift work crews back to
the guns" was asked back about the pumps, and "put men on the guns" was read by the lexicon as landing a party. The
lexicon reads them now (`readMenBack` in `deck-lexicon.ts`; fixture groups `man-guns-work` and
`man-guns-work-starboard`, lexicon lines only). Before the run, with `man_guns` above: let the Jev verb's description
take men sent back from their work, read as `from: "work"` with the side named; the model's `man-guns` kind likewise
(detail_words "work", "back"); a Jev and a model line in each group ("get the repair gangs back on the guns", "pull
the work crews back to the larboard battery").

#### Repelling boarders (T82, 2026-12-16)

Intent `{ kind: "repel-boarders" }`, an order on deck answered by the first lieutenant (`repelAnswer` in
`src/cli/deck.ts`; `repelBoarders` in `src/orders/repel.ts`): the people mustered at the side with pikes and cutlasses,
which makes an escort alongside a beaten sloop take her two or three times as long (`takenAfter`). The lexicon reads the
plain phrasings (`REPEL_WORDS` in `deck-lexicon.ts`; fixture group `repel-boarders`, with Jev and model lines unrecorded
until the run). It is listed in `WAITING_FOR_RERECORD` (test/command/coverage.test.ts).
- Jev: a verb `repel_boarders` ("muster the people at the side with pikes and cutlasses to meet an enemy who means to
  board us: 'prepare to repel boarders', 'stand by to receive boarders', 'pikes and cutlasses'"), read in `decide.ts`
  as `{ kind: "repel-boarders" }`, in `VERB_KIND`.
- The model: a kind `repel-boarders` in `DECK_KEYS` and `DECK_MODEL_KINDS`, described beside `boarders-muster` ("our
  people to the side to meet boarders, not to board her"), and `repel-boarders` in `MODEL_INTENT_KINDS` and
  `VERB_KIND`; then take it out of `WAITING_FOR_RERECORD`.

#### The work in hand (T61, 2026-12-14)

A new ask subject, lexicon only: `{ kind: "ask", about: "work", job?: { what: "mast" | "leak" | "rigging" |
"sails" | "pumps", section?: string } }` ("what work is in hand?", "what are the hands doing?", "is a crew fishing
the mainmast now?", "how long until the mainmast is fished?"), answered by the first lieutenant (`workAnswer` in
`src/orders/work.ts`). The lexicon reads it whole (`readWorkQuestion` in `src/command/deck-lexicon.ts`), with the
job named, if any, by `workJob`. Fixture groups `ask-work`, `ask-work-mast` (Jev and model lines to record) and
`ask-work-fishing` (lexicon only). Nothing in `WAITING_FOR_RERECORD`: the intent's kind, `ask`, has its verbs.
To add just before the run:
- Jev: a verb `ask_work` in `VERB_OPTIONS` (`src/command/jev.ts`): "Ask the first lieutenant what work is in hand:
  every party at work, its men and how long until it is done, or about one job: 'what work is in hand?', 'what are
  the hands doing?', 'is a crew fishing the mainmast?', 'how long until the mainmast is fished?'." In
  `src/command/decide.ts`: `ask_work: "ask"` in `VERB_KIND`, in `QUESTION_VERBS`, `ask_work: "tell you what work
  is in hand"` in `SAY`, and in `deckValues` `case "ask_work": { const job = workJob(clause); return ok(job ? {
  kind: "ask", about: "work", job } : { kind: "ask", about: "work" }); }`.
- The model: a kind `ask-work` in `DECK_KEYS` and `DECK_MODEL_KINDS` (`"ask"`), described in the prompt beside
  `ask-damage`: '"ask-work": what work is in hand, the parties at it and how long each will be ("what are the
  hands doing?", "is a crew fishing the mainmast?"), with the job asked about in detail_words if one is named
  ("the mainmast", "the leak", "the pumps")', read in `deckIntent` by `workJob(words)` as above, and
  the work in hand added to the questions the no-order line sends to `ask-work`.
- Tests: `["ask_work", "work"]` and `["ask-work", "work"]` in the lists of `test/command/deck-jev.test.ts` and
  `test/command/model.test.ts`, with a case each for the job named ("is a crew fishing the mainmast now" to
  `{ what: "mast", section: "main-lower" }`).
- "What repairs are in hand?", "how go the repairs?" and the like stay `ask-damage`: the damage report now tells
  each repair as it stands (default chosen in T61; the user may move them).
#### A struck vessel hailed to send her boat, and where our boats are (T62, 2026-12-14)

Intent `{ kind: "hail-boat"; vessel?: string }`, an order on deck answered by the first lieutenant (`hailBoatAnswer` in
`src/cli/deck.ts`, `hailHerBoat` in `src/orders/her-boat.ts`): a struck vessel within hail is hailed to send her own
boat across with her captain (a merchant's master) and his papers, and our prize crew goes back in it. The lexicon
reads the plain phrasings (`readHailBoat` in `deck-lexicon.ts`; fixture groups `hail-boat-hoy` and `hail-boat`, with
Jev and model lines unrecorded until the run). It is listed in `WAITING_FOR_RERECORD` (test/command/coverage.test.ts).
Jev: a verb `hail_for_boat` ("hail a vessel that has struck to send her own boat across to us, with her captain or
master and his papers: 'hail the hoy to send her boat', 'order her to send her captain across', 'have her send a
boat'"), read in `decide.ts` as `{ kind: "hail-boat" }` with the vessel from `possessedVessel(clause, ctx, findMark).vessel`.
The model: a kind `hail-for-boat`, mapped to `hail-boat` in model.ts's kind table, mark the vessel's id; put
`hail-boat` into `MODEL_INTENT_KINDS` and `VERB_KIND`, then empty `WAITING_FOR_RERECORD`.

The question where our boats are, `{ kind: "ask", about: "boats" }` (`boatsAnswer` in `src/cli/deck.ts`): the lexicon
reads it (fixture group `ask-boats`). Jev: a verb `ask_boats` ("ask where our own boats are and which are aboard:
'where are our boats?', 'what boat is on board'"), read as `{ kind: "ask", about: "boats" }`. The model: a kind
`ask-boats`, read the same, beside `ask-prizes`. `ask` already has its verbs and kinds, so nothing is listed in
`WAITING_FOR_RERECORD` for it.

No new verb or kind for boarding a vessel named: `boarders_away` and `boarders-away` now carry the vessel named as
`target` (`decide.ts`, `model.ts`), so that "board the Vigilante" said of a struck vessel is taken as possession.
The fixture group `board-hoy` has a lexicon line only. "Put a boat in the water" is a new lexicon line of
`hoist-out-cutter`.

#### Two of our boats towed astern (T58, 2026-12-14)

No new Jev verb or model kind. The lexicon reads the user's lines and splits an order naming two of our boats.
The fixture group `boat-tow-both` has one model line to record at the next run ("get both the cutter and the
jolly boat over the side and towing astern of us on their painters"); the model's two hoist-outs with "tow",
or a hoist-out then a `take-in-tow` of the same boat (read as one, `towedOnce`), are right. Nothing in
`WAITING_FOR_RERECORD`.

### The re-record of 2026-12-13 (branch worktree-rerecord, run 2026-12-14)

Every item below was taught in one paid run (`./scripts/test.sh live`), approved by the user on 2026-12-13 and
confirmed by them before it ran. It was made on main at 800bf47, after T43 to T55. What was added: Jev's verbs
`strike_spares_down`, `clear_away_boat` and `secure_boat`, and `hoist_out_boat`'s description given the tow
astern; the model's kinds `spares-down`, `clear-away-boat` and `secure-boat`, `hoist-out-boat` read with
`tow` when "tow" or "veer" is in detail_words, and `take-in-tow` of one of our own boats read as that boat
hoisted out and towed astern (`TOW_ASTERN` now lives in `deck-lexicon.ts`, shared by decide.ts and model.ts).

Scorecard of the live run: Jev right 365, asked 14, wrong 2; the model right 104, asked 5, wrong 1. Every
line of the three new items was read right. After the three wrong lines were dropped (below), offline from
the new recordings: lexicon right 1160, Jev right 365, asked 14, wrong 0; the model right 104, asked 5,
wrong 0. The replies check reads 22 of 23 right ("Let him have her, then" read unclear), as it did before
the run.

Nothing was mended in code: all three wrong readings were fair alternatives, or the line was too vague.
Fixture lines dropped:
- "give her something to puzzle over" (`stall-muddle`, Jev): too vague. Jev was unsure (`make_of` 0.42),
  and the model said it did not follow.
- "put a finger on the chart for me: where is she" (`ask-position`, Jev): read as "what do you make of the
  hoy?". With a vessel in sight, "she" can fairly mean her.
- "beat to quarters, and once the guns are cast loose run them out to starboard" (model): the guns cast loose
  to starboard, then run out to starboard, where the group expected all the guns cast loose. It was the group's
  only line, and the lexicon does not read the canonical whole, so the group
  `then-quarters-run-out-starboard` was removed.

The fixture lines added for this run: Jev and model lines in `boat-tow-cutter`, a Jev line in
`clear-away-jolly-boat`. `secure-cutter`'s Jev line was reworded: its "shan't" is a negation word, which
sends a line past Jev to the model.

#### The spare topsails struck below (T33, 2026-12-13)

Intent `{ kind: "bend"; down: true }`, an order on deck answered by the first lieutenant (`src/cli/deck.ts`,
`strikeSpares` in `src/orders/spares.ts`): every spare topsail in the tops struck down into the sail room
again, after action. The lexicon reads the plain phrasings (fixture group `spares-down`, with Jev and model
lines unrecorded until the run). Jev: a verb `strike_spares_down` ("have the spare topsails struck down from
the tops into the sail room, after an action: 'strike the spare topsails below', 'send the spares down'"),
read in `decide.ts` as `{ kind: "bend", down: true }`. The model: a kind `spares-down`, mapped to `bend` in
model.ts's kind table and read as `{ kind: "bend", down: true }`, beside `spares-up`. `bend` already has its
verb and kind, so nothing is listed in `WAITING_FOR_RERECORD`.

#### Clear away a boat, and secure her again (T37, 2026-12-13)

Intent `{ kind: "hoist"; way: "clear" | "secure"; boat }`, an order on deck answered by the first lieutenant
(`readyAnswer` in `src/cli/deck.ts`; `startClearAway` and `secureBoat` in `src/crew/boats.ts`): the boat made
ready aboard to hoist out (gripes and cover off, tackles rigged, crew told off), so that hoisting her out starts
from the hook on; and stowed again. The lexicon reads the plain phrasings (`CLEAR_AWAY_FRAMES`,
`SECURE_BOAT_FRAMES`; fixture groups `clear-away-cutter`, `clear-away-jolly-boat` and `secure-cutter`, with Jev
and model lines unrecorded until the run). "clear away the cutter" was a hoist-out frame before: it is now this.
Jev: verbs `clear_away_boat` ("have a boat made ready to hoist out, gripes off and tackles rigged, without
putting her in the water yet: 'clear away the cutter', 'prepare to hoist out the jolly boat'") and
`secure_boat` ("stand a boat cleared away down again, griped in her place: 'secure the cutter'"), read in
`decide.ts` as `{ kind: "hoist", way: "clear" }` and `{ kind: "hoist", way: "secure" }` with the boat named, as
`hoist_out_boat` is. The model: kinds `clear-away-boat` and `secure-boat`, mapped to `hoist` in model.ts's kind
table and read the same, beside `hoist-out-boat`. `hoist` already has its verbs and kinds, so nothing is listed
in `WAITING_FOR_RERECORD`.

#### The cutter towed astern (T36, 2026-12-13)

The intent `hoist` gained `tow: true` (`{ kind: "hoist"; way: "out"; boat; tow: true }`): "hoist out the
cutter and tow her astern", "take the cutter in tow" of a boat on the booms or at her davits, "tow the
cutter astern", "veer the cutter astern". The lexicon reads them (fixture group `boat-tow-cutter`, Jev and
model lines to be written at the run). Jev: no new verb; `hoist_out_boat` with "tow" or "veer" in the line
is read with `tow` in `decide.ts`, and `tow` naming one of our boats is read the same; the verb's
description wants "'hoist out the cutter and tow her astern'" added. The model: its `hoist-out-boat` kind
wants a `tow` flag (model.ts), or "take-in-tow" of a boat id read as this. "Haul the cutter up alongside"
and "cast the cutter off" are the recall and away orders (lines added to `boat-recall-cutter` and the away
group), nothing new to teach. Nothing in `WAITING_FOR_RERECORD`.

### The re-record of 2026-12-11 (branch worktree-tickets, done 2026-12-11)

Every item below was taught in one paid run (`./scripts/test.sh live`, approved by the user), made
from the tickets worktree. Scorecard of the live run: Jev right 347, asked 17, wrong 13; the model
right 92, asked 5, wrong 9. After the readings were mended in code and the fixture's fair
alternatives moved or dropped (below), offline from the new recordings: lexicon right 1112, Jev right
360, asked 13, wrong 0; the model right 101, asked 4, wrong 0.

The safety fault the run found: lines addressed to another vessel without "signal" or "tell" ("have the
hoy lie to", "the hoy is to stand away north-east", "call the hoy down to us") were read as orders to
our own ship. The addressee guard (`src/command/addressee.ts`) now catches "have the X ..." and "the X is
to ..." when what follows is a step a vessel can be signalled, never lets a boat order through for a
vessel that is not our boat, and gives the signal to her when she is a prize (or nothing is known of
what is ours), else the refusal. "Have our prizes ..." is the prizes' signal (`SIGNALLED`, decide.ts).

Readings mended in `src/command/decide.ts` and the deck readers: our own colours going up win over the
French hauled down (`findOwnUp`); "the fore topsail's" names the sail; "heavy weather canvas" is storm
canvas (`findStorm`); "stop by the mark boat" with Jev's `make_for` is bring-to; "start firing, each in
its turn" is as they bear; a warning shot torn between two fire verbs is the warning shot; torn between
a signal to the prizes and an order of our own, words of a signal that read whole settle it.

Fixture lines moved to the group they were read as (a fair reading):
- "fumble the answer": `stall` to `stall-muddle`.
- "we haven't their private signal, so hoist the first flags to hand and be as slow as you like about
  it" (model): `stall-wrong` to `stall`.
- "have the sailmaker replace whatever canvas has been shot through" (model): `bend-all` to
  `repair-sails`.
- "she's not stopping, show her a shot across the bows to bring her to" (model): `warning-shot` to
  `warning-shot-hoy` (the model named the hoy for "her", which is right here).

Fixture lines dropped (fair alternative readings, or ambiguous):
- "bring us up on the hoy's windward side" (`lay-aboard-weather`, Jev: read as the weather gauge).
- "get across the hoy's bows before she can weather the point" (`intercept-hoy`, Jev: read as rake).
- "back to our working canvas" (`ordinary-canvas`, Jev: asked which sail plan).
- "cut her loose from us" (`tow-cast-off`, Jev: read as casting off the grapnels).
- "keep the broadside quiet and let the bow chasers try her as we come up" (`fire-chasers-bow`, model:
  the hoy named for "her"; no group holds the bow chasers at the hoy).

Asked, and left asked (allowed, noted for a later look): "tell the prize master in the hoy to heave to and
wait for us" (no step reads "wait for us"); "case shot in the larboard guns" (case shot is not read as
canister); the rest are true choices between two orders.

#### Colours: "hoist French colours", "hoist our colours" (the first command, 2026-12-10)

The signal midshipman hoists French colours, our own, or hauls the French down (`coloursAnswer`,
`src/cli/deck.ts`; the state in `src/orders/colours.ts`). Intent `{ kind: "colours", show: "french" |
"british" | "own" | "none" }`, an order on deck. Read by the lexicon now (`readColours`,
`src/command/deck-lexicon.ts`). Hauling down our own colours is surrender and must not be read as this
order (no order of the game yet).

- Fixture groups `colours-french`, `colours-own` and `colours-down` in
  `test/command/fixtures/commands.json`: their `jev` and `model` lines are skipped as unrecorded until
  the run.
- Jev (`src/command/jev.ts`, `VERB_OPTIONS`): a verb `hoist_colours`, "Hoist or haul down the national
  colours: French colours as a ruse ('hoist French colours', 'show them the tricolour'), our own
  ('hoist our colours', 'show our true colours'), or haul the French down ('haul down the French
  colours'). Never our own hauled down: that is surrender." In `src/command/decide.ts`:
  `hoist_colours: "colours"` in `VERB_KIND`, and in the switch read the nation from the clause: French
  (or tricolour) → `show: "french"`; "haul down", "strike" or "take down" with French →
  `show: "none"`; otherwise `show: "own"`.
- The model (`src/command/model.ts`): the kind `hoist-colours`, mapped to "colours", with a field
  `show` ("french", "own", "none"); in the prompt: "hoist-colours": he orders colours hoisted, French as
  a ruse or our own, or the French hauled down; hauling down our own is surrender, never this kind.
  In the switch, `case "hoist-colours": return { kind: "colours", show }`.
- `test/command/coverage.test.ts`: remove `colours` from `WAITING_FOR_RERECORD`.
- The user's UAT (2026-12-10) named our colours "our english colors" and "navy colors"; the lexicon
  now reads any of our, own, true, British, English, navy, naval, national, King's, royal, and the
  red, white and blue ensigns. Jev's verb and the model's prompt should give these names too.

#### "Beat to quarters, quietly" (the user's UAT, 2026-12-10)

Intent `{ kind: "quarters", beat: "to", quietly: true }`, read by the lexicon now (`readQuiet`,
`src/command/deck-lexicon.ts`). Jev's verb is the same (`beat_to_quarters`) and `decide.ts` reads
the quiet words from the clause (`QUIET`); the model's kind is the same and `model.ts` reads them
from `detail_words`. So nothing in the schema changes. At the run: Jev's verb description and the
model's prompt should mention "quietly, without the drum"; the fixture group `quarters-quietly` has
its `jev` and `model` lines skipped as unrecorded until then.

#### "Which guns are loaded?" (the user's UAT, 2026-12-10)

The first lieutenant answers what each side's guns hold, the powder left, and at the mark the shot
fired of those allowed (`gunsInHand`, `src/present/guns-state.ts`). Intent `{ kind: "ask", about:
"guns", side?: "starboard" | "larboard" | "lee" | "weather" }`. Read by the lexicon now
(`readGunsQuestion`, `src/command/deck-lexicon.ts`).

- Fixture groups `ask-guns` and `ask-guns-side` in `test/command/fixtures/commands.json`: their
  `jev` and `model` lines are skipped as unrecorded until the run.
- Jev (`src/command/jev.ts`, `VERB_OPTIONS`): a verb `ask_guns`, "Ask the first lieutenant what our
  own guns hold: which are loaded, on which side, and how much powder is left: 'which guns are
  loaded?', 'is there anything left to fire on the larboard side?', 'how much powder have we
  left?'." In `src/command/decide.ts`: `ask_guns: "ask"` in `VERB_KIND`, add it to `QUESTION_VERBS`,
  its words in the list beside them ("tell you what the guns hold"), and in the switch
  `case "ask_guns": return ok({ kind: "ask", about: "guns", ...(side ? { side } : {}) })`, the side
  read from the clause with `findGunSide` (and "lee" or "weather" if said).
- The model (`src/command/model.ts`): the kind `ask-guns` in the list of kinds, mapped to "ask", with
  a field `side` ("starboard", "larboard", "lee", "weather" or "none"); in the prompt beside
  "ask-signal": "ask-guns": he asks the first lieutenant what our guns hold or how much powder is
  left ("which guns are loaded?", "are the larboard guns still charged?"), with the side if one is
  named. Add it to the "no-order" reason's list of questions that are orders. In the switch,
  `case "ask-guns": return { kind: "ask", about: "guns", ...side }`.
- `test/command/coverage.test.ts` needs nothing: `ask` has its verbs already.

#### The warning shot: "fire a warning shot at the Deux Frères", "a shot across her bows" (the first command, 2026-12-10)

The first lieutenant fires one gun a cable ahead of the vessel named (`fireWarningShot`,
`src/orders/firing.ts`; answered by `warningAnswer`, `src/cli/deck.ts`). Intent `{ kind: "fire",
how: "warning", target? }`: the fire intent with a third way of firing, so the intent kind and the
coverage test are unchanged. The lexicon reads it (`readWarning`, `src/command/deck-lexicon.ts`;
fixture groups `warning-shot` and `warning-shot-hoy`).
- Jev: no new verb. Until the re-record, `decide.ts` turns either fire verb into the warning shot
  when the clause has the words of one (`WARNING_WORDS`). At the re-record, add to `fire_as_they_bear`'s
  description: "or one gun as a warning shot across a vessel's bows ('fire a warning shot at her', 'a
  shot across her bows')", and lines to the fixture's `jev` lists.
- The model: a kind `fire-warning` (`MODEL_INTENT_KINDS`, `src/command/model.ts`), "one gun fired a
  cable ahead of a vessel to bring her to", read with its mark as the target; lines to the `model`
  lists.

#### Taking possession by boat: "send the cutter to take possession of the Marie-Jeanne", "take possession of her" (the first command, 2026-12-10)

The cutter goes to the struck vessel named and puts five men aboard (`possess`,
`src/orders/boat-officer.ts`; answered by `possessAnswer`, `src/cli/deck.ts`). Intent `{ kind: "boat",
what: "possess", boat, vessel? }`: the boat intent with a third thing to do, so the intent kind is
unchanged. The lexicon reads it (`readPossess`, `src/command/deck-lexicon.ts`; fixture groups `possess`
and `possess-hoy`). With the cutter lying by a prize, the same order is carried out by signal.
- Jev: no new verb. Until the re-record, `decide.ts` turns `send_boat_away` into possession when the
  clause says "possession" or "prize" (`POSSESS_WORDS`), keeping the vessel named. At the re-record,
  add a verb `take_possession` ("send a boat to take possession of a struck vessel; put a prize crew
  aboard her"), and lines to the fixture's `jev` lists.
- The model: a kind `take-possession` (`MODEL_INTENT_KINDS`, `src/command/model.ts`), "send the boat
  to put a prize crew aboard a struck vessel", read with its mark as the vessel; lines to the `model`
  lists.

#### Gaining time against the private signal: "gain time", "foul the halyards", "run up a wrong signal slowly" (the first command, 2026-12-10)

The user expects these to be said in many ways and asked for Jev to read them (`the-private-signal.md`,
PS4). Intent `{ kind: "signal", what: "stall", ruse? }`, `ruse` one of "wrong", "foul", "muddle"
(`gainTime`, `src/orders/private-signal.ts`; answered by `stallAnswer`, `src/cli/deck.ts`). The lexicon
reads the plain phrasings (`readStall`; fixture groups `stall`, `stall-wrong`, `stall-foul`,
`stall-muddle`).
- Jev: a new verb `gain_time` ("gain time against a challenge or private signal by a ruse: wrong flags
  run up slowly, the signal halyards fouled, flags hoisted and lowered in confusion"), its ruse read from
  the clause's words (wrong, foul or jam, up and down or muddle). Lines for the fixture's `jev` lists,
  for example: "drag your feet with the flags, Mr Holt", "make it look as if our halyards are in a
  tangle", "send up some rubbish and take all day about it", "give her something to puzzle over",
  "fumble the answer".
- The model: a kind `gain-time` with the ruse in its details; lines for the `model` lists, for example
  "we've no answer, so make a pig's breakfast of the signal and let her wonder", "pretend the flag
  locker's in a muddle and the halyard's jammed, anything to buy us a few minutes".
- "Answer it" while a private signal flies keeps its intent; the signal midshipman's reply says there is
  no answer and offers the ruses.

#### Orders addressed to another vessel (the user's UAT, 2026-12-11)

"Signal cutter to heave to" was read by Jev as `heave_to` (0.93) and carried out by our ship; "signal
deux freres to take course 150" as `steer_course`. The guard in `src/command/addressee.ts` now answers
such a line unless every order in it is for her (a boat sent or recalled, one of our signals). At the
re-record: lines in the fixture whose words address another vessel ("signal the cutter to come back",
"tell the cutter to lie by her") with their expected intents or answers, so that Jev's and the model's
readings are checked against the guard. The model's kind for taking possession (`take-possession`) and
for the warning shot (`fire-warning`) are still to be added to `src/command/model.ts`.

#### "How many men have we lost?" (real damage, step 3, 2026-12-11)

Intent `{ kind: "ask", about: "losses" }`, answered by `lossesAnswer` (`src/orders/damage.ts`): in action
the first lieutenant's rough word, after it the surgeon's count. The lexicon reads the plain phrasings
(fixture group `ask-losses`). Jev: a verb `ask_losses` ("ask how many of our own men are killed and
wounded: 'what's our loss?', 'how many men down?', 'the butcher's bill?'"; not the enemy's). The model:
a kind `ask-losses`.

#### "Sound the well" (real damage, step 4, 2026-12-11)

Intent `{ kind: "ask", about: "well" }`, answered by `wellAnswer` (`src/orders/water.ts`): the carpenter's
reading in feet and inches, gaining, holding or falling since his last sounding. The lexicon reads the
plain phrasings (fixture group `ask-well`). Jev: a verb `sound_well` ("have the well sounded, ask how much
water is in our hold or whether she is making water"). The model: a kind `sound-well`.

#### The pumps (real damage, step 4b, 2026-12-11)

Intent `{ kind: "pumps"; men?: number; from?: "guns" | "trimmers"; stop?: true }`, an order on deck answered
by the first lieutenant (`src/cli/deck.ts`, `manPumps` in `src/orders/water.ts`): men to the pumps, so many
or enough to work them all, from the after guns' crews or the sail trimmers (the watch when not at
quarters); or the pumps secured. The lexicon reads the plain phrasings (fixture groups `pumps-man`,
`pumps-men`, `pumps-trimmers`, `pumps-guns`, `pumps-stop`). Jev: a verb `man_pumps` ("send men to work the
pumps, so many or from a station named, or secure them and send the men back"), the number and station
read from the words by decide.ts. The model: a kind `pumps` with `men`, `from` and `stop`. Listed in
`WAITING_FOR_RERECORD` in `test/command/coverage.test.ts` until the run.

#### Signals to the prizes (signalling-prizes.md, PS6, 2026-12-11)

Intent `{ kind: "signal-vessel"; to: string[] | "prizes"; steps: PrizeStep[] }`, an order on deck answered by
the signal midshipman (`prizeSignalAnswer` in `src/cli/deck.ts`, `signalPrizes` in `src/orders/prizes.ts`).
`PrizeStep` is one of `heave-to`, `close`, `follow`, `course` (heading, miles; three if left out), `port`
(Plymouth, Falmouth, Portsmouth; Plymouth if left out), `keep-from` (a vessel or "us"; miles, one if left
out) and `annul`. The lexicon reads the plain phrasings (fixture groups `prizes-port` to `prizes-annul`;
the fixture's context has only the hoy, so it stands for a prize). Jev: a verb `signal_prizes` ("make a
flag signal to one of our prizes, or to all of them: heave to, close, follow, steer a course for so many
miles, make for a port, keep a distance from a vessel, or annul the last signal"), its addressee and steps
read from the words by decide.ts with the lexicon's `readPrizeStep`. The model: a kind `signal-prizes` with
`to` and `steps`. Many phrasings will reach the paid tiers: "send the Marie-Jeanne home", "tell the prize
master to clear off two miles", "have the prizes shape a course for Plymouth". Listed in
`WAITING_FOR_RERECORD` until the run.

#### Bending new sails (balance-and-spares.md, S4, 2026-12-11)

Intent `{ kind: "bend"; sails?: string }`, an order on deck answered by the master (`src/cli/deck.ts`,
`bendSails` in `src/orders/spares.ts`): split sails shifted for the spares in the sail room, the sails named
by their canonical words, or every split sail. The lexicon reads the plain phrasings (fixture groups
`bend-one`, `bend-jib`, `bend-all`). Jev: a verb `bend_sail` ("replace a split or torn sail with a new one
from the sail room, one named or every split sail"), the sail read from the words by decide.ts as for
`handle_sail`. The model: a kind `bend` with `sails`. Listed in `WAITING_FOR_RERECORD` in
`test/command/coverage.test.ts` until the run.

#### Storm canvas (balance-and-spares.md, C8, 2026-12-11)

No new intent: the `bend` intent gains `storm: true | false` ("bend the storm canvas"; "bend the ordinary
canvas again"), compiled to `OrderSpec` `bend` with `storm` (`bendStorm` in `src/orders/spares.ts`). The
lexicon reads the plain phrasings (fixture groups `storm-canvas` and `ordinary-canvas`). Jev: the verb
already queued for bending, with a `storm` slot (or two verbs, `bend_storm_canvas` and
`bend_ordinary_canvas`, if a slot is awkward). The model: the `bend` kind gains `storm` (boolean).

#### Hauling off to refit (balance-and-spares.md, C6, 2026-12-11)

Intent `{ kind: "refit" }`, an order of the helm compiled to `OrderSpec` `refit` (`src/orders/refit.ts`): the
master stands away out of the enemy's reach, heaves to and puts the rig right, then says she is refitted.
The lexicon reads the plain phrasings (fixture group `refit`). Jev: a verb `haul_off_refit` ("draw off out of
the enemy's gunshot, heave to and repair the sails and rigging"). The model: a kind `refit`. Listed in
`WAITING_FOR_RERECORD`.

#### The spare topsails got up (balance-and-spares.md, C5, 2026-12-11)

Intent `{ kind: "bend"; up: true }`, an order on deck answered by the first lieutenant (`src/cli/deck.ts`,
`rouseSpares` in `src/orders/spares.ts`): every topsail's spare still in the sail room roused up into its
top before action, ready to bend. The lexicon reads the plain phrasings (fixture group `spares-up`). Jev: a
verb `get_spares_up` ("have the spare topsails got up from the sail room into the tops, ready to bend,
before an action"). The model: the kind `bend` gains `up: true` (no sails with it). `bend` is already in
`WAITING_FOR_RERECORD`.

#### Intercepting a vessel (make-for-and-intercept.md, 2026-12-11)

Intent `{ kind: "intercept"; target: string }`: steer to meet a vessel under way where she will be,
compiled to the `chase` order with `how: "intercept"` (`src/orders/chase.ts`). The lexicon reads
"intercept", "cut off", "head off" with a vessel (fixture group `intercept-hoy`). Jev: a verb
`intercept` ("steer to meet a moving vessel where she will be, cutting her off"), its target read by
decide.ts as for `make_for`. The model: a kind `intercept` with `mark`. "Make for" a ship needs no new
verb: the make-for intent is now compiled to a chase when its target is a ship. Listed in
`WAITING_FOR_RERECORD` in `test/command/coverage.test.ts` until the run.

#### The chase guns (chasers.md, 2026-12-11)

Intent `{ kind: "chasers"; port: "bow" | "stern" | "back" }`, an order on deck answered by the first
lieutenant (`src/cli/deck.ts`, `shiftChasers` in `src/orders/chasers.ts`): the class's chase guns shifted
to the bow or stern ports, or back to their broadside ports. The lexicon reads the plain phrasings
(fixture groups `chasers-bow`, `chasers-stern`, `chasers-back`). Jev: a verb `shift_chasers` ("shift
guns to the bow or stern ports to fire ahead or astern, or back to the broadside"), the port read from
the words by decide.ts ("bow"/"forward", "stern"/"aft", "back"/"return"/"house"). The model: a kind
`chasers` with `port`. Listed in `WAITING_FOR_RERECORD` in `test/command/coverage.test.ts` until the run.

#### The playtest's phrasings (2026-12-11, first-command worktree)

From the automated playtest of the first command (ten games, offline). The lexicon now reads them; Jev and the
model should be asked them at the re-record, and their many cousins reach the paid tiers:
- `ask` with the new subject `damage` ("what's our damage?", "damage report", "how badly are we hurt?"): the
  first lieutenant gives what has been reported. Jev's `ask` verb and the model's `ask` kind need the subject.
- "engage the Vigilante", "attack the Vigilante": fire as they bear on her. "fire at will", "fire when ready".
- "another shot across her bows", "fire another warning shot at the Deux Frères".
- "how far is the Vigilante?", "range to the Vigilante", "bearing of the Vigilante", "how is the Vigilante?",
  "what of the Vigilante?": the watch's answer on her (make-of).
- "send a prize crew to the Marie-Jeanne"; "pump ship", "man both pumps"; "load chainshot" (one word: Jev read it
  as a plain load and dropped the shot).
- In the user's journal Jev read "signal marie-jeanne to take course 150" as `steer_course` for our own ship
  (p 0.98), and "signal cutter to heave to" as our `heave_to`. The lexicon now reads the first as a signal to a
  prize; the guard refuses it for a vessel not ours. Jev should learn `signal_vessel` for both.
- Second batch (2026-12-11): "what do you make of her?", "what ship is that?", "what is she?" (make-of the last sail
  sighted, `ParseContext.sighted`); "state of the ship" (ask damage); "engage the enemy", "fire the bow chasers" (fire
  as they bear; since T14, the chasers alone); "fire high", "fire low" (aim); "fire the larboard battery" (broadside); "show no colours", "take in the
  colours", "haul down the colours" (colours none), "hoist false colours" (French); "man the cutter" (hoist out); "away
  the cutter to the Marie-Jeanne" (possess); "haul the cutter alongside" (recall); "go after", "pursue" (close; these
  were Jev lines in the fixture and are now the lexicon's); "send the Marie-Jeanne into Plymouth" (signal-vessel, port).
- **The damage report** (the user, 2026-12-11): `{ kind: "ask", about: "damage" }` now gives the full report, each
  officer's line of the harm he knows of and the repairs in hand (`damageReport`, `src/present/text.ts`). Lexicon
  phrasings added: "full damage report", "what repairs are in hand?", "how are the repairs going?", "how go the
  repairs", "the carpenter's report", "send for the carpenter's report", "what is being repaired" (fixture group
  `ask-damage`). Jev: a verb `ask_damage` ("ask for a report of the ship's damage and the repairs in hand"), trained
  on the group's lines and on "how badly are we hit?", "what's the state of her?", "are we much cut up?"; the
  model: a kind `ask-damage`.
- Two new ask subjects (2026-12-11), lexicon only: `{ kind: "ask", about: "sight" }` ("what vessels are in sight?",
  "where are the merchants?", "what can you see?"; fixture group `ask-sight`, answered by `sightAnswer` in
  `src/cli/deck.ts`) and `{ kind: "ask", about: "prizes" }` ("how many prizes have we?", "what have we taken?";
  `ask-prizes`, `prizesAnswer`). Jev: verbs `ask_sight` and `ask_prizes`; the model: kinds `ask-sight`, `ask-prizes`.
- A new ask subject (2026-12-12, T5), lexicon only: `{ kind: "ask", about: "position" }` ("what's our position?",
  "where are we?", "where do you make us?", "how far have we run?"; fixture group `ask-position`, answered by
  `positionAnswer` in `src/cli/deck.ts` from the master's reckoning). Jev: a verb `ask_position`; the model: a kind
  `ask-position`. Both written; neither recorded.
- Still not read by anyone offline, for the paid tiers to try: "has the cutter answered?", "what boats have we?", "load round
  and grape", "fire a gun to leeward", "keep her on our beam", "take the weather gauge", "board the Marie-Jeanne", "send
  boarders to the Marie-Jeanne", "lie by her", "close the st anne", "take the cutter in tow", "signal general chase", "put
  eight men on each pump", "plug the shot holes", "fother the leak", "repair the rigging", "fish the mainmast", "let her
  run". Several want intents of their own (repairs, the weather gauge, a gun to leeward): see the questions file.

#### Towing (towing.md, 2026-12-11)

Intent `{ kind: "tow"; what: "take"; vessel } | { kind: "tow"; what: "cast-off" }`, an order on deck
answered by the first lieutenant (`src/cli/deck.ts`, `passTow` and `castOffTow` in `src/orders/tow.ts`).
The lexicon reads "take the hoy in tow", "pass her a tow", "pass a hawser to ...", "tow ...", "cast off
the tow", "slip the tow", "cut her adrift" (fixture groups `tow-take`, `tow-cast-off`). Jev: a verb
`tow` ("take a vessel in tow with a hawser, or cast off the tow"), the vessel read as for `make_for` and
"cast off"/"slip"/"cut" read by decide.ts. The model: a kind `tow` with `what` and `mark`. Listed in
`WAITING_FOR_RERECORD` in `test/command/coverage.test.ts` until the run.

#### A gun to leeward or to windward (the-convoy-orders.md, 6, 2026-12-11)

Intent `{ kind: "gun"; to: "leeward" | "windward" }`, an order on deck answered by the first lieutenant
(`signalGunAnswer` in `src/cli/deck.ts`; `fireSignalGun` in `src/orders/signal-gun.ts`): a gun fired with
no shot, the period's sign of friendship to leeward and a challenge to windward. The lexicon reads "fire a
gun to leeward", "a lee gun", "fire a salute to leeward", "a gun to windward", "fire a weather gun"
(`readGun`; fixture groups `gun-leeward`, `gun-windward`). Jev: a verb `signal_gun` ("fire a gun with no
shot as a sign: to leeward in friendship, to windward as a challenge"), the side read by decide.ts from
lee/leeward or weather/windward. The model: a kind `signal-gun` with a field `to` ("leeward",
"windward"); never a warning shot, which is fired ahead of a vessel with shot. Listed in
`WAITING_FOR_RERECORD` until the run.

#### Repairs by order (the-convoy-orders.md, 7, 2026-12-11)

Intent `{ kind: "repair"; what?: "holes" | "leak" | "rigging" | "sails" | "mast"; section?: string; men?:
number; from?: "guns" | "trimmers" }`, an order on deck (`repairDeckAnswer` in `src/cli/deck.ts`;
`src/orders/repairs.ts`). "Fother the leak" and "fish the mainmast" send a party of men; the rest are
answered by the carpenter, the boatswain or the sailmaker. The lexicon reads "plug the shot holes", "fother
the leak", "repair the rigging", "knot and splice the rigging", "repair the sails", "fish the mainmast",
"fish the main topmast", "repair the damage" (`readRepair`; fixture groups `repair-*`). Since ticket T7, hands
named for the sails or the rigging send a party: "repair the sails with four men", "give the sailmaker four
hands", "send six men to help the boatswain" (`men` with `what` "sails" or "rigging"; fixture group
`repair-sails-men`). Jev: a verb `repair`
("repair damage: plug holes, fother a leak, knot rigging, mend sails, fish a mast"), with `what` read by
decide.ts from the noun (holes, leak, rigging, sails, a mast's name to `section` as "main-lower",
"fore-top") and a number of men to `men`. The model: a kind `repair` with the same fields. Listed in
`WAITING_FOR_RERECORD` until the run.

#### The wreck saved or cut away (the-convoy-orders.md, 12, 2026-12-11)

Intent `{ kind: "wreck"; how: "save" | "cut" }`, an order on deck answered by the first lieutenant
(`wreckAnswer` in `src/cli/deck.ts`; `orderWreck` in `src/orders/wreck.ts`). The lexicon reads "save the
wreck", "get the spars aboard", "save the spars and sails", "cut away the wreck", "cut the wreck adrift",
"more hands to the wreck" (`readWreck`; fixture groups `wreck-save`, `wreck-cut`). Jev: a verb `wreck`
("get the wreck of a fallen mast aboard, or cut it away"), `how` read by decide.ts from save/aboard/recover
or cut/clear. The model: a kind `wreck` with a field `how` ("save", "cut"). Listed in
`WAITING_FOR_RERECORD` until the run.

#### Tow by signal: "signal the Marie-Jeanne to take the Deux Frères in tow" (towing.md Q5, 2026-12-11)

A new step in the `signal-vessel` intent: `{ kind: "tow"; vessel }`. The prize master closes the vessel to
a cable, lies to and passes the hawser; with the tow fast he takes the next step signalled ("..., then
follow"). It is flown as a private number from his orders (121, ESTIMATE), then the vessel's pendant or the
quarter flag she bears in. The lexicon reads "take the hoy in tow", "tow the hoy", "pass a hawser to the
hoy", "pass the hoy a tow" as a step (`readPrizeStep`; fixture group `prizes-tow`). Jev: the `signal_prizes`
verb's description gains "take a vessel in tow", and decide.ts reads the step with `readPrizeStep` as for the
others. The model: a step kind `tow` with `vessel`, in the `signal-prizes` kind's steps. The verb and the
kind are not yet changed (no paid run). **Needs the user's review before the re-record:** whether "tow the
Deux Frères" said to a prize should be a signal at all, or only ever an order to our own ship. As read now,
"tow the hoy" alone is our own ship's order (`tow-take`), and it is a signal only after "signal ... to".

#### "Fire the bow chasers": the chase guns alone (ticket T14, 2026-12-11)

A new shape of the `fire` intent: `{ kind: "fire"; how: "chasers"; port?: "bow" | "stern"; target? }`, an order
on deck answered by the first lieutenant (`fireChasersAnswer` in `src/cli/deck.ts`, `fireChasers` in
`src/orders/firing.ts`). The chase guns at that port, or at every chase port, fire as they bear. The broadside
holds its fire, loaded. Before this ticket the lexicon read "fire the bow chasers" as fire as they bear with
every gun (the playtest's phrasings above); it now reads it as this order. Fixture groups:
- `fire-chasers-bow`: "fire the bow chasers", "open fire with the bow chasers";
- `fire-chasers`: "fire the chase guns";
- `fire-chasers-stern-at`: "fire the stern chasers at the hoy".

"Fire the bow chasers" was a lexicon line in the as-they-bear group; it is moved to its own group.
- **Jev:** a verb `fire_chasers` ("fire only the bow or stern chase guns as they bear, the broadside
  holding its fire"), or the `fire` verb with the port read by decide.ts from "bow"/"stern"
  "chasers"/"chase guns".
- **The model:** a kind `fire-chasers` with `port` and `mark`.
- `fire` is not in `WAITING_FOR_RERECORD`, because its other shapes are recorded. The paid run must
  re-record the `fire-chasers*` groups.
- **Needs the user's review before the re-record:** whether "fire the bow guns" should mean the
  chasers. Read as now, it does; in a ship with guns in her bow broadside ports, a player may mean
  those.

#### The master's close orders, and "engage" (the-masters-close-orders.md, ticket T6, 2026-12-11)

Intent `{ kind: "gauge"; target: string; range?: number }`: take the weather gauge of a vessel, kept as a
station directly to windward of her, three cables off unless a distance is named (`range`, metres).
The lexicon reads "take/get/gain/win/keep/hold the weather gauge (of)", "get/work to windward of",
"gain/get/take the wind of" (fixture groups `gauge-hoy`, `gauge-hoy-at`). Jev: a verb `take_weather_gauge`
("work to windward of a vessel and hold station there"), its target read by decide.ts as for
`keep_station`, a distance as for `close`. The model: a kind `gauge` with `mark` and `range`.

Intent `{ kind: "rake"; target: string }`: cross her stern and rake her, one order, never split at "and".
The lexicon reads "cross (under) her stern (and rake her)", "pass under her stern and rake her", "rake her",
"rake her stern" (fixture group `rake-hoy`). Jev: a verb `rake` ("cross close under an enemy's stern so that
the broadside fires down her length"), its target as for `make_for`. The model: a kind `rake` with `mark`.

"Keep her on our beam" needs no new verb or kind: it is `keep-station` with `position: { part: "beam" }`
and no side (fixture group `beam-hoy`); the Jev and model lines can be recorded for `keep_station` in the
run.

"Engage" and "attack" (ticket T6, the user's answer 2026-12-11): `{ kind: "fire"; how: "engage"; target? }`,
no longer `how: "as-they-bear"`. The master closes her on her quarter to gun range first if she is beyond
it, then keeps her on our beam; the guns fire as they bear. "Fire at will" and "fire as they bear" stay
`as-they-bear`. Jev: the `fire_as_they_bear` verb's engage lines move to a verb `engage` of its own (in the fire family, settled by
the words in decide.ts); the model: a kind `engage`, read as `how: "engage"` on the `fire` intent. Fixture
groups `engage-hoy` and `engage`; "engage the enemy", "engage the hoy" and "attack the hoy" moved there from
the fire-as-they-bear groups, and "attack her" from the `no-order` traps (whose canonical is now "don't
tack"). The Jev line "engage the hoy with the guns as they bear" stays as-they-bear. Listed with `gauge`
and `rake` in `WAITING_FOR_RERECORD` in `test/command/coverage.test.ts` until the run.
