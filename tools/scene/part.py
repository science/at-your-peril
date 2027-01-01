"""One part of a painting painted again by itself, and only what changed laid back (T286): five cents, and the rest of the picture stays as it was, for the paint keeps every line where it is.
  AT=<the main checkout's tools/scene>, where raw/jersey/painted is
  python3 part.py cut <picture> <tag> <WxH+X+Y> <words file>      cuts it out and writes the job $JOBS/<tag>.json for paint.ts
  python3 part.py lay <picture> <tag> <WxH+X+Y> <new name> <x,y,rx,ry in the picture>...   lays it back within soft ellipses"""
import json,subprocess,sys,os
T=os.environ["AT"]+"/"; R=T+"raw/jersey/painted/"; S=os.environ.get("JOBS","/tmp")+"/"
what,pic,tag,geo=sys.argv[1:5]; wh,x,y=geo.split("+"); w,h=map(int,wh.split("x")); part=f"{pic}.{tag}"
def fresh(p):
    assert not os.path.exists(p),p+" is there already"; return p
if what=="cut":
    assert abs(w/h-1.5)<0.02,f"{wh} is not three by two, as the paint gives it back: laid back, a man would come out thin or fat"
    subprocess.run(["convert",R+pic+".png","-crop",geo,"+repage","-resize","1536x1024!","-define","png:color-type=2",fresh(R+part+"-before.png")],check=True)
    json.dump({"out":"raw/jersey/painted","quality":"high","size":"1536x1024","pictures":{part:{"prompt":open(sys.argv[5]).read(),"from":[f"raw/jersey/painted/{part}-before.png"]}}},open(S+tag+".json","w"))
else:
    size=subprocess.run(["identify","-format","%wx%h",R+pic+".png"],capture_output=True,text=True).stdout
    draw=[]
    for e in sys.argv[6:]: a,b,c,d=e.split(","); draw+=["-draw",f"ellipse {a},{b} {c},{d} 0,360"]
    m=S+"mask-"+tag+".png"; subprocess.run(["convert","-size",size,"xc:black","-fill","white",*draw,"-blur","0x14",m],check=True)
    subprocess.run(["convert",R+pic+".png","(",R+part+".png","-resize",wh+"!","-background","none","-repage",f"{size}+{x}+{y}","-flatten",")",m,"-composite","-define","png:color-type=2",fresh(R+sys.argv[5]+".png")],check=True)
