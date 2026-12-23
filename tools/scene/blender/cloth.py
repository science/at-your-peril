"""Drops the cloths a shot needs and keeps them (props.simcloth), away from any render: blender -b --factory-startup -P cloth.py -- cabin ensign"""
import os
import sys
here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, "shots")]
sys.dont_write_bytecode = True
os.environ["SCENE_CLOTH"] = "1"
import importlib, kit  # noqa: E402,E401
a = sys.argv[sys.argv.index("--") + 1:]
kit.reset()
shot = importlib.import_module(a[0])
for name in a[1:]:
    getattr(shot, name)()
    print("CLOTH DONE", name, flush=True)
