# Signalling the prizes, and signals to more ships

**Status:** approved (the user's go-ahead, 2026-12-11, overnight), with every question answered (below).
Built 2026-12-11 (PS1 to PS7): "As built" at the end says what differs. The research is `docs/references/prize-signals.md`.

## The user's direction (2026-12-11)

> Yes, work on a plan for signaling prizes, basically like the cutter. They should be able to handle
> basic signals that flags can carry: "head 270 for 3 miles and heave to" things like that. I think that
> would have been standard practice at the time to move the prizes away from the fight, and in some
> cases, I think they might have been ordered to immediately head back to port which is probably also an
> order that needs to be handled. So build the plan for signaling more complexity and to more ships.

## What the game does now

- **Prizes cannot be ordered.** A merchant struck and boarded lies to under bare poles with her prize
  crew aboard, until the sloop comes back to her (`the-convoy-and-the-summons.md`). The convoy's step does
  nothing for a vessel "taken".
- **An order addressed to a prize is answered, not obeyed** (`src/command/addressee.ts`): "We've no signal
  the Deux Frères's prize crew could read for that, sir."
- **Signals to our own boat** are built (`the-boat-ahead.md`, `recalling-the-boat.md`): the ship hoists
  the recall, the interrogative or "take possession of the vessel indicated"; the boat's officer notices
  the hoist (5 to 20 s), reads it with his glass (10 to 30 s) if her flags are not end-on to him and she is
  within reach of his glass, answers it and obeys. Each kind of hoist is a `HoistKind` of its own, made by
  hand for its one use.

## The period (from the research note)

- **The book in force in 1796** is the Admiralty's *Signal-Book for the Ships of War, Day and Fog*.
  Numbered signals are made with ten numeral flags (two flags read tens over units; a pendant adds 100).
  A course is a compass signal: one of four quarter flags with a coloured pendant over or under it,
  giving all 32 points. One ship is addressed by showing her pendant with the signal.
- **The signals that serve a prize:** 92, bring-to; 60 and 65, make more sail, all possible sail; 66,
  make sail after lying by; 87, steer the course shown by the compass signal; 88, keep in my wake; 102,
  close; 76, proceed to the nearest port, or with a rendezvous's number to that rendezvous; 123, part
  company on the service already appointed; 22 and 96, quit the prize and rejoin; the Annul flag.
- **No signal for a distance** exists in the book. A count is made with the numeral flags and the
  "number only" pendant (as for soundings in fathoms), which a captain could agree privately to mean miles.
- **A prize master had no signal book.** The books were guarded against capture, and prize crews were
  often retaken. What he had was written orders: the port to make for, and (on the model of the
  signals an escort's commander wrote out by hand for a merchant master, RMG SGN/A/7, 1800) a short list
  of signals and what they mean to him.
- **Practice:** prizes were sent straight to port (Cochrane's *Speedy* sent hers to Port Mahon), kept in
  company, or hove to while prize crews were put aboard and then all made sail together.
- **The prize's answer:** she had no flags of her own to speak with. Her written orders would name one:
  her ensign, or a jack given her by the sloop, shown at a named place for "seen and understood"; her
  ensign in a weft for "I want a boat"; union down for distress; a gun to draw the eye.

## The model

### PS1. The prize master's orders

- When a prize crew goes aboard, the prize master carries the **standing orders for a prize**, the same in
  every prize: **keep two miles from the enemy** (the user, 2026-12-11), bearing away from the nearest
  armed enemy when nearer and lying to when clear; the list of signals (PS2) and what each means; the port
  to make for if sent in; his answer, the British jack at the main.
- **The captain may give orders to the prize master** as he goes ("tell Mr Lisle to make for Plymouth
  when he has her", "orders for the prize: keep company"), heard while the boat is alongside the ship or
  by hail. Otherwise the standing orders hold.

### PS2. The signals a prize crew knows by heart

The user's list (2026-12-11): the signals a prize crew would know by heart, written into the prize master's
orders before he goes. Each is a hoist at the sloop's main under the prize's pendant (PS2a), made from the
1796 book's flags; what is not in the book is agreed privately in the orders, as captains did for those
without the book.
- **Close me** (102): she makes for the sloop and heaves to within hail.
- **Heave to** (92): she heaves to where she is.
- **Follow me** (88, keep in my wake): she follows the sloop, a cable or two astern, as far as her sail
  lets her.
- **Sail a course and distance** (87 with a compass signal, then a number under the "number only"
  pendant): she steers the nearest of the 32 points for that many miles, then heaves to. The number after
  the course is agreed in her orders to mean miles; **with no number, three miles.** The signal midshipman
  says what he hoists: "West is the nearest point, sir: her pendant, eighty-seven and the west quarter flag,
  three with the number pendant."
- **Sail to port** (76 with the port's number): she makes sail for the port and is gone from the action;
  when out of sight she is "sent in", and counted taken. **With no port named, Plymouth**; Falmouth and
  Portsmouth may be named. She makes it home: recapture is not modelled (the user; on the roadmap, far
  down).
- **Keep distance from a vessel** (agreed in her orders: a private number, the vessel denoted, then the
  distance under the number pendant): she keeps at least that far from the vessel named, friend or enemy,
  bearing away from her when nearer and lying to when clear. **With no distance, one mile.** The vessel is
  denoted by her pendant if she is ours (the sloop, another prize), or else by the compass signal of her
  bearing from the sloop (the signal midshipman works it out and says so: "The Vigilante bears east-north-
  east of us, sir: I'll denote her by that").
- **Annul** (the Annul flag): the last signal is withdrawn; she does as she did before it.

### PS2a. Pendants, out of the captain's sight

Each prize is given a numbered pendant in her orders as she is taken (the first prize "pendant one", the
second "pendant two"; "all prizes" is the Rendezvous flag above the signal). The captain names her by her
name; the name becomes her pendant without his seeing it (the user, 2026-12-11). The god view shows which
pendant each prize carries.

### PS3. Sequences

The captain may say several in one order: "signal the Marie-Jeanne to steer west for three miles and heave
to", "all prizes make for Plymouth". The signal midshipman makes them as one hoist where the book allows
(a course and a distance), or one after another, each answered before the next goes up. He says what he
will hoist: "Her pendant, eighty-seven and the west quarter flag, and three with the number pendant, sir.
She'll heave to at the end of it by her orders."

### PS4. Seen, read, answered and obeyed

- **The same rule of sight as the boat:** the prize crew notice the hoist in 5 to 20 s if she is in sight;
  the prize master reads it in 10 to 30 s if the sloop's flags are not end-on to him and she is within
  reach of his glass (about a mile broadside on). Unanswered after a minute and a half, the signal
  midshipman says why: "Her flags blow straight toward us", "She is too far off for my glass".
- **The answer:** the British jack at her main, for a minute; the signal midshipman reports it ("The
  Marie-Jeanne answers, sir"), and the hoist comes down.
- **Obeyed** as her own crew would have sailed her. The level's merchants are chasse-marées, whose
  complement is six (`src/ship/classes/chasse-maree.ts`): a prize crew of five (three since T174, the user's choice) is near enough her own
  people, and a lugger's two or three sails need few hands (the user, 2026-12-11). She sets her sail plans
  at her class's own rate, and steers by the pilot's code as the cutter does (`navigateTo`).

### PS5. Signals to more ships

The prize's signals are the first use of a **general signal**: an addressee (a pendant, or "all") and a
list of steps, each a numbered signal of the 1796 book with its flags; and for each vessel that can read
signals, the **list she can read**: the cutter's (the boat's orders), a prize's (her written orders), and
later a consort's or a squadron's (the whole book). The boat's hoists today (the recall, the interrogative,
take possession) become entries in the cutter's list. A vessel asked for a signal not in her list does not
answer it, and the signal midshipman says so before it is hoisted: "That's not in the Marie-Jeanne's
orders, sir: she'd not know it."

### PS6. The order through the parser

- A new intent `{ kind: "signal-vessel"; to: string | "prizes"; steps: SignalStep[] }`, `SignalStep` one of
  `close`, `heave-to`, `follow`, `course` (degrees or a point; miles, three if left out), `port` (a port's
  name; Plymouth if left out), `keep-from` (a vessel; miles, one if left out), `annul`. The addressee guard
  (`addressee.ts`) passes it.
- The lexicon reads the plain forms ("signal the Marie-Jeanne to heave to", "signal the prizes to make
  for Plymouth", "signal Marie-Jeanne steer 270 for 3 miles", "signal the Deux Frères to keep two miles
  from the Vigilante", "signal the prizes to follow me"); Jev and the model read the rest at the
  re-record: a verb `signal_vessel` and a kind, with its steps in the details.

### PS7. What shows

The god view labels each prize with her orders in hand ("steering W, 2.1 miles to run, then heave to";
"making for Plymouth") and draws the hoists and her answer; `status` counts prizes sent in; the help's
signals topic and the player guide's first-command page tell the player what the prizes can be told.

## Work breakdown

1. PS1 and PS2's model: the prize master (an officer for a taken vessel, like the boat officer), his
   standing orders, his list, PS2a's pendants, and the duties: hove to, closing, following, steering a
   course for a distance, making for port (sent in), keeping distance from a vessel.
2. PS5's general signal: the hoist as an addressee and steps; the lists; the cutter's existing hoists moved
   onto it with the golden check unchanged.
3. PS4: seen, read, answered, obeyed; the prize crew's slow sail handling.
4. PS3 and PS6: sequences, the intent, the lexicon, the fixtures, the re-record entry; the guard.
5. PS7: the god view, status, help and the guide; the first command's demo checked at par.

## Not in this plan

- Recapture of a prize by her own people or by a French ship (the user: assumed not to happen for now; on
  the roadmap as later realism).
- The prize crew rejoining (signal 96 and the boat sent to fetch them), and burning or scuttling a prize
  (signal 22).
- Night and fog signals (guns, lights).
- Popham's code (from 1803: words and free text), for later levels.
- Prizes signalling first ("I want a boat", distress) beyond the answer.

## The user's answers (2026-12-11)

1. **Distance:** yes, the number after a course is agreed in her orders to mean miles; with none given,
   three miles.
2. **Ports:** as proposed; the prizes make port without recapture for the game's purposes. Recapture goes on
   the roadmap as later realism, far down the road.
3. **Orders to the prize master:** the standing orders are to keep two miles from the enemy once she is
   taken (the user, 2026-12-11). Changing them by hail is not asked for; the signals change them.
4. **Pendants:** yes; the name becomes the agreed pendant automatically, out of the captain's sight.
5. **More ships:** agreed: the general signal now, the cutter's and the prizes' lists; consorts with the full
   book when a level has a King's ship in company.
6. **Five men:** too harsh. The merchants of this era were rigged to need few hands, and these have a crew
   of about five themselves; a prize crew sails her as her own crew did.
7. **The signals** (the user's list): close me, heave to, follow me, sail course and distance (three miles
   if not given), sail to port (a default port), keep distance from a vessel, friend or enemy (one mile if
   not given). Written into PS2.

## As built (2026-12-11)

- **The prize master** is `Vessel.prize` (`PrizeMaster`, `src/orders/prizes.ts`), given by `takePrize` when the
  convoy's `PrizeBoarded` makes a vessel taken: the next pendant, standing orders, an empty queue. Absent on
  every other vessel, so games with no prize are unchanged (golden).
- **Duties** (`PrizeDuty`): `standing` (keep `STANDING_MILES`, 2, from the nearest armed enemy: not ours, not a
  prize, not a boat, armed, not beaten, not struck or taken), `heave-to` (bare poles, as the convoy's merchants
  lie to), `close` (the master's keep-station "close" to 1½ cables), `follow` (keep-station astern, 2 cables),
  `course` (her sail plan and the heading, the miles measured from where she began; then the queue, or heave
  to), `port` (the heading in `PORTS`, from the western Channel: Plymouth 355°, Falmouth 330°, Portsmouth 045°,
  ESTIMATES; sent in at `SENT_IN`, 6 miles from the sloop, `PrizeSentIn`), `keep-from` (bear away by the
  master's keep-station "separate" to the miles and a tenth, lie to when clear). Each is carried out by
  `issueOrder`, as the convoy orders its merchants; the master looks every 10 s.
- **The signal** is a hoist of kind `prize` on our ship (`signalPrizes`), its `to` (vessel ids) and `steps`
  kept on the hoist. The flags (`prizeFlags`): `pendant-1` to `pendant-6`, or `rendezvous` for all; numerals
  for 92, 102, 88, 87, 76 and 120 (the private "keep distance"); `compass-n/e/s/w` quarter flags; the miles
  and `number-pendant`; `annul`. The quarter flag stands for the 32 points' pendants, which are not drawn.
  A new signal to a prize hauls down one still flying to her.
- **Read** by each prize master as the cutter reads hers: noticed within reach of his glass (`inSight`), read
  5 to 20 and 10 to 30 s later by her own dice if `legible`; answered by a hoist of the `jack`
  (`PrizeAnswers`) and obeyed. Unread (or unseen, too far) after `UNANSWERED`, 90 s, the signal midshipman
  says why once (`PrizeSignalUnread`). Our hoist comes down 20 s after the last answer, the answers with it.
- **The order** is the deck intent `signal-vessel` (`to`: ids or "prizes"; `steps`), read by the lexicon
  (`readSignalVessel`, `readPrizeStep` in `src/command/deck-lexicon.ts`); a whole line that is one such signal
  is not split at "then" (`wholeSignalToVessel`). The addressee guard passes it only to our prizes. Answered by
  the signal midshipman (`prizeSignalAnswer`, `src/cli/deck.ts`), who names what he hoists and the nearest
  point. Jev's verb and the model's kind are queued (`WAITING_FOR_RERECORD`).
- **Shown:** the frame's `prize` (pendant and orders in words, `prizeWords`), drawn under her in the god view;
  `status` counts prizes sent in; the help topic `prize-signals`; the guide's "Signalling the prizes".
- **Differs from the plan:** PS5's general signal is the hoist's `to` and `steps` fields with a kind for the
  prizes, not yet a list of what each vessel can read; the cutter keeps its own hoist kinds. Folding the
  cutter's signals onto it is left for the first consort. Orders to the prize master by hail are not built
  (the user's answer: the standing orders and the signals).

