import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
P=os.environ['AT']+'/raw/jersey/painted/'; H=P+'../stills/h1/'
o=lambda f:np.asarray(Image.open(f).convert('RGB').resize((2048,1152),Image.LANCZOS)).astype(float)
base=o(P+'gangway-abbe.png'); ph=o(H+'gangway-abbe.png')
new=base.copy(); a=Image.open(P+'gangway-abbe.quiet.png').convert('RGB').resize((480,320),Image.LANCZOS); new[300:620,690:1170]=np.asarray(a)
def mask(es,b):
    m=Image.new('L',(2048,1152)); d=ImageDraw.Draw(m)
    for x,y,rx,ry in es: d.ellipse((x-rx,y-ry,x+rx,y+ry),fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(b))).astype(float)[...,None]/255
def low(x,b=14): return np.asarray(Image.fromarray(x.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(b))).astype(float)
# colour of the lower cheek and jaw: the new part takes the old one's, broadly
skin=((base.sum(2)>110)&(new.sum(2)>110)); box=np.zeros(skin.shape,bool); box[480:600,830:960]=True; s=skin&box
g=base[s].mean(0)/new[s].mean(0); print('gain',g); lum=low(new,5).mean(2)[...,None]; new=new*(1+(g-1)*.8*((lum-18)/40).clip(0,1))
m=mask([(905,485,130,112)],14); out=base*(1-m)+new*m
# the photograph's own brow and eye, brought to the painting's light and colour, under the brushwork
e=mask([(926,452,40,17),(921,474,26,10)],6); w=e[...,0]>.3; k=out[w].mean(0)/ph[w].mean(0); q=ph*k; grain=out-low(out,1.6)
mix=q+grain*.8; e*=.62; out=out*(1-e)+mix*e
f=P+sys.argv[1]; assert not os.path.exists(f); Image.fromarray(out.clip(0,255).round().astype('uint8')).save(f)
