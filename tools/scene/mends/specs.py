"""One pair of glasses over the eyes of council-both.real: the bare forehead from the paint's part `bare`, the glasses drawn here."""
import numpy as np, sys, os, math
from PIL import Image, ImageDraw, ImageFilter
P=os.environ['AT']+'/raw/jersey/painted/'
base=np.asarray(Image.open(P+'council-both.real.png').convert('RGB')).astype(float); Hh,Ww=base.shape[:2]
new=base.copy(); new[350:630,750:1170]=np.asarray(Image.open(P+'council-both.real.bare.png').convert('RGB').resize((420,280),Image.LANCZOS))
def M(draw,b):
    m=Image.new('L',(Ww,Hh)); draw(ImageDraw.Draw(m)); return np.asarray(m.filter(ImageFilter.GaussianBlur(b))).astype(float)[...,None]/255
def patch(d):
    d.ellipse((868,440,1000,490),fill=255); d.ellipse((880,420,985,470),fill=255)
    d.ellipse((874,444,923,494),fill=255); d.ellipse((945,443,994,492),fill=255)
    d.line((846,408,880,466),fill=255,width=16); d.line((1002,410,990,468),fill=255,width=13)
m=M(patch,3.5); ring=(M(patch,12)[...,0]>.05)&(m[...,0]<.03)&(base.sum(2)>200)&(new.sum(2)>200)
g=base[ring].mean(0)/new[ring].mean(0); print('gain',g); out=base*(1-m)+new*g*m
# the glasses, eight times too large, then brought down. x, y in the picture.
Z=8; X0,Y0,W,Hg=790,400,250,160
def P2(x,y): return ((x-X0)*Z,(y-Y0)*Z)
L,R=(890.0,507.5),(965.3,505.0); rx,ry=19.5,15.6; tilt=math.radians(-2)
def rim(c,k=0,rx=rx,ry=ry): return [P2(c[0]+(rx+k)*math.cos(t)*math.cos(tilt)-(ry+k)*math.sin(t)*math.sin(tilt), c[1]+(rx+k)*math.cos(t)*math.sin(tilt)+(ry+k)*math.sin(t)*math.cos(tilt)) for t in np.linspace(0,2*math.pi,241)]
def bez(a,b,c,d,n=60): return [P2(*[(1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i] for i in (0,1)]) for t in np.linspace(0,1,n)]
bridge=bez((909.2,505.5),(915,497.5),(940,496.5),(946.0,504.0))
left=bez((870.6,507.5),(866,503),(850,476),(831,446)); right=bez((984.8,504.5),(989,501),(998,474),(1003.5,447))
paths=[rim(L),rim(R),bridge,left,right]; width=[1.45,1.45,1.5,1.35,1.2]
def layer(w,off=(0,0),only=None):
    im=Image.new('L',(W*Z,Hg*Z)); d=ImageDraw.Draw(im)
    for p,q in zip(paths,width):
        q=[(x+off[0]*Z,y+off[1]*Z) for x,y in p] if off!=(0,0) else p; d.line(q,fill=255,width=max(1,int(round(w*Z)))if w<1 else int(round(1.45*w*Z)),joint='curve')
    return im
def down(im,b): return np.asarray(im.filter(ImageFilter.GaussianBlur(b*Z)).resize((W,Hg),Image.BOX)).astype(float)[...,None]/255
def lay(a,col,amt):
    global out
    r=out[Y0:Y0+Hg,X0:X0+W]; out[Y0:Y0+Hg,X0:X0+W]=r*(1-a*amt)+np.array(col,float)*a*amt
def dark(a,amt):
    out[Y0:Y0+Hg,X0:X0+W]*=1-a*amt
dark(down(layer(1.5,(1.6,3.6)),1.5),.34)                                 # its shadow on lids and cheeks
glass=Image.new('L',(W*Z,Hg*Z)); d=ImageDraw.Draw(glass)
for c in (L,R): d.polygon(rim(c,-1),fill=255)
lay(down(glass,.4),(214,196,160),.045)                                   # the glass itself, hardly there
ramp=((np.mgrid[0:Hg,0:W][0]+Y0-447)/16).clip(.08,1)[...,None]; wire=down(layer(1.05),.35)*ramp; lay(wire,(52,38,26),.95)
# steel in the light from above: the upper edge of every wire, brighter toward the window side
hi=down(layer(.36,(-.22,-.40)),.25)*ramp; yy,xx=np.mgrid[0:Hg,0:W]; v=((.5+.5*np.sin((xx+X0)*.17-(yy+Y0)*.21+.6))**1.6)[...,None]
lay(hi,(206,190,160),0) ; r=out[Y0:Y0+Hg,X0:X0+W]; out[Y0:Y0+Hg,X0:X0+W]=r*(1-hi*.95*v)+np.array([236,206,160.])*hi*.95*v
for x,y in ((909.4,505.6),(945.9,504.2),(870.6,507.5),(984.8,504.6)):    # the joints
    for q,c in ((1.7,(66,55,44)),(.7,(214,200,172))):
        im=Image.new('L',(W*Z,Hg*Z)); a,b=P2(x,y-(.4 if q<1 else 0)); ImageDraw.Draw(im).ellipse((a-q*Z,b-q*Z,a+q*Z,b+q*Z),fill=255); lay(down(im,.3),c,.9)
# a small reflection in each glass, upper left
for c in (L,R):
    im=Image.new('L',(W*Z,Hg*Z)); ImageDraw.Draw(im).line(rim(c,-3.6)[138:166],fill=255,width=int(1.3*Z)); lay(down(im,.6),(236,226,204),.30)
# the wires go into the hair and behind the ears
f=P+sys.argv[1]; assert not os.path.exists(f); Image.fromarray(out.clip(0,255).round().astype('uint8')).save(f); print(f)
