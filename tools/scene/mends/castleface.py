"""The captain's own features (castle-room.c.face) under the new picture's light: the fine drawing from the one, the broad colour from the other."""
import numpy as np, sys, os
from PIL import Image, ImageDraw, ImageFilter
P=os.environ['AT']+'/raw/jersey/painted/'
a=Image.open(P+'castle-room.c.face.png').convert('RGB'); b=Image.open(P+'castle-room.d.png').convert('RGB'); box=(1880,640,2260,1000)
A,B=a.crop(box),b.crop(box); f=lambda i:np.asarray(i).astype(float)
def shift(im,dx,dy): return im.transform(im.size,Image.AFFINE,(1,0,dx,0,1,dy),Image.BICUBIC)
face=(slice(135,235),slice(125,215)); hp=lambda i:f(i).mean(2)-f(i.filter(ImageFilter.GaussianBlur(9))).mean(2)
best=min(((np.mean((hp(shift(A,dx/2,dy/2))[face]-hp(B)[face])**2),dx/2,dy/2) for dx in range(-10,11) for dy in range(-10,11))); print('best',best); A=shift(A,best[1],best[2])
k=9; m=Image.new('L',A.size); d=ImageDraw.Draw(m); d.ellipse((133,112,217,238),fill=255); d.rectangle((143,240,212,285),fill=255); m=f(m.filter(ImageFilter.GaussianBlur(5)))[...,None]/255
la,lb=f(A.filter(ImageFilter.GaussianBlur(k))),f(B.filter(ImageFilter.GaussianBlur(k))); r=lb*(f(A)+4)/(la+4)
out=f(B)*(1-m)+r*m; b.paste(Image.fromarray(out.clip(0,255).round().astype('uint8')),box[:2]); q=P+sys.argv[1]; assert not os.path.exists(q); b.save(q)
