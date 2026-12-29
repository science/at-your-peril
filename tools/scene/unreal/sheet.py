"""A contact sheet of faces, quick and plain: each of several people from several sides, in an even light, to choose among Epic's ready-made faces and to try a mixture
before it is rigged. It needs no sign-in and saves nothing but the people it is told to make.
  FACES=asset paths (or names of Epic's ready-made faces), comma-separated, or CAST=Dauvergne,Count (people.py; BUILD=1 makes them afresh)
  SKINS=0,8,16: instead, one face in each of these of Epic's skins, by number (TONE=0.3,0.6), to find a skin of the right age
  HAIRS=S_PulledBack,S_Updo: one of the CAST in each of these heads of hair      (either way about ten at a time: every head of hair stays in memory)
  ROUNDS=0,40,88 (degrees round toward his left)  SIZE=640  OUT=folder      It writes <name>.<round>.png, and says the marks of each face (LANDMARKS=1)."""
import math, os, sys, time, traceback, unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
env, V = os.environ.get, unreal.Vector
import people as cast
who = [n for n in env("CAST", "").split(",") if n]
if who and env("BUILD"): cast.build(who)
queue = [(n, f"/Game/{n.split('_')[0]}/{n}") for n in who] + [(f.split("/")[-1], f if "/" in f else cast.PRESETS + f) for f in env("FACES", "").split(",") if f]
skins = [int(k) for k in env("SKINS", "").split(",") if k]
if skins: queue = [("skin%03d" % k, queue[0][1]) for k in skins]
hairs = [h for h in env("HAIRS", "").split(",") if h]
if hairs: queue = [(h, queue[0][1]) for h in hairs]
rounds, size, out = [float(a) for a in env("ROUNDS", "0,40,88").split(",")], int(env("SIZE", "640")), env("OUT")
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)


def lamp(at, to, colour, power, w, h):
    c = actors.spawn_actor_from_class(unreal.RectLight, at, unreal.MathLibrary.find_look_at_rotation(at, to)).get_component_by_class(unreal.RectLightComponent)
    c.set_mobility(unreal.ComponentMobility.MOVABLE); c.set_editor_property("intensity_units", unreal.LightUnits.CANDELAS)
    c.set_intensity(power); c.set_light_color(unreal.LinearColor(*colour)); c.set_source_width(w); c.set_source_height(h)


class Sheet:
    def __init__(self):
        self.n, self.actor, self.face, self.cam = 0, None, None, None
        self.target = unreal.RenderingLibrary.create_render_target2d(world.get_editor_world(), size, size, unreal.TextureRenderTargetFormat.RTF_RGBA8_SRGB)
        self.handle = unreal.register_slate_post_tick_callback(self.tick)

    def stop(self): unreal.unregister_slate_post_tick_callback(self.handle); unreal.SystemLibrary.quit_editor()

    def stage(self):
        """The head's middle, and the lamps and camera round it: made once, for they all stand on one spot; the camera is raised to each."""
        f = next(c for c in self.actor.get_components_by_class(unreal.SkeletalMeshComponent) if c.does_socket_exist("head"))
        self.h = h = f.get_socket_location("head") + V(0, 0, 6)
        if self.cam: return
        lamp(h + V(90, 110, 60), h, (1, .95, .88), 13, 80, 110); lamp(h + V(-120, 90, 10), h, (.85, .92, 1), 5, 120, 120); lamp(h + V(-60, -110, 60), h, (.9, .95, 1), 14, 50, 100)
        self.cam = actors.spawn_actor_from_class(unreal.SceneCapture2D, h); c = self.shot = self.cam.get_component_by_class(unreal.SceneCaptureComponent2D)
        c.texture_target, c.fov_angle, c.capture_source = self.target, 16.0, unreal.SceneCaptureSource.SCS_FINAL_COLOR_LDR
        c.capture_every_frame, c.always_persist_rendering_state = False, True
        p = c.post_process_settings
        for k, v in dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_bias=float(env("EXPOSURE", "8.5"))).items(): p.set_editor_property("override_" + k, True); p.set_editor_property(k, v)
        c.post_process_settings = p

    def turn(self, deg):
        a = math.radians(deg); eye = self.h + V(150 * math.sin(a), 150 * math.cos(a), 1)
        self.cam.set_actor_location_and_rotation(eye, unreal.MathLibrary.find_look_at_rotation(eye, self.h - V(0, 0, 3)), False, False)

    def tick(self, _):
        try:
            if not self.actor:
                if not queue: unreal.log("AYP sheet done"); return self.stop()
                self.name, path = queue.pop(0); self.face, self.n, self.left, self.began = unreal.load_asset(path), 0, list(rounds), time.time()
                if hairs: self.face.internal_collection.default_instance.set_single_slot_selection(slot_name="Hair", item_key=cast.key_of(self.face, "Hair", "Hair/WI_Hair_" + self.name))
                if not self.face or not people.try_add_object_to_edit(self.face): raise RuntimeError("cannot edit " + path)
                if skins:
                    all_ = self.face.get_editor_property("skin_settings"); one = all_.skin; one.face_texture_index = skins.pop(0)
                    if env("TONE"): one.u, one.v = map(float, env("TONE").split(","))
                    all_.skin = one; people.commit_skin_settings(self.face, all_)
                if env("LANDMARKS"): unreal.log("AYP marks %s %s" % (self.name, ";".join("%.2f,%.2f,%.2f" % (p.x, p.y, p.z) for p in people.get_face_landmarks(self.face))))
                s = self.face.get_editor_property("skin_settings").skin; unreal.log("AYP skin %s: texture %d, tone %.2f %.2f, roughness %.2f" % (self.name, s.face_texture_index, s.u, s.v, s.roughness))
                self.actor = people.spawn_meta_human_actor(self.face); people.assemble_for_preview(self.face); return
            self.n += 1
            if self.n == 3 and (self.name in cast.PEOPLE or hairs): cast.dress(self.face, who[0] if hairs else self.name)
            if self.n == 6: self.stage(); self.turn(self.left[0])
            if self.n > 6: self.shot.capture_scene()
            if self.n > (90 if len(self.left) == len(rounds) else 25) and time.time() - self.began > float(env("HAIR", "9")):
                deg = self.left.pop(0); unreal.RenderingLibrary.export_render_target(world.get_editor_world(), self.target, out, "%s.%d.png" % (self.name, deg))
                self.n = 7
                if self.left: return self.turn(self.left[0])
                unreal.log("AYP pictured " + self.name); actors.destroy_actor(self.actor); people.remove_object_to_edit(self.face); self.actor = None
        except Exception:
            unreal.log_error("AYP " + traceback.format_exc().replace("\n", " | ")); self.stop()


unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
sheet = Sheet()
