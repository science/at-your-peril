"""Pictures a man sitting at a table, in the clothes cut for him so (coat/coat.py with POSE), from the very place the player's eye is in a room of
../blender/shots. There is one picture for each light of that room, on nothing, so that the page can lay him in and light him as it lights the room.
  MAN=Carrow  ROOM=flagship  OUT=folder  COATS=folder  SITS=writing:bent,writing:up,listening:plain,...   SIZE=pixels high (1440)
  SHOTS=../shots.json: instead, the stills of that list which are of MAN in ROOM, each from its own camera and 16 to 9 (ONLY=name,name for some of them); it writes <name>.<light>.exr.
  A shot with `him` (where he sits in the room, metres, and `turn`) is lit by the room itself: PROBES is the folder of what comes to his face from all round, one picture for each
  light (../blender/probe.py), and what is given in ROOMS is only what is too small and sharp for that, a candle or the sun. A shot may have several `men`, each taken by himself.
  TRACE=600: the figure built for film (cine.py), path traced with so many samples to a light (film.py): about a minute and a half a light at 1440. Without it, the quick figure
  and the quick renderer, as the men of the live rooms were taken.
It writes <pose>-<look>.<light>.exr (linear) and .away.exr, white wherever he is not. sat.py makes the page's pictures of them."""
import json, math, os, sys, time, traceback, unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film, people as cast, faces as looks_book, wardrobe

V = unreal.Vector
who, out, tall, traced = os.environ["MAN"], os.environ["OUT"], int(os.environ.get("SIZE", "1440")), int(os.environ.get("TRACE", "0"))
stills = json.load(open(os.environ["SHOTS"])) if os.environ.get("SHOTS") else {}
stills = {f"{n}{'.' + who if 'men' in s else ''}": {**s, **m} for n, s in stills.items() for m in s.get("men", [s]) if m.get("man") == who}      # a shot of several people is taken once of each
stills = {n: s for n, s in stills.items() if s["man"] == who and s.get("from", s["room"]) == os.environ.get("ROOM", "flagship") and (not os.environ.get("ONLY") or n.split(".")[0] in os.environ["ONLY"].split(","))}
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
# Rooms lit by their probes. sun: from where, by azimuth to the right of straight away and by height, and the opening it comes in by (../blender/shots).
# In a shot's `state`, lantern:x:y is the horn lantern on the deck there and candle:x:y a candle on the table, both in metres: they are lamps here too, for they are small, and near him.
FLAMES = {"lantern": dict(up=1.128, roof=(.080, .055)), "candle": dict(up=.9015)}
ROOMS["deck"] = dict(floor=100, probe=("sky", "sun", "lantern", "town"), fov=30, wide=16 / 9)
SUNUP = (.35, .86, -.36)        # which way the low sun goes over her deck: SUN of ../blender/shots/deck.py
ROOMS["supper"] = dict(probe=("candle", "lamp"), fov=30, wide=16 / 9)
ROOMS["surgeon"] = dict(probe=("lantern", "candle"), fov=30, wide=16 / 9)
ROOMS["council"] = dict(probe=("sky",), fov=30, wide=16 / 9)
ROOMS["castle"] = dict(probe=("sky", "sun", "fire"), beam=(-20, 17), opening=((-1.62, 5.05, .84), (-.62, 5.05, 2.20)), fov=30, wide=16 / 9)
ROOMS["stair"] = dict(probe=("sky", "sun"), beam=(-85.5, 7.8), opening=((-1.93, 2.26, 1.23), (-1.93, 2.44, 2.00)), fov=24, wide=16 / 9)        # the slit is in the wall at his right side, and its opening runs along Y
ROOMS["castlenight"] = dict(probe=("candle", "fire"), fov=30, wide=16 / 9)
ROOMS["study"] = dict(probe=("candle", "fire", "sky"), fov=30, wide=16 / 9)
room = ROOMS[os.environ.get("ROOM", "flagship")]
PROBED = "probe" in room
if PROBED: room = {"eye": (0, 0, 120), "him": (0, 0), "at": (0, 0, 100), "drop": 0, **room}
PROBES = os.environ.get("PROBES", out + "/../probes")
if stills: room["wide"] = 16 / 9
LIGHTS = list(room["probe"]) if PROBED else [k for k in ("sky", "sun", "lamp", "candle", "fire") if k in room]
PASSES = (*LIGHTS, "away")
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)


def here(p):      # from the room's measure to his own, where he stands at nought and looks along +y
    x, y, a = p[0] - room["him"][0], p[1] - room["him"][1], -room.get("turn", 0)
    f, z, b = -(x * math.sin(a) + y * math.cos(a)), p[2] + room["drop"], math.radians(room.get("bend", 0))
    if b: h = room["hip"]; f, z = f * math.cos(b) - (z - h) * math.sin(b), f * math.sin(b) + (z - h) * math.cos(b) + h      # he bends forward at the hips (`bend`): it is the room that is tilted about him, and he stands as he was cut
    x = x * math.cos(a) - y * math.sin(a); l = math.radians(room.get("lean", 0))
    if l: h = room["hip"]; x, z = x * math.cos(l) - (z - h) * math.sin(l), x * math.sin(l) + (z - h) * math.cos(l) + h      # and over to his left (`lean`)
    return V(x, f, z)


def look(eye, at):
    """Turned to look from here to there, level with the room and not with him."""
    b, l = math.radians(room.get("bend", 0)), math.radians(room.get("lean", 0)); M = unreal.MathLibrary
    return M.make_rot_from_xz(at - eye, V(-math.cos(b) * math.sin(l), -math.sin(b), math.cos(b) * math.cos(l))) if b or l else M.find_look_at_rotation(eye, at)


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


def probe_name(m): return "probe-%s-%d-%d-%d" % (os.environ.get("ROOM"), *(round(100 * v) for v in (*m["him"][:2], m.get("face", 1.25)))) + m.get("probe", "")


def cube_of(name):
    got = wardrobe.bring(f"{PROBES}/{name}.hdr", "/Game/Probes"); cube = unreal.load_asset(got[0])
    if not isinstance(cube, unreal.TextureCube): raise RuntimeError("the probe came in as " + str(type(cube)))
    return cube


def dome(cube):
    """What comes from all round, as the light on him: turned so that the room's far wall is behind him if he faces the player. There is one, and it is given each light's picture in
    turn: of several in a scene Unreal heeds the first, whichever is put out."""
    o = actors.spawn_actor_from_class(unreal.SkyLight, V(0, 0, 0), unreal.Rotator(0, 0, 0)); c = o.get_component_by_class(unreal.SkyLightComponent)
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_editor_property("source_type", unreal.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP); c.set_editor_property("cubemap", cube); c.set_editor_property("cubemap_resolution", 512)
    c.set_editor_property("source_cubemap_angle", float(os.environ.get("TURNED", "0")) + math.degrees(room.get("turn", 0))); c.set_editor_property("lower_hemisphere_is_black", False)
    c.set_intensity(math.pi); c.recapture_sky()          # by the ball: a grey one is then as light as the room makes it
    return o


def ball(s):
    """BALL=1: a grey ball where his head is, to measure the light on him by."""
    p = actors.spawn_actor_from_object(unreal.load_asset("/Engine/BasicShapes/Sphere"), here((*(100 * c for c in s["him"][:2]), 100 * s["face"])), unreal.Rotator(0, 0, 0)); p.set_actor_scale3d(V(.30, .30, .30))
    p.static_mesh_component.set_material(0, black("M_ball", .5)); return p


def tone(e, m, v):
    c = e.create_material_expression(m, unreal.MaterialExpressionConstant, 0, 0); c.set_editor_property("r", v); return c


def black(name="M_black", grey=0):
    m = unreal.load_asset("/Game/Wardrobe/" + name)
    if not m:
        m = unreal.AssetToolsHelpers.get_asset_tools().create_asset(name, "/Game/Wardrobe", unreal.Material, unreal.MaterialFactoryNew()); e = unreal.MaterialEditingLibrary
        m.set_editor_property("two_sided", True); e.connect_material_property(tone(e, m, grey), "", unreal.MaterialProperty.MP_BASE_COLOR); e.connect_material_property(tone(e, m, 0), "", unreal.MaterialProperty.MP_SPECULAR); e.recompile_material(m); unreal.EditorAssetLibrary.save_loaded_asset(m)
    return m


def probed(s):
    """The lights of a probed room about him where he sits in this shot; and for the sun, the wall with the hole in it that it comes in by."""
    cut = json.load(open(f"{os.environ['COATS']}/{who}-{s['pose']}.json"))["drop"]; room["bend"], room["lean"], room["hip"] = s.get("bend", 0), s.get("lean", 0), 55 + cut
    room["him"], room["turn"], room["drop"] = [c * 100 for c in s["him"][:2]], s.get("turn", 0), cut + s.get("drop", 0) - room.get("floor", 0)      # sat down, stooping, and on what
    cubes, lights, walls = {k: cube_of(f"{probe_name(s)}.{k}") for k in LIGHTS}, {k: [] for k in LIGHTS}, []
    soft = next((float(q[5:]) for q in s.get("state", "").split(",") if q.startswith("soft:")), .0075)
    for k, *at in (q.split(":") for q in s.get("state", "").split(",") if q.split(":")[0] in FLAMES):
        x, y = (100 * float(c) for c in at[:2]); f = FLAMES[k]; z = 100 * (float(at[3]) if len(at) > 3 else f["up"])      # a fourth number: how high the flame is, when it is held up
        lights[k].append(lamp("point", (x, y, z), None, 100 * soft, 0, (float(at[2]) if len(at) > 2 else 1) / (4 * math.pi)))          # one watt in the room, or as many as the state says; its strength is still.py's to say
        if "roof" in f:
            p = actors.spawn_actor_from_object(unreal.load_asset("/Engine/BasicShapes/Cylinder"), here((x, y, z + 100 * f["roof"][1])), unreal.Rotator(0, 0, 0))
            p.set_actor_scale3d(V(2 * f["roof"][0], 2 * f["roof"][0], .01)); p.static_mesh_component.set_material(0, black()); walls.append((k, p))
    if "sunup" in s.get("state", "").split(","): x, y, z = (c * 500 for c in SUNUP); at = [100 * c for c in s["him"][:2]] + [100 * s["face"]]; lights["sun"].append(lamp("sun", (at[0] - x, at[1] - y, at[2] - z), at, 0, 0, 4.0))
    if "beam" in room and "sun" in LIGHTS:
        a, h = (math.radians(x) for x in room["beam"]); (x0, y, z0), (x1, y1, z1) = ([100 * c for c in p] for p in room["opening"]); m = black(); side = x0 == x1
        x, y, z = (x0 + x1) / 2, (y + y1) / 2, (z0 + z1) / 2; lights["sun"].append(lamp("sun", (x + 500 * math.sin(a) * math.cos(h), y + 500 * math.cos(a) * math.cos(h), z + 500 * math.sin(h)), (x, y, z), 0, 0, 5.0))
        long = abs(y1 - room["opening"][0][1] * 100) if side else x1 - x0
        for along, up, w, t in ((-long / 2 - 300, 0, 600, 1400), (long / 2 + 300, 0, 600, 1400), (0, z1 - z + 350, long, 700), (0, z0 - z - 350, long, 700)):
            p = actors.spawn_actor_from_object(unreal.load_asset("/Engine/BasicShapes/Cube"), here((x, y + along, z + up) if side else (x + along, y, z + up)), unreal.Rotator(roll=0, pitch=0, yaw=math.degrees(room["turn"])))
            p.set_actor_scale3d(V(.02, w / 100, t / 100) if side else V(w / 100, .02, t / 100)); p.static_mesh_component.set_material(0, m); walls.append(("sun", p))
    return lights, walls, cubes, dome(cubes[LIGHTS[0]])


def wearing(still):
    """What he has on his head in this picture: a shot may say (the abbé puts his spectacles down to eat)."""
    return stills[still].get("worn", wardrobe.WORN.get(who, [])) if still else wardrobe.WORN.get(who, [])


class Sitting:
    def __init__(self):
        self.queue, self.n, self.phase, self.pose, self.clothes = list(sits), 0, "start", None, []; self.taken, self.worn = False, None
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
        self.lights, self.walls, self.dome = {} if PROBED else {k: [lamp(*l) for l in room[k]] for k in LIGHTS}, [], None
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
            for a in ls: a.set_actor_hidden_in_game(k != which); a.set_is_temporarily_hidden_in_editor(k != which); a.get_component_by_class(unreal.LightComponentBase).set_visibility(k == which)
        for k, p in self.walls: p.set_is_temporarily_hidden_in_editor(which != k); p.static_mesh_component.set_visibility(which == k)
        if self.dome:
            c = self.dome.get_component_by_class(unreal.SkyLightComponent); c.set_visibility(which in self.cubes)
            if which in self.cubes: c.set_cubemap(self.cubes[which]); c.recapture_sky()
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
                if self.n == 4 and not PROBED: self.light("sky")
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
                    s = stills[self.still]
                    if PROBED:
                        for a in sum(self.lights.values(), [p for _, p in self.walls] + ([self.dome] if self.dome else [])): actors.destroy_actor(a)
                        self.lights, self.walls, self.cubes, self.dome = probed(s)
                        if os.environ.get("BALL"): ball(s)
                    eye, at = (here([c * 100 for c in s[k]]) for k in ("eye", "at"))
                    if traced and "stop" in s:      # a close picture framed on the quick figure, whose neck was too long by this: he sits so much higher, and nothing shows it
                        low = V(0, 0, film.LONG.get(who, film.RISE.get(who, 0)) - film.RISE.get(who, 0)); eye, at = eye - low, at - low
                    # The sheet stands square behind him from wherever he is taken.
                    self.behind(eye, at)
                    self.cam.set_actor_location_and_rotation(eye, look(eye, at), False, False)
                    self.shot.fov_angle = math.degrees(2 * math.atan(math.tan(math.radians(s["fov"] / 2)) * 16 / 9))
                if pose != self.pose:
                    for a in self.clothes: actors.destroy_actor(a)
                    self.clothes, self.pose = wardrobe.on(self.actor, self.coats[pose], actors), pose
                if traced and not film.NECK:
                    if self.worn is None:       # once, while he stands as he was made: whatever he wears in any of these pictures
                        self.worn = {w: wardrobe.put_on(self.actor, who, actors, [w]) for w in dict.fromkeys(w for _, _, n in sits for w in wearing(n))}
                    for w, got in self.worn.items():
                        for a, _ in got: a.static_mesh_component.set_visibility(w in wearing(self.still))
                    film.stand(self.actor, who)
                looks_book.wear(self.look, self.actor, bool(traced))
                self.left = list(PASSES); self.phase, self.n, self.settle = "pass", 0, (traced + 100 if self.taken else traced + 260) if traced else 60 if self.taken else 400; self.taken, self.since = True, time.time()      # the first of a run waits for his hair
            else:
                if self.n == 1: self.light(self.left[0])
                if traced and self.left[0] == LIGHTS[0] and self.n in (30, 60): film.stand(self.actor, who); [wardrobe.follow(self.actor, got) for got in (self.worn or {}).values()]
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
