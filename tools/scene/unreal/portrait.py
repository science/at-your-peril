"""A trial of how real a face can be made: one man, one look, close to, pictured by each of several ways, to be laid side by side.
  MAN=Ashby LOOK=plain OUT=folder SIZE=1440  WAYS=preview,cine,traced  SPP=512  LIGHT=studio|inn   COAT=Ashby-lap COATS=folder
preview: the quick figure and the quick renderer, as the first stills were; cine: the figure built for film (cine.py), quick renderer; traced: the same figure,
path traced, which follows the light through the skin; preview_traced: the quick figure path traced. WEATHER=0.2 tries another strength of redness on the quick figure. It writes <man>-<look>-<light>-<way>.exr, linear.
ROUND=0,40,88: from so many degrees round toward his left, one picture for each and .<degrees> in its name; the lamps stay where they are."""
import math, os, sys, time, traceback, unreal

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import film, people as cast, faces as looks_book, wardrobe

V, env = unreal.Vector, os.environ.get
who, look, out, tall, spp, setting = env("MAN"), env("LOOK", "plain"), env("OUT"), int(env("SIZE", "1440")), int(env("SPP", "512")), env("LIGHT", "studio")
ways = env("WAYS", "preview,cine,traced").split(",")
people = unreal.get_editor_subsystem(unreal.MetaHumanCharacterEditorSubsystem)
actors = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)
# Lamps about his head, in centimetres: to his left, before him, above; how wide, how high, how strong (candelas), and the colour.
LAMPS = {"studio": [((95, 95, 55), 60, 90, 30, (1, .93, .84)), ((-130, 80, 10), 120, 120, 4, (.80, .90, 1)), ((-70, -110, 60), 40, 100, 26, (.86, .93, 1))],
         "inn": [((-120, -45, 35), 130, 150, 34, (.80, .89, 1)), ((-70, 120, 30), 90, 120, 6, (.88, .92, 1)), ((130, 70, -45), 60, 40, 7, (1, .62, .34))]}


class Portrait:
    def __init__(self):
        self.left, self.way, self.n, self.actor, self.clothes = list(ways), None, 0, None, []
        self.coat = wardrobe.wear(env("COAT")) if env("COAT") else None
        self.target = unreal.RenderingLibrary.create_render_target2d(world.get_editor_world(), tall, tall, unreal.TextureRenderTargetFormat.RTF_RGBA16F)
        self.handle = unreal.register_slate_post_tick_callback(self.tick)

    def place(self):
        for a in self.clothes + [a for a, _ in getattr(self, "worn", [])] + ([self.actor] if self.actor else []): actors.destroy_actor(a)
        if self.way.startswith("preview"):
            self.face = unreal.load_asset(f"/Game/{who}/{who}")
            if not people.try_add_object_to_edit(self.face): raise RuntimeError("cannot edit")
            if env("WEATHER"): cast.weather(self.face, float(env("WEATHER")))
            self.actor = people.spawn_meta_human_actor(self.face); people.assemble_for_preview(self.face)
        else:
            self.actor = film.spawn(actors, who, cast.FILM_HAIR, cast.FILM_BROWS)
        self.clothes, self.worn = [], []

    def frame(self):
        f = next(c for c in self.actor.get_components_by_class(unreal.SkeletalMeshComponent) if c.get_name() == "Face")
        h = f.get_socket_location("head") + V(0, 0, 6); fwd, left = V(0, 1, 0), V(1, 0, 0)
        if not hasattr(self, "cam"):
            for (x, y, z), w, t, power, colour in LAMPS[setting]:
                at = h + left * x + fwd * y + V(0, 0, z)
                c = actors.spawn_actor_from_class(unreal.RectLight, at, unreal.MathLibrary.find_look_at_rotation(at, h)).get_component_by_class(unreal.RectLightComponent)
                c.set_mobility(unreal.ComponentMobility.MOVABLE); c.set_editor_property("intensity_units", unreal.LightUnits.CANDELAS)
                c.set_intensity(power); c.set_light_color(unreal.LinearColor(*colour)); c.set_source_width(w); c.set_source_height(t)
            self.cam = actors.spawn_actor_from_class(unreal.SceneCapture2D, h)
            c = self.shot = self.cam.get_component_by_class(unreal.SceneCaptureComponent2D)
            c.texture_target, c.fov_angle, c.capture_source = self.target, 13.0, unreal.SceneCaptureSource.SCS_FINAL_COLOR_HDR
            film.ready(world, c)
            c.capture_every_frame, c.always_persist_rendering_state = False, True
            p = c.post_process_settings
            for k, v in dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_MANUAL, auto_exposure_bias=8.5, bloom_intensity=0.0, vignette_intensity=0.0, film_grain_intensity=0.0).items():
                p.set_editor_property("override_" + k, True); p.set_editor_property(k, v)
            c.post_process_settings = p
        self.head = h; self.turn()
        film.trace(world, self.shot, spp if "traced" in self.way else 0)

    def turn(self):
        a, h = math.radians(looks_book.LOOKS[look]["look"] + self.rounds[0]), self.head; eye = h + V(150 * math.sin(a), 150 * math.cos(a), 2)
        self.cam.set_actor_location_and_rotation(eye, unreal.MathLibrary.find_look_at_rotation(eye, h - V(0, 0, 3)), False, False)

    def tick(self, _):
        try:
            if self.way is None:
                if not self.left: unreal.unregister_slate_post_tick_callback(self.handle); unreal.log("AYP portrait done"); unreal.SystemLibrary.quit_editor(); return
                self.way, self.n, self.began, self.rounds = self.left.pop(0), 0, time.time(), [float(a) for a in env("ROUND", "0").split(",")]; self.place(); return
            self.n += 1
            if self.n == 3:
                if self.way.startswith("preview"): cast.dress(self.face)
                if self.coat: self.clothes = wardrobe.on(self.actor, self.coat, actors)
            film_man = not self.way.startswith("preview")
            if self.n == 4 and film_man:
                if not env("BARE"): self.worn = wardrobe.put_on(self.actor, who, actors)
                film.stand(self.actor, who)
            if self.n in (30, 60) and film_man: unreal.log("AYP moved %.1f cm into his coat" % film.stand(self.actor, who)); wardrobe.follow(self.actor, self.worn)
            if self.n == 5: looks_book.wear(look, self.actor, not self.way.startswith("preview"))
            if self.n == 20: self.frame()
            if self.n > 20: self.shot.capture_scene()
            settle = spp + 100 if "traced" in self.way else 300
            if self.n == 21: self.first = time.time()
            # Eight gigabytes is little for hair traced a hair at a time: when it will not go in, Unreal asks again every frame, and never draws.
            if self.n > 21 and time.time() - self.first > float(env("MOST", "240")): raise RuntimeError("%s is too slow, %d frames: see the log for Failed to allocate" % (self.way, self.n - 21))
            if self.n > 20 + settle and time.time() - self.began > 25:
                name = f"{who}-{look}-{setting}-{self.way}{'.%d' % self.rounds[0] if ',' in env('ROUND', '') else ''}.exr"
                unreal.RenderingLibrary.export_render_target(world.get_editor_world(), self.target, out, name)
                unreal.log("AYP head held %.1f degrees from rest" % looks_book.held(self.actor)); unreal.log("AYP pictured %s in %.0f s, %d frames" % (name, time.time() - self.first, self.n))
                self.rounds.pop(0)
                if self.rounds: self.turn(); self.n = 20
                else: self.way = None
        except Exception:
            unreal.log_error("AYP " + traceback.format_exc().replace("\n", " | ")); unreal.unregister_slate_post_tick_callback(self.handle); unreal.SystemLibrary.quit_editor()


unreal.EditorLoadingAndSavingUtils.new_blank_map(False)
portrait = Portrait()
