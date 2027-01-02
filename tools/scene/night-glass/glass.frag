#version 300 es
precision highp float; precision highp int;
uniform sampler2D T,D; uniform float SIZE; uniform float R,edge,rim,off,bgb,field,glow,halo,fringe,ghost,cold,dim,dust,mist,shake; uniform int scene; uniform vec2 C; out vec4 o;
const float G=2.39996323; const int N=44;
// Chance by place: our own, as in tools/deck/src/chance.ts.
uint stir_(uint h){h^=h>>15u;h*=1779033703u;h^=h>>13u;h*=3144134277u;h^=h>>16u;return h;}
float h1(vec2 p){uvec2 k=uvec2(ivec2(floor(p)))<<12u;return float(stir_(stir_(k.x+1013904242u)+k.y+2773480762u)>>8u)/16777216.;}
float bg(vec2 u){ if(scene==0) return 1.-smoothstep(.25,.42,u.y)*.999;
 if(scene==1){float side=max(1.-smoothstep(.10,.17,u.x),smoothstep(.79,.85,u.x)); return max((1.-smoothstep(.36,.55,u.y))*side,0.);}
 if(scene==3) return 0.;
 if(scene==4) return .24*max(smoothstep(.60,.70,u.y), smoothstep(.36,.42,u.y)*max(1.-smoothstep(.27,.30,u.x),smoothstep(.75,.78,u.x)));   // the town: the quay and the two houses on it, so much nearer than the window
 float mast=1.-smoothstep(.335,.350,u.x)*(1.-smoothstep(.400,.415,u.x)); return (1.-smoothstep(.36,.44,u.y))*mast; }
vec3 tx(vec2 u,float l){return pow(textureLod(T,clamp(u,.001,.999),l).rgb,vec3(2.2));}
vec3 lens(vec2 u,vec2 dir,float q,float r){
  if(r<.0007) return tx(u,0.); vec3 s=vec3(0); float w=0., l=max(0.,log2(r*SIZE/6.)+.3); vec2 t=vec2(-dir.y,dir.x); float a=1.+1.6*q*q*step(.001,field);
  for(int i=0;i<N;i++){ float f=float(i)+.5, d=sqrt(f/float(N)), g=f*G; vec2 v=vec2(cos(g),sin(g))*d*r; vec3 c=tx(u+dir*v.x/a+t*v.y*a,l); float k=1.; s+=c*k; w+=k; } return s/w; }
vec3 wide(vec2 u,float r){ vec3 s=vec3(0); float w=0., l=log2(r*SIZE/5.); for(int i=0;i<36;i++){ float f=float(i)+.5,d=sqrt(f/36.),g=f*G; float k=1.-d*.85; s+=tx(u+vec2(cos(g),sin(g))*d*r,l)*k; w+=k;} return s/w; }
vec3 lamp(vec2 u,float l){vec3 c=tx(u,l); return c*smoothstep(.16,.50,max(c.r,max(c.g,c.b)));}
void main(){
  vec2 p=(gl_FragCoord.xy-C)/R; p.y=-p.y; float q=length(p); vec2 dir=p/max(q,1e-4); vec3 c=vec3(0);
  if(q<1.04){
    float k=min(q,1.), bend=(1.-.07*k*k)/.93; vec2 u=vec2(.5)+p*bend*.49;
    float r=length(vec2(bg(u)*bgb*.0135, field*.020*pow(k,2.2)))+field*.0006;
    float f=fringe*.012*pow(k,1.6);
    if(f<.0004) c=lens(u,dir,q,r);
    else c=vec3(lens(u+dir*f,dir,q,r).r, lens(u,dir,q,r).g, lens(u-dir*f*1.2,dir,q,r).b);
    if(shake>.01){ vec3 e=tx(u+vec2(.010,.004)*shake,1.); c=mix(c,e,.33); }
    // spherical aberration: every bright thing carries a haze of its own light, and the darks are lifted a little by it
    vec3 g1=wide(u,.030), g2=wide(u,.11); c=mix(c,g1,.30*glow)+g1*.35*glow+g2*.45*glow;
    // the halo: light turned back within the glass stands as a pale ring round a lamp
    if(halo>.01){ vec3 h=vec3(0); for(int i=0;i<40;i++){ float a=float(i)*.15708; vec2 v=vec2(cos(a),sin(a)); h.r+=lamp(u+v*.092,4.2).r; h.g+=lamp(u+v*.086,4.2).g; h.b+=lamp(u+v*.079,4.2).b; } c+=h/40.*vec3(.8,.9,1.1)*halo*2.6; }
    // ghosts: the lamp again, dim and coloured, on the other side of the middle
    if(ghost>.01){ vec3 a=vec3(0),b=vec3(0),d=vec3(0); for(int i=0;i<26;i++){ float fi=float(i)+.5,rr=sqrt(fi/26.),an=fi*G; vec2 v=vec2(cos(an),sin(an))*rr; a+=lamp(vec2(.5)-p*.80+v*.018,3.2); b+=lamp(vec2(.5)-p*1.75+v*.055,4.5); d+=lamp(vec2(.5)+p*1.45+v*.050,4.5);} c+=(a*vec3(.25,.9,.65)*.30+b*vec3(.8,.45,.9)*.34+d*vec3(.95,.6,.25)*.22)/26.*ghost*2.6*(1.-smoothstep(.75,1.,q)); }
    c=pow(max(c*exp2((dim-.5)*4.),0.),vec3(1./2.2));
    // the eye by night: colour goes out of the dark and stays in the lamp
    float l=dot(c,vec3(.3,.59,.11)), s=mix(1.,smoothstep(.30,.62,c.r),cold); vec3 n=l*mix(vec3(1),vec3(.93,1.0,1.10),cold); c=mix(n,c,s);
    // what is upon the glass
    vec4 dd=texture(D,p*.5+.5); c*=1.-dd.r*dust*.8; c+=dd.g*dust*(.055+1.2*g2)*vec3(.8,.9,1.); c=mix(c,vec3(.17,.18,.19)+g2*1.6,dd.b*mist*.8);
    // the light falling off, and the shadow of an eye not quite in its place
    float e=1.-smoothstep(mix(.97,.12,edge),mix(1.25,.98,edge),q); c*=mix(1.,e,min(1.,edge*2.5));
    if(off>.01){ float z=length(p-vec2(-.30,-.20)*1.); c*=1.-smoothstep(1.38-.72*off,1.55-.42*off,z); }
    c*=1.-smoothstep(1.-mix(.004,.09,rim),1.,q); c+=(h1(gl_FragCoord.xy)-.5)*.012;
    // the brass within the tube
    float br=exp(-pow((q-.996)/.0045,2.))*(.2+.8*clamp(-(p.x*.6+p.y*.8),0.,1.))*(1.-rim); c+=br*vec3(1.,.72,.42)*.13;
  }
  o=vec4(c+vec3(.012,.012,.014),1);
}
