# Alerts: what is open, and the status panels keeping what matters (T145)

**Status:** built 2026-12-20 (ce, the strangers worktree), both pages, as below. The coordinator passed on the
user's request on 2026-12-20 (ticket T145, moved from 75 to ce). The god view's helpers are `hudAlertLines` and
`alertItems` in `tools/viz/src/words.ts`; its Alerts are under the Log panel's heading, not in a bar of their own.

## The user's words, verbatim

"I think we need a "noticed/alert" filter in the dialog box - so you can see the active alerts that are out there. And
really important ones go into the left hand status area (which is vastly more important than "Deux Freres is towing the
cutter" -- that seems like it doesn't belong in the left hand info status box?"

This applies to the deck page and the god view both.

## What an alert is

An alert is something open that wants the captain now. It comes from the game's own state, not from the lines in the
log, so it is open exactly as long as the game holds it open. There are four kinds (three until 2026-12-28):

- **A question.** An officer's question waiting for the captain's answer (`world.officers.inquiry`): "She'll rake us
  from astern, sir. Shall I send Mr Lisle to the after guns as well?". It carries its answers: "yes" and "no", or the
  two courses an either-or question names ("heave to", "wait"). It is open until it is answered, or until its officer
  closes it because its cause has passed.
- **A danger.** A matter of danger an officer has raised and that still stands (a finding of nature "danger" whose
  matter he has spoken of): shoal water ahead, standing into danger, a ship about to rake us. It stays open after the
  captain has said no to the officer's proposal, because the danger is still there. It closes when the officers no
  longer see it. It has no answer of its own: the captain answers it with an order.
- **The raid's council** (T242, P7). While it sits, its plan is a question of the first lieutenant's, answered by "carry on", a number or "belay"; with a
  thing in the plan being changed, the question is that thing and its answers the numbers of its choices (`councilOpen`, `src/cli/raid-deck.ts`).
- **The call for orders.** The clock stopped for the captain ("Your orders, sir?"), with no question open. Its answers
  are "resume" (and "next" when an order with an end is in hand) and "belay". It closes when the clock runs again.

- **What is laid before him** (2026-12-28, `all-on-the-page.md`, P6). An officer who tells the captain what may be done puts
  the order after it in brackets ("One light calls her off. (show one light)"). While the clock stands where he said it, his words are an
  alert, without the brackets and with a button for each order; it is not urgent, and the call for orders stands beside it. "(a; or b)" is a button
  for each; "(a; b)" is one order and then the other, and one button. Only words that the game would take as they stand make a button
  (`src/cli/laid.ts`), so a new line needs nothing but its brackets. What the first lieutenant asks there as a question, with one order to it, has a "no" beside the
  order, for as long as it lies there (2027-01-01). When a night's work is over, "stand out to sea" and "quit" are laid there too.

Each alert has the time it was raised (the question's or the matter's first telling, the stop's time), who raised it,
its words, and its answers, if it has any.

**Urgent** alerts are the ones that cannot wait: a danger; the call for orders; and a question about danger or strain,
or one the clock stopped for. A question that can wait (the spare topsails, a prize waiting for her boat out of the
fight) is open but not urgent.

**How alerts age.** They do not expire on a timer. Each is open while the game's state holds it open. A reask does not
make a second alert: one matter is one alert, with the time it was first raised.

## Where they are shown

- **The words pane, on both pages: an "Alerts" filter.** The deck's words bar gains an "Alerts" tab, with the number
  open. The god view's log gains the same two choices, "All" and "Alerts". Under "Alerts" the pane shows the open alerts
  in place of the log: each with its time, who raised it, its words, and a button for each answer. A button sends the
  answer through the order line, exactly as if typed, so it is kept in the command log and replays the same.
- **The left status panel, on both pages: urgent alerts first.** On the deck page that is the slate. On the god view it
  is the map's heads-up text, top left. Urgent alerts go at the top, marked, before the ship's own state.
- **Routine state of other vessels leaves the slate.** The line about our boat in another vessel's tow ("The cutter is
  in tow astern of the Deux Frères") is the case the user named. It moves out of the slate. It is still told in the log
  when it happens, and the terminal's `status` and the god view's Boats panel still show it. Our own boats' work
  (hoisting out, a boat away on an errand, overdue) stays, as it is the captain's own business.

## How it is built

- `alertsOf(session)` in the session (`src/cli/session.ts`, the CLI layer, as the answers' words live there): the
  open question, the call for orders, then the dangers. It is pure: it reads the session and draws nothing from the
  dice.
- The server sends `{ type: "alerts", alerts }` on both sockets when the list changes, and to a page when it connects.
  The pages draw from that alone.
- The perceived view (`perceive`, `src/present/view.ts`) marks a boats line that is another vessel's business as
  routine, so the slate can leave it out.
- Tests: `alertsOf` unit-tested through a session; the pages' pure helpers in `test/deck/words.test.ts` and
  `test/viz/words.test.ts`; a browser test on each page (the Alerts tab shows an open question with its answers, a
  click on "yes" answers it, and the slate or heads-up puts the alert first).
