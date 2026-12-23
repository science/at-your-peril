"""
States of a room made from pictures there are already, where a new one would only take something away (T207):
  python -I bare.py <folder of 8-bit png>     Blender's own python has what it needs
- evening-<day>-none, a finished picture: the bench and table of the morning's picture where the sword and the colours lay, in the evening's light.
- morning-<day>-away and sky-<day>-away: the morning when the letter has been put away, finished and rendered: bare boards slid along the table.
It wants evening-, morning- (2560 by 1440, the finished pictures), sky-, ids- for costly and clean, and layout.json of the morning plate.
The places are those of these very pictures.
"""
import json, sys
import numpy as np, OpenImageIO as oiio
S=sys.argv[1].rstrip('/')+'/'
def rd(n): return oiio.ImageBuf(S+n+'.png').get_pixels(oiio.FLOAT)[...,:3]**2.2
def wr(n,a): b=oiio.ImageBuf(oiio.ImageSpec(a.shape[1],a.shape[0],3,oiio.UINT8)); b.set_pixels(oiio.ROI(0,a.shape[1],0,a.shape[0]),np.clip(a,0,1).astype(np.float32)**(1/2.2)); b.write(S+n+'.png')
def blur(a,s):
    H,W=a.shape[:2]; p=int(3*s); q=np.pad(a,((p,p),(p,p))+((0,0),)*(a.ndim-2)); fy=np.fft.fftfreq(q.shape[0])[:,None]; fx=np.fft.rfftfreq(q.shape[1])[None]; g=np.exp(-2*(np.pi*s)**2*(fx**2+fy**2)); g=g[...,None] if a.ndim==3 else g
    return np.fft.irfft2(np.fft.rfft2(q,axes=(0,1))*g,s=q.shape[:2],axes=(0,1))[p:p+H,p:p+W]
def boxes(shape,bs,k):
    m=np.zeros(shape[:2],np.float32)
    for x0,y0,x1,y1 in bs: m[int(y0*k):int(y1*k),int(x0*k):int(x1*k)]=1
    return m
def poly(shape,pts):
    y,x=np.mgrid[0:shape[0],0:shape[1]]; m=np.zeros(shape[:2],bool); n=len(pts)
    for i in range(n):
        (x0,y0),(x1,y1)=pts[i],pts[(i+1)%n]
        if y0!=y1: m^=((y>=min(y0,y1))&(y<max(y0,y1))&(x<x0+(y-y0)*(x1-x0)/(y1-y0)))
    return m
def at(a,x,y):
    x=np.clip(x,0,a.shape[1]-1.01); y=np.clip(y,0,a.shape[0]-1.01); i,j=x.astype(int),y.astype(int); u,v=(x-i)[...,None],(y-j)[...,None]
    return (a[j,i]*(1-u)+a[j,i+1]*u)*(1-v)+(a[j+1,i]*(1-u)+a[j+1,i+1]*u)*v
# The evening with nothing taken: the morning's bare bench and table where the sword and the colours lay, in the evening's light there.
for d in ('costly','clean'):
    e,m=rd('evening-'+d),rd('morning-'+d); k=e.shape[1]/950; soft=2.2*k
    if d=='costly': hard=boxes(e.shape,[(400,300,600,350),(596,272,905,366),(790,360,912,440),(608,255,716,366)],k)
    else:
        # The two pictures of this room do not lie quite one on the other: what is behind the table is brought across by 32 points, what is on it by 6.
        hard=np.maximum(boxes(e.shape,[(400,307,600,352),(596,290,905,362),(610,280,905,300),(790,360,912,440)],k),poly(e.shape,[(1640,980),(1720,760),(1800,670),(1850,655),(1945,665),(1935,740),(1830,880),(1760,960)]).astype(np.float32))
        y,x=np.mgrid[0:e.shape[0],0:e.shape[1]].astype(np.float64); E=909; back=y<E
        dx=np.where(back,np.interp(x,[1590,1660],[32,6]),6); sy=np.where(back,np.where(y>780,788+(y-780)*(E-10-788)/(E-780),y+8),y-np.interp(y,[E,1000],[10,3]))
        m=at(m,x+dx,sy); soft=2.0*k
    w=1-np.clip(blur(hard,3*k)*2,0,1)
    g=blur(e*w[...,None],26*k)/np.maximum(blur(m*w[...,None],26*k),1e-6); a=np.clip(blur(hard,soft),0,1)[...,None]
    wr(f'evening-{d}-none',e*(1-a)+m*np.clip(g,0,6)*a)
# The morning with the letter put away.
def fill(r,h,f,soft):
    w=(1-np.clip(blur(h,soft)*3,0,1))[...,None]; near=blur(h,30)[...,None]*w+1e-6; g=blur(r*near,40)/np.maximum(blur(f*near,40),1e-6); t=np.clip(blur(h,soft),0,1)[...,None]
    return r*(1-t)+f*np.clip(g,0.3,3)*t
def do(pre,post,boxes_,shift,soft,slide=None):
    clean=None
    for d in ('clean','costly'):
        a=rd(pre+d); x0,y0,x1,y1=boxes_[d]; q=slice(y0-90,y1+90),slice(x0-90,x1+90); h=np.zeros(a.shape[:2],np.float32); h[y0:y1,x0:x1]=1
        f=(np.roll(a,-shift,1)[q] if slide is None else slide(a,q)) if clean is None else clean[q]
        a[q]=fill(a[q],h[q],f,soft); wr(pre+d+post,a); clean=a if clean is None else clean
do('morning-','-away',{d:(1155,1075,1430,1195) for d in ('clean','costly')},-300,6)
b={}
for d in ('clean','costly'):
    i=np.rint(oiio.ImageBuf(S+'ids-'+d+'.png').get_pixels(oiio.UINT8)[...,0]); ys,xs=np.where(i==1); kx,ky=5616/i.shape[1],3456/i.shape[0]; b[d]=(int(xs.min()*kx)-22,int(ys.min()*ky)-18,int(xs.max()*kx)+26,int(ys.max()*ky)+30); print(d,i.shape,b[d])

L=json.load(open(S+'layout.json')); M=np.array(L['camera']['matrix']); W,H=L['size']; lo0,lo1,la0,la1=np.radians(L['camera']['pano']); pts=np.array(L['papers']['cover']['points']); T=pts[:,2].min()-0.002; print('table at',T,'letter',pts.min(0),pts.max(0))
def slide(a,q,by=-0.21):
    y,x=np.mgrid[q[0].start:q[0].stop,q[1].start:q[1].stop].astype(float); lo=lo0+(lo1-lo0)*(x+.5)/W; la=la1-(la1-la0)*(y+.5)/H
    d=np.stack([np.sin(lo)*np.cos(la),np.sin(la),-np.cos(lo)*np.cos(la)],-1)@M[:3,:3].T; e=M[:3,3]; t=(T-e[2])/d[...,2]; w=d*t[...,None]; w[...,0]+=by
    v=w@M[:3,:3]; lo=np.arctan2(v[...,0],-v[...,2]); la=np.arctan2(v[...,1],np.hypot(v[...,0],v[...,2]))
    return at(a,(lo-lo0)/(lo1-lo0)*W-.5,(la1-la)/(la1-la0)*H-.5)
do('sky-','-away',b,0,6,slide)
