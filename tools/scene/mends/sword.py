"""Armand's scabbard made longer: the leather between its two brass mounts is stretched, and the tip moved along the same line."""
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
P=os.environ['AT']+'/raw/jersey/painted/'; im=Image.open(P+'gangway-armand.b.sights.png').convert('RGB'); a=np.asarray(im).astype(float); out=a.copy()
D=175; x0,x1,x2=1320.,1510.,1566.; sl=.036; O=lambda x,y:(1080+x/2.8,740+y/2.8)
def M(poly,b): m=Image.new('L',im.size); ImageDraw.Draw(m).polygon([tuple(p) for p in poly],fill=255); return np.asarray(m.filter(ImageFilter.GaussianBlur(b))).astype(float)[...,None]/255
# the old tip goes under deck from just above it
m=M([(1500,824),(1574,824),(1574,853),(1500,853)],2.5); up=np.roll(a,34,0); lo=lambda q:np.asarray(Image.fromarray(q.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(12))).astype(float)
out=out*(1-m)+up*m
yy,xx=np.mgrid[0:im.size[1],0:im.size[0]].astype(float); xs=np.where(xx<x1+D,x0+(xx-x0)*(x1-x0)/(x1-x0+D),xx-D); xs=np.where(xx<x0,xx,xs); ys=yy-sl*(xx-xs)
def bil(q,x,y):
    x=x.clip(0,q.shape[1]-2);y=y.clip(0,q.shape[0]-2);i=x.astype(int);j=y.astype(int);u=(x-i)[...,None];v=(y-j)[...,None]
    return (q[j,i]*(1-u)+q[j,i+1]*u)*(1-v)+(q[j+1,i]*(1-u)+q[j+1,i+1]*u)*v
w=bil(a,xs,ys)
fwd=lambda x:(x0+(x-x0)*(x1-x0+D)/(x1-x0)) if x<x1 else x+D
def T(p): X=fwd(p[0]); return (X,p[1]+sl*(X-p[0]))
top=[O(672,232),O(900,243),O(1100,252),O(1208,257)]; tip=[O(1212,251),O(1330,258),O(1352,272),O(1350,293),O(1330,300),O(1214,304)]; bot=[O(1206,301),O(1000,297),O(800,294),O(672,293)]
s=M([T(p) for p in top+tip+bot],.9); out=out*(1-s)+w*s
f=P+sys.argv[1]; assert not os.path.exists(f); Image.fromarray(out.clip(0,255).round().astype('uint8')).save(f)
