/* tube.js: a real kaleidoscope (24 Dec 2026). The eye is at one end of three mirrors, a cut diamond in front of it, the cell of feathers and glass
   at the other end. Nothing is folded by a formula: each ray is bent by the diamond, then bounces from mirror to mirror until it arrives.
   Mirrors at true angles tile the plane; mirrors that lean together close it into a ball; mirrors out of true break it. */
window.Tube = (function () {
'use strict';
const SHADE = (HEAD, COMMON, TA, TS, S0, S1) => HEAD + `in vec2 v;out vec4 o;uniform sampler2D uPic,uWorld,uTab;uniform vec2 uAsp,uTilt;uniform float uT,uOpen,uHalf,uPx,uFov,uSpin,uHush;uniform vec4 uMir[3];uniform vec4 uAt,uLens,uPulse,uEar,uCap,uSet,uMid,uIris,uKey,uCrack,uFocus;uniform vec2 uJoin;uniform mat3 uCam;
` + COMMON + `
vec3 film(float c,float s){return max(textureLod(uTab,vec2((clamp(c,0.,1.)*${TA - 1}.+.5)/${TA}.,(clamp((s-${S0.toFixed(2)})/${(S1 - S0).toFixed(2)},0.,1.)*${TS - 1}.+.5)/${TS}.),0.).rgb,0.);}
vec3 world(vec2 p,float b){vec3 c=textureLod(uWorld,p/vec2(4.,2.4)+.5,b).rgb;return c*c;}
float gSharp=1.,gLod=0.;
// the lens cap: a dome of metal feathers, ring lying on ring. uCap: how far it has come apart, the focus (0 on the cap, 1 through it), how many round, turn
// It comes apart from the middle. Each ring lifts towards us, grows, loses focus and is gone
vec4 cap(vec2 p){float N=uCap.z,hp=3.14159265/N,r=max(length(p),1e-3),a=atan(p.y,p.x);vec4 s=vec4(0.);
 for(int i=0;i<11;i++){float k=float(i),R0=.115*exp(k*.30);if(R0*2.6<r)continue;float g=clamp((uCap.x*13.6-k)/3.4,0.,1.);g=g*g*(3.-2.*g);if(g>.995)continue;float up=1.+.9*g*g,R=R0*up,off=mod(k,2.)*hp+g*g*(.55+.1*k)*(mod(k,2.)<.5?1.:-1.),id=floor((a-off+hp)/(2.*hp)),c_=id*2.*hp+off,da=a-c_;
  float x=(r*cos(da)-g*(R0*1.9+.22))/R,y=r*sin(da)/R*(1.+.8*g),T=.36,s_=1.-T,h=s_*sin(hp)*1.16,cc=max(0.,(T*T-h*h)/(2.*h)),ay=abs(y),d=x>s_?length(vec2(x-s_,ay+cc))-(h+cc):max(ay-h*mix(.50,1.,smoothstep(.1,s_,x)),-x-.02);
  float bl=uPx/R+.10*g+.075*uCap.y,cv=smoothstep(bl,-bl,d)*(1.-smoothstep(.55,1.,g));if(cv<.003)continue;
  // bronze under dark enamel: a hem, a shaft, fine ribs, light rolling round
  float n=fract((x-ay*1.1)*(15.+k))-.5,rib=smoothstep(.10+bl*8.,.0,abs(n)-.18)*smoothstep(.25,.05,bl*9.),hem=smoothstep(-.075,-.045,d),q=smoothstep(.022+bl,.004,ay);vec2 er=vec2(cos(c_),sin(c_)),et=vec2(-er.y,er.x);vec3 nn=normalize(vec3(er*((x-.62)*1.1+g*1.4)+et*(y/h*.55),1.)+vec3(er*n*.35*rib,0.));
  vec3 L=normalize(vec3(-.48+uTilt.x+.25*sin(uT*.13),.62+uTilt.y,.55));float up_=max(0.,dot(nn,normalize(L+vec3(0.,0.,1.)))),sp=pow(up_,34.);vec3 env=world(nn.xy*1.5+vec2(0.,.1),4.)+.012;
  vec3 en=film(nn.z,.98+.05*sin(k*2.))*env*(.35+.45*rib)+env*.03,au=vec3(1.05,.60,.22)*(env*.75+sp*.9+.015);vec3 c=mix(en,au,max(hem,q*.7));c+=sp*vec3(1.,.85,.6)*.35;c*=(.25+.75*smoothstep(.05,.9,x))*.17;c=max(vec3(0.),mix(vec3(dot(c,vec3(.33))),c,1.35));
  float shd=.0;s.rgb+=(1.-s.a)*c*cv;s.a+=(1.-s.a)*cv;
  // the ring above shades the one below
  float sh=exp(-pow(max(0.,d)/(.07+.2*g),2.))*(1.-cv)*(1.-g)*.55;s.a+=(1.-s.a)*sh;if(s.a>.995)break;}
 return s;}
// uSet: how much it is a ball, how far the mirrors' meeting point lies behind the cell, how black the third mirror is, how much each copy keeps its own light
// a cracked mirror: four straight breaks make up to eleven flat shards, one in three still true,, each a hair out of true. The error grows with every bounce, so the middle stays whole and the far copies come apart
// uCrack: how far out of true (radians), which break, how far the crack has run, how bright its edge
uniform vec3 uLit;vec3 gEdge=vec3(0.);
vec3 shards(vec3 a,vec3 N,int hi,vec3 amp,float fw){vec2 q=vec2(length(a.xy-uJoin)-1.1,(a.z-1.6)*.62);float id=0.,e=9.,s=uCrack.y*7.31+float(hi)*3.7;for(int j=0;j<4;j++){float f=float(j),an=6.2832*h1(s+f*1.7),c=(h1(s+f*2.9+5.)-.5)*1.9;vec2 n=vec2(cos(an),sin(an));float al=dot(q,vec2(-n.y,n.x)),d=dot(q,n)-c+.030*(ns(vec2(al*2.1,s+f))-.5);id+=d>0.?exp2(f):0.;float live=smoothstep(0.,.4,uCrack.z*7.-abs(al-1.5*(h1(s+f*4.3)-.5)));e=min(e,abs(d)+(1.-live)*9.);}
 float w=.0035+fw*.8,l=exp(-e*e/(w*w))*min(1.,.0035/w*1.6);gEdge+=amp*film(.35+.6*h1(id+s),1.02)*mix(vec3(1.),clamp(uLit,vec3(.25),vec3(2.)),.55)*l*uCrack.w*(.25+.75*h1(id*2.3+s));
 float on=step(.34,h1(id*1.93+s+4.));return vec3((h1(id*3.17+s)-.5)*on,(h1(id*5.71+s+2.)-.5)*on*.7,l);}
float gWay=30.;uniform sampler2D uSurf;uniform vec4 uWear;
vec3 trace(vec3 a,vec3 d){vec3 amp=vec3(1.);gEdge=vec3(0.);float way=0.,K=uSet.y,L=uAt.w;bool ball=uSet.x>.5;vec3 C=vec3(0.,0.,L+K);
 // a sphere round the point where all three mirrors meet looks the same in every one of them: a ray that misses it misses it for good
 if(ball){vec3 m=a-C;float b=dot(m,d);if(b*b-dot(m,m)+K*K<0.)return vec3(0.);}
 for(int b=0;b<20;b++){float tb=1e4;vec3 N=vec3(0.);int hi=0;for(int i=0;i<3;i++){float k=dot(uMir[i].xyz,d);if(k>1e-5){float t=(uMir[i].w-dot(uMir[i].xyz,a))/k;if(t<tb){tb=t;N=uMir[i].xyz;hi=i;}}}
  tb=max(tb,0.);float te;if(ball){vec3 m=a-C;float bb=dot(m,d),q=bb*bb-dot(m,m)+K*K;te=q<0.?2e4:-bb-sqrt(q);if(te<0.)te=2e4;}else te=d.z>1e-4?(L-a.z)/d.z:2e4;
  if(te<=tb){vec3 h=a+d*te,m=(h-C)/K;way+=te;gWay=way;vec2 q=ball?m.xy*K/max(-m.z,.05):h.xy,u=(q-uMid.xy)/uHalf*.5+.5;float face=ball?max(0.,-dot(d,m)):d.z,n=float(textureSize(uPic,0).x),lod=log2(max(1.,way*uPx*uFov/max(sqrt(face),.12)*n/(2.*uHalf)));
   vec4 s=textureLod(uPic,1.-abs(1.-mod(u,2.)),max(0.,lod-.15)+gLod);gSharp=s.a;vec3 c=s.rgb*s.rgb;
   // each copy is turned another way to the one lamp, so each has its own moment of light and its own shade of the colour
   vec3 lp=normalize(vec3(uMid.zw*.7,-1.)),hv=normalize(lp-d),nn=ball?m:vec3(0.,0.,-1.);float ck=max(0.,dot(hv,nn)),own=.42+1.25*exp((ck-1.)/.05);c*=mix(1.,own,uSet.w);
   vec3 f0=film(1.,1.)+.06,f1=film(mix(face,ck,.5),1.)+.06;c*=mix(vec3(1.),clamp(f1/f0,.35,2.2),.42); c*=1.+.10*uFocus.w; c+=film(mix(face,ck,.5),1.02)*(.015*uFocus.w);
   if(ball){float rim=pow(1.-face,3.);c=c*(mix(.55,1.35,smoothstep(0.,.7,face))+.5*rim)+film(.35+.5*ck,1.04)*rim*(.05+.55*exp((ck-1.)/.12));}
   float e=9.;for(int i=0;i<3;i++)e=min(e,uMir[i].w-dot(uMir[i].xyz,h));float fw=way*uPx*uFov;c*=mix(1.,smoothstep(0.,.004+fw,e),.10);
   float z=(way-uPulse.x)/uPulse.z,z1=z-2.1;c*=max(0.,1.+uPulse.y*(exp(-z*z)-.8*exp(-z1*z1)));      // a ring of light comes up the tube, and the same dark behind it
   return c*amp+gEdge;}
  if(tb>9e3)break;if(hi==2){amp*=1.-uSet.z;}if(amp.g<.012)break;a+=d*tb;way+=tb;float c=dot(d,N);vec2 mp=vec2(a.z*2.3,dot(a,vec3(-N.y,N.x,0.))*3.1);vec3 Nw=ball?N:normalize(N+.0007*vec3(ns(mp*.7)-.5,ns(mp*.7+7.)-.5,0.));if(uCrack.x>.0004){vec3 sh=shards(a,N,hi,amp,way*uPx*uFov);vec3 tx=vec3(-N.y,N.x,0.)/max(length(N.xy),.01);Nw=normalize(Nw+uCrack.x*(tx*sh.x+cross(N,tx)*sh.y)*2.);amp*=1.-.55*sh.z*min(1.,uCrack.w*3.);}c=dot(d,Nw);d-=2.*c*Nw;amp*=1.-.03*smoothstep(.60,.80,fbm(mp*3.7));amp*=mix(vec3(.945,.957,.950),vec3(1.),pow(max(0.,1.-c),5.));if(a.z<uAt.z-.6&&d.z<0.)break;}
 gSharp=0.;return vec3(0.);}
void main(){vec2 p=v*uAsp;float r=length(p);vec3 bg=world(p*min(1.,min(1.17/uAsp.y,1.97/uAsp.x)),0.);float edge=uOpen*2.6,in_=smoothstep(edge,edge-.05-.05*uOpen,r);vec3 c=bg;float win=in_;gSharp=0.;
 gLod=5.2*(1.-uCap.y)*step(uCap.x,.999)+uFocus.z*2.5*smoothstep(.18,.95,length(p-uFocus.xy));vec4 lid=uCap.x<.999?cap(mat2(cos(uCap.w),sin(uCap.w),-sin(uCap.w),cos(uCap.w))*p):vec4(0.);if(lid.a>.99)in_=0.;
 if(in_>0.){vec3 rd=normalize(vec3(p*uFov,1.)),eye=vec3(uAt.xyz);float cs=cos(uSpin),sn=sin(uSpin);mat2 T=mat2(cs,-sn,sn,cs);
  // the diamond: a flat table, eight facets, sixteen more. Which one is in front of this pixel is simply the lowest
  float z=0.,z2=1e3,sl=0.;vec2 g=vec2(0.);if(uLens.y>.001){z=0.;for(int i=0;i<24;i++){bool in8=i<8;float an=(in8?float(i)*.7853982:float(i)*.3926991+.1963495)+uLens.w,s=(in8?1.:1.75)*uLens.y,t=in8?uLens.x:uLens.x*1.38;vec2 e=vec2(cos(an),sin(an));float q=-s*(dot(p,e)-t);if(q<z){z2=z;z=q;g=e*s;}else z2=min(z2,q);}}
  float gap=(z2-z)/max(uLens.y,.001);sl=dot(g,g);
  if(sl<1e-6)c=trace(eye,uCam*normalize(vec3(T*rd.xy,rd.z)));
  else{vec3 n=normalize(vec3(g,1.));vec3 k=vec3(0.);float sh=0.;for(int i=0;i<3;i++){float N=2.417+(i==0?-.010:i==1?0.:.034)*uLens.z;vec3 q=refract(rd,vec3(0.,0.,-1.),1./N);q=refract(q,-n,N);if(dot(q,q)<.01)q=normalize(vec3(-rd.xy,rd.z));k[i]=trace(eye,uCam*normalize(vec3(T*q.xy,q.z)))[i];sh+=gSharp/3.;}c=k*.80;gSharp=sh;
   vec3 rf=reflect(vec3(0.,0.,-1.),n);c+=world(-rf.xy*2.2,3.)*.0008+pow(max(0.,dot(n,normalize(vec3(-.17+uTilt.x*.6,.20+uTilt.y*.6,1.)))),900.)*.07;}
  if(uLens.y>.001){float w=1.-smoothstep(.0,.007+uPx,gap);float hu=fract(atan(p.y,p.x)*1.273+uT*.01);c+=w*(.012+.03*uEar.z)*(.5+.5*cos(6.2832*(hu+vec3(0.,.33,.67))));}
  float ring=exp(-pow((r-edge+.03)*30.,2.))*step(.01,uOpen)*(1.-min(1.,uOpen));c+=ring*film(.4+.5*fract(atan(p.y,p.x)*.95),1.)*3.;c=mix(bg,c,in_);}
 if(uSet.x>.5){vec2 m=p/uKey.z;float q=dot(m,m);if(q<1.){vec3 N=vec3(m,sqrt(1.-q)),Kd=normalize(vec3(uKey.xy*.9,.75));float d=max(0.,dot(N,Kd)),e=1.-N.z;c*=mix(1.,.22+1.35*pow(d,1.25),uKey.w);c*=mix(vec3(1.),clamp((film(.25+.75*d,1.)+.05)/(film(.85,1.)+.05),.45,2.1),.55);
   float hl=dot(N,normalize(Kd+vec3(0.,0.,1.)));c+=vec3(1.,.98,.95)*(.55*pow(max(0.,hl),5000.)+.05*pow(max(0.,hl),600.)+.012*pow(max(0.,hl),30.))*uLit*uIris.w;
   // grease and fine scratches on the ball: nothing at all until the lamp rakes across them
   {vec3 sf=texture(uSurf,N.xy*.46/(.55+.45*N.z)+uWear.w).rgb;float gr=(sf.r*sf.r*.9+pow(sf.g,3.)*.6)*uWear.x+sf.b*uWear.z*(.25+1.4*e);c*=1.-.30*gr*(1.-d);c+=uLit*gr*(.055*pow(max(0.,hl),14.)+.012*d*d+.05*pow(e,4.)*d)*uIris.w;}
   c+=film(.35+.5*d,1.03)*pow(e,3.)*(.03+.5*d*d)*uIris.w;}}
 else{vec2 m=p-uKey.xy*.55;c*=mix(1.,.40+.95*exp(-dot(m,m)*.75),uKey.w);}
 c*=mix(uIris.z,1.,smoothstep(uIris.x+uIris.y,uIris.x,r))*uIris.w;c=mix(bg,c,win);      // the lamp and the iris belong to the tube: the sky outside it keeps its own light
 c=c*(1.-lid.a)+lid.rgb;gSharp=mix(gSharp,1.,lid.a);c*=mix(1.,.34,uHush);c=clamp(c,0.,60.);if(c.r!=c.r||c.g!=c.g||c.b!=c.b)c=vec3(0.);o=vec4(sqrt(c),clamp(gWay*.02,.001,1.));}`;
/** three mirrors from the three angles between them. The nearest any mirror comes to the axis, at the far end, is 1 */
const M = new Float32Array(12), o_ = {}; let half = 2;
function mirrors(A, B, C, L, roll) { const f = r => { const s = Math.sin(r) ** 2, c = 1 - s; return [C, A, B].map(q => Math.acos(Math.max(-1, Math.min(1, (-Math.cos(q) - s) / c)))); }, sum = q => q[0] + q[1] + q[2]; let lo = 0, hi = 1.2, r = 0;
  if (A + B + C > Math.PI + 1e-3) { for (let i = 0; i < 26; i++) { r = (lo + hi) / 2; if (sum(f(r)) < 2 * Math.PI) lo = r; else hi = r; } } const g = f(r), k = 2 * Math.PI / sum(g), r0 = Math.PI - g[0] * k / 2 + roll, th = [r0, r0 + g[0] * k, r0 + (g[0] + g[1]) * k], c = Math.cos(r), s = Math.sin(r); half = 1;
  for (let i = 0; i < 3; i++) { M[i * 4] = c * Math.cos(th[i]); M[i * 4 + 1] = c * Math.sin(th[i]); M[i * 4 + 2] = s; M[i * 4 + 3] = s * L + c; half = Math.max(half, 1 / Math.max(.2, Math.cos(Math.min(1.35, g[i] * k / 2)))); } half = Math.min(half, 4);
  // where the triangle is at the cell: its corners, the box that holds it, and the corner between the first two mirrors, where the star stands
  const at = [[0, 1], [1, 2], [2, 0]].map(([i, j]) => { const gap = i === 2 ? 2 * Math.PI - (th[2] - th[0]) : th[j] - th[i], m = th[i] + gap / 2, D = 1 / Math.cos(gap / 2); return [D * Math.cos(m), D * Math.sin(m), (Math.PI - gap) / 2, Math.tan(gap / 2)]; });
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (const q of at) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); } o_.r = r; o_.corner = at[0]; o_.tri = at; o_.mid = [(x0 + x1) / 2, (y0 + y1) / 2]; o_.box = Math.max(x1 - x0, y1 - y0) / 2 * 1.01; return r; }
return { SHADE, mirrors, M, at: o_, get half() { return half; } };
})();
