"""Between painting a part and laying it back (part.py): python3 even.py <before> <part> <out> <cx,cy,rx,ry>   the ellipse that will be laid, in the part. The part's colours brought to those of the picture round the ellipse (a gain for each colour, in linear light), for each painting over comes back a little redder (T298). Needs numpy and PIL."""
import sys,os,numpy as np; from PIL import Image
b,p,o,e=sys.argv[1:]; assert not os.path.exists(o); cx,cy,rx,ry=map(float,e.split(','))
B=np.asarray(Image.open(b).convert('RGB'))/255.; A=np.asarray(Image.open(p).convert('RGB'))/255.
y,x=np.mgrid[:B.shape[0],:B.shape[1]]; r=((x-cx)/rx)**2+((y-cy)/ry)**2; m=(r>1)&(r<1.9)
g=[(B[m][:,c]**2.2).mean()/(A[m][:,c]**2.2).mean() for c in range(3)]; print('gains',[round(v,3) for v in g])
Image.fromarray((np.clip((A**2.2)*g,0,1)**(1/2.2)*255+.5).astype('uint8')).save(o)
