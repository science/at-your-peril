# The master's close orders: the weather gauge, her on our beam, and raking her

Task 4 of the first command's close work (the user's direction, 2026-12-11, through the
define-captain-chart-design session). Three orders for a captain working his ship against another:
"take the weather gauge", "keep her on our beam" and "cross her stern and rake her". The master's
close work they build on is `src/crew/station.ts` (Q6, Q8 and Q9 of the overnight questions, in
`decisions.md`, 2026-12-11). Status: being built in the first-command worktree.

## Why these three

In a single-ship action of the period the windward ship chose when and how to close. The weather
gauge let her bear down when she liked, and kept her own smoke from blinding her gunners. Once
engaged, captains held the enemy abeam, where every gun of the broadside bears and none of hers can
rake. The prize was to cross her stern: a broadside fired down her length from aft, through the
thinnest timbers of a ship, does the most harm and takes none in return. The player could not
order any of these in words.

## The orders

1. **"Take the weather gauge"** (of her; "get to windward of her", "gain the wind of her", "weather
   her"). A new intent, `gauge`, with a target, and a range when one is named.
   - The master keeps station directly to windward of her, three cables off unless a distance is
     named: a station whose bearing off her bow is worked again each step from the wind
     (`StationOrder.weather`).
   - He beats up to it as he would to any station to windward.
   - Arrived, he says so: "We have the weather gauge of the Vigilante, sir: three cables to windward
     of her." He holds it, as a station, until the next order.
   - No vessel named, the enemy in sight, as other station orders read "her".
2. **"Keep her on our beam"** ("keep the brig abeam", "hold her on our beam", "keep abeam of her").
   No new intent: it is `keep-station` on her beam, on the side we are now, at the range she is now
   (to the half cable, at least a cable), unless a range is named. On parallel courses, her beam is
   ours. Fixture lines for the lexicon only; Jev and the model already know `keep-station`.
3. **"Cross her stern and rake her"** ("rake her", "cross her stern", "pass under her stern and
   rake her"). A new intent, `rake`, with a target.
   - The master steers to cross her wake close under her stern, half a cable astern of her, from the
     quarter we are on to the other. If we are forward of her beam he first works round onto her
     quarter, so as never to cross her bows (the chase's leg, moved each step: `how: "rake"`).
   - With the guns run out, they are laid on her and fire as they bear (`setGunTarget` and
     `fireAsTheyBear`, `src/orders/firing.ts`), so the broadside goes into her stern as we cross.
     With the guns not ready, the crossing alone, and the first lieutenant says so, as for any order
     to fire.
   - Crossed, he says "We've crossed her stern, sir", the order is done, and he holds the course.
   - Refused for a vessel that is not a ship, and for one not our enemy (`armedEnemy`,
     `src/orders/enemies.ts`): "She's no enemy of ours, sir."

## Engage (ticket T6)

The user (2026-12-11): "engage means attack and fire at will, but if outside of gun range would also
mean 'close to gunnery range' then turn to fire", closing on her quarter. "Engage her", "attack the
brig", "engage the enemy" read `{ kind: "fire", how: "engage", target? }` (the deck lexicon). Answered
on deck (`engageAnswer`, `src/cli/deck.ts`): fire as they bear on her; if she is beyond our broadside's
reach (`reachOf`: the carronades', if the broadside is carronades), the master closes her
(`keep-station`, mode close, `engage: true`) to two cables or 0.6 of the reach, whichever is less, on her
quarter by Q8's rule; there the close becomes a station on her beam, on our side, at that range
(`followStation`, `src/orders/world.ts`). "Fire at will" stays fire as they bear alone.

## The parser

Every order goes through it (decided 2026-12-07). For each new intent: the `Intent` in
`src/orders/directive.ts`, a lexicon frame in `src/command/lexicon.ts`, fixture lines in
`test/command/fixtures/commands.json` (the lexicon tier now; Jev and the model in the paid run), the
reply's check in `src/command/reply.ts`, the acknowledgement in `src/cli/session.ts` and
`src/present/view.ts`, and an entry in `docs/review/rerecord-queue.md`. The kinds `gauge` and `rake` go
into `WAITING_FOR_RERECORD` (`test/command/coverage.test.ts`). The Jev verbs and model kinds are not
added here: the paid re-record adds them, once every session's orders are in.

## Steps, each test-first

1. "Keep her on our beam": the lexicon frames and the present range.
2. "Take the weather gauge": the intent, the station to windward, the report on arrival.
3. "Cross her stern and rake her": the intent, the crossing, the guns, the report, the refusals.
4. Help (`station` topic) and the guide (`docs/player/station-keeping.md`), the handoff, the queue.

## As built (2026-12-11)

- Gauge: `compileIntent` gives `keep-station` with `weather: true` and `at` from the wind;
  `followStation` works the bearing again each step from the mean wind and her heading. The OnStation
  report reads "We have the weather gauge of ...". Test: from four cables to leeward of a French frigate
  steering east, he is three cables to windward of her within 45 minutes.
- Rake: the `chase` order with `how: "rake"` (`rakeLeg` in `src/orders/chase.ts`), in three parts (out
  on our quarter while forward of her stern; up on that quarter a cable and a half out, just abaft her
  stern; across). `Order.rake` holds the side begun on, the guns' state and the parts; done when he is
  abaft her and half a cable out on her other side. The guns are laid on her and fire as they bear when
  issued, if run out under our own colours (`rakeGuns`, `src/orders/orders.ts`). Test: from her weather
  quarter he crosses within two cables of her, never on her starboard side forward of her centre, with
  shots fired and no contact, within half an hour.
- Beam: lexicon frames only.
- Engage: as above. Tests in `test/orders/close-orders.test.ts`.

## Defaults chosen without the user (for review)

- The gauge is taken at three cables to windward. A period captain might hold it further off, out
  of her reach, until he chose to bear down.
- "Keep her on our beam" holds the present range rather than a fixed one.
- The rake crosses at half a cable astern: close enough to fire into her stern windows, not so close
  as to foul her rudder or her boats.
- "Engage" closes to two cables (or 0.6 of the broadside's reach, if less), then keeps her on our beam,
  rather than turning across her quarter to fire.
