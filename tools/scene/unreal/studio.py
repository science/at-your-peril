"""A portrait studio: places one MetaHuman at a time in an empty dark level, lit as the back room of the Fountain is at dusk
(the window cold on his one side, the fire warm and low on the other), and writes a picture of each.
  FACES  asset paths, comma-separated      OUT  folder      SIZE  pixels (900)      WAIT  frames given to each face (90)
It works a frame at a time, since hair, skin and shaders are made ready between frames. It saves no asset."""
import hashlib, math, os, sys, time, traceback, unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
man = __import__("people") if os.environ.get("MAN") else None      # MAN=Ashby: makes him (with BUILD=1) and colours his hair
if man and os.environ.get("BUILD"): man.build()
import faces as looks_book, wardrobe
coat = wardrobe.wear(os.environ["COAT"]) if os.environ.get("COAT") else None      # COAT=Ashby COATS=<folder>: the clothes cut for him

faces = [f for f in os.environ["FACES"].split(",") if f]
looks = [l for l in os.environ.get("LOOKS", "").split(",") if l]      # the looks (faces.py) to be pictured of each face, after one another
out = os.environ["OUT"]
size = int(os.environ.get("SIZE", "900"))
wait = int(os.environ.get("WAIT", "90"))
HAIR = float(os.environ.get("HAIR", "14"))                          # seconds for a new man's hair, skin and clothes to be made ready
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
V, R = unreal.Vector, unreal.Rotator


def light(kind, at, to, colour, strength, width=60, height=90):
    a = actors.spawn_actor_from_class(kind, at, unreal.MathLibrary.find_look_at_rotation(at, to))
    c = a.get_component_by_class(unreal.RectLightComponent)
    c.set_mobility(unreal.ComponentMobility.MOVABLE)
    c.set_editor_property("intensity_units", unreal.LightUnits.CANDELAS)
    c.set_intensity(strength)
    c.set_light_color(unreal.LinearColor(*colour))
    c.set_source_width(width); c.set_source_height(height)
    return a


def head_of(actor):
    for c in actor.get_components_by_class(unreal.SkeletalMeshComponent):
        if c.does_socket_exist("FACIAL_C_FacialRoot") or c.does_socket_exist("head"):
            return c.get_socket_location("head")
    return actor.get_actor_location() + V(0, 0, 165)


class Studio:
    def __init__(self):
        self.queue, self.at, self.n, self.actor, self.face = list(faces), None, 0, None, None
        self.lights, self.cam, self.clothes, self.left, self.look, self.round = [], None, [], [], None, 16.4
        self.target = unreal.RenderingLibrary.create_render_target2d(world.get_editor_world(), size, size, unreal.TextureRenderTargetFormat.RTF_RGBA8_SRGB)
        self.handle = unreal.register_slate_post_tick_callback(self.tick)

    def next(self):
        if self.actor and self.left:                                # the same man, another look
            self.look, self.n = self.left.pop(0), 0
            return
        if self.actor: actors.destroy_actor(self.actor)
        if self.face and people.is_object_added_for_editing(self.face): people.remove_object_to_edit(self.face)
        self.actor = self.face = self.look = None
        if not self.queue:
            unreal.unregister_slate_post_tick_callback(self.handle)
            unreal.log("AYP studio done")
            unreal.SystemLibrary.quit_editor()
            return
        path = self.queue.pop(0)
        self.name, self.n = path.split("/")[-1], 0
        for a in self.clothes: actors.destroy_actor(a)
        self.clothes = []
        self.face = unreal.load_asset(path)
        if not self.face or not people.try_add_object_to_edit(self.face): raise RuntimeError("cannot edit " + path)
        self.actor = people.spawn_meta_human_actor(self.face)
        self.left = list(looks); self.look = self.left.pop(0) if self.left else None; self.dressed = False
        people.assemble_for_preview(self.face)      # hair, brows and lashes
        unreal.log("AYP placed %s: %s" % (self.name, self.actor))

    def frame(self):
        h = head_of(self.actor) + V(0, 0, 6)
        for a in self.lights: actors.destroy_actor(a)
        fwd, right = self.actor.get_actor_right_vector(), self.actor.get_actor_forward_vector()
        back = float(os.environ.get("BACK", "95"))      # how far off the camera stands, and how far below his eyes it looks
        a = math.radians(self.round)
        eye = h + fwd * back * math.cos(a) + right * back * math.sin(a) + V(0, 0, 2)
        self.lights = [light(unreal.RectLight, h + right * 110 + fwd * 60 + V(0, 0, 45), h, (0.62, 0.78, 1.0), 9.0),
                       light(unreal.RectLight, h - right * 120 + fwd * 35 - V(0, 0, 55), h, (1.0, 0.47, 0.16), 3.2, 70, 50)]
        if not self.cam:
            self.cam = actors.spawn_actor_from_class(unreal.SceneCapture2D, eye)
            c = self.cam.get_component_by_class(unreal.SceneCaptureComponent2D)
            c.texture_target, c.fov_angle = self.target, 24.0
            c.capture_source = unreal.SceneCaptureSource.SCS_FINAL_COLOR_LDR
            c.capture_every_frame, c.always_persist_rendering_state = True, True
            p = c.post_process_settings
            p.override_auto_exposure_method, p.auto_exposure_method = True, unreal.AutoExposureMethod.AEM_MANUAL
            p.override_auto_exposure_bias, p.auto_exposure_bias = True, float(os.environ.get("EXPOSURE", "8.5"))
            c.post_process_settings = p
        self.cam.set_actor_location_and_rotation(eye, unreal.MathLibrary.find_look_at_rotation(eye, h - V(0, 0, float(os.environ.get("DROP", "0")))), False, False)

    def tick(self, _):
        try:
            if not self.actor: return self.next()
            self.n += 1
            if self.n == 1: self.began = time.time()
            if self.cam: self.cam.get_component_by_class(unreal.SceneCaptureComponent2D).capture_scene()
            if self.n == 3 and not self.dressed:
                if man: man.dress(self.face)
                if coat: self.clothes = wardrobe.on(self.actor, coat, actors)
                self.dressed = True
            if self.n == 5 and self.look: self.round = looks_book.wear(self.look, self.actor)
            if self.n == 6 or (self.n == 20 and self.look): self.frame()
            name = self.name + ("-" + self.look if self.look else "")
            # By the clock as well as by the frame: hair is loaded and made while the frames run by. A new man waits longer than another look on the same one.
            fresh = not looks or self.look == looks[0]
            if self.n >= wait and time.time() - self.began > (HAIR if fresh else 2.5):
                unreal.RenderingLibrary.export_render_target(world.get_editor_world(), self.target, out, name + ".png")
                mark = hashlib.sha256(open(os.path.join(out, name + ".png"), "rb").read()).hexdigest()
                if mark == getattr(self, "last", None):      # the picture is still the last man's: give this one longer
                    if time.time() - self.began < 40: return
                    raise RuntimeError(name + " was never drawn")
                self.last = mark
                unreal.log("AYP pictured %s after %d frames" % (name, self.n))
                self.next()
        except Exception:
            unreal.log_error("AYP " + traceback.format_exc().replace("\n", " | "))
            unreal.unregister_slate_post_tick_callback(self.handle)
            unreal.SystemLibrary.quit_editor()


unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
studio = Studio()
