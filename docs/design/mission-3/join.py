from pathlib import Path
import sys; sys.path.insert(0,'.')
from story import CARDS
h,s,t,f=[Path(x).read_text() for x in("head.md","scenes.md","tail.md","faces.md")]
out=h.rstrip()+"\n\n"+s.rstrip()+"\n"+t.replace("FACES\n",f+"\n").replace("NCARDS",str(len(CARDS)))
Path("../m3/docs/design/mission-3-sketch.md").write_text(out); print(len(out.split()))
