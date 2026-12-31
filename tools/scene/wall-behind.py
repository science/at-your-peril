"""The wall behind a man at the breakfast table painted anew, and the man himself as he was (T298): his face, neckcloth and coat, from within his outline, laid back from the painting that was accepted over the one with the new wall.
  /usr/bin/python3 wall-behind.py <the main checkout's tools/scene/raw/jersey/painted>
It says first whether he is in the same place in both (the shift that fits best) and how far his colours had moved. The outlines are in the picture at 950 wide."""
import os, sys
import numpy as np; from PIL import Image, ImageDraw, ImageFilter
P, K = sys.argv[1] + '/', 2048 / 950
R={
"penhallow-plain":("penhallow-plain.b",[(237,136),(272,120),(330,120),(361,146),(382,205),(390,250),(398,290),(412,308),(445,330),(535,378),(578,440),(610,540),(30,540),(60,490),(112,388),(160,352),(225,325),(243,300),(238,270),(230,240),(232,180)]),
"penhallow-dividers":("penhallow-dividers",[(275,215),(300,195),(390,195),(412,230),(420,280),(430,305),(455,318),(540,360),(600,425),(622,540),(85,540),(118,455),(155,385),(215,340),(262,322),(268,300),(262,270),(260,230)]),
"penhallow-doubtful":("penhallow-doubtful",[(240,150),(340,145),(370,175),(380,250),(380,305),(390,328),(430,358),(510,400),(555,447),(590,540),(20,540),(50,455),(95,407),(185,367),(215,345),(232,312),(228,280),(222,250),(228,200)]),
"penhallow-weather":("penhallow-weather",[(350,135),(420,130),(425,200),(445,220),(480,212),(495,235),(488,285),(505,308),(530,325),(620,368),(685,430),(715,540),(212,540),(230,470),(275,400),(340,357),(362,350),(352,333),(342,310),(342,280),(328,250),(326,235),(342,190)]),
"renouf-plain":("renouf-plain.b",[(243,145),(268,120),(345,120),(378,150),(396,200),(398,250),(390,300),(400,328),(445,357),(520,402),(572,457),(612,540),(38,540),(65,462),(112,402),(190,368),(234,332),(242,300),(232,260),(230,220)]),
"renouf-remembering":("renouf-remembering.b.ring",[(218,142),(243,122),(330,122),(362,150),(374,190),(376,240),(374,290),(366,325),(378,350),(430,372),(515,420),(552,475),(574,540),(12,540),(34,458),(92,404),(170,374),(207,335),(218,308),(226,290),(214,250),(228,200)]),
"renouf-amused":("renouf-amused",[(237,140),(262,117),(340,117),(373,140),(392,190),(397,240),(390,290),(404,318),(450,352),(535,392),(578,442),(614,540),(48,540),(74,462),(114,402),(200,355),(234,328),(242,300),(230,270),(228,230)])}
for n,(src,poly) in R.items():
    a=Image.open(P+f'breakfast-{src}.png').convert('RGB'); b=Image.open(P+f'breakfast-{n}.wall.png').convert('RGB'); assert a.size==b.size==(2048,1152)
    m=Image.new('L',(2048,1252),0); ImageDraw.Draw(m).polygon([(x*K,(y*K if y<540 else 1251)) for x,y in poly],fill=255)
    g=np.asarray(m)[:1152]>0; A,B=(np.asarray(i.convert('L'),float) for i in (a,b))
    # is he in the same place? the shift that fits best, within the face
    fy,fx=int(230*K),int((poly[0][0]+60)*K); w=150; q=A[fy-w:fy+w,fx-w:fx+w]; q=q-q.mean(); best=max(((lambda r:(float((q*(r-r.mean())).sum()/np.sqrt((q**2).sum()*((r-r.mean())**2).sum())),dx,dy))(B[fy-w+dy:fy+w+dy,fx-w+dx:fx+w+dx]) for dx in range(-5,6) for dy in range(-5,6)))
    d=np.asarray(a,float)-np.asarray(b,float); print(n,'fit %.3f shift %d,%d'%best,'colour off inside',d[g].mean(0).round(1))
    m=m.filter(ImageFilter.MinFilter(9)).filter(ImageFilter.GaussianBlur(8)).crop((0,0,2048,1152)); o=P+f'breakfast-{n}.wall.man.png'; assert not os.path.exists(o),o; Image.composite(a,b,m).save(o)
