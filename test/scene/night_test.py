"""The night's runner (tools/scene/night) without Unreal, Blender or the paint: every stage is played by a small script that writes what the real one would. Run by night.test.ts."""
import json, os, struct, sys, tempfile, time, unittest

HERE = os.path.dirname(os.path.abspath(__file__)); CODE = os.path.abspath(HERE + "/../.."); sys.path.insert(0, CODE + "/tools/scene/night")
import guards, night, pages, plan, words

BOOK = plan.Book(
    shots={"two": {"room": "supper", "front": True, "state": "far", "men": [{"man": "Old", "pose": "lap", "him": [0, 1]}, {"man": "New", "pose": "eating", "him": [1, 1]}]},
           "one": {"room": "supper", "man": "Old", "pose": "lap", "him": [0, 2], "state": "far"}, "also": {"room": "supper", "man": "Old", "pose": "lap", "him": [0, 3]}, "inn-one": {"room": "inn", "man": "Old", "pose": "lap", "him": [0, 2]}},
    cards={"people": {}, "pictures": {n: {"title": n, "place": "cabin", "seen": "They talk.", "size": "3840x2160"} for n in ("one", "two", "also", "inn-one")}},
    cast={"Old": {"who": "old", "cut": "civil", "portrait": "face-old"}, "New": {"who": "new", "cut": "civil"}}, recipes={"New"}, cuts={"civil"}, poses={"lap", "eating"}, worn={"New": ["cap"]}, lights={"supper": ("candle", "lamp")})
PNG = b"\x89PNG....\0\0\0\0IEND\0\0\0\0"      # its eight bytes, and its end mark


def exr(short=0):
    head = struct.pack("<II", 20000630, 2) + b"compression\0compression\0" + struct.pack("<iB", 1, 0) + b"dataWindow\0box2i\0" + struct.pack("<i4i", 16, 0, 0, 0, 1) + b"\0"
    a = len(head) + 16; return (head + struct.pack("<2Q", a, a + 12) + (struct.pack("<ii", 0, 4) + b"1234") + (struct.pack("<ii", 1, 4) + b"1234"))[:-short or None]


def put(path, what=None):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f: f.write(what if what is not None else exr() if path.endswith(".exr") else PNG if path.endswith(".png") else b"{}")


class Case(unittest.TestCase):
    def setUp(self):
        t = tempfile.TemporaryDirectory(prefix="night-"); self.addCleanup(t.cleanup); self.d = t.name; self.n = night.Night("n1", main=self.d + "/main", ue=self.d + "/ue", book=BOOK); self.p = self.n.p; os.makedirs(self.n.f)
        put(self.p.content + "/Cine/Old/BP_Old.uasset"); put(self.p.work + "/Old-joints.json"); put(self.p.raw + "/stills/spent.jsonl", b""); self.list("one", "two")
        for f in ("face-old", "supper-table.e"): put(f"{self.p.painted}/{f}.png")
    def list(self, *names, **more): put(self.n.path("list.json"), json.dumps({"pictures": {**{n: {} for n in names}, **more}}).encode())
    def say(self, stop, name, say="good", **more):
        with open(self.n.path("verdicts.jsonl"), "a") as f: f.write(json.dumps({"stop": stop, "name": name, "say": say, **more}) + "\n")
    def keys(self): return [s.key for s in self.n.look()[1]]
    def do(self, *kinds):
        """Everything of these kinds that can be done is done, as by the real thing."""
        for s in self.n.look()[1]:
            if s.kind in kinds: [put(o) for o in s.out]


class ThePlan(Case):
    def test_a_new_face_is_seen_before_it_is_made_and_made_for_film_only_when_the_small_tries_are_good(self):
        self.assertEqual([k for k in self.keys() if k.split()[0] in ("sheet", "made", "film")], ["sheet New (1)"])
        self.do("sheet"); w, todo, held, look = self.n.look(); self.assertEqual(look["faces"][0][:2], ("New", 1)); self.assertNotIn("made New", self.keys())
        self.say("faces", "New"); self.assertIn("made New", self.keys()); self.assertNotIn("film New", self.keys())
        self.do("made", "coat", "worn"); self.do("try"); self.say("tries", "two"); self.assertIn("film New", self.keys())
    def test_what_is_done_already_is_not_done_again(self):
        self.assertIn("coat Old lap", self.keys()); self.do("coat"); self.assertNotIn("coat Old lap", self.keys())
    def test_the_photograph_waits_for_the_small_try_and_goes_room_then_people_then_developed(self):
        self.list("one"); self.assertEqual(self.keys(), ["coat Old lap", "try one (1)"]); self.do("coat", "try"); self.say("tries", "one")
        self.assertEqual(self.keys(), ["room one (1)", "still one (1)", "man Old in supper (n1): one"]); w, todo, _, _ = self.n.look(); self.assertEqual([s.kind for s in plan.ready(todo, w)], ["room"])
        self.do("room"); w, todo, _, _ = self.n.look(); self.assertEqual([s.kind for s in plan.ready(todo, w)], ["man"]); self.do("man"); self.assertEqual(self.keys(), ["still one (1)"])
    def test_a_photograph_sent_back_is_taken_under_a_new_name_with_the_layers_of_those_who_were_right(self):
        self.list("two"); put(self.p.content + "/Cine/New/BP_New.uasset"); put(self.p.work + "/New-joints.json"); self.do("coat", "worn", "try"); self.do("try"); self.say("tries", "two"); self.do("room"); self.do("man", "still"); self.assertEqual(self.keys(), [])
        self.say("stills", "two", "again", why="his hand", only=["New"]); self.assertIn("link two Old (2)", self.keys()); man = [s for s in self.n.look()[1] if s.kind == "man"]; self.assertEqual([s.what for s in man], ["New in supper (n1.2): two"])
        self.assertTrue(all("/n1.2/" in o for s in man for o in s.out))
    def test_a_picture_that_was_cut_short_is_not_taken_for_one_that_is_done(self):
        self.list("one"); self.do("coat", "try"); self.say("tries", "one"); self.do("room", "man"); f = f"{self.p.stills}/n1/man/one.away.exr"; self.assertTrue(plan.whole(f)); put(f, exr(3)); self.assertFalse(plan.whole(f)); self.assertIn("man Old in supper (n1): one", self.keys())
    def test_the_big_plain_pictures_are_made_on_the_card_when_the_night_is_told_so(self):
        import unittest.mock as mock
        self.list(plain={"how": "scene", "set": "week", "seen": "A beach."}); put(self.p.night + "/try/1/plain.png"); self.say("tries", "plain")
        def scene(where):
            with mock.patch.dict(os.environ, {"NIGHT_SCENES": where}): return next(s for s in self.n.look()[1] if s.kind == "scene")
        self.assertEqual(scene("").lane, "cpu"); s = scene("card"); self.assertEqual((s.lane, s.run[0][1].get("CARD"), "CUDA_VISIBLE_DEVICES" in s.run[0][1]), ("card", "1", False)); self.assertIn("/tmp/ayp-unreal.lock", s.run[0][0])
    def test_a_picture_is_whole_though_unreal_writes_its_own_notes_behind_the_end_of_it(self):
        chunk = lambda k, d: len(d).to_bytes(4, "big") + k + d + b"\0\0\0\0"; png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", b"0" * 13) + chunk(b"IDAT", b"1" * 5000); f = self.d + "/a.png"
        put(f, png + chunk(b"IEND", b"")); self.assertTrue(plan.whole(f)); put(f, png + chunk(b"IEND", b"") + b"n\0e\0x\0t\0" * 9); self.assertTrue(plan.whole(f)); put(f, png); self.assertFalse(plan.whole(f)); put(f, png[:-900]); self.assertFalse(plan.whole(f))
    def test_a_coat_begun_and_never_ended_is_not_worn(self):
        self.list("one"); s = self.n.look()[1][0]; self.n.note("begun", key=s.key, out=s.out); self.do("coat"); self.assertIn("coat Old lap", self.keys()); self.n.note("done", key=s.key); self.assertNotIn("coat Old lap", self.keys())
    def test_what_failed_twice_is_set_aside_and_the_others_go_on(self):
        for _ in range(2): self.n.note("failed", key="try two (1)", kind="try", names=["two"])
        put(self.p.content + "/Cine/New/BP_New.uasset"); w, todo, held, _ = self.n.look(); self.assertIn("failed twice", held["two"]); self.assertNotIn("try two (1)", self.keys()); self.assertIn("try one (1)", self.keys()); self.n.note("retry", names=["two"]); self.assertIn("try two (1)", self.keys())
    def test_a_picture_that_cannot_be_made_says_why_before_anything_is_begun(self):
        self.list("one", "inn-one", "nobody"); held = self.n.look()[2]; self.assertIn("not lit by its own probe", held["inn-one"]); self.assertIn("no shot", held["nobody"]); self.assertNotIn("one", held)
    def test_another_light_at_the_same_place_wants_a_new_word(self):
        self.list("one"); self.do("coat", "try"); self.say("tries", "one"); put(f"{self.p.stills}/probe/{plan.probe_of('supper', BOOK.shots['one'])}.state", b"near"); self.assertIn("new word in `probe`", self.n.look()[2]["one"])
    def test_a_new_person_is_painted_alone_first_and_the_scenes_wait_for_that(self):
        self.list("two", **{"face-new": {"how": "head", "man": "New"}}); put(self.p.content + "/Cine/New/BP_New.uasset"); put(self.p.work + "/New-joints.json")
        for k in ("coat", "worn", "try"): self.do(k)
        self.say("tries", "two"); [self.do(k) for k in ("room", "man", "still", "head", "port")]; self.say("stills", "two"); self.say("stills", "face-new"); w, todo, _, _ = self.n.look(); self.assertEqual([s.what for s in plan.ready(todo, w)], ["face-new (1.1)"])
        # He is painted, and the scene still waits, until the eye has said that it is he; and then it is painted beside that one which was good, and not beside the first.
        def ready(): w, todo, _, _ = self.n.look(); return [s.key for s in plan.ready(todo, w)]
        def paint(job, name): put(f"{self.p.night}/jobs/{job}.json", json.dumps({"size": "1536x1536", "pictures": {name: {}}}).encode()); put(f"{self.p.painted}/{name}.png")
        paint("face-new.1.1", "face-new"); self.assertEqual(ready(), []); self.say("paintings", "face-new", "again", why="too old"); self.assertEqual(ready(), ["words face-new (1.2)"])
        paint("face-new.1.2", "face-new.b"); self.assertEqual(ready(), []); self.say("paintings", "face-new"); self.assertEqual(ready(), ["words two (1.1)"]); self.assertEqual(plan.portraits(self.p, self.n.look()[0], plan.read_list(self.n.path("list.json")), BOOK.cast), {"new": "face-new.b"})


class Tonight(unittest.TestCase):
    """The list of the wounded, Jersey and the breakfasts (tools/scene/night/lists/tonight.json) against the shots, the cards, the figures, the clothes and the sets as they are."""
    def setUp(self):
        t = tempfile.TemporaryDirectory(prefix="tonight-"); self.addCleanup(t.cleanup); self.list = plan.read_list(CODE + "/tools/scene/night/lists/tonight.json"); self.n = night.Night("t", main=t.name + "/main", ue=t.name + "/ue"); os.makedirs(self.n.f); self.book = plan.Book.read(CODE)
        with open(self.n.path("list.json"), "w") as f: json.dump(self.list, f)
    def test_nothing_in_it_is_held_back_for_want_of_a_shot_a_card_a_recipe_a_cut_or_a_posture(self): self.assertEqual(self.n.look()[2], {})
    def test_every_plain_picture_has_its_camera_and_its_making(self):
        code = open(CODE + "/tools/scene/blender/shots/hurt.py").read()
        for n, more in self.list["pictures"].items():
            if more.get("set") == "hurt": self.assertIn(f'"{n}": view(', code); self.assertIn(f"def _{n.replace('-', '_')}():", code)
    def test_every_look_that_is_asked_for_is_in_the_book_of_looks(self):
        faces = open(CODE + "/tools/scene/unreal/faces.py").read(); book = self.book
        for n in self.list["pictures"]: [self.assertIn(f'"{m["look"]}": dict(', faces) for m in plan.men_of(book.shots.get(n, {}))]
    def test_the_surgeon_has_his_coat_off_only_when_he_works(self):
        c = self.book.cast["RennieTwo"]; self.assertEqual([plan.cut_of(c, "wiping"), plan.cut_of(c, "tying"), plan.cut_of(c, None)], ["civil", "shirt", "civil"])
        cuts = {s.key: s.run[0][0][-1] for s in self.n.look()[1] if s.kind == "coat"}; self.assertEqual(cuts["coat RennieTwo tying"], "shirt"); self.assertEqual(cuts["coat RennieTwo wiping"], "civil")


class ANight(Case):
    """The whole of it, with stages that take no time."""
    def runner(self, **more):
        real = plan.stages; me = self
        def played(*a):
            todo, held, look = real(*a)
            for s in todo:
                if s.kind != "words": s.run = [([sys.executable, "-c", f"import sys; sys.path.insert(0, {HERE!r}); import night_test as t; [t.put(o) for o in {s.out!r}]" + (f"; open({me.p.raw + '/stills/spent.jsonl'!r}, 'a').write('{{\"name\":\"{s.what}\",\"cost\":0.1}}\\n')" if s.kind == "paint" else "")], {}, me.d)]
            return todo, held, look
        plan.stages = played; self.addCleanup(lambda: setattr(plan, "stages", real)); sheet = pages.sheet
        def shown(folder, stop, k, items, *_): put(f"{folder}/look-{stop}-{k}.json", json.dumps([[x[0], x[1]] for x in items]).encode()); return f"{folder}/look-{stop}-{k}"
        pages.sheet = shown; self.addCleanup(lambda: setattr(pages, "sheet", sheet)); self.lines = []; self.shut = []
        return night.Runner(self.n, **{"until": time.time() + 36000, "money": 1, "say": lambda s, flush=0: self.lines.append(s), "why": lambda *_: [], "plays": lambda: None, "shut": lambda: self.shut.append(1), **more})      # never the real one: on 2026-12-30 this test closed the Unreal of the night that was running
    def play(self, r, turns=400, eye=lambda stop, name: "good"):
        end = time.time() + 120          # turns in which something is still at work are not counted, for the machine may be full of other tests
        while turns > 0 and time.time() < end:
            if not r.turn(): return True
            turns -= not r.busy
            if not r.busy:
                for stop, names in self.n.waiting(self.n.look()[3]).items():
                    for x in names: (v := eye(stop, x)) and self.say(stop, x, v)
            time.sleep(.02)
        return False
    def test_on_the_processor_alone_goes_on_beside_the_users_game_and_begins_nothing_on_the_card_and_no_painting(self):
        self.list("one", plain={"how": "scene", "set": "week", "seen": "A beach."}); r = self.runner(plays=lambda: "the user's game is open", why=lambda s, *_: ["the user's game is open"], processor=True)
        self.assertTrue(self.play(r), self.lines); self.assertTrue(os.path.exists(f"{self.p.stills}/n1/plain.png")); begun = [l.split("begins ")[1].split(" (")[0] for l in self.lines if "begins" in l]; self.assertEqual(begun, ["coat Old lap", "try plain", "scene plain"])
    def test_goes_from_the_list_to_the_paintings_and_ends(self):
        r = self.runner(); self.assertTrue(self.play(r), self.lines); self.assertTrue(os.path.exists(f"{self.p.painted}/two.png")); self.assertEqual({s.split("-")[1] for s in self.n.sheets()}, set(plan.STOPS)); self.assertAlmostEqual(self.n.spent(), .2)
    def test_paints_nothing_over_and_stops_at_the_nights_money(self):
        put(f"{self.p.painted}/one.png"); self.list("one"); r = self.runner(money=.05); self.play(r, 60); self.assertFalse(os.path.exists(f"{self.p.painted}/one.b.png")); self.assertTrue(any("money" in l for l in self.lines), self.lines)
        r = self.runner(money=1); self.assertTrue(self.play(r)); self.assertTrue(os.path.exists(f"{self.p.painted}/one.b.png")); self.assertEqual(open(f"{self.p.painted}/one.png", "rb").read(), PNG)
    def test_waits_for_the_eye_and_does_meanwhile_what_does_not_hang_upon_it(self):
        r = self.runner(); self.play(r, 80, eye=lambda stop, name: "good" if name != "two" else None); self.assertTrue(os.path.exists(f"{self.p.painted}/one.png")); self.assertFalse(os.path.exists(f"{self.p.stills}/n1/two.png"))
    def test_the_figures_for_film_are_made_all_at_one_sitting_and_nothing_else_is_begun_before_or_beside_them(self):
        S = lambda kind, what, lane, mb, **k: plan.Stage(kind, what, lane, 1, mb, [self.d + "/" + what], [], [(["sleep", "30"], {}, self.d)], [what], **k); todo = [S("coat", "c", "cpu", 3000)]; real = self.n.look
        self.n.look = lambda: (plan.World(), list(todo), {}, {x: [] for x in plan.STOPS}); no = [None]; r = self.runner(why=lambda s, *_: [no[0]] if no[0] and s.kind == "film" else []); self.addCleanup(lambda: r.close("the end of the test"))
        r.turn(); self.assertEqual([b[0].what for b in r.busy.values()], ["c"]); todo += [S("room", "r", "card", 7000), S("film", "A,B", "card", plan.FILM)]
        r.turn(); self.assertEqual([b[0].what for b in r.busy.values()], ["c"])                       # the card is free, and is kept for them until the coat is cut
        r.close("the coat is cut"); todo.pop(0); r.turn(); self.assertEqual([b[0].what for b in r.busy.values()], ["A,B"]); todo.append(S("coat", "d", "cpu", 3000)); r.turn(); self.assertEqual(list(r.busy), ["card"])
        self.assertEqual(self.shut, []); r.close("stopped"); self.assertEqual(self.shut, [1]); no[0] = "it would lie over the backup"; r.turn(); self.assertEqual({b[0].what for b in r.busy.values()}, {"r", "d"})      # what keeps them back is not of our making, so the others go on
    def test_goes_on_when_the_cards_could_not_be_read_for_a_moment(self):
        r = self.runner(); turns = []
        def turn():
            turns.append(1)
            if len(turns) == 1: raise json.JSONDecodeError("in the middle of a rebase", "<<<<", 0)
            return False
        r.turn = turn; r.nap = lambda s: None; r.go(); self.assertEqual(len(turns), 2); self.assertTrue(any("cannot be read" in l for l in self.lines), self.lines)
    def test_closes_what_runs_when_the_user_comes_back_and_begins_it_again_when_the_game_is_shut(self):
        self.list("one"); game = [None]; r = self.runner(plays=lambda: game[0], why=lambda s, *_: [game[0]] if game[0] and s.lane != "paint" else []); real = plan.stages
        plan.stages = lambda *a: (lambda t, h, l: ([setattr(s, "run", [(["sleep", "30"], {}, self.d)]) or s for s in t], h, l))(*real(*a)); r.turn(); self.assertTrue(r.busy); job = r.busy["cpu"][1]; game[0] = "the game is open"; r.turn(); self.assertFalse(r.busy); self.assertIsNotNone(job.returncode)
        plan.stages = real; game[0] = None; self.assertTrue(self.play(r)); self.assertTrue(os.path.exists(f"{self.p.painted}/one.png")); self.assertEqual(self.n.look()[0].fails, {})
    def test_the_switch_ends_it_after_the_stage_it_is_in(self):
        r = self.runner(); r.turn(); self.assertTrue(r.busy); put(self.n.path("STOP"), b"after this stage\n"); self.assertTrue(self.play(r, 100, eye=lambda *_: None)); self.assertTrue(any(l.split()[1] == "done" for l in self.lines), self.lines); self.assertFalse(r.busy)
    def test_a_stage_that_fails_is_tried_once_more_and_set_aside_with_its_log(self):
        self.list("one"); r = self.runner(); real = plan.stages
        plan.stages = lambda *a: (lambda t, h, l: ([setattr(s, "run", [(["bash", "-c", "echo it broke; exit 1"], {}, self.d)]) or s for s in t if s.kind == "try"] + [s for s in t if s.kind != "try"], h, l))(*real(*a)); self.assertTrue(self.play(r)); self.assertEqual(sum("FAILED try" in l for l in self.lines), 2); self.assertTrue(any("it broke" in l for l in self.lines)); self.assertTrue(any("set aside" in l for l in self.lines))


class OnPaper(Case):
    def test_plays_the_night_by_its_times_and_says_what_does_not_fit(self):
        said = []; at = time.mktime((2026, 12, 30, 21, 0, 0, 0, 0, -1)); r = night.on_paper(self.n, at, at + 36000, 5, 10, said.append); self.assertEqual(sorted(r["done"]), ["one", "two"]); self.assertEqual(r["count"]["film"], 1)
        r = night.on_paper(self.n, at, at + 2400, 5, 10, said.append); self.assertEqual(r["left"], ["two"]); self.assertTrue(r["short"]); r = night.on_paper(self.n, at, at + 36000, .25, 10, said.append); self.assertEqual(len(r["done"]), 1)
    def test_goes_on_to_the_scenes_of_a_new_person_when_he_is_painted(self):
        self.list("two", **{"face-new": {"how": "head", "man": "New"}}); at = time.mktime((2026, 12, 30, 21, 0, 0, 0, 0, -1)); self.assertEqual(sorted(night.on_paper(self.n, at, at + 36000, 5, 10, lambda *_: None)["done"]), ["face-new", "two"])
    def test_takes_all_of_one_person_in_one_room_at_a_sitting(self):
        self.list("one", "also"); at = time.mktime((2026, 12, 30, 21, 0, 0, 0, 0, -1)); self.assertEqual(night.on_paper(self.n, at, at + 36000, 5, 10, lambda *_: None)["count"]["man"], 1)
    def test_waits_out_the_backup_before_a_figure_is_built(self):
        at = time.mktime((2026, 12, 31, 3, 6, 0, 0, 0, -1)); said = []; r = night.on_paper(self.n, at, at + 18000, 5, 1, said.append); self.assertEqual(sorted(r["done"]), ["one", "two"]); made = next(l for l in said if "made New" in l); self.assertGreaterEqual(made.split()[0], "03:55")


class TheGuards(unittest.TestCase):
    def test_a_game_that_a_browser_test_begins_in_the_scenes_folder_is_not_the_user_s(self):
        """2026-12-31: one was taken for the user's, and Unreal was closed for it in the middle of a man."""
        main = "node /x/scenes-16/src/cli/main.ts career --save hale"
        self.assertIsNone(guards.game([(1, main + " --viz 0 --offline --no-journal", "/x/.claude/worktrees/scenes-16", False)]))
        self.assertIn("user's game", guards.game([(1, main, "/x/.claude/worktrees/scenes-16", False)]))
        self.assertIn("user's game", guards.game([(1, main + " --no-journal", "/x/.claude/worktrees/scenes-16", True)]))

    def test_know_the_users_game_from_an_agents(self):
        tsx = "node tsx src/cli/main.ts --save x"; self.assertTrue(guards.game([(1, tsx, "/r/.claude/worktrees/scenes-16", False)])); self.assertTrue(guards.game([(1, tsx, "/r", True)])); self.assertIsNone(guards.game([(1, tsx, "/r/.claude/worktrees/boats", False), (2, "vim src/cli/main.ts.md", "/r", False)]))
        s = '0 0 127.0.0.1:46486 127.0.0.1:%s users:(("%s",pid=8,fd=4))'; self.assertTrue(guards.game([], s % ("5174 ", "firefox-bin"))); self.assertIsNone(guards.game([], s % ("5174 ", "node"))); self.assertIsNone(guards.game([], s % ("443 ", "firefox-bin")))
    def test_keep_the_great_stages_off_the_backup(self):
        at = lambda h, m: time.mktime((2026, 12, 31, h, m, 0, 0, 0, -1)); self.assertFalse(guards.in_backup(at(2, 50), 5)); self.assertTrue(guards.in_backup(at(3, 5), 5)); self.assertTrue(guards.in_backup(at(3, 40), 1)); self.assertFalse(guards.in_backup(at(3, 40), 1, over=True)); self.assertFalse(guards.in_backup(at(4, 0), 5)); self.assertTrue(guards.in_backup(at(22, 0), 6 * 60))
    def test_read_what_the_pages_button_copied(self): self.assertEqual(pages.answers("The photographs\nGOOD:\n- one\nAGAIN:\n- two: his thumb: look\n"), {"good": {"one": ""}, "again": {"two": "his thumb: look"}})


class TheBook(unittest.TestCase):
    """What the runner reads out of the scripts that it cannot run."""
    def test_finds_the_rooms_people_and_cuts(self):
        b = plan.Book.read(CODE); self.assertEqual(b.lights["supper"], ("candle", "lamp")); self.assertIn("deck", b.lights); self.assertLessEqual({"Lisle", "Renouf"}, b.recipes); self.assertIn("standing-kneels", b.poses)
        for who, c in b.cast.items(): self.assertIn(c["cut"], b.cuts, who); self.assertIn(c["who"], {**b.cards["people"], **words.WHO, "carrow": 0}, who)
    def test_tells_the_paint_what_the_plain_figures_have_wrong_and_only_where_there_are_none_but_them(self):
        b = plan.Book.read(CODE); w = plan.World(); w.has = lambda f: True; say = lambda n, how: words.write(n, "/x/photo.png", {"pictures": {n: {"how": how, "place": "beach"}}, "people": {}}, b, w, "/main")["prompt"]
        self.assertIn(words.DUMMIES, say("wounded-sand", "scene")); self.assertNotIn(words.DUMMIES, say("supper-count", None))
    def test_writes_the_words_for_a_picture_with_the_portraits_beside_it_and_what_was_wrong(self):
        b = plan.Book.read(CODE); w = plan.World(); w.has = lambda f: True; j = words.write("supper-count", "/x/photo.png", {"pictures": {"supper-count": {"light": "One candle."}}, "people": {}}, b, w, "/main", "The flag is wrong.")
        self.assertEqual(j["from"], ["/x/photo.png", "/main/raw/jersey/painted/supper-table.e.png", "/main/raw/jersey/painted/face-count.b.png"]); self.assertEqual(j["size"], b.cards["pictures"]["supper-count"].get("size", "2048x1152"))
        for x in ("One candle.", "The third picture is the same person", "The flag is wrong.", "right-hand third", "five fingers", "before 1801"): self.assertIn(x, j["prompt"])


if __name__ == "__main__": unittest.main(verbosity=1, warnings="ignore")      # files left to be closed by themselves
