"""Pictures a man sitting at a table, in the clothes cut for him so (coat/coat.py with POSE), from the very place the player's eye is in a room of
../blender/shots. There is one picture for each light of that room, on nothing, so that the page can lay him in and light him as it lights the room.
  MAN=Carrow  ROOM=flagship  OUT=folder  COATS=folder  SITS=writing:bent,writing:up,listening:plain,...   SIZE=pixels high (1440)
  SHOTS=../shots.json: instead, the stills of that list which are of MAN in ROOM, each from its own camera and 16 to 9 (ONLY=name,name for some of them); it writes <name>.<light>.exr.
  TRACE=600: the figure built for film (cine.py), path traced with so many samples to a light (film.py): about a minute and a half a light at 1440. Without it, the quick figure
  and the quick renderer, as the men of the live rooms were taken.
It writes <pose>-<look>.<light>.exr (linear) and .away.exr, white wherever he is not. sat.py makes the page's pictures of them."""
import json, math, os, sys, time, traceback, unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film, people as cast, faces as looks_book, wardrobe

V = unreal.Vector
who, out, tall, traced = os.environ["MAN"], os.environ["OUT"], int(os.environ.get("SIZE", "1440")), int(os.environ.get("TRACE", "0"))
stills = json.load(open(os.environ["SHOTS"])) if os.environ.get("SHOTS") else {}
stills = {n: s for n, s in stills.items() if s["man"] == who and s.get("from", s["room"]) == os.environ.get("ROOM", "flagship") and (not os.environ.get("ONLY") or n in os.environ["ONLY"].split(","))}
sits = [({"turning": "standing"}.get(s["pose"], s["pose"]), s["look"], n) for n, s in stills.items()] or [(*s.split(":"), None) for s in os.environ["SITS"].split(",")]
# In centimetres: where the eye is and where he sits, x to the eye's right, y away from it, z up; the angle of the picture, and the lights.
ROOMS = {"flagship": dict(eye=(0, 0, 120), him=(6, 203), drop=40.3, at=(6, 203, 103), fov=37, wide=0.95,
                          sky=[("rect", (0, 520, 134), (0, 0, 120), 580, 104, 480), ("rect", (0, 95, 74), (0, 130, 200), 190, 60, 4), ("rect", (-60, -160, 170), (0, 203, 110), 420, 200, 2.2)],
                          lamp=[("point", (-60, 152, 116), None, 9, 0, 3.0), ("rect", (-20, 100, 74), (0, 165, 200), 150, 60, 0.05)],
                          sun=[("sun", (300, 703, 233), (0, 203, 100), 0, 0, 6.0)]),
         # Sir Edmund on his feet at the stern windows, his back to the captain.
         "flagship-standing": dict(eye=(0, 0, 120), him=(-38, 335), turn=math.pi - 0.16, drop=0, at=(-38, 335, 96), fov=34, wide=0.7,
                          sky=[("rect", (0, 560, 134), (-38, 335, 120), 580, 104, 420), ("rect", (-60, -160, 170), (-38, 335, 110), 420, 200, 2.0)],
                          lamp=[("point", (-60, 152, 116), None, 9, 0, 9.0)], sun=[("sun", (300, 835, 233), (-38, 335, 100), 0, 0, 6.0)]),
         # Mr Ashby at the inn, turned to the captain: the window behind him and to his right, the low sun in at the left of it, the fire beside the captain on the right.
         "inn": dict(eye=(0, 0, 120), him=(33, 150), turn=-0.45, drop=48.2, at=(24, 142, 100), fov=51, wide=1.1,
                     sky=[("rect", (-15, 232, 156), (0, 0, 120), 240, 139, 120), ("rect", (10, 60, 76), (20, 110, 200), 120, 80, 0.8), ("rect", (-60, -160, 170), (33, 150, 110), 420, 200, 11)],
                     candle=[("point", (-50, 109.5, 100), None, 1.2, 0, 1.2)], fire=[("rect", (190, -5, 42), (33, 150, 80), 52, 34, 14)],
                     sun=[("sun", (-178, 590, 200), (33, 150, 110), 0, 0, 6.0)])}
ROOMS["inn-gloves"] = {**ROOMS["inn"], "him": (6, 158), "turn": -0.25, "drop": 49.1}        # his hands on the table (CLOSE in ../blender/shots/inn.py)
ROOMS["flagship-turning"] = {**ROOMS["flagship-standing"], "turn": 0.85, "sky": [("rect", (0, 560, 134), (-38, 335, 150), 580, 104, 420), ("rect", (-60, -160, 170), (-38, 335, 150), 420, 200, 6.0)], "lamp": [("point", (40, 180, 150), None, 9, 0, 3.0)]}      # half round again
room = ROOMS[os.environ.get("ROOM", "flagship")]
if stills: room["wide"] = 16 / 9
LIGHTS = [k for k in ("sky", "sun", "lamp", "candle", "fire") if k in room]
PASSES = (*LIGHTS, "away")
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)


def here(p):      # from the room's measure to his own, where he stands at nought and looks along +y
    x, y, a = p[0] - room["him"][0], p[1] - room["him"][1], -room.get("turn", 0)
    return V(x * math.cos(a) - y * math.sin(a), -(x * math.sin(a) + y * math.cos(a)), p[2] + room["drop"])


def lamp(kind, at, to, w, h, strength):
    a, b = here(at), here(to) if to else here(at) + V(0, 1, 0)
    cls = {"rect": unreal.RectLight, "point": unreal.PointLight, "sun": unreal.DirectionalLight}[kind]
    o = actors.spawn_actor_from_class(cls, a, unreal.MathLibrary.find_look_at_rotation(a, b))
    c = o.get_component_by_class({"rect": unreal.RectLightComponent, "point": unreal.PointLightComponent, "sun": unreal.DirectionalLightComponent}[kind])
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    if kind != "sun":
        c.set_editor_property("intensity_units", unreal.LightUnits.CANDELAS); c.set_editor_property("attenuation_radius", 1500)
    if kind == "rect": c.set_source_width(w); c.set_source_height(h)
    if kind == "point": c.set_source_radius(w)
    c.set_intensity(strength)
    return o


class Sitting:
    def __init__(self):
        self.queue, self.n, self.phase, self.pose, self.clothes = list(sits), 0, "start", None, []; self.taken = False
        self.coats = {p: wardrobe.wear(f"{who}-{p}") for p in dict.fromkeys(p for p, *_ in sits)}
        w = world.get_editor_world()
        self.target = unreal.RenderingLibrary.create_render_target2d(w, int(tall * room["wide"]), tall, unreal.TextureRenderTargetFormat.RTF_RGBA16F)
        self.handle = unreal.register_slate_post_tick_callback(self.tick)

    def begin(self):
        if traced: self.actor = film.spawn(actors, who, cast.FILM_HAIR, cast.FILM_BROWS)
        else:
            self.face = unreal.load_asset(f"/Game/{who}/{who}")
            if not people.try_add_object_to_edit(self.face): raise RuntimeError("cannot edit " + who)
            self.actor = people.spawn_meta_human_actor(self.face)
            people.assemble_for_preview(self.face)
        self.lights = {k: [lamp(*l) for l in room[k]] for k in LIGHTS}
        # The sheet behind him, bright of itself, for his outline.
        m = unreal.load_asset("/Game/Wardrobe/M_sheet")
        if not m:
            m = unreal.AssetToolsHelpers.get_asset_tools().create_asset("M_sheet", "/Game/Wardrobe", unreal.Material, unreal.MaterialFactoryNew())
            m.set_editor_property("shading_model", unreal.MaterialShadingModel.MSM_UNLIT); m.set_editor_property("two_sided", True)
            e = unreal.MaterialEditingLibrary
            e.connect_material_property(e.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, 0, 0), "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
            for x in [e.get_material_property_input_node(m, unreal.MaterialProperty.MP_EMISSIVE_COLOR)]: x.set_editor_property("constant", unreal.LinearColor(1, 1, 1))
            e.recompile_material(m); unreal.EditorAssetLibrary.save_loaded_asset(m)
        self.sheet = actors.spawn_actor_from_object(unreal.load_asset("/Engine/BasicShapes/Plane"), V(0, -400, 150), unreal.Rotator(roll=90, pitch=0, yaw=0))
        self.sheet.set_actor_scale3d(V(20, 20, 1) if not stills else V(80, 60, 1)); self.sheet.static_mesh_component.set_material(0, m)
        self.sheet.static_mesh_component.set_cast_shadow(False)
        eye, at = here(room["eye"]), here(room["at"])
        if abs(room.get("turn", 0)) > 1: self.behind(eye, at)          # taken from behind, the sheet goes before him
        self.cam = actors.spawn_actor_from_class(unreal.SceneCapture2D, eye, unreal.MathLibrary.find_look_at_rotation(eye, at))
        c = self.shot = self.cam.get_component_by_class(unreal.SceneCaptureComponent2D)
        c.texture_target = self.target
        c.fov_angle = math.degrees(2 * math.atan(math.tan(math.radians(room["fov"] / 2)) * room["wide"]))      # Unreal's is the angle across
        c.capture_source = unreal.SceneCaptureSource.SCS_FINAL_COLOR_HDR
        c.capture_every_frame, c.always_persist_rendering_state = True, True
        p = c.post_process_settings
        for k, v in dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_bias=8.5, bloom_intensity=0.0, vignette_intensity=0.0, film_grain_intensity=0.0).items():
            p.set_editor_property("override_" + k, True); p.set_editor_property(k, v)
        c.post_process_settings = p
        if traced: film.ready(world, c)

    def behind(self, eye, at):
        """The sheet stood square on the far side of him from the camera."""
        way = V(at.x - eye.x, at.y - eye.y, 0).normal()
        self.sheet.set_actor_location_and_rotation(V(way.x * 500, way.y * 500, 150), unreal.Rotator(roll=90, pitch=0, yaw=math.degrees(math.atan2(way.y, way.x)) + 90), False, False)

    def light(self, which):
        for k, ls in self.lights.items():
            for a in ls: a.set_actor_hidden_in_game(k != which); a.set_is_temporarily_hidden_in_editor(k != which); a.get_component_by_class(unreal.LightComponent).set_visibility(k == which)
        self.sheet.set_is_temporarily_hidden_in_editor(which != "away"); self.sheet.static_mesh_component.set_visibility(which == "away")
        p = self.shot.post_process_settings
        off = which == "away"
        for k, v in dict(dynamic_global_illumination_method=unreal.DynamicGlobalIlluminationMethod.NONE if off else unreal.DynamicGlobalIlluminationMethod.LUMEN, reflection_method=unreal.ReflectionMethod.NONE if off else unreal.ReflectionMethod.LUMEN).items():
            p.set_editor_property("override_" + k, True); p.set_editor_property(k, v)
        self.shot.post_process_settings = p
        if traced: film.trace(world, self.shot, 160 if off else traced, 0 if off else 24)      # his outline wants no light but the sheet's own

    def tick(self, _):
        try:
            self.n += 1
            if self.n > 4 or self.phase != "start": self.shot.capture_scene()
            if self.phase == "start":
                if self.n == 1: self.began = time.time(); self.begin()
                if self.n == 3 and not traced: cast.dress(self.face)
                if self.n == 4: self.light("sky")
                if self.n == 5 and traced:      # seen close first: his hair is fetched as fine as he is near, and it stays so when the camera goes back
                    eye, at = V(0, 62, 170), V(0, 0, 168); self.cam.set_actor_location_and_rotation(eye, unreal.MathLibrary.find_look_at_rotation(eye, at), False, False)
                if self.n > 40 and time.time() - self.began > 16: self.phase, self.n = "next", 0
            elif self.phase == "next":
                if not self.queue:
                    unreal.unregister_slate_post_tick_callback(self.handle); unreal.log("AYP sitting done"); unreal.SystemLibrary.quit_editor(); return
                pose, self.look, self.still = self.queue.pop(0)
                if not self.still:      # back from his face to where the page stands
                    eye, at = here(room["eye"]), here(room["at"]); self.cam.set_actor_location_and_rotation(eye, unreal.MathLibrary.find_look_at_rotation(eye, at), False, False)
                if self.still:
                    s = stills[self.still]; eye, at = (here([c * 100 for c in s[k]]) for k in ("eye", "at"))
                    if traced and "stop" in s:      # a close picture framed on the quick figure, whose neck was too long by this: he sits so much higher, and nothing shows it
                        low = V(0, 0, film.LONG[who] - film.RISE.get(who, 0)); eye, at = eye - low, at - low
                    # The sheet stands square behind him from wherever he is taken.
                    self.behind(eye, at)
                    self.cam.set_actor_location_and_rotation(eye, unreal.MathLibrary.find_look_at_rotation(eye, at), False, False)
                    self.shot.fov_angle = math.degrees(2 * math.atan(math.tan(math.radians(s["fov"] / 2)) * 16 / 9))
                if pose != self.pose:
                    for a in self.clothes: actors.destroy_actor(a)
                    self.clothes, self.pose = wardrobe.on(self.actor, self.coats[pose], actors), pose
                if traced and not film.NECK: film.stand(self.actor, who)
                looks_book.wear(self.look, self.actor, bool(traced))
                self.left = list(PASSES); self.phase, self.n, self.settle = "pass", 0, (traced + 100 if self.taken else traced + 260) if traced else 60 if self.taken else 400; self.taken, self.since = True, time.time()      # the first of a run waits for his hair
            else:
                if self.n == 1: self.light(self.left[0])
                if traced and self.left[0] == LIGHTS[0] and self.n in (30, 60): film.stand(self.actor, who)
                if traced and self.left[0] == LIGHTS[0] and self.n == 61:
                    off, muscle = looks_book.missed(self.look, self.actor)
                    if off > .03: raise RuntimeError(f"he does not wear the look {self.look}: {muscle} is out by {off:.2f}")
                if traced and time.time() - self.since > 400: raise RuntimeError("too slow: is the card full?")
                if self.n >= self.settle:
                    k = self.left.pop(0); name = f"{self.still or self.pose + '-' + self.look}.{k}.exr"
                    unreal.RenderingLibrary.export_render_target(world.get_editor_world(), self.target, out, name)
                    unreal.log("AYP " + name)
                    if not self.left: unreal.log("AYP head held %.0f degrees from rest" % looks_book.held(self.actor))
                    if traced: unreal.log("AYP in %.0f s" % (time.time() - self.since)); self.since = time.time()
                    self.n, self.settle = 0, (200 if self.left[:1] == ["away"] else traced + 10) if traced else 40
                    if not self.left: self.phase = "next"
        except Exception:
            unreal.log_error("AYP " + traceback.format_exc().replace("\n", " | "))
            unreal.unregister_slate_post_tick_callback(self.handle); unreal.SystemLibrary.quit_editor()


unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
sitting = Sitting()
