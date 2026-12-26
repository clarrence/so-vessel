/* crystal.js: one large piece of real cut glass, hung in front of the feathers, and the finish over everything (24 Dec 2026).
   The glass is a set of flat faces and one ball; its solid is what lies inside all of them. Each ray is followed exactly: bent as it goes in,
   thrown back inside wherever it cannot get out (total internal reflection), bent as it leaves. Red, green and blue bend by different
   amounts and are followed one by one: that is all the "fire" in a gem is. */
window.Crystal = (function () {
'use strict';
const NP = 34;
const GLASS = (HEAD, COMMON, OIL) => HEAD + `in vec2 v;out vec4 o;uniform sampler2D uPic,uWorld;uniform vec2 uAsp,uTilt;uniform float uT,uSoft;uniform vec4 uAt,uBall,uMatter,uEar;uniform vec4 uPc[5];uniform vec4 uPl[${NP}];uniform int uNp;uniform mat3 uG;
` + COMMON + OIL + `
const float CAM=4.2,BACK=.95;
vec3 world(vec2 p,float b){vec3 c=textureLod(uWorld,p/vec2(4.,2.4)+.5,b).rgb;return c*c;}
vec3 sq(vec3 c){return c*c;}
vec3 seen(vec2 p,float b){vec2 u=p/uAsp*.5+.5;u=1.-abs(1.-mod(u,2.));return sq(textureLod(uPic,u,b).rgb);}
// the nearest way in: the furthest of the faces that look at us
float into(vec3 a,vec3 r,out vec3 n,out float edge){float tn=-1e3,t2=-1e3,tf=1e3;n=vec3(0.,0.,1.);for(int i=0;i<uNp;i++){vec4 P=uPl[i];float k=dot(r,P.xyz),h=P.w-dot(a,P.xyz);if(k<0.){float t=h/k;if(t>tn){t2=tn;tn=t;n=P.xyz;}else t2=max(t2,t);}else if(k>0.)tf=min(tf,h/k);else if(h<0.)return -1.;}
 edge=tn-t2;float b=dot(a,r),c=dot(a,a)-uBall.x*uBall.x,q=b*b-c;if(q<0.)return -1.;q=sqrt(q);if(-b-q>tn){tn=-b-q;n=(a+r*tn)/uBall.x;edge=1.;}tf=min(tf,-b+q);return tn<tf?tn:-1.;}
float out_(vec3 a,vec3 r,out vec3 n){float tf=1e3;n=r;for(int i=0;i<uNp;i++){vec4 P=uPl[i];float k=dot(r,P.xyz);if(k>1e-5){float t=(P.w-dot(a,P.xyz))/k;if(t<tf){tf=t;n=P.xyz;}}}float b=dot(a,r),c=dot(a,a)-uBall.x*uBall.x,t=-b+sqrt(max(0.,b*b-c));if(t<tf){tf=t;n=(a+r*t)/uBall.x;}return max(tf,0.);}
vec4 gem(vec2 p,vec2 at,float s){vec3 ro=(vec3(0.,0.,CAM)-vec3(at,0.))/s,rd=normalize(vec3(p,-CAM)),n;float ed,t=into(ro,rd,n,ed);if(t<0.)return vec4(0.);
 vec3 h=ro+rd*t,V=-rd;float c0=max(0.,dot(n,V)),fr=.045+.955*pow(1.-c0,5.),len=0.;vec3 col=vec3(0.),mid=h;
 for(int ch=0;ch<3;ch++){float ior=uBall.y+uBall.z*(float(ch)-1.);vec3 r=refract(rd,n,1./ior),a=h-n*.002,m;float path=0.;vec3 q=vec3(0.);for(int b=0;b<4;b++){float d=out_(a,r,m);path+=d;if(b==0&&ch==1)mid=a+r*d*.45;a+=r*d;q=refract(r,-m,ior);if(dot(q,q)>.01)break;r=reflect(r,m);a+=r*.002;}
  vec3 w=a*s+vec3(at,0.);float lodb=.4+path*uBall.w;float x;if(dot(q,q)<.01){x=world(r.xy*1.3,3.)[ch]*.35;}else if(q.z<-.08){float k=(-BACK-w.z)/q.z;vec2 u=(w.xy+q.xy*k)*CAM/(CAM+BACK);x=seen(u,lodb)[ch];x=mix(x,world(q.xy*1.4,2.5)[ch],smoothstep(.75,1.7,length(u/uAsp)*.75));}else x=world(q.xy*1.5,3.)[ch]*.5;
  col[ch]=x;if(ch==1)len=path;}
 // what the glass is made of. Ice keeps a little red; marble has veins; plasma glows in them; gasoline is a skin of oil
 vec3 gm=mid*uG;float wv=fbm(gm.xy*2.3+gm.z*1.7+vec2(uT*.02,-uT*.015)),ve=abs(sin((gm.x*2.1+gm.z*1.3+wv*5.2+uT*.03)*2.2)),band=ns(vec2(gm.z*5.+wv*3.,2.));
 col*=mix(vec3(1.),exp(-len*vec3(.34,.09,.03)),uMatter.x);float vein=pow(1.-ve,5.);
 col=mix(col,mix(vec3(.92,.88,.82),vec3(.42,.20,.12),band)*(.18+.62*dot(col,vec3(.33))+.25*c0),uMatter.y*(.30+.45*smoothstep(.35,.7,wv)));col=mix(col,vec3(1.,.66,.24)*(.25+1.2*pow(max(0.,dot(n,normalize(vec3(-.4,.6,.7)))),4.)),uMatter.y*vein*.75);
 col+=uMatter.z*pow(1.-abs(sin((gm.y*1.7-gm.z+wv*6.-uT*.16)*2.)),9.)*mix(vec3(.45,.16,1.),vec3(.1,.9,.62),band)*(.5+1.7*uEar.y);
 vec3 R=reflect(rd,n);vec3 env=world(R.xy*1.25+vec2(0.,.12),2.5)*.80;float sun=pow(max(0.,dot(R,normalize(vec3(-.48+uTilt.x,.62+uTilt.y,.62)))),190.),sun2=pow(max(0.,dot(R,normalize(vec3(.72,-.22,.55)))),60.);
 vec3 skin=vec3(1.);if(uMatter.w>.01){skin=mix(skin,oil(210.+520.*fbm(h.xy*1.4+vec2(uT*.03,-uT*.02))+90.*h.y,max(.15,c0))*1.9,uMatter.w);fr=mix(fr,.16+.75*pow(1.-c0,2.),uMatter.w);}
 col=mix(col,env*skin,clamp(fr,0.,1.))+sun*2.6+sun2*vec3(.18,.23,.30);
 float px=2.*uAsp.y/float(textureSize(uPic,0).y)/s;float bev=1.-smoothstep(0.,.035+px,ed);col+=bev*(env*.34+.03)*skin;col*=.56;
 return vec4(col,1.);}
void main(){vec2 p=v*uAsp;vec4 m=textureLod(uPic,v*.5+.5,0.);vec3 c;
 // the lens of the camera: sharp on what matters, soft on the rest
 float coc=uSoft*clamp(1.-m.a,0.,1.);
 if(coc>.02){float rad=coc*.052;c=sq(m.rgb)*.6;float w=.6;for(int i=0;i<18;i++){float a=float(i)*2.39996+h2(gl_FragCoord.xy)*.35,q=sqrt((float(i)+.6)/18.)*rad;vec2 u=v*.5+.5+vec2(cos(a),sin(a))*q/uAsp*.5;vec4 s=textureLod(uPic,u,coc*3.);float k=mix(1.,.15,s.a*(1.-m.a)*step(.5,uSoft));vec3 l=sq(s.rgb);k*=1.+2.*dot(l,l);c+=l*k;w+=k;}c/=w;}else c=sq(m.rgb);
 if(uAt.w>.004){float s=uAt.z*uAt.w;vec2 g=p-uAt.xy;float rr=length(g)/s;
  // the light that comes through it lands beyond it: a shadow with a bright heart
  vec2 sh=g-vec2(.16,-.20)*s;float sr=length(sh)/s;c*=1.-.42*uAt.w*smoothstep(1.25,.45,sr);c+=uAt.w*world(vec2(0.,.3),4.)*.5*exp(-pow((sr-.92)*9.,2.))*max(0.,dot(normalize(sh+1e-4),vec2(.62,-.78)))*(.5+uEar.x);
  if(rr<1.25){vec4 k=gem(p,uAt.xy,s);c=mix(c,k.rgb,k.a);}
}
 for(int i=0;i<5;i++){vec4 P=uPc[i];if(P.z<.01)continue;vec2 g=p-P.xy;float rr=length(g)/P.z;if(rr<1.6){c*=1.-.30*smoothstep(1.5,.8,length(g-vec2(.12,-.16)*P.z)/P.z);if(rr<1.25){vec4 k=gem(p,P.xy,P.z);c=mix(c,k.rgb,k.a);}}}
 o=vec4(sqrt(max(c,0.)/(1.+.0*c)),m.a);}`;
// ---- the finish: a wave through the picture (light or dark), sharpening, bloom, fringes at the edge, a vignette, a breath of grain ----
const FINISH = HEAD => HEAD + `in vec2 v;out vec4 o;uniform sampler2D uPic;uniform float uSharp,uT;uniform vec2 uAsp;uniform vec4 uRip,uFilm,uSun,uWear,uAirA,uCamera;uniform vec3 uLit,uTopC,uLowC,uGlowC;uniform vec2 uSunAt;uniform sampler2D uSurf,uWater;uniform float uWet;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
vec3 at(vec2 u,vec2 ca){return vec3(texture(uPic,u+ca).r,texture(uPic,u).g,texture(uPic,u-ca).b);}
void main(){vec2 u=v*.5+.5,s=1./vec2(textureSize(uPic,0)),pp=v*uAsp;float rr=length(pp),an=atan(pp.y,pp.x),k_=uRip.z,q=rr;
 if(k_>.5&&k_<1.5)q=rr*(1.+.17*cos(an*uRip.w));else if(k_>1.5&&k_<2.5)q=rr+.11*sin(an*3.-rr*5.);else if(k_>2.5)q=max(abs(pp.x)*.94+abs(pp.y)*.34,abs(pp.y)*.94+abs(pp.x)*.34);
 float amp=abs(uRip.y),x_=(q-uRip.x)*6.,rg=exp(-x_*x_)-.55*exp(-(x_+2.2)*(x_+2.2));u-=pp/max(rr,.01)*.045*rg*amp/uAsp;
 vec2 wv=vec2(0.);if(uWet>.001){wv=texture(uWater,v*.5+.5).xy;wv=wv/(1.+length(wv)*1.5);u+=wv*.17*uWet/uAsp;}

 // heat: the air close to the ground bends what is seen through it, and it climbs
 float heat=uAirA.x*(.30+.70*smoothstep(.75,-1.05,v.y));if(heat>.01){vec2 hp=pp*vec2(3.4,2.1)-vec2(0.,uT*.62);float n0=ns(hp+ns(pp*1.3-vec2(0.,uT*.2))*2.),n1=ns(hp*2.3+vec2(4.,-uT*.5));u+=(vec2(n0-.5,(n1-.5)*.45)*.0085+vec2(n1-.5,0.)*.0035)*heat/uAsp;}
 // the glass at our end: fingerprints, a cloth's smear, frost creeping in from the rim
 vec2 su_=pp*.485/max(uAsp.x,uAsp.y)*sign(vec2(sin(uWear.w*47.),cos(uWear.w*31.)))+.5;vec3 sf=texture(uSurf,su_).rgb;float creep=smoothstep(2.05-1.05*uWear.z,2.55-.75*uWear.z,rr+.55*ns(pp*1.7+uWear.w*9.)),fr=sf.b*creep*min(1.,uWear.z*2.),mist=creep*uWear.z*.35;
 if(fr+mist>.004){vec2 e=vec2(1.5/1024.,0.);vec2 g=vec2(texture(uSurf,su_+e.xy).b-sf.b,texture(uSurf,su_+e.yx).b-sf.b);u+=g*creep*creep*.006*uWear.z;}
 float grease=(sf.r*sf.r*.85+pow(sf.g,3.)*.5*smoothstep(.35,.75,ns(pp*.9+uWear.w*5.)))*uWear.x*smoothstep(.15,1.2,rr);
 vec2 ca=v*dot(v,v)*.0011*uFilm.y+pp/max(rr,.01)*.004*rg*amp/uAsp;vec3 c=at(u,ca),a=texture(uPic,u+vec2(s.x,0.)).rgb,b=texture(uPic,u-vec2(s.x,0.)).rgb,d=texture(uPic,u+vec2(0.,s.y)).rgb,e=texture(uPic,u-vec2(0.,s.y)).rgb;vec3 lo=min(c,min(min(a,b),min(d,e))),hi=max(c,max(max(a,b),max(d,e)));
 const vec3 lum=vec3(.2126,.7152,.0722);float la=dot(a,lum),lb=dot(b,lum),ld=dot(d,lum),le=dot(e,lum),lc=dot(c,lum);
 float contrast=smoothstep(.025,.12,max(max(max(la,lb),max(ld,le)),lc)-min(min(min(la,lb),min(ld,le)),lc));
 if(contrast>.01){vec2 dir=vec2(-(ld-le),la-lb);dir=clamp(dir/(min(abs(dir.x),abs(dir.y))+.015),-3.,3.)*s;
 vec3 nearAA=(texture(uPic,u-dir*.30).rgb+texture(uPic,u+dir*.30).rgb)*.5;
 vec3 farAA=(texture(uPic,u-dir*.60).rgb+texture(uPic,u+dir*.60).rgb)*.5;
 vec3 filtered=mix(nearAA,farAA,.35);c=mix(c,clamp(filtered,lo,hi),contrast*.85);}
 c=clamp(c+(c*4.-a-b-d-e)*.18*uSharp*(1.-contrast),lo,hi);c*=c;
 // a real lens: every mirrored copy lies further off, so it falls out of focus by how far its light has come. Bright points open into discs
 if(uCamera.x>.001){float w0=textureLod(uPic,vec2(.5),4.).a,w1=texture(uPic,u).a,fo=w0*uCamera.y,co=clamp(abs(1.-fo/max(w1,.002))-.10,0.,1.3)*uCamera.x+mist*.012+grease*.0022,px=co/s.y*.5;if(px>1.){vec3 S_=c*.6;float W=.6,lod=max(0.,log2(px*.8));for(int i=0;i<16;i++){float fi=float(i)+.5,ra=sqrt(fi/16.),an_=fi*2.39996;vec2 uv=u+vec2(cos(an_),sin(an_))*ra*co*.5/uAsp;vec4 t=textureLod(uPic,uv,lod);vec3 q_=t.rgb*t.rgb;float near=smoothstep(-.5,.35,(t.a-w1)/max(w1,.002)+.35),w=(.35+near)*(1.+min(3.,max(q_.r,max(q_.g,q_.b))));S_+=q_*w;W+=w;}c=mix(c,S_/W,smoothstep(1.,2.5,px));}}
 vec3 g3=textureLod(uPic,u,3.2).rgb,g5=textureLod(uPic,u,4.8).rgb,g6=textureLod(uPic,u,6.2).rgb;vec3 gl=g3*g3*.40+g5*g5*.36+g6*g6*.30;gl*=smoothstep(.0,.30,max(gl.r,max(gl.g,gl.b)));c+=gl*uFilm.x;
 // the hour: the light has the sun's colour, and the dark is never quite empty, there is air in it
 {float yl=dot(c,vec3(.2126,.7152,.0722));vec3 t=c*uLit;t*=yl/max(dot(t,vec3(.2126,.7152,.0722)),1e-4);c=mix(c,t,uAirA.y*mix(1.,.55,smoothstep(.0,.6,yl)));
 float up=pow(clamp(v.y*.5+.5,0.,1.),.62);vec3 sk=mix(uLowC,uTopC,up);vec2 sd=pp-uSunAt*uAsp;float dl=length(sd);vec3 air=sk*(.5+.5*ns(pp*.7+vec2(uT*.012,0.)))+uGlowC*(.55*exp(-dl*1.1)+.5*exp(-dl*3.5));c+=air*uAirA.z*(1.-smoothstep(0.,.35,yl));
 // grease and frost glow with whatever light falls on them, and take a little away from what is behind
 vec3 fall=g5*g5*.55+g6*g6*1.1+air*uAirA.z*2.;float lamp_=.5+.5*dot(normalize(pp+1e-4),uAirA.w<9.?vec2(cos(uAirA.w),sin(uAirA.w)):vec2(0.));c=c*(1.-.16*grease-.30*fr)+fall*uLit*(grease*.55+fr*1.15+mist*.35)*(.45+.9*lamp_);}
 // the sun's shafts, as in daydreaming: what is bright, drawn out along the line to the sun; what is dark keeps its shadow
 if(uSun.z>.004){vec2 su=uSun.xy/uAsp*.5+.5;vec3 sm=vec3(0.);float n=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<12;i++){vec3 g=textureLod(uPic,mix(u,su,(float(i)+n)/12.*.72),3.6).rgb;g*=g;sm+=g*smoothstep(.16,.62,max(g.r,max(g.g,g.b)))*(1.-float(i)/14.);}c+=sm*uSun.z*.16*vec3(1.05,.95,.82);}
 if(uWet>.001){float glnt=dot(wv,vec2(-.6,.8));c*=1.+clamp(glnt*1.2,-.22,.30)*uWet;c+=vec3(.55,.85,1.)*pow(clamp(glnt*1.4,0.,1.),2.)*.34*uWet;}
 c*=1.+rg*amp*(uRip.y>0.?.42:-.62);c*=1.-uFilm.z*smoothstep(.55,1.75,length(v*vec2(.95,1.)));
 float y=dot(c,vec3(.2126,.7152,.0722));c=max(vec3(0.),mix(vec3(y),c,1.06));
 // one shoulder for the whole picture: the brightest channel is bent, the others follow it, and only what is far too bright goes white
 float hi_=max(c.r,max(c.g,c.b)),to=hi_<.55?hi_:.55+.45*(1.-exp(-(hi_-.55)/.62));c*=to/max(hi_,1e-4);c=mix(c,vec3(to),smoothstep(1.2,9.,hi_)*.72);c=sqrt(c);c=mix(c,c*c*(3.-2.*c),.22);
 float n=fract(52.9829*fract(dot(gl_FragCoord.xy+fract(uT*7.)*uFilm.w*61.,vec2(.0671,.00584))));o=vec4(c+(n-.5)*(1./255.+.020*uFilm.w*(1.-y)),1.);}`;
// ---- the cuts. Each is [slope of the crown, how far out, slope of the pavilion, how far, girdle, table, foot, second crown slope, how far, ball] ----
const D = Math.PI / 180, CUT = {
  brilliant: [34 * D, .62, 41 * D, .68, .99, .42, 1.2, 55 * D, .86, 1.04],
  drop: [66 * D, .66, 28 * D, .92, .62, 1.05, 1.2, 80 * D, .64, 1.12],
  quartz: [52 * D, .82, 52 * D, .82, .46, 1.4, 1.4, 90 * D, .50, 1.3],
  plate: [30 * D, .36, 30 * D, .36, .96, .22, .22, 62 * D, .92, 1.02],
  ball: [40 * D, 1.05, 40 * D, 1.05, 1.05, 1.05, 1.05, 60 * D, 1.05, .92],
  planet: [40 * D, .915, 40 * D, .915, .915, .90, .90, 65 * D, .915, .93],
  star: [58 * D, .60, 58 * D, .60, 1.4, 1.3, 1.3, 24 * D, .78, 1.15] };
const pl = new Float32Array(NP * 4), S = CUT.brilliant.slice();
/** the faces of the glass now: a mix of cuts, turned by a 3x3 matrix (columns are where x, y and z have gone) */
function faces(shape, N, M) { let k = 0; const add = (x, y, z, d) => { pl[k * 4] = M[0] * x + M[3] * y + M[6] * z; pl[k * 4 + 1] = M[1] * x + M[4] * y + M[7] * z; pl[k * 4 + 2] = M[2] * x + M[5] * y + M[8] * z; pl[k * 4 + 3] = d; k++; };
  const [ca, cd, pa, pd, g, tb, ft, sa, sd] = shape; for (let i = 0; i < N; i++) { const a = i / N * 2 * Math.PI, b = a + Math.PI / N, x = Math.cos(a), y = Math.sin(a), u = Math.cos(b), w = Math.sin(b); add(x * Math.sin(ca), y * Math.sin(ca), Math.cos(ca), cd); add(x * Math.sin(pa), y * Math.sin(pa), -Math.cos(pa), pd); add(x, y, 0, g); add(u * Math.sin(sa), w * Math.sin(sa), Math.cos(sa), sd); } add(0, 0, 1, tb); add(0, 0, -1, ft); return k; }
return { NP, GLASS, FINISH, CUT, faces, pl, S };
})();
