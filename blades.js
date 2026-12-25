/* blades.js: what lies in the cell (25 Dec 2026). Nothing here is a picture of anything.
   A few thin curved blades hang in oil on black. Each is a real film: dark until light, eye and blade agree on an angle, then one deep colour.
   Two dials change what they are. "feather" cuts fine ribs into them, each rib tilted a hair differently, so light runs along it like light on a wing.
   "clear" empties them to glass: only edges, glints and the bending of what is behind. A third, "strap", lets straight lines join star to star
   (Hankin's way: through the points where the triangle's own inner circle touches its mirrors, so every line runs straight on through every mirror).
   Focus is true: a blade nearer or further than the focus has a wider edge and no ribs. No blur pass is needed.
   Colour is looked up by angle and thickness in the table feather.js works out. Light is kept linear and may go far above white. */
window.Blades = (function () {
'use strict';
const N = 9;
const SHADE = (HEAD, COMMON, TA, TS, S0, S1) => HEAD + `in vec2 v;out vec4 o;uniform sampler2D uWorld,uTab;uniform float uT,uPx,uHalf;uniform vec2 uMid;
uniform vec4 uStar,uDial,uLook,uLamp,uAir;uniform vec4 uWave[4];uniform vec4 uBa[${N}],uBb[${N}],uBc[${N}];uniform vec4 uTri[3];uniform vec4 uRod[3];
` + COMMON + `
#define PI 3.14159265
vec3 film(float c,float s){return max(textureLod(uTab,vec2((clamp(c,0.,1.)*${TA - 1}.+.5)/${TA}.,(clamp((s-${S0.toFixed(2)})/${(S1 - S0).toFixed(2)},0.,1.)*${TS - 1}.+.5)/${TS}.),0.).rgb,0.);}
vec3 rich(vec3 c,float k){float y=dot(c,vec3(.3,.55,.15));c=max(vec3(0.),mix(vec3(y),c,k));c.g+=.26*max(0.,c.b-c.g);c.r+=.05*max(0.,c.b-c.r);return c;}      // a screen's own blue is harsher than any feather's: let a little green in
vec3 world(vec2 p,float b){vec3 c=textureLod(uWorld,p/vec2(4.,2.4)+.5,b).rgb;return c*c;}
float hush(float a,float b,float x){return smoothstep(a,b,x);}
vec3 gH;            // half way between the lamp and the eye
vec2 gB;       // how far this piece of clear glass moves what is behind it
vec2 gW;float gWl;  // the waves passing here: how they lean the blades, how much light they carry
// one blade: its light, and how much of what is behind it is hidden
vec4 blade(vec2 p,int i){gB=vec2(0.);vec4 A=uBa[i],B=uBb[i],C=uBc[i];if(A.w<.02||C.w<.004)return vec4(0.);
 float cs=cos(A.z),sn=sin(A.z);vec2 q=p-A.xy;q=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y);if(abs(q.x)>A.w*1.6)return vec4(0.);
 float u=q.x/A.w,bend=B.y;q.y-=bend*(q.x*q.x)/A.w;float wd=B.x*A.w,uu=clamp(u,-1.2,1.2),hw=wd*(1.-uu*uu)*(1.+.42*uu),g=sqrt(1.+pow(2.*(bend-B.x*.6)*u,2.)),dd=(abs(q.y)-hw)/g;
 float off=abs(B.z-uLook.z),blur=off*uLook.w+uPx*1.1;if(dd>blur){float sw=(dd-blur)/(.05+.16*A.w);return vec4(0.,0.,0.,.62*exp(-sw*sw*2.)*min(1.,C.w)*(1.-.8*uDial.y));}float cov=smoothstep(blur,-blur,dd),vv=clamp(q.y/max(hw,.02),-1.,1.),side=vv<0.?-1.:1.,av=abs(vv);
 // ribs: fine, slanted back from the middle line, never outlined. Every rib has its own small tilt and its own strength
 float fe=uDial.x,sl=C.z,k=C.y/A.w,s=(q.x-abs(q.y)*sl+.035*A.w*sin(q.x*3.1/A.w+float(i)*2.)*av)*k,fw=(uPx+blur*.7)*k*sqrt(1.+sl*sl),see=(1.-hush(.22,.70,fw))*fe,f=fract(s)-.5,id=floor(s),h=h1(id*3.17+float(i)*17.3+side*5.);
 float s2=s*7.+av*2.,fw2=fw*7.,see2=(1.-hush(.22,.70,fw2))*fe,f2=fract(s2)-.5,h_=h1(floor(s2)*1.91+float(i)*7.);
 {vec2 b=vec2(uu*uu*uu*.5,side*av*av*av)*wd*cov*(.12+.75*uDial.y)*min(1.,C.w);gB=-vec2(cs*b.x-sn*b.y,sn*b.x+cs*b.y);}
 vec2 rd=vec2(1.,-side*sl)/sqrt(1.+sl*sl);
 vec2 t=vec2(u*.40,vv*(.62-.25*fe)),t0=t;t+=rd*(f*.85*see+(h-.5)*.22*see+f2*.55*see2+(h_-.5)*.20*see2);
 t=vec2(cs*t.x-sn*t.y,sn*t.x+cs*t.y)+vec2(cos(B.w),sin(B.w))*.38+gW;vec3 n=normalize(vec3(t,1.));
 float c=max(0.,dot(n,gH)),lobe=exp((c-1.)/uLamp.w),c0=n.z,ow=ns(q*2.1/A.w+vec2(uT*.021+float(i)*3.1,-uT*.017))-.5,th=C.x+uLook.x+.050*(vv*vv-.4)+.035*u+.10*ow+(h-.5)*.012*see;float cn=av*9.+ow*2.4+u*u*2.,cf=1.-hush(.2,.6,(uPx+blur)*9./max(hw,.03)),grain=mix(1.,.62+.55*pow(.5+.5*cos(cn*6.2832),2.),cf*(1.-.7*fe));
 vec3 F=rich(film(mix(c0,c,.5),th),1.45);float cl=uDial.y;
 float dark=mix(1.,mix(.16,1.,hush(.50,.24,abs(f)))*mix(1.,mix(.45,1.,hush(.5,.2,abs(f2))),see2),see);
 vec3 L=F*(uAir.x+uLamp.z*lobe*mix(1.,.65+.7*h,see))*dark*grain*(1.+gWl);
 // the back light: thin places glow at the rim, as a petal does
 L+=rich(film(.72,th+.05),1.5)*uAir.y*pow(av,3.)*(1.-.6*fe)*(.4+.6*u*u);
 L*=1.-.93*cl;
 // the edge: a hair of light where it faces the lamp, spread thinner when it is out of focus
 float e0=.0065+uPx*.8,ew=e0+blur*.8,ex=(dd+ew*.9)/ew,ed=exp(-ex*ex)*e0/ew;vec2 en=vec2(-2.*(bend-B.x*side)*u*side,side);en=normalize(vec2(cs*en.x-sn*en.y,sn*en.x+cs*en.y));float fc=max(0.,dot(en,uLamp.xy));
 L+=mix(vec3(1.),F*1.6,.55)*ed*(.018+3.4*fc*fc*fc*fc*clamp(.55+1.6*ow,.1,1.5))*(1.+gWl)*(.55+.9*cl);
 // glass: a second, inner line, and one hard glint
 t0=vec2(cs*t0.x-sn*t0.y,sn*t0.x+cs*t0.y)+vec2(cos(B.w),sin(B.w))*.38+gW;float gli=pow(max(0.,dot(normalize(vec3(t0*1.6,1.)),gH)),420.);L+=vec3(1.,.97,.92)*gli*(1.2+5.*cl)*(1.-.7*fe)*e0/ew*uAir.z;
 float a=cov*mix(.93,.20+.55*exp(-ex*ex*.12),cl);return vec4(L*cov*C.w,a*min(1.,C.w));}
// a rod of clear glass bent into a ring: it is only seen by what it does to the light behind it
vec4 rod(vec2 p,out vec2 push){push=vec2(0.);vec4 s=vec4(0.);for(int i=0;i<3;i++){vec4 R=uRod[i];if(R.w<.004)continue;vec2 d=p-R.xy;float r=length(d),w=.075+.03*float(i),x=(r-R.z)/w;if(abs(x)>1.)continue;vec2 e=d/max(r,.001);float z=sqrt(1.-x*x);push-=e*x*(1.-z)*w*3.4*R.w;
  vec3 n=normalize(vec3(e*x,z+.02));float g=pow(max(0.,dot(n,gH)),260.)*3.2+pow(max(0.,dot(n,normalize(vec3(-uLamp.xy*.8,.8)))),90.)*.25;s.rgb+=(vec3(1.,.98,.95)*g*(.35+.65*pow(.5+.5*dot(e,uLamp.xy),2.))+film(z,1.)*pow(1.-z,3.)*.35)*R.w;s.a=max(s.a,R.w*.62*pow(abs(x),5.));}return s;}
// star joined to star. uTri: each corner, half its angle, and how far along the sides the inner circle touches
float strap(vec2 p,float t,out vec2 nn){float best=9.;nn=vec2(1.,0.);for(int i=0;i<3;i++){vec4 K=uTri[i];vec2 r=p-K.xy,b=normalize(-K.xy);float D=K.w,a=K.z;vec2 q=vec2(dot(r,b),b.x*r.y-b.y*r.x);float sg=q.y<0.?-1.:1.;q.y=abs(q.y);vec2 T=D*vec2(cos(a),sin(a)),V=vec2(D*sin(t)/sin(a+t),0.),e=V-T;float m=clamp(dot(q-T,e)/dot(e,e),0.,1.);vec2 g=q-T-e*m;float d=length(g);if(d<best){best=d;vec2 g_=g/max(d,1e-4);g_.y*=sg;nn=vec2(b.x*g_.x-b.y*g_.y,b.y*g_.x+b.x*g_.y);}}return best;}
void main(){vec2 p=v*uHalf+uMid,P=p;vec2 rs=p-uStar.xy;float rho=length(rs);
 vec3 Lp=normalize(vec3(uLamp.xy*.95,1.));gH=normalize(Lp+vec3(0.,0.,1.));
 gW=vec2(0.);gWl=0.;for(int i=0;i<4;i++){vec4 G=uWave[i];if(abs(G.z)<.002)continue;float e=(rho-G.x)/G.y,e2=e+1.7,k=exp(-e*e),k2=exp(-e2*e2*.7);gW+=rs/max(rho,.05)*G.z*(k-.6*k2)*1.2;gWl+=G.w*(k-.75*k2);}gWl=max(gWl,-.85);
 vec2 push;vec4 rd=rod(p,push);p+=push;
 vec3 c=vec3(0.);float a=1.;for(int i=0;i<${N};i++){vec4 b=blade(p,i);c+=a*b.rgb;a*=1.-b.a;p+=gB;if(a<.02)break;}
 // far behind: almost nothing, a breath of colour under the ground
 {float fb=fbm(p*.55+vec2(uT*.013,-uT*.009)),f2=fbm(p*1.3+fb*2.+vec2(-uT*.01,uT*.016));c+=a*rich(film(.8,.96+.10*fb),1.2)*uAir.w*pow(f2,3.)*(1.+gWl);}
 if(uDial.z>.004){float tt=uLook.y;vec2 nn;float d=strap(P,tt,nn),h=uStar.w,s=max(h*.16,uPx*.8),ed=exp(-pow((d-h)/s,2.)),li=pow(max(dot(nn,uLamp.xy),0.),3.),lj=pow(max(dot(nn,-uLamp.xy),0.),3.);float I=ed*(.012+1.5*li*li+.12*lj)*min(1.,h*.16/(uPx*.8));vec3 F=rich(film(.6+.4*li,1.+uLook.x),1.2);float in_=smoothstep(h,h-s,d);c*=1.-uDial.z*.55*in_;c+=(mix(F*1.4,vec3(1.,.95,.86),li*.35)*I*.85*(.45+1.1*ns(P*2.3+uT*.03))+F*in_*.035)*uDial.z*(1.+1.5*max(0.,gWl));}
 c=c*(1.-rd.a)+rd.rgb;
 // the heart: where the mirrors meet, light gathers
 {float r2=rho/.42;c+=rich(film(.95,1.02+uLook.x),1.1)*uDial.w*(exp(-r2*r2)*.55+.10/(1.+r2*r2*.8));}
 c*=smoothstep(uStar.z,uStar.z*.55,rho);
 c=clamp(c,0.,48.);if(c.r!=c.r||c.g!=c.g||c.b!=c.b)c=vec3(0.);o=vec4(sqrt(c),1.);}`;
return { N, SHADE };
})();
