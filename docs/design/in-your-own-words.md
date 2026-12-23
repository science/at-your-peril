# In Your Own Words: letters and conversations in open text, read by Jev

Status: **the user's interview held 2026-12-22 ("What the user decided" below); nothing built.** It changes how the scenes of
`scenes-ashore-and-aboard.md` are played, and builds on the evening scene (T182), which the user has seen and likes.

## The user's direction (2026-12-22), in short

- Keep open text. The captain's letter is written and edited with the keyboard, whole or in part, and inked in ways
  of its own.
- The letter is then read and scored on several points ("how much does this letter promote the captain as responsible
  for the victory? the crew? the officers? good luck?"), and the relative scores set the admiral's answer.
- The answer may be put together from parts written beforehand.
- The same for conversations. The first is with the first lieutenant: does he want a recommendation for his step, more
  time in the Pelican, or a flag lieutenant's place? A plot line, a set of possible paths, and weights that decide
  which elements come in, with their changes to the world.
- Not a fixed "choose your own adventure".

## What the user decided (2026-12-22, by interview)

1. **The form is an interview:** a question, three written answers, or the player's own words. He may take one of the
   three as it stands, or edit it. An edit can carry it past a **cut score** on one of the scales, and so into an outcome
   none of the three would reach.
2. **No language model in the loop.** The outputs are written beforehand, in parts, on a grid of between three by three
   and six by six for each scene. The parts are laid together by Jev's scores on the different aspects of what was said.
   A model that answers freely may come later for a complex scene, "but let's see if that's ever called for".
3. **Work backwards.** First write what the admiral might say and how the world might differ. Then find what in the
   letter would bring each about. Then write the three answers and the scales.
4. **There are outcomes between the three answers, and outcomes nobody mentions,** reached only by what is written.
5. **A guardrail:** for words no officer could send, the clerk stops the captain once. If he insists, it goes, he is
   superseded, and the career ends, with the reload other endings have.
6. **The clerk works with the captain on the letter;** the three wordings are his.
7. **One matter at a time:** four or five short questions, the letter growing as they are answered, the whole read over
   before it is sealed.
8. **The writing stays as it is in the evening scene.** The captain's pen while it is composed; the clerk's fair copy, in
   a fine hand, when it is read again.
9. **The letter can change all four:** the *Gazette* and who is named; what he is given next; the truth coming out later;
   how his own people see him.
10. **Mr Ashby decides for himself, moved by the captain.** He comes leaning one way, can surprise, and can leave hurt.
11. **The trial of Jev is approved, up to $1.**
12. **Mr Ashby's talk is in an inn at Plymouth Dock, by the window,** with the harbour below (T208). The flagship he has been
    offered may lie in view, or get under way while he makes up his mind.
13. **Finished pictures of approved rooms go in the repository;** raw renders never.

## The idea in one paragraph

The player takes an answer or writes his own. Jev reads: it answers a set of closed questions about the text at once,
each with probabilities. Code decides: it puts Jev's answers beside what really happened and who is reading, and picks
the parts of the reply and the changes to the world. Every word the player reads back was written beforehand. Jev never
writes and never decides what happens.

## What Jev can and cannot do here

From `docs/references/jev.md`:

- **It suits this.** One request carries one text and any number of questions, answered separately and at once. A
  *score* question places the text on a scale of described levels and gives a probability for each. A *yes or no*
  question gives one probability.
- **It is literal, and it cannot count.** So levels are described in words, never "1 to 3", and numbers (killed, guns,
  length) are read by code.
- **It is weak at reasoning in steps.** So it is never asked "is this letter honest?". It is asked "does the letter say
  that the lugger escaped?", and code compares that with the log.
- **It cannot write.** A reply can only acknowledge what we foresaw. This is the main risk of the design, and "Not
  seeming deaf" below is about it.

**Cost, as measured in the trial:** a letter with twelve questions is about 1,300 tokens, or $0.00006 at the price in the
note, and is answered in about a third of a second.

## Part 1. The letter

### The admiral's answer first: the grid

Sir Edmund's answer opens on the day's result, which the log decides. Then it takes one part from each row. The columns
are what the letter may be read as.

- **Whose victory it was:** the captain's own; his officers'; the people's; fortune's; fairly shared.
- **His manner:** too humble; plain; boastful.
- **What went wrong:** owned; mentioned but excused, or laid on another; left out; denied.
- **What he asks:** nothing; something for Mr Ashby; something for the ship; something for his people (the widows, the
  wounded; added 2026-12-23, when a test player asked it and was answered about the yard); something for himself.
- **The dead:** felt; listed in form; not mentioned.

Twenty parts, with two or three wordings each by the day's result: about fifty short pieces of writing. The rows make
900 different answers for each result of the day. A few **pairs** have a part of their own, because the two together say
more than either: a boast with the lugger's escape left out; the credit given away with the fault owned.

**What each part does to the world:**

- **The *Gazette*:** plain or fairly shared, and nothing denied, is printed whole; boastful is cut down by the
  Admiralty's Secretary; denied is not printed. An officer named in print is nearer his step, and that is what brings
  Mr Ashby to ask for a word.
- **What he is given next:** Sir Edmund's regard and whether he trusts the captain's word set the next mission's terms:
  men and boats lent or refused, a free hand or close orders, a quick refit or a slow one.
- **The truth coming out:** a matter left out or denied is kept as an open thread. It reaches Sir Edmund later by a
  prisoner, another ship or the sloop's own log, and costs more than telling it would have.
- **His own people:** the officers and the crew hear what he wrote. Credit kept costs him aboard. Credit given away
  gains there, and Sir Edmund wonders what the captain himself did.

All of these are ESTIMATE until played.

### Writing it

The clerk, Mr Kitto, sits with his pen and asks, a matter at a time:

1. **How shall it be told?** Plainly; fully; modestly.
2. **To whom is it owing?** Three wordings by the day: his officers, the people, or every man his duty.
3. **What went wrong,** if anything did. Own it; explain it; leave it out.
4. **The dead,** if there were any. In form; or a line of his own.
5. **Shall anything be asked?** Nothing; for Mr Ashby; for the ship.

At each he may take a wording by its number, edit it on the paper, or write his own. The three reach only some of the
columns: no clerk offers a boast, or a denial, or a request for himself. Those are reached by the captain's own words.
When it is done the whole letter lies there to be read over and touched once more. Then it is copied fair, signed,
folded and sealed as in the evening scene.

### Reading it: the rubric

- **Credit,** four scales: to himself, to his officers, to the people, to fortune or Providence. Each has levels in
  words, for example "does not mention the crew's part", "gives the crew a share of the credit", "gives the crew the
  chief credit". **What counts is how they stand to one another,** as the user asked.
- **Manner,** four scales: plain or ornate, modest or boastful, respectful or insolent, feeling shown for the dead.
- **Each officer named** in the text (found by code): is he praised, blamed, or only mentioned?
- **Requests:** does it ask for a promotion, a refit, men, leave, a cruise?
- **Blame:** does it blame another for what went wrong; does it take the fault on himself?
- **Claims,** a yes or no for each fact of the day that matters: that the brig struck, that the lugger escaped, that a
  prize was retaken, that guns were fired under false colours. Code sets each against the log and marks it *told*,
  *left out* or *false*.
- **Could an officer send it?** Insult, threat, modern abuse and nonsense each have a question of their own. If one is
  plainly so, the clerk says "I cannot put that to Sir Edmund, sir", and the captain may mend it. If he insists, it
  goes, and he is superseded. Jev's bar for this is set high, so that a stiff or an odd letter is never taken for a mad
  one.

**Where the cuts fall.** Each scale runs from 0 to its highest level, and a cut is the point on it where one column gives
way to the next. The clerk's own wordings are scored first and must stand well inside their columns. The cuts come from
the trial, not from a guess.

The result is one small record, the **reading**, kept in the career with the letter. The same text always gives the
same reading, so a reload changes nothing.

### Answering it

- Each row gives its part, by the column the letter falls in. Code drops a row with nothing worth saying and keeps the
  answer to four paragraphs.
- **Each correspondent has his own tastes.** Sir Edmund likes a short plain letter and a fault owned, and distrusts a
  man who praises himself. D'Auvergne likes discretion. The Admiralty's Secretary cares for form. The rubric is shared;
  the tastes and the parts differ.
- **The answer comes three weeks later,** so what was left out may have reached him another way.
- Most parts serve later missions; what is new for each is the day and its facts.

## Part 2. The conversation

### How it goes

1. The other man speaks: a few lines, written beforehand.
2. The captain takes one of three written answers, edits it, or types his own.
3. Jev reads it: what he is doing (asking, advising, promising, pressing, ordering, putting off, joking, changing the
   subject), which of the scene's **topics** he touched, and the scene's own scales.
4. Code adds that to the running account of the conversation and picks the next **moment**.
5. After four to seven exchanges the matter settles, or the man takes his leave.

A **moment** is a small written piece with a condition: something he admits, a memory, a question back, a flash of
temper. A conversation has perhaps twenty and a player meets five or six, so two players hear different scenes. Some
moments bring a change to the world with them.

### Not seeming deaf

- His reply has two halves. The first answers what was just said, by topic and kind ("A flagship, sir? I have thought of
  it."). The second moves the scene on.
- Each scene has about fifteen topics, drawn from trial conversations and widened from the journals of play.
- When Jev is unsure he asks, in character: "I don't take your meaning, sir."
- When the captain talks of something outside the scene, he answers briefly and comes back to it.

### The first lieutenant's scene

In the inn above the dockyard. Mr Ashby has read the letter and the *Gazette*. He does not know what he wants, and says so late or not at all.

- **What pulls on him:** ambition, loyalty to the ship, doubt of himself, and money at home. Their starting strength
  comes from the career: his regard, whether the letter praised him, how the day went, the men lost.
- **What the captain moves:** each pull, by what he says; and Mr Ashby's trust, by whether what he says agrees with what
  he wrote. A captain who tells him he did splendidly, and left him out of the letter, is caught in it.
- **Where it can end:**
  - **Recommended for his step.** He is made commander if the admiral thinks well of the captain, or waits, hoping.
  - **He stays,** glad to, and better at his work for having been told what he lacks.
  - **A flag lieutenant's place.** He goes to an admiral's elbow, and may be a friend there years on.
  - **He goes away hurt,** and applies for another ship.
- **What changes:** who is first lieutenant in the next mission and how skilled he is, promises in the ledger that fall
  due, his later letters, and what the wardroom thinks.

**His side first, as a grid:** what he says of the letter (praised in it, named, left out, blamed); how far he believes
the captain (believes him, doubts him, has caught him out); what he lets out about himself (the money, the doubt, the
offer he has had, nothing); what he asks for (your word to Sir Edmund, your honest opinion, time); and the end.

The four ends are the plot. The weights choose among them, and the moments on the way differ. This takes the place of
the numbered choices in `scenes-ashore-and-aboard.md`; its people, period and replacements stand.

### Later scenes that suit it

- A letter to the family of a man killed. The admiral already tells him to write these in his own hand.
- His defence at a court martial, for the sloop or the gold lost: open text where it matters most.
- The interview in the flagship, where he may ask for things or talk himself out of them.
- A captured French captain at dinner, who may let something slip.
- The prize agent, the defaulter and the pressed man, already designed.

## Without a key, and in tests

- **The three written answers need no key.** Each carries its own reading, so taking one asks nothing of Jev. Without a
  key only editing is lost. The game plays offline, and answers and consequences have one path, not two.
- Tests use recorded answers, as orders do.
- The page tells the player, once, that what he writes is sent to Jev to be read.

## The trial (W0, done 2026-12-22)

In full in `docs/review/jev-letter-trial/README.md`. In short: **the letters can be built on; the conversation's questions
need another round first.** Credit is better read by one question ("to whom does it give the chief credit?") than by
comparing four scales. Boasting and humility are two questions, not the ends of one, because Jev takes a fault owned for
humility.

## The build in steps

- **W0. The trial:** done.
- **W1. The reading:** the rubric in code, claims set against the log, recordings, and the numbered choices writing the
  same record.
- **W2. The admiral's answer** from parts, with a test that reports parts that never come up and letters that read alike.
- **W3. The paper:** the clerk's questions, editing a wording on the sheet, the captain's pen and the fair copy, in the
  evening scene's cabin.
- **W4. In the career:** the evening after the first command, from any day's real result, in the game and not beside it.
- **W5. The conversation,** after a second trial of its questions, in the terminal first, with Mr Ashby's scene whole.
- **W6. Mr Ashby in the inn** (T208): the second room, with him at the table.
- **W7. The next scenes,** by the user's choice.

W0 to W2 need no pictures and could be one session's work; W3 and W6 are the page's.

## Decided here (for the user to overrule)

1. The grid's rows, columns and effects above.
2. No dice: the same words to the same man in the same career bring the same answer.
3. No score is ever shown. The player learns how he was read from the answer.
4. A letter sent is sent. There is no undo.
5. The captain's words are kept in his papers as he wrote them.
