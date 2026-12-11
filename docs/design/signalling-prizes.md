# Signalling the prizes, and signals to more ships

**Status:** a plan, for the user's go-ahead and answers (2026-12-11). Nothing in it is built. The
research is `docs/references/prize-signals.md`.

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
  every prize unless the captain changes them: lie to by the captor; the list of signals (PS2) and what
  each means; the port to make for if sent in; his answer, the British jack at the main.
- **The captain may give orders to the prize master** as he goes ("tell Mr Lisle to make for Plymouth
  when he has her", "orders for the prize: keep company"), heard while the boat is alongside the ship or
  by hail. Otherwise the standing orders hold.

### PS2. The signals a prize can read

Each is a hoist at the sloop's main with the prize's pendant above it (a numbered pendant given each prize
as she is taken: the first prize "pendant one", the second "pendant two"; "all prizes" is the
Rendezvous flag above). From the 1796 book, with the meaning written into the prize master's list:
- **92, heave to:** she heaves to where she is.
- **66, make sail:** she makes sail and stands on as she lay, or on the course last given.
- **87 with a compass signal, steer the course:** to the nearest of the 32 points (the signal midshipman
  says so: "West is the nearest point, sir: the west quarter flag, no pendant").
- **The same with a number, "for so many miles":** the numeral flags with the "number only" pendant, by
  the private agreement in her orders; then she heaves to (a course and a distance end hove to unless
  another order follows).
- **88, keep in my wake:** she follows the sloop, a cable or two astern, as far as her sail lets her.
- **102, close:** she makes for the sloop and heaves to within hail.
- **76 with the port's number, make for port:** she makes sail for the port in her orders (Plymouth,
  unless the captain named another), and is gone from the action: when out of sight she is "sent in" and
  counted taken.
- **96, rejoin:** the prize crew leaves her in the boat when the boat comes for them (a later piece; see
  Not in this plan).
- **Annul:** the last signal is withdrawn; she does as she did before it.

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
- **Obeyed** with what a prize crew of five can do: one sail plan at a time, set slowly (ESTIMATE: three
  times as long as a full crew), and nothing larger than topsails and courses in a merchant brig. She
  steers by the pilot's code as the cutter does (`navigateTo`).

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
  `heave-to`, `make-sail`, `course` (degrees, or a point, and miles), `wake`, `close`, `port` (a port's
  name), `annul`. The addressee guard (`addressee.ts`) passes it.
- The lexicon reads the plain forms ("signal the Marie-Jeanne to heave to", "signal the prizes to make
  for Plymouth", "signal Marie-Jeanne steer 270 for 3 miles then heave to"); Jev and the model read the
  rest at the re-record: a verb `signal_vessel` and a kind, with its steps in the details.

### PS7. What shows

The god view labels each prize with her orders in hand ("steering W, 2.1 miles to run, then heave to";
"making for Plymouth") and draws the hoists and her answer; `status` counts prizes sent in; the help's
signals topic and the player guide's first-command page tell the player what the prizes can be told.

## Work breakdown

1. PS1 and PS2's model: the prize master (an officer for a taken vessel, like the boat officer), his
   standing orders, his list, and the duties: hove to, steering a course for a distance, keeping in the
   wake, closing, making for port (sent in).
2. PS5's general signal: the hoist as an addressee and steps; the lists; the cutter's existing hoists moved
   onto it with the golden check unchanged.
3. PS4: seen, read, answered, obeyed; the prize crew's slow sail handling.
4. PS3 and PS6: sequences, the intent, the lexicon, the fixtures, the re-record entry; the guard.
5. PS7: the god view, status, help and the guide; the first command's demo checked at par.

## Not in this plan

- Recapture of a prize by her own people or by a French ship.
- The prize crew rejoining (signal 96 and the boat sent to fetch them), and burning or scuttling a prize
  (signal 22).
- Night and fog signals (guns, lights).
- Popham's code (from 1803: words and free text), for later levels.
- Prizes signalling first ("I want a boat", distress) beyond the answer.

## Questions for the user

1. **Distance.** The 1796 book has no signal for a distance. Proposed: the prize master's written orders
   agree that a number under the "number only" pendant, after a course, means miles. Is that acceptable,
   or should a distance be left out and the course held until the next signal?
2. **Ports.** Proposed: Plymouth by default, and Falmouth or Portsmouth if the captain names them, each
   only as a bearing to steer and "sent in" when out of sight. Recapture on the way is not modelled. Is
   that enough for now?
3. **Orders to the prize master.** Proposed: standing orders by default, and the captain may change them
   while the boat is alongside or within hail ("tell Mr Lisle to make for Plymouth"). Wanted now, or the
   standing orders alone at first?
4. **Pendants.** Proposed: each prize is given a numbered pendant as she is taken, and the player names
   her by her name; the signal midshipman picks the pendant. Agreed?
5. **More ships.** Proposed: build the general signal now, with the cutter's and the prizes' lists, and
   the full 1796 book for consorts when a level has a King's ship in company. Agreed?
6. **Five men.** Proposed: a prize crew sets one sail plan at a time, three times slower than her own
   crew, nothing above topsails and courses. Too harsh, or too kind?
