/* splat-stage.js: a dependency-free, full-bleed Gaussian splat stage (WebGL2).
   Drop it into any page:  const stage = await SplatStage.mount(canvas, {base:'assets/'});
   stage.settings (live values), stage.spotlights(on), stage.variation(), stage.flight(name), stage.destroy().
   Data in `base`: meta.json, path.json, sky.json, quick.bin, sharp.bin (59 floats per splat). */
window.SplatStage=(()=>{
const F=59,TEX=1020,NL=40;
const splatVS=`#version 300 es
precision highp float; precision highp sampler2D; precision highp int;
uniform sampler2D data; uniform mat4 view; uniform vec2 focal,vp; uniform vec3 cam; uniform float mixv,aperture,focusD,time; uniform int nA;
uniform vec3 uUp,uC,uG; uniform float uR,uSwirl,uFlow,uFlowPh,uRipple,uRipPh,uTwist,uSize,uStretch,uSpin,uHue,uSat,uWave,uWavePh,uExpo;
uniform vec4 uTap[4]; uniform vec4 uFinger; uniform float uLights,uDrag,uPull,uWarp,uSun; uniform vec2 uTouch; uniform vec4 uRip[6]; uniform vec4 uHit[4]; uniform vec4 uMus; uniform vec3 uE1,uE2; uniform float uExt,uIrid; uniform vec2 uMoon;
uniform vec3 uGrav; uniform int uCopy; uniform float uReveal,uScatter,uSplit,uRise,uBeat,uGhost,uSpinT,uDim,uLevel; uniform vec3 uTint; uniform vec3 uMoonL[2],uMoonC[2]; uniform vec2 uPotS; uniform vec3 uVoice; uniform float uVoiceS,uForm; uniform float uStr[12];
in int idx; out vec4 col; out vec2 uvq; flat out vec3 bok; uniform float uBok,uZone;
vec4 T(int k){int t=idx*15+k; return texelFetch(data,ivec2(t%${TEX},t/${TEX}),0);}
vec3 rotA(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
void main(){
 vec4 a=T(0),b=T(1),c=T(2); vec3 pos=a.xyz; float op=a.w*(idx<nA?1.0-mixv:mixv); vec3 s=b.xyz;
 gl_Position=vec4(0,0,2,1); if(op<0.004)return;
 bool under=dot(pos-uC,uUp)/uR<-0.131; if(uCopy>0&&(under||(idx>=nA&&(idx&1)==1)))return;   // drifting copies use half the points, and never the reflections
 float f[48]; for(int k=0;k<12;k++){vec4 v=T(3+k); f[k*4]=v.x;f[k*4+1]=v.y;f[k*4+2]=v.z;f[k*4+3]=v.w;}
 vec4 q=vec4(b.w,c.x,c.y,c.z); vec3 dc=vec3(c.w,f[0],f[1]);
 vec3 rel=(pos-uC)/uR; float hh=dot(rel,uUp); float rr=length(rel-uUp*hh);
 float tw=uTwist*sin(3.0*rr-uRipPh); rel=rotA(rel,uUp,tw);
 vec3 p3=rel*3.1; rel+=uFlow*vec3(sin(p3.y+uFlowPh)+sin(1.7*p3.z-uFlowPh), sin(p3.z+uFlowPh)+sin(1.7*p3.x-uFlowPh), sin(p3.x+uFlowPh)+sin(1.7*p3.y-uFlowPh));
 rel+=uUp*uRipple*sin(9.0*rr-uRipPh);
 vec3 echo=vec3(0);
 for(int i=0;i<4;i++){vec4 k=uHit[i]; if(k.y<=0.0)continue; vec3 tt=vec3(k.x-rr*0.32, k.x-0.12-rr*0.45, k.x-0.28-rr*0.6);
  echo+=k.y*step(vec3(0),tt)*smoothstep(vec3(0),vec3(0.9),tt)*exp(-max(tt,vec3(0))/vec3(2.2,3.4,5.0));}
 echo=min(echo,vec3(1.3));
 rel+=uUp*0.03*echo.x*sin(rr*5.0-time*0.8);
 vec2 pp=vec2(dot(rel,uE1),dot(rel,uE2));
 float ta=uDrag*(1.15-0.65*min(rr,1.4))+uWarp*0.16*sin(time*0.13)*(rr-0.45);
 vec2 fd=pp-uTouch; float fg=exp(-dot(fd,fd)/0.14)*uFinger.z;
 vec2 moved=uTouch+mat2(cos(fg*1.5),sin(fg*1.5),-sin(fg*1.5),cos(fg*1.5))*fd-pp;
 rel+=uE1*moved.x+uE2*moved.y+uUp*0.16*fg*uWarp;
 rel=rotA(rel,uUp,ta);
 float lift=uWarp*(0.028*sin(rr*7.0-time*0.55)+0.02*sin(atan(pp.y,pp.x)*3.0+time*0.31)*rr); float glow=0.0;
 for(int i=0;i<6;i++){vec4 r=uRip[i]; if(r.w<=0.0)continue; vec2 d=pp-r.xy; float L=length(d)+1e-4, x=L-r.z*0.34;
  float env=r.w*exp(-r.z*0.36)*exp(-x*x/0.09)*smoothstep(0.0,0.25,r.z), wv=sin(x*13.0);
  lift+=0.14*uWarp*env*wv; vec2 dir=d/L; rel+=(uE1*dir.x+uE2*dir.y)*0.05*uWarp*env*wv; glow+=env*max(wv,0.0);}
 rel+=uUp*lift;
 // ---- every point is also a particle: it can leave its place, wind into arms, part, rise, fall, arrive and vanish ----
 float h1=fract(sin(float(idx)*12.9898)*43758.5453), h2=fract(sin(float(idx)*78.233)*24634.6345), h3=fract(sin(float(idx)*39.425)*12414.133), cp=float(uCopy); bool voice=uCopy==3; if(voice) cp=0.0;
 float loose=clamp(uScatter*1.6-0.6*h1,0.0,1.0); loose=loose*loose*(3.0-2.0*loose);
 if(uCopy>0&&!voice) loose=max(loose,0.5+0.5*h2);                                   // the doubled points are always adrift
 vec3 rd=rel-uUp*dot(rel,uUp); float r0=length(rd);
 rel=rotA(rel,uUp,(1.2+2.2*h2)*loose*(0.4+r0)+uSpinT*0.5/pow(0.3+r0,1.5)*loose+cp*(1.9+2.6*h3)); // turning faster near the middle winds them into arms
// loose points bunch along two winding arms, the way a galaxy keeps its shape while everything in it moves
 float th0=atan(dot(rel,uE2),dot(rel,uE1)), armPh=2.0*th0-6.0*r0+uSpinT*0.6, bunch=(0.42+0.3*min(cp,1.0))*sin(armPh)*loose; rel=rotA(rel,uUp,bunch);
 float onArm=0.5+0.5*cos(armPh+2.0*bunch);
 float lane=smoothstep(0.0,0.3,abs(sin(3.1*r0+1.7*sin(2.0*th0+3.0*r0+uSpinT*0.3)+0.6*sin(5.0*th0-uSpinT*0.2))));
 rd=rel-uUp*dot(rel,uUp);
 rel+=rd*loose*(0.2+0.85*h3+0.3*cp+0.16*echo.x)+uUp*loose*((h1-0.35)*0.45+uRise*(0.3+1.3*h2)*(uRise>0.0?1.35*exp(-r0*r0*1.1)+0.12:0.5+r0)+0.07*sin(time*0.22+h2*40.0));
 float sd=dot(rel,uE1); rel+=uE1*sign(sd)*uSplit*(0.4+0.22*h3)*smoothstep(0.0,0.06,abs(sd))+uUp*sign(sd)*uSplit*0.07; // the whole parts in two
 rel*=1.0+uBeat*0.05*(0.5+r0);
 float helixA=1.0;
 if(voice){ // the voice is a double helix of light standing on the pot and climbing toward the moon: two strands, faint rungs between
  float strand=h1<0.44?0.0:(h1<0.88?1.0:2.0), u=fract(h2+time*0.011*(0.6+0.8*h3));          // the dust itself streams slowly along the body
  float breath=sin(time*0.52), ringy=smoothstep(0.0,1.0,uForm)*(1.0-smoothstep(1.0,2.0,uForm));
  float turns=0.7+0.7*uVoice.y, ang=u*turns*6.2832+time*0.1, rad=(0.08+0.62*u*u)*(1.15-0.3*uVoice.y)*(1.0+0.14*breath);   // a jet from the heart of a galaxy: it only hints at a twist, and opens as it climbs
  vec2 a0=vec2(cos(ang),sin(ang)), xz=a0*(strand>0.5&&strand<1.5?-1.0:1.0)*rad;
  if(strand>1.5) xz=vec2(cos(h3*6.2832),sin(h3*6.2832))*rad*sqrt(h1*8.3-floor(h1*8.3));     // a third of the dust fills the body of it
  xz+=0.012*vec2(sin(h3*60.0+time*0.3),cos(h1*50.0-time*0.25));                       // a little breath in each mote
  float down=fract(h3*7.7)<0.28?-0.45:1.0;                                               // and a shorter, fainter twin falls below the pot
  vec3 helix=uUp*(0.12+u*2.3*(1.0+0.05*breath))*down+uE1*xz.x+uE2*xz.y;
  helix+=(uE1*sin(u*3.2-time*0.33)+uE2*cos(u*2.6-time*0.26))*0.2*u;                       // it sways along its length, like weed in a slow tide
  // its second shape: two great rings crossing above the pot, like the hoops of an armillary sphere
  float ra=u*6.2832+time*0.08*(strand>0.5?-1.0:1.0), tilt=strand>0.5&&strand<1.5?1.05:-0.55, rr2=(strand>1.5?0.35+0.5*h3:0.85)*(1.0+0.07*breath)+0.06*sin(ra*3.0+time*0.3);
  vec3 ring=(uE1*cos(ra)+uE2*sin(ra)*cos(tilt)+uUp*sin(ra)*sin(tilt))*rr2+uUp*0.95;
  // its third: a pair of long wings opening from the middle
  float side=strand>0.5&&strand<1.5?-1.0:1.0, span=u*1.9, lift=0.35+0.55*sin(u*2.4+0.35*sin(time*0.35))-0.25*u*u;
  vec3 wing=uE1*side*span*(strand>1.5?h3:1.0)+uUp*(0.45+lift*(strand>1.5?0.5+0.5*h3:1.0))+uE2*0.25*sin(u*3.0+time*0.2)*side;
  rel=mix(mix(helix,ring,smoothstep(0.0,1.0,uForm)),wing,smoothstep(1.0,2.0,uForm));
  vec3 sc=vec3(fract(h1*17.3),fract(h2*23.7),fract(h3*31.1))-0.5; sc*=4.0*dot(sc,sc);                 // dust, thick at the heart of each stream and thinning outward
  rel+=sc*(0.1+0.42*u)+0.04*vec3(sin(h3*60.0+time*0.22),cos(h1*50.0-time*0.18),sin(h2*40.0+time*0.15));
  // always faintly there; the voice lights it from the foot upward, and light runs slowly along it
  float lit=smoothstep(0.0,0.45,0.2+uVoiceS*1.15-u*mix(1.0,0.5,min(uForm,1.0)));
  helixA=(0.17+0.83*lit)*(0.72+0.28*sin(u*5.0-time*0.55))*(0.85+0.15*breath)*mix(smoothstep(0.0,0.1,u)*smoothstep(1.0,0.82,u),1.0,ringy)*(strand>1.5?0.5:1.0)*(1.0-0.45*u)*(down<0.0?0.5:1.0); }
 float rN=length(rel-uUp*dot(rel,uUp));
 float gate=uReveal*1.38-(0.72*min(r0,1.3)/1.3+0.28*h1)-0.02, vis=smoothstep(0.0,0.14,gate), front=exp(-pow((gate-0.05)/0.07,2.0));
 rel=rotA(rel,uUp,(1.0-vis)*2.6); rel+=uUp*(1.0-vis)*(0.45+0.8*h2)+rd*(1.0-vis)*0.6;                        // arriving down a spiral
 op*=vis*mix(1.0,0.8,loose); if(voice) op*=helixA*(0.4+0.6*uVoice.x)*(0.5+0.5*h3)*0.3; else if(uCopy>0) op*=uGhost*(0.15+0.25*h1)*(0.2+1.3*onArm*onArm)*(1.0+0.8*uVoice.x);
 if(op<0.004)return;
 if(!voice){ rel+=uUp*0.17*uVoiceS*exp(-r0*r0*5.0)*(0.65+0.35*sin(time*0.52)); rel*=1.0+0.035*uVoice.x; }   // the heart of the pot is drawn up into the voice, and the whole of it swells as she sings
 if(uGrav.x>.002&&loose>.01){vec3 pl=rel-uUp*dot(rel,uUp);float rg=max(length(pl),.10),om=1.15/pow(rg+.25,1.5),ec=.08+.30*h2,ph=om*uGrav.y+6.2832*h1,gw=uGrav.x*loose;
  vec3 dir=rotA(pl/rg,uUp,(om*uGrav.y+2.*ec*(sin(ph)-sin(6.2832*h1)))*gw);float th=atan(dot(dir,uE2),dot(dir,uE1)),rk=rg*(1.-ec*ec)/(1.+ec*cos(ph))*1.08*(1.+uGrav.z*.28*cos(2.*(th-uMoon.x)));
  rel=dir*mix(rg,rk,gw)+uUp*(dot(rel,uUp)+gw*rk*.42*(h3-.5)*sin(ph+h3*9.));}
 pos=uC+rel*uR;
 float band=0.5+0.5*sin(rr*7.0+atan(rel.x,rel.y)*2.0-uWavePh);
 op*=1.0-uWave*smoothstep(0.55,1.0,band); s*=uSize*(1.0+0.35*uWave*(band-0.5));
 float big=max(s.x,max(s.y,s.z)); s*=mix(vec3(1.0-0.45*uStretch),vec3(1.0+1.6*uStretch),step(vec3(big*0.999),s));
 float part=voice?0.92:max(loose,1.0-vis);
 s=mix(s,vec3(min(max(s.x,max(s.y,s.z)),0.014*uR)*(0.35+0.6*h3)),part*0.88);                         // loose points shrink to motes
 s*=1.0+uBeat*0.12+front*1.3+echo.x*0.18+0.12*uLevel; if(voice) s*=0.55+0.25*uVoice.x;
 vec4 pc=view*vec4(pos,1.0); if(pc.z<0.05)return;
 // touch: everything below is in units of the shorter screen side
 float U=min(vp.x,vp.y); vec2 sp=vec2(focal.x*pc.x/pc.z,focal.y*pc.y/pc.z)/U, push=vec2(0); float glint=0.0, swell=0.0;
 for(int i=0;i<4;i++){vec4 t=uTap[i]; if(t.w<=0.0)continue; vec2 d=sp-t.xy; float L=length(d)+1e-4;
  float ring=exp(-pow((L-t.z*0.75)/0.07,2.0))*exp(-t.z*1.3)*t.w;
  push+=d/L*ring*0.09*sin(L*38.0-t.z*16.0+1.6); glint+=ring*0.25; swell+=ring;}
 if(uFinger.z>0.001){vec2 d=sp-uFinger.xy; float g=exp(-dot(d,d)/0.028)*uFinger.z; vec2 n=vec2(-d.y,d.x);
  push+=d*g*0.55+n*g*(0.9*sin(time*2.3+rr*5.0))+0.025*g*vec2(sin(time*7.0+f[2]*60.0),cos(time*6.0+f[3]*60.0));
  swell+=g*0.9;
  // a blade of light sweeping through the finger
  float ang=time*0.9+uFinger.w; vec2 dir=vec2(cos(ang),sin(ang)); float off=abs(d.x*dir.y-d.y*dir.x);
  glint+=uFinger.z*(exp(-off*off/0.0006)*exp(-dot(d,d)/0.35)*0.2+g*0.08);}
 // the shine on the metal is a mirrored world rebuilt beneath it: look at it only through the base, never from outside
 if(under){ vec3 cr=(cam-uC)/uR, now_=(pos-uC)/uR; float hc=dot(cr,uUp), hp=dot(now_,uUp), pl=-0.12, w_=0.0;
  if(hc>pl&&hp<pl){ vec3 x_=mix(cr,now_,(hc-pl)/(hc-hp)); w_=1.0-smoothstep(0.62,0.72,length(x_-uUp*dot(x_,uUp))); w_*=smoothstep(0.02,0.25,(hc-pl)/length(cr)); }
  op*=w_*(1.0-loose); if(op<0.004)return; }
 s*=1.0+swell*0.5;
 float w=q.x,x=q.y,y=q.z,z=q.w;
 mat3 R=mat3(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y), 2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x), 2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y));
 float sa=uSpin*sin(5.0*rr+hh*8.0-uFlowPh)+tw+swell*1.6+ta+fg*1.5;
 mat3 Q=mat3(rotA(R[0],uUp,sa),rotA(R[1],uUp,sa),rotA(R[2],uUp,sa));
 mat3 M=mat3(view)*Q*mat3(s.x,0,0,0,s.y,0,0,0,s.z); mat3 S=M*transpose(M);
 mat3 J=mat3(focal.x/pc.z,0,0, 0,focal.y/pc.z,0, -focal.x*pc.x/(pc.z*pc.z),-focal.y*pc.y/(pc.z*pc.z),0);
 mat3 P=J*S*transpose(J);
 float coc=aperture*min(max(abs(1.0-focusD/pc.z)-uZone,0.),1.8);
 float bk=uBok*smoothstep(2.4,6.,coc)*smoothstep(1.5,5.,coc*coc/((P[0][0]+P[1][1])*.5+.3));
 float det0=(P[0][0]+0.3)*(P[1][1]+0.3)-P[0][1]*P[0][1]; P[0][0]+=coc*coc; P[1][1]+=coc*coc;
 float det1=(P[0][0]+0.3)*(P[1][1]+0.3)-P[0][1]*P[0][1];
 op*=clamp(sqrt(max(det0,1e-4)/max(det1,1e-4)),0.05,1.0);
 float m=(P[0][0]+P[1][1])*.5, r=length(vec2((P[0][0]-P[1][1])*.5,P[0][1]));
 float l1=m+r+0.3,l2=max(m-r+0.3,0.1);
 vec2 e=vec2(P[0][1],m+r-P[0][0]); e=length(e)<1e-6?vec2(1,0):normalize(e);
 vec2 major=min(sqrt(2.*l1),256.)*e, minor=min(sqrt(2.*l2),256.)*vec2(e.y,-e.x);
 vec3 n=rotA(normalize(pos-cam),uUp,uSwirl*sin(2.0*rr+uRipPh*0.5)+swell*1.5); float X=n.x,Y=n.y,Z=n.z;
 float Yb[15];
 Yb[0]=-0.4886025*Y; Yb[1]=0.4886025*Z; Yb[2]=-0.4886025*X;
 Yb[3]=1.0925484*X*Y; Yb[4]=-1.0925484*Y*Z; Yb[5]=0.3153916*(2.*Z*Z-X*X-Y*Y); Yb[6]=-1.0925484*X*Z; Yb[7]=0.5462742*(X*X-Y*Y);
 Yb[8]=-0.5900436*Y*(3.*X*X-Y*Y); Yb[9]=2.8906114*X*Y*Z; Yb[10]=-0.4570458*Y*(4.*Z*Z-X*X-Y*Y);
 Yb[11]=0.3731763*Z*(2.*Z*Z-3.*X*X-3.*Y*Y); Yb[12]=-0.4570458*X*(4.*Z*Z-X*X-Y*Y); Yb[13]=1.4453057*Z*(X*X-Y*Y); Yb[14]=-0.5900436*X*(X*X-3.*Y*Y);
 vec3 h=vec3(0); vec3 G=min(uG*(1.0+uExt*echo*echo),vec3(160.0));
 if(uCopy==0){for(int k=0;k<15;k++){h+=(k<3?G.x:(k<8?G.y:G.z))*Yb[k]*vec3(f[2+k],f[17+k],f[32+k]);}}
 vec3 rgb=0.5+0.2820948*dc+h;
 rgb=rotA(rgb,vec3(0.57735),uHue*(0.6+0.8*sin(rr*4.0+uWavePh*0.5)));
 float lum=dot(rgb,vec3(0.3,0.59,0.11)); rgb=clamp(mix(vec3(lum),rgb,uSat)*uExpo,0.,1.);
 if(uLights>0.001&&uCopy==0){ vec3 lit=vec3(0); vec2 p2=vec2(dot(rel,uE1),dot(rel,uE2));
  p2+=0.13*sin(p2.yx*3.1+vec2(time*0.11,-time*0.083))+0.06*sin(p2.yx*7.3+vec2(-time*0.07,time*0.096)+hh*4.0);
  for(int i=0;i<${NL};i++){float fi=float(i); vec4 k=fract(sin(vec4(fi*12.9898,fi*78.233,fi*37.719,fi*4.581)+1.7)*43758.5453);
   float a=k.x*6.2832+time*(k.y-0.5)*0.13, rad=0.1+1.05*sqrt(k.z)+0.12*sin(time*0.061+k.w*6.28);
   vec2 c=mix(rad*vec2(cos(a),sin(a)),uTouch+0.22*vec2(cos(a*3.0),sin(a*3.0)),uPull*(0.3+0.6*k.w));
   float t=a*1.7+time*(k.w-0.5)*0.11; vec2 q=mat2(cos(t),-sin(t),sin(t),cos(t))*(p2-c);
   float size=0.055+0.11*k.y*k.y, stretch=1.0+2.6*(0.5+0.5*sin(time*0.09+k.z*6.28));
   q.y+=sin(time*0.07+k.x*6.28)*1.8*q.x*q.x;
   float blob=exp(-(q.x*q.x/stretch+q.y*q.y*stretch)/(size*size));
   float ring=exp(-pow((length(q)-size*1.7)/(size*0.3),2.0))*(0.55+0.45*sin(atan(q.y,q.x)*2.0+time*0.2));
   float shape=mix(blob,ring,smoothstep(0.2,0.9,sin(time*0.05+k.x*9.0)));
   vec3 hue=0.55+0.45*cos(6.2832*(k.z+time*(0.008+0.012*k.w))+vec3(0,2.1,4.2));
   float flick=0.6+0.4*sin(time*(0.2+0.5*k.y)+k.x*20.0);
   if(uMus.x>0.001){ // while the drums play each lamp belongs to the music: its size is one band of the strings, its colour moves with the note he sings and steps on at every drum, and each drum sends a ring of light out of it
    float sv=uStr[int(k.z*11.99)], age=max(0.0,uMus.y-k.w*0.09), rr=size*(1.2+3.4*age);
    float wave=exp(-pow((length(q)-rr)/(size*0.3),2.0))*exp(-age*2.4)*uMus.z*step(0.001,age);
    float body=blob*(0.4+1.7*sv)+ring*0.5*sv;
    shape=mix(shape,body+wave*1.5,uMus.x); flick=mix(flick,0.55+0.5*sv+0.9*exp(-age*5.0)*uMus.z,uMus.x);
    hue=mix(hue,0.55+0.45*cos(6.2832*(k.z*0.4+uVoice.y*0.55+uMus.w*0.085)+vec3(0,2.1,4.2)),uMus.x); }
   lit+=hue*shape*flick;}
  lit=min(lit,vec3(1.1))*uLights;
  rgb=rgb*(1.0-0.3*uLights)+lit*(0.12+rgb*0.95)+glow*0.12*(0.3+rgb); }
 // thin-film colour that slides with the viewing angle, like the sheen on a pigeon's neck
 float ct=abs(dot(normalize(cam-pos),uUp)), th=1.7+0.9*sin(rr*4.0-time*0.33)+0.5*sin(atan(rel.x,rel.y)*3.0+time*0.21);
 vec3 film=0.5+0.5*cos(6.2832*th*ct*vec3(1.0,1.23,1.52)+time*0.25);
 float shine=dot(rgb,vec3(0.3,0.59,0.11));
 rgb=max(rgb+(uIrid+0.35*echo.y)*(film-0.42)*(0.14+1.1*shine),0.0);
 // loose points each carry their own film of colour; the edge of a reveal burns through the spectrum
 float mote=max(part,min(cp,1.0));
 vec3 iri=0.5+0.5*cos(6.2832*(h1+0.35*r0+0.025*time+ct*1.3)+vec3(0.0,2.1,4.2));
 rgb=mix(rgb,mix(rgb,iri,0.62)*(1.0+0.7*shine),mote*0.85)+iri*front*1.5;
 rgb*=mix(1.0,(0.4+0.6*(0.5+0.5*sin(time*(0.25+0.5*h2)+h1*60.0)))*(0.55+0.75*onArm)*(0.3+0.7*lane),mote);
 if(!voice) rgb*=mix(vec3(1.0),mix(vec3(1.16,0.98,0.8),vec3(0.9,0.97,1.12),clamp(r0/1.3,0.0,1.0)),mote);   // warm toward the middle, cool at the rim
 // the strings light the dust in rings: low notes near the middle, high notes at the rim
 float sb=clamp(rN/2.1,0.0,0.999)*11.0; int si=int(sb); float sg=mix(uStr[si],uStr[min(si+1,11)],fract(sb));
 rgb+=sg*sg*mote*mix(vec3(0.55,0.68,1.0),vec3(1.0,0.82,0.55),sb/11.0)*0.55;
 if(!voice){ float vr=mix(0.1,1.15,uVoice.y); rgb+=vec3(0.72,0.85,1.0)*uVoice.x*exp(-pow((r0-vr)/0.24,2.0))*(0.14+0.3*mote); }   // the note she sings is a ring of silver on the pot: low notes at the heart, high at the rim
 if(voice) rgb=(vec3(0.82,0.9,1.0)+0.16*cos(6.2832*(h2*0.6+uVoice.y*0.5)+vec3(0.0,2.1,4.2)))*(0.6+0.5*uVoice.z);                // silver, with only a breath of colour
 // light from the two moons, falling on whichever side faces each
 vec2 fromPot=sp-uPotS; float fl=length(fromPot)+1e-4;
 for(int i=0;i<2;i++){ float facing=clamp(dot(fromPot/fl,uMoonL[i].xy)*0.7+0.45,0.0,1.0);
  rgb+=uMoonL[i].z*facing*facing*smoothstep(0.0,0.12,fl)*uMoonC[i]*(0.1+0.9*shine)*(1.0-0.6*mote); }
 rgb=rgb*uTint*(1.0-uDim*(0.6+0.35*h2*sin(time*4.0+h1*30.0)))*(1.0+uBeat*0.22+0.18*uLevel);         // tint, the guttering of a wick, the pulse
 // the moon circling the rim
 float ang=atan(dot(rel,uE2),dot(rel,uE1)), da=atan(sin(ang-uMoon.x),cos(ang-uMoon.x));
 float onRim=exp(-pow((rr-0.9)/0.17,2.0));
 rgb+=uMoon.y*onRim*(exp(-da*da/0.09)*vec3(0.62,0.7,0.95)+0.25*exp(-pow(da+0.55,2.0)/0.35)*film)*(0.35+shine);
 float sunward=clamp(0.5+(sp.x*0.4-sp.y*0.9)*2.2,0.0,1.0);
 rgb+=uSun*sunward*sunward*vec3(0.55,0.3,0.07)*(0.12+shine);
 rgb+=glint*(vec3(1.0,0.86,0.66)*0.18+rgb*0.55);
 if(under){float lu=dot(rgb,vec3(0.3,0.59,0.11)); rgb*=0.96/(1.0+1.0*max(lu-0.4,0.0));}   // the shine stays silver, never white
 col=vec4(min(rgb,1.0)*(1.+1.3*bk*max(mote,min(glint,1.))*smoothstep(.35,.85,max(rgb.r,max(rgb.g,rgb.b)))),op);
 {float sl=length(sp),ck=1.05*smoothstep(.22,.66,sl)*bk;vec2 cd=-sp/max(sl,1e-4);bok=vec3(bk,ck*dot(cd,e),ck*dot(cd,vec2(e.y,-e.x)));}
 vec2 quad=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1)*2.0; uvq=quad;
 vec2 px=(sp+push)*U+quad.x*major+quad.y*minor;
 gl_Position=vec4(px.x*2./vp.x,-px.y*2./vp.y,0,1);
}`;
const sandVS=`#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D figs; uniform mat4 view; uniform vec2 focal,vp,moon; uniform vec3 uC,X,Y,Z; uniform ivec2 fig; uniform float k,loose,amp,size,time,seed,ring,aperture,focusD,Rr; uniform vec3 sing;
out vec4 c_; float h(float n){return fract(sin(n*127.1+seed)*43758.5453);}
vec2 at(int f,int i){vec2 q=texelFetch(figs,ivec2(i%2048,f*3+i/2048),0).rg*2.-1.; return q+(vec2(h(float(i)+.3),h(float(i)+.7))-.5)*.012;}
void main(){ // sand on a bowed plate. Where the plate is still, it stays; when the note changes the plate throws it, and it runs to the new still lines
 int i=gl_VertexID%6144,cp=gl_VertexID/6144; float n=float(gl_VertexID),a=h(n+1.),b=h(n+5.),c=h(n+9.),go=clamp(k*1.5-.5*a,0.,1.); go=go*go*(3.-2.*go);
 vec2 p=mix(at(fig.x,i),at(fig.y,i),go); p+=(vec2(a,b)-.5)*(.030+.030*float(cp))*(.4+c);      // dust, not sand: it never lies in a hard line
 float hop=sin(3.1416*go); p+=hop*.07*vec2(cos(b*6.28+time),sin(b*6.28+time*.8));
 float an=ring>.5?-time*.035:0.; p=mat2(cos(an),sin(an),-sin(an),cos(an))*p;
 float r=length(p),l=clamp(loose*1.5-.5*c,0.,1.); vec2 d=at(0,i)*(1.+.25*a); float sw=time*.05/(.35+length(d)); d=mat2(cos(sw),sin(sw),-sin(sw),cos(sw))*d; p=mix(p,d,l*.85);
 if(ring>.5) p*=1.+.9*smoothstep(0.,.5,r)*(1.-.4*r);
 float up=hop*.16*a+l*.35*(c-.4)+.012*sin(time*.6+r*9.); float rp=length(p)*size/Rr;                    // how far out, in pots
 if(ring<.5) up+=(.16*a*exp(-rp*rp*1.4)+.05*c*exp(-pow((rp-sing.y)/.3,2.)))*sing.x*Rr/size*2.;      // drawn up at the foot of the voice, and lifted where his note is
 vec3 w=uC+(X*p.x+Y*p.y+Z*up)*size; vec4 q=view*vec4(w,1.); gl_Position=vec4(0.,0.,2.,1.); c_=vec4(0.); if(q.z<.08)return;
 vec2 s=vec2(focal.x*q.x/q.z,focal.y*q.y/q.z); float U=min(vp.x,vp.y); gl_Position=vec4(s.x*2./vp.x,-s.y*2./vp.y,0.,1.);
 // its only light is the moon's: strongest on the side toward it, in shafts, each grain catching it as it turns
 vec2 m=s/U-moon; float dm=length(m),f=atan(m.x,m.y),fan=.62+.26*sin(9.*f+1.+time*.02)+.18*sin(15.*f+2.6)+.10*sin(27.*f); float tw=pow(abs(sin(time*(.3+.9*b)+c*30.)),3.);
 float lit=amp*clamp(fan,.12,1.1)*(1.3*exp(-dm*1.3)+.10)*(.55+.7*tw)*(ring>.5?1.:.22+1.5*sing.x*exp(-pow((rp-sing.y)/.42,2.)))*(1.-.55*l); float px=size*focal.x/q.z*(.0026+.0034*a*a); float cover=min(1.,px/1.15),coc=min(aperture*abs(1.-focusD/q.z),U*.03),big=max(px,1.15)+coc*1.6; cover*=pow(max(px,1.15)/big,1.6); 
 lit*=mix(.22,1.,smoothstep(.75,1.25,length(X*p.x+Y*p.y)*size/Rr));   // the pot is left clear
 c_=vec4(mix(vec3(.70,.82,1.),vec3(1.,.93,.80),ring>.5?.65*b:.18*b)*lit*mix(cover,1.,.35),1.); gl_PointSize=clamp(big,1.15,U*.06); }`;
const sandFS=`#version 300 es
precision highp float; in vec4 c_; out vec4 o; void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;o=vec4(c_.rgb*exp(-r*3.4)*.8,0.);}`;
const airVS=`#version 300 es
precision highp float; layout(location=0) in vec4 aP; layout(location=1) in vec4 aQ; uniform mat4 view; uniform vec2 focal,vp,moon; uniform vec3 uC,uE1,uUp,uE2; uniform float uR,time,lit,focusD,ap; out vec4 c_; out float k_;
void main(){ // aP: where, in the pot's frame, and a number of its own. aQ: kind (0 a body, 1 a point of a trail), age of the trail there, size, heat
 vec3 pos=uC+uR*(aP.x*uE1+aP.y*uUp+aP.z*uE2); vec4 pc=view*vec4(pos,1.); gl_Position=vec4(0.,0.,2.,1.); gl_PointSize=1.; c_=vec4(0.); k_=0.; if(pc.z<.05||lit<.002)return;
 float U=min(vp.x,vp.y); vec2 sp=focal*pc.xy/pc.z/U; gl_Position=vec4(sp.x*U*2./vp.x,-sp.y*U*2./vp.y,0.,1.);
 float sd=aP.w,px=max(.9,uR*(.0042+.015*aQ.z)*focal.x/pc.z),coc=ap*min(abs(1.-focusD/pc.z),2.),rad=sqrt(px*px+4.*coc*coc);
 vec2 d=sp-moon; float r=length(d),an=atan(d.x,d.y),fan=.5+.3*sin(9.*an+1.)+.24*sin(15.*an+2.6)+.14*sin(27.*an); fan=clamp((fan-.4)/.4,0.,1.);
 float turn=pow(abs(sin(time*(.3+.9*sd)+sd*40.)),3.),e=pow(px*px/(rad*rad),.62);
 vec3 col; float I;
 if(aQ.x<.5){ col=mix(vec3(.60,.74,1.),vec3(1.,.88,.70),step(.72,fract(sd*7.31))*.85); I=(.16+.95*(.2+.8*fan)*exp(-r*.8)+.75*turn*turn)*(1.+3.*aQ.w); col=mix(col,vec3(1.,.62,.26),clamp(aQ.w*1.2,0.,1.)); }
 else{ float a=clamp(aQ.y,0.,1.),h=1.-a; col=mix(mix(vec3(.50,.07,.02),vec3(1.,.42,.08),smoothstep(0.,.45,h)),vec3(1.,.93,.80),smoothstep(.62,1.,h)); I=2.2*h*sqrt(h)*(.7+.3*sin(aP.w*90.+time*3.))*aQ.w; px*=.6+.7*h; rad=sqrt(px*px+4.*coc*coc); e=pow(px*px/(rad*rad),.62); }
 gl_PointSize=min(2.*rad+1.,U*.09); k_=smoothstep(1.6,5.,coc*2./max(px,.9)); c_=vec4(col*I*e*lit,0.); }`;
const airFS=`#version 300 es
precision highp float; in vec4 c_; in float k_; out vec4 o; void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float q=sqrt(r),g=exp(-r*3.2),disc=(1.-smoothstep(.84,1.,q))*(.42+.40*smoothstep(.5,.95,q));o=vec4(c_.rgb*mix(g,disc,k_),0.);}`;
const moteVS=`#version 300 es
precision highp float; uniform vec2 vp,slide,moon; uniform float time,stir,lit; out float a_; out vec3 c_; out float k_;
float h(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){ // after Graphene's Motes: three depths, each sliding by its own amount; dust has no light of its own and shows only where the moon's light crosses it, as it turns
 float i=float(gl_VertexID),a=h(i+1.),b=h(i*1.7+2.),c=h(i*2.3+3.),e=h(i*3.1+4.); float dep=i<200.?0.:i<292.?1.:2.; float by=dep<.5?.22:dep<1.5?.6:1.5;
 float U=min(vp.x,vp.y); vec2 box=vp/U*1.15; float u=time*(.03+.05*e)*(1.+dep*.6);
 vec2 p=(vec2(a,b)-.5)*box+vec2(.05*sin(u*2.1+b*9.)+.03*sin(u*4.3+c*20.),.04*cos(u*1.7+a*9.)+.02*sin(u*5.1+e*20.))*(1.+1.5*stir)+vec2(.006,.004)*time*(.3+e);
 p+=slide*by; p=mod(p+box*.5,box)-box*.5; gl_Position=vec4(p*U/vp*2.*vec2(1.,-1.),0.,1.);
 vec2 d=p-moon; float r=length(d),an=atan(d.x,d.y); float fan=.5+.3*sin(9.*an+1.)+.24*sin(15.*an+2.6)+.14*sin(27.*an); fan=clamp((fan-.4)/.4,0.,1.);
 float turn=pow(abs(sin(time*(.35+1.1*e)+c*30.)),4.);
 a_=(.10+.9*fan)*exp(-r*1.15)*(.2+1.1*turn)*(dep>1.5?.10:.34)*(1.+.9*stir)*lit; c_=mix(vec3(.62,.76,1.),vec3(1.,.9,.74),step(.8,c)*.8); k_=dep;
 gl_PointSize=max(1.4,U*(dep<.5?.0022+.0016*e:dep<1.5?.0034+.003*e:.010+.016*e)); }`;
const moteFS=`#version 300 es
precision highp float; in float a_,k_; in vec3 c_; out vec4 o; void main(){vec2 d=gl_PointCoord*2.-1.;float r=dot(d,d);if(r>1.)discard;float s=k_>1.5?smoothstep(1.,.5,r)*(.5+.5*smoothstep(.2,.9,r)):exp(-r*3.2);o=vec4(c_*a_*s,0.);}`;
const splatFS=`#version 300 es
precision highp float; in vec4 col; in vec2 uvq; flat in vec3 bok; out vec4 o;
void main(){float r=dot(uvq,uvq); if(r>4.)discard; float g=exp(-r);
 if(bok.x>.004){float q=sqrt(r),e=.07+fwidth(q),d=(1.-smoothstep(1.414-e,1.414+e,q))*(.40+.34*smoothstep(.9,1.38,q))*(1.-smoothstep(1.5-e,1.5+e,length(uvq-bok.yz)));g=mix(g,d,bok.x);}
 float a=col.a*g; o=vec4(col.rgb*a,a);}`;

/* ---- the ice: a tileable body of frozen-in cloud (made once) */
const iceBodyFS=`#version 300 es
precision highp float; in vec2 uv; out vec4 o;
float hsh(vec2 p,float P){p=mod(p,P);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hsh(i,P),hsh(i+vec2(1,0),P),f.x),mix(hsh(i+vec2(0,1),P),hsh(i+vec2(1,1),P),f.x),f.y);}
float fb(vec2 p,float P){float a=.5,s=0.;for(int k=0;k<5;k++){s+=a*vn(p*P,P);P*=2.;a*=.5;p+=vec2(.37,.11);}return s;}
void main(){vec2 p=fract(uv);float a=fb(p,4.),b=fb(p+vec2(.5,.3),8.),g=vn(p*64.,64.)*.6+vn(p*128.+7.,128.)*.4;float r=0.,am=.5,P=6.;vec2 q=p;
 for(int k=0;k<4;k++){r+=am*(1.-abs(2.*vn(q*P,P)-1.));P*=2.;am*=.5;q+=vec2(.21,.43);}o=vec4(a,b,g,r);}`;
/* ---- the light through it: moonlight focused by a rippled refracting face. Brightness is one over the stretch of the light map, at three depths; it tiles and it loops */
const iceCauFS=`#version 300 es
precision highp float; uniform float uTau; in vec2 uv; out vec4 o;
const float TAU=6.2831853;
void wv(vec2 x,vec2 k,float mm,float cc,inout vec2 g,inout vec3 H){vec2 K=TAU*k;float a=cc/dot(K,K),th=dot(K,x)+TAU*mm*uTau+k.x*1.7+k.y*2.9,sn=sin(th);g+=a*K*cos(th);H-=a*sn*vec3(K.x*K.x,K.y*K.y,K.x*K.y);}
void field(vec2 x,out vec2 g,out vec3 H){g=vec2(0.);H=vec3(0.);
 wv(x,vec2(1.,2.),1.,.46,g,H);wv(x,vec2(-2.,1.),-1.,.44,g,H);wv(x,vec2(3.,-1.),2.,.40,g,H);wv(x,vec2(1.,-3.),-2.,.38,g,H);wv(x,vec2(2.,3.),1.,.36,g,H);wv(x,vec2(-3.,2.),-3.,.34,g,H);wv(x,vec2(4.,1.),2.,.30,g,H);wv(x,vec2(-1.,5.),-1.,.26,g,H);}
float cau(vec2 y,float d){vec2 g;vec3 H;field(y,g,H);vec2 x=y-d*g;field(x,g,H);float det=(1.+d*H.x)*(1.+d*H.y)-d*d*H.z*H.z;return min(1./(abs(det)+.07),6.);}
void main(){o=vec4(cau(uv,.50),cau(uv,.95),cau(uv,1.6),6.)/6.;}`;
/* ---- the sheet itself */
const iceFS=`#version 300 es
precision highp float;
uniform sampler2D uA,uBl,uBody,uCau; uniform highp sampler2D uFilm;
uniform vec2 vp,uMoon,uWd,uExt,uFr; uniform vec3 uO,uPot,uML; uniform mat3 uRm; uniform vec4 uCk[4],uCg[4];
uniform float T,uFz,uHf,uHb,uSd,uFrost,uCol,uWet,uMurk,uOut,uMoonI,uHalo,uHaloR,uBreath,uWin,uGain,uSdB,uIris,uAirK,uBub,uCkD,uTint,uUnd,uHairK;
in vec2 uv; out vec4 o;
float ih(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453);}
vec2 ih2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
/* a direction in the sheet's own frame, as a slope, back to a place in the picture */
vec2 toUV(vec3 dl){vec3 v=uRm*dl;v.z=max(v.z,.08);return .5+uFz*v.xy/v.z*min(vp.x,vp.y)/vp;}
vec3 seen(vec2 s,float b){vec2 q=toUV(vec3(s,1.));vec3 a=texture(uA,q).rgb;vec3 c=textureLod(uBl,q,max(b-1.,0.)).rgb;return mix(a,c,min(b,1.));}
vec3 ifilm(float c,float s){vec3 F=max(textureLod(uFilm,vec2((clamp(c,0.,1.)*31.+.5)/32.,(24.+clamp((s-.80)/.34,0.,1.)*23.+.5)/192.),0.).rgb,0.);return F/(max(F.r,max(F.g,F.b))+.03);}
float iedge(vec2 q){vec2 e=abs(q)/uExt;return pow(pow(e.x,3.2)+pow(e.y,3.2),.3125)+.15*(texture(uBody,q*.27).r-.5)+.05*(texture(uBody,q*1.1+.4).g-.5);}
/* candle ice: the columns it freezes in. xy a tilt for each column, z how near the seam, w its own number */
vec4 icell(vec2 q){vec2 i=floor(q),f=fract(q);float d1=9.,d2=9.;vec2 id=vec2(0.);
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(float(x),float(y));vec2 c=g+.04+.92*ih2(i+g);float dd=length(c-f);if(dd<d1){d2=d1;d1=dd;id=i+g;}else if(dd<d2){d2=dd;}}
 return vec4(ih2(id+7.3)-.5,d2-d1,ih(id));}
/* fern frost: seven plumes from the rim, a shaft and barbs, as a feather has. And a creeping rime between them */
float ifrost(vec2 q,float gr,out float spark){float fr=0.;vec4 n1=texture(uBody,q*1.7+.3);
 for(int k=0;k<7;k++){float fk=float(k);float an=fk*.8976+.35+.3*sin(fk*2.1);vec2 b=vec2(1.1*uFr.x*cos(an),uFr.y*sin(an));vec2 e=normalize(-b+vec2(.22*sin(fk*1.7),.3*cos(fk*2.3)));vec2 fp=vec2(-e.y,e.x);
  float L=.55*(.26+.20*fract(fk*.618))*min(uFr.x,uFr.y)/.4,g=clamp(gr*1.35-.3*fract(fk*.37),0.,1.);vec2 dq=q-b;float x=dot(dq,e)+(n1.r-.5)*.035,y=dot(dq,fp)+(n1.g-.5)*.035;y+=(fract(fk*.5)<.25?-.9:.9)*x*x;
  float u=x/L;if(u<0.||u>1.)continue;float tip=g-u;if(tip<0.)continue;
  float ay=abs(y),W=.20*L*pow(sin(3.1416*pow(u,.75)),.7)*min(1.,tip*5.);if(ay>W)continue;float env=smoothstep(W,W*.5,ay);
  float sb=x-ay*(.75+.3*fract(fk*.77));float fib=texture(uBody,vec2(sb*(7./L)+fk*.37,ay*1.3+fk*.11)).a,fib2=texture(uBody,vec2((x+ay*1.5)*(17./L),ay*3.1+.5)).a;
  float cry=clamp(smoothstep(.56,.80,fib)+.5*smoothstep(.62,.85,fib2),0.,1.);float rach=smoothstep(.005,.0012,ay)*min(1.,tip*8.);fr=max(fr,max(rach,env*cry));}
 float gn=texture(uBody,q*3.1).b,ed=max(abs(q.x)/uFr.x,abs(q.y)/uFr.y);
 float rime=smoothstep(0.,.18,ed-(1.25-.5*gr)+(n1.r-.5)*.4)*(.35+.65*smoothstep(.45,.8,texture(uBody,q*4.3).a))*(.6+.4*gn)*step(.01,gr);fr=max(fr,rime*.8);
 spark=smoothstep(.80,.92,texture(uBody,q*7.3+.5).b)*fr;return fr;}
/* the melt film: beads that stand, and drops that run and clear the frost behind them */
vec3 iwet(vec2 q,out float melt){vec2 n=vec2(0.);float m=0.;melt=0.;
 for(int l=0;l<2;l++){float sc=l==0?24.:57.;vec2 g=q*sc+float(l)*13.7,i=floor(g),f=fract(g)-.5;vec2 hh=ih2(i+float(l)*5.1);float ex=step(.5,ih(i+3.3));vec2 c=(hh-.5)*.45;float rad=.10+.26*hh.x*hh.y;vec2 dv=f-c;float dd=length(dv);float mk=ex*smoothstep(rad,rad*.82,dd);n+=mk*dv/rad*1.4;m=max(m,mk);}
 for(int k=0;k<2;k++){float fk=float(k),sc=7.+fk*4.;float gx=q.x*sc+fk*.37;float ci=floor(gx);float hh=ih(vec2(ci,fk*9.1+2.));if(hh<.35)continue;
  float v=.035+.05*ih(vec2(ci,fk+5.));float tt=T*v+hh*7.;tt+=.02*sin(tt*40.);float yh=1.25-mod(tt,2.7);
  float x0=(ci+.5+.3*(ih(vec2(ci,7.+fk))-.5)-fk*.37)/sc+.010*sin(q.y*21.+hh*30.)+.004*sin(q.y*57.);float dx=q.x-x0,dy=q.y-yh;
  float head=smoothstep(.016,.011,length(vec2(dx,dy*.8)));float tr=step(0.,dy)*smoothstep(.55,.0,dy)*smoothstep(.007,.003,abs(dx));
  n+=head*vec2(dx,dy*.8)/.016*1.5+tr*vec2(dx/.007,0.)*.5;m=max(m,max(head,tr*.7));melt=max(melt,max(head,tr));}
 return vec3(n,m);}
void main(){
 float U=min(vp.x,vp.y);vec2 p=(uv-.5)*vp/U;vec3 rv=normalize(vec3(p,uFz));vec3 r=rv*uRm;
 if(r.z<.02){o=vec4(0.);return;}
 vec2 s0=r.xy/r.z;
 /* the trailing face is a little hollow too: it lets go of the middle of the lens first and the frame edges last */
 float ee=length(p*2.*U/vp)/1.4142;float num=-uHf*(1.+dot(uWd,uO.xy))-uO.z;float wipe=-num/uSd-uIris*.35*(1.-ee)+1.1*(texture(uBody,p*.8+.63).g-.5)+.4*(texture(uBody,p*3.1+.2).r-.5);float inF=smoothstep(-1.,1.,wipe);
 float dzA=max(num/max(1.+uHf*dot(uWd,s0),.2),0.)*(1.-inF);
 /* the leading face comes from behind us and is a little hollow, so it takes the lens from the frame edges inward */
 float dIn=uHb-uO.z;float wB=dIn/uSdB-uIris*(1.-ee)+1.0*(texture(uBody,p*.9+.31).r-.5)+.4*(texture(uBody,p*3.7).g-.5);float inB=smoothstep(-1.,1.,wB);
 if(inB<.002){o=vec4(0.);return;}
 vec3 A=vec3(uO.xy+s0*dzA,uO.z+dzA);float rl0=length(vec3(s0,1.)),distA=dzA*rl0,nr=smoothstep(.02,.30,distA)*(1.-inF);
 /* what is on the near face */
 vec4 ce=icell(A.xy*11.+3.);float bord=smoothstep(.06,.0,ce.z)*uCol*smoothstep(.35,.62,texture(uBody,A.xy*.8+.7).g);
 float melt;vec3 wt=iwet(A.xy,melt);wt*=uWet;
 float spark;float fr=ifrost(A.xy,uFrost,spark)*(1.-.9*melt*uWet)*nr;spark*=nr;
 vec2 und=(texture(uBody,A.xy*.31+.2).rg-.5)*.10*uUnd;
 /* the cracks: which side of each we are on, and the hairline where it meets the face */
 vec2 tiltC=vec2(0.);float hair=0.,hairS=0.,flash=0.;
 for(int i=0;i<4;i++){float age=uCg[i].x;if(age<0.)continue;vec2 c=uCk[i].xy;float al=uCk[i].z,be=uCk[i].w;vec2 td=vec2(cos(al),sin(al)),n2=vec2(-td.y,td.x);
  float sA=dot(A.xy-c,td),sd=uCg[i].z;float wob=.004*sin(sA*23.+sd*9.)+.002*sin(sA*61.+sd*4.)+.005*(ih(vec2(floor(sA*7.+sd),sd))-.5);float len=uCg[i].y*(1.-exp(-age*6.))+.03*age/(age+6.);
  float dA=cos(be)*dot(A.xy-c,n2)+sin(be)*A.z-wob;float span=smoothstep(len,len*.85,abs(sA));
  tiltC+=sign(dA)*n2*span*uCg[i].w*(.035+.03*ih(vec2(float(i),3.)))*(1.+5.*uOut);
  float hl=smoothstep(.0020,.0004,abs(dA))*span;hairS=mix(hairS,abs(sA)/max(len,.01),hl);hair=max(hair,hl);flash+=hl*exp(-age*5.)+span*exp(-age*9.)*.15*smoothstep(.06,.0,abs(dA));}
 vec2 nf=(ce.xy*.14*uCol+und+wt.xy*.55+tiltC)*nr;
 /* into the ice */
 vec2 s1=s0/mix(1.31,1.,inF)-nf*.24;float thick=max(uHb-A.z,.002);vec3 rd=vec3(s1,1.);float rl=length(rd);vec3 Bq=A+rd*thick;
 float esoft=.012+.03/(distA+.08);float covA=mix(1.-smoothstep(1.-esoft,1.+esoft,iedge(A.xy)),1.,inF),covB=1.-smoothstep(.985,1.015,iedge(Bq.xy));
 float a=max(covA,covB);if(a<.003){o=vec4(0.);return;}
 float rim=abs(covA-covB);
 /* does the ray meet a fracture plane inside */
 float tH=1e9,hS=0.,hOpen=0.,hAge=0.;vec3 hN=vec3(0.,0.,1.);
 for(int i=0;i<4;i++){float age=uCg[i].x;if(age<0.)continue;vec2 c=uCk[i].xy;float al=uCk[i].z,be=uCk[i].w*(1.+1.5*uOut);vec2 td=vec2(cos(al),sin(al)),n2=vec2(-td.y,td.x);
  float sA=dot(A.xy-c,td),sd=uCg[i].z;float wob=.004*sin(sA*23.+sd*9.)+.002*sin(sA*61.+sd*4.)+.005*(ih(vec2(floor(sA*7.+sd),sd))-.5);float len=uCg[i].y*(1.-exp(-age*6.))+.03*age/(age+6.);
  vec3 N=vec3(n2*cos(be),sin(be));float den=dot(N,rd);if(abs(den)<1e-4)continue;float th=(wob-dot(N,A-vec3(c,0.)))/den;vec3 hq=A+rd*th;float s=dot(hq.xy-c,td);
  if(th>0.&&th<min(thick,uCkD)&&abs(s)<len&&th<tH){tH=th;hN=N;hS=abs(s)/max(len,.01);hOpen=uCg[i].w;hAge=age;}}
 /* the cloud in it, and the moon's light caught in the cloud */
 float jt=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),tau=0.,Tr=1.,clF=1.;vec3 Lv=vec3(0.);vec2 mla=uML.xy/uML.z,mls=mla/1.31;vec2 pm=uMoon*mix(1.,1./1.06,inF);
 float fwd=pow(max(dot(normalize(vec3(s0,1.)),normalize(vec3(mix(mla,mls,inF),1.))),0.),5.),ph=.42+1.4*fwd;
 float wd=length(p-uPot.xy)/(uPot.z*1.7+.18);float win=uWin*exp(-wd*wd)*(.80+.20*uBreath);float mcol=mix(.55+.9*ce.w,1.,max(inF,1.-uCol));float lodc=clamp(log2(max(thick*length(s1-mls)*.9*256./8.,2.4)),0.,4.5);
 for(int k=0;k<8;k++){float t=(float(k)+jt)/8.*thick;vec3 q=A+rd*t;
  vec4 b0=texture(uBody,q.xy*.52+q.z*vec2(.33,.19));float m=b0.r*.62+texture(uBody,q.xy*1.9-q.z*vec2(.21,.47)+.4).g*.42;m=smoothstep(.40,.72,m)*uMurk*(1.-win)*mcol;float veil=smoothstep(.80,.94,b0.a)*(.4+.6*uMurk)*(1.-.7*win);
  float din=uHb-q.z;vec2 cq=(q.xy+din*mls)*.9+vec2(.13,.71);vec3 c3=mix(textureLod(uCau,cq,lodc).rgb,textureLod(uCau,cq,max(lodc-2.,0.)).rgb,.45)*6.;float f2=clamp(din/.45,0.,1.)*2.;float cl=f2<1.?mix(c3.r,c3.g,f2):mix(c3.g,c3.b,f2-1.);if(k==0)clF=cl;
  float ds=thick/8.*rl;Lv+=Tr*(m+.05*uMurk+veil*1.1)*ds*cl*ph*vec3(.62,.80,1.);Tr*=exp(-(m+.25*veil)*ds*1.8);tau+=m*ds;}
 /* two milky leaves frozen into it, where the net of light lands and can be read */
 float lamL=0.;for(int k=0;k<2;k++){float fq=.32+.38*float(k);vec3 q=A+rd*(fq*thick);float pq=smoothstep(.50,.74,texture(uBody,q.xy*.9+vec2(.6,.2)*float(k+1)).r+.25*(texture(uBody,q.xy*3.3).g-.5))*uMurk;lamL+=pq*textureLod(uCau,(q.xy+(uHb-q.z)*mls)*.9+vec2(.13,.71),.8).g*6.*exp(-tau*fq*1.6);}
 /* air frozen in: planes of bubbles, each a dark ring with a crescent on the moon's side. Inside, they come past the lens */
 float bdk=0.,blt=0.;float k0=ceil(A.z/.11+.02);vec2 ml2=normalize(uML.xy+vec2(.001,.002));
 for(int jb=0;jb<4;jb++){float kk=k0+float(jb),wz=kk*.11;if(wz>uHb)break;float t=wz-A.z;vec3 q=A+rd*t;float dist=(dzA+t)*rl;
  vec2 g=q.xy*8.5+ih2(vec2(kk,1.7))*9.;vec2 i=floor(g),f=fract(g)-.5;vec2 hh=ih2(i+kk*.73);float ex=step(1.-.40*uBub,ih(i+hh.yx*3.+1.9));vec2 c=(hh-.5)*.5;float lg=step(.62,hh.y);float rad=mix(.03+.14*hh.x*hh.x,.03+.05*hh.x,lg);vec2 dv=f-c;vec2 fz=normalize(q.xy+vec2(.013,.007));dv=mix(dv,vec2(dot(dv,fz)/2.8,dot(dv,vec2(-fz.y,fz.x))),lg);float dd=length(dv);
  float aa=.01+.012/(dist+.04);float disc=ex*smoothstep(rad+aa,rad-aa,dd);float fd=smoothstep(.0,.05,dist)*exp(-tau*t/max(thick,.01)*1.5)*(1.-.12*float(jb));float rk=smoothstep(rad*.4,rad,dd);
  bdk=max(bdk,disc*rk*.55*fd);blt+=(disc*rk*(.15+max(dot(dv/max(dd,.001),ml2),0.))*fd*.6+disc*(1.-rk)*.07*fd)*(1.-.45*lg);}
 /* out through the far face: each colour bent a little differently, more at every flaw */
 vec2 nbk=(texture(uBody,Bq.xy*.37+.6).gr-.5)*.09*(uUnd+1.6*inF);vec2 so=s1*mix(1.31,1.06,inF)+nbk*.31;
 float flaw=clamp(bord*.6+wt.z*.5+hair+rim,0.,1.);float disp=.05+.45*flaw;vec2 dev=so-s0;
 float bl=clamp(tau*2.6+fr*4.+(1.-smoothstep(.02,.30,distA))*(1.-inF)*2.5+wt.z*.5,0.,5.);
 vec3 tr=vec3(seen(s0+dev*(1.-disp),bl).r,seen(so,bl).g,seen(s0+dev*(1.+disp),bl).b);
 /* light thrown back off the far face lands on the pot, as off water onto a hull */
 float lum=max(tr.r,max(tr.g,tr.b));float cp=texture(uCau,p*.8+vec2(.3,.1)).g*6.;tr*=1.+.35*(cp-1.)*exp(-wd*wd*.8)*smoothstep(.04,.3,lum)*uMoonI;
 /* a fracture plane is a mirror: the ray meets it past the critical angle. Where the gap is thinner than light, colours */
 if(tH<1e8){vec3 rn=rd/rl;vec3 r3=reflect(rn,hN);if(r3.z>.1){vec2 sm=r3.xy/r3.z*1.31+nbk*.31;vec3 mc=seen(sm,bl*.6+.3);float tir=smoothstep(.80,.62,abs(dot(hN,rn)));
   float fk=clamp(smoothstep(.55,1.,hS)+.35*(.5+.5*sin(hS*31.+tH*40.)),0.,1.);vec3 F=ifilm(.3+.6*abs(sin(hS*5.+p.x*3.)),.82+.30*(1.-hS)+.04*sin(tH*30.));
   float mk=tir*hOpen*.8;tr=mix(tr,mc*mix(vec3(1.),F*1.3,fk*.8)*.94+vec3(.6,.8,1.)*(exp(-hAge*5.)*.35+(.07+.16*clF)*inF*uMoonI),mk);}}
 vec3 moonC=vec3(.66,.82,1.)*uMoonI*uGain;
 vec3 col=tr*Tr*exp(-vec3(.50,.16,.07)*thick*rl*.9*uTint)*(1.-bdk)*(1.-.16*bord*nr);
 float mw=1.-.55*exp(-wipe*wipe*.4);col+=Lv*moonC*1.35*mw+blt*moonC*(.25+.75*clF)+lamL*.11*ph*(1.-.6*win)*moonC;
 /* seen from inside, the sheets of light all lean to the moon */
 vec2 dm=s0-mls;float dl=length(dm),tha=atan(dm.y,dm.x)/6.2831853;float shf=mix(textureLod(uCau,vec2(tha*2.,.07*log(dl+.02)+T*.003),2.4).g,textureLod(uCau,vec2(tha*5.+.3,.11*log(dl+.02)+.5-T*.002),1.9).r,.4)*6.;
 col+=max(shf-.55,0.)*.50/(1.+3.*dl)*((1.-Tr)+.12)*(.30+.70*inF)*moonC;
 /* and the same light goes on into the air between the ice and us */
 float airL=0.,loda=clamp(log2(max(dzA*length(s0-mla)*.9*256./6.,5.)),0.,5.);for(int k=0;k<6;k++){float t=dzA*(float(k)+jt)/6.;vec3 q=vec3(uO.xy+s0*t,uO.z+t);airL+=textureLod(uCau,(q.xy+(uHb-q.z)*mla)*.9+vec2(.13,.71),loda).b*3.;}
 col+=min(airL*distA*.016*ph,.30)*uAirK*(1.-inF)*exp(-tau*1.5)*moonC;
 /* seen from underneath at a glancing angle the wet face is a mirror */
 float cs=r.z/length(r);float fres=(.02+.98*pow(1.-cs,5.))*(1.-inF);vec3 vr=uRm*vec3(s0,-1.);vec3 refl=vr.z>.05?textureLod(uBl,.5+uFz*vr.xy/vr.z*U/vp,2.).rgb:vec3(.008,.012,.02);col=mix(col,refl,fres*.8);
 /* frost over it */
 float mg=exp(-dot(p-pm,p-pm)*1.4);
 vec3 fcol=seen(so,5.)*1.15+vec3(.50,.66,.82)*(.06+.26*clF*(.35+mg))*uMoonI;col=mix(col,fcol,fr*.86);col+=spark*vec3(.8,.9,1.)*.22*(.4+uMoonI);
 col+=wt.z*nr*pow(max(dot(normalize(wt.xy+1e-4),normalize(pm-p+1e-4)),0.),6.)*.10*moonC;
 vec3 Fh=ifilm(.35+.5*abs(sin(hairS*4.+p.y*2.)),.82+.30*(1.-hairS));col+=(hair*nr*mix(vec3(.75,.88,1.),Fh,.6)*.5*(.5+uMoonI)+flash*nr*vec3(.7,.85,1.)*.6)*uHairK;
 col+=rim*vec3(.30,.56,.66)*(.10+.5*clF)*(.25+.75*texture(uBody,A.xy*2.1+Bq.xy*1.3).a)*(.3+uMoonI)+bord*nr*clF*.04*moonC;
 /* a halo at twenty-two degrees: what ice does to a moon. Red on the inside edge */
 float hr=length(p-pm);float ringH=smoothstep(uHaloR*.93,uHaloR,hr)*exp(-(hr-uHaloR)/(uHaloR*.16));vec3 hc=mix(vec3(1.,.72,.50),vec3(.70,.85,1.),smoothstep(uHaloR,uHaloR*1.12,hr));col+=ringH*hc*uHalo*.085*uMoonI;
 /* someone breathing on the far side of the glass */
 col+=exp(-(wd-1.05)*(wd-1.05)*7.)*uWin*uBreath*vec3(.5,.6,.7)*.035;
 /* the line where the face crosses the lens */
 col+=exp(-wipe*wipe*2.5)*vec3(.5,.7,.85)*.12*(.3+clF)*uMoonI;
 /* where the cold has just reached the lens: a breath of frost behind the front, gone again as we sink in; and the bright line of the front itself */
 float rb=smoothstep(.1,1.2,wB)*(1.-smoothstep(1.2,5.5,wB));float rc=.6+.8*(texture(uBody,p*1.3+.7).r-.5);
 col=mix(col,seen(so,5.)*1.05+vec3(.50,.66,.82)*(.06+.14*clF)*uMoonI,rb*rc*.7);col+=exp(-wB*wB*1.5)*vec3(.55,.74,.90)*.30*(.35+clF)*uMoonI;
 /* never to white */
 float top=max(col.r,max(col.g,col.b));col/=1.+.9*max(top-.62,0.);
 a*=(1.-uOut)*inB;o=vec4(col*a,a);}`;
const tubeFS=`#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uPic,uFilm; uniform vec2 vp,uPa; uniform mat3 uR; uniform vec3 uP,uL; uniform vec4 uK,uV; vec3 uAvg; uniform float uPicK;
#define TH uK.x
const float RA=.0080,RL=.01868,LZ=-.0016,SC=1.32; const int NS=12;
float h1(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 v){return ns(v)*.5+ns(v*2.03+7.1)*.3+ns(v*4.1+3.3)*.2;}
/* the light it is held in: the night sky above and the dark land below; the moon, ahead of us, sharp in polished things and wide in rough ones;
   and from over our shoulder the warm light of what burns behind us (in the song's first seconds the rosette comes burning over our heads) */
const vec3 LW=vec3(-.4004,.5806,.7088),WARM=vec3(1.,.60,.29);
vec3 env(vec3 r,float rough){float up=r.y;vec3 sky=mix(vec3(.012,.016,.028),vec3(.036,.058,.120),smoothstep(-.15,.75,up));sky=mix(vec3(.004,.005,.008),sky,smoothstep(-.35,.05,up));
 float q=sqrt(clamp(rough,0.,1.)),km=3000.*pow(1.-q,4.)+8.,m=exp((dot(r,uL)-1.)*km)*(km/38.+.25),halo=exp((dot(r,uL)-1.)*5.)*.14,wk=exp((dot(r,LW)-1.)*mix(90.,3.2,q))*mix(16.,1.0,q);
 return sky*(1.+2.*rough)+vec3(.90,.95,1.)*(m+halo)+WARM*wk*uV.x;}
vec3 lightD(vec3 n){return mix(vec3(.006,.007,.010),vec3(.030,.048,.100),n.y*.5+.5)+vec3(.9,.95,1.)*.45*max(dot(n,uL),0.)+WARM*.85*uV.x*max(dot(n,LW)*.85+.15,0.);}
vec3 plume(float c,float s,float b){return textureLod(uFilm,vec2((clamp(c,0.,1.)*31.+.5)/32.,(b*24.+clamp((s-.80)/.34,0.,1.)*23.+.5)/192.),0.).rgb;}
vec3 unsh(vec3 c){return mix(c,.72-.28*log(max(1.-(c-.72)/.28,.03)),step(.72,c));}
/* the field of the kaleidoscope, at infinity: s is a ray's slope against the tube's axis */
vec3 pic(vec2 s,float lod){return textureLod(uPic,.5+s/(2.*TH)/uPa,lod).rgb;}
void cyl(vec3 ro,vec3 rd,float r,float z0,float z1,int id,inout float T,inout vec3 N,inout int ID){float a=dot(rd.xy,rd.xy);if(a<1e-9)return;float b=dot(ro.xy,rd.xy),c=dot(ro.xy,ro.xy)-r*r,h=b*b-a*c;if(h<0.)return;
 float t=(-b-sqrt(h))/a;if(t<=0.||t>=T)return;float z=ro.z+t*rd.z;if(z<z0||z>z1)return;T=t;ID=id;vec2 q=(ro.xy+t*rd.xy)/r;float e=min(z-z0,z1-z),k=clamp(1.-e/.0008,0.,1.),sg=(z-z0<z1-z)?-1.:1.;N=normalize(vec3(q*(1.-.6*k*k),sg*.9*k*k));}
void ann(vec3 ro,vec3 rd,float zc,float r0,float r1,float sg,int id,inout float T,inout vec3 N,inout int ID){if(rd.z*sg>=-1e-6)return;float t=(zc-ro.z)/rd.z;if(t<=0.||t>=T)return;vec2 q=ro.xy+t*rd.xy;float r=length(q);if(r<r0||r>r1)return;
 T=t;ID=id;float k=clamp(1.-(r1-r)/.0008,0.,1.);N=normalize(vec3(q/max(r,1e-6)*.9*k*k,sg*(1.-.6*k*k)));}
/* the dish of the eyecup: a cone, turned on a lathe, running down to the aperture */
void dish(vec3 ro,vec3 rd,inout float T,inout vec3 N,inout int ID){const float k=-1.08889,z0=-.0110,z1=-.0020;float A0=RA+k*(ro.z-z1),B0=k*rd.z,a=dot(rd.xy,rd.xy)-B0*B0,b=dot(ro.xy,rd.xy)-A0*B0,c=dot(ro.xy,ro.xy)-A0*A0,h=b*b-a*c;if(h<0.||abs(a)<1e-9)return;float sq=sqrt(h);
 for(int i=0;i<2;i++){float t=(-b+(i==0?-sq:sq))/a;if(t<=1e-6||t>=T)continue;float z=ro.z+t*rd.z;if(z<z0||z>z1)continue;float r=RA+k*(z-z1);if(r<=0.)continue;vec2 q=ro.xy+t*rd.xy;vec3 n=normalize(vec3(-q/r,k));if(dot(n,rd)>0.)continue;T=t;ID=6;N=n;}}
void throat(vec3 ro,vec3 rd,inout float T,inout vec3 N,inout int ID){float a=dot(rd.xy,rd.xy);if(a<1e-9)return;float b=dot(ro.xy,rd.xy),c=dot(ro.xy,ro.xy)-RA*RA,h=b*b-a*c;if(h<0.)return;float t=(-b+sqrt(h))/a;if(t<=1e-6||t>=T)return;float z=ro.z+t*rd.z;if(z<-.0020||z>.0010)return;T=t;ID=7;N=vec3(-(ro.xy+t*rd.xy)/RA,0.);}
void lens(vec3 ro,vec3 rd,inout float T,inout vec3 N,inout int ID){vec3 oc=ro-vec3(0.,0.,LZ+RL);float b=dot(oc,rd),c=dot(oc,oc)-RL*RL,h=b*b-c;if(h<0.)return;float t=-b-sqrt(h);if(t<=1e-7||t>=T)return;vec3 q=ro+t*rd;if(dot(q.xy,q.xy)>RA*RA)return;T=t;ID=8;N=(q-vec3(0.,0.,LZ+RL))/RL;}
bool fat(vec3 ro,vec3 rd,float R,float z0,float z1){float t0=0.,t1=1e9;if(abs(rd.z)<1e-7){if(ro.z<z0||ro.z>z1)return false;}else{float a=(z0-ro.z)/rd.z,b=(z1-ro.z)/rd.z;t0=max(t0,min(a,b));t1=min(t1,max(a,b));}
 float a=dot(rd.xy,rd.xy),b=dot(ro.xy,rd.xy),c=dot(ro.xy,ro.xy)-R*R;if(a<1e-9){if(c>0.)return false;}else{float h=b*b-a*c;if(h<0.)return false;float s=sqrt(h);t0=max(t0,(-b-s)/a);t1=min(t1,(-b+s)/a);}return t1>t0;}
vec3 brass(vec3 n,vec3 v,vec3 P,float ang,float knurl,float px){
 if(knurl>0.){float a=ang*58.,b=P.z*2350.,kf=knurl*(1.-smoothstep(.00035,.0011,px));vec3 t1=vec3(-sin(ang),cos(ang),0.);n=normalize(n+uR*(t1*sin(2.*a)-vec3(0.,0.,1.)*sin(2.*b))*(-.42*kf));}
 float fine=1.-smoothstep(.0003,.0010,px),tar=fbm(vec2(ang*3.1+2.,P.z*95.)),groove=knurl*fine*(.5+.5*sin(ang*116.))*(.5+.5*sin(P.z*4700.));
 vec3 F0=mix(vec3(.95,.71,.36),vec3(.40,.27,.13),.62*tar);F0=mix(F0,vec3(.16,.30,.25),.5*smoothstep(.62,.9,mix(.5,ns(vec2(ang*11.,P.z*420.)),fine))*tar);F0*=1.-.5*groove*tar;
 /* where it has been held: the ridges of a thumb, dulling the polish */
 float held=smoothstep(.50,.78,ns(vec2(ang*1.9+4.,P.z*55.+1.))),ridge=mix(.5,.5+.5*sin(ang*380.+P.z*5200.+26.*ns(vec2(ang*7.,P.z*260.))),fine);
 float rough=clamp(.06+.34*tar*tar+.30*held*ridge+px*260.,0.,1.),cv=clamp(dot(n,v),0.,1.);vec3 F=F0+(1.-F0)*pow(1.-cv,5.);
 return env(reflect(-v,n),rough)*F+F0*.06*lightD(n);}
vec3 paper(vec3 n,vec3 v,vec3 P,float ang,float px){
 /* marbled paper: colour floated on water and drawn into curls. Here each colour is a thin film, its thickness running in bands like oil on a puddle */
 float z=P.z,w=fbm(vec2(ang*1.4+3.,z*19.)),ph=2.6*w+z*13.+.30*sin(ang*5.+z*36.)+.16*sin(ang*11.-z*52.)+.07*sin(ang*3.+z*310.+6.*w),band=.5+.5*sin(6.2832*ph),fine=fbm(vec2(ang*9.,z*160.));
 float th=.80+.34*clamp(.06+.88*band+.10*(fine-.5),0.,1.),cv=clamp(dot(n,v),0.,1.),which=smoothstep(.30,.70,ns(vec2(ang*1.1+9.,z*15.)+w));
 vec3 F=mix(plume(cv,th,1.),plume(cv,th,2.),which);F=F/(max(F.r,max(F.g,F.b))+.10);F=max(mix(vec3(dot(F,vec3(.33))),F,1.45),0.);F*=mix(vec3(1.),F,.8)*(.6+.4*band);
 float vein=smoothstep(.10,.0,abs(fract(ph*2.)-.5))*.55,gold=smoothstep(.90,.99,ns(vec2(ang*60.,z*2100.)))*(1.-smoothstep(.0003,.0010,px))+.6*smoothstep(.035,.0,abs(fract(ph)-.5))*smoothstep(.45,.8,fine);
 float seam=smoothstep(.030,.0,abs(ang-2.6)),rough=.16+.12*fine;vec3 r=reflect(-v,n),c=(F*.34+vec3(.012,.012,.016))*lightD(n)*(1.-.6*vein);
 c+=env(r,rough)*F*(.75+1.1*pow(1.-cv,2.))*(1.-.5*vein);                  /* the colour lives in the reflection too, and shifts with the angle */
 c+=env(r,.09)*(.05+.95*pow(1.-cv,5.))*1.1;                                    /* an old clear varnish over it */
 c+=env(r,.14)*vec3(.95,.71,.36)*gold*.55;c*=1.-.5*seam;return c;}
vec3 horn(vec3 n,vec3 v,vec3 P,float px,float dishk){float r=length(P.xy);
 if(dishk>0.){float g=sin(r*11000.)*(1.-smoothstep(.00012,.0005,px));n=normalize(n+uR*vec3(P.xy/max(r,1e-5),0.)*.16*g);}
 float cv=clamp(dot(n,v),0.,1.),wear=fbm(P.xy*900.+P.z*700.);vec3 c=vec3(.050,.045,.043)*lightD(n)+env(reflect(-v,n),.26+.25*wear)*(.06+.94*pow(1.-cv,5.))*1.5;
 c+=step(.988,ns(P.xy*5200.+P.z*3100.))*.02*(1.-smoothstep(.0002,.0008,px));
 /* the picture's own light, spilling out of the aperture on to the dish */
 c+=uAvg*uV.z*(.03+.07*wear)*dishk*pow(smoothstep(.019,.0082,r),1.6)*2.2;return c;}
vec4 trace(vec3 ro,vec3 rd,vec3 rde,float pxa){float T=1e9;vec3 N=vec3(0.);int ID=-1;
 cyl(ro,rd,.0212,-.0110,.0030,0,T,N,ID);cyl(ro,rd,.0236,.0030,.0200,1,T,N,ID);cyl(ro,rd,.0215,.0200,.2130,2,T,N,ID);cyl(ro,rd,.0226,.1120,.1190,3,T,N,ID);cyl(ro,rd,.0272,.2130,.2560,4,T,N,ID);cyl(ro,rd,.0250,.2560,.2600,5,T,N,ID);
 ann(ro,rd,-.0110,.0178,.0212,-1.,0,T,N,ID);ann(ro,rd,.0030,.0200,.0236,-1.,1,T,N,ID);ann(ro,rd,.0200,.0200,.0236,1.,1,T,N,ID);ann(ro,rd,.1120,.0200,.0226,-1.,3,T,N,ID);ann(ro,rd,.1190,.0200,.0226,1.,3,T,N,ID);
 ann(ro,rd,.2130,.0200,.0272,-1.,4,T,N,ID);ann(ro,rd,.2560,.0240,.0272,1.,4,T,N,ID);ann(ro,rd,.2600,.0222,.0250,1.,5,T,N,ID);ann(ro,rd,.2588,0.,.0222,1.,9,T,N,ID);
 dish(ro,rd,T,N,ID);throat(ro,rd,T,N,ID);lens(ro,rd,T,N,ID);
 if(ID<0)return vec4(0.);
 vec3 P=ro+T*rd,n=normalize(uR*N),v=-rde;if(dot(n,v)<0.)n=normalize(n-v*dot(n,v)*1.02);float ang=atan(P.y,P.x),coc=uK.z*abs(1.-T*SC/uK.y)/SC,px=max(T*pxa,coc);vec3 c;   /* what the eye has out of focus has no fine grain to glint */
 if(ID==8){float cv=clamp(dot(n,v),0.,1.),Fr=.04+.96*pow(1.-cv,5.),rr=length(P.xy)/RA;
  if(rd.z<.08)c=vec3(0.);else{vec2 s=rd.xy/rd.z,q=P.xy/RA*uV.y;float lod=log2(max(1.,px/RA*uV.y/(2.*TH)*uPicK*1.4));
   c=unsh(vec3(pic(s+q*.985,lod).r,pic(s+q,lod).g,pic(s+q*1.015,lod).b))*uV.z;c*=1.-.6*pow(rr,7.)*smoothstep(0.,.3,uV.y);}       /* a little colour parts at the rim of the glass */
  vec3 nb=normalize(uR*vec3(-P.xy,-sqrt(max(RL*RL-dot(P.xy,P.xy),0.))));float dust=smoothstep(.80,1.,ns(P.xy*2900.))*smoothstep(.55,1.,ns(P.xy*640.+3.));
  c=c*(1.-Fr)*.97+uV.w*(Fr*env(reflect(rde,n),0.)+.035*env(reflect(rde,nb),0.)+(dust*.05+.008*fbm(P.xy*420.))*env(n,1.)*6.+(.030+.035*fbm(P.xy*300.+2.))*lightD(n));}      /* the bloom of age on the glass, catching the warm light */
 else if(ID==7)c=vec3(.004)+uAvg*uV.z*.02;
 else if(ID==9)c=uAvg*(1.1+.5*fbm(P.xy*380.))*1.3+vec3(.02);
 else if(ID==2)c=paper(n,v,P,ang,px);
 else if(ID==0||ID==6)c=horn(n,v,P,px,ID==6?1.:0.);
 else c=brass(n,v,P,ang,(ID==1&&P.z>.0058&&P.z<.0172)||(ID==4&&P.z>.2180&&P.z<.2510)?1.:0.,px);
 /* light leaking from the object cell on to the last of the paper */
 if(ID==2)c+=uAvg*.05*smoothstep(.190,.213,P.z);
 if(ID!=8&&ID!=9)c*=1.35;
 return vec4(clamp(c,0.,ID==8?12.:5.),1.);}
void main(){vec2 asp=vp/min(vp.x,vp.y),p=(uv-.5)*asp;vec3 d0=normalize(vec3(p*2.*TH,-1.));mat3 Rt=transpose(uR);uAvg=textureLod(uPic,vec2(.5),12.).rgb;uAvg=uAvg/(max(uAvg.r,max(uAvg.g,uAvg.b))+.12);
 float mg=uK.z*abs(1.-length(uP)/uK.y)*1.4/SC+.003;if(!fat(Rt*(-uP)/SC,Rt*d0,.0275+mg,-.012-mg,.262+mg)){o=vec4(0.);return;}
 float rot=6.2832*h1(gl_FragCoord.xy+fract(uK.w)*17.),pxa=2.*TH/min(vp.x,vp.y);vec3 fp=d0*(uK.y/-d0.z);vec4 acc=vec4(0.);float wsum=0.;
 for(int i=0;i<NS;i++){float fi=float(i)+.5,r=sqrt(fi/float(NS)),a=fi*2.39996+rot;vec3 ro=vec3(r*cos(a),r*sin(a),0.)*uK.z;
  vec2 jit=(vec2(h1(vec2(fi,rot)),h1(vec2(rot+3.,fi)))-.5)*pxa*uK.y;vec3 rd=normalize(fp+vec3(jit,0.)-ro);
  float w=exp(-.115*r*r*uK.z*uK.z*1e6);            /* Stiles and Crawford: the edge of the pupil counts for less */
  acc+=w*trace(Rt*(ro-uP)/SC,Rt*rd,rd,pxa);wsum+=w;}
 o=acc/wsum;}`;
const tubeCFS=`#version 300 es
precision highp float; in vec2 uv; out vec4 o;
uniform sampler2D uLay,uPic; uniform vec2 vp,uPa; uniform vec4 uC;
vec3 unsh(vec3 c){return mix(c,.72-.28*log(max(1.-(c-.72)/.28,.03)),step(.72,c));}
void main(){vec2 asp=vp/min(vp.x,vp.y),p=(uv-.5)*asp,pu=.5+p/uPa;vec4 L=texture(uLay,uv);
 /* what the bright picture left on the retina: its colours turned over, faint, fixed in the view */
 vec3 bl=textureLod(uPic,pu,5.5).rgb;float mx=max(bl.r,max(bl.g,bl.b)),mn=min(bl.r,min(bl.g,bl.b));vec3 ai=max(vec3(mx+mn)-bl,0.)*mx*uC.z;
 vec3 rgb=L.rgb+(1.-L.a)*ai;float a=1.-uC.y*(1.-L.a);
 rgb=mix(rgb,unsh(texture(uPic,pu).rgb),uC.x);a=mix(a,1.,uC.x);o=vec4(rgb,a);}`;
const quadVS=`#version 300 es
out vec2 uv; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
// night sky rebuilt from measurements of her own panorama: colours, skyline and where the moon stood
const skyFS=`#version 300 es
precision highp float; uniform vec2 vp; uniform float focal,az,el,time,moonAz,moonEl; uniform vec3 c0,c1,c2,c3,pot; uniform float pigeon,skyMix,hasSky,shiftB,gain,sun,sroll; uniform vec2 moons; uniform vec4 moonP; uniform sampler2D skyA,skyB,moonTex; uniform float line[72]; in vec2 uv; out vec4 o;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y);}
// one panorama, with its bright parts sharpened and its moon able to wax and wane
vec3 pano(sampler2D s,vec2 u,float wax){ vec2 px=vec2(1.6/2048.,1.6/1024.); vec3 c=texture(s,u).rgb;
 vec3 bl=(texture(s,u+vec2(px.x,0)).rgb+texture(s,u-vec2(px.x,0)).rgb+texture(s,u+vec2(0,px.y)).rgb+texture(s,u-vec2(0,px.y)).rgb)*0.25;
 float l=max(c.r,max(c.g,c.b)); c=max(c+(c-bl)*1.6*smoothstep(0.12,0.45,l),0.);
 return c*(1.0+(wax-1.0)*smoothstep(0.16,0.55,l));}
float seg(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 pa=p-a,ba=b-a;float k=clamp(dot(pa,ba)/dot(ba,ba),0.,1.);return length(pa-ba*k)-mix(ra,rb,k);}
float smin(float a,float b,float k){float t=clamp(0.5+0.5*(b-a)/k,0.,1.);return mix(b,a,t)-k*t*(1.-t);}
// head, neck and breast of the dove, in eye radii; it breathes
float bird(vec2 q,float tm){float head=length(q-vec2(0.3,0.15))-1.62, neck=seg(q,vec2(0.75,-0.9),vec2(1.9,-4.6),1.45,2.6);
 float breast=length(q-vec2(0.4,-5.2))-2.9-0.05*sin(tm*0.55); return smin(smin(head,neck,0.9),breast,1.2);}
float beak(vec2 q){return smin(seg(q,vec2(-0.95,-0.95),vec2(-1.68,-2.12),0.4,0.06),length((q-vec2(-1.02,-0.84))*vec2(1.0,1.3))-0.25,0.12);}
void main(){ vec2 p=(uv-.5)*vp; {float a=cos(sroll),b=sin(sroll);p=mat2(a,b,-b,a)*p;} vec3 d=normalize(vec3(p.x/focal,p.y/focal,1.));
 if(hasSky>0.5){float th=length(p)/focal; d=vec3(sin(th)*p/max(length(p),1e-4),cos(th));} // a wide, curved view for the panoramas
 float ce=cos(el),se=sin(el); d=vec3(d.x,d.y*ce+d.z*se,d.z*ce-d.y*se);
 float e=degrees(asin(d.y)), a=mod(degrees(atan(d.x,d.z)+az),360.);
 float x=a/5.; int i=int(x)%72; float sl=mix(line[i],line[(i+1)%72],fract(x))*0.55+n(vec2(a*1.3,3.))*1.4;
 vec3 sky=mix(c2*0.20,c1*vec3(0.055,0.065,0.12),smoothstep(0.,28.,e)); sky=mix(sky,c0*vec3(0.014,0.018,0.045),smoothstep(25.,80.,e));
 float da=mod(a-moonAz+540.,360.)-180., de=e-moonEl; float t=0.45; vec2 m=mat2(cos(t),sin(t),-sin(t),cos(t))*vec2(da*cos(radians(e)),de);
 m.y+=2.2*sin(m.x*0.11+time*0.15);
 float smear=exp(-(m.x*m.x/190.+m.y*m.y/9.)), halo=exp(-(m.x*m.x/1400.+m.y*m.y/300.));
 float tex=0.7+0.6*n(m*vec2(0.25,0.9)+time*0.05);
 sky+=vec3(1.0,0.95,0.86)*(smear*tex*1.15)+vec3(0.35,0.4,0.55)*halo*0.33;
 vec2 g=vec2(a,e)*1.7; vec2 id=floor(g); float st=step(0.985,h(id))*smoothstep(0.35,0.,length(fract(g)-.5));
 sky+=st*(0.35+0.65*sin(time*(1.+4.*h(id+7.))+h(id)*40.)*0.5+0.3)*0.7;
 vec3 land=c3*0.028+vec3(0.5,0.3,0.15)*0.05*exp(-abs(e)*0.25)*n(vec2(a*0.7,1.))+vec3(0.06,0.07,0.1)*halo*0.3;
 vec3 col=e>sl?sky:land;
 if(hasSky>0.5){ // her own two night panoramas, laid over each other so both moons hang in one sky
  vec2 su=vec2(a/360.,0.5-e/180.); vec3 ph=mix(pano(skyA,su,1.0),pano(skyB,vec2(su.x+shiftB,su.y),1.0),skyMix);   // the garden lights come on as the two states cross
  // the moon is painted out of both skies and drawn back as one body, stepping through sixteen in-between shapes
  vec2 md=vec2((mod(a-moonP.x+540.,360.)-180.)/moonP.z,-(e-moonP.y)/moonP.w)+0.5;
  if(md.x>0.004&&md.x<0.996&&md.y>0.004&&md.y<0.996){ float ff=clamp(skyMix,0.,1.)*15.0, i0=floor(min(ff,14.0));
   vec2 q0=(vec2(mod(i0,4.0),floor(i0/4.0))+md)/4.0, q1=(vec2(mod(i0+1.0,4.0),floor((i0+1.0)/4.0))+md)/4.0;
   ph+=mix(texture(moonTex,q0).rgb,texture(moonTex,q1).rgb,ff-i0)*moons.x; }
  float pl=max(ph.r,max(ph.g,ph.b));
  ph=mix(ph*vec3(0.5,0.78,1.4),ph*vec3(0.94,0.98,1.06),smoothstep(0.2,0.75,pl)); // night graded to deep blue, the moons kept silver
  ph=pow(ph,vec3(1.15))*gain*1.02;
  ph+=vec3(0.03,0.05,0.11)*exp(-abs(e)*0.09)*gain;                                   // a breath of haze on the horizon
  col=ph+st*0.5*smoothstep(0.16,0.0,pl)*smoothstep(3.0,14.0,e);
  col*=smoothstep(2.45,1.75,length(p)/focal); }                                       // the view closes to black before it wraps underfoot
 vec2 q=(p-pot.xy)/pot.z; float r=length(q);
 vec2 sc=vec2(1.05,0.95+2.5*sun); vec2 sd=q-sc; float sr=length(sd), sa=atan(sd.y,sd.x);
 if(sun>0.004){ float up=smoothstep(0.0,0.5,sun), occ=pigeon>0.001?mix(1.0,smoothstep(-0.05,0.12,bird(q,time)),min(1.0,pigeon*2.5)):1.0, spill=mix(0.2,1.0,occ);
  col=col*(1.0+0.2*up)+vec3(0.14,0.05,0.07)*up*exp(-sr*0.3)+vec3(0.2,0.1,0.02)*up*smoothstep(3.5,-3.5,q.y)*0.35;
  float rays=pow(0.5+0.5*sin(sa*9.0+1.3*n(vec2(sa*2.0,time*0.05))+time*0.04),3.0)*0.6+pow(0.5+0.5*sin(sa*23.0-time*0.03),8.0)*0.4;
  col+=vec3(1.0,0.62,0.22)*sun*spill*(exp(-sr*0.75)*0.55+rays*exp(-sr*0.5)*0.4);
  col+=vec3(1.0,0.78,0.42)*min(1.0,sun*2.0)*exp(-pow(sr/0.5,2.0))*0.9*spill;
  col=mix(col,mix(vec3(1.0,0.74,0.3),vec3(1.0,0.95,0.78),smoothstep(0.3,0.0,sr)),smoothstep(0.31,0.27,sr)*min(1.0,sun*4.0)*occ); }
 if(pigeon>0.001){
  // a dove painted in cobalt and light, after the mood of Balasa's cosmic blues; the pot is its eye
  col*=mix(vec3(1.0),vec3(0.72,0.9,1.3),0.5*pigeon);
  float bd=bird(q,time), e2=0.07;
  vec2 gr=normalize(vec2(bird(q+vec2(e2,0),time)-bd,bird(q+vec2(0,e2),time)-bd)+1e-5);
  float inside=smoothstep(0.07,-0.07,bd), depth=clamp(-bd/1.7,0.0,1.0);
  vec3 L=normalize(vec3(-0.55,0.62,0.55));
  float lam=clamp(dot(normalize(vec3(gr*(1.0-depth),0.3+depth)),L),0.0,1.0);
  vec3 body=mix(vec3(0.010,0.030,0.15),vec3(0.045,0.15,0.5),smoothstep(0.0,0.75,lam));
  body=mix(body,vec3(0.5,0.72,1.0),pow(lam,5.0)*0.5);
  // airbrushed plumage: long soft bands that follow the form
  float bands=0.5+0.5*sin(bd*8.0+3.0*n(q*0.8)+0.6*sin(q.y*1.3+time*0.07));
  body*=0.8+0.34*bands*bands;
  // a quiet sheen low on the neck
  float nk=smoothstep(-0.9,-2.4,q.y)*smoothstep(0.0,-0.5,bd);
  body+=(0.5+0.5*cos(6.2832*(bd*0.45+q.y*0.2+time*0.012)+vec3(4.2,2.4,0.6)))*vec3(0.05,0.09,0.11)*nk*(0.4+bands);
  // arcs of light streaming off the crown and nape, breaking into stars
  vec2 ac=q-vec2(2.6,-2.2); float ar=length(ac);
  float arcs=pow(0.5+0.5*sin(ar*5.2+1.5*n(q*0.6+time*0.02)-time*0.12),6.0);
  float aura=arcs*exp(-max(bd,0.0)*1.15)*smoothstep(-0.3,0.7,gr.y+0.5*gr.x)*(1.0-inside);
  vec2 sg=q*7.0+vec2(0.0,time*0.03); float spark=step(0.965,h(floor(sg)))*smoothstep(0.4,0.0,length(fract(sg)-0.5));
  col+=vec3(0.2,0.36,0.75)*aura*0.3*pigeon+vec3(0.7,0.85,1.0)*spark*aura*0.9*pigeon;
  col=mix(col,body,inside*min(1.0,pigeon*1.15));
  // the lit edge
  float rim=exp(-pow(bd/0.075,2.0))*(0.25+0.75*clamp(dot(gr,L.xy)*1.2+0.35,0.0,1.0));
  col+=vec3(0.42,0.66,1.0)*rim*0.6*pigeon;
  // the sun gilds whatever edge faces it
  float gild=exp(-pow(bd/0.11,2.0))*clamp(dot(gr,normalize(sc-q))*1.3+0.1,0.0,1.0)*exp(-sr*0.32);
  col+=vec3(1.0,0.66,0.26)*gild*sun*1.5*pigeon+vec3(0.5,0.22,0.05)*inside*sun*exp(-sr*0.6)*0.5*pigeon;
  // pale skin ringing the eye, a fine bright line, and an amber iris deep behind the pot
  float an=atan(q.y,q.x);
  col=mix(col,vec3(0.2,0.3,0.55)*(0.8+0.4*n(q*14.0)),exp(-pow((r-1.16)/0.12,2.0))*0.55*pigeon);
  col+=vec3(0.6,0.8,1.0)*exp(-pow((r-1.06)/0.028,2.0))*(0.5+0.5*clamp(dot(q/max(r,1e-3),L.xy)+0.4,0.0,1.0))*0.5*pigeon;
  vec3 iris=vec3(0.26,0.1,0.016)*(0.55+0.8*n(vec2(an*9.0,r*5.0)))*smoothstep(0.3,0.62,r);
  col=mix(col,iris,smoothstep(1.03,0.9,r)*min(1.0,pigeon*1.3));
  // beak and cere
  float bk=beak(q); vec2 ba=vec2(-0.8,-1.3), pa=q-vec2(-0.95,-0.95); float bt=clamp(dot(pa,ba)/dot(ba,ba),0.0,1.0);
  float side=(pa.x*ba.y-pa.y*ba.x)/length(ba);
  vec3 horn=mix(vec3(0.06,0.1,0.26),vec3(0.46,0.62,0.95),clamp(0.5-side*2.4,0.0,1.0));
  horn*=1.0-0.6*exp(-pow((side+0.03)/0.022,2.0))*smoothstep(0.3,0.5,bt);
  float cere=length((q-vec2(-1.02,-0.84))*vec2(1.0,1.3))-0.25;
  horn=mix(horn,vec3(0.4,0.52,0.8)*(0.9+0.12*n(q*9.0)),smoothstep(0.04,-0.1,cere));
  col=mix(col,horn,smoothstep(0.03,-0.03,bk)*min(1.0,pigeon*1.3));
  col+=vec3(0.4,0.6,0.95)*exp(-pow(bk/0.035,2.0))*clamp(0.5-side*2.0,0.0,1.0)*0.4*pigeon; }
 o=vec4(col,1); }`;
// the glow: many sizes of blur stacked, each octave carrying the same light, which is how light thins with the square of the distance
const downFS=`#version 300 es
precision highp float; uniform sampler2D tex; uniform vec2 px; uniform float thresh; in vec2 uv; out vec4 o;
vec3 pick(vec2 p){vec3 c=min(texture(tex,p).rgb,vec3(4.)); float l=max(c.r,max(c.g,c.b));
 if(thresh>0.){float k=max(0.,l-thresh); c*=k*k/(k*k+0.05)/(1.+1.4*l);}   // a soft knee; a big white thing, like the moon, counts for less than small sparks
 return c;}
void main(){ // thirteen taps, so small sparks do not flicker as they cross pixels
 vec3 a=pick(uv+px*vec2(-1,-1)),b=pick(uv+px*vec2(1,-1)),c=pick(uv+px*vec2(-1,1)),d=pick(uv+px*vec2(1,1)),e=pick(uv);
 vec3 f=pick(uv+px*vec2(-2,-2)),g=pick(uv+px*vec2(0,-2)),h=pick(uv+px*vec2(2,-2)),i=pick(uv+px*vec2(-2,0)),j=pick(uv+px*vec2(2,0)),k=pick(uv+px*vec2(-2,2)),l=pick(uv+px*vec2(0,2)),m=pick(uv+px*vec2(2,2));
 o=vec4((a+b+c+d)*.125+e*.125+(f+h+k+m)*.03125+(g+i+j+l)*.0625,1.);}`;
const upFS=`#version 300 es
precision highp float; uniform sampler2D tex; uniform vec2 px; uniform vec3 tint; in vec2 uv; out vec4 o;
void main(){vec3 s=texture(tex,uv).rgb*4.;
 s+=(texture(tex,uv+px*vec2(1,0)).rgb+texture(tex,uv-px*vec2(1,0)).rgb+texture(tex,uv+px*vec2(0,1)).rgb+texture(tex,uv-px*vec2(0,1)).rgb)*2.;
 s+=texture(tex,uv+px).rgb+texture(tex,uv-px).rgb+texture(tex,uv+px*vec2(1,-1)).rgb+texture(tex,uv+px*vec2(-1,1)).rgb;
 o=vec4(s/16.*tint,1.);}`;
const manVS=`#version 300 es
precision highp float; precision highp int;
layout(location=0)in vec4 aP; layout(location=1)in vec4 aN;
uniform mat4 VP,M; uniform vec3 at_; uniform float T,uMelt,uSeed,uSide,uEnd; uniform vec4 uRip[4];
out vec3 vW,vN,vO,vD; out vec2 vU; out float vH,vM,vZ,vR;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){
 vec3 p=aP.xyz/4000.; vec3 n=vec3(aN.yz/32000.,0.); n.z=sqrt(max(0.,1.-dot(n.xy,n.xy)));
 /* iron has two sides: the back of each piece is its front again */
 vH=abs(p.z); p.z*=uSide*(1.-.86*uMelt); n.z*=uSide; vO=p+vec3(uSeed*7.3,uSeed*3.1,0.);
 /* where this point stands once its piece is home */
 float c=cos(at_.z),s=sin(at_.z); vD=vec3(mat2(c,s,-s,c)*p.xy+at_.xy,p.z);
 /* the end: where the dust touches the bench a ring goes out through the iron, slowly, as through thin ice: the metal rides it */
 vR=0.;
 if(uEnd>.5){float hg=0.;vec2 gr=vec2(0.);
  for(int i=0;i<4;i++){vec4 g=uRip[i];float sc=T-g.z;if(g.w<=0.||sc<=0.)continue;vec2 q=vD.xy-g.xy;float dd=length(q)+.001,ar=sc-dd/3.0;if(ar<=0.)continue;
   float en=g.w*smoothstep(0.,.7,ar)*exp(-ar*.38)/(1.+.08*dd),ph=dd*3.6-sc*4.7;hg+=en*sin(ph);gr+=q/dd*(en*cos(ph));}
  vec2 gl2=mat2(c,-s,s,c)*gr;
  p.xy+=gl2*.20;p.z+=hg*.36;n=normalize(n-vec3(gl2*.75*uSide,0.));vR=hg;}
 vec3 w=(M*vec4(p,1.)).xyz; n=mat3(M)*n;
 /* (1 Jan) no melting: the rosette wastes away where it stands. uMelt is how far gone it is */
 float m=uMelt;
 vW=w; vN=n; vU=vec2(aP.w,aN.x)/32000.; vM=m; vec4 q=VP*vec4(w,1.); vZ=q.w; gl_Position=q;}`;
const manFS=`#version 300 es
precision highp float;
uniform sampler2D uIron,uRelief;
uniform vec3 uEye,uL,uAmb,uAmbAt,uTx,uTy; uniform vec2 uMoonW,uFog; uniform vec4 uIgn[5]; uniform float uIgnH[5],uIgnT[5];
uniform float T,uHeat,uSeed,uRel,uKey,uBare,uTd,uHome,uFocus,uCaus,uShaft,uDim,uEnd,uErode,uRim,uFoc; uniform vec3 uMoonS; uniform vec4 uBurn[6];
uniform sampler2D uThin; uniform vec4 uThinR; uniform vec3 uVo; uniform float uArr,uHm,uThinOn;
in vec3 vW,vN,vO,vD; in vec2 vU; in float vH,vM,vZ,vR;
layout(location=0)out vec4 o; layout(location=1)out vec4 o1;
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
/* what iron looks like as it cools: white, straw, orange, cherry, the last dull red */
vec3 hot(float t){t=clamp(t,0.,1.6);
 vec3 c=vec3(.40,.010,.0)*smoothstep(.04,.28,t);
 c=mix(c,vec3(1.,.17,.010),smoothstep(.24,.52,t));
 c=mix(c,vec3(1.,.48,.06),smoothstep(.48,.78,t));
 c=mix(c,vec3(1.,.84,.46),smoothstep(.76,1.04,t));
 c=mix(c,vec3(1.,.97,.88),smoothstep(1.,1.35,t));
 return c*(.16+.80*min(t*t,1.25));}
/* temper colours: a skin of oxide a few dozen nanometres thick takes one colour away at a time. d in nm, c the cosine of the angle */
vec3 temper(float d,float c){vec3 ph=12.566*2.42*d*c/vec3(645.,532.,452.);return 1.-.87*(.5-.5*cos(ph));}
/* and the light such a skin throws back: the same sum, the other way up */
vec3 thrown(float nm){vec3 q=12.566*1.33*nm/vec3(645.,532.,452.);return .5-.5*cos(q);}
/* light through heat: a net of bright lines that never holds still */
float caus(vec2 p,float t){vec2 w=p+.35*vec2(sin(p.y*2.1+t*.7),sin(p.x*1.7-t*.6));w+=.2*vec2(sin(w.y*4.3-t*.9),sin(w.x*3.9+t*.8));
 float a=abs(sin(w.x*3.1+sin(w.y*2.7))),b=abs(sin(w.y*3.3+sin(w.x*2.9+1.)));return pow(1.-a,5.)+pow(1.-b,5.)+.6*pow(1.-abs(a-b),9.);}
/* the moon throws its light in shafts, as it does through the dust: iron flying through them is lit, and then is not */
float shaft(vec2 p){vec2 d=p-uMoonW;float a=atan(d.x,-d.y)*1.15+T*.010;
 float v=.50+.34*sin(9.*a+1.)+.24*sin(15.*a+2.6)+.08*sin(23.*a);v=clamp((v-.36)/.42,0.,1.);return mix(1.,v*v*(3.-2.*v),uShaft);}
void main(){
 /* the rosette's leaving (1 Jan, Laurie: "the mesh gets thinner and thinner and thinner whilst changing color ... and dissolves"). uThin holds, for every place on the rosette,
    how late it goes: its edges first, then the flats, last the centre line of each bar and the crests of the relief; so every bar narrows from both sides to a wire, the wire breaks, and the bits go out */
 float thE=0.;
 if(vM>0.){float F=uThinOn>.5?texture(uThin,(vU-uThinR.xy)*uThinR.zw).r:clamp(vH/uHm,0.,1.)*(.46+.24*ns(vO.xy*5.+uSeed)+.29*ns(vO.xy*27.+uSeed*3.)),late=smoothstep(.5,.95,vM);
  F-=.16*late*(ns(vO.xy*38.+3.)-.35);F+=.13*late*step(.84,h2(floor(vO.xy*95.)));
  float th=-.06+1.14*pow(vM,1.2),dF=F-th;if(dF<0.)discard;thE=1.-smoothstep(0.,.075,dF);}
 /* the cremation: fire starts where the dust has touched and crawls through the iron itself. bq: seconds since it passed this place */
 float bq=-99.,er=0.,ne=1.;
 if(uEnd>.5){float tb=1e4;for(int i=0;i<6;i++){vec4 g=uBurn[i];if(g.w>0.)tb=min(tb,g.z+length(vD.xy-g.xy)/g.w);}
  tb+=.60*(ns(vD.xy*1.3+3.)-.5)+.28*(ns(vD.xy*5.+11.)-.5);bq=T-tb;
  ne=.58*ns(vO.xy*6.)+.42*ns(vO.xy*21.+5.);er=uErode*smoothstep(.1,2.8,bq);if(ne<er)discard;}
 vec3 V=normalize(uEye-vW),N=normalize(vN); if(dot(N,V)<0.)N=-N;
 vec2 tx=1./vec2(textureSize(uRelief,0));
 vec2 hx=vec2(texture(uRelief,vU+vec2(tx.x,0.)).r-texture(uRelief,vU-vec2(tx.x,0.)).r,texture(uRelief,vU+vec2(0.,tx.y)).r-texture(uRelief,vU-vec2(0.,tx.y)).r)*uRel;
 vec2 bo=vec2(-hx.x,hx.y)*1.8+(vec2(ns(vO.xy*46.),ns(vO.yx*46.+7.))-.5)*.10+(vec2(ns(vO.xy*150.),ns(vO.yx*150.+3.))-.5)*.20;
 vec3 Nd=normalize(N+uTx*bo.x+uTy*bo.y);
 float nv=max(dot(Nd,V),0.),nl=max(dot(Nd,uL),0.); vec3 H=normalize(uL+V); float nh=max(dot(Nd,H),0.);
 float n1=ns(vO.xy*5.+T*.07),n2=ns(vO.xy*19.-T*.11),n3=ns(vO.xy*47.),thick=smoothstep(0.,.05,vH);
 /* how hot this place is. Heat comes in where iron has met iron, and creeps; ahead of it the oxide grows */
 float t=uHeat*(.60+.52*thick)+uHeat*(.30*(n1-.5)+.14*(n2-.5)),oxI=0.,dI=0.;
 for(int i=0;i<5;i++){vec4 g=uIgn[i];if(g.z<=0.)continue;float dd=length(vD.xy-g.xy);
  t+=uHome*g.w*smoothstep(g.z,g.z-.9,dd)*(.75+.5*n1)*(1.-smoothstep(.3,.8,uHeat));
  float sp=uHome*smoothstep(g.z+uIgnH[i]*(1.+.3*(n1-.5)),min(g.z-.2,.6),dd);
  /* the skin thickens with time, so each place goes through the colours in their order */
  oxI=max(oxI,sp*smoothstep(0.,.22,uIgnT[i]));dI=max(dI,sp*uIgnT[i]);}
 float burnt=0.,frost=0.;
 if(uEnd>.5){burnt=smoothstep(0.,.4,bq);float rimE=smoothstep(er+.085,er+.01,ne)*step(.02,er);
  if(bq>0.)t=max(t,1.12*exp(-bq/.42)+.34*exp(-bq/2.4)+rimE*(.25+.75*exp(-bq/3.2)));
  frost=smoothstep(-2.4,-.25,bq)*(1.-smoothstep(-.2,.05,bq));}
 /* black scale forms as it cools, and cracks, and the heat still shows in the cracks */
 float cov=smoothstep(.72,.34,t+.24*(n2-.5))*smoothstep(.0,.06,t);
 float ck=abs(ns(vO.xy*13.+3.)-.5),ck2=abs(ns(vO.yx*31.+7.)-.5),crack=exp(-ck*ck*1700.)+.6*exp(-ck2*ck2*2600.);
 vec3 E=hot(t)*(1.-.94*cov)+hot(t+.42)*cov*crack*smoothstep(.06,.3,t)*1.5;
 float crawl=ns(vec2(vO.x*9.,vO.y*2.5+T*1.6+vM*4.));
 E*=mix(1.,(.50+.62*abs(N.z))*(.78+.44*crawl),smoothstep(.45,.9,t));
 E+=vec3(1.,.95,.8)*pow(nh,50.)*.35*smoothstep(.6,1.,t);
 /* cold: old cream paint and rust, in the moon's shafts */
 vec3 a=pow(texture(uIron,vU).rgb,vec3(2.2));
 float sh=shaft(vW.xy),key=uKey*(.04+1.25*sh);
 vec3 moon=vec3(.74,.84,1.08);
 vec3 paint=a*(nl*moon*key*2.0+vec3(.013,.021,.046)*(.22+1.05*max(Nd.y,0.)+.18*max(-Nd.y,0.)))+moon*pow(nh,42.)*.30*key+vec3(.20,.30,.55)*pow(1.-nv,3.)*.17*uKey;
 /* bare steel, and its colours: straw first, then bronze, purple, blue. They turn with the angle, as a feather's do */
 float ox=max(uBare,oxI),burn=smoothstep(.02,.30,ox);
 float d=max(uBare*uTd,80.*dI)*(.82+.36*n2)+8.*n3*burn;
 vec3 tc=temper(d,mix(nv,nh,.5)*.6+.4);
 float keyM=uKey*(.50+.75*sh);
 vec3 moonS=vec3(.90,.93,1.0);
 vec3 steel=vec3(.58,.58,.58)*tc*moonS*(.10+nl*1.9*keyM+.16*(.5+.5*Nd.y)*uKey)+tc*moonS*(pow(nh,14.)*1.1+pow(nh,120.)*1.6)*keyM+tc*vec3(.34,.38,.48)*pow(1.-nv,2.5)*.20*uKey;
 vec3 col=mix(mix(paint,paint*vec3(.36,.22,.13),smoothstep(0.,.05,oxI)),steel,burn);
 if(uEnd>.5){
  /* rime: the dust settles on the iron as frost before the fire reaches it */
  float fz=frost*(.35+.65*ns(vO.xy*34.+2.));
  col=mix(col,vec3(.70,.80,1.0)*(nl*key*1.6+.035*uKey)+moon*pow(nh,30.)*.6*key,fz*.6);
  col+=moon*step(.988,h2(floor(vO.xy*150.)))*fz*2.2*key;
  /* a ripple's crest carries a line of cold light through the metal */
  col*=clamp(1.+1.1*vR,.25,2.2);col+=vec3(.55,.75,1.1)*pow(clamp(vR*2.4,0.,1.),2.)*.5*uKey*(1.-burnt*.7);
  /* what the fire leaves: black scale, a little blue where the moon finds it */
  vec3 tcE=temper(30.+56.*ns(vO.xy*1.9+7.)+8.*n3,mix(nv,nh,.5)*.6+.4);
  vec3 stE=vec3(.50)*tcE*moonS*(.07+nl*1.7*keyM+.14*(.5+.5*Nd.y)*uKey)+tcE*moonS*(pow(nh,14.)*.9+pow(nh,120.)*1.4)*keyM+tcE*vec3(.34,.38,.48)*pow(1.-nv,2.5)*.20*uKey;
  vec3 sc_=vec3(.045,.047,.058)*(nl*moon*key*1.6+.06*uKey)+moon*pow(nh,26.)*.25*key;
  col=mix(col,mix(sc_,stE,smoothstep(.30,.62,ns(vO.xy*4.3+1.))),burnt);}
 /* whatever is hot lights whatever is near it, and its light comes broken into a moving net of colour */
 col*=uFoc;   /* (1 Jan, Laurie: light shows what to look at) a piece at rest sits more than a stop under the one now forming; the light thrown by hot iron, below, is not dimmed */
 vec3 da=uAmbAt-vW; float dl=dot(da,da),toward=.30+.70*max(0.,dot(Nd,normalize(da+vec3(0.,0.,.4))));
 vec3 base=mix(mix(a,vec3(.5),burn*.7),vec3(.30,.30,.33),burnt);
 col+=base*uAmb*toward/(1.+dl*.22);
 float net=caus(vW.xy*1.5+vW.z*.7,T*1.2);
 col+=base*thrown(250.+420.*ns(vW.xy*.8+vec2(T*.06,vW.z)))*net*uCaus*1.6*toward/(1.+dl*.08);
 /* when iron crosses the moon the moon comes round its edges and through its lace */
 vec2 ms=(gl_FragCoord.xy-uMoonS.xy)/uMoonS.z; float mb=exp(-ms.x*ms.x*5.-ms.y*ms.y*16.);
 col*=uDim; col+=vec3(.80,.90,1.15)*mb*(pow(1.-nv,1.6)*1.5+.10)*uKey;
 col+=vec3(.36,.52,.95)*pow(1.-nv,2.2)*uRim;
 col=col*(1.-.92*clamp(t*1.7,0.,1.))+E;
 /* as it thins it takes the voice's colouring: silver with a breath of colour that follows the note, brighter as the voice is louder; the wasting edge is the brightest: fine wire catches the moon */
 if(vM>0.&&uArr>.5){
  /* arriving: the same wasting run backwards, out of the cold: motes, threads, silver wire, lace thickening into iron. Rime lies on it while it forms, in ferns, and clears as it becomes solid */
  float hk=clamp(uHeat*1.4,0.,1.),a_=smoothstep(0.,.55,vM)*(1.-.85*hk),fz=.35+.65*ns(vO.xy*34.+2.);
  vec3 cold=vec3(.74,.86,1.08),wire=cold*(.04+.50*nl*uKey*(.3+.9*sh)+.9*pow(nh,24.)*uKey+.34*pow(1.-nv,2.));
  float fern=pow(max(ns(vO.xy*vec2(58.,13.)+7.)*ns(vO.yx*vec2(52.,11.)+3.),0.),.5);
  col=mix(col,wire,a_)+cold*(thE*(.30+.5*a_)+step(.986,h2(floor(vO.xy*150.)))*fz*1.8*smoothstep(.04,.5,vM)+fern*.22*smoothstep(.08,.7,vM))*uKey*(1.-.8*hk);}
 else if(vM>0.){vec3 vo=(vec3(.82,.90,1.)+.26*cos(6.2832*(ns(vO.xy*9.)*.6+uVo.y*.5)+vec3(0.,2.1,4.2)))*(.6+.5*uVo.z);
  float live=.72+.55*uVo.x*(.5+.5*sin(T*7.+vO.x*31.+vO.y*19.)),a_=smoothstep(0.,.36,vM);
  vec3 wire=vo*(.05+.55*nl*uKey*(.3+.9*sh)+.9*pow(nh,24.)*uKey+.30*pow(1.-nv,2.))*live;
  col=mix(col,wire,a_)+vo*thE*(.55+.9*uVo.x+.7*a_)*live*(.35+.65*a_);}
 /* the night takes what goes far into it */
 float fog=exp(-max(0.,vZ-uFog.x)*uFog.y);
 fog*=smoothstep(.45,2.7,vZ);
 o=vec4(max(col,0.)*fog,fog);
 /* how far from the plane the lens is set on: near things are large and soft */
 o1=vec4(clamp(abs(1./max(vZ,.05)-1./uFocus)*2.3-.04,0.,1.),0.,0.,1.);}`;
/* ---- beech. A thin blade folded a little along its midrib, seven pairs of straight veins, a silk of hairs on its edge: the leaf an English hedge keeps all winter, copper, when the others have let theirs go.
   Each leaf is rigged: a joint at the stalk, a bend along the midrib, a cupping across it, a curl at the tip. A spray is a flat hand of them. */
const manLeafLib=`
uniform float T; uniform vec4 uImp[8]; uniform vec4 uGust[4];
/* how the sprays answer: they give where iron lands on them and come back; they lean from what sails past; they are never quite still */
vec3 lgive(vec3 P,float tp,out float load){vec3 d=vec3(0.);load=0.;
 for(int i=0;i<8;i++){vec4 g=uImp[i];vec2 q=P.xy-g.xy;float k=exp(-dot(q,q)/4.5);d.z-=(g.z+g.w)*k;load+=(g.z+g.w)*k;}
 for(int i=0;i<4;i++){vec4 g=uGust[i];vec3 q=P-g.xyz;float dd=dot(q,q);d+=normalize(q+vec3(0.,0.,-.3))*g.w*.45/(1.+dd*.5);}
 d+=vec3(.05*sin(T*.63+P.y*.7+P.x*.3),.03*sin(T*.5+P.x*.9),.04*sin(T*.8+P.x*.6+P.y*.4));
 return d*smoothstep(0.,.45,tp);}`;
const manLeafVS=`#version 300 es
precision highp float;
layout(location=0)in vec2 aUV; layout(location=2)in vec4 iA; layout(location=3)in vec4 iB; layout(location=4)in vec4 iC; layout(location=5)in vec4 iD;
uniform mat4 VP; uniform vec4 uFire; uniform float uScorch,uGrowT,uLeave,uIronK;
`+manLeafLib+`
out vec3 vW,vN; out vec2 vUV; out vec4 vQ; out float vZ;
float wid(float u){return (u<0.?.016:.30*pow(max(sin(3.1416*pow(clamp(u,0.,1.),.72)),0.),.8)+.004)*(uIronK>.5?.50:1.);}
vec3 leaf(float u,float vv,float bend,float cup,float tip,float sd){
 float k=abs(bend)<.02?.02:bend,th=k*u,x=sin(th)/k,z=(1.-cos(th))/k,t2=max(u-.55,0.);z+=tip*t2*t2*1.6;
 float w=wid(u),av=abs(vv),ph=cup*av,y=w*vv*(ph<.01?1.:sin(ph)/ph),n=w*av*(ph<.01?0.:(1.-cos(ph))/ph)+.016*sin(u*40.+sd*9.)*av*av*step(0.,u);
 return vec3(x-sin(th)*n,y,z+cos(th)*n);}
void main(){
 float sd=iD.x,tp=iD.w,load;vec3 P=iA.xyz+lgive(iA.xyz,tp,load);
 /* it opens out of a rolled bud when its twig reaches it, and rolls up again when it lets go */
 float g=smoothstep(0.,1.,(uGrowT-tp*3.0-sd*.4)/1.3)*(1.-smoothstep(0.,1.,(uLeave-sd*.8)/1.6));
 vec3 df=uFire.xyz-P;float sc=uScorch*smoothstep(2.7,.7,length(df.xy))*step(-1.5,df.z);
 float gust=0.;for(int i=0;i<4;i++){vec3 q=P-uGust[i].xyz;gust+=uGust[i].w/(1.+dot(q,q)*.5);}
 float bend=iB.w-load*2.2+(1.-g)*2.6+.05*sin(T*1.1+sd*20.)+gust*.10*sin(T*17.+sd*40.),cup=iC.w+(1.-g)*2.3+sc*1.7+load*.8,tip=.25+sc*1.3-load*1.5;
 float u=aUV.x,vv=aUV.y;
 vec3 p0=leaf(u,vv,bend,cup,tip,sd),pu=leaf(u+.012,vv,bend,cup,tip,sd),pv=leaf(u,vv+.03,bend,cup,tip,sd),nl=normalize(cross(pu-p0,pv-p0));
 vec3 X=iB.xyz,N=iC.xyz,Y=cross(N,X);float size=iA.w*(.12+.88*g)*step(.002,g);
 vW=P+(X*p0.x+Y*p0.y+N*p0.z)*size;vN=X*nl.x+Y*nl.y+N*nl.z;vUV=vec2(u,vv);vQ=vec4(sd,iD.y,sc,g);
 vec4 q=VP*vec4(vW,1.);vZ=q.w;gl_Position=q;}`;
const manLeafFS=`#version 300 es
precision highp float;
uniform sampler2D uSh; uniform vec3 uEye,uL,uMoonS; uniform vec4 uFire; uniform vec2 uFog; uniform float T,uKey,uFocus,uShOn,uIronK,uHotK;
in vec3 vW,vN; in vec2 vUV; in vec4 vQ; in float vZ;
layout(location=0)out vec4 o; layout(location=1)out vec4 o1;
float h1(float n){return fract(sin(n*127.1)*43758.55);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
void main(){float u=vUV.x,vv=vUV.y,av=abs(vv),sd=vQ.x;bool stalk=u<0.;float hair=0.;
 float NV=uIronK>.5?16.:7.;float s_=u-av*(uIronK>.5?.34:.17),fs=fract(s_*NV+.25)-.5;
 /* the edge: a shallow tooth where each vein ends, and beyond it the silk */
 float edge=1.+.05*(.5+.5*cos(6.2832*fs))-av;
 if(!stalk){if(edge<-.13)discard;if(edge<0.){if(fract(u*190.+sd*13.+av*2.)>.20||u<.03||u>.985)discard;hair=1.;}}
 else if(av>1.)discard;
 /* veins: the midrib tapering to the tip, seven pairs running straight to the edge, a ladder of small ones between */
 float fw_=fwidth(s_*NV)+.001,mr=smoothstep(.085*(1.05-u)+.012,.0,av)*step(0.,u);
 float side=smoothstep(.055+fw_,.0,abs(fs))*(1.-.55*av)*smoothstep(.03,.10,u)*smoothstep(.99,.93,u)*smoothstep(.02,.10,av);
 float cellid=floor(s_*NV+.25),lad=av*13.+h1(cellid+sd)*3.+.6*sin(s_*NV*6.2832),fl=fwidth(lad)+.001;
 float small=smoothstep(.10+fl,.0,abs(fract(lad)-.5))*(1.-smoothstep(.2,.9,fl))*.45;
 float vein=stalk?1.:max(mr,max(side,small*(1.-side)));
 float mot=ns(vUV*vec2(60.,22.)+sd*7.),mot2=ns(vUV*vec2(190.,70.)+sd);
 /* the surface follows the veins: pressed in above, standing out below */
 vec3 V=normalize(uEye-vW),Ng=normalize(vN);bool top=dot(Ng,V)>0.;vec3 N=top?Ng:-Ng;
 float Hh=(top?-1.:1.)*(mr*1.4+side+small*.5)+.25*mot;
 vec3 dpx=dFdx(vW),dpy=dFdy(vW);float hx=dFdx(Hh),hy=dFdy(Hh);vec3 r1=cross(dpy,N),r2=cross(N,dpx);float det=dot(dpx,r1);
 vec3 Nb=normalize(abs(det)*N-sign(det)*(hx*r1+hy*r2)*.012);
 float nv=max(dot(Nb,V),0.);
 /* green, or the copper it turns and keeps; heat turns it sooner */
 float cop=clamp(vQ.y+vQ.z*1.3,0.,1.),crisp=vQ.z*smoothstep(.55,1.,av+.3*mot);
 vec3 alb=mix(top?vec3(.030,.078,.020):vec3(.075,.125,.055),top?vec3(.21,.080,.020):vec3(.27,.135,.055),cop);
 alb=mix(alb,alb*vec3(1.5,1.35,.9)+.012,vein*(top?.35:.6));alb*=.8+.4*mot;alb=mix(alb,vec3(.035,.018,.008),crisp*.8);
 vec3 thru=mix(vec3(.26,.66,.10),vec3(1.,.40,.06),cop)*(1.-.86*vein)*(1.-.5*mr)*(.75+.5*mot2)*(1.-.7*crisp);
 /* forged: the same blade beaten out of iron for the owl. Steel, with the colours the heat left running from quill to tip; its barbs are chased lines; its edge and its tip are still in the fire */
 float hotI=0.;
 if(uIronK>.5){float d_=24.+66.*u+12.*mot;vec3 ph_=12.566*2.42*d_*(nv*.6+.4)/vec3(645.,532.,452.);vec3 tc_=1.-.87*(.5-.5*cos(ph_));
  alb=vec3(.40)*tc_*(1.+.6*vein);thru=vec3(0.);hotI=smoothstep(.46,.03,edge)*(.55+.45*mot2)+.85*smoothstep(.72,1.,u);}
 /* what the iron above it keeps off */
 float behind=clamp(-vW.z,0.,2.);vec2 su=(vW.xy+vec2(-.05,-.22)*behind)/14.+.5;
 float shd=1.-.78*uShOn*textureLod(uSh,su,.8+2.4*behind).r;
 vec3 moon=vec3(.74,.84,1.08),fireC=vec3(1.,.50,.14);
 vec3 H=normalize(uL+V);float nl=max(dot(Nb,uL),0.),nh=max(dot(Nb,H),0.);
 vec3 col=alb*(nl*moon*1.5*uKey*shd+vec3(.010,.016,.030))+moon*(top?pow(nh,70.)*.9+pow(nh,9.)*.10:pow(nh,12.)*.05)*uKey*shd*(1.-.6*vein);
 /* the moon is behind the garden, so every leaf has a little of it coming through; more when the leaf is across its face */
 vec2 ms=(gl_FragCoord.xy-uMoonS.xy)/uMoonS.z;float mb=exp(-ms.x*ms.x*5.-ms.y*ms.y*16.);
 float tm=max(dot(-N,normalize(vec3(.1,.7,-.7))),0.);
 col+=thru*moon*(tm*.045+mb*.9)*uKey*(.4+.6*shd);
 /* the fire: on the face that looks at it, a warm sheen; through the leaf, when the leaf is between us and it, the whole blade lit and its veins dark */
 vec3 Lf=uFire.xyz-vW;float dl=dot(Lf,Lf);Lf=normalize(Lf);float fi=uFire.w/(1.+dl*.20),side_=dot(N,Lf);
 if(side_>0.){vec3 Hf=normalize(Lf+V);col+=(alb*side_*2.2+(top?pow(max(dot(Nb,Hf),0.),50.)*.7:0.))*fireC*fi;}
 else col+=thru*fireC*(-side_*.75+.25)*fi*1.25*(.5+.5*mot)*(1.+1.2*pow(max(dot(V,-Lf),0.),6.));
 col+=vec3(.25,.33,.5)*pow(1.-nv,4.)*.05*uKey;
 if(hair>.5)col=col*.4+(moon*(tm*.3+mb*1.5)*uKey+fireC*fi*(side_<0.?1.6:.5))*mix(vec3(.6,.7,.5),vec3(1.,.8,.5),cop)*.55;
 if(uIronK>.5){col+=(vec3(1.,.40,.07)*hotI*hotI*1.7+vec3(1.,.82,.5)*pow(min(hotI,1.2),6.)*1.1)*uHotK;if(hair>.5)col=vec3(1.,.48,.10)*1.5*uHotK*(.35+.65*mot2);}
 if(stalk)col*=.6;
 float fog=exp(-max(0.,vZ-uFog.x)*uFog.y);
 o=vec4(max(col,0.)*fog,fog);
 o1=vec4(clamp(abs(1./max(vZ,.05)-1./uFocus)*2.3-.04,0.,1.),0.,0.,1.);}`;
/* the twig of a beech spray: smooth, grey, zigzag from bud to bud */
const manStemVS=`#version 300 es
precision highp float;
layout(location=0)in vec4 aC; layout(location=1)in vec4 aR;
uniform mat4 VP; uniform float uGrowT,uLeave;
`+manLeafLib+`
out vec3 vW,vN; out float vT,vZ,vG;
void main(){float load;vec3 P=aC.xyz+lgive(aC.xyz,aC.w,load);vG=min(uGrowT/3.2,1.-smoothstep(0.,1.,uLeave/1.8)*1.02)-aC.w;
 vW=P+aR.xyz*aR.w;vN=aR.xyz;vT=aC.w;vec4 q=VP*vec4(vW,1.);vZ=q.w;gl_Position=q;}`;
const manStemFS=`#version 300 es
precision highp float;
uniform vec3 uEye,uL; uniform vec4 uFire; uniform vec2 uFog; uniform float uKey,uFocus;
in vec3 vW,vN; in float vT,vZ,vG;
layout(location=0)out vec4 o; layout(location=1)out vec4 o1;
void main(){if(vG<0.)discard;vec3 N=normalize(vN),V=normalize(uEye-vW);
 vec3 Lf=uFire.xyz-vW;float fi=uFire.w/(1.+dot(Lf,Lf)*.2);
 vec3 col=vec3(.060,.055,.050)*(max(dot(N,uL),0.)*vec3(.74,.84,1.08)*1.3*uKey+vec3(.012,.018,.03)+max(dot(N,normalize(Lf)),0.)*vec3(1.,.5,.14)*fi*2.)+vec3(.3,.4,.6)*pow(1.-max(dot(N,V),0.),3.)*.05*uKey;
 float fog=exp(-max(0.,vZ-uFog.x)*uFog.y);o=vec4(col*fog,fog);o1=vec4(clamp(abs(1./max(vZ,.05)-1./uFocus)*2.3-.04,0.,1.),0.,0.,1.);}`;
/* the shadow the ironwork lays on what it rests on: its own outline, seen from the front, kept small */
const manShVS=`#version 300 es
precision highp float; layout(location=0)in vec4 aP; uniform mat4 M;
void main(){vec3 w=(M*vec4(aP.xyz/4000.,1.)).xyz;gl_Position=vec4(w.xy/7.,0.,1.);}`;
const manShFS=`#version 300 es
precision highp float; uniform float uA; out vec4 o; void main(){o=vec4(uA);}`;
/* sparks: a few of the mesh's own points, thrown off and falling slowly, where iron meets iron or runs */
const manSparkVS=`#version 300 es
precision highp float; precision highp int;
layout(location=0)in vec4 aP;
uniform mat4 VP,M; uniform float T,uSeed,uAmt,uPx,uT0; out vec4 vC;
float h(float n){return fract(sin(n*127.1+uSeed*3.7)*43758.5453);}
void main(){float id=float(gl_VertexID),a=h(id),b=h(id+7.),c=h(id+13.);gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;vC=vec4(0.);
 if(a>.05*uAmt)return;
 vec3 w=(M*vec4(aP.xyz/4000.,1.)).xyz;
 float life=1.1+1.3*c,ph=uT0>0.?clamp((T-uT0)/life,0.,1.):fract(T/life+b),u=ph*life;
 w+=vec3((b-.5)*1.3,(c-.3)*1.2,.5+1.6*a*20.)*u*(1.-.35*ph)+vec3(0.,-.5,0.)*u*u;
 gl_Position=VP*vec4(w,1.); float f=1.-ph;
 vC=vec4(mix(vec3(1.,.30,.03),vec3(1.,.85,.5),f*f)*f*f*1.6*min(1.,uAmt),1.);
 gl_PointSize=clamp(uPx*(.018+.03*b)/gl_Position.w,1.2,7.);}`;
const manAshVS=`#version 300 es
precision highp float; precision highp int;
layout(location=0)in vec4 aP;
uniform mat4 VP; uniform vec3 at_,uC; uniform vec4 uBurn[6],uN; uniform float T,uSeed,uPx; out vec4 vC;
float h(float n){return fract(sin(n*127.1+uSeed*3.7)*43758.5453);}
void main(){float id=float(gl_VertexID),a=h(id),b=h(id+7.),c=h(id+13.);gl_Position=vec4(0.,0.,2.,1.);gl_PointSize=1.;vC=vec4(0.);
 if(a>.17)return;
 vec3 p=aP.xyz/4000.;float cs=cos(at_.z),sn=sin(at_.z);vec2 d=mat2(cs,sn,-sn,cs)*p.xy+at_.xy;
 float tb=1e4;for(int i=0;i<6;i++){vec4 g=uBurn[i];if(g.w>0.)tb=min(tb,g.z+length(d-g.xy)/g.w);}
 float ring=step(.5,h(id+41.)),age=T-tb-.7*b,life=2.4+2.6*c;if(age<0.||(ring<.5&&age>life))return;float u=min(age/life,1.),k=u*u*(3.-2.*u);
 /* no gravity: it leaves slowly and turns about the dust. Half of it is drawn in to the pot's dust; half settles round the nest, and lines it */
 vec2 tg;float zt;
 if(ring>.5){float hh=h(id+53.)*2.-1.,ps=-1.5708+sign(hh)*pow(abs(hh),1.5)*2.2;tg=uN.xy+vec2(uN.z*cos(ps),uN.w*sin(ps))*(1.+.22*(h(id+61.)-.5));zt=(h(id+67.)-.5)*2.2;}
 else{tg=uC.xy+(d-uC.xy)*(.10+.32*c);zt=uC.z-1.2;}
 vec2 q=mix(d,tg,k);float an=(b>.5?1.:-1.)*(.5+1.4*a*5.8)*(ring>.5?k*(1.-k)*2.5:k*k),ca=cos(an),sa=sin(an);q=uC.xy+mat2(ca,sa,-sa,ca)*(q-uC.xy);
 q+=vec2(sin(age*1.7+id),cos(age*1.3+id*1.7))*.18*u*(ring>.5?.4:1.);
 vec3 w=vec3(q,(h(id+29.)-.35)*5.*u*(ring>.5?1.-k:1.)+zt*k);
 gl_Position=VP*vec4(w,1.);
 float em=exp(-age/.5),f=smoothstep(0.,.06,u)*(ring>.5?2.3+.5*(1.-k):.7*(1.-u)*(1.-.5*u));
 vC=vec4(mix(vec3(.50,.58,.80)*.36*(.7+.7*h(id+71.)),vec3(1.,.42,.06)*1.9,em)*f,1.);
 gl_PointSize=clamp(uPx*(ring>.5?.052+.06*b:.022+.036*b)/gl_Position.w,1.3,7.);}`;
const manSparkFS=`#version 300 es
precision highp float; in vec4 vC; out vec4 o;
void main(){vec2 d=gl_PointCoord*2.-1.;float a=exp(-dot(d,d)*3.);o=vec4(vC.rgb*a,0.);}`;
/* the ironwork is laid into the night through a lens: what is near it is soft, and the air round what glows carries its broken light */
const manPutVS=`#version 300 es
out vec2 uv; void main(){uv=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const manPutFS=`#version 300 es
precision highp float; uniform sampler2D uPic,uCoc; uniform float uAll,T,uAir,uEdge; uniform vec3 uHotS; in vec2 uv; out vec4 o;
float caus(vec2 p,float t){vec2 w=p+.35*vec2(sin(p.y*2.1+t*.7),sin(p.x*1.7-t*.6));w+=.2*vec2(sin(w.y*4.3-t*.9),sin(w.x*3.9+t*.8));
 float a=abs(sin(w.x*3.1+sin(w.y*2.7))),b=abs(sin(w.y*3.3+sin(w.x*2.9+1.)));return pow(1.-a,5.)+pow(1.-b,5.)+.6*pow(1.-abs(a-b),9.);}
vec3 thrown(float nm){vec3 q=12.566*1.33*nm/vec3(645.,532.,452.);return .5-.5*cos(q);}
void main(){vec2 sz=vec2(textureSize(uPic,0)),px=1./sz;
 float co=clamp(max(texture(uCoc,uv).r,max(textureLod(uCoc,uv,2.5).r*1.3,textureLod(uCoc,uv,4.5).r*1.7)),0.,1.),lod=co*5.0*min(sz.x,sz.y)/800.+co*1.2;
 vec4 c=texture(uPic,uv)*.5+(texture(uPic,uv+px*vec2(.6,.6))+texture(uPic,uv+px*vec2(-.6,.6))+texture(uPic,uv+px*vec2(.6,-.6))+texture(uPic,uv+px*vec2(-.6,-.6)))*.125;
 if(lod>.3){vec2 r=px*exp2(lod)*.55;float l=max(0.,lod-1.);
  vec4 s=(textureLod(uPic,uv+r*vec2(.5,.2),l)+textureLod(uPic,uv+r*vec2(-.2,.5),l)+textureLod(uPic,uv+r*vec2(-.5,-.2),l)+textureLod(uPic,uv+r*vec2(.2,-.5),l)+textureLod(uPic,uv+r*vec2(.22,.30),l)+textureLod(uPic,uv+r*vec2(-.30,.22),l)+textureLod(uPic,uv+r*vec2(-.22,-.30),l)+textureLod(uPic,uv+r*vec2(.30,-.22),l)+textureLod(uPic,uv,l+.5))/9.;
  c=mix(c,s,smoothstep(.3,1.,lod));}
 vec3 g=textureLod(uPic,uv,3.5).rgb*.12+textureLod(uPic,uv,5.5).rgb*.20; float gl=max(g.r,g.g);
 vec3 air=g*vec3(1.,.72,.5)*smoothstep(.02,.4,gl);
 vec2 p=(uv-.5)*sz/min(sz.x,sz.y);
 air+=thrown(260.+400.*(.5+.5*sin(p.x*3.+p.y*2.+T*.11)))*caus(p*7.,T*.9)*smoothstep(.01,.25,gl)*gl*uAir*2.2;
 /* and from the heart of the fire, rays: each its own colour, turning slowly */
 vec2 q=p-uHotS.xy; float rr=length(q),an=atan(q.y,q.x);
 float st=.6*pow(.5+.5*sin(an*7.+2.*sin(an*3.+T*.3)+T*.15),5.)+.4*pow(.5+.5*sin(an*19.-T*.2),8.);
 vec3 rc=thrown(300.+250.*sin(an*2.+T*.1)+140.*rr);rc=mix(vec3(dot(rc,vec3(.33))),rc,1.5);
 air+=max(rc,0.)*st*uHotS.z*exp(-rr*3.0)*.20/(.22+rr);
 o=vec4(c.rgb+air*(1.-c.a*.85),c.a)*uAll;if(uEdge>0.)o*=smoothstep(0.,uEdge,uv.x)*smoothstep(0.,uEdge,1.-uv.x);}`;
// ---- the coda: panes of glass, and the owl's feather
const codaCOMMON=`
uniform vec4 uFig,uDim; uniform vec3 uK; uniform float T;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
float bz(float n,float x){return cos(x-n*1.5708-.7854)/sqrt(x+.7);}
float rachis(float t){return uDim.x*(-.10+.06*sin((t-.3)*2.4));}
float barbPhase(vec2 m){float t=m.y/uDim.y*.5+.5,dx=m.x-rachis(t);return (m.y-abs(dx)*(dx<0.?1.60:1.04))*58.;}
float fig1(float id,vec2 m){
 if(id<.5)return cos(m.x*5.2+.4)*cos(m.y*3.4);
 float r=length(m),th=atan(m.y,m.x);
 if(id<1.5)return 1.25*bz(0.,r*uK.x)+1.7*bz(uK.z,r*uK.y)*cos(uK.z*th+uK.x);
 if(id<2.5){float lr=log(r+.05);return .52*(cos(uK.x*.62*lr+uK.z*th)+cos(uK.x*.62*lr-uK.z*th))+.34*cos(uK.y*.9*lr+2.*th+1.);}
 return sin(6.2832*barbPhase(m));}
float figure(vec2 m){return mix(fig1(uFig.x,m),fig1(uFig.y,m),uFig.z);}
`;
const codaVS=`#version 300 es
precision highp float;
uniform mat4 view; uniform vec2 focal,vp; uniform vec3 uB,uX,uY,uN; uniform float uR,uVib,uFe,uSz,uBend;
`+codaCOMMON+`
out vec2 vM; out vec3 vW; out float vZ;
void main(){int q=gl_VertexID/6,c=gl_VertexID%6,i=q%8,j=q/8;
 vec2 o=vec2((c==1||c>3)?1.:0.,(c==2||c==3||c==5)?1.:0.);
 vec2 l=vec2((float(i)+o.x)/8.,(float(j)+o.y)/24.)*2.-1.;
 vec2 m=l*uDim.xy; float t=l.y*.5+.5;
 float z=uVib*figure(m)*(.016*sin(T*9.+uDim.w*5.)+.005*sin(T*41.+uDim.w*15.))*(1.-uFe)+uFe*uBend*(.20*uDim.y*t*t+.07*uDim.x*(1.-l.x*l.x));
 vec3 P=uB+uR*uSz*(uX*m.x+uY*(m.y+uDim.y)+uN*z);
 vec4 e=view*vec4(P,1.);
 vM=m;vW=P;vZ=e.z;
 gl_Position=vec4(focal.x*e.x*2./vp.x,-focal.y*e.y*2./vp.y,0.,e.z);}`;
const codaFS=`#version 300 es
precision highp float;
uniform sampler2D uA,uBl,uLut;
uniform vec2 vp,uPot,uSkew; uniform vec3 uX,uY,uN,uEye,uRt,uDn,uL,uC,uUp,uShape;
uniform float uR,uVib,uFe,uFoc,uUmin,uPotR,uSolid,uLit,uHot,uKal,uEmber,uThrow,uMoonI,uWake,uFlip,uBend,uHero;
`+codaCOMMON+`
in vec2 vM; in vec3 vW; in float vZ; out vec4 o;
vec3 lut(float c,float d,float avg){return texture(uLut,vec2(clamp(c,0.,1.)*.96875+.015625,(clamp((d-100.)/600.,0.,1.)*31.+.5+32.*avg)/64.)).rgb/3.;}
vec3 env(vec3 d){float k=max(dot(d,uL),0.);return vec3(.016,.026,.055)*(1.+.7*dot(d,uUp))+uMoonI*vec3(.80,.90,1.1)*(smoothstep(.93,.99,k)*2.4+pow(k,14.)*.45);}
// a tall blade of glass with a pointed head, as a lancet window has; some have lost their heads at a slant
float sdGlass(vec2 m){vec2 p=vec2(m.x-uShape.y*m.y,m.y),b=vec2(uDim.x-.19,uDim.y-.10);
 p.x+=.010*sin(m.y*5.+uDim.w*9.);float Rg=b.x*uShape.x,y0=b.y-b.x*sqrt(2.*uShape.x-1.),d;
 if(p.y>y0)d=length(vec2(abs(p.x)+Rg-b.x,p.y-y0))-Rg;
 else{vec2 q=vec2(abs(p.x)-b.x+.10,-p.y-b.y+.10);d=length(max(q,0.))+min(max(q.x,q.y),0.)-.10;}
 if(uShape.z!=0.)d=max(d,(p.y-b.y*.52-p.x*uShape.z)*.74);
 return d;}
// the outline it will have as a feather: two vanes of unequal breadth, and the shaft
float sdFeather(vec2 m){float t=m.y/uDim.y*.5+.5,dx=m.x-rachis(t);
 float prof=pow(smoothstep(.03,.60,t),.50)*sqrt(max(0.,1.-pow(max(0.,(t-.62)/.365),2.)));
 float v=abs(dx)-(dx<0.?.30:.62)*uDim.x*prof, sh=max(abs(dx)-(.034*(1.-.80*t)+.004),max(t-.972,-t));
 return min(v,sh);}
vec2 fold6(vec2 p,float s){const vec2 hx=vec2(1.,1.7320508);vec2 a=mod(p,hx*s)-hx*s*.5,b=mod(p-hx*s*.5,hx*s)-hx*s*.5;vec2 g=dot(a,a)<dot(b,b)?a:b;
 float an=atan(g.y,g.x),r=length(g);an=abs(mod(an,1.0471976)-.5235988);return r*vec2(cos(an),sin(an));}
void main(){
 vec2 m=vM; float W=uDim.x,H=uDim.y,fe=uFe;
 vec3 V=normalize(uEye-vW); vec3 Ng=normalize(uN+(uX*(.14*m.x/W)-uY*(.20*(m.y/H*.5+.5)))*uBend*fe);
 float nv0=dot(Ng,V); vec3 Nf=nv0<0.?-Ng:Ng; float nv=abs(nv0);
 vec2 suv=gl_FragCoord.xy/vp;
 vec3 moon=vec3(.82,.90,1.08)*uMoonI, amb=vec3(.050,.066,.105);
 // is the pot between us and this place? then leave it be
 vec3 so_=uEye-uC, sd_=vW-uEye;
 vec3 sa=(so_+uUp*dot(so_,uUp)*2.6)/uR, sb=(sd_+uUp*dot(sd_,uUp)*2.6)/uR;
 float tc=clamp(-dot(sa,sb)/dot(sb,sb),0.,1.), occ=(1.-smoothstep(.90,1.10,length(sa+tc*sb)))*uSolid;
 // the figure the plate is ringing in, and its slope
 float fz=figure(m); vec2 e=vec2(.012,0.);
 vec2 gF=vec2(figure(m+e.xy)-fz,figure(m+e.yx)-fz)/.012; gF=gF/(1.+.25*length(gF));
 // its outline: glass first, growing in towards the feather it will be
 float gro=smoothstep(.02,.62,fe), sdFo=sdFeather(m);
 float sd=sdGlass(m);
 float thick=.07*(1.-gro);
 vec2 sh=clamp(vec2(dot(V,uX),dot(V,uY))/max(nv,.22)*thick,-.085,.085);
 float sd2=sdGlass(m+sh), px=fwidth(sd)+1e-4;
 float bp=barbPhase(m), bw=fwidth(bp);
 float t=m.y/H*.5+.5, xr=rachis(t), dx=m.x-xr, sgn=dx<0.?-1.:1.;
 float prof=pow(smoothstep(.03,.60,t),.50)*sqrt(max(0.,1.-pow(max(0.,(t-.62)/.365),2.)));
 float edgeW=(sgn<0.?.30:.62)*W*prof, sdv=abs(dx)-edgeW, pxv=fwidth(sdv)+1e-4;
 vec2 km=vec2(m.x+uSkew.x*m.y,m.y+uSkew.y); float kpx=length(fwidth(km));
 vec2 gc=m*64.; float gpx=fwidth(gc.x)+fwidth(gc.y);
 float bid=floor(bp), bf=fract(bp)-.5, seeB=1.-smoothstep(.35,.9,bw), hb=h1(bid*1.37+uDim.w*7.);
 vec2 bt=normalize(vec2(sgn*(sgn<0.?.530:.695),sgn<0.?.848:.719));
 vec3 Tb=normalize(uX*bt.x+uY*bt.y), Cb=normalize(cross(Nf,Tb));
 vec3 bg=texture(uA,suv).rgb;
 vec4 outG=vec4(0.),outF=vec4(0.);
 float dof=uHero*smoothstep(2.3,1.5,vZ/uR); pxv+=dof*.022; seeB*=1.-.8*dof;
 float uu=clamp(abs(dx)/max(edgeW,1e-3),0.,1.);
 float grow=fe*1.55-(.50*uu+.34*t+.16*hb), mat_=sdFo<.0?smoothstep(0.,.10,grow):smoothstep(.55,.95,fe);
 float crn=.45*ns(m*23.+uDim.w*9.)+.35*ns(m*7.+uDim.w*4.)+.20*h2(floor(gc*1.5))-.28*clamp(sdFo/.30,0.,1.), crumb=sdFo>0.?smoothstep(-.04,.04,crn-gro*1.25+.02):1.;
 float bbp=dot(m,bt)*330.+bp*.5, bbw=fwidth(bbp);
 // ---------------- glass
 if(mat_<.999){
  float c1=smoothstep(px,-px,sd)*crumb,c2=smoothstep(px,-px,sd2)*crumb,cg=max(c1,c2);
  if(cg>.002){
   vec2 gs=vec2(sdGlass(m+e.xy)-sd,sdGlass(m+e.yx)-sd)/.012;
   float bev=1.-smoothstep(0.,.085,-sd), wall=c2*(1.-c1);
   float ring=.7*sin(T*9.+uDim.w*5.)+.45*sin(T*41.+uDim.w*15.), va=.006*uVib*(1.-gro);
   // barbs are cut into the glass before it is a feather
   float etch=smoothstep(.08,.5,fe)*seeB;
   vec2 nP=gs*bev*.9+gF*uVib*.030*ring+(vec2(ns(m*2.3+uDim.w*4.),ns(m*2.3+7.+uDim.w*4.))-.5)*.10+vec2(bt.y,-bt.x)*bf*.55*etch;
   vec3 wv=uX*nP.x+uY*nP.y, nW=normalize(Nf+wv*.9);
   vec2 off=vec2(dot(wv,uRt),-dot(wv,uDn))*(.085*uR*uFoc/max(vZ,.05))/vp;
   vec3 rf=vec3(texture(uA,suv+off*.88).r,texture(uA,suv+off).g,texture(uA,suv+off*1.12).b);
   float fr=.04+.96*pow(1.-clamp(dot(nW,V),0.,1.),5.);
   // a film on the glass whose thickness follows the figure: where the plate moves, the colour moves
   float dnm=330.+120.*fz+70.*ns(m*1.3+uDim.w*3.)+40.*sin(T*.21+uDim.w*6.)+60.*bf*etch;
   vec3 flm=lut(dot(nW,V),dnm,0.); flm=flm/(max(flm.r,max(flm.g,flm.b))+.04); flm=mix(vec3(dot(flm,vec3(.3,.5,.2))),flm,.62);
   vec3 R=reflect(-V,nW);
   vec3 c=rf*mix(vec3(1.),vec3(.78,.97,.92),bev*.7);
   c*=mix(vec3(1.),clamp(1.12-flm*.5,0.,1.2),uWake*.45);
   vec3 er=env(R); er=er/(1.+2.2*er);
   c+=flm*(er*(fr*1.0+.12)+moon*uWake*(.022+.07*pow(1.-nv,2.)+.05*etch));
   // its edges: the near arris, the far one seen through it, and the wall between
   vec3 gW=normalize(uX*gs.x+uY*gs.y+vec3(1e-4)); float tm=max(dot(gW,uL),0.);
   float dn_=px*px*2.+.00003, l1=.5*(exp(-(sd-va)*(sd-va)/dn_)+exp(-(sd+va)*(sd+va)/dn_)), l2=exp(-sd2*sd2/dn_);
   c+=vec3(.75,.9,1.)*uMoonI*((l1+.55*l2)*(.12+.9*tm*tm)+bev*bev*(.04+.45*tm*tm*tm));
   c=mix(c,vec3(.50,.84,.78)*(.04+.32*uMoonI*(.3+tm))+rf*.55,wall*.8);
   // still warm from its making
   c+=vec3(1.,.30,.04)*uHot*(bev*bev*1.2+l1*1.4+.05)+vec3(1.,.8,.5)*uHot*uHot*(l1+.4*l2);
   // in the glass, a skewed kaleidoscope of the pot and its crown: one twelve-pointed star to a pane
   if(uKal>.01){float s=1.05*W;vec2 g=fold6(km,s);float z=uPotR/(.13*s);
    vec2 d=(g-s*vec2(.335,.09))*z;
    vec3 kc=textureLod(uBl,uPot+d*uUmin/vp,log2(max(1.,kpx*z*uUmin*.5))).rgb; kc=max(kc-.045,0.)*1.2;
    float seam=min(g.y,abs(dot(g,vec2(-.5,.8660254)))), sl=exp(-seam*seam/(kpx*kpx*1.5+.00002));
    c+=(kc*.9*smoothstep(0.,.16,-sd)+flm*sl*.07)*uKal;}
   // sand, burning, on the lines that stay still
   {float wn=.17+.42*uThrow, P=exp(-fz*fz/(wn*wn))*(1.-.62*uThrow), ins=smoothstep(0.,.05,-sd)*(1.-.6*mat_);
    vec2 id=floor(gc); vec2 jit=vec2(h2(id),h2(id+17.3)); float hs=h2(id+5.7);
    float grainy=mix(.72,.35+.95*hs,clamp(1.3-gpx,0.,1.));
    float spark=step(.90,hs)*smoothstep(.42,.10,length(fract(gc)-.5-(jit-.5)*.5))*(.5+.5*sin(T*(1.5+3.*jit.x)+jit.y*40.))*clamp(1.5-gpx,0.,1.);
    vec3 hot=mix(vec3(1.,.22,.02),vec3(1.,.66,.24),clamp(.25+uEmber*hs*1.2,0.,1.))*(.30+1.25*uEmber);
    vec3 sandc=mix(vec3(.62,.67,.80)*.34*uMoonI,hot,clamp(uEmber*1.7,0.,1.));
    c=mix(c,c*.6,P*.5*ins);
    c+=sandc*(P*(grainy+1.6*spark)+uThrow*step(.86,hs)*(.5+1.5*spark))*ins;}
   c+=vec3(1.,.50,.12)*(1.-crumb)*crumb*3.2*step(0.,sdFo)+vec3(1.,.62,.22)*exp(-grow*grow/.004)*step(sdFo,0.)*.9*step(.01,fe);
   outG=vec4(c*cg,cg);}
 }
 // ---------------- feather
 if(mat_>.001){
  // the soft fringe of the trailing edge, the comb of the leading one
  float fl=(sgn<0.?.075:.24*(1.-.60*t))*W*smoothstep(0.,.3,prof), inF=clamp(sdv/max(fl,1e-3),0.,1.);
  float hb2=h1(floor(bid/3.)*2.3+uDim.w*5.), bfj=bf+.30*inF*(hb-.5);
  float hlen=(.22+.78*hb)*(.45+.55*ns(vec2(bp*.07,3.)+uDim.w*6.));
  float hair=smoothstep(.30,.08,abs(bfj))*smoothstep(hlen,hlen*.25,inF)*.62;
  float loose=smoothstep(.82,1.,uu)*(sgn<0.?.35:1.);
  float cv=sdv<0.?mix(1.,mix(.80,.50+.50*smoothstep(.42,.14,abs(bf)),seeB),loose):mix(pow(1.-inF,2.4)*.40,hair,seeB);
  cv*=smoothstep(pxv,-pxv,sdv-fl);
  // where barbs have let go of one another
  float grp=bp/41., hg=h1(floor(grp+.5)*3.1+uDim.w*13.+sgn), dB=abs(fract(grp+.5)-.5)*41.;
  float vee=5.5*pow(uu,2.4)*(.35+.65*hg)*step(hg,.30), part=sdv<0.?(1.-smoothstep(vee*.55,vee+1.2+bw,dB))*smoothstep(.25,.6,uu)*step(.3,vee):0.;
  cv*=1.-.42*part*uHero;
  // barbs leave the shaft at one angle all the way up: 32 degrees on the narrow vane, 44 on the broad
  float pile=nv0*uFlip>0.?1.:0.;
  float bj=fract(bp+.38*(ns(vec2(bp*.33,uu*5.)+uDim.w*8.)-.5))-.5, ridge=bj*2.*seeB*(1.-.55*pile), line=seeB*smoothstep(.30,.48,abs(bj))*(.10+.10*(1.-pile));
  float fur=ns(vec2(bp*.9,dot(m,bt)*38.)+uDim.w*2.)-.5;
  vec3 Nb=normalize(Nf+Cb*(ridge*.30+fur*.22*pile)+uX*(-.85*dx/W)*(nv0>0.?1.:-1.));
  // how much of what we see is barb, barbule, or the gap between (after Padron-Griffe et al. 2024)
  float tanp=dot(V,Cb)/max(nv,.08);
  float wb=clamp(.34+.30*abs(tanp),0.,1.), wt=(1.-wb)*.42*smoothstep(.05,.7,nv), wbb=1.-wb-wt;
  // pigment: white, a buff wash to the tip and the leading vane, a grey veil of freckles, one pearl
  float outer=sgn<0.?1.:0., under=nv0*uFlip>0.?0.:1.;
  // white; the leading vane gilded amber, deepest at its edge, with four darker brown bars; a little amber beside the shaft; a grey dusting at the tip
  float bu=mix(smoothstep(.45,.0,uu)*.42,.50+.50*smoothstep(.1,.95,uu),outer)*smoothstep(.05,.32,t)*(.85+.3*ns(vec2(bp*.25,uu*5.)+uDim.w*7.));
  float verm=smoothstep(.56,.74,.6*ns(vec2(bp*.42,uu*30.)+uDim.w*11.)+.4*ns(vec2(bp*1.6,uu*80.)+uDim.w*5.)+.20*t)*mix(smoothstep(.6,.1,uu)*.5,1.,outer);
  float bar=0.;
  for(int k=0;k<4;k++){float tb=.33+.15*float(k)+.020*sin(uu*5.+float(k)*2.1+uDim.w*20.)-.05*uu;bar+=exp(-pow((t-tb+.016*(hb-.5)+.010*(hb2-.5))/.034,2.));}
  bar*=mix(smoothstep(.5,.0,uu)*.35,1.,outer)*(.6+.4*smoothstep(.3,.6,ns(vec2(bp*.8,uu*9.)+uDim.w*3.)));
  float veil=smoothstep(.86,.98,t+.05*ns(vec2(dx*9.,m.y*5.)+uDim.w*5.));
  vec3 alb=mix(vec3(.97,.96,.94),vec3(.88,.58,.22),clamp(bu,0.,1.));
  alb=mix(alb,vec3(.40,.27,.16),clamp(bar*.62,0.,1.)); alb=mix(alb,vec3(.45,.44,.46),clamp(verm*.22+veil*.40,0.,1.));
  vec2 pc=vec2(dx*1.5,m.y-.80*H);
  float drop=smoothstep(.070,.032,length(pc-vec2(0.,.060))), pearl=smoothstep(.052,.028,length(pc+vec2(0.,.036)));
  alb=mix(alb,vec3(.10,.10,.10),drop*.92); alb=mix(alb,vec3(.97),pearl);
  alb=mix(alb,mix(vec3(.96,.95,.93),alb,.55),under);
  float fleck=max(verm*.5,bar*.8);
  // light: the moon is behind it more often than not, and a white feather lets it through
  float nl=dot(Nb,uL), same=max(nl,0.), thru=max(-nl,0.), fwd=pow(max(dot(-V,uL),0.),3.);
  vec3 Hh=normalize(uL+V); float th_=dot(Tb,Hh), fib=pow(max(0.,1.-th_*th_),24.);
  vec3 cb=alb*(amb+moon*(.85*same+.62*thru+.10))+moon*fib*.30*(same+.5*thru+.1);
  vec3 cbb=alb*(amb+moon*(.55*same+.95*thru*(.55+1.3*fwd)+.08));
  float velvet=pile;
  vec3 sheen=(amb+moon*(.35+.65*max(same,thru)))*(pow(1.-nv,2.0)*.60+.22*pow(max(dot(Nb,normalize(V+uUp*.6)),0.),6.))*velvet;
  vec3 kf=lut(nv,330.+70.*hb,1.);
  vec3 film_=kf*(env(reflect(-V,Nb))*2.+moon*.22*pow(1.-nv,2.));
  vec3 cf=(wb*cb+wbb*cbb*mix(1.,.80,velvet*seeB*abs(ridge)))*1.30+sheen+film_;
  cf*=(1.-line)*(.90+.20*ns(vec2(bid*.11,2.)+uDim.w*3.))*(1.+.05*fur*pile)*(.72+.28*smoothstep(.02,.14,abs(dx)/W));
  float seeBB=1.-smoothstep(.30,.80,bbw), bbf=abs(fract(bbp)-.5);
  cf*=1.+seeBB*(1.-pile)*(.16-.64*bbf)*(.4+.6*abs(bf)*2.);
  float opq=mix((1.-wt)*(.84+.16*bu),1.,max(fleck*.25,drop*.8))*(1.-.22*seeBB*(1.-pile)*smoothstep(.30,.48,bbf)*smoothstep(.25,.45,abs(bf)));
  vec3 c=cf*opq+bg*(1.-opq);
  // the shaft
  float rs=.034*(1.-.80*t)+.004, cs=smoothstep(pxv,-pxv,abs(dx)-rs)*step(t,.972)*smoothstep(0.,.01,t);
  float sx=dx/rs; vec3 Ns=normalize(Nf+uX*sx*.9);
  vec3 csh=mix(vec3(.93,.88,.74),vec3(.80,.74,.60),smoothstep(.0,.2,t))*(amb+moon*(.65*max(dot(Ns,uL),0.)+.40*max(-dot(Ns,uL),0.)+.14))+moon*pow(max(dot(Ns,Hh),0.),30.)*.4;
  c=mix(c,csh,cs); cv=max(cv,cs);
  {vec2 dq=vec2(dx,m.y-(.10*2.-1.)*H);float rr=length(dq*vec2(1.,.8)),aa=atan(dq.x,dq.y+.05);
   float tuft=smoothstep(.30,.75,.55*ns(vec2(aa*5.+uDim.w*9.,rr*5.))+.45*ns(dq*26.+uDim.w*4.))*smoothstep(.36*W,.05*W,rr)*smoothstep(.28,.08,t)*smoothstep(-.02,.03,t);
   vec3 dn=vec3(.94,.94,.96)*(amb+moon*(.5*same+.8*thru*(.6+fwd)+.12))*1.15; c=mix(c,dn,tuft*(1.-cv)*.9); cv=max(cv,tuft*.6);}
  // the last of the sand lies along the barbs, going out
  c+=vec3(1.,.5,.16)*uEmber*(1.-mat_)*exp(-bf*bf*30.)*seeB*.25;
  outF=vec4(c*cv,cv);
 }
 vec4 r=mix(outG,outF,mat_);
 r.rgb=min(r.rgb,vec3(1.6));
 o=r*uLit*(1.-occ);}`;

const feaVS=`#version 300 es
precision highp float;
layout(location=0) in vec4 aP; layout(location=1) in vec4 aY; layout(location=2) in vec4 aN; layout(location=3) in vec4 aQ; layout(location=4) in vec4 aE;
uniform mat4 uVP; uniform float T;
out vec2 vM; out vec3 vW,vY,vX,vN; out float vZ; flat out vec4 vF; flat out vec4 vG; flat out vec2 vH;
void main(){int q=gl_VertexID/6,c=gl_VertexID%6,i=q%4,j=q/4;
 vec2 o=vec2((c==1||c>3)?1.:0.,(c==2||c==3||c==5)?1.:0.);
 float u=(float(i)+o.x)/4.*2.-1., t=(float(j)+o.y)/12.*1.05-.03, tt=max(t,0.);
 float L=aP.w,W=abs(aY.w),side=aY.w<0.?-1.:1.,seed=aN.w,kind=floor(aQ.z+.5),k1=step(.5,kind),k2=step(1.5,kind);
 float ts=mix(mix(.70,.60,k1),.42,k2), rise=mix(.50,.30,k2);
 vec3 Y=normalize(aY.xyz),N=normalize(aN.xyz-Y*dot(aN.xyz,Y)),X=cross(Y,N);
 float fl=aE.w, cu=aQ.x+fl*(.10*sin(T*1.7+seed*40.)+.05*sin(T*4.3+seed*90.)), tw=aQ.y+fl*.14*sin(T*2.3+seed*60.);
 float a=cu*tt, sa=abs(cu)<1e-3?tt:sin(a)/cu, ca=abs(cu)<1e-3?0.:(1.-cos(a))/cu;
 vec3 Y2=Y*cos(a)+N*sin(a),N2=N*cos(a)-Y*sin(a);
 float b=tw*tt; vec3 X2=X*cos(b)+N2*sin(b),N3=N2*cos(b)-X*sin(b);
 float pr=pow(smoothstep(.015,rise,tt),.5)*sqrt(max(0.,1.-pow(max(0.,(tt-ts)/(1.-ts)),2.)));
 float hw=kind>3.5?1.15:(.20+.98*pr), xx=u*hw*W, cam=aE.z;
 vec3 P=aP.xyz+(Y*sa+N*ca)*L+Y*min(t,0.)*L+X2*(xx+side*.05*L*(1.-k2)*tt*tt)-N3*(cam*xx*xx/W);
 vec3 Nn=normalize(N3+X2*(2.*cam*xx/W));
 vec4 e=uVP*vec4(P,1.);
 vM=vec2(xx/W,t);vW=P;vY=Y2;vX=X2;vN=Nn;vZ=e.w;vF=vec4(seed,kind,side,aQ.w);vG=vec4(L/W,ts,rise,0.);vH=aE.xy;
 gl_Position=e;}`;
const feaFS=`#version 300 es
precision highp float;
in vec2 vM; in vec3 vW,vY,vX,vN; in float vZ; flat in vec4 vF; flat in vec4 vG; flat in vec2 vH;
uniform vec3 uEye,uL,uC,uUp,uGlowC,uAmb; uniform float uR,uMoonI,uSolid,uFocus,uAp,uGlow,uGain,T; uniform vec4 uBarP[4],uBarD[4];
out vec4 o;
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+vec2(1.,1.)),f.x),f.y);}
void main(){
 float seed=vF.x,kind=vF.y,side=vF.z,lit=vF.w,A=vG.x,ts=vG.y,rise=vG.z;
 vec3 V=normalize(uEye-vW),Ng=normalize(vN); float nv0=dot(Ng,V); vec3 Nf=nv0<0.?-Ng:Ng; float nv=abs(nv0),pile=nv0>0.?1.:0.;
 vec3 so_=uEye-uC,sd_=vW-uEye; vec3 sa=(so_+uUp*dot(so_,uUp)*2.6)/uR,sb=(sd_+uUp*dot(sd_,uUp)*2.6)/uR;
 float tc=clamp(-dot(sa,sb)/dot(sb,sb),0.,1.),occ=(1.-smoothstep(.90,1.10,length(sa+tc*sb)))*uSolid;
 float t=vM.y,x=vM.x*side,ax=abs(x),sg=x<0.?-1.:1.;
 float k1=step(.5,kind),k2=step(1.5,kind),k3=step(2.5,kind);
 float coc=uAp*abs(vZ-uFocus)/max(vZ,.05),soft=coc*(fwidth(vM.x)+1e-4);
 vec3 moon=vec3(.82,.90,1.08)*uMoonI;
 vec3 dl=uC-vW; float dg=length(dl)/uR; vec3 Lg=normalize(dl); float gI=uGlow/(1.+.5*dg*dg);
 float fwd=pow(max(dot(-V,uL),0.),3.);
 vec3 c=vec3(0.); float a=0.;
 if(kind>4.5){
  vec2 q=vec2(x,(t-.5)*2.); float rr=length(q), pw=fwidth(rr)+1e-4;
  a=smoothstep(1.,1.-2.*pw,rr);
  c=mix(vec3(.010,.007,.006),vec3(.085,.050,.030),smoothstep(.50,1.,rr))*(.4+uMoonI)+moon*(smoothstep(.20,.08,length(q-vec2(.30,.36)))*.9+smoothstep(.10,.03,length(q+vec2(.28,.30)))*.25)+uGlowC*gI*.05;
 }else if(kind>3.5){
  vec2 q=vec2(x*1.1,(t-.5)*2.); float rr=length(q),an=atan(q.x,q.y);
  float f=.6*ns(vec2(an*5.+seed*9.,rr*4.+seed))+.4*ns(q*14.+seed*5.);
  a=smoothstep(1.,.15,rr+.5*(f-.5))*(.25+.55*f);
  c=vec3(.95,.95,.97)*(uAmb+moon*(.45+.6*fwd)+uGlowC*gI*.7);
 }else{
  float wN=mix(mix(.34,.52,k1),.72,k2),wB=mix(mix(.82,.78,k1),.74,k2);
  float prof=pow(smoothstep(.015,rise,t),.5)*sqrt(max(0.,1.-pow(max(0.,(t-ts)/(1.-ts)),2.)));
  float ew=(sg<0.?wN:wB)*prof,sdv=ax-ew,pxv=fwidth(sdv)+1e-4+soft,uu=clamp(ax/max(ew,1e-3),0.,1.);
  float al=sg<0.?mix(.62,.85,k2):mix(.97,.90,k2),Nbb=mix(mix(130.,110.,k1),mix(64.,46.,k3),k2);
  float bp0=(t-ax/(A*al))*Nbb,bw=fwidth(bp0),seeB=(1.-smoothstep(.35,.9,bw))/(1.+coc*coc*.4);
  float grp=bp0/37.,hg=h1(floor(grp+.5)*3.1+seed*13.+sg),dB=(fract(grp+.5)-.5)*37.;
  float vee=2.2*pow(uu,2.6)*(.4+4.*hg)*step(hg,.14)*(1.-k2)*step(sdv,0.);
  float bp=bp0+sign(dB)*vee*.7*exp(-abs(dB)/5.);
  float gap=(1.-smoothstep(vee*.45,vee+.9,abs(dB)))*smoothstep(.60,.92,uu)*step(.25,vee)*clamp((vee+1.)/(bw*1.5+1e-3),0.,1.);
  float bid=floor(bp),bf=fract(bp)-.5,hb=h1(bid*1.37+seed*7.);
  float fl=mix(sg<0.?.07:.20*(1.-.5*t),.22,k2)*smoothstep(0.,.3,prof),inF=clamp(sdv/max(fl,1e-3),0.,1.);
  float n0=ns(vec2(bp*.07,3.)+seed*6.),hlen=(.22+.78*hb)*(.45+.55*n0);
  float hair=smoothstep(.30,.08,abs(bf+.30*inF*(hb-.5)))*smoothstep(hlen,hlen*.25,inF)*.62;
  float loose=smoothstep(.82,1.,uu)*(sg<0.?.35:1.);
  float cv=sdv<0.?mix(1.,mix(.80,.50+.50*smoothstep(.42,.14,abs(bf)),seeB),loose):mix(pow(1.-inF,2.4)*.40,hair,seeB);
  cv*=smoothstep(pxv,-pxv,sdv-fl)*(1.-.50*gap);
  vec3 Tb=normalize(vY+vX*(sg*side*al)),Cb=normalize(cross(Nf,Tb));
  float n1=ns(vec2(bp*.33,uu*5.)+seed*8.);
  float bj=fract(bp+.38*(n1-.5))-.5,ridge=bj*2.*seeB*(1.-.55*pile),line=seeB*smoothstep(.30,.48,abs(bj))*(.10+.10*(1.-pile));
  vec3 Nb=normalize(Nf+Cb*ridge*.30);
  float outer=sg<0.?1.:0.,bar=0.;
  float buF=mix(smoothstep(.45,.0,uu)*.42,.50+.50*smoothstep(.1,.95,uu),outer)*smoothstep(.05,.32,t)*(.70+.6*n1);
  for(int k=0;k<4;k++){float tb=.33+.15*float(k)+.020*sin(uu*5.+float(k)*2.1+seed*20.)-.05*uu;bar+=exp(-pow((t-tb+.020*(hb-.5))/.034,2.));}
  bar*=mix(smoothstep(.5,.0,uu)*.35,1.,outer)*(.55+.45*n0)*(1.-k2);
  float buC=smoothstep(.0,.25,t)*(.78+.3*n1);
  float bu=clamp(mix(mix(buF,buC,k2),.10*smoothstep(.5,.1,t),k3),0.,1.);
  float veil=mix(smoothstep(.86,.98,t+.05*(n1-.5)),smoothstep(.25,.85,t+.35*(n0-.5))*1.25,k2)*(1.-k3);
  vec2 pc=vec2(x,(t-.80)*A);
  float spk=step(.55,h1(seed*57.))*k2*(1.-k3); float drop=smoothstep(.13,.07,length(pc-vec2(0.,.11)))*spk+smoothstep(.12,.05,length(pc))*k3*step(.55,h1(seed*91.))*step(.25,vH.y);
  float pearl=smoothstep(.11,.06,length(pc+vec2(0.,.07)))*spk;
  vec3 alb=mix(vec3(.97,.96,.94),vec3(.82,.50,.19),bu);
  alb=mix(alb,vec3(.36,.24,.15),clamp(bar*.80,0.,1.)); alb=mix(alb,vec3(.47,.46,.48),clamp(veil*.42,0.,1.));
  alb=mix(alb,vec3(.10),drop*.9); alb=mix(alb,vec3(.97),pearl);
  alb=mix(alb,mix(vec3(.96,.95,.93),alb,.5),1.-pile);
  /* ---- how a feather takes light (1 Jan 2027; after Padron-Griffe et al. 2024, "A Surface-based Appearance Model for Pennaceous Feathers").
     A vane is not a sheet: it is barbs, each carrying two rows of finer barbules, with gaps between. Three things follow, and all three are here:
     soft body light (the pith inside each barb scatters: so the key wraps round instead of cutting off); separate glints from the barbs and from the two rows of barbules,
     weighted by which of them can be seen from where we are; and light straight through the gaps, most when we look square-on, closing as the feather turns edge-on. */
  float nl=dot(Nb,uL),same=clamp((nl+.32)/1.32,0.,1.),thru=clamp((-nl+.08)/1.08,0.,1.);
  float ng=dot(Nb,Lg),gs=clamp((ng+.35)/1.35,0.,1.),gt=max(-ng,0.);
  /* shadow: under its neighbour, under the coverts, deep at the root where the feathers lie on one another, across its own width on the side away from the light, and close to the iron it rests on */
  float lat=dot(vX,uL),over=mix(.66,1.,smoothstep(-.8,.6,vM.x*sign(lat+1e-5)*min(abs(lat)*2.5,1.)));
  float barSh=1.;for(int i=0;i<4;i++){if(uBarP[i].w<=0.)continue;vec3 bv=vW-uBarP[i].xyz,bd_=uBarD[i].xyz;float al_=dot(bv,bd_),dd_=length(bv-bd_*al_);barSh*=mix(1.,.38+.62*smoothstep(uBarP[i].w*.8,uBarP[i].w*3.4,dd_),step(abs(al_),uBarD[i].w));}
  float ao=(1.-vH.x*(1.-outer)*smoothstep(.40,1.,uu))*mix(1.,.25+.75*smoothstep(0.,.42,t),vH.y)*over*mix(1.,.50+.50*smoothstep(.02,.42,t),.75)*barSh;
  /* the sky is a dome: more of it reaches what faces up */
  vec3 sky=uAmb*mix(.40,1.25,.5+.5*Nb.y);
  float graze=1.-nv,wbb=smoothstep(.15,.85,graze),wt=(.07+.24*loose)*nv*nv*(1.-.5*k2)*step(sdv,0.);
  vec3 Tp=normalize(Tb+Cb),Td=normalize(Tb-Cb); float wd=clamp(.5+.9*dot(V,Cb),0.,1.);
  vec3 Hh=normalize(uL+V),Hg=normalize(Lg+V);
  float fB=pow(max(0.,1.-pow(dot(Tb,Hh),2.)),28.),fP=pow(max(0.,1.-pow(dot(Tp,Hh),2.)),9.),fD=pow(max(0.,1.-pow(dot(Td,Hh),2.)),9.),fG=pow(max(0.,1.-pow(dot(Tb,Hg),2.)),14.);
  vec3 warm=alb*vec3(1.,.93,.82);
  vec3 cb=alb*(sky+moon*(.64*same+.03)+uGlowC*gI*(.85*gs+.04))*ao;
  vec3 ct=warm*(moon*thru*(.30+1.1*fwd)+uGlowC*gI*gt*1.1)*ao*mix(ao,1.,.4);
  vec3 spec=moon*(fB*.24*(1.-.7*wbb)+(fP*(1.-wd)+fD*wd)*.17*(.35+.65*wbb))*(same+.35*thru+.04)*ao+uGlowC*gI*fG*.22*ao;
  vec3 sheen=(sky*1.2+moon*(.25+.60*max(same,thru))+uGlowC*gI*.4)*pow(graze,2.2)*.42*pile*ao*vec3(.92,.96,1.05);
  vec3 irid=(.5+.5*cos(6.2832*(vec3(0.,.33,.67)+nv*1.3+hb*.35)))*moon*.05*pow(1.-nv,3.);
  c=cb+ct+spec+sheen+irid;
  /* the moon straight through the lattice, when it is behind the feather */
  c+=moon*wt*pow(max(dot(-V,uL),0.),8.)*1.6;
  cv*=1.-wt;
  c*=(1.-line)*(.92+.16*h1(bid*.7+seed*3.))*(.74+.26*smoothstep(.02,.14,ax));
  a=cv*mix(.86+.14*bu,1.,max(clamp(bar*.3,0.,1.),drop));
  float rs=(.034*(1.-.80*t)+.006)*mix(1.,.6,k2)*smoothstep(-.035,.0,t),cs=smoothstep(pxv,-pxv,ax-rs)*step(t,.975)*mix(1.,.55,k2);
  vec3 Ns=normalize(Nf+vX*(vM.x/rs)*.9);
  vec3 csh=mix(vec3(.95,.92,.82),vec3(.90,.84,.70),smoothstep(.0,.2,t))*(uAmb+moon*(.65*max(dot(Ns,uL),0.)+.40*max(-dot(Ns,uL),0.)+.12)+uGlowC*gI*.5*abs(dot(Ns,Lg)))*mix(1.,ao,.6)+moon*pow(max(dot(Ns,Hh),0.),30.)*.4;
  c=mix(c,csh,cs); a=max(a,cs);
 }
 a*=lit*(1.-occ);
 o=vec4(c*uGain*a,a);}`;
// his words, three lines at a time, on still arcs in the dark under the crown, in Laurie's scanned letters. Nothing moves: the word being sung is only a little lighter,
// and every letter turns, too slowly to catch, from one scan of itself into another. Drawn after the lens and the grain, so nothing softens them
const wordVS=`#version 300 es
precision highp float; layout(location=0)in vec4 A;layout(location=1)in vec2 B; uniform vec2 vp,mid; uniform float T,rad,em,half_,lit,here; out vec2 q_; out float l_; flat out vec3 g_;
float e_(float x){x=clamp(x,0.,1.);return x*x*x*(x*(x*6.-15.)+10.);}
void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1),b=(k-.5)*1.5;float ph=(A.x-half_)*em/rad,r=rad-(b.y+.18)*em;
 vec2 c=vec2(sin(ph),-cos(ph)),t=vec2(cos(ph),sin(ph)),p=mid+c*r+t*b.x*em;gl_Position=vec4(p*min(vp.x,vp.y)*2./vp,0.,1.);q_=k;
 float h=fract(sin(A.z*12.9898+A.y*7.13)*43758.5453),u=T/(7.+5.*h)+h*9.,n=floor(u);g_=vec3(A.y*4.+mod(n,4.),A.y*4.+mod(n+1.,4.),e_((u-n-.35)/.65));
 l_=lit*(.52+.17*e_((T-B.x+.5)/1.)*(1.-e_((T-B.y-.3)/2.2))+.05*e_((T-B.x)/1.5));}`;
const wordFS=`#version 300 es
precision highp float; uniform sampler2D abc; in vec2 q_; in float l_; flat in vec3 g_; out vec4 o;
float at(float g){vec2 c=vec2(mod(g,12.),floor(g/12.)),q=clamp(vec2(q_.x,1.-q_.y),.008,.992);return texture(abc,(c+q)/vec2(12.,9.)).r;}
void main(){float d=mix(at(g_.x),at(g_.y),g_.z),w=max(fwidth(d)*.75,.012);float a=smoothstep(.485-w,.485+w,d)*l_;o=vec4(vec3(.93,.95,1.)*a,a);}`;
const postFS=`#version 300 es
precision highp float; uniform sampler2D tex,glow; uniform float bloom,ca,grain,vig,time,rays,fade,kspin; uniform vec3 bird; uniform float mat_[5]; uniform vec2 ear; uniform highp sampler2D feath; uniform float tw,tmag,tmut,tcr,tseed,tpulse,tlit,tcuts,tk,tcrown,tpot,tplain,tnose,tdust,tkp,tsong; uniform vec3 towl[2]; uniform sampler2D noseT; uniform int tn; uniform vec3 mir[3]; uniform vec2 tmid,tmoon,teye; uniform vec2 src; in vec2 uv; out vec4 o;
// colour from nanometres, by Vessel's feather.js: owl, pigeon and peacock, looked up by angle c and thickness s
vec3 plume(float c,float s,float b){return textureLod(feath,vec2((clamp(c,0.,1.)*31.+.5)/32.,(b*24.+clamp((s-.80)/.34,0.,1.)*23.+.5)/192.),0.).rgb;}
vec3 film(float c,float s){return max(mix(plume(c,s,bird.x),plume(c,s,bird.y),bird.z),0.);}
float h1(float n){return fract(sin(n*127.1)*43758.55);}
vec2 toUv(vec2 q){vec2 sz=vec2(textureSize(tex,0)),asp=sz/min(sz.x,sz.y);float cs=cos(kspin),sn=sin(kspin);vec2 u=.5+(mat2(cs,sn,-sn,cs)*q)/asp;return 1.-abs(1.-mod(u,2.));}
vec3 lit(vec2 u){vec3 k=texture(tex,u).rgb,g=texture(glow,u).rgb*bloom*.8;g=g/(1.+g);return 1.-(1.-k)*(1.-g*.8);}
float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
vec3 oil(float nm,float c){vec3 q=12.56637*1.33*nm*c/vec3(645.,532.,452.);return .5-.5*cos(q);}      // Vessel's soap skin: light off its front and back, half a wave apart
// what the picture is made of, one after another: gasoline, fire, plasma, sand (dust and glass are made elsewhere). q runs inside the mirrors, so it is all mirrored too
vec3 matter(vec3 c,vec2 q){float l=dot(c,vec3(.3,.5,.2));
 if(mat_[0]>.003){vec2 z=q*2.2+vec2(time*.035,-time*.025);float run=ns(z+1.9*vec2(ns(z*1.4+time*.04),ns(z*1.4+7.-time*.035)));vec3 O=oil(240.+900.*run+110.*l,.92);O=mix(vec3(dot(O,vec3(.3,.5,.2))),O,.62);float wet=.5+.5*ns(q*5.+run*3.);   // petrol on wet tarmac: colour only where light already falls
  c=mix(c,c*(.42+.85*O)+O*O*(.012+.2*sqrt(l)*l+.10*l)*wet,mat_[0]);}
 if(mat_[1]>.003){float h=0.;vec2 z=q;for(int i=0;i<7;i++){float fi=float(i);z.y-=.028;z.x+=.022*(ns(vec2(z.x*7.,z.y*6.-time*1.1)+fi)-.5);vec3 g=texture(glow,toUv(z)).rgb;h+=dot(g,vec3(.35,.4,.25))*(1.-fi/7.5);}
  float lick=ns(vec2(q.x*9.+2.*ns(q*4.-time*.4),q.y*4.5-time*1.2));h*=.30*bloom*(.12+1.5*lick*lick);h+=l*.5*lick;vec3 F=vec3(1.-exp(-h*2.6),1.-exp(-h*h*2.4),1.-exp(-h*h*h*2.2));c=mix(c,c*vec3(.85,.42,.26)+F*vec3(1.,.74,.6)*.72,mat_[1]);}
 if(mat_[2]>.003){vec2 z=q*3.+vec2(0.,time*.05);vec2 w=vec2(ns(z+time*.07),ns(z+9.-time*.06));float a=1.-abs(2.*ns(z*1.3+2.4*w)-1.),b=1.-abs(2.*ns(z*2.9+3.1*w.yx+4.)-1.);float body=dot(texture(glow,toUv(q)).rgb,vec3(.33))*.5+l;
  float f=pow(a,16.)*.9+pow(b,22.)*.5;vec3 P=mix(vec3(.55,.22,1.),vec3(.25,.85,1.),w.x)*1.1;c=mix(c,c*vec3(.55,.45,.9)+P*f*(.08+1.5*body)+P*body*body*.25+vec3(1.)*f*f*body*.6,mat_[2]);}
 if(mat_[4]>.003){float fall=time*.05;vec2 z=q*vec2(150.,150.);z.y+=floor(6.*h2(vec2(floor(z.x),3.)))+fall*(20.+50.*h2(vec2(floor(z.x),1.)));vec2 id=floor(z),f=fract(z)-.5;float r1=h2(id),r2=h2(id+17.);
  vec3 s=lit(toUv(q+(vec2(r1,r2)-.5)*.035));float sl=dot(s,vec3(.3,.5,.2));float grainy=smoothstep(.55,.15,length(f+(vec2(r2,r1)-.5)*.35))*(.55+.9*r1);
  vec3 S=mix(vec3(.62,.44,.28),vec3(1.,.86,.62),r2)*(sl*1.5+.012)*grainy;S+=step(.985,r1)*sl*vec3(1.,.95,.85)*1.2*(.5+.5*sin(time*2.+r2*40.));S=mix(S,s*grainy*1.4,.3);c=mix(c,S,mat_[4]);}
 return c;}
// THE TUNNEL. Three true mirrors down the walls of a tube, our eye at one end and the living scene at the other. Every ray is walked from mirror to mirror until it gets there.
// tw how near the mirrors stand, tmag how much of the scene is gathered into the mouth, tcr how far the glass is out of true, tmut how far the picture is flowing between two shapes
/* ---- what is left of the ice: its three cracks, as hairlines in the air, then as the three edges of the first triangle of mirrors, then as motes (see iceSeamU) */
uniform vec4 isA[3],isK[3],isD[3]; uniform vec2 isC; uniform float isOn;
float isH(vec2 v){return fract(sin(dot(v,vec2(41.3,289.1)))*43758.5453);}
vec3 iceSeam(vec3 c,vec2 p){if(isOn<.5)return c;ivec2 ts=textureSize(tex,0);float px=1./float(min(ts.x,ts.y));vec3 add=vec3(0.);
 for(int i=0;i<3;i++){float br=isK[i].x;if(br<.003)continue;vec2 A=isA[i].xy,ab=isA[i].zw-A;float L=length(ab);if(L<1e-4)continue;vec2 td=ab/L,n=vec2(-td.y,td.x),ap=p-A;float t=dot(ap,td)/L,e=dot(ap,n);
  if(abs(e)>.10||t<-.08||t>1.08)continue;
  float sd=isK[i].z,sA=(t*2.-1.)*isK[i].w,wob=.004*sin(sA*23.+sd*9.)+.002*sin(sA*61.+sd*4.)+.005*(isH(vec2(floor(sA*7.+sd),sd))-.5);float el=e-wob*isK[i].y;
  float wd=1.1*px+.00035,ends=smoothstep(-px/L,px/L,t)*(1.-smoothstep(1.-px/L,1.+px/L,t)),NN=56.,cell=floor(clamp(t,0.,.9999)*NN),dis=isD[i].x;
  float alive=dis<=0.?1.:step(dis,isH(vec2(cell,sd+7.)));
  vec3 F=film(.40+.5*abs(sin(t*5.+sd)),.86+.20*t);F/=max(F.r,max(F.g,F.b))+.03;vec3 col=mix(vec3(.70,.85,1.),F,isD[i].z);
  add+=col*br*exp(-el*el/(wd*wd))*ends*alive;
  if(dis>0.)for(int j=-3;j<=3;j++){float cj=cell+float(j);if(cj<0.||cj>=NN)continue;float r=isH(vec2(cj,sd+7.));if(r>dis)continue;float age=(dis-r)*isD[i].w;if(age>2.6)continue;
   vec2 pm=A+ab*((cj+.5)/NN),dc=normalize(isC-pm+1e-5);float h=isH(vec2(cj,sd+3.));pm+=dc*(.010*age+.005*age*age)+n*(h-.5)*.030*min(age,1.6)+td*(isH(vec2(cj,sd+5.))-.5)*.020*min(age,1.6);
   float dd=length(p-pm),rs=1.5*px+.0006*age;add+=col*br*exp(-dd*dd/(rs*rs))*exp(-age*1.25)*.75;}}
 float l=max(c.r,max(c.g,c.b));return c+add*(1.-.85*smoothstep(.40,.85,l));}
// ---- THE TRUE KALEIDOSCOPE, lifted from Vessel. What lies in the cell at the far end of the tube (blades.js, 25 Dec 2026). Nothing here is a picture of anything.
// A few thin curved blades hang in oil on black. Each is a real film: dark until light, eye and blade agree on an angle, then one deep colour.
// "feather" cuts fine ribs into them, each rib tilted a hair differently, so light runs along it like light on a wing.
// "clear" empties them to glass: only edges, glints and the bending of what is behind. "strap" lets straight lines join star to star.
// Focus is true: a blade nearer or further than the focus has a wider edge and no ribs.
uniform vec4 kBa[9],kBb[9],kBc[9],kRod[3],kTri[3],kStar,kDial,kLook,kLamp,kAir,kView,kGem,kWave,kDeep,kLens;uniform int kN;
float hush(float a,float b,float x){return smoothstep(a,b,x);}
vec3 richV(vec3 c,float k){float y=dot(c,vec3(.3,.55,.15));c=max(vec3(0.),mix(vec3(y),c,k));c.g+=.26*max(0.,c.b-c.g);c.r+=.05*max(0.,c.b-c.r);return c;}      /* a screen's own blue is harsher than any feather's: let a little green in */
vec3 gH;            /* half way between the lamp and the eye */
vec2 gB;            /* how far this piece of clear glass moves what is behind it */
vec2 gW;float gWl;  /* the waves passing here: how they lean the blades, how much light they carry */
vec2 kPush;float kPx;
// one blade: its light, and how much of what is behind it is hidden
vec4 blade(vec2 p,int i){gB=vec2(0.);vec4 A=kBa[i],B=kBb[i],C=kBc[i];if(A.w<.02||C.w<.004)return vec4(0.);
 float cs=cos(A.z),sn=sin(A.z);vec2 q=p-A.xy;q=vec2(cs*q.x+sn*q.y,-sn*q.x+cs*q.y);if(abs(q.x)>A.w*1.6)return vec4(0.);
 float u=q.x/A.w,bend=B.y;q.y-=bend*(q.x*q.x)/A.w;float wd=B.x*A.w,uu=clamp(u,-1.2,1.2),hw=wd*(1.-uu*uu)*(1.+.42*uu),g=sqrt(1.+pow(2.*(bend-B.x*.6)*u,2.)),dd=(abs(q.y)-hw)/g;
 float off=abs(B.z-kLook.z),blur=off*kLook.w+kLens.z*abs(u+.2)*.008+kPx*1.1;      /* (not Vessel's: in the close-ups a vane leans away along its length, so the focus is a band across it and its ends go soft, as under a real macro lens) */
 if(dd>blur){float sw=(dd-blur)/(.05+.16*A.w);return vec4(0.,0.,0.,.62*exp(-sw*sw*2.)*min(1.,C.w)*(1.-.8*kDial.y));}float cov=smoothstep(blur,-blur,dd),vv=clamp(q.y/max(hw,.02),-1.,1.),side=vv<0.?-1.:1.,av=abs(vv);
 // ribs: fine, slanted back from the middle line, never outlined. Every rib has its own small tilt and its own strength
 float fe=kDial.x,sl=C.z,k=C.y/A.w,s=(q.x-abs(q.y)*sl+.035*A.w*sin(q.x*3.1/A.w+float(i)*2.)*av)*k,fw=(kPx+blur*.7)*k*sqrt(1.+sl*sl),see=(1.-hush(.22,.70,fw))*fe,f=fract(s)-.5,id=floor(s),h=h1(id*3.17+float(i)*17.3+side*5.);
 float s2=s*7.+av*2.,fw2=fw*7.,see2=(1.-hush(.22,.70,fw2))*fe,f2=fract(s2)-.5,h_=h1(floor(s2)*1.91+float(i)*7.);
 {vec2 b=vec2(uu*uu*uu*.5,side*av*av*av)*wd*cov*(.12+.75*kDial.y)*min(1.,C.w);gB=-vec2(cs*b.x-sn*b.y,sn*b.x+cs*b.y);}
 vec2 rd=vec2(1.,-side*sl)/sqrt(1.+sl*sl);
 vec2 t=vec2(u*.40,vv*(.62-.25*fe)),t0=t;t+=rd*(f*.85*see+(h-.5)*.22*see+f2*.55*see2+(h_-.5)*.20*see2);
 t=vec2(cs*t.x-sn*t.y,sn*t.x+cs*t.y)+vec2(cos(B.w),sin(B.w))*.38+gW;vec3 n=normalize(vec3(t,1.));
 float c=max(0.,dot(n,gH)),lobe=exp((c-1.)/kLamp.w),c0=n.z,ow=ns(q*2.1/A.w+vec2(time*.021+float(i)*3.1,-time*.017))-.5,th=C.x+kLook.x+.050*(vv*vv-.4)+(.035+.05*kLens.z)*u+.10*ow+(h-.5)*.012*see;float cn=av*9.+ow*2.4+u*u*2.,cf=1.-hush(.2,.6,(kPx+blur)*9./max(hw,.03)),grain=mix(1.,.62+.55*pow(.5+.5*cos(cn*6.2832),2.),cf*(1.-.7*fe));
 vec3 F=richV(film(mix(c0,c,.5),th),1.45);float cl=kDial.y;
 float dark=mix(1.,mix(.16+.34*kLens.z,1.,hush(.50,.24+.2*kLens.z,abs(f)))*mix(1.,mix(.45,1.,hush(.5,.2,abs(f2))),see2),see);      /* (the kLens.z terms are not Vessel's: brought this near, the dark between two barbs is a thin line, not half the barb) */
 
 vec3 L=F*(kAir.x+kLamp.z*lobe*mix(1.,.65+.7*h,see))*dark*grain*(1.+gWl);
 // the back light: thin places glow at the rim, as a petal does
 L+=richV(film(.72,th+.05),1.5)*kAir.y*pow(av,3.)*(1.-.6*fe)*(.4+.6*u*u);
 L*=1.-.93*cl;
 // the edge: a hair of light where it faces the lamp, spread thinner when it is out of focus
 float e0=.0065+kPx*.8,ew=e0+blur*.8,ex=(dd+ew*.9)/ew,ed=exp(-ex*ex)*e0/ew;vec2 en=vec2(-2.*(bend-B.x*side)*u*side,side);en=normalize(vec2(cs*en.x-sn*en.y,sn*en.x+cs*en.y));float fc=max(0.,dot(en,kLamp.xy));
 L+=mix(vec3(1.),F*1.6,.55)*ed*(.018+3.4*fc*fc*fc*fc*clamp(.55+1.6*ow,.1,1.5))*(1.+gWl)*(.55+.9*cl);
 // glass: a second, inner line, and one hard glint
 t0=vec2(cs*t0.x-sn*t0.y,sn*t0.x+cs*t0.y)+vec2(cos(B.w),sin(B.w))*.38+gW;float gli=pow(max(0.,dot(normalize(vec3(t0*1.6,1.)),gH)),420.);L+=vec3(1.,.97,.92)*gli*(1.2+5.*cl)*(1.-.7*fe)*e0/ew*kAir.z;
 float a=cov*mix(.93,.20+.55*exp(-ex*ex*.12),cl);return vec4(L*cov*C.w,a*min(1.,C.w));}
// a rod of clear glass bent into a ring: it is only seen by what it does to the light behind it
vec4 rod(vec2 p,out vec2 push){push=vec2(0.);vec4 s=vec4(0.);for(int i=0;i<3;i++){vec4 R=kRod[i];if(R.w<.004)continue;vec2 d=p-R.xy;float r=length(d),w=.075+.03*float(i),x=(r-R.z)/w;if(abs(x)>1.)continue;vec2 e=d/max(r,.001);float z=sqrt(1.-x*x);push-=e*x*(1.-z)*w*3.4*R.w;
  vec3 n=normalize(vec3(e*x,z+.02));float g=pow(max(0.,dot(n,gH)),260.)*3.2+pow(max(0.,dot(n,normalize(vec3(-kLamp.xy*.8,.8)))),90.)*.25;s.rgb+=(vec3(1.,.98,.95)*g*(.35+.65*pow(.5+.5*dot(e,kLamp.xy),2.))+film(z,1.)*pow(1.-z,3.)*.35)*R.w;s.a=max(s.a,R.w*.62*pow(abs(x),5.));}return s;}
// star joined to star (Hankin's way: through the points where the triangle's own inner circle touches its mirrors, so every line runs straight on through every mirror).
// kTri: each corner, half its angle, and how far along the sides the inner circle touches
float strap(vec2 p,float t,out vec2 nn){float best=9.;nn=vec2(1.,0.);for(int i=0;i<3;i++){vec4 K=kTri[i];vec2 r=p-K.xy,b=normalize(-K.xy);float D=K.w,a=K.z;vec2 q=vec2(dot(r,b),b.x*r.y-b.y*r.x);float sg=q.y<0.?-1.:1.;q.y=abs(q.y);vec2 T=D*vec2(cos(a),sin(a)),V=vec2(D*sin(t)/sin(a+t),0.),e=V-T;float m=clamp(dot(q-T,e)/dot(e,e),0.,1.);vec2 g=q-T-e*m;float d=length(g);if(d<best){best=d;vec2 g_=g/max(d,1e-4);g_.y*=sg;nn=vec2(b.x*g_.x-b.y*g_.y,b.y*g_.x+b.x*g_.y);}}return best;}
// the whole cell, as one ray finds it. P0: where the ray lands, in a triangle whose inner circle is 1 across the half; d: the way it came; n: how many mirrors it met; px: one pixel, there.
// kView: the close-up (blades.js has none of its own: this is the MACRO of scene.js, a part of the cell made to fill it). Every mirror still joins true, because the cell is only ever asked what lies at one place in it.
vec4 cell(vec2 P0,vec2 d,float n,float px){vec2 p=kView.xy+(P0-kView.xy)*kView.z,P=p,rs=p-kStar.xy;float rho=length(rs);kPx=px*kView.z*(1.+kLens.y*n);
 vec3 Lp=normalize(vec3(kLamp.xy*.95,1.));gH=normalize(Lp+normalize(vec3(-d*kView.w,1.)));      /* in a true tube every copy has its own half way angle: here it does */
 {float e=(rho-kWave.x)/max(kWave.y,.05),e2=e+1.7,k=exp(-e*e),k2=exp(-e2*e2*.7);gW=rs/max(rho,.05)*kWave.z*(k-.6*k2)*1.2;gWl=max(kWave.w*(k-.75*k2),-.85);}
 vec2 push;vec4 rd=rod(p,push);p+=push;
 vec3 c=vec3(0.);float a=1.;for(int i=0;i<kN;i++){vec4 b=blade(p,i);c+=a*b.rgb;a*=1.-b.a;p+=gB;if(a<.02)break;}
 // far behind: almost nothing, a breath of colour under the ground
 if(kAir.w>.001){float fb=ns(p*.55+vec2(time*.013,-time*.009)),f2=ns(p*1.3+fb*2.+vec2(-time*.01,time*.016));c+=a*richV(film(.8,.96+.10*fb),1.2)*kAir.w*pow(f2,3.)*(1.+gWl);}
 if(kDial.z>.004){float tt=kLook.y;vec2 nn;float d_=strap(P,tt,nn),h=kStar.w,s=max(h*.16,kPx*.8),ed=exp(-pow((d_-h)/s,2.)),li=pow(max(dot(nn,kLamp.xy),0.),3.),lj=pow(max(dot(nn,-kLamp.xy),0.),3.);float I=ed*(.012+1.5*li*li+.12*lj)*min(1.,h*.16/(kPx*.8));vec3 F=richV(film(.6+.4*li,1.+kLook.x),1.2);float in_=smoothstep(h,h-s,d_);c*=1.-kDial.z*.55*in_;a*=1.-kDial.z*.45*in_;c+=(mix(F*1.4,vec3(1.,.95,.86),li*.35)*I*.85*(.45+1.1*ns(P*2.3+time*.03))+F*in_*.035)*kDial.z*(1.+1.5*max(0.,gWl));}
 c=c*(1.-rd.a)+rd.rgb;a*=1.-rd.a;
 // the heart: where the mirrors meet, light gathers
 {float r2=rho/.42;c+=richV(film(.95,1.02+kLook.x),1.1)*kDial.w*(exp(-r2*r2)*.55+.10/(1.+r2*r2*.8));}
 kPush=(p-P)/kView.z;return vec4(clamp(c,0.,48.),a);}
// each mirror breaks into four, and each of those into four (glass.js): the picture is doubled about the middle of the triangle and handed back to the same three mirrors. An even triangle always can; in the others nothing tears either, because a mirror never does
vec2 kfold(vec2 v){for(int j=0;j<8;j++){bool ok=true;for(int i=0;i<3;i++){float e=dot(mir[i].xy,v)-tw*mir[i].z;if(e>0.){v-=2.*e*mir[i].xy;ok=false;}}if(ok)break;}return v;}
// the diamond (tube.js): a flat table, eight facets, sixteen more. Which one is in front of this pixel is simply the lowest. The ray is bent as it goes in and bent as it leaves
vec2 gemd(vec2 p,float px,out float gq){float z=0.,z2=1e3;vec2 g=vec2(0.);for(int i=0;i<24;i++){bool in8=i<8;float an=(in8?float(i)*.7853982:float(i)*.3926991+.1963495)+kGem.w,s=(in8?1.:1.75)*kGem.y,t=in8?kGem.x:kGem.x*1.38;vec2 e=vec2(cos(an),sin(an));float q=-s*(dot(p,e)-t);if(q<z){z2=z;z=q;g=e*s;}else z2=min(z2,q);}
 float gap=(z2-z)/max(kGem.y,.001);gq=1.-smoothstep(0.,.007+px,gap);if(dot(g,g)<1e-6)return p;
 vec3 rd=normalize(vec3(p,1.)),n=normalize(vec3(g,1.));vec3 q=refract(rd,vec3(0.,0.,-1.),1./2.417);q=refract(q,-n,2.417);if(dot(q,q)<.01)q=normalize(vec3(-rd.xy,rd.z));return q.xy/max(q.z,.25);}
uniform vec2 ecM,ecS; uniform vec4 ecK,ecD,ecA,ecJ,ecR,ecG,ecG2,ecL,ecU; uniform vec3 ecP; uniform sampler2D ecB,ecF;
float ecH(vec2 v){return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453);}
float ecN(vec2 v){vec2 i=floor(v),f=fract(v);f=f*f*(3.-2.*f);return mix(mix(ecH(i),ecH(i+vec2(1.,0.)),f.x),mix(ecH(i+vec2(0.,1.)),ecH(i+vec2(1.,1.)),f.x),f.y);}
/* the oxide film on the iron: what it reflects at this angle and this thickness (nm), looked up from the computed table; returned for the screen */
vec3 ecFm(float ct,float d){vec3 r=texture(ecF,vec2(clamp(ct,.02,.98),(clamp(d,0.,141.)/3.+.5)/48.)).rgb;return pow(r,vec3(.909));}
/* ===== the pot moon: its own small renderer, in named passes =====
   pmPhase    how it arrives and leaves: it does not travel. It is there on the moon, and a terminator crosses it, as a moon waxes and wanes
   pmBody     the pot's base as the scan holds it (boosted harmonics, travelling eye), trimmed to a true circle and laid on a globe
   pmSurface  turned iron: an anisotropic GGX lobe along the turning rings, Fresnel for iron, the oxide film's computed colour in the highlight
   pmLight    a lunar law for the face (flat to the limb, as the full moon is), a fill so it is never dead, and the backlit limb
   pmAir      the real moon recoloured, the world dimmed, and a corona made of the pot's own outer dust drawn outward, falling off as the sun's does
   pmDust     when the film's eye blinks and the body goes, its stuff is thrown out as fine dust: each mote has its own start, bearing, speed and drag, so it scrubs
   pmHaze     the air round the moon thickens for those seconds: single scattering, forward-peaked (Henyey-Greenstein); the dust sits in it
   pmBlink    nothing is added to make an eye: the moon's own bright oval is the eye and the pot is its pupil. Once, the oval's light closes to a slit over
              the pupil and opens again (its own outline is the lid; the light sinks to the night air's level, so no hole is cut; the meeting edges carry light).
              Half a bar later the film's own lids pass over the whole picture, and when they open the pupil has gone. */
float pmLidM(vec2 q,float A){float ox=clamp(q.x/ecK.z,-1.,1.),cx=sqrt(1.-ox*ox),H=ecK.w*cx*1.22+.06;return smoothstep(-.17,.17,A*H-abs(q.y+.14*(1.-A)*cx));}
float pmHG(float dR,float g){return (1.-g*g)/pow(1.+g*g-2.*g*cos(min(.28*dR,3.1)),1.5);}
float pmPhase(vec2 q,float pin,float pout,float sw){float xn=q.x/max(sqrt(max(1.-q.y*q.y,0.)),.02);   /* the sine of the longitude: the terminator is a meridian, as on any moon */
 return smoothstep(-sw,sw,pin-xn)*(1.-smoothstep(-sw,sw,pout-xn));}
vec3 pmBody(vec2 q,float rr,float blur){float bl=mix(1.,asin(min(rr,.999))/(1.5708*max(rr,1e-3)),ecG2.x);
 vec4 b=textureLod(ecB,.5+q*bl*ecR.y,.15+blur*3.6);return b.rgb/max(b.a,.3);}
float pmSurface(vec3 n,vec2 q,out float hv){
 vec3 t=normalize(vec3(-q.y,q.x,0.)+vec3(1e-4,0.,0.)),bt=cross(n,t),l=normalize(vec3(ecL.xy*sqrt(max(1.-ecL.z*ecL.z,0.)),ecL.z)),h=normalize(l+vec3(0.,0.,1.));
 float nh=max(dot(n,h),1e-3),th=dot(t,h)/ecS.x,bh=dot(bt,h)/ecS.y,D=1./(3.1416*ecS.x*ecS.y*pow(th*th+bh*bh+nh*nh,2.));
 hv=clamp(h.z,0.,1.);return min(D*max(dot(n,l),0.)*(.56+.44*pow(1.-hv,5.)),6.);}
vec3 eclipse(vec3 c,vec2 p,vec2 uv){
 if(ecK.y<.5)return c;
 /* ecJ is the inverse of the sky lens at the moon: q is the true sky, east and north, in radii of the body, which sits on the moon's middle and stays there */
 vec2 w=p-ecM,q=vec2(dot(w,ecJ.xy),dot(w,ecJ.zw));
 float d=length(q),filt=ecD.x,seen=ecD.y,tot=ecD.z,cov=ecD.w,pres=ecA.x,blur=ecA.y;
 float loz=1.-smoothstep(.62,1.5,length(vec2(q.x/ecK.z,q.y/ecK.w)));
 /* pmAir: the world under it a little darker and cooler, most at the edges of the frame, least on the pot: what light is left gathers on the crown */
 float pool=smoothstep(ecP.z*1.1,ecP.z*1.1+1.0,length(p-ecP.xy));
 c*=1.-tot*(.10+.24*pool);c=mix(c,c*vec3(.85,.93,1.08),tot*.6);
 /* pmAir: the moon warms and dims toward copper before anything is seen on it, and its own light (never the haze) sinks as the phase comes on */
 float lm=dot(c,vec3(.2126,.7152,.0722)),br=smoothstep(.13,.42,lm);
 c=mix(c,vec3(1.,.67,.43)*min(lm,.78+.14*lm),loz*filt*.50*br);
 float lg=(1.-smoothstep(.90,.995,ecA.w))*(1.-smoothstep(1.1,1.75,length(vec2(q.x/ecK.z,q.y/ecK.w)))),lm2=mix(1.,pmLidM(q,ecA.w),lg);
 {float l2=dot(c,vec3(.2126,.7152,.0722)),K=max(.80*cov*loz,.86*(1.-lm2)),fl=.14;c*=(min(l2,fl)+max(l2-fl,0.)*(1.-K))/max(l2,1e-4);}
 float rr=min(d,1.),occ=(1.-smoothstep(1.-mix(.05,.16,blur),1.+mix(.035,.10,blur),d))*pmPhase(q/max(d,1.),ecK.x,ecR.w,mix(.24,.40,blur))*pres*seen*lm2;
 if(occ>.001){
  float mu=sqrt(max(1.-rr*rr,0.));vec3 n=vec3(q/max(d,1.)*rr,max(mu,.04)),bc=pmBody(q/max(d,1.)*rr,rr,blur);
  float det=dot(bc,vec3(.30,.55,.15));
  /* how thick the oxide is, in nm: thickest in a ring where the flame sat, thinner at the middle and the edge, never even */
  float dn=ecN(q*2.3+4.)*.62+ecN(q*5.3+9.)*.38,th=clamp(16.+70.*(.75*exp(-pow((rr-.5)/.38,2.))+.55*(dn-.35))+8.*det,2.,138.);
  vec3 gw=texture(glow,uv).rgb*bloom;
  /* pmBody graded for the night: the scan's own colour kept, what shines in it let through */
  vec3 alb=mix(vec3(1.),ecFm(.88,th)/.72,ecG2.y),body=bc*alb;float hl=smoothstep(ecG.z,ecG.w,det);
  vec3 face=max(body*vec3(.66,.78,1.)*ecG.x+mix(vec3(det),body,1.35)*hl*hl*vec3(.88,.95,1.06)*ecG.y,0.);
  /* pmSurface: the light of the crown below, caught along the turning rings; the marks in the scan break it */
  float hv,sp=pmSurface(n,q,hv);face+=sp*ecL.w*(.35+1.1*det)*ecFm(hv,th)*vec3(.80,.90,1.08);face*=1.+.7*ecU.x;
  /* pmLight: flat to the limb like the full moon, a soft fall only at the very edge, and the glow of the frame as fill */
  face=face*mix(1.,smoothstep(0.,ecG2.z,mu),.75)+gw*vec3(.030,.034,.042);
  /* pmLight: the limb, moonlight from behind grazing the edge, strongest where the moon's wings lie. At grazing angles the film is pale, as it is */
  float rim=pow(rr,mix(11.,5.,blur)),ct=clamp(.05+.85*(1.-rr)+.03*d,.03,.6),wing=.45+.55*abs(q.x)/max(d,1e-3);
  vec3 wrap=(c*.30+gw*.22)*ecFm(ct,th)*1.25*rim*wing*1.25*(1.+2.4*ecU.x);
  c=mix(c,face+wrap,occ);}
 /* pmAir: the corona. Its light is the pot's own: the outermost dust of the picture, taken at this bearing, drawn out along the radius and softened.
    Its fall with distance is the sun's corona's (Baumbach: r^-17 + r^-7 + r^-2.5 in brightness), gathered toward the equator as streamers are at a quiet sun */
 {float cor=ecU.w*seen*(1.+2.2*ecU.x);if(cor>.002&&d<4.){float rq=max(d,1.),a=atan(q.y,q.x),e=.50+.50*pow(abs(cos(a-.22)),1.5),s1=ecN(vec2(cos(a),sin(a))*1.6+3.);
  float I=(2.565*pow(rq,-17.)+1.425*pow(rq,-7.)+.0532*pow(rq,-2.5)*6.*e*(.55+.45*s1))/4.04;
  vec3 du=textureLod(ecB,.5+q/max(d,1e-3)*ecR.y*(.97-.22*min(rq-1.,1.2)),3.2).rgb;du=mix(vec3(dot(du,vec3(.3,.55,.15))),du,1.6);
  c+=I*cor*(1.-occ)*smoothstep(.93,1.04,d)*lm2*ecA.x*(du*vec3(.85,.95,1.15)*1.7+vec3(.06,.07,.09))*ecG2.w;}}
 /* pmBlink: the meeting edges carry light */
 if(lg>.002){float ox=clamp(q.x/ecK.z,-1.,1.);c+=4.*lm2*(1.-lm2)*lg*seen*loz*(1.-ox*ox)*(.22+.8*ecU.x)*vec3(1.,.82,.62)*.30;}
 /* pmHaze */
 if(ecU.z>.002&&d<6.){float sh=.78+.22*ecN(vec2(atan(q.y,q.x)*5.,1.7+d*.3));c+=ecU.z*seen*(1.-.85*occ)*min(pmHG(d,.72),7.)*.012*sh*(1.+.8*ecU.x)*vec3(1.,.93,.82);}
 /* pmDust: thrown from where the body was, outward, slowing under drag (v0/k)(1-exp(-k t)), drifting; each is lit from behind, so brightest near the moon */
 if(ecU.y>0.&&ecU.y<4.2&&d<3.8){float ag=ecU.y,fade=smoothstep(0.,.10,ag)*(1.-smoothstep(2.4,4.1,ag)),acc=0.;
  for(int i=0;i<22;i++){float fi=float(i);vec3 h=fract(sin(vec3(fi*12.9898,fi*78.233,fi*37.719)+2.3)*43758.5453);
   float a0=h.x*6.2832,r0=.25+.7*sqrt(h.y),v0=.7+1.9*h.z,tr=v0*(1.-exp(-2.4*ag))/2.4;
   vec2 p0=vec2((h.x*2.-1.)*1.7,-.14),pm=p0+normalize(vec2(p0.x*.6+(h.z-.5)*.6,(h.y<.5?1.:-1.)*(.5+.6*h.y)))*tr+.05*ag*vec2(sin(fi+ag*.9),cos(fi*1.7+ag*.7)),dv=q-pm;
   float sz=.020+.032*h.x;acc+=exp(-dot(dv,dv)/(sz*sz))*pmHG(length(pm),.7)*(.45+.55*h.y);}
  c+=acc*fade*seen*.045*(1.+.6*ecU.x)*vec3(1.,.92,.80);}
 /* one soft slow glint where the terminator reaches the far limb, and one where it first leaves the near limb */
 {float f=ecA.z;if(f>.002){vec2 v=q-vec2(1.01,0.);float dd=dot(v,v);c+=f*seen*(exp(-dd*24.)*.9+.18/(1.+dd*20.))*vec3(1.,.95,.86);}}
 if(ecR.z>.5){c+=vec3(1.,0.,0.)*(1.-smoothstep(0.,.03,abs(d-1.)));c+=vec3(0.,1.,0.)*(1.-smoothstep(0.,.03,abs(length(vec2(q.x/ecK.z,q.y/ecK.w))-1.)));c+=vec3(0.,.6,1.)*(1.-smoothstep(0.,.06,min(abs(q.x),abs(q.y))))*(1.-smoothstep(.3,.4,d));}
 return c;}
// a broken mirror: four straight breaks make up to eleven flat shards, each a hair out of true, so the far copies come apart first and the middle stays whole
vec3 shard(vec2 q,float s){float id=0.,e=9.;for(int j=0;j<6;j++){float f=float(j);if(f>=tcuts)break;float an=6.2832*h1(s+f*1.7);vec2 n=vec2(cos(an),sin(an));float d=dot(q,n)-(h1(s+f*2.9+5.)-.5)*1.5;float in_=clamp(tcuts-f,0.,1.);id+=d>0.?exp2(f)*in_:0.;e=min(e,abs(d)+(1.-in_)*.5);}return vec3(h1(id*3.17+s)-.5,h1(id*5.71+s+2.)-.5,e);}
vec3 rich(vec3 c,float k){float y=dot(c,vec3(.3,.55,.15));c=max(vec3(0.),mix(vec3(y),c,k));c.g+=.2*max(0.,c.b-c.g);return c;}
vec3 tunnel(vec2 p,vec2 sz){vec2 asp=sz/min(sz.x,sz.y),a=teye,d=p;float gln=0.;if(kGem.y>.001)d=gemd(p,1./min(sz.x,sz.y),gln);float z=0.,n=0.,seam=9.;vec3 amp=vec3(1.),wall=vec3(0.),H0=normalize(vec3(tmoon*1.1,-.75));bool got=false;
 float px=1./min(sz.x,sz.y);
 for(int b=0;b<tn;b++){float t=1e4;int hi=0;for(int i=0;i<3;i++){float k=dot(mir[i].xy,d);if(k>1e-5){float u=(tw*mir[i].z-dot(mir[i].xy,a))/k;if(u<t){t=u;hi=i;}}}
  t=max(t,0.);if(1.-z<=t){a+=d*(1.-z);got=true;break;}
  a+=d*t;z+=t;n++;vec2 N=mir[hi].xy,T=vec2(-N.y,N.x);float along=dot(a,T)/tw,dep=log(max(z,.02));
  // the wall itself: a wing of real film. Its colour is looked up from the angle half way between the moon and this one ray, so no two copies are the same colour
  vec3 r3=normalize(vec3(d,.42)),n3=vec3(-N,0.);float rib=(along*7.+dep*9.)*1.6,fw=fwidth(rib),see=1.-smoothstep(.3,.9,fw),st=(fract(rib)-.5)*see,h=h1(floor(rib)+float(hi)*31.);
  n3=normalize(n3+vec3(T*(st*.20+(h-.5)*.10*see),.22*sin(dep*3.+along*2.)));vec3 hv=normalize(H0-r3);float c=clamp(abs(dot(n3,hv)),0.,1.),th=.86+.11*sin(along*1.7+dep*2.3+time*.13)+.05*ns(vec2(along*3.,dep*4.)+tseed)+.02*(h-.5)*see;
  vec3 F=rich(film(c,th),1.45);float graze=pow(1.-min(1.,abs(dot(r3,vec3(N,0.)))),3.);
  float ring=dep*2.1+tpulse*5.2,pul=exp(-pow(ring*1.5,2.));                                                   // each drum sends a ring of light up the tube toward us
  float e=9.;for(int i=0;i<3;i++)if(i!=hi)e=min(e,tw*mir[i].z-dot(mir[i].xy,a));
  wall+=amp*F*smoothstep(.03,.35,e/tw)*smoothstep(.04,.35,z)*(.012+.06*graze+.10*exp((c-1.)/.07)+pul*.34*tlit)*(n<1.5?.13:.6);
  if(n<7.5){vec2 gq=vec2(along*1.15+dep*.0,dep*1.9+time*.05);float row=floor(gq.y+.5);vec2 nd=vec2(floor(gq.x+.5*mod(row,2.)+.5)-.5*mod(row,2.),row),dv=(gq-nd)*vec2(1.,.8);float hh=h1(nd.x*7.3+nd.y*3.1+float(hi)*17.),dd=length(dv);
   // the lights of the dome, hung where its struts would meet, all the way down the tube: each its own colour, each answering the drums in turn
   vec3 hue=.55+.45*cos(6.2832*(hh*.5+tseed*.085+time*.012)+vec3(0.,2.1,4.2));float on=.35+.35*sin(time*(.3+.6*hh)+hh*40.)+1.5*exp(-pow(fract(hh*3.+nd.y*.13)*1.4-tpulse*.8,2.)*14.)*tlit;
   wall+=amp*hue*(exp(-dd*dd*260.)*1.9+exp(-dd*7.)*.16)*max(on,.08)*smoothstep(.05,.3,z)*smoothstep(.02,.2,e/tw);}
  float wd=.0022+px*(1.+z);wall+=amp*F*exp(-e*e/(wd*wd))*(n<1.5?.10:.30)*(.35+tlit)*smoothstep(.12,.5,z)*smoothstep(.3,1.2,length(a-teye)/tw);   // two mirrors meet: a hair of light
  if(tcr>.0008){vec3 k=shard(vec2(along*1.1,dep*1.6),tseed*7.3+float(hi)*3.7);float g=.006+fwidth(k.z)*.8;wall+=amp*F*exp(-k.z*k.z/(g*g))*min(1.,tcr*9.)*(n<1.5?.03:.11)*smoothstep(.12,.5,z);d+=(T*k.x+N*k.y*.6)*tcr*length(d);}
  d-=2.*max(dot(N,d),0.)*N;{float cc=abs(dot(N,d))/sqrt(1.+dot(d,d));amp*=mix(vec3(.945,.957,.950),vec3(1.),pow(max(0.,1.-cc),5.));}if(tcr>.0008||tmut>.01)a-=N*max(dot(a,N)-tw*mir[hi].z,0.);}
 if(!got){a+=d*(1.-z);amp*=.35;}
 float cutN=0.,opD=1.;if(kDeep.x>.001){for(int j=0;j<2;j++){float A_=kDeep.x-float(j);if(A_<=0.)break;float op=clamp(A_*1.7-length(p)*.55,0.,1.);op=op*op*(3.-2.*op);if(op<=.001)break;vec2 h=kfold(kDeep.yz-2.*(a-kDeep.yz));if(op>.999){a=h;continue;}float se=9.;for(int i=0;i<3;i++)se=min(se,tw*mir[i].z-dot(mir[i].xy,h));float ed=(1.-op)*tw*1.03;if(se>ed)a=h;float edD=1.-smoothstep(0.,.055*tw,abs(se-ed));opD=1.-op;cutN=edD*opD;break;}}
 vec4 B=vec4(0.,0.,0.,1.);kPush=vec2(0.);if(kDial.x+kDial.y+kDial.w>.004)B=cell(a/tw,d,n,px/tw);
 vec2 q=(a+kPush*tw-teye*.46)*tmag;if(tmut>.004){vec2 w=q*3.1+time*.12;q+=tmut*(vec2(ns(w+tseed),ns(w+9.+tseed))-.5)*.34;}          // between two shapes the picture is not cut, it grows across
 vec2 u=.5+(q+tmid)/asp;u=1.-abs(1.-mod(u,2.));float lod=max(0.,log2(max(1.,tmag*.55)))+min(.5,n*.03);
 vec3 k=textureLod(tex,u,lod).rgb;if(kLens.x>.01&&n>.5){float co=kLens.x*min(n,12.)*.0017,W=.6,ld=lod+.8;vec3 S_=k*k*.6;for(int i=0;i<8;i++){float fi=float(i)+.5,ra=sqrt(fi/8.),an_=fi*2.39996;vec2 uv2=u+vec2(cos(an_),sin(an_))*ra*co/asp;vec3 t_=textureLod(tex,uv2,ld).rgb,q_=t_*t_;float w=1.35*(1.+min(3.,4.*max(q_.r,max(q_.g,q_.b))));S_+=q_*w;W+=w;}k=mix(k,sqrt(S_/W),smoothstep(.5,3.5,n));}
 vec3 gl=texture(glow,u).rgb*bloom*.8;gl=gl/(1.+gl);k=1.-(1.-k)*(1.-gl*.8);
 vec3 r3=normalize(vec3(d,.42)),hv=normalize(H0-r3);vec3 F=film(clamp(abs(hv.z),0.,1.),.93+.05*sin(n*1.7+tseed));F/=max(F.r,max(F.g,F.b))+.03;float o_=min(1.,n*.16);      // and each further copy has gone a little further into the feather's colour
 {vec3 d3=normalize(vec3(d,1.)),lp=normalize(vec3(kLamp.xy*.7,-1.)),hv2=normalize(lp-d3);float ck=max(0.,-hv2.z),own=.42+1.25*exp((ck-1.)/.05);vec3 f0=film(1.,1.)+.06,f1=film(mix(d3.z,ck,.5),1.)+.06;k*=mix(vec3(1.),.45+.95*F,o_*.62*(1.-kLens.w));k*=mix(1.,own,kLens.w*o_);k*=mix(vec3(1.),clamp(f1/f0,.35,2.2),.42*o_*step(.01,kLens.w));}k*=1.+1.6*tdust;k=k/(1.+.3*tdust*k);k=matter(k,q+tmid)*amp;{vec3 lin=k*k*B.a+B.rgb*amp+film(.45+.5*opD,1.)*1.8*cutN*amp;vec3 v_=sqrt(lin);float hi=max(v_.r,max(v_.g,v_.b)),bw=clamp(max(B.r,max(B.g,B.b))*6.+cutN,0.,1.);if(hi>.75)v_=mix(v_,v_*(.75+.36*log(1.+(hi-.75)/.36))/hi,bw);k=v_;}if(gln>.001){float hu=fract(atan(p.y,p.x)*1.273+time*.01);k+=gln*.05*(.5+.5*cos(6.2832*(hu+vec3(0.,.33,.67))));}
 wall=wall/(1.+.8*wall);return k+wall*(1.-.6*k);}
// the dust, hung at one depth of the tube. Two dusts are threaded down it, turn and turn about. One is Bombadil's: yellow and bright blue, and it bobs on the beat.
// The other is Ursula's: the violet of deep water, turning the other way, and it does not hurry. Both give their own light
vec4 dustAt(vec2 p,vec2 asp,float fn){float s=tk*pow(1.62,fn),odd=mod(abs(fn),2.);vec2 o=fn*vec2(.05*sin(fn*.9-time*1.1),.04*cos(fn*.75-time*.83)+odd*.014*abs(sin((tsong-.725)*3.836)));
 float an=fn*.6+time*.06*(odd>.5?1.:-1.),cs=cos(an),sn=sin(an);vec2 r=mat2(cs,-sn,sn,cs)*(p-tmid-o)*s,u=.5+(r+tmid)/asp;if(abs(u.x-.5)>.49||abs(u.y-.5)>.49)return vec4(0.);
 vec3 d=textureLod(tex,u,max(0.,log2(s))+(fn<0.?1.2:0.)).rgb,g=texture(glow,u).rgb*bloom*.6;d+=g/(1.+g);float l=max(d.r,max(d.g,d.b)),R=min(max(tpot,.02),.30),e=length(r)/R;
 vec3 tint=odd>.5?vec3(1.15,1.,.55)+vec3(-.4,0.,.65)*smoothstep(.3,.7,fract(fn*.37+u.x*2.+u.y)):vec3(.72,.55,1.25);
 float a=smoothstep(.025,.15,l)*(1.-smoothstep(1.3,2.3,e))*pow(.86,abs(fn))*(fn<0.?.5:1.)*tdust;d=d*mix(vec3(1.),tint,.65)*3.3;return vec4(d/(1.+.5*d),a);}
uniform vec4 kfl,ksrc; uniform vec3 kgate;
float kh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float klum(vec3 v){return dot(v,vec3(.3,.55,.15));}
vec3 kodak(vec3 c,vec2 uv,vec2 p,vec2 asp){ if(kfl.x<.004)return c;
 /* halation: orange hard against the highlight, red further out, and none of it inside the highlight itself */
 if(kgate.x>.5){vec3 hal=vec3(0.);for(int i=0;i<8;i++){float a=float(i)*.7854+.39;vec2 o=vec2(cos(a),sin(a))/asp;vec3 s1=texture(tex,uv+o*.0060).rgb,s2=texture(tex,uv+o.yx*vec2(-1.,1.)*.0135).rgb;
   hal+=vec3(1.,.44,.10)*max(max(s1.r,max(s1.g,s1.b))-.66,0.)+vec3(1.,.11,.03)*max(max(s2.r,max(s2.g,s2.b))-.66,0.)*.75;}
  float own=max(c.r,max(c.g,c.b));c+=hal*.30*kfl.z*(1.-.8*smoothstep(.5,.9,own));}
 /* how bright the moon and the blaze are, read from the picture's own bloom: a moon behind a feather, or out of frame, throws nothing */
 vec2 ms=ksrc.xy,bs=ksrc.zw;float inm=smoothstep(-.16,.0,min(min(ms.x,1.-ms.x),min(ms.y,1.-ms.y)));
 float M=clamp((klum(texture(glow,clamp(ms,.002,.998)).rgb)-kfl.w)*1.3,0.,1.5)*inm*kgate.y,Braw=klum(texture(glow,clamp(bs,.002,.998)).rgb);for(int i=0;i<4;i++){float a=float(i)*1.5708+.6;Braw=max(Braw,klum(texture(glow,clamp(bs+vec2(cos(a),sin(a))*.085/asp,.002,.998)).rgb));}float B=clamp((Braw-kgate.z)*1.1,0.,1.5);
 vec2 dm=(uv-ms)*asp,db=(uv-bs)*asp;float vm=M*(.9/(1.+dot(dm,dm)*6.)+.045),vb=B*(.85/(1.+dot(db,db)*8.)+.035);
 /* veiling glare: old glass lifts the dark round a light, warmly */
 c+=(vec3(.84,.90,1.)*vm+vec3(1.,.80,.56)*vb)*.11*kfl.x*(1.-.6*min(c,1.));
 /* ghosts: the iris, imaged by pairs of surfaces, on the line through the middle of the frame */
 if(M>.01){vec2 s=(ms-.5)*asp;for(int i=0;i<5;i++){float k=i==0?.36:i==1?.70:i==2?1.10:i==3?1.52:-.38,rad=i==0?.030:i==1?.092:i==2?.044:i==3?.155:.018,am=i==0?.9:i==1?.5:i==2?.8:i==3?.34:1.;
   float d=length(p+s*k)/rad,disc=(1.-smoothstep(.66,1.,d))*(.74+.26*smoothstep(.4,.85,d));vec3 tint=(i==1||i==3)?vec3(1.,.60,.24):vec3(.44,.40,1.);c+=tint*disc*M*am*.105*kfl.x*kfl.x;}}
 {vec3 fg=texture(glow,vec2(.5)-(uv-.5)*1.32).rgb;c+=max(fg-.45,0.)*vec3(.46,.42,.95)*.045*kfl.x*smoothstep(.75,.45,max(abs(uv.x-.5),abs(uv.y-.5))*1.32);}
 /* dust on the front glass: seen only where the glare lights it */
 {vec2 gq=p*8.+vec2(3.7,1.9),id=floor(gq),f=fract(gq)-.5;float hs=kh(id);if(hs>.70){vec2 o=(vec2(kh(id+3.1),kh(id+7.7))-.5)*.62;float d=length(f-o)/(.045+.11*kh(id+1.3)),ring=(1.-smoothstep(.72,1.,d))*(.3+.7*smoothstep(.35,.95,d));
   c+=vec3(1.,.9,.74)*ring*(vm+vb)*.050*kfl.x;}}
 return c;}
void main(){vec2 d=uv-.5; vec2 off=d*dot(d,d)*ca*0.09;
 vec3 c=vec3(texture(tex,uv+off).r,texture(tex,uv).g,texture(tex,uv-off).b);
 vec3 g=vec3(texture(glow,uv+off).r,texture(glow,uv).g,texture(glow,uv-off).b);
 {vec3 gg=g*bloom*0.8; gg=gg/(1.+gg);  c=1.-(1.-c)*(1.-gg*.8);}
 vec2 sz=vec2(textureSize(tex,0)),asp=sz/min(sz.x,sz.y),p=(uv-.5)*asp;
 if(tw>1.5){vec2 q=1./sz;vec3 a=texture(tex,uv+vec2(q.x,0.)).rgb,b=texture(tex,uv-vec2(q.x,0.)).rgb,e=texture(tex,uv+vec2(0.,q.y)).rgb,f=texture(tex,uv-vec2(0.,q.y)).rgb,m=texture(tex,uv).rgb;c+=clamp((m*4.-a-b-e-f)*.22,-.10,.10);c=max(c,0.);}   /* the last thing a lens does: a little bite on the edges */ float ks=cos(kspin),kn=sin(kspin);vec2 at=mat2(ks,-kn,kn,ks)*p;if(tw>=1.5)c=iceSeam(c,p);
 if(tw<1.5&&tplain>.5){ /* three bare beats in the middle of the drums: no mirrors, no light but the moon's. A pan. An eye. A clown's nose */
  vec2 r=(p-tmid)*tkp,u=.5+(r+tmid)/asp;c=texture(tex,u).rgb;vec3 gg=texture(glow,u).rgb*bloom*.8;gg=gg/(1.+gg);c=1.-(1.-c)*(1.-gg*.8);
  if(tnose>.5){float Rn=tpot/tkp*1.14;vec2 q=(p-tmid)/Rn;float qq=dot(q,q),aa=fwidth(qq)*1.2;
   vec4 nb=texture(noseT,vec2(.5+q.x*.475,.5-q.y*.475));if(nb.a>.003){vec2 nxy=nb.rg*2.-1.;vec3 n=normalize(vec3(nxy,sqrt(max(0.,1.-dot(nxy,nxy))))),L=normalize(vec3((tmoon-tmid)*1.4,.55)),rf=reflect(vec3(0.,0.,-1.),n);float dif=max(0.,dot(n,L)),rim=1.-n.z,wrap=max(0.,dot(n,L)*.6+.4);
    vec3 k=vec3(.80,.010,.014)*(.05+.66*wrap*wrap*wrap)+vec3(1.,.13,.04)*.26*pow(rim,2.2)*(.35+.65*dif)+(.03+.6*pow(rim,5.))*vec3(.10,.16,.34);
    vec3 h=normalize(L+vec3(-.10,.12,.4)),t_=normalize(cross(vec3(0.,1.,0.),h)),b_=cross(h,t_);vec2 w_=vec2(dot(n,t_),dot(n,b_)),a_=abs(w_)-vec2(.17,.20);
    k+=(1.-smoothstep(-.03,.02,max(a_.x,a_.y)))*smoothstep(.012,.028,min(abs(w_.x),abs(w_.y)))*step(0.,dot(n,h))*vec3(1.5,1.6,1.9)*(.35+.9*nb.b);
    k+=pow(max(0.,dot(rf,L)),60.)*vec3(.9,.95,1.)*.5;k*=1.-.32*smoothstep(-.2,-.95,n.y);
    c*=1.-.5*(1.-smoothstep(1.,1.5,length(q-vec2(.1,-.16))));c=mix(c,k,nb.a);}}}
 if(tw<1.5&&tplain>.5)for(int i=0;i<2;i++){ /* the owl of iron: inside each of its eyes, where the iron leaves a gap, the mirrors go on turning */
  if(towl[i].z<.001)continue;vec2 pd=tmid+(towl[i].xy-tmid)/tkp;float rd=towl[i].z/tkp,dd=length(p-pd)/rd;if(dd<1.){vec3 kk=tunnel((p-pd)/rd*.40,sz);float l=max(c.r,max(c.g,c.b));c=mix(c,kk*1.15,(1.-smoothstep(.80,.98,dd))*(1.-smoothstep(.07,.30,l))*.92);}}
 else if(tw<1.5){c=tunnel(p-tmid,sz);c=iceSeam(c,p);
  // and the crown itself, untouched by any mirror, hanging in the mouth of the tube while the walls repeat it
  if(tcrown>.002){vec2 r=(p-tmid)*tk,u=.5+(r+tmid)/asp;float R=min(max(tpot,.02),.30),e=length(vec2(r.x,r.y*(r.y>0.?.8:1.25)))/R;vec3 dc=textureLod(tex,u,max(0.,log2(tk)-.35)).rgb,gg=texture(glow,u).rgb*bloom*.7;gg=gg/(1.+gg);dc=1.-(1.-dc)*(1.-gg*.7);
   float m=(1.-smoothstep(1.15,2.2,e))*smoothstep(.5,.30,abs(u.x-.5))*smoothstep(.5,.38,abs(u.y-.5)),l=max(dc.r,max(dc.g,dc.b)),al=m*smoothstep(.10,.32,l)*tcrown;c*=1.-tcrown*.55*(1.-smoothstep(.35,2.3,e));if(tdust>.01)for(float fn=5.;fn>.5;fn-=1.){vec4 dd=dustAt(p,asp,fn);c=c*(1.-dd.a)+dd.rgb*dd.a;}
   c=c*(1.-al)+dc*1.08*al;
   if(tdust>.01)for(float fn=-1.;fn>-2.5;fn-=1.){vec4 dd=dustAt(p,asp,fn);c=c*(1.-dd.a)+dd.rgb*dd.a;}}}else c=matter(c,at);
 vec3 sk=vec3(0); for(int i=-7;i<=7;i++){sk+=texture(glow,uv+vec2(float(i)*0.024,0.)).rgb*(1.-abs(float(i))/8.);} c+=sk*vec3(0.3,0.5,1.0)*0.012*bloom;
 if(rays>0.01){vec2 p=uv, st=(src-uv)/28.; vec3 acc=vec3(0); float w=1.; for(int i=0;i<28;i++){p+=st; acc+=texture(glow,p).rgb*w; w*=0.93;}
  vec2 q=uv-src; float fan=0.6+0.4*sin(atan(q.y,q.x)*14.+time*1.7)*sin(atan(q.y,q.x)*5.-time);
  c+=acc*rays*0.06*fan*vec3(1.,0.9,0.78);}
 c=kodak(c,uv,p,asp);
 c=eclipse(c,p,uv);
 c=mix(c,.72+.28*(1.-exp(-(c-.72)/.28)),step(.72,c));   // a shoulder: the brightest things approach white and do not slam into it
 c*=1.-vig*smoothstep(0.2,0.75,length(d)); c*=fade;
 // film: grain with a size, a new frame of it 24 times a second, heaviest in the greys, a little of it in colour
 float fr=floor(time*24.);vec2 gp=gl_FragCoord.xy*(min(sz.x,sz.y)>900.?.55:.8)+vec2(fr*37.17,fr*91.7);mat2 gr=mat2(.8,.6,-.6,.8);
 vec3 gn=vec3(ns(gp),ns(gp+41.3),ns(gp+83.1))*.6+vec3(ns(gr*gp*2.1),ns(gr*gp*2.1+13.),ns(gr*gp*2.1+29.))*.4-.5;gn=mix(vec3(gn.g),gn,.35);
 float gl2=dot(c,vec3(.3,.5,.2));c+=gn*grain*(.10+.62*sqrt(max(gl2,0.))*(1.-.55*gl2));
 o=vec4(c,1);}`;
// the small moon that visits the rim
const fxVS=`#version 300 es
in vec2 p; in vec2 q; in vec4 c; uniform vec2 vp; out vec2 vq; out vec4 vc;
void main(){vq=q;vc=c;gl_Position=vec4(p.x*2./vp.x,-p.y*2./vp.y,0,1);}`;
const fxFS=`#version 300 es
precision highp float; in vec2 vq; in vec4 vc; out vec4 o; void main(){float a=exp(-dot(vq,vq)*3.)*vc.a; o=vec4(vc.rgb*a,0.);}`;

const add=(a,b,s=1)=>a.map((v,i)=>v+b[i]*s), sub=(a,b)=>add(a,b,-1), mul=(a,s)=>a.map(v=>v*s), dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
 cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)},
 clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const rng=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
async function mount(cv,opts={}){
 const base=opts.base||'';
 const gl=cv.getContext('webgl2',{antialias:false,preserveDrawingBuffer:!!opts.preserve}); if(!gl)throw new Error('this device has no WebGL2');
 const get=async u=>{const r=await fetch(base+u);if(!r.ok)throw new Error(u+' '+r.status);return r};
 const [meta,path,sky]=await Promise.all(['meta.json','path.json','sky.json'].map(async u=>(await get(u)).json()));
 // splat data travels as half-floats in base64 inside JSON, so it is served like any other page asset
 const unb64=b=>{const t=atob(b),u=new Uint8Array(t.length);for(let i=0;i<t.length;i++)u[i]=t.charCodeAt(i);return u};
 const half=h=>{const sg=h&0x8000?-1:1,e=(h>>10)&31,f=h&1023;return e===0?sg*6.103515625e-5*(f/1024):e===31?(f?NaN:sg*Infinity):sg*Math.pow(2,e-15)*(1+f/1024)};
 const sets=await Promise.all(['quick','sharp'].map(async u=>{const j=await (await get(u+'.json')).json(),h=new Uint16Array(unb64(j.b64).buffer),o=new Float32Array(h.length);for(let i=0;i<h.length;i++)o[i]=half(h[i]);if(j.c)for(let i=0;i<o.length;i+=j.f){o[i]+=j.c[0];o[i+1]+=j.c[1];o[i+2]+=j.c[2]}return o}));
 const S={eye:1,words:1,motes:1,sand:1,boost:8,mix:0.85,motion:0.25,speed:1,animate:true,look:false,dof:0.2,bloom:1.0,ca:0.12,grain:0.2,vig:0.62,sky:1,react:0.9,irid:0.4,moon:0.4,sound:true,volume:0.8,copies:opts.copies==null?2:opts.copies,voice:1,strings:1,lights:0.7,warp:1,pigeon:0,sun:0};
 const up=norm(meta.up),e1=norm(meta.e1),e2=cross(up,e1),R=meta.R,C=meta.centre;
 const nA=sets[0].length/F,N=nA+sets[1].length/F,H=Math.ceil(N*15/TEX),tex=new Float32Array(TEX*H*4),pos=new Float32Array(N*3);
 let i=0;for(const s of sets)for(let k=0;k<s.length/F;k++,i++){tex.set(s.subarray(k*F,k*F+F),i*60);pos.set(s.subarray(k*F,k*F+3),i*3)}
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const mk=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const c={};return{p,u:n=>n in c?c[n]:(c[n]=gl.getUniformLocation(p,n))}};
 const P={splat:mk(splatVS,splatFS),sky:mk(quadVS,skyFS),down:mk(quadVS,downFS),up:mk(quadVS,upFS),post:mk(quadVS,postFS),fx:mk(fxVS,fxFS),mote:mk(moteVS,moteFS),sand:mk(sandVS,sandFS),man:mk(manVS,manFS),word:mk(wordVS,wordFS)};
 const emptyVAO=gl.createVertexArray(),splatVAO=gl.createVertexArray(),fxVAO=gl.createVertexArray();
 const dataTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,TEX,H,0,gl.RGBA,gl.FLOAT,tex);
 for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 gl.bindVertexArray(splatVAO);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);const loc=gl.getAttribLocation(P.splat.p,'idx');
 gl.enableVertexAttribArray(loc);gl.vertexAttribIPointer(loc,1,gl.INT,0,0);gl.vertexAttribDivisor(loc,1);
 gl.bindVertexArray(fxVAO);const fxBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);
 [['p',2,0],['q',2,8],['c',4,16]].forEach(([n,sz,off])=>{const l=gl.getAttribLocation(P.fx.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,32,off)});
 let targets=null;
 const deepOK=!!(gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'));   // room above white for the glow, where the phone allows it
 // ---- the glass: eight panes that drift between the mirrors, placed by the song's own time so any moment can be found again
 const feathTex=gl.createTexture();let feathOK=false;{gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,feathTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,32,192,0,gl.RGBA,gl.FLOAT,new Float32Array(32*192*4).fill(0.4));for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0)}
 get('feathers.json').then(r=>r.json()).then(j=>{const n=j.rgb.length/3,a=new Float32Array(n*4);for(let i=0;i<n;i++){a[i*4]=j.rgb[i*3];a[i*4+1]=j.rgb[i*3+1];a[i*4+2]=j.rgb[i*3+2];a[i*4+3]=1}
  gl.activeTexture(gl.TEXTURE5);gl.bindTexture(gl.TEXTURE_2D,feathTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,32,192,0,gl.RGBA,gl.FLOAT,a);gl.activeTexture(gl.TEXTURE0);feathOK=true}).catch(()=>{});
 // ---- THE TRUE KALEIDOSCOPE (Vessel's scene.js, for the drums only). What hangs in the cell, where, and how it is lit: nine blades, three rods of glass, one lamp.
 const kR=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5453;return x-Math.floor(x)},kBa=new Float32Array(36),kBb=new Float32Array(36),kBc=new Float32Array(36),kRodA=new Float32Array(12),kTriA=new Float32Array(12);
 // this song's own hand (scene.js HAND). wid: how broad the blades are; bend; slope: how far the ribs lean back (0 is a plain grating); ribs: how many to a blade; feather, clear, strap: how much of each; key: how strong the lamp is
 const kH={span:0.13,wid:.30,bend:.55,slope:.9,ribs:26,feather:.75,clear:.10,strap:.5,flow:1,key:2.2};
 const kal=(Q,G,x)=>{const u4=(n,a,b,c,d)=>gl.uniform4f(Q.u(n),a,b,c,d);
  // where the triangle is at the cell: its corners, half the angle at each, and the corner the eye looks into, where the star stands. Its inner circle is 1 across the half
  const N=[0,1,2].map(i=>[G.mir[i*3],G.mir[i*3+1]]),crn=(i,j)=>{const[a,b]=N[i],[c,d]=N[j],D=a*d-b*c;return[(d-b)/D,(a-c)/D]},C=[crn(2,0),crn(0,1),crn(1,2)],half=C.map(c=>Math.asin(Math.min(1,1/Math.hypot(c[0],c[1]))));
  for(let j=0;j<3;j++){kTriA[j*4]=C[j][0];kTriA[j*4+1]=C[j][1];kTriA[j*4+2]=half[j];kTriA[j*4+3]=1/Math.tan(half[j])}
  const dist=Math.hypot(C[0][0],C[0][1]),b=[-C[0][0]/dist,-C[0][1]/dist],beta=Math.atan2(b[1],b[0]),half_=half[0],far=dist*.9+.6,sid=3;
  // the clocks. Everything moves by the song: it drifts, and every drum pushes it on
  let hits=0;for(const h of HITS){if(h>x)break;hits+=1-Math.exp(-(x-h)*3.2)}
  const on=ease((x-188.6)/3.5)*(1-ease((x-238.4)/2.4)),drift=(x-187.94)*5.5+hits*7,turned=.25*Math.sin(x*.24)+hits*.045,uh=G.since,kk=G.hard*(1-Math.exp(-uh*18))*Math.exp(-uh*2.2),big=.35+.4*G.trip+.25*G.rise,br=.5+.5*Math.sin(x*.58);
  // the close-ups: twice the cell is brought so near that one vane fills it. As the drums find their feet (190 to 202 s), and nearest of all when it has settled (230 to 238 s)
  const mA=ease((x-190.2)/2.6)*(1-ease((x-200.6)/2.8)),mB=ease((x-229.8)/3.0)*(1-ease((x-236.9)/2.6)),mac=Math.max(.8*mA,mB),pk=ease((x-221.5)/3)*(1-ease((x-229)/2.5)),tri3=triNow(x);
  const zoom=Math.exp(-(1.0*mA+1.27*mB)),vr=.25+.6*Math.max(mA,mB),vx=C[0][0]+b[0]*vr,vy=C[0][1]+b[1]*vr;
  u4('kView',vx,vy,zoom,.7);
  const feather=clamp(on*(.5+.5*mac-.22*G.dust-.12*pk)),clear=clamp(kH.clear+.5*G.dust+.25*pk-.1*mac)*on;
  u4('kDial',feather,clear,clamp(kH.strap*1.5*pk)*on,(.07+.25*pk+.2*kk)*on);
  u4('kStar',C[0][0],C[0][1],30,.045+.02*br);
  // one lamp for the whole picture; the drums carry it round
  const lampA=x*.21+hits*.33;u4('kLamp',Math.cos(lampA),Math.sin(lampA),kH.key*(.75+.5*big)*(1+.7*kk+.5*tri3)*(1-.4*mac),.02+.016*big+.02*mac);
  u4('kAir',.025+.02*big+.16*mac,.12+.10*mac,2.2+3*kk,.02);          // in the close-ups a little light is left on, so that a vane is a vane before the lamp finds it
  // each drum sends one wave out from the star: it leans the blades as it passes, and carries light
  u4('kWave',uh*3.4,.5,.10*G.hard*Math.exp(-uh*.8),.7*G.hard*Math.exp(-uh*1.1));
  // the blades: they are born at the star and drift out from it, turning as they go, larger the further they are
  const ribs=kH.ribs*(1+.12*mac);
  for(let j=0;j<9;j++){const r1=kR(sid,j),r2=kR(sid+5,j),r3=kR(sid+9,j);let f=(j+.5*r1)/9+kH.flow*drift/150;f-=Math.floor(f);const r=.16+far*Math.pow(f,1.15),env=ease(f/.14)*ease((1-f)/.16),kind=j%3,kj=kk*(kR(G.hitN+11,j)<.4?(kR(G.hitN+3,j)-.5):0);
   const len=(.34+.36*r)*(.75+.55*r3),a=j*4,wide=half_+Math.min(1.1,.75*len/Math.max(r,.3));let ph=(r2*2-1)*wide+turned+.10*Math.sin(drift*.037+r2*6.28),lap=Math.floor((ph+wide)/(2*wide));ph-=lap*2*wide;const pass=ease((wide-Math.abs(ph))/(.22*wide)),ang=[0,.85,1.45][kind]*(kR(j,lap+sid)<.5?1:-1)+.20*Math.sin(drift*(.05+.03*r1)+r3*6)+ph+kj;
   kBa[a]=C[0][0]+r*Math.cos(ph+beta);kBa[a+1]=C[0][1]+r*Math.sin(ph+beta);kBa[a+2]=ang+beta;kBa[a+3]=len;kBb[a]=kH.wid*(.7+.7*r1);kBb[a+1]=kH.bend*(r2*2-1);kBb[a+2]=Math.sin(drift*.043+j*2.4);kBb[a+3]=r3*6.28+drift*(.05+.05*r2)*(r1<.5?1:-1)+turned+1.4*kj;
   kBc[a]=.985+kH.span*((j*.618+r1*.3)%1*2-1)+.04*(f-.5);kBc[a+1]=ribs*(.8+.5*r2);kBc[a+2]=kH.slope;kBc[a+3]=env*pass*on}
  // the focus roves (blades.js: true focus); in the close-ups it is pulled to the vane that fills the view, and what is nearer or further goes soft
  {let fz=0,fn=0;for(let j=0;j<9;j++){const a=j*4,dx=kBa[a]-vx,dy=kBa[a+1]-vy,w=Math.pow(kBc[a+3]*Math.exp(-(dx*dx+dy*dy)/(.3+kBa[a+3]*kBa[a+3])),3);fz+=w*kBb[a+2];fn+=w}
   const rove=.8*Math.sin(drift*.075),m=clamp(mac*1.6)*(fn>1e-4?1:0);u4('kLook',.03*Math.sin(drift*.053)+.05*kk,(60+8*Math.sin(drift*.035))*Math.PI/180,rove+((fn>1e-4?fz/fn:rove)-rove)*m,.085-.079*mac)}
  for(let j=0;j<3;j++){const f=((j+.3)/3+kH.flow*drift/210+kR(sid,j+40))%1,r=.5+far*f,a=j*4;kRodA[a]=C[0][0]+b[0]*r;kRodA[a+1]=C[0][1]+b[1]*r;kRodA[a+2]=r*Math.sin(half_)*(1+.5*j);kRodA[a+3]=ease(f/.15)*ease((1-f)/.15)*clamp(.25+clear)*on}
  gl.uniform4fv(Q.u('kBa[0]'),kBa);gl.uniform4fv(Q.u('kBb[0]'),kBb);gl.uniform4fv(Q.u('kBc[0]'),kBc);gl.uniform4fv(Q.u('kRod[0]'),kRodA);gl.uniform4fv(Q.u('kTri[0]'),kTriA);gl.uniform1i(Q.u('kN'),tier?5:9);
  // each mirror breaks into four on the way up to the zenith, and each of those into four at the top of it; they close again as it falls away
  const deep=(ease((x-220.6)/2.2)+ease((x-224.8)/1.8))*(1-ease((x-229.3)/2.4)),cx=(C[0][0]+C[1][0]+C[2][0])/3*G.w,cy=(C[0][1]+C[1][1]+C[2][1])/3*G.w;u4('kDeep',deep,cx,cy,0);
  // the diamond in front of the eye: its table closes in for the three pots and for the zenith, so the edges of the picture are seen through its facets
  const gm=tier?0:Math.max(tri3,pk)*on;u4('kGem',1.5-.85*gm,.07*gm,0,x*.05);
  // the lens: how far bright points open, how much softer each further copy is, and how much each copy keeps its own light from the one lamp
  u4('kLens',tier?0:.7+.6*mac,.10+.22*mac,.55*mac,.45*on)};
 // ---- the eclipse at "sun and moon". The pot's base first shows on the moon at about ECL[0], covers it on the word "sun" (ECL[1]),
 // lets it go two bars later (ECL[2]) and has faded, clear of the moon, by ECL[3]. It slows as it covers: licence, not orbit.
 const ECL=[69.8,75.12,80.97,87.52],ECRHO=0.132,ECB={n:-1,T:null,F:null,S:448,k:0.445,kd:0.575,cen:[-0.10,0.019],side:1,fr:0,lz:[2.35,1.07],fi:2.2,fo:3.6,ms:0,lms:0,ob:null,loop:18,t0:73.0,live:1,ph:-0.12,azc:1.92,azw:0.6,elc:1.05,elw:0.14,d:5,g:[6,6,6],gw:0.35,irid:0.2,eyeFix:null,sd0:1,gr:[0.75,0.5,0.3,0.9],gr2:[0.3,0.4,0.22,1],ls:[0.55,0.8,0.05,0.10,0.55],out:0};let eclSky=null;
 const ECF=Uint8Array.from(atob('8/P0/+Dg4//S0tX/yMjL/8HAw/+8u77/ubi6/7e2t/+2tLX/trSz/7Wzs/+2s7L/trOy/7azsv+2tLH/t7Sy/7e0sv+3tbL/uLWy/7i1sv+4tbL/ubay/7m2s/+5trP/ubaz/7m2s/+6trP/urez/7q3s/+6t7P/urez/7q3s//19PX/4+Pk/9bV1v/Mysz/xMLD/7+8vf+7uLj/uLW0/7aysf+0sa//tLCt/7OvrP+zrqv/s66q/7Kuqv+zrqr/s66p/7Ouqf+zrqn/s66p/7Ouqf+zrqn/s66p/7Suqf+0rqn/tK6p/7Suqf+0rqn/tK6p/7Suqf+0rqn/tK6p//b19f/m5OT/2dfX/8/My//Gw8L/wLy7/7u3tf+4s7H/ta+t/7Otqv+xq6f/sKml/6+opP+up6P/rqeh/62mof+tpqD/raWf/62ln/+tpZ//raWe/62lnv+tpJ7/raSe/62knv+spJ3/rKSd/6yknf+spJ3/rKSd/6yknf+spJ3/9/b1/+jl5P/b2Nb/0czK/8jDwf/Bu7n/vLWy/7ewrP+zrKj/sKik/66lof+so57/qqGc/6mgmv+onpn/p52X/6aclv+mm5X/pZuV/6WalP+kmpP/pJmT/6SZkv+kmZL/o5iS/6OYkv+jmJH/o5iR/6OXkf+jl5H/o5eR/6OXkf/39vX/6ebk/93Y1f/SzMn/ycK+/8K6tv+7sq7/tqyo/7Gno/+to57/qp+b/6ecmP+kmZX/opeS/6GVkP+fk4//npGN/52QjP+cj4v/m46K/5qNif+ZjIj/mYyI/5iLh/+Yiof/mIqG/5eKhv+XiYb/l4mF/5aJhf+WiYX/loiF//f29f/q5eP/3tfT/9PLx//JwLz/wbez/7qvq/+zqKT/rqKe/6mcmf+kmJX/oJSS/52Qj/+ajYz/l4qK/5WIiP+Thob/kYSE/5CCg/+OgYL/jX+B/4x+gP+LfX//inx+/4l8fv+Je33/iHp9/4h6ff+HeXz/h3l8/4Z5fP+GeHz/+Pb0/+rl4v/e1tL/0snF/8i+uf+/tLD/t6uo/6+jof+pnJv/o5aW/52Rkf+YjI3/lIeK/5CDh/+MgIX/iX2D/4Z6gf+EeH//gXV+/390fP99cnv/fHB6/3pvev95bnn/d214/3ZseP92a3f/dWp3/3Rqd/9zaXb/c2l2/3Jpdv/49fT/6uTg/93V0P/Rx8P/xru3/7yxrv+zp6X/qp+e/6KXmP+bkJP/lIqP/46Ei/+Jf4j/hHuF/393g/97c4D/d3B//3Ntff9wa3z/bWh6/2pmef9oZHj/ZmN4/2Rhd/9iYHb/YF92/19edv9eXXX/XV11/1xcdf9bXHT/W1t0//f18//p49//29PP/8/Fwf/Dubb/uK6s/62kpP+km53/m5OX/5KMkv+LhY7/g3+K/3x6h/92dYX/cHGC/2ttgP9maX//YWZ9/1xkfP9YYXv/VV96/1Fdef9OW3n/TFp4/0lYeP9HV3f/RVZ3/0NWd/9CVXb/QFV2/z9Udv8+VHb/9/Xz/+ji3v/a0s3/zMTA/7+3tP+zrKv/qKKj/52ZnP+TkZf/iomS/4GDjv95fYv/cXiI/2lzhv9iboT/W2uC/1Vngf9PZID/SWF//0Rffv8/XX3/Olt8/zZafP8yWHv/Lld7/ytWe/8oVXr/JVV6/yJUev8gVHr/HlR6/x1Uev/39PL/5+Hd/9jRzP/Kw77/vbaz/7Crqv+koaL/mZic/46Ql/+EiZP/eoOQ/3F9jf9oeIr/YHSI/1hwh/9QbIX/SWmE/0Jng/87ZIL/NWKB/y9hgf8oX4D/Il6A/xxdgP8VXH//Dlt//wBbf/8AWn//AFp//wBaf/8AWn//AFp///f08v/n4dz/2NDL/8nCvf+7tbL/r6qp/6Khov+XmZz/jJGY/4KLlP94hZH/boCP/2Z8jP9deIv/VXSJ/05xiP9Gb4f/QG2H/zlrhv8zaYX/LWiF/ydnhf8hZoT/HGWE/xZkhP8RZIT/C2SE/wRkhP8AY4T/AGSE/wBkhP8AZIT/9/Tx/+fg2//Yz8r/ysG8/7y1sf+vqqn/o6Gi/5ianf+Ok5n/hI2V/3qIk/9yhJH/aoCP/2J9jf9be4z/VHiL/052i/9IdIr/Q3OK/z9yif86cYn/N3CJ/zNvif8xb4n/L2+I/y1uiP8sboj/K26I/ytuiP8rb4n/LG+J/y1vif/38/H/6N/a/9nOyP/LwLv/vrSx/7Kqqf+moqL/nJud/5KVmv+JkJf/gYyU/3mJkv9yhpH/bIOQ/2aBj/9gf47/XH6O/1d9jf9UfI3/UXuN/056jf9Meoz/SnmM/0h5jP9HeYz/R3mM/0d5jP9HeYz/R3mN/0d6jf9Ieo3/SXqN//fy8f/o3dn/2szI/8y+uv/As7D/taqo/6qjov+hnZ7/mJia/5CTmP+JkJb/go2U/3yLk/93iZL/c4eR/2+Gkf9rhZD/aISQ/2WEkP9jg5D/YoOQ/2CDkP9fg5D/XoKQ/16DkP9eg5D/XoOQ/16DkP9fg5D/X4OQ/2CEkP9hhJD/9/Lw/+jc2f/aysf/zb26/8KysP+3qqn/rqOj/6Wen/+empv/l5aZ/5GUl/+MkZb/h5CV/4OOlP9/jZP/fIyT/3qMk/94i5L/douS/3WLkv9zi5L/c4uS/3KLkv9yi5L/couS/3KLkv9yi5L/c4yS/3OMk/90jJP/dIyT/3WNk//38fD/6NrZ/9rIx//Ou7r/w7Gw/7mpqf+xo6P/qZ+f/6ObnP+dmZr/mJeY/5SVl/+RlJb/jZOV/4uSlf+JkpT/h5KU/4aRlP+FkZT/hJGU/4ORlP+DkZT/g5KU/4OSlP+DkpT/g5KU/4OSlP+Ek5T/hJOV/4WTlf+GlJX/hpSV//bw8P/n2Nn/2cbH/825uv/DsLD/uqmp/7KjpP+soKD/p52d/6Kbm/+fmZn/m5iY/5mYl/+Xl5b/lZeW/5SXlv+Tl5X/kpeV/5GXlf+Rl5X/kJeV/5CXlf+Ql5X/kZiV/5GYlf+RmJX/kpiW/5KZlv+TmZb/k5mW/5Salv+Umpb/9u/w/+XW2f/XxMf/y7i7/8Kvsf+6qKr/s6Sl/66gof+qnp7/p52b/6Scmv+im5n/oJuY/5+al/+empf/nZqW/5yblv+cm5b/nJuW/5yblv+cnJb/nJyW/5yclv+cnJb/nZ2W/52dlv+enZb/np2W/5+elv+fnpb/oJ6W/6Cfl//07vH/4tXZ/9TDyP/Itrv/wK6y/7moq/+0pKX/r6Gh/6yfnv+qnpz/qJ6a/6edmf+mnZj/pZ2X/6Wdl/+lnpf/pJ6W/6Selv+lnpb/pZ+W/6Wflv+ln5b/pqCW/6aglv+moJb/p6GW/6ehlv+ooZb/qKGW/6milv+popb/qqKW//Pu8f/f09r/0MHJ/8W1vP+9rbL/t6ir/7Okpv+woqL/rqCe/62fnP+sn5r/q5+Z/6ufmP+rn5f/q6CX/6uglv+roJb/rKGW/6yhlv+soZb/raKW/62ilv+uopb/rqOW/6+jlv+vo5b/sKOW/7Cklv+wpJb/saSW/7Gklv+ypZb/8e3x/9vS2//Lwcr/wbW9/7qts/+1qKz/sqSm/7Ciov+voZ//r6Cc/6+gmv+voJn/r6CY/6+hl/+woZb/sKKW/7Gilv+xopX/sqOV/7Ojlf+zo5X/tKSV/7Sklf+1pJX/taWV/7allf+2pZX/t6WV/7emlf+3ppX/uKaV/7imlf/u7fL/1tLb/8fAy/+9tb7/t620/7OorP+xpab/saOi/7Cin/+xoZz/saGa/7Khmf+zoZf/s6KW/7Silv+1opX/tqOV/7ajlP+3pJT/uKSU/7iklP+5pZT/uaWU/7qlk/+7pZP/u6aT/7umk/+8ppP/vKaT/72mk/+9p5P/vaeT/+zt8v/S09z/wsHL/7m1vv+0rbT/sait/7Clp/+wo6L/saKf/7KinP+zoZr/tKKY/7Wil/+2opb/t6KV/7ijlP+5o5T/uqOT/7ukk/+8pJP/vKSS/72lkv++pZL/vqWS/7+lkv+/ppL/wKaS/8Cmkv/AppL/waaR/8Gmkf/BppH/6u3y/83T3f+9wsz/tba//7Gutf+vqa3/sKan/7Ckov+yo57/s6Kb/7Wimf+2oZf/uKKW/7milf+6opT/u6KT/7yjkv+9o5L/vqOS/7+jkf/ApJH/wKSR/8Gkkf/CpJD/wqSQ/8KlkP/DpZD/w6WQ/8SlkP/EpZD/xKWQ/8Slj//o7vL/ytXd/7rDzP+yt7//r6+1/66qrf+vpqf/sKSi/7Kjnv+0opv/tqGY/7ihlv+5oZX/u6GU/7yhk/+9oZL/v6KR/8Cikf/AopD/waKQ/8Kij//Doo//w6OP/8Sjj//Eo4//xaOO/8Wjjv/Fo47/xqOO/8ajjv/Go47/xqOO/+fv8v/I1t3/t8XM/7C5v/+tsbX/raut/6+npv+wpKH/s6Kd/7Whmv+3oJj/uaCW/7qglP+8oJP/vaCS/7+gkf/AoJD/waCP/8Kgj//DoI7/xKCO/8Sgjv/FoI3/xaCN/8agjf/GoI3/xqCN/8egjP/HoIz/x6CM/8egjP/HoIz/5vDy/8fY3f+3x83/sLu//62ytf+trK3/r6em/7Gkof+zop3/taCa/7efl/+5n5X/u56T/72ekv++npH/v56Q/8Gej//CnY7/w52O/8Odjf/EnY3/xZ2M/8WdjP/GnYz/xp2M/8edi//HnYv/x52L/8edi//HnIv/x5yL/8iciv/n8fL/yNrd/7jJzP+wvL//rrO1/66srP+vqKb/saSh/7OhnP+1n5n/t56W/7mdlP+7nJL/vZyR/76bkP+/m4//wZuO/8Kajf/Cmo3/w5qM/8SajP/Emov/xZqL/8WZi//GmYv/xpmK/8aZiv/GmYr/xpiK/8eYiv/HmIr/x5iJ/+jx8v/K293/usrM/7K+v/+vtLX/r62s/7Copv+xpKD/s6Cc/7Wemf+3nJb/uZuU/7uakv+8mZD/vZiP/7+Yjv/Al43/wZeN/8GXjP/Clov/w5aL/8OWi//ElYr/xJWK/8SViv/ElYr/xZSK/8WUif/FlIn/xZOJ/8WTif/Ek4n/6vLy/83c3f+9zMz/tb+//7K1tP+wraz/sael/7KjoP+zn5z/tZ2Y/7aalv+4mZP/uZeR/7uWkP+8lY//vZSO/76Ujf+/k4z/v5OM/8CSi//Akov/wZGK/8GRiv/BkIr/wpCK/8KQif/Cj4n/wo+J/8KOif/Bjon/wY6J/8GNif/s8vL/0d3d/8LNzP+5wL7/tLW0/7KtrP+yp6X/sqKg/7Oem/+0m5j/tZiV/7eWk/+4lJH/uZOQ/7qSj/+6kY7/u5CN/7yPjP+8joz/vY6L/72Ni/+9jYr/voyK/76Miv++i4r/vouK/76Kiv+9ion/vYmJ/72Jif+8iIn/vIiJ/+7z8v/V3tz/xs3L/73Avv+3trT/tK2r/7Ompf+yoaD/s52b/7OZmP+0lpX/tJST/7WSkf+2kJD/to6P/7eNjv+4jI3/uIuM/7iKjP+4iYz/uYmL/7mIi/+5h4v/uYeK/7iGiv+4hYr/uIWK/7iEiv+3hIr/t4OK/7aDiv+2gor/8PPy/9ne3P/Kzsv/wMC+/7q2s/+2rav/tKal/7Kgn/+ym5v/sZeY/7GUlf+ykZP/so+S/7KNkP+yi4//s4qO/7OIjv+zh43/s4aN/7OFjP+zhIz/s4OM/7KDi/+ygov/soGL/7GBi/+xgIv/sICL/7B/i/+vfov/rn6L/659i//y8/L/3d7c/87Oy//EwL3/vbWz/7isq/+0paT/sp+f/7Cam/+vlZj/r5KW/66PlP+ujJL/roqR/62IkP+tho//rYWO/62Djv+sgo3/rIGN/6yAjf+rf4z/q3+M/6p+jP+qfYz/qX2M/6h8jP+ne4z/p3uM/6Z6jP+leoz/pHmM//Pz8v/g3tv/0c7K/8fAvf+/tbP/uayr/7SkpP+xnaD/r5ic/62Umf+rkJb/qo2U/6mKk/+oh5H/p4WQ/6eDkP+mgo//pYCP/6V/jv+kfo7/o32O/6J8jv+ie43/oXuN/6B6jf+feY3/nnmN/514jf+ceI3/m3eN/5p3jf+Yd43/9PPx/+Le2//Uzcr/ycC9/8C0s/+6q6v/tKOl/7CcoP+sl5z/qZKZ/6eOl/+li5X/o4iT/6KFkv+gg5H/n4GQ/56AkP+dfo//nH2P/5p8j/+Ze4//mHqP/5d5jv+WeI7/lXiO/5N3jv+Sd47/kXaO/5B2jv+Odo//jXWP/4t1j//18/H/5N7b/9bNyv/Lv73/wrSz/7qqq/+zoqX/rpug/6mWnP+mkZn/oo2X/5+Klf+dh5T/m4ST/5iCkv+XgJH/lX6R/5N9kP+RfJD/kHuQ/456kP+NeZD/i3iP/4p4j/+Id4//h3eP/4V2j/+Edo//gnaQ/4B2kP9/dZD/fXWQ//bz8f/m3dv/2MzK/8y+vf/Cs7P/uamr/7Khpf+sm6D/ppWc/6GQmv+djJf/mYmW/5aGlP+ThJP/kIKT/42Akv+LfpL/iX2R/4d8kf+Ee5H/gnqR/4B5kP9/eZD/fXiQ/3t4kP95d5D/d3eQ/3V3kP9zd5D/cneR/3B3kf9ud5H/9/Lx/+fd2//ZzMr/zb69/8Kys/+5qav/sKGl/6maoP+jlZ3/nZCa/5iMmP+TiZb/j4aV/4uElP+HgpP/hICT/4F/kv9+fpL/e32S/3l8kf92e5H/dHuR/3F6kf9vepH/bXqR/2t5kf9peZH/ZnmR/2R5kf9ieZH/YHqR/196kf/38vH/593b/9nLyv/Nvb3/wrKz/7eoq/+uoaX/ppqh/5+Vnf+YkJr/ko2Y/42Kl/+Hh5X/g4WU/36DlP96gpP/d4CT/3N/kv9wf5L/bX6S/2p9kv9nfZL/ZH2S/2J8kv9ffJL/XXyS/1p8kv9YfJL/Vn2S/1R9kv9SfZL/UH6S//fy8f/o3Nv/2cvK/8y9vf/BsbP/tqir/6yhpf+jmqH/m5Wd/5SRm/+Njpj/h4uX/4GJlv97h5X/doWU/3KEk/9tg5P/aYKT/2aBkv9igZL/X4CS/1uAkv9YgJL/VoCS/1OAkv9RgJL/ToCS/0yAkv9KgZL/SIGS/0aBkv9FgpL/9/Lx/+jb2//Zysr/zLy9/8Cxs/+0qKv/qqGl/6Cbof+Ylp3/kJKb/4iPmf+BjJf/e4qW/3WJlf9wh5T/aoaU/2aFk/9hhZP/XYST/1mEkv9WhJL/UoSS/0+Dkv9NhJL/SoSS/0iEkv9GhJL/RISS/0KFkv9BhZL/QIaS/z+Gkv/38fH/59vb/9nJyv/Lu73/vrCz/7Ooq/+ooaX/npuh/5WXnf+Mk5v/hZGZ/32Ol/93jJb/cYuV/2uKlP9liZT/YYiT/1yIk/9Yh5L/VIeS/1GHkv9Nh5L/S4eS/0iHkv9GiJL/RIiS/0OIkv9CiZL/QYmS/0CJkv9AipL/QIqS//fx8f/n2tv/2MnK/8q7vf+9sLP/sair/6ahpv+cnKH/k5ie/4qVm/+Dkpn/e5CX/3SPlv9ujZX/aYyU/2OMk/9fi5P/WouT/1aLkv9Ti5L/UIuS/02Lkv9Li5L/SYuR/0iLkf9HjJH/RoyR/0aMkf9GjZH/Ro2R/0eOkf9IjpH/9vHx/+ba2//XyMr/ybq9/7yws/+wqKv/paKm/5udof+SmZ3/ipab/4KUmf97kpf/dJGW/2+Qlf9pj5T/ZI6T/2COk/9cjpL/WY6S/1aOkv9UjpL/Uo6R/1COkf9PjpH/T4+R/0+Pkf9Pj5H/T5CR/1CQkf9RkJH/UpGR/1ORkP/28PH/5dnb/9bHyv/Iur3/u7Cz/7CorP+loqb/m52h/5Kanf+Kl5v/g5WY/3yUl/93k5X/cZKU/2yRlP9okZP/ZZGS/2KQkv9fkJL/XZCR/1uRkf9akZH/WpGR/1mRkf9ZkZD/WZKQ/1qSkP9bkpD/XJOQ/12TkP9fk5D/YZSQ//bw8v/l2dv/1cfK/8e6vf+7sLP/r6is/6Wipv+cnqH/lJud/4yYm/+Gl5j/gJWX/3qUlf92lJT/cpOT/2+Tk/9sk5L/aZOR/2iTkf9mk5H/ZZOR/2WTkP9lk5D/ZZOQ/2WUkP9mlJD/Z5SQ/2iVj/9plY//a5WP/22Vj/9ulo//'),ch=>ch.charCodeAt(0));
 window.__ecl=()=>0;
 const ecl=Q=>{const x=sT;if(flight!=='score'||S.eclipse===0||!eclSky||!ECB.T||x<ECL[0]-2.4||x>ECL[3]+6.5){gl.uniform4f(Q.u('ecK'),9,0,1,1);return}
  const q5=u=>{u=clamp(u);return u*u*u*(u*(u*6-15)+10)},q3=u=>{u=clamp(u);return u*u*(3-2*u)};
  /* where the moon is, by the sky's own projection (look and aim are already inside skyAz and skyEl), and the lens's 2x2 there */
  const sAz=eclSky[0],sEl=eclSky[1],F=eclSky[2],cr=Math.cos(eclSky[3]),sr=Math.sin(eclSky[3]),mAz=eclSky[4],mEl=eclSky[5],ce=Math.cos(sEl),se=Math.sin(sEl);
  const pj=(az,el)=>{const da=az-sAz,xw=Math.cos(el)*Math.sin(da),yw=Math.sin(el),zw=Math.cos(el)*Math.cos(da),yv=yw*ce-zw*se,zv=zw*ce+yw*se,th=Math.acos(clamp(zv,-1,1)),l=Math.hypot(xw,yv)||1,X=F*th*xw/l,Y=-F*th*yv/l;return[X*cr+Y*sr,X*sr-Y*cr,th]};
  const P0=pj(mAz,mEl),h=0.006,Pe=pj(mAz+h/Math.cos(mEl),mEl),Pn=pj(mAz,mEl+h),Je=[(Pe[0]-P0[0])/h,(Pe[1]-P0[1])/h],Jn=[(Pn[0]-P0[0])/h,(Pn[1]-P0[1])/h];
  let det=Je[0]*Jn[1]-Je[1]*Jn[0];if(Math.abs(det)<1e-6)det=1e-6;const k=1/(det*ECRHO),tr=Je[0]*Je[0]+Je[1]*Je[1]+Jn[0]*Jn[0]+Jn[1]*Jn[1],di=Math.sqrt(Math.max(0,tr*tr-4*det*det)),str=Math.sqrt((tr+di)/Math.max(1e-9,tr-di));
  /* out of frame, at its edge, or stretched past a disc: the body and its ring fade; the dimmed world stays */
  const W=gl.drawingBufferWidth,H=gl.drawingBufferHeight,U=Math.min(W,H),edge=Math.min(0.5*W/U-Math.abs(P0[0]),0.5*H/U-Math.abs(P0[1]));
  const seen=q5((edge+0.02)/0.12)*(1-q5((str-2.1)/1.5))*(1-q5((P0[2]-1.75)/0.55));
  /* it does not travel: the terminator comes on from the east limb and is full on the word "sun"; a second one follows it across two bars later and takes it off */
  /* the leaving: the film's own eye blinks once, over the whole picture, on the bar (TB). As the lids meet the radiance lifts and the body goes; a beat later its dust
     is out, then the air thickens round it. ECB.out=1 keeps the body through the blink and lets it wane afterwards instead. */
  const TB=ECL[3],late=ECB.out?1:0,pin=-1.45+2.9*q3((x-ECL[0])/(ECL[1]-ECL[0])),pout=late?-1.45+2.9*q3((x-TB-0.7)/2.2):-9;
  const pres=q5((x-ECL[0]+0.2)/1.6)*(late?1-q5((x-TB-2.7)/0.4):1-q5((x-TB-0.10)/0.12)),blur=0.12+0.88*(1-q5((x-ECL[0]-0.4)/3.6));
  const tot=q5((x-ECL[1]+1.0)/1.3)*(1-q5((x-ECL[2]+0.3)/2.8)),cov=0.72*q5((x-ECL[0]-0.6)/3.8)*(1-q5((x-ECL[2]-2.2)/5.0))+0.28*tot;
  const filt=q5((x-ECL[0]+2.2)/5.2)*(1-q5((x-88.5)/7.5)),cor=q5((x-ECL[1]+2.2)/3.0)*(1-q5((x-TB-0.5-2.2*late)/1.4))*(0.45+0.55*tot);
  const g2=0.24*q5((x-ECL[1]+1.9)/1.6)*(1-q5((x-ECL[1]+0.2)/1.7));
  /* the moon's own blink, half a bar before the film's, drawn the way a blink is drawn by hand: a slight widening first, a fast close, a held frame or two,
     a slower opening that overshoots and settles. The dust leaves a beat after the edges meet, the air thickens after the dust, the radiance peaks on each close */
  const tM=TB-1.6376,ub=x-(tM-0.37);let g3=1;if(ub>0&&ub<0.25)g3=1+0.12*q3(ub/0.25);else if(ub>=0.25&&ub<0.37)g3=1.12*(1-Math.pow((ub-0.25)/0.12,2.2));else if(ub>=0.37&&ub<0.45)g3=0;else if(ub>=0.45&&ub<0.92){const v=(ub-0.45)/0.47;g3=1-Math.pow(1-v,3)+0.10*Math.sin(Math.PI*v)*v}
  const pulse=(t0,up,dn)=>x<t0?q3((x-t0+up)/up):Math.exp(-(x-t0)/dn),tc=TB+0.10,rad=Math.min(1.2,0.8*pulse(tM,0.14,0.5)+pulse(tc,0.16,0.6)+(late?0.7*q3((x-TB-1.2)/0.6)*(1-q5((x-TB-2.2)/0.7)):0));
  const dAge=x-(tM+0.08),haze=0.9*q5((dAge-0.05)/0.8)*(1-q5((x-TB-0.9)/1.8));gl.uniform4f(Q.u('ecU'),rad,dAge,haze,cor);
  /* the light on the turned iron comes from the crown below and swings a little with the travelling eye */
  {const vx=potAt[0]-P0[0],vy=potAt[1]-P0[1],lx=vx*Jn[1]*k-vy*Jn[0]*k,ly=-vx*Je[1]*k+vy*Je[0]*k,ll=Math.hypot(lx,ly)||1,sw=ECB.ls[1]*Math.cos(6.2831853*(x-ECB.t0)/ECB.loop),cs=Math.cos(sw),sn=Math.sin(sw);
   gl.uniform4f(Q.u('ecL'),(lx*cs-ly*sn)/ll,(lx*sn+ly*cs)/ll,ECB.ls[0],ECB.ls[2]);gl.uniform2f(Q.u('ecS'),ECB.ls[3],ECB.ls[4])}
  gl.uniform2f(Q.u('ecM'),P0[0],P0[1]);gl.uniform4f(Q.u('ecJ'),Jn[1]*k,-Jn[0]*k,-Je[1]*k,Je[0]*k);gl.uniform4f(Q.u('ecK'),pin,1,ECB.lz[0],ECB.lz[1]);
  gl.uniform4f(Q.u('ecD'),filt,seen,tot,cov);gl.uniform4f(Q.u('ecA'),pres,blur,g2,g3);gl.uniform4f(Q.u('ecR'),0,ECB.k,S.eclipse===2?1:0,pout);gl.uniform3f(Q.u('ecP'),potAt[0],potAt[1],potAt[2]);
  gl.uniform4fv(Q.u('ecG'),ECB.gr);gl.uniform4fv(Q.u('ecG2'),ECB.gr2);gl.uniform1i(Q.u('ecB'),30);gl.uniform1i(Q.u('ecF'),31);ECB.dbg={P0,str,edge,seen,pin,pres,tot,rad,dAge}};
 const mirArr=new Float32Array(9);
 const mirrors=(Q,mid)=>{const on=flight==='score',G=on?tube(sT):null;gl.uniform1i(Q.u('feath'),5);{const[a,b,k]=birdNow(sT);gl.uniform3f(Q.u('bird'),a,b,on?k:0)}gl.uniform1fv(Q.u('mat_[0]'),on?matterNow(sT):NONE);if(G)gl.uniform1f(Q.u('kspin'),0);if(G&&mats[4]>0){mats[4]*=0.6;gl.uniform1fv(Q.u('mat_[0]'),mats)}
  iceSeamU(Q,mid,G);gl.uniform1f(Q.u('tw'),G?G.w:9);if(!G)return;{const b=bareNow(sT);gl.uniform1f(Q.u('tplain'),b?1:0);gl.uniform1f(Q.u('tnose'),0);{const e=b===2&&typeof owlEyes==='function'?owlEyes(sT,gl.drawingBufferWidth,gl.drawingBufferHeight):null,a=new Float32Array(6);if(e)e.slice(0,2).forEach((d,i)=>a.set(d,i*3));gl.uniform3fv(Q.u('towl[0]'),a)}gl.uniform1f(Q.u('tdust'),G.dust);gl.uniform1f(Q.u('tkp'),Math.max(0.6,mid[2]/0.235));gl.uniform1f(Q.u('tsong'),sT)}mirArr.set(G.mir);gl.uniform3fv(Q.u('mir[0]'),mirArr);gl.uniform1i(Q.u('tn'),tier?Math.min(12,G.n):G.n);gl.uniform1f(Q.u('tmag'),G.mag);gl.uniform1f(Q.u('tmut'),G.mut);gl.uniform1f(Q.u('tcr'),G.crack);gl.uniform1f(Q.u('tseed'),G.seed);gl.uniform1f(Q.u('tpulse'),G.pulse);gl.uniform1f(Q.u('tlit'),G.lit);gl.uniform1f(Q.u('tcuts'),0.6+5.4*G.trip);gl.uniform1f(Q.u('tk'),1+(Math.max(0.75,mid[2]/(0.185+(Math.max(mid[2],0.185)-0.185)*G.rise))-1)*G.crown);gl.uniform1f(Q.u('tcrown'),G.crown);gl.uniform1f(Q.u('tpot'),mid[2]);
  gl.uniform2f(Q.u('tmid'),mid[0],mid[1]);gl.uniform2f(Q.u('teye'),G.eye[0],G.eye[1]);gl.uniform2f(Q.u('tmoon'),moonAt[0]+look.az*.8,-moonAt[1]-look.el*.8);kal(Q,G,sT)};
 // ---- the bench, taken apart and put together. First as a mandala (0 to 15.5 s), and at the very end of the song as itself.
 const mQ=(ax,an)=>{const n=norm(ax),s=Math.sin(an/2);return[n[0]*s,n[1]*s,n[2]*s,Math.cos(an/2)]},
  mQm=(a,b)=>[a[3]*b[0]+a[0]*b[3]+a[1]*b[2]-a[2]*b[1],a[3]*b[1]-a[0]*b[2]+a[1]*b[3]+a[2]*b[0],a[3]*b[2]+a[0]*b[1]-a[1]*b[0]+a[2]*b[3],a[3]*b[3]-a[0]*b[0]-a[1]*b[1]-a[2]*b[2]],
  mM=(q,p)=>{const[x,y,z,w]=q;return new Float32Array([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w),0,2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w),0,2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y),0,p[0],p[1],p[2],1])},
  mSw=k=>{k=clamp(k);return k*k*k*(k*(6*k-15)+10)},mR=(i,j)=>{const x=Math.sin(i*127.1+j*311.7)*43758.5453;return x-Math.floor(x)};
 // ---- the end. Where the dust first touches the bench (bench units: x, y, the second, how fast the fire runs), and the slow rings that go out from there
 const END0=268.1,BURN=[[0,-1.2,268.8,2.3],[-3.87,-0.12,269.15,2.2],[3.72,-0.29,269.3,2.2],[-7.3,2.9,269.55,2.7],[7.2,2.7,269.7,2.7],[0.3,3.3,269.5,2.6]],
  RIP=[[0,-1.2,268.25,1.0],[-3.87,-0.12,268.9,0.8],[3.72,-0.29,269.1,0.8],[0.3,3.3,269.4,0.7]],
  burnAt=(x,y)=>{let t=1e4;for(const g of BURN)t=Math.min(t,g[2]+Math.hypot(x-g[0],y-g[1])/g[3]);return t},
  // where each piece of the bench goes in the nest: degrees round the frame from the bottom (+ is the right-hand side), and how far out (+) or in (-) of the line
  NESTPHI=[[-38,0.02],[40,-0.02],[-84,0.10],[2,0.08],[-62,-0.05],[94,0.06],[-104,-0.04],[-20,-0.06],[-7,-0.12],[14,0.02],[72,-0.08],[52,0.12],[-54,0.14],[-11,-0.24],[10,-0.21],[-96,0],[-30,-0.13],[27,-0.12],[106,-0.03],[-114,0.05],[-122,-0.08],[82,0.10],[120,0.02],[112,-0.14],[-124,-0.16]];
 // the nest: a line just inside the edge of the picture, whatever shape the picture is. Thick at the bottom, open at the top, where the moon is
 const nestFor=(w,h)=>{const U=Math.min(w,h),D=23.4,F=1.4,hw=D/(2*F)*w/U,hh=D/(2*F)*h/U,a=0.95*hw,b=Math.min(0.62*hh,1.36*a),c0=[potAt[0]*D/F,(potAt[1]+0.05)*D/F-0.12*b],
   Pt=ps=>[a*Math.cos(ps),b*Math.sin(ps)];
  const slots=man.B.map((p,i)=>{const ps=(-90+p.phi)*Math.PI/180,q=Pt(ps),q2=Pt(ps+0.02),q1=Pt(ps-0.02),ta=Math.atan2(q2[1]-q1[1],q2[0]-q1[0]);
   let rot=p.lg===1?ta:p.lg===2?ta-Math.PI/2:p.rot+2.2*(mR(i,43)-0.5);if(p.lg){rot+=1.1*(mR(i,44)-0.5);while(rot-p.rot>Math.PI/2)rot-=Math.PI;while(rot-p.rot<-Math.PI/2)rot+=Math.PI}
   const tx=ta+1.5*(mR(i,46)-0.5);return{x:c0[0]+q[0]*(1+p.nk),y:c0[1]+q[1]*(1+p.nk),z:(mR(i,45)-0.5)*1.8,rot,ta,tax:[Math.cos(tx),Math.sin(tx),0],tilt:0.9*(mR(i,47)-0.5)}});
  return{slots,c:c0,a,b}};
 // where a piece of the bench is at the end. Whole: it hangs in no gravity, held at its joints, breathing as one thing. Then the fire reaches it, its pins let go,
 // and it is carried round and outward as if on a rod from the middle, to its place in the nest, where it is caught and rocks a little, and is still
 const endAt=(p,i,T,N)=>{const sl=N.slots[i],s0=T-END0,br=0.012*Math.sin(s0*0.9)+0.006*Math.sin(s0*2.3+1),cb=Math.cos(br),sb=Math.sin(br);
  const x=p.x*cb-p.y*sb,y=p.x*sb+p.y*cb+0.06*Math.sin(s0*0.7),z=0.10*Math.sin(s0*0.8+p.x*0.25),rot=p.rot+br+0.014*Math.sin(s0*2.1+p.seed*3)*clamp(s0/1.5),u=clamp((T-p.rl)/p.dur);
  if(u<=0)return{pos:[x,y,z],q:mQm(mQ([0,0,1],rot),mQ([1,0,0],0.02*Math.sin(s0*1.3+p.seed))),home:1,fly:1};
  const e=mSw(u),c=N.c,r0=Math.hypot(x-c[0],y-c[1]),t0=Math.atan2(y-c[1],x-c[0]),r1=Math.hypot(sl.x-c[0],sl.y-c[1]);let dth=Math.atan2(sl.y-c[1],sl.x-c[0])-t0;while(dth>Math.PI)dth-=2*Math.PI;while(dth<-Math.PI)dth+=2*Math.PI;if(r0<1.5)dth*=r0/1.5;
  const rr=r0+(r1-r0)*e,th=t0+dth*e,k=1-e,px=c[0]+rr*Math.cos(th),py=c[1]+rr*Math.sin(th),s=T-p.rl-p.dur,rock=s>0?Math.exp(-s*2.2)*Math.sin(s*5.0):0;
  const pos=[px*e+(px*(1-e)+0)*1+0*k,py,z*k+sl.z*e+p.zb*Math.sin(Math.PI*u)*(1-0.3*u)];pos[0]=px;
  if(r0<1.5){const m=e;pos[0]=x*(1-m)+sl.x*m;pos[1]=y*(1-m)+sl.y*m}
  pos[0]+=0.28*rock*Math.cos(sl.ta);pos[1]+=0.28*rock*Math.sin(sl.ta);
  return{pos,q:mQm(mQ([0,0,1],rot+(sl.rot-p.rot)*e+0.08*rock*p.sg),mQ(sl.tax,sl.tilt*e+p.tum*Math.sin(Math.PI*u))),home:1,fly:1}};
 let man=null;const manReady=(async()=>{
  const[J,A]=await Promise.all([get('so/iron.json').then(r=>r.json()),get('arch.json').then(r=>r.json())]);
  const pic=async(u,unit)=>{const bmp=await createImageBitmap(await(await get(u)).blob());const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);gl.generateMipmap(gl.TEXTURE_2D);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0);return t};
  const[,relief,archT]=await Promise.all([pic('so/iron.jpg',8),pic('so/relief.jpg',9),pic('arch.jpg',10)]);
  // ---- how late each place on the rosette goes when it thins (see manFS): from the rosette's own relief. Edges first; last the centre line of each bar and the crests of the pattern
  const thinBmp=await createImageBitmap(await(await get('so/relief.jpg')).blob()).catch(()=>null),thinOf=name=>{try{const bmp=thinBmp,g=J.pieces[name],ub=unb64(J.b64),dv=new DataView(ub.buffer,ub.byteOffset+g.v,g.nv*16);
    let u0=9,u1=-9,v0=9,v1=-9;for(let i=0;i<g.nv;i++){const u=dv.getInt16(i*16+6,true)/32000,v=dv.getInt16(i*16+8,true)/32000;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
    const sx=Math.floor(u0*bmp.width)-2,sy=Math.floor(v0*bmp.height)-2,W=Math.ceil(u1*bmp.width)+2-sx,H=Math.ceil(v1*bmp.height)+2-sy,cv2=document.createElement('canvas');cv2.width=W;cv2.height=H;
    const cx=cv2.getContext('2d',{willReadFrequently:true});cx.drawImage(bmp,sx,sy,W,H,0,0,W,H);const px=cx.getImageData(0,0,W,H).data,N=W*H,hh=new Float32Array(N),d=new Float32Array(N);
    for(let i=0;i<N;i++){hh[i]=px[i*4]/255;d[i]=hh[i]>0.13?1e3:0}
    for(let y=1;y<H;y++)for(let x=1;x<W-1;x++){const i=y*W+x;d[i]=Math.min(d[i],d[i-1]+1,d[i-W]+1,d[i-W-1]+1.414,d[i-W+1]+1.414)}
    for(let y=H-2;y>=0;y--)for(let x=W-2;x>0;x--){const i=y*W+x;d[i]=Math.min(d[i],d[i+1]+1,d[i+W]+1,d[i+W+1]+1.414,d[i+W-1]+1.414)}
    const blur=(a,rr)=>{const t=new Float32Array(N),o=new Float32Array(N);for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=0,n=0;for(let k=-rr;k<=rr;k++){const xx=x+k;if(xx>=0&&xx<W){q+=a[y*W+xx];n++}}t[y*W+x]=q/n}
     for(let y=0;y<H;y++)for(let x=0;x<W;x++){let q=0,n=0;for(let k=-rr;k<=rr;k++){const yy=y+k;if(yy>=0&&yy<H){q+=t[yy*W+x];n++}}o[y*W+x]=q/n}return o};
    for(let i=0;i<N;i++)d[i]=Math.min(d[i],40);const hb=blur(hh,6),db=blur(d,5),F=new Float32Array(N);
    for(let i=0;i<N;i++)F[i]=d[i]<=0?0:clamp(0.40*Math.min(d[i]/6.5,1)+0.34*clamp((d[i]-db[i])/2.0+0.22)+0.26*clamp((hh[i]-hb[i])*9+0.4));
    const Fs=blur(F,1),out=new Uint8Array(N);for(let i=0;i<N;i++)out[i]=Math.round(255*Fs[i]);
    const t=gl.createTexture();gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,W,H,0,gl.RED,gl.UNSIGNED_BYTE,out);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    gl.bindTexture(gl.TEXTURE_2D,archT);gl.activeTexture(gl.TEXTURE0);return{t,r:[sx/bmp.width,sy/bmp.height,bmp.width/W,bmp.height/H]}}catch(e){return null}},thin={A:thinOf('A'),S1:thinOf('S1')};
  const src=[J,A].map(j=>{const u=unb64(j.b64),vao=gl.createVertexArray(),vb=gl.createBuffer(),ib=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,u,gl.STATIC_DRAW);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,u,gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.enableVertexAttribArray(1);gl.bindVertexArray(emptyVAO);for(const n in j.pieces){const g=j.pieces[n],dv=new DataView(u.buffer,u.byteOffset+g.v,g.nv*16);const zs=new Float32Array(g.nv);let c=0;for(let i=0;i<g.nv;i++){const z=Math.abs(dv.getInt16(i*16+4,true));if(z>2)zs[c++]=z}const zz=zs.subarray(0,c).sort();g.hm=(zz[Math.floor(c*0.55)]||200)/4000}   /* the usual height of the bar's top, not its one highest point */return{vao,vb,p:j.pieces}});
  // ---- the mandala. Each piece: where it docks, where it comes from (behind us, over our heads), how it turns on the way, how heavy it lands, what state its iron is in
  const L=[],put=(s,n,x,y,rot,o)=>{const i=L.length;L.push(Object.assign({s,n,x,y,rot,seed:i*1.37+0.5,k:2.1,bow:[0,0,0],ax:[1,0.3,0.2],turn:3,heavy:0.3,bare:0,td:0,rel:13.2,away:norm([x*0.22,y<-1.5?-0.24:0.55+0.1*y,-1]),   /* what is below the middle goes straight back, so nothing crosses the place where the voice appears */v:13,ax2:[mR(i,1)-0.5,mR(i,2)-0.5,mR(i,3)-0.5],w:0.5+mR(i,4)},o))};
  // the wheel comes first and alone: the largest thing, turning once, slowly, as it crosses the moon; it lands like a lid
  put(0,'KB',0,0,0,{t0:-1.3,t1:3.0,dIn:2.88,near:0.7,tw:0.16,from:[1.0,2.6,22.5],bow:[0.9,1.7,0],k:1.7,ax:[1,0.35,0],turn:2.7,heavy:1.6,rel:13.5,v:16});
  // the rosette is the only one that comes burning: a coin spinning end over end, lighting what it passes; it is seated on the song's one early beat
  put(0,'A',0,0,0,{t0:2.0,t1:6.08,dIn:2.6,near:1.0,tw:0.5,from:[0.9,3.4,21.5],bow:[1.6,4.6,0],k:1.7,ax:[0,1,0.08],turn:9.5,heavy:2.2,hot:1,so:1,bare:1,td:70,melt:1,g0:13.45,dg:2.1,rel:1e9,amb:1.6});
  const rc=2.67,rise=1.04,half=3.57,Ss=[];
  // the four arches each find the wheel their own way: one wheeling flat like a propeller, one closing like a lid, one rolling along its length, one rising from under our feet
  const AR=[{t0:3.6,t1:7.3,from:[-5.2,2.3,21],ax:[0,0,1],turn:2.5,bare:0},{t0:4.3,t1:7.95,from:[0.3,3.7,21.5],ax:[1,0,0],turn:3.14,bare:1,td:34},{t0:5.0,t1:8.6,from:[5.2,2.1,21],ax:[1,0,0],turn:6.28,bare:0,bang:1},{t0:5.5,t1:9.2,from:[0,-3.3,20.5],ax:[0,1,0],turn:2.2,bare:1,td:64}];
  for(let k=0;k<4;k++){const a=Math.PI-k*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
   put(1,k%2?'ARC2':'ARC1',(rc+0.52)*ca,(rc+0.52)*sa,a+Math.PI/2,Object.assign({heavy:1.1,kissAt:[2.56*ca,2.56*sa],rel:13.45+0.1*k,v:14},AR[k],{w1:AR[k].t1,t1:[8.6,7.3,9.2,7.95][k]}));   /* (1 Jan, arrivals) top and bottom form first, where the upright frame has room; the sides as the view widens. w1 keeps the wing's old clock, so from "so" on the wings are where they were */
   // the knobs are small and quick: they come last, on curved paths, like full stops
   put(0,'DOT',5.32*Math.cos(a+Math.PI/4),5.32*Math.sin(a+Math.PI/4),0,{t0:9.0+0.17*k,t1:9.7+0.15*k,dIn:1.1,near:0.5,from:[k%2?2.5:-2.5,2.4,19],bow:[k%2?-2:2,1.5,0],ax:[0.3,1,0],turn:5,heavy:0.15,bare:1,td:22,rel:k===3?13.7:12.95+0.05*k,v:11,bang:k===3?1:0});
   for(const j of[-1,0,1]){const x=j*2.22,d=rise*x*x/half/half,d1=2*rise*x/half/half,q=Math.hypot(1,d1),lx=x-d1/q*0.80,ly=rc+d+0.80/q;
    Ss.push({x:-sa*lx+ca*ly,y:ca*lx+sa*ly,rot:a-Math.PI-Math.atan(d1),left:k===0&&j===0,k,j})}}
  // the S's come as a loose flock, each end over end at its own pace, and settle one here, one there. Four states of the same iron: painted, straw, purple, blue. The upright one is last
  const ST=[[8.75,9.3,9.7],[8.3,9.0,10.6],[9.05,9.5,10.0],[9.9,10.2,10.45]],STG=[[0,0],[1,34],[1,48],[1,60]];
  Ss.forEach((s,i)=>{const t1=s.left?10.6:ST[s.k][s.j+1===1?2:s.j+1===0?0:1],g=s.left?[0,0]:STG[(i*7+3)%4],fl=3.1+1.3*mR(i,9);
   put(0,s.left?'S1':['S2','S3','S1'][i%3],s.x,s.y,s.rot,{t0:t1-fl,t1,from:[(mR(i,5)-0.5)*7,1.4+2.1*mR(i,6),20+3*mR(i,7)],bow:[(mR(i,8)-0.5)*3,0.6,0],k:2.0+0.6*mR(i,10),ax:norm([mR(i,11)-0.2,mR(i,12)-0.5,0.25]),turn:3+3.5*mR(i,13),heavy:0.45,bare:g[0],td:g[1],so:s.left?1:0,amb:1,melt:s.left?1:0,g0:13.6,dg:1.95,rel:s.left?1e9:13.0+0.6*mR(i,14)})});   /* (1 Jan) the upright S goes with the rosette, the same way: the two letters of "so" thin into the voice together */
  // the rest of the bench goes over us too, and on into the night: rails, posts, uprights, the crest, the other rosette. They are seen again at the end
  L.forEach(p=>{p.dIn=p.dIn||1.6;p.near=p.near||0.6;p.t0=p.t1-p.dIn});      /* when each begins to form */
  const pass=(s,n,t0,x,y,ax,turn,o)=>{const i=L.length;L.push(Object.assign({s,n,x:0,y:0,rot:mR(i,1)*6.28,seed:i*1.37+0.5,t0,t1:t0+9,from:[x,y*0.62+1.15,16.3+1.4*mR(i,5)],to:[x*2.2+(mR(i,2)-0.5)*5,y+5+3.5*mR(i,3),-44],ax,turn,ph:mR(i,4)*6.28,heavy:0,bare:0,td:0,rel:1e9},o))};
  pass(1,'RAILT',1.5,0.2,2.0,[0,0.2,1],0.9,{rot:0.2});pass(0,'L1',1.2,-1.2,3.1,[0.3,0.2,1],1.4);pass(1,'RAILB',1.6,-0.5,1.8,[0.1,0.3,1],-1.1,{rot:-0.5});
  pass(0,'R1',2.4,2.2,2.9,[0.4,0.3,1],-1.5);pass(0,'B',3.0,-2.6,3.3,[0.2,1,0.1],3.4,{bare:1,td:50});
  pass(0,'L2',3.7,-3.6,2.4,[0.2,0.5,1],1.2);pass(0,'S4',4.0,3.4,3.0,[0.5,0.2,1],2.6,{bare:1,td:78});
  // ---- the bench as it is, for the very end: every piece where the film shows it. The frame comes home first, then what hangs in it
  const B=A.bench.map(([s,n,x,y,rot],i)=>{const lg=/^(RAIL|ARC|L|R|BANG)/.test(n)?1:/^(POST|UP|S)/.test(n)?2:0,[phi,k]=NESTPHI[i]||[i*14-170,0];
   return{s,n,x,y,rot,seed:i*1.37+0.5,lg,phi,nk:k,rl:burnAt(x,y)+0.30+0.25*mR(i,41),dur:2.0+0.5*mR(i,42),zb:mR(i,48)<0.3?5+4.5*mR(i,49):(mR(i,49)-0.5)*5,tum:(mR(i,50)-0.5)*1.5,sg:mR(i,51)<0.5?-1:1,heavy:0,bare:0,td:0,rel:1e9}});
  const P2={spark:mk(manSparkVS,manSparkFS),ash:mk(manAshVS,manSparkFS),put:mk(manPutVS,manPutFS),leaf:mk(manLeafVS,manLeafFS),stem:mk(manStemVS,manStemFS),sh:mk(manShVS,manShFS)};
  // ---- the sprays of beech the mandala rests on. Twelve twigs come up from below the frame, behind the iron; each carries its leaves in one flat hand, alternate, as beech does
  const LI=[],SV=[],SR=[],SI=[],RR=(i,j)=>mR(i+50,j),bez=(a,b,c,t)=>a.map((v,i)=>(1-t)*(1-t)*v+2*t*(1-t)*b[i]+t*t*c[i]);let hero=[0.3,-0.3,-0.55];
  for(let k=0;k<12;k++){const ang=-Math.PI/2+(k-5.5)*0.56,rad=[0.6,2.1,3.5,4.5][k%4],E=k?[rad*Math.cos(ang),rad*Math.sin(ang),-0.34-0.3*RR(k,1)]:[0.25,-0.25,-0.62];
   const R0=[E[0]*1.3+(RR(k,2)-0.5)*2.5,-10.5,-1.3],C=[(R0[0]+E[0])/2+(RR(k,3)-0.5)*3.5+E[0]*0.5,(R0[1]+E[1])/2-0.6,-1.25],Np=[0,0,1],v0=SV.length/4,NS=22;
   const tan=t=>norm(sub(bez(R0,C,E,Math.min(1,t+0.01)),bez(R0,C,E,Math.max(0,t-0.01))));
   for(let i=0;i<=NS;i++){const t=i/NS,c=bez(R0,C,E,t),tg=tan(t),sd=norm(cross(Np,tg)),up2=cross(tg,sd),rr=0.034*(1-0.72*t)+0.006;
    for(let j=0;j<4;j++){const a=j*Math.PI/2,n=add(mul(sd,Math.cos(a)),up2,Math.sin(a));SV.push(c[0],c[1],c[2],t);SR.push(n[0],n[1],n[2],rr)}
    if(i<NS)for(let j=0;j<4;j++){const a=v0+i*4+j,b=v0+i*4+(j+1)%4;SI.push(a,b,a+4,b,b+4,a+4)}}
   let n=0;for(let t=0.56;t<=1.0001;t+=0.055,n++){const last=t>0.96,c=bez(R0,C,E,Math.min(t,1)),tg=tan(t),sd=norm(cross(Np,tg)),s=n%2?1:-1,a=last?0:0.82+0.25*(RR(k*17+n,4)-0.5);
    let X=norm(add(mul(tg,Math.cos(a)),sd,s*Math.sin(a))),N=norm([0.3*(RR(k*17+n,5)-0.5),0.3*(RR(k*17+n,6)-0.5),1]);N=norm(sub(N,mul(X,dot(N,X))));
    const size=last?(k?0.92:1.05):0.58+0.32*RR(k*17+n,7),cop=RR(k*17+n,8)<0.22?0.75:0.08*RR(k*17+n,9);
    if(!k&&last){X=norm([0.25,1,0.12]);N=norm(sub([0,0,1],mul(X,X[2])));hero=c}
    LI.push(c[0],c[1],c[2],size,X[0],X[1],X[2],last&&!k?0.22:0.3+0.5*RR(k*17+n,10),N[0],N[1],N[2],0.22+0.3*RR(k*17+n,11),RR(k*17+n,12),cop,0,Math.min(t,1))}}
  const leafVao=gl.createVertexArray(),uvs=[],li=[],NU=26,NW=9;for(let i=0;i<NU;i++)for(let j=0;j<NW;j++)uvs.push(-0.15+1.15*i/(NU-1),(j/(NW-1)*2-1)*1.15);
  for(let i=0;i<NU-1;i++)for(let j=0;j<NW-1;j++){const a=i*NW+j;li.push(a,a+NW,a+1,a+1,a+NW,a+NW+1)}
  gl.bindVertexArray(leafVao);let b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uvs),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(LI),gl.STATIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}
  b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(li),gl.STATIC_DRAW);
  const stemVao=gl.createVertexArray();gl.bindVertexArray(stemVao);for(const[loc,arr]of[[0,SV],[1,SR]]){b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,4,gl.FLOAT,false,0,0)}
  b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(SI),gl.STATIC_DRAW);gl.bindVertexArray(emptyVAO);
  // ---- the owl's feathers. Round the heart of its face a ruff: forged blades of iron, edges still in the fire; between and behind them, real ones; under the chin a bib
  const heart=t=>{const c=Math.cos(t),s=Math.sin(t);let y=-0.55+5.1*s;if(s>0)y-=1.5*Math.pow(Math.max(0,1-Math.abs(c)*1.7),1.5)*s;else y+=0.95*Math.pow(Math.max(0,1-Math.abs(c)*1.3),2)*s;return[5.8*c,y]};
  const OLI=[],RUFF=[],sweep=(x,y,out,tan)=>{const rd=norm([x,y+0.5,0]),wv=clamp(Math.abs(x)/2),sg=x<0?-1:1;return norm([rd[0]*(out+0.4*(1-wv))-rd[1]*sg*tan*wv,rd[1]*(out+0.4*(1-wv))+rd[0]*sg*tan*wv,0])};
  for(let i=0;i<26;i++){const t=(i+0.5)/26*2*Math.PI,[x,y]=heart(t),X=sweep(x,y,0.6,0.6),rr=j=>mR(i+300,j);let N=norm([0.3*(rr(1)-0.5),0.3*(rr(2)-0.5),1]);N=norm(sub(N,mul(X,dot(N,X))));
   OLI.push(x*0.985,y*0.985,-0.07,2.1+0.9*rr(3),X[0],X[1],X[2],0.16+0.22*rr(4),N[0],N[1],N[2],0.22+0.25*rr(5),rr(6),0,0,0)}
  for(let i=0;i<34;i++){const t=(i+0.2)/34*2*Math.PI,[x,y]=heart(t),X=sweep(x,y,0.85,0.32),rr=j=>mR(i+400,j),L=2.5+1.3*rr(1);
   RUFF.push({P:[x,y,-0.45],Y:norm([X[0],X[1],-0.06]),N:[0,0,y>-1.5?1:-1],L,W:L*0.17*(x>0?1:-1),kind:i%3?1:0,curl:0.12+0.15*rr(2),seed:rr(3),aoS:0.2})}
  for(let i=0;i<22;i++){const t=(i+0.7)/22*2*Math.PI,[x,y]=heart(t),X=sweep(x,y,0.9,0.2),rr=j=>mR(i+500,j),L=3.5+1.2*rr(1);
   RUFF.push({P:[x*0.97,y*0.97,-0.9],Y:norm([X[0],X[1],-0.10]),N:[0,0,1],L,W:L*0.16*(x>0?1:-1),kind:0,curl:0.1,seed:rr(3),aoS:0.3,lit:0.85})}
  for(let i=0;i<9;i++){const a=-Math.PI/2+(i-4)*0.24,rr=j=>mR(i+600,j),L=2.2+0.8*rr(1);
   RUFF.push({P:[0.9*Math.cos(a)*0.6,-5.2,-0.6],Y:norm([Math.cos(a),Math.sin(a),0.05]),N:[0,0,1],L,W:L*0.19*(i%2?1:-1),kind:3,curl:0.1,seed:rr(2),aoS:0.25})}
  const owlVao=gl.createVertexArray();gl.bindVertexArray(owlVao);b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(uvs),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(OLI),gl.STATIC_DRAW);for(let i=0;i<4;i++){gl.enableVertexAttribArray(2+i);gl.vertexAttribPointer(2+i,4,gl.FLOAT,false,64,i*16);gl.vertexAttribDivisor(2+i,1)}
  b=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,b);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(li),gl.STATIC_DRAW);gl.bindVertexArray(emptyVAO);
  // the small picture of the iron's outline that becomes its shadow on the leaves
  const shT=gl.createTexture(),shF=gl.createFramebuffer(),was0=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,shT);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,256,256,0,gl.RED,gl.UNSIGNED_BYTE,null);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
  gl.bindFramebuffer(gl.FRAMEBUFFER,shF);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,shT,0);gl.bindFramebuffer(gl.FRAMEBUFFER,was0);gl.activeTexture(gl.TEXTURE0);
  man={src,L,B,P2,relief,thin,archT,fb:null,owlVao,nOwl:OLI.length/16,RUFF,leafVao,nLeaf:LI.length/16,nLeafI:li.length,stemVao,nStemI:SI.length,shT,shF,hero}})().catch(e=>console.warn('mandala',e));
 // where a piece is now, and how it is turned
 const manAt=(p,T,all)=>{if(T<p.t0)return null;
  if(p.to)return null;      /* (1 Jan, Laurie) nothing flies in from behind the camera, and nothing flies past, any more */
  /* we see only the very end of each movement: the last hand's width of travel and a few degrees of turn, on a long soft ease-out, while the piece forms out of the cold (see uArr in manFS) */
  const dock=[p.x,p.y,0],u=clamp((T-p.t0)/(p.t1-p.t0)),e=1-Math.pow(1-u,3.2),dv=norm([p.from[0]-p.x,p.from[1]-p.y,p.from[2]]),near=p.near||0.8;
  let pos=dock.map((v,i)=>v+dv[i]*near*(1-e)),q=mQm(mQ([0,0,1],p.rot),mQ(p.ax,(p.tw||0.24)*(1-e))),fly=u<1?1:0;
  if(!fly){const s=T-p.t1;pos[2]-=0.016*p.heavy*Math.exp(-s*4.2)*Math.sin(s*7.6);             // it lands with its weight: a little too far, and back
   for(const o of all)if(o!==p&&o.heavy>0.8&&T>o.t1&&!o.to){const v=T-o.t1;pos[2]-=0.004*o.heavy*Math.exp(-v*4.5)*Math.sin(v*8.5)}}   // and what is already there feels it
  if(T>p.rel){const s=T-p.rel,d=s-0.7*(1-Math.exp(-s/0.7));pos=pos.map((v,i)=>v+p.away[i]*p.v*d);q=mQm(q,mQ(p.ax2,p.w*d));fly=1}     // let go: no fall, only drift
  return{pos,q,home:clamp((T-p.t1)/0.3),fly}};
 const manHeat=(p,T)=>{let h=0;if(p.hot)h=T<p.t1?0.78:0.78*Math.exp(-(T-p.t1)/1.5);
  if(p.so)h=Math.max(h,(p.n==='A'?0.80:0.95)*ease((T-11.2)/1.5)*(p.n==='A'?1:1-ease((T-13.5)/1.5)));    // slowly, the upright S and the rosette are put back in the fire: so
  if(p.bang)h=Math.max(h,0.92*ease((T-12.22)/0.28)*(1-ease((T-13.0)/1.1)));    /* and for a breath, as his first word is sung, the arch and the knob at its foot: so! */
  return h};
 // the camera: [aim x, aim y, how far, round, under(-) or over(+), roll].
 // (1 Jan, Laurie: no camera changes, peaceful, continuous, perhaps "a gradual start in macro on the rosette as it lands down".) ONE move, no cuts: it begins close on the place
 // where the rosette will be seated, a little to one side, and breathes out and round to square-on without ever turning back, so the frame grows to take in each thing as it comes home;
 // all of it is in view for "so", it holds, and drifts in a very little as the iron leaves. Monotone cubic between keys, so it never overshoots or reverses.
 const CAMK=[[0,0,0,6.4,0.40,-0.10,0.02],[4.0,0,0,6.8,0.36,-0.09,0.02],[6.1,0,-0.03,7.7,0.30,-0.07,0.015],[7.3,0,-0.10,9.5,0.24,-0.055,0.011],[8.6,0,-0.28,11.7,0.16,-0.03,0.006],[9.8,0,-0.55,13.5,0.08,0,0],[11.2,0,-0.8,15.0,0.02,0.02,0],[13.7,0,-0.8,15.1,0,0.02,0],[15.6,0,-0.12,13.6,0,0.05,0]];   /* from 9.8 the aim is a little low, so the whole mandala sits higher and clear of the words */
 const camSlopes=CAMK[0].slice(1).map((_,c)=>{const n=CAMK.length,h=[],d=[],m=new Array(n).fill(0);for(let i=0;i<n-1;i++){h.push(CAMK[i+1][0]-CAMK[i][0]);d.push((CAMK[i+1][c+1]-CAMK[i][c+1])/h[i])}
  for(let i=1;i<n-1;i++)if(d[i-1]*d[i]>0){const w1=2*h[i]+h[i-1],w2=h[i]+2*h[i-1];m[i]=(w1+w2)/(w1/d[i-1]+w2/d[i])}m[0]=d[0];m[n-1]=0;return m});
 const manCam=T=>{const n=CAMK.length;let i=0;while(i<n-2&&T>CAMK[i+1][0])i++;const t0=CAMK[i][0],h=CAMK[i+1][0]-t0,u=clamp((T-t0)/h),u2=u*u,u3=u2*u;
  return CAMK[0].slice(1).map((_,c)=>(2*u3-3*u2+1)*CAMK[i][c+1]+(u3-2*u2+u)*h*camSlopes[c][i]+(-2*u3+3*u2)*CAMK[i+1][c+1]+(u3-u2)*h*camSlopes[c][i+1])};
 // ---- four wings' worth of feathers: as each arch comes home a wing winds round it, like ivy round a rail, turning as it goes; they unwind and are gone before "so" is lit.
 // The feathers on the far side of the bar are drawn before the iron and those on the near side after it, so the coil really goes round
 // (31 Dec, Laurie: "The wing should come in sooner on the bar and stay on the bar of iron.") Each wing now belongs to its arch: it is already winding while the bar is
 // still in the air, it rides the bar's own turning and landing, stays coiled on it through "so", and leaves with it when the bar is let go.
 const qV=(q,v)=>{const[x,y,z,w]=q,ix=w*v[0]+y*v[2]-z*v[1],iy=w*v[1]+z*v[0]-x*v[2],iz=w*v[2]+x*v[1]-y*v[0],iw=-x*v[0]-y*v[1]-z*v[2];return[ix*w-iw*x-iy*z+iz*y,iy*w-iw*y-iz*x+ix*z,iz*w-iw*z-ix*y+iy*x]};
 let wingBars=null;const wingBar=j=>{if(!wingBars)wingBars=man.L.filter(p=>p.kissAt);return wingBars[j]};
 const wingPose=(T,j)=>{const p=wingBar(j),a=Math.PI-j*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a),t0=p.t1-1.6,tL=T-(p.w1||p.t1)+2.3,k=0.8+0.2*ease((T-t0)/2.1),fo=ease((T-p.t1-0.3)/1.5),st=manAt(p,Math.max(T,p.t0+0.01),man.L);
  const qd=mQ([0,0,1],p.rot),qr=mQm(st.q,[-qd[0],-qd[1],-qd[2],qd[3]]),R=v=>qV(qr,v),c0=[3.02*ca-p.x,3.02*sa-p.y,0],c=R(c0),C=[st.pos[0]+c[0],st.pos[1]+c[1],st.pos[2]+c[2]];
  /* (1 Jan) the landing carries through the wing: it swings on a little past where it will rest, and comes back, twice, smaller; at rest it breathes, each wing in its own time;
     and it lifts in the warm air when the iron under it, or the rosette, is hot */
  const sl=T-p.t1,ring=sl>0?Math.exp(-sl*1.9)*Math.sin(sl*6.4):0,br=fo*(0.022*Math.sin(T*0.93+j*1.7)+0.012*Math.sin(T*1.61+j*2.9)),warmth=fo*Math.min(1,0.9*manHeat(p,T)+0.35*manHeat(man.L[1],T)*(T<p.rel?1:0));
  const c1=R([2.67*ca-p.x,2.67*sa-p.y,0]);
  return{C,C0:[st.pos[0]+c1[0],st.pos[1]+c1[1],st.pos[2]+c1[2]],A:R([-sa,ca,0]),E1:R([0,0,1]),r0:0.72+0.9*(1-k)-0.26*fo+0.05*warmth,b:0,pitch:0.95,th0:-1.2+2.6*k+0.25*Math.min(tL,5.5)+0.05*Math.max(0,tL-5.5)+0.10*ring,dir:1,
   splay:0.42+0.5*(1-k)-0.30*fo+0.16*ring+br+0.13*warmth,spread:0.2+0.8*k+0.5*br,curl:-0.2-0.22*ring+0.10*warmth,h0:-2.8-1.5*(1-k),size:4.4-1.5*fo,flutter:0.5-0.22*fo+0.25*warmth,lit:ease((T-t0)/0.9)*(1-ease((T-(j===3?13.9:14.4))/1.0)),seed:j+1,bar:st.pos}};
 const wingsNow=T=>{const o=[];if(T<4.9||T>15.45||typeof feathers==='undefined'||!feathers.ok)return o;for(let j=0;j<4;j++){const p=wingBar(j);if(T<p.t1-1.6)continue;const q=wingPose(T,j);q.prev=wingPose(T-0.33,j);const g=clamp((T-p.t1+1.6)/2.0);   /* the wing forms on its bar: each feather grows from its root, the ones nearest the shaft first */
  for(const f of feathers.evalWing(q)){if(g<1){const sp=clamp((f.fl/q.flutter-0.4)/0.8),a=clamp((g-sp*0.55)/0.45),gr=a*a*(3-2*a);if(gr<0.02)continue;f.L*=gr;f.W*=0.35+0.65*gr;f.lit*=Math.min(1,gr*5)}f.bar=q.bar;f.barN=q.E1;o.push(f)}}return o};
 // ---- the owl: for one beat in the drums the bench looks back at us. Its two wheels are a barn owl's eyes, the rosettes their dark pupils; two crest scrolls are its brows,
 // the two arches the cheeks that close the heart of its face at the chin, an S the beak, a knob the chin. Cream paint and rust are a barn owl's colours already. It tilts its head. The pan is behind it: the pale of its face.
 const owlOn=T=>typeof bareNow==='function'?bareNow(T)===2:(T>=216.03&&T<216.85);
 const OWL=[[0,'KB',-2.75,0.6,0,0,0],[0,'KB',2.75,0.6,3.1416,0,0],[0,'A',-2.75,0.6,0,1,72],[0,'B',2.75,0.6,0.4,1,72],[0,'L1',-2.9,3.35,0.42,0,0],[0,'R1',2.9,3.35,-0.42,0,0],[1,'ARC1',-2.75,-2.85,2.44,0,0],[1,'ARC2',2.75,-2.85,-2.44,0,0],[0,'S3',0,-1.3,0,1,30],[0,'DOT',0,-5.6,0,1,22]]
  .map(([s,n,x,y,rot,bare,td],i)=>({s,n,x,y,rot,bare,td,seed:i*1.37+0.5,heavy:0,t0:0,t1:0,rel:1e9}));
 const owlEyes=(T,w,h)=>{if(!man||!owlOn(T))return[];const c=openingCam(T,w,h),U=Math.min(w,h),V=c.VP;return[-2.75,2.75].map(x=>{const y=0.6,cw=V[3]*x+V[7]*y+V[15];return[(V[0]*x+V[4]*y+V[12])/cw*w/2/U,(V[1]*x+V[5]*y+V[13])/cw*h/2/U,2.45*c.F/c.dist]})};
 const openingCam=(T,w,h)=>{const intro=T<15.6,end=T>END0,owl=!intro&&!end&&owlOn(T);if(!man||(!intro&&!end&&!owl))return{on:false};const U=Math.min(w,h),F=1.4,cy=owl?potAt[1]:intro?-0.03:-0.05,cx=owl?potAt[0]:0;
  let knock=0;if(intro)for(const p of man.L)if(p.heavy>0.8&&T>p.t1&&!p.to){const s=T-p.t1;knock+=p.heavy*Math.exp(-s*7)*Math.sin(s*31)}       // the camera feels the heavy pieces land
  const ou=clamp((T-216.03)/0.82),[ax,ay,dist,yaw,el,roll,fo]=intro?manCam(T):owl?[0,-0.5,21.6-0.8*ou,0.10-0.2*ease(ou),0.03,-0.07+0.19*ease(ou*1.3)]:[0.2*Math.sin((T-268)*0.21),0,25.4-0.29*(T-END0),0.02+0.05*Math.sin((T-268)*0.23),0.03,0.012*Math.sin((T-268)*0.4)],hand=0.003*Math.sin(T*1.3)+0.002*Math.sin(T*2.9+1)+(intro?0:0.004)*knock;
  const eye=[ax+dist*Math.sin(yaw)*Math.cos(el),ay+dist*Math.sin(el)+(intro?0:0.01)*knock,dist*Math.cos(yaw)*Math.cos(el)];
  const fw=norm([ax-eye[0],ay-eye[1],-eye[2]]),r0=norm(cross(fw,[0,1,0])),u0=cross(r0,fw),cr=Math.cos(roll+hand),sr=Math.sin(roll+hand),rt=add(mul(r0,cr),u0,sr),up_=add(mul(u0,cr),r0,-sr);
  const sx=F*U*2/w,sy=F*U*2/h,oy=cy*U*2/h,ox=cx*U*2/w,nr=0.15,fr=90,za=(fr+nr)/(fr-nr),zb=-2*fr*nr/(fr-nr),e=[-dot(rt,eye),-dot(up_,eye),-dot(fw,eye)];
  const VP=new Float32Array([sx*rt[0]+ox*fw[0],sy*up_[0]+oy*fw[0],za*fw[0],fw[0],sx*rt[1]+ox*fw[1],sy*up_[1]+oy*fw[1],za*fw[1],fw[1],sx*rt[2]+ox*fw[2],sy*up_[2]+oy*fw[2],za*fw[2],fw[2],sx*e[0]+ox*e[2],sy*e[1]+oy*e[2],za*e[2]+zb,e[2]]);
  return{on:true,owl,VP,eye,fw,rt,up:up_,dist,focus:fo||dist,F,cy}};
 const opening=(w,h)=>{const T=sT;if(!man||(flight!=='score'&&flight!=='free'))return;const intro=T<15.6,end=T>END0,owl=!intro&&!end&&owlOn(T);if(!intro&&!end&&!owl)return;if(intro&&T<0.12)return;   /* before the song runs (the page waiting for a touch) there is only the night */
  const U=Math.min(w,h),F=1.4,cy=owl?potAt[1]:intro?-0.03:-0.05;
  if(!man.fb||man.fb.w!==w||man.fb.h!==h){if(man.fb){gl.deleteTexture(man.fb.t);gl.deleteTexture(man.fb.c);gl.deleteRenderbuffer(man.fb.d);gl.deleteFramebuffer(man.fb.f)}
   const was=gl.getParameter(gl.FRAMEBUFFER_BINDING),mkT=(unit,fmt,ifmt)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,ifmt,w,h,0,fmt,gl.UNSIGNED_BYTE,null);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);return t};
   const t=mkT(11,gl.RGBA,gl.RGBA8),c=mkT(9,gl.RED,gl.R8),d=gl.createRenderbuffer(),f=gl.createFramebuffer();gl.activeTexture(gl.TEXTURE0);
   gl.bindRenderbuffer(gl.RENDERBUFFER,d);gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT1,gl.TEXTURE_2D,c,0);
   gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,d);gl.bindFramebuffer(gl.FRAMEBUFFER,was);man.fb={t,c,d,f,w,h}}
  const list=owl?OWL:intro?man.L:man.B,st=owl?OWL.map(p=>({pos:[p.x,p.y,0],q:mQ([0,0,1],p.rot),home:1,fly:0})):end?list.map((p,i)=>endAt(p,i,T,nestFor(w,h))):list.map(p=>manAt(p,T,list));
  const cam=openingCam(T,w,h),{VP,eye,dist,focus}=cam;
  // what is hot, and where: it lights its neighbours
  let hs=0;const hp=[0,0,0],heat=list.map((p,i)=>{if(!st[i]||!intro)return[0,0];const v=manHeat(p,T),k2=p.melt?clamp((T-p.g0)/p.dg):0,kin=p.to?1:clamp((T-p.t0)/(0.92*(p.t1-p.t0))),mA=Math.pow(1-kin,1.7),m=Math.max(k2*k2*(3-2*k2),mA),wg=Math.max(0,v-0.15)*(p.amb||0.5)*(1-m);hs+=wg;for(let j=0;j<3;j++)hp[j]+=wg*st[i].pos[j];return[v,m,mA>0.001?1:0]});
  // where iron has met iron: the rosette in the wheel on the beat, then each arch as it touches the rim. Heat creeps out from there, the oxide ahead of it
  const ign=new Float32Array(20),ignH=new Float32Array(5),ignT=new Float32Array(5);if(intro){const s=T-6.08;if(s>0){ign.set([0,0,Math.min(2.6,1.9+0.3*s),0.9*Math.exp(-s/1.7)],0);ignH[0]=1.0;ignT[0]=Math.min(1,s/3.6)}
   let n=1;for(const p of list)if(p.kissAt&&T>p.t1){const s=T-p.t1;ign.set([p.kissAt[0],p.kissAt[1],Math.min(0.8,0.25+0.35*s),0.7*Math.exp(-s/0.9)],n*4);ignH[n]=0.7;ignT[n]=Math.min(0.8,s/2.6);n++}}
  const soK=intro?ease((T-11.3)/1.2)*(1-ease((T-13.3)/0.9)):0,up=intro?ease((T-0.1)/1.2):owl?1.7:ease((T-END0)/0.3),nestK=end?ease((T-270.8)/2.6):0,dustK=end?ease((T-268.3)/1.2):0,out=intro?1-ease((T-15.0)/0.5):1,was=gl.getParameter(gl.FRAMEBUFFER_BINDING);
  const leaves=intro&&T>0.6&&S.leaves===1;   /* 1 Jan: the beech is out (Laurie: not well rendered, bouncing; fewer things). stage.settings.leaves=1 brings it back */
  if(leaves){let Q=man.P2.sh;gl.bindFramebuffer(gl.FRAMEBUFFER,man.shF);gl.viewport(0,0,256,256);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.useProgram(Q.p);let at=-1;
   list.forEach((p,i)=>{const s=st[i];if(!s||p.to||Math.abs(s.pos[2])>3)return;const S=man.src[p.s],g=S.p[p.n];if(at!==p.s){at=p.s;gl.bindVertexArray(S.vao);gl.bindBuffer(gl.ARRAY_BUFFER,S.vb)}gl.vertexAttribPointer(0,4,gl.SHORT,false,16,g.v);gl.vertexAttribPointer(1,4,gl.SHORT,false,16,g.v+8);
    s.M=s.M||mM(s.q,s.pos);gl.uniformMatrix4fv(Q.u('M'),false,s.M);gl.uniform1f(Q.u('uA'),1-clamp((Math.abs(s.pos[2])-0.2)/2.8));gl.drawElements(gl.TRIANGLES,g.ni,gl.UNSIGNED_SHORT,g.i)});
   gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,man.shT);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0)}
  gl.bindFramebuffer(gl.FRAMEBUFFER,man.fb.f);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.depthMask(true);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  const wf=intro?(1-0.35*ease((T-10.3)/1.0))*(1-0.55*ease((T-13.2)/0.8)):1,wingF=intro?wingsNow(T):[],wingO={T,L:norm([moonAt[0]*0.55,0.88,0.32]),up:[0,1,0],moonI:1.8*up*(1-0.45*soK)*wf,amb:[0.060*wf,0.082*wf,0.135*wf],glowC:[1,0.52,0.18],glow:1.25*Math.min(1.3,hs),C:hs>0?[hp[0]/hs,hp[1]/hs,0.5]:[0,0,0.5],R:3.2,gain:1,focus,ap:dist<8?5:1,
   bars:intro?[0,1,2,3].map(j=>{const q=wingPose(T,j);return{P:q.C,D:q.A,r:0.16,half:3.3}}):[]},
   wingDraw=front=>{const l=wingF.filter(f=>{const m=[0,1,2].map(i=>f.P[i]+f.Y[i]*f.L*0.5-f.bar[i]),e=[0,1,2].map(i=>eye[i]-f.bar[i]);return((m[0]*f.barN[0]+m[1]*f.barN[1]+m[2]*f.barN[2])*(e[0]*f.barN[0]+e[1]*f.barN[1]+e[2]*f.barN[2])>0)===front});if(!l.length)return;gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);feathers.draw({VP,eye},[],l,wingO);
    gl.bindFramebuffer(gl.FRAMEBUFFER,man.fb.f);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)};
  wingDraw(false);
  if(owl&&typeof feathers!=='undefined'&&feathers.ok){gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);gl.depthMask(false);gl.disable(gl.DEPTH_TEST);
   feathers.draw({VP,eye},[],man.RUFF.map(f=>feathers.one(f)),{T,L:norm([moonAt[0]*0.5,0.80,0.56]),up:[0,1,0],moonI:1.25,amb:[0.05,0.066,0.105],glowC:[1,0.5,0.16],glow:0.9,C:[0,-0.5,0.8],R:6,gain:1});
   gl.bindFramebuffer(gl.FRAMEBUFFER,man.fb.f);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1]);gl.depthMask(true);gl.enable(gl.DEPTH_TEST);gl.disable(gl.BLEND)}
  gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,man.relief);gl.activeTexture(gl.TEXTURE0);
  let Q=P.man;gl.useProgram(Q.p);gl.uniformMatrix4fv(Q.u('VP'),false,VP);gl.uniform1f(Q.u('T'),T);gl.uniform3fv(Q.u('uEye'),eye);gl.uniform3fv(Q.u('uL'),norm([moonAt[0]*0.55,0.88,0.32]));
  gl.uniform2f(Q.u('uMoonW'),moonAt[0]*13.8/F,(-moonAt[1]-cy)*13.8/F);gl.uniform1i(Q.u('uRelief'),9);const done=intro?ease((T-10.75)/0.4)*(1-ease((T-11.4)/0.6)):0;gl.uniform1f(Q.u('uKey'),up*(1.35+0.5*done-1.05*soK)*(1-0.30*nestK));gl.uniform1f(Q.u('uEnd'),end?1:0);gl.uniform1f(Q.u('uErode'),0.13);gl.uniform1f(Q.u('uRim'),end?0.10+0.9*nestK:0);if(end){gl.uniform4fv(Q.u('uBurn[0]'),new Float32Array(BURN.flat()));gl.uniform4fv(Q.u('uRip[0]'),new Float32Array(RIP.flat()))}gl.uniform1f(Q.u('uShaft'),intro?0.8-0.3*done:0.45);gl.uniform3f(Q.u('uMoonS'),w/2+moonAt[0]*U,h/2-moonAt[1]*U,U);
  gl.uniform4fv(Q.u('uIgn[0]'),ign);gl.uniform1fv(Q.u('uIgnH[0]'),ignH);gl.uniform1fv(Q.u('uIgnT[0]'),ignT);gl.uniform1f(Q.u('uFocus'),focus);gl.uniform2f(Q.u('uFog'),intro?18:28,intro?0.17:0.065);
  const amb=Math.min(1.3,hs*0.55),potW=[potAt[0]*dist/F,(potAt[1]-cy)*dist/F,1.4];if(end){{const ka=dustK*(1.5+3.5*nestK);gl.uniform3f(Q.u('uAmb'),0.9*ka,0.86*ka,0.78*ka)}gl.uniform3fv(Q.u('uAmbAt'),potW);gl.uniform1f(Q.u('uCaus'),0.45*dustK)}else{gl.uniform3f(Q.u('uAmb'),1.3*amb,0.47*amb,0.09*amb);gl.uniform3f(Q.u('uAmbAt'),hs>0?hp[0]/hs:0,hs>0?hp[1]/hs:0,hs>0?hp[2]/hs:0);gl.uniform1f(Q.u('uCaus'),Math.min(1.3,amb*1.2))}
  const each=(Q,fn)=>{let at=-1;list.forEach((p,i)=>{const s=st[i];if(!s||heat[i][1]>=0.995)return;const S=man.src[p.s],g=S.p[p.n];if(at!==p.s){at=p.s;gl.bindVertexArray(S.vao);gl.bindBuffer(gl.ARRAY_BUFFER,S.vb)}
   gl.vertexAttribPointer(0,4,gl.SHORT,false,16,g.v);gl.vertexAttribPointer(1,4,gl.SHORT,false,16,g.v+8);s.M=s.M||mM(s.q,s.pos);gl.uniformMatrix4fv(Q.u('M'),false,s.M);gl.uniform1f(Q.u('uSeed'),p.seed);fn(p,g,heat[i],s)})};
  const close=dist<6;
  each(Q,(p,g,[v,m,arr],s)=>{gl.uniform3f(Q.u('at_'),p.x,p.y,p.rot);gl.uniform1f(Q.u('uArr'),arr||0);gl.uniform1f(Q.u('uHm'),g.hm||0.05);gl.uniform1i(Q.u('uIron'),p.s?10:8);gl.uniform1f(Q.u('uRel'),p.s?0:1);gl.uniform3f(Q.u('uTx'),s.M[0],s.M[1],s.M[2]);gl.uniform3f(Q.u('uTy'),s.M[4],s.M[5],s.M[6]);
   gl.uniform1f(Q.u('uDim'),p.to?0.3:1);gl.uniform1f(Q.u('uFoc'),intro&&!p.to?Math.max((1-0.55*ease((T-p.t1-0.6)/1.6))*(p.melt?1:1-0.6*ease((T-13.2)/0.8)),Math.min(1,v*1.6)):1);gl.uniform1f(Q.u('uHeat'),v);gl.uniform1f(Q.u('uMelt'),m);gl.uniform1f(Q.u('uBare'),p.bare);gl.uniform1f(Q.u('uTd'),p.td);gl.uniform1f(Q.u('uHome'),s.home);
   const thn=m>0&&man.thin&&man.thin[p.n];gl.uniform1i(Q.u('uThin'),10);gl.uniform1f(Q.u('uThinOn'),thn?1:0);if(m>0)gl.uniform3f(Q.u('uVo'),vE,vP,vB);if(thn){gl.activeTexture(gl.TEXTURE10);gl.bindTexture(gl.TEXTURE_2D,thn.t);gl.uniform4fv(Q.u('uThinR'),thn.r);gl.uniform3f(Q.u('uVo'),vE,vP,vB)}
   gl.uniform1f(Q.u('uSide'),1);gl.drawElements(gl.TRIANGLES,g.ni,gl.UNSIGNED_SHORT,g.i);if(s.fly||close||m>0){gl.uniform1f(Q.u('uSide'),-1);gl.drawElements(gl.TRIANGLES,g.ni,gl.UNSIGNED_SHORT,g.i)}
   if(thn){gl.bindTexture(gl.TEXTURE_2D,man.archT);gl.activeTexture(gl.TEXTURE0)}});
  if(leaves){ // the sprays: what the iron rests on. They give under each landing, lean from what passes, and curl and turn copper near the rosette
   const imp=new Float32Array(32),gust=new Float32Array(16);let n=0,m=0;
   list.forEach((p,i)=>{const s=st[i];if(!s||p.to)return;if(p.heavy>0.4&&T>p.t1&&n<8){const v=T-p.t1,hold=1-ease((T-p.rel)/0.5);imp.set([p.x,p.y,p.heavy*0.20*Math.exp(-v*3.2)*Math.cos(v*10)*hold,p.heavy*0.05*(1-Math.exp(-v*2))*hold],n*4);n++}
    else if(s.fly&&s.pos[2]<5&&s.pos[2]>-4&&m<4){gust.set([s.pos[0],s.pos[1],s.pos[2],0.5+0.5*p.heavy],m*4);m++}});
   const ro=st[1],fire=ro?[ro.pos[0],ro.pos[1],ro.pos[2],heat[1][0]*(1-heat[1][1])]:[0,0,0,0],scorch=clamp((T-6.08)/3.5)*0.75+0.25*soK;
   gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,man.shT);gl.activeTexture(gl.TEXTURE0);
   for(const[Q,stem]of[[man.P2.stem,1],[man.P2.leaf,0]]){gl.useProgram(Q.p);gl.uniformMatrix4fv(Q.u('VP'),false,VP);gl.uniform1f(Q.u('T'),T);gl.uniform4fv(Q.u('uImp[0]'),imp);gl.uniform4fv(Q.u('uGust[0]'),gust);gl.uniform1f(Q.u('uGrowT'),T-0.6);gl.uniform1f(Q.u('uLeave'),T-13.5);
    gl.uniform1f(Q.u('uIronK'),0);gl.uniform3fv(Q.u('uEye'),eye);gl.uniform3fv(Q.u('uL'),norm([moonAt[0]*0.5,0.80,0.56]));gl.uniform4fv(Q.u('uFire'),fire);gl.uniform2f(Q.u('uFog'),18,0.17);gl.uniform1f(Q.u('uKey'),up*(1.35-1.0*soK));gl.uniform1f(Q.u('uFocus'),focus);
    if(stem){gl.bindVertexArray(man.stemVao);gl.drawElements(gl.TRIANGLES,man.nStemI,gl.UNSIGNED_SHORT,0)}
    else{gl.uniform1f(Q.u('uScorch'),scorch);gl.uniform1i(Q.u('uSh'),9);gl.uniform1f(Q.u('uShOn'),1);gl.uniform3f(Q.u('uMoonS'),w/2+moonAt[0]*U,h/2-moonAt[1]*U,U);gl.bindVertexArray(man.leafVao);gl.drawElementsInstanced(gl.TRIANGLES,man.nLeafI,gl.UNSIGNED_SHORT,0,man.nLeaf)}}
   gl.bindVertexArray(emptyVAO)}
  wingDraw(true);
  if(owl){Q=man.P2.leaf;gl.useProgram(Q.p);gl.uniformMatrix4fv(Q.u('VP'),false,VP);gl.uniform1f(Q.u('T'),T);gl.uniform4fv(Q.u('uImp[0]'),new Float32Array(32));gl.uniform4fv(Q.u('uGust[0]'),new Float32Array(16));gl.uniform1f(Q.u('uGrowT'),100);gl.uniform1f(Q.u('uLeave'),-100);
   gl.uniform1f(Q.u('uIronK'),1);gl.uniform1f(Q.u('uHotK'),0.8+0.2*Math.sin(T*23));gl.uniform3fv(Q.u('uEye'),eye);gl.uniform3fv(Q.u('uL'),norm([moonAt[0]*0.5,0.80,0.56]));gl.uniform4f(Q.u('uFire'),0,0,0,0);gl.uniform2f(Q.u('uFog'),28,0.065);gl.uniform1f(Q.u('uKey'),up*1.35);gl.uniform1f(Q.u('uFocus'),focus);
   gl.uniform1f(Q.u('uScorch'),0);gl.uniform1i(Q.u('uSh'),9);gl.uniform1f(Q.u('uShOn'),0);gl.uniform3f(Q.u('uMoonS'),w/2+moonAt[0]*U,h/2-moonAt[1]*U,U);gl.bindVertexArray(man.owlVao);gl.drawElementsInstanced(gl.TRIANGLES,man.nLeafI,gl.UNSIGNED_SHORT,0,man.nOwl);gl.bindVertexArray(emptyVAO)}
  if(intro){Q=man.P2.spark;gl.useProgram(Q.p);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.uniformMatrix4fv(Q.u('VP'),false,VP);gl.uniform1f(Q.u('T'),T);gl.uniform1f(Q.u('uPx'),U);
   each(Q,(p,g,[v,m],s)=>{const land=p.heavy>0.8&&T>p.t1&&T<p.t1+2.4&&!p.to,amt=land?1:Math.min(1,m*(1-m)*5+(p.hot&&s.fly?0.35:0));if(amt<0.03)return;gl.uniform1f(Q.u('uAmt'),amt);gl.uniform1f(Q.u('uT0'),land?p.t1:0);gl.drawArrays(gl.POINTS,0,g.nv)});
   gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])}
  if(end&&T>BURN[0][2]){Q=man.P2.ash;gl.useProgram(Q.p);gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.NONE]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.uniformMatrix4fv(Q.u('VP'),false,VP);gl.uniform1f(Q.u('T'),T);gl.uniform1f(Q.u('uPx'),U);
   gl.uniform4fv(Q.u('uBurn[0]'),new Float32Array(BURN.flat()));gl.uniform3f(Q.u('uC'),potW[0],potW[1],-1.5);{const N=nestFor(w,h);gl.uniform4f(Q.u('uN'),N.c[0],N.c[1],N.a,N.b)}
   each(Q,(p,g)=>{gl.uniform3f(Q.u('at_'),p.x,p.y,p.rot);gl.drawArrays(gl.POINTS,0,g.nv)});gl.drawBuffers([gl.COLOR_ATTACHMENT0,gl.COLOR_ATTACHMENT1])}
  gl.depthMask(true);gl.disable(gl.DEPTH_TEST);gl.bindVertexArray(emptyVAO);
  gl.activeTexture(gl.TEXTURE11);gl.bindTexture(gl.TEXTURE_2D,man.fb.t);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE9);gl.bindTexture(gl.TEXTURE_2D,man.fb.c);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,was);gl.viewport(0,0,w,h);Q=man.P2.put;gl.useProgram(Q.p);gl.uniform1i(Q.u('uPic'),11);gl.uniform1i(Q.u('uCoc'),9);gl.uniform1f(Q.u('uAll'),out);gl.uniform1f(Q.u('uEdge'),owl?0.07:0);gl.uniform1f(Q.u('T'),T);gl.uniform1f(Q.u('uAir'),end?0.5*dustK*(1-nestK):Math.min(1,amb));{const ro=st[1]&&heat[1][0]>0.3?st[1].pos:null,hx=ro?ro[0]:0,hy=ro?ro[1]:0,hz=ro?ro[2]:0,cw=VP[3]*hx+VP[7]*hy+VP[11]*hz+VP[15],cx=(VP[0]*hx+VP[4]*hy+VP[8]*hz+VP[12])/cw,cyy=(VP[1]*hx+VP[5]*hy+VP[9]*hz+VP[13])/cw;gl.uniform3f(Q.u('uHotS'),cx*w/2/U,cyy*h/2/U,ro&&cw>0.3?Math.min(1,heat[1][0]*(1-heat[1][1]))*(0.4+0.5*soK):0)}
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.BLEND)};
 // ---- the coda, 242.6 to 268.6 s. After the last drum everything is dust; fire and sand make glass. Seven panes stand up out of the dust round the pot,
 // warm at the edges. Each tolling stroke rings them like bowed plates: burning sand runs to the lines that stay still, a film on the glass shifts colour with the figure,
 // and in each pane lives a skewed kaleidoscope of the pot. On the third stroke the figure becomes barbs, the glass becomes the barn owl's feathers, and they lie back down.
 let codaP=null;try{codaP=mk(codaVS,codaFS)}catch(e){console.warn('coda',String(e).slice(0,600))}
 const CODA=[242.6,268.6],TOLL=[246.5,251.99,257.49];let codaG=null;
 const codaMake=()=>{const a0=AZ0+AZV*259.1,toCam=norm(sub(orbitEye(a0,0,1),C)),side=cross(up,toCam),L=[];
  [180,137,-137,94,-94,55,-55].forEach((deg,i)=>{const ph=deg*Math.PI/180,d=add(mul(toCam,Math.cos(ph)),side,Math.sin(ph)),hh=n=>{const v=Math.sin((i+1)*12.9898+n*78.233)*43758.5453;return v-Math.floor(v)};
   L.push({d,tan:cross(up,d),W:0.62+0.14*hh(1),H:1.10+0.30*hh(2),lean:0.24+0.20*hh(3),twist:(hh(4)-0.5)*0.9,ring:1.70+0.20*hh(5),seed:hh(6),order:[3,1,5,0,6,2,4][i],
    K:[[6.2,4.1,5],[7.4,4.9,3],[5.4,8.1,8],[6.7,4.5,5],[8.2,5.5,3],[5.9,8.9,8],[7.1,4.7,5]][i],shape:[1.5+1.6*hh(7),(hh(8)-0.5)*0.07,hh(9)>0.68?(hh(10)>0.5?1:-1)*(0.7+0.6*hh(11)):0]})});
  const lut=Uint8Array.from(atob('//////////////////////////////////////////////////////////////////////j////i7ur/0NrW/8DKxf+zvbf/qbGq/6Con/+YoJb/kpqO/46Uh/+KkID/h4x7/4WJdv+Eh3H/g4Vt/4KDaf+CgmX/goBh/4J/Xf////////////////////////////////////////////////////////////////////z////h/+3syf/a2LX/ycej/7y5k/+wrYX/p6J4/5+Zbf+ZkWP/k4pa/4+EUv+Lf0v/iHpE/4Z2Pv+Ecjn/gm4z/4BrLv9/Zyr/fmQl//////////////////////////////////////////////////////////T////S////tf//8pz/7NqF/9jGcv/HtGD/uaRS/62WRf+jijr/mn8w/5J1KP+MbCD/hmUa/4FeFf99VxD/eVEM/3VLCP9yRgb/b0ED/2w8Af9pOAD/////////////////////////////////////////4P///7X///+R////c////1r//+ZG//nKNf/isif/zZwc/7yJFP+teQ3/oGoI/5RdBP+KUgH/gUcA/3g+AP9xNgD/ai8A/2MpAP9eIwD/WB4C/1MZBP9OFQf/SREK/0QNDv///////////////////7L///94////UP///zX///8h////FP///wv//9kF//+2Af//mQD/6X8A/9BpAP+6VwH/pkcD/5U5Bv+FLgj/dyQL/2scDv9fFhH/VRAV/0wLGP9EBxz/PAQh/zUCJv8vACv/KQAw/yMANv8eAD3/GABD////////////////////vf///5P///94///pZv//uVv//5JT//9xTv//V0r//0JI/94wRv++I0b/ohhF/4kQRf90CUX/YQVG/1EBR/9DAEj/NwBK/y0ATP8kAE//HABS/xUAVv8QAFr/CgJe/wYEY/8CB2f/AApt/wAOcv8AE3b/////////////9f///6P///9s////SP///y7///8d////Ef//4wn1/7cE3/+RAc3/cgC+/1gAsf9DAKb/MgGd/yQDlf8YBY//DweL/wgJh/8CDIX/AA+D/wASg/8AFoP/ABmD/wAdhP8AIob/ACeH/wAsiP8AMon/ADmJ/wA/if/////////////j////nv//4HX//6Nb//91S///UEH//zQ6//8fNv//DjT//wIz//8AMv//ADL1/wAy4v8AM9P/ADTF/wA1uv8ANrH/ADiq/wA6pP8APJ7/AD+a/wBDlv8ARpP/AEuP/wBQjP8AVYj/A1qE/whgf/8NZXr/E2t0//////+O////Ff///wD///8A////AP///wD///8A5f//AMz//wC4//8Ap///AJr//wCP//8Ahv//AH/3/wB55P8AdNP/AHHF/wBuuP8AbK3/BGyj/whsmv8LbZL/D2+J/xRxgf8Yc3n/HnZw/yN5Z/8qfF7/MH9V/ziCS/9AhEL////////////w////mf///2X///9G////NP///yr///8l////Iv///yH///8i7///I9z//yTL//8mve//J7HY/ymnxf8qn7P/LJmj/y6UlP8wkYb/M455/zaNbP86jGD/P4tU/0SLSP9Kij3/UIkz/1eIKf9ehyD/ZoQX/26BEP/////////////////////////////////s////y////7L///+f////kP///4X///97////dPXl/23jyv9o07H/ZMaa/2G7hv9gsnP/X6ph/1+kUf9gnkP/Y5k2/2aUKv9qjx//b4oW/3WFD/96fwn/gHkF/4ZyAv+MagL/kWID///////////////////////////////////////////////////////n////0v/j/8H/wP+y/6H/pvWF/53jbf+V0lf/j8RE/4u3NP+JrCb/iKEb/4mXEv+KjQv/jYQG/496BP+TcAP/lmYE/5hcB/+bUgz/nEgS/5w+Gv+cNCP///////////////////////////////////////////////H////F////nv///33/8v9g/+D/Sf/R9DX/xd0m/7zJGv+1thH/sKUL/62VCP+qhgf/qXgH/6hqCv+nXQ7/plEU/6RFG/+iOSP/ni8s/5olN/+UHEH/jRRM/4QNV///////////////////////////////6////7f///+N////a////1D///87////K////yD///QY//nXFP/rvBL/36QS/9aPFP/Oexj/xmkd/8BYI/+5SSr/sjsy/6ovOv+iJEP/mRpM/48SVv+EC1//eAZo/2oDcP9cAnf/TQJ9////////////////////9P///7f///+L////bf///1f///9I////P////zn///83///bN///ujj//5w7//+CP//3a0T/51ZJ/9dETv/JNFT/uida/6wcYP+dE2f/jQxt/34Hc/9uBHj/XQJ9/00Dgf89BoP/LAqE/x0Rgv8OGX///////////////////////////////9/////E////sf///6P///2Z///Sk///rI7//4uL//9uif//Voj//0KH/+4xh//WI4j/vhiI/6cPif+RCor/fAaL/2cFjP9UBoz/QQiM/y8Miv8eEof/DxqC/wEjfP8ALXT/ADdq/wBDX////////////////////////////////////////+f///+5////k////3L+//9X7///QeH//y/V//4hy//aF8L/uRC6/5sMs/9+C63/ZAun/00Nof83EZv/JBeU/xIejf8DJoT/AC96/wA4b/8AQ2T/AE1X/wBYSv8AYT3/AGsx/////////////////////////////9L///+i////ff///1////9H////Nv///yn///0g///PG///phjv/4IY3v9iGs//RR7A/y0is/8YKKX/By+Y/wA3i/8AP33/AEhv/wBRYP8AWlL/AGJE/wBqN/8AcSv/AHch/wB7Gf8KfhP////////////////////////E////lv///3b///9f////T////0T//9w+//+qO///fjr//1k7//85PvD/H0LY/wpHwv8ATK3/AFKZ/wBYhv8AX3P/AGVi/wBrUf8AcUL/AHY0/wB6KP8Afh7/A4AX/xKAEv8ifhH/NXsT/0d1GP////////////////////////H////L////sP//y53//5WR//9miP//QIP//yCA//8Hf///AH7t/wB/zv8AgLH/AIGX/wCDfv8AhGj/AIZU/wCIQ/8AiTT/AIkn/wCJHv8MiBf/G4UU/yuBE/89fBb/TnUb/2BsI/9yYy3/gVg5//////////////////L///+l////af///zr///8V////AP///wDv//8A4v//ANf7/wDN0/8AxbD/AL6Q/wC3dP8AsVz/AKxI/wCnN/8Aoir/DJwg/xmXGv8okBf/N4kX/0eBGv9YeCD/aG4o/3djMv+GVz3/kktI/5s/VP+hNF7///////////+7////W////x3///8A////AP///wD///8A////AP/7/wD/zv8A/6f/AP+F/wD3af8A51L/CNg//xXKMf8ivSf/L7Ah/z2kHv9LmR//WY0i/2eAKP90dC//gWc4/41aQv+XTUz/n0BX/6M0YP+lKWj/oiBu/5sZcf///////////9////+D////S////yv///8a////FP/w/xX/w/8a/5z/Iv99/yz/Y/82/0//Qf9A/0zxNv9W2zD/YcYt/2uzLf92ojD/gJE1/4qAPP+TcEP/nGFM/6NSVf+nRF3/qjdl/6ksa/+lInD/nhty/5IWcf+DFG7/cRVo///////////////////////u////x//6/6//zP+i/6b/m/+J/5j/cv+Y/2H/mv9V/53/Tf+g/En/pN9I/6fFSv+rrE3/r5ZS/7OCV/+2bl3/uF1k/7lMav+4Pm//tDFz/64mdv+lHnf/mBh1/4kVcf93FWr/Yhhh/0weVv82Jkv//////////////////////////////+v////H////rf///5n///+L////gv///33//Pt6//XYeP/uuXn/6Z56/+OFfP/ebn7/2FqA/9JJgv/KOYP/wC2D/7Mjgf+lHH3/kxh4/4AXcP9rGWb/VB5b/z4lT/8oLkP/FDg4/wNDL//////////////////////////////////////////1////4v///9P////I///uv///yLj//6ey//+Krf//cKj//1qk/+9Hn//fOJr/zSyU/7ojjf+lHYX/jxt7/3gcb/9gH2P/SCVW/zEtSf8cNj3/CkAy/wBKK/8AVCb/AF0l////////////////////////////////////////////////////////2P///7L7//+R7P//dN3//13Q//9Jw//4Orb/3S6p/8InnP+nIo7/jCF//3EjcP9WKGH/PS5S/yY2RP8SPzn/Akkv/wBSKf8AWib/AGEn/wBmK/8AaTL/////////////////////////////////////////////6P///77///+a////fP///2P///9Q7v//Qdf/8TbC/80wrf+rLZn/ii2F/2svcv9ONGD/NDtQ/x1CQv8KSzf/AFMu/wBbKf8AYSj/AGYq/wBpL/8Cajb/Emg//yVkSf///////////////////////////////////////9L///+r////jP///3L///9f////UP7//0ff/9dBwv+uPqf/hz6N/2VBd/9GRmL/K0xR/xVSQv8DWTf/AF8w/wBlLP8AaSz/AGwu/wBtNP8JbDz/GWhF/y1jTv9BXFb/VVNc///////////////////////////////////T////sP///5T///9/////cP///2X//99f2f+uW7f/g1uY/11cfv89X2f/ImNV/w1nRv8AbDv/AG81/wByMv8AdDL/AHQ1/wJyO/8Qb0L/ImpL/zVjUv9JWln/XFFe/21HX/96Pl7//////////////////////////////////9v///+/////q////5z//92S8f+oi8j/eoem/1OFiP8zhHD/GYRd/waETv8AhUT/AIQ9/wCEO/8Agjz/AH4//wp6RP8adEv/K2xS/z5kWP9RWl3/Y1Bg/3JGYP9+PV3/hTVY/4cvUf////////////////////////////////////////j//8/k//+Z1d7/a8m4/0XAmf8nuX//ELJr/wCsXP8Ap1L/AKFM/wCbSf8AlEr/CI1N/xaFUf8mfFb/N3Jc/0lnYP9bXGP/a1Fk/3hGYv+CPF7/hzRY/4guT/+DK0f/eio////////////////////////////////////////////////////////////////////////9/+z/5+vU/9TXwP/Ex6//t7mg/6ytk/+io4j/m5p+/5STdf+PjW3/i4dm/4iDYP+Ff1v/g3tW/4F4Uf+Adk3/f3NJ/35xRf9+b0H///////////////////////////////////////////////////////////////j////b///3wv/o36z/1cua/8S6if+2q3v/q59v/6GUZf+Zilz/koJU/4x7Tf+HdUb/g29B/39rPP98Zjj/eWI0/3dfMf91Wy7/c1gr/3JVKP////////////////////////////////////////////////////T////U////uP//9aD/+dqL/+LDev/OsGv/vZ5e/66QVP+ig0r/l3hD/45uPP+GZjb/f18y/3lYLv90Uyv/b04o/2tJJv9nRST/ZEIj/2E+Iv9eOyL/Wzgi//////////////////////////////////////////b////T////tv///53//+GI///Fdv/nrWf/z5lb/7uHUP+peEf/mmtA/41gOv+CVzb/eE8y/29IL/9oQi3/YTwr/1s4Kv9WNCr/UTEq/00uKv9JLCv/Riks/0IoLv8/JjD/////////////////////////////////////////3v///8H//+Oo///Fk//6qoH/3ZRz/8OBZv+scVz/mWNU/4lXTf96TUj/bkVE/2M+QP9aOD7/UjQ8/0swO/9FLTv/QCo7/zwoO/84Jzz/NCY9/zElP/8uJUD/KyVC/ykmRP////////////////////////////////////////T8///S3f//tcT/5Jyu/8aInP+sdo3/lmeA/4Nbdf9zUWz/ZUhl/1lBX/9PO1r/RzdW/0AzU/85MFH/NC5Q/zAtT/8sLE7/KSxO/ycsTv8lLE//Iy1P/yIvUP8hMFH/ITJS////////////////////////////////////////4f//7MP//8up8P+vlNf/loLB/4Jzr/9wZp//YlyS/1VUhv9LTX3/Qkd1/ztDb/81P2n/MDxl/yw7Yf8pOV7/Jzlc/yU5Wv8kOVj/IzpX/yM7Vv8jPVX/JD5U/yVAVP8mQlP//////////////////////////////////////+Lz///C1f//prv//4+m9/98lN3/bIXH/154tf9TbqX/SWWX/0Jei/87WIH/NlN5/zJQcv8vTWv/LUtm/yxKYv8rSV7/K0hb/ytIWP8rSVX/LUlT/y5KUf8wS0//MkxO/zRNTf/////////////////////////////////5////1f///7j4//+f3P//i8T//3qw6P9sn9D/YJG7/1aFqf9Pepr/SHKN/0Nrgf8/ZXj/PGBv/zpcaP85WWL/OFdd/zhVWP84VFX/OVNR/zpSTv88UUz/PlFK/0BRSP9CUEf/RFBG///////////////////////////////////////m////yf///7H9//+c4///i8zk/324y/9xp7b/aJij/2CMk/9ZgYb/VHl6/1BxcP9Na2j/S2Zh/0lhW/9IXlX/SFpR/0hYTv9IVkv/SVRI/0pSRv9LUUX/TE9E/01OQ/9PTUP////////////////////////////////////////////r////0P///7r49P+n3tj/l8e//4q0qv9/o5n/dZWJ/26JfP9nf3L/YnZo/15uYf9baFr/WGJV/1ZdUP9VWU3/VFZK/1NTR/9TUEb/Uk5E/1JMRP9SSkP/UklD/1JIQ//////////////////////////////////////////////////z////2v/m/8Tky/+yzLT/oreh/5SlkP+JloL/f4h2/3d9bP9wc2T/amtd/2ZkV/9iXlL/XllP/1tVTP9ZUUn/V05H/1VLRv9USUX/UkdF/1FFRf9QREX/TkNF////////////////////////////////////////////////////+//0/d3/2+HE/8bIrv+zs5z/o6CM/5WQf/+Kg3T/gHhr/3duY/9wZVz/al5X/2RZU/9gVFD/XE9N/1hMS/9VSUn/UkdI/1BFR/9OREf/TENG/0pCRv9JQUb////////////////////////////////////////////////////4///02//n2ML/z7+t/7uqnP+pmIz/mYmA/4x8df+BcWz/d2hk/29gXv9oWVn/YVRV/1xPUf9XTE//U0lM/1BGS/9NRUn/SkNI/0hCSP9GQkf/RUJH/0NCR/////////////////////////////////////////////////////n//+nd/+jOxf/Pt7D/uaOe/6aRj/+Wg4L/iHd3/3xsbv9yZGb/aVxg/2JXW/9bUlb/Vk5T/1FKUP9NSE7/SkZM/0dFSv9FREn/Q0NI/0JDSP9BQ0f/QENH/////////////////////////////////////////////////////f//4eH/4sfI/8iws/+ynaH/n42R/49/hP+BdHn/dWpw/2tiaP9jW2H/XFZc/1ZRV/9RTlP/TEtQ/0lJTv9GR0z/REZK/0JFSf9BREj/QERH/0BER/9AREf///////////////////////////////////////////////////r///Tc5P/Xw8v/vq61/6mbo/+XjJP/h36G/3pzev9vanH/ZWJp/11cYv9XV1z/UVJX/01PU/9JTFD/R0pO/0RITP9DR0r/QkZJ/0FFSP9BRUf/QEVH/0FFRv//////////////////////////////////////////////////+P//6Nzm/83DzP+1rrb/oZyk/4+MlP+Bf4b/dHR7/2prcf9hZGn/Wl1i/1RYXP9QVFf/TFBT/0lNUP9GS03/RUlL/0NISv9CR0j/QkZH/0JFR/9CRUb/QkVG//////////////////////////////////////////////////76///f3eb/xcTM/6+vtv+bnaT/i46U/32Bhv9ydnr/aG1w/2BlaP9ZXmH/VFlc/1BVV/9MUVP/SU5Q/0dMTf9GSkv/RUhJ/0RHSP9DRkf/Q0VH/0NFRv9DRUb/////////////////////////////////////////////////+Pz//9vf5v/Cx8z/rLG2/5qfo/+Kj5P/fYKF/3J3ev9obnD/YWZo/1pfYf9VWlv/UVVX/01RU/9LTlD/SExN/0dKS/9GSEn/RUdI/0RGR/9ERUf/REVG/0RFRv/////////////////////////////////////////////////4/v//2+Hm/8LIzP+ts7b/m6Cj/4uQk/9+g4X/c3h6/2pucP9iZmj/XF9h/1ZaW/9SVVb/TlFT/0xOT/9JTE3/SEpL/0ZISf9FR0j/RUZH/0RFR/9ERUf/RERG//////////////////////////////////////////////////v////e4uX/xcnM/7Cztv+doKP/jpGT/4CDhf91eHn/bG5w/2RmZ/9dX2H/V1pb/1NVVv9PUVL/TE5P/0lMTf9ISkv/RkhJ/0VHSP9ERkj/REVH/0RFR/9EREb//////////////////////////////////////////////////////+Pi5v/KyMz/tLK2/6Ggo/+RkJP/g4KF/3d3ef9tbnD/ZWZn/15fYP9YWVv/U1VW/09RUv9LTk//SUxN/0dKS/9GSEn/RUdI/0RGSP9ERUf/REVH/0RER////////////////////////////////////////////////////v//6eHn/8/Hzf+4sbb/pZ+j/5SPk/+FgYX/eXZ5/25tb/9lZWf/Xl9g/1dZWv9SVVb/TlFS/0pOT/9ITE3/RkpL/0VJSv9ER0n/Q0ZI/0NGR/9ERUf/REVH///////////////////////////////////////////////////8///v3+j/1MXO/7yvt/+onaT/lo2T/4eAhf96dXn/bmxv/2VkZ/9dXmD/Vlla/1FVVf9MUlL/SU9P/0ZMTP9ES0v/Q0lK/0NISf9DR0j/Q0ZI/0RFR/9FRUf///////////////////////////////////////////////////n///Xc6f/Yw87/wK24/6qbpP+YjJP/h3+F/3p0ef9ua2//ZGRm/1teX/9UWVn/T1VV/0pSUf9HT07/RU1M/0NLS/9CSkr/QkhJ/0NHSP9DRkj/REVH/0VFR///////////////////////////////////////////////////9v//+dnq/9zAz//Cq7j/rJmk/5iKk/+IfoX/eXN5/21rbv9iZGb/Wl5f/1JZWf9NVlT/SFJR/0VQTv9DTkz/QkxL/0FKSv9CSUn/QkhJ/0RGSP9FRUj/RkRH///////////////////////////////////////////////////z///91+v/377Q/8Spuf+tmKX/mYmT/4d9hf94c3j/a2pu/2FkZf9YXl7/UFpY/0tWVP9GU1D/Q1FO/0FOTP9ATUv/QEtK/0FJSf9CSEn/REdI/0VFSP9HREj///////////////////////////////////////////////////D////U7P/hvNH/xqe5/66Wpf+ZiJP/h3yE/3dyeP9qam3/X2Rl/1ZeXv9OWlj/SFdT/0RUUP9BUU7/QE9M/z9NS/9AS0r/QUpK/0JISf9ER0n/RkVI/0hESP//////////////////////////////////////////////////7v///9Ht/+O60f/Hpbn/rpWl/5iHk/+Fe4T/dnJ4/2hqbf9dZGT/U19d/0xaV/9GV1P/QlRQ/0BSTf8+UEz/Pk5L/z9MSv9BSkr/Q0lJ/0VHSf9HRUn/SURI///////////////////////////////////////////////////r////z+3/5LjS/8ekuv+uk6X/l4aT/4R6hP90cXf/Zmps/1tkZP9RX1z/SltX/0RYU/9AVU//PlNN/z1QTP89Tkv/P01K/0FLSv9DSUr/RUdJ/0hFSf9KREj//////////////////////////////////////////////////+n////N7v/lttL/x6K6/62Spf+WhZP/g3qD/3Jxd/9kamz/WWRj/09fXP9IW1b/Q1hS/z9WT/89U03/PFFM/z1PS/8+TUv/QUtK/0NJSv9GR0r/SUVJ/0tESP8='),c=>c.charCodeAt(0)),t=gl.createTexture();gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,32,64,0,gl.RGBA,gl.UNSIGNED_BYTE,lut);
  for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);gl.activeTexture(gl.TEXTURE0);
  return{L,lut:t,a:null,b:null}};
 const codaGlass=(w,h,scene,cam)=>{const x=sT;if(!codaP||flight!=='score'||x<CODA[0]||x>CODA[1])return;
  const G=codaG||(codaG=codaMake()),Q=codaP,U=Math.min(w,h);
  if(!G.a||G.a.w!==w||G.a.h!==h){for(const q of[G.a,G.b])if(q){gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f)}
   gl.activeTexture(gl.TEXTURE13);G.a=target(w,h);gl.activeTexture(gl.TEXTURE14);G.b=target(Math.max(2,w>>1),Math.max(2,h>>1));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
  const blit=q=>{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scene.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,q.f);gl.blitFramebuffer(0,0,w,h,0,0,q.w,q.h,gl.COLOR_BUFFER_BIT,q.w===w?gl.NEAREST:gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,w,h)};
  blit(G.a);blit(G.b);gl.activeTexture(gl.TEXTURE14);gl.bindTexture(gl.TEXTURE_2D,G.b.t);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE13);gl.bindTexture(gl.TEXTURE_2D,G.a.t);gl.activeTexture(gl.TEXTURE12);gl.bindTexture(gl.TEXTURE_2D,G.lut);
  // which stroke we are after, and how lately
  let fa=0,fb=0,since=9;TOLL.forEach((tt,i)=>{if(x>=tt){fa=i;fb=i+1;since=x-tt}});
  const rang=x>=TOLL[0],struck=rang?Math.exp(-since/2.4):0,thrown=rang?Math.exp(-since/0.8):0.5,fm=rang?ease(since/1.5):0;
  let sm=0;for(let i=0;i<12;i++)sm+=strS[i];sm/=12;
  const fe0=x-253.0,kal=(0.30*ease((x-247.2)/2.5)+0.70*ease((x-251.99)/1.6))*(1-ease((x-254.8)/3.4)),wake=ease((x-244.5)/3),ember=clamp(0.16+0.95*struck);
  const k=U/cam.f,Lm=norm(add(add(cam.fw,cam.right,moonAt[0]*k),cam.down,moonAt[1]*k)),solid=clamp(1-1.4*K('scatter',x))*K('fade',x);
  gl.useProgram(Q.p);gl.bindVertexArray(emptyVAO);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const f1=(n,a)=>gl.uniform1f(Q.u(n),a),f2=(n,a,b)=>gl.uniform2f(Q.u(n),a,b),f3=(n,v)=>gl.uniform3f(Q.u(n),v[0],v[1],v[2]);
  gl.uniform1i(Q.u('uLut'),12);gl.uniform1i(Q.u('uA'),13);gl.uniform1i(Q.u('uBl'),14);gl.uniformMatrix4fv(Q.u('view'),false,cam.V);f2('focal',cam.f,cam.f);f2('vp',w,h);
  f3('uEye',cam.eye);f3('uRt',cam.right);f3('uDn',cam.down);f3('uL',Lm);f3('uC',C);f3('uUp',up);f1('uR',R);f1('uFoc',cam.f);f1('uUmin',U);f1('T',x);
  f2('uPot',0.5+potAt[0]*U/w,0.5+potAt[1]*U/h);f1('uPotR',potAt[2]);f1('uSolid',solid);f1('uMoonI',moonsNow[0]);f1('uKal',kal);f1('uThrow',thrown);
  gl.uniform4f(Q.u('uFig'),fa,fb,fm,0);
  const list=G.L.map(p=>{const at=242.9+0.42*p.order,end=260.4+0.20*p.order,rise=ease((x-at)/2.6),fold=ease((x-end)/3.4),fe=S.paneFeathers===0?0:ease((fe0-0.22*p.order)/5.2);   /* 1 Jan, Laurie: "The grave stone runic kaladreo wonders to still become feathers": the panes do turn to feathers; only the wings' embrace is off */
   const lam=(Math.PI/2*(1-rise)+p.lean*rise)*(1-fold)+(Math.PI/2+0.03)*fold,Y=norm(add(mul(up,Math.cos(lam)),p.d,Math.sin(lam)));
   const X=rotAbout(p.tan,Y,(p.twist*rise+0.05*Math.sin(x*0.5+p.seed*6))*(1-fold)),N=cross(X,Y),B=add(add(C,p.d,p.ring*R),up,-0.04*R);
   const lit=ease((x-at)/0.9)*(1-ease((x-end-2.5)/0.9)),hot=x>at?Math.exp(-Math.max(0,x-at-0.6)/1.7):0,mid=add(B,Y,p.H*R),far=Math.hypot(...sub(mid,cam.eye));
   return{p,X,Y,N,B,lit,hot,fe,far}}).filter(q=>q.lit>0.004).sort((a,b)=>b.far-a.far);
  const potFar=Math.hypot(...sub(C,cam.eye));let again=false;
  for(const q of list){const p=q.p;
   if(!again&&q.far<potFar){again=true;blit(G.a)}                                    // the near panes see the far ones through themselves
   f3('uB',q.B);f3('uX',q.X);f3('uY',q.Y);f3('uN',q.N);gl.uniform4f(Q.u('uDim'),p.W,p.H,0,p.seed);gl.uniform3f(Q.u('uK'),p.K[0],p.K[1],p.K[2]);gl.uniform3f(Q.u('uShape'),p.shape[0],p.shape[1],p.shape[2]);
   const nv=dot(q.N,norm(sub(cam.eye,q.B)));f2('uSkew',0.55*nv+0.3*(p.seed-0.5),p.seed*0.4);                // the mirrors in each pane are sheared by the angle it is seen at
   f1('uFe',q.fe);f1('uSz',1+0.30*q.fe);f1('uSolid',q.hero?0:solid);f1('uBend',q.hero?2.6:1);f1('uHero',q.hero?1:0);f1('uLit',q.lit);f1('uHot',q.hot);f1('uFlip',q.hero?1:dot(q.N,p.d)>0?1:-1);
   f1('uVib',(0.22+1.3*struck+0.9*sm+0.6*vE)*(1-0.85*q.fe));f1('uWake',wake*(1-0.6*q.fe));f1('uEmber',ember*(1-0.7*q.fe));
   gl.drawArrays(gl.TRIANGLES,0,1152)}
  gl.disable(gl.BLEND);gl.activeTexture(gl.TEXTURE0)};

 // ---- feathers: the mesh, the wing, and where they are used
 let feaP=null;try{feaP=mk(feaVS,feaFS)}catch(e){console.warn('feather',String(e).slice(0,600))}
 const feathers=(()=>{const MAXF=3000,data=new Float32Array(MAXF*20),lerp=(a,b,k)=>a+(b-a)*k,D=Math.PI/180;
  const hh=(a,b)=>{const v=Math.sin(a*12.9898+b*78.233)*43758.5453;return v-Math.floor(v)};
  let vao=null,buf=null;
  if(feaP){const was=gl.getParameter(gl.VERTEX_ARRAY_BINDING);vao=gl.createVertexArray();buf=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
   for(let i=0;i<5;i++){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,4,gl.FLOAT,false,80,i*16);gl.vertexAttribDivisor(i,1)}
   gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindVertexArray(was)}
  // the wing's feathers, once: which bone, how far along it, how long, which tract
  const TP=[];{const PL=[.34,.36,.38,.40,.42,.44,.45,.45,.43,.38],fl=[];
   for(let p=0;p<10;p++)fl.push({b:2,s:p/9,len:PL[p],kind:0,g:0,q:p/9,sp:.63+.37*p/9});
   for(let j=0;j<13;j++)fl.push({b:1,s:1-(j+.5)/13,len:.31-.035*j/12,kind:1,g:1,q:j/12,sp:.63-.36*(j+.5)/13});
   for(let i=0;i<4;i++)fl.push({b:0,s:1-(i+.6)/4.2,len:.26-.03*i,kind:1,g:2,q:i/3,sp:.27-.27*(i+.6)/4.2});
   fl.forEach((f,n)=>{const cl=f.len*(f.g===0?.34:.50);
    TP.push({...f,len:f.len*(1+.05*(hh(n,7)-.5)),wid:f.len*(f.kind===0?.155:.20),layer:0,z:0,fo:0,aoS:.50,aoB:1,id:n,dq:(hh(n,8)-.5)*3});
    TP.push({...f,len:cl,wid:cl*.30,kind:2,layer:1,z:.004,fo:.004,aoS:.25,aoB:.7,id:100+n,dq:(hh(n,1)-.5)*6});
    TP.push({...f,len:.17+.03*hh(n,2),wid:.055,kind:2,layer:2,z:.008,fo:.014,aoS:.2,aoB:.6,id:200+n,dq:(hh(n,3)-.5)*12});
    TP.push({...f,len:f.len*.45,wid:f.len*.45*.32,kind:3,layer:-1,z:-.004,fo:.004,aoS:.1,aoB:.3,id:300+n,dq:(hh(n,4)-.5)*8})});
   for(let r=0;r<2;r++)for(let b=0;b<3;b++)for(let i=0;i<7;i++){const n=400+r*30+b*8+i,s=(i+.5*r+.25)/7.3;
    TP.push({b,s,len:.10-.02*r+.02*hh(n,5),wid:.036,kind:2,g:3,q:0,sp:b===0?.27*s:b===1?.27+.36*s:.63+.37*s,layer:3+r,z:.012+.004*r,fo:.026+.016*r,aoS:.15,aoB:.5,id:n,dq:(hh(n,6)-.5)*20})}
   TP.forEach(f=>{f.bk=Math.min(5,Math.floor(f.sp*6))})}
  const ALL=TP.map((_,i)=>i).sort((a,b)=>TP[a].layer-TP[b].layer||TP[b].sp-TP[a].sp),BK=[0,1,2,3,4,5].map(b=>ALL.filter(i=>TP[i].bk===b)),REP=BK.map(l=>l.find(i=>TP[i].layer===0));
  // the skeleton: folded it is a Z lying along the body, open it is nearly a line
  const bones=s=>{const h=lerp(80,22,s)*D,u=lerp(-88,-10,s)*D,d=lerp(88,6,s)*D,E=[.22*Math.cos(h),.22*Math.sin(h)],Wr=[E[0]+.30*Math.cos(u),E[1]+.30*Math.sin(u)];return{o:[[0,0],E,Wr],a:[h,u,d],l:[.22,.30,.30]}};
  const evalWing=w=>{const out=new Array(TP.length),pv=w.prev||w,dir=w.dir||1,E1=w.E1,A=w.A,E2=cross(A,E1),lag=w.lag==null?1:w.lag,wrap=w.wrap==null?1:w.wrap,flut=w.flutter==null?.5:w.flutter,flip=w.flip?-1:1;
   for(let n=0;n<TP.length;n++){const f=TP[n],k=lag*clamp(.15+.85*f.sp)*(.6+.4*hh(f.id,9)),g=key=>lerp(w[key]||0,pv[key]||0,k);
    const s=clamp(g('spread')),S=g('size'),r0=Math.max(1e-4,g('r0')),bb=g('b'),pit=g('pitch'),sg=g('splay'),bn=bones(s),o=bn.o[f.b],ba=bn.a[f.b],bl=bn.l[f.b];
    const lx=o[0]+bl*f.s*Math.cos(ba),ly=o[1]+bl*f.s*Math.sin(ba)-f.fo;
    let ph=f.g===0?lerp(90+3*f.q,lerp(bn.a[1]/D+88,bn.a[2]/D+14,Math.pow(f.q,1.2)),s):f.g===1?lerp(90-2*f.q,bn.a[1]/D+90+8*f.q,s):f.g===2?lerp(93,bn.a[0]/D+72+10*f.q,s):lerp(90,ba/D+90,s);
    ph=(ph+f.dq*(.3+.7*s))*D;const dx=Math.cos(ph),dy=Math.sin(ph);
    const dth=lx*S/r0,th=g('th0')+dir*dth,r=r0*Math.exp(bb*dth),ct=Math.cos(th),st=Math.sin(th);
    const rh=add(mul(E1,ct),E2,st),pv_=add(mul(E2,ct),E1,-st),T=norm(add(add(mul(rh,bb*r),pv_,dir*r),A,pit));
    const Pn=mul(norm(cross(T,A)),dir),Ax=mul(cross(Pn,T),dir),cs=Math.cos(sg),sn=Math.sin(sg),B=add(mul(Ax,cs),Pn,sn),Nn=mul(add(mul(Pn,-cs),Ax,sn),flip);
    const P=add(add(add(add(w.C,rh,r),A,g('h0')+pit*dth),B,ly*S),Nn,f.z*S),Y=norm(add(mul(T,dx),B,dy));
    const ca=Math.max(-2.6,Math.min(2.6,-f.len*S*dx*dx*dot(rh,Nn)/r*wrap));
    out[n]={P,Y,N:Nn,L:f.len*S,W:f.wid*S*dir*flip,kind:f.kind,curl:g('curl')*(f.layer===0?1:.6)+ca,tw:g('twist'),lit:w.lit,seed:hh(f.id,w.seed||1),aoS:f.aoS,aoB:f.aoB,cam:.35,fl:flut*(.4+.8*f.sp)}}
   return out};
  const one=o=>Object.assign({kind:0,curl:0,tw:0,lit:1,seed:.5,aoS:0,aoB:0,cam:.4,fl:.5},o);
  const mid=f=>[f.P[0]+f.Y[0]*f.L*.5,f.P[1]+f.Y[1]*f.L*.5,f.P[2]+f.Y[2]*f.L*.5];
  const draw=(cam,wings,loose,o)=>{if(!feaP)return 0;o=o||{};const eye=cam.eye,units=[];
   for(const w of wings||[]){if(!w||!(w.lit>0.004))continue;const F=evalWing(w),fc=[],dd=[];let same=true,ds=0;
    for(let b=0;b<6;b++){const f=F[REP[b]],v=sub(eye,mid(f));fc[b]=dot(f.N,v)>0;dd[b]=Math.hypot(v[0],v[1],v[2]);ds+=dd[b]/6;if(fc[b]!==fc[0])same=false}
    if(same){const l=ALL.map(i=>F[i]);if(!fc[0])l.reverse();units.push({d:ds,l})}
    else for(let b=0;b<6;b++){const l=BK[b].map(i=>F[i]);if(!fc[b])l.reverse();units.push({d:dd[b],l})}}
   for(const f of loose||[])if(f&&f.lit>0.004){const v=sub(eye,mid(f));units.push({d:f.d!=null?f.d:Math.hypot(v[0],v[1],v[2]),l:[f]})}
   units.sort((a,b)=>b.d-a.d);let k=0;
   for(const u of units)for(const f of u.l){if(k>=MAXF)break;const p=k*20;data[p]=f.P[0];data[p+1]=f.P[1];data[p+2]=f.P[2];data[p+3]=f.L;data[p+4]=f.Y[0];data[p+5]=f.Y[1];data[p+6]=f.Y[2];data[p+7]=f.W;
    data[p+8]=f.N[0];data[p+9]=f.N[1];data[p+10]=f.N[2];data[p+11]=f.seed;data[p+12]=f.curl;data[p+13]=f.tw;data[p+14]=f.kind;data[p+15]=f.lit;data[p+16]=f.aoS;data[p+17]=f.aoB;data[p+18]=f.cam;data[p+19]=f.fl;k++}
   if(!k)return 0;
   const Q=feaP;let M=cam.VP;if(!M){const V=cam.V,sx=2*cam.f/cam.w,sy=-2*cam.f/cam.h;M=new Float32Array(16);for(let c=0;c<4;c++){M[c*4]=V[c*4]*sx;M[c*4+1]=V[c*4+1]*sy;M[c*4+2]=0;M[c*4+3]=V[c*4+2]}}
   gl.useProgram(Q.p);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,k*20);
   const f1=(n,a)=>gl.uniform1f(Q.u(n),a),f3=(n,v)=>gl.uniform3f(Q.u(n),v[0],v[1],v[2]);
   gl.uniformMatrix4fv(Q.u('uVP'),false,M);f1('T',o.T==null?sT:o.T);f3('uEye',eye);f3('uL',o.L||up);f3('uC',o.C||C);f3('uUp',o.up||up);f3('uGlowC',o.glowC||[1,.8,.55]);f3('uAmb',o.amb||[.05,.066,.105]);
   {const bp=new Float32Array(16),bd=new Float32Array(16);(o.bars||[]).slice(0,4).forEach((b,i)=>{bp.set([b.P[0],b.P[1],b.P[2],b.r||0.15],i*4);bd.set([b.D[0],b.D[1],b.D[2],b.half||3],i*4)});gl.uniform4fv(Q.u('uBarP[0]'),bp);gl.uniform4fv(Q.u('uBarD[0]'),bd)}
   f1('uR',o.R||R);f1('uMoonI',o.moonI==null?1:o.moonI);f1('uSolid',o.solid||0);f1('uFocus',o.focus||1);f1('uAp',o.ap||0);f1('uGlow',o.glow||0);f1('uGain',o.gain==null?1:o.gain);
   gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArraysInstanced(gl.TRIANGLES,0,288,k);
   gl.bindBuffer(gl.ARRAY_BUFFER,null);gl.bindVertexArray(emptyVAO);gl.disable(gl.BLEND);return k};
  return{ok:!!feaP,draw,evalWing,one,lerp,hh,owl:false}})();

 // ---- the owl the wings belong to, made of the same feathers: a body, a head, the heart of the face, two dark eyes. Model space: x right, y up, z towards whoever looks; unit = the pot's radius
 const FOWL=(()=>{const hh=feathers.hh,L=[],y0=.25,nrm=v=>{const l=Math.hypot(v[0],v[1],v[2])||1;return[v[0]/l,v[1]/l,v[2]/l]};let n=0;
  for(let i=15;i>=2;i--){const th=Math.PI*(i+.5)/16,m=Math.round(6+14*Math.sin(th));for(let j=0;j<m;j++){const a=((j+.5*(i%2)+.5)/m-.5)*3.6+.08*(hh(n,31)-.5),p=[.33*Math.sin(th)*Math.sin(a),y0+.80+.80*Math.cos(th),.31*Math.sin(th)*Math.cos(a)],
    nn=nrm([p[0]/.109,(p[1]-y0-.80)/.64,p[2]/.096]);L.push({p,d:nrm([nn[0]*nn[1],nn[1]*nn[1]-1,nn[2]*nn[1]]),n:nn,L:.25*(.9+.2*hh(n,32)),W:.075,kind:Math.abs(a)<1.25?3:2,aoB:hh(n,33)>.72?.3:.2,aoS:.2,curl:-.3,seed:hh(n++,3)})}}
  const hc=[0,y0+1.62,.04],hp=[];for(let i=0;i<110;i++){const z=1-2*(i+.5)/110,rad=Math.sqrt(1-z*z),an=i*2.39996;if(z<.5)hp.push([rad*Math.cos(an),rad*Math.sin(an),z])}
  hp.sort((a,b)=>a[2]-b[2]).forEach(q=>L.push({p:[hc[0]+q[0]*.33,hc[1]+q[1]*.33,hc[2]+q[2]*.33],d:nrm([q[0]*q[2],q[1]*q[2]-.35,q[2]*q[2]-1]),n:q,L:.17,W:.065,kind:2,aoB:.3,aoS:.1,curl:-.3,seed:hh(n++,5)}));
  const pc=Math.atan2(-.32,-.125),lobe=sg=>[sg*.135,y0+1.66,.33],Rr=ph=>.235+.15*Math.pow(Math.max(0,Math.cos(ph-pc)),3);
  for(const sg of[-1,1])for(let k=0;k<46;k++){const ph=-Math.PI+(k+.5)/46*2*Math.PI,c=lobe(sg),dx=Math.cos(ph),dy=Math.sin(ph),rr=Rr(ph);if(.125+dx*rr<.01)continue;
   L.push({p:[c[0]+sg*dx*(rr-.03),c[1]+dy*(rr-.03),c[2]-.02],d:nrm([sg*dx,dy,-.2]),n:nrm([sg*dx*.5,dy*.5,1]),L:.062,W:.030,kind:2,seed:hh(n++,7)})}
  for(const sg of[-1,1])for(let k=0;k<56;k++){const ph=-Math.PI+(k+.5+.4*(hh(k,41)-.5))/56*2*Math.PI,c=lobe(sg),dx=Math.cos(ph),dy=Math.sin(ph),rr=Rr(ph);
   L.push({p:[c[0]+sg*dx*.04,c[1]+dy*.04,c[2]],d:nrm([sg*dx,dy,.12]),n:nrm([-sg*dx*.25,-dy*.25,1]),L:(rr-.03)*(.92+.12*hh(k,42)),W:.024,kind:3,curl:.25,seed:hh(n++,9)})}
  L.push({p:[0,y0+1.62,.375],d:nrm([0,-1,.12]),n:[0,0,1],L:.17,W:.03,kind:3,seed:.2});
  for(const sg of[-1,1]){const c=lobe(sg);L.push({p:[c[0],c[1]-.058,c[2]+.03],d:[0,1,0],n:[0,0,1],L:.116,W:.058,kind:5,seed:.5})}
  return L})();
 const owlAt=(O,s,fwd,lit,eye)=>{const Xr=norm(cross(up,fwd)),tw=v=>add(add(mul(Xr,v[0]),up,v[1]),fwd,v[2]),base=Math.hypot(...sub(add(O,up,s),eye)),out=[];
  FOWL.forEach((f,i)=>{const N=tw(f.n),P=add(O,tw(f.p),s);if(f.kind!==5&&dot(N,sub(eye,P))<-.35*Math.hypot(...sub(eye,P)))return;
   out.push(feathers.one({P,Y:tw(f.d),N,L:f.L*s,W:f.W*s,kind:f.kind,lit,seed:f.seed,aoS:f.aoS||0,aoB:f.aoB||0,cam:.5,fl:.2,curl:f.curl||0,d:base-i*1e-5*s}))});return out};
 const feaShow=(w,h,cam,part)=>{if(!feathers.ok)return;const x=sT,dbg=typeof window!=='undefined'?window.__fea:'',U=Math.min(w,h),k=U/cam.f,cm={V:cam.V,f:cam.f,eye:cam.eye,w,h},lerp=feathers.lerp;
  const Lm=norm(add(add(cam.fw,cam.right,moonAt[0]*k),cam.down,moonAt[1]*k)),foc=Math.hypot(...sub(C,cam.eye));
  const base={L:Lm,moonI:moonsNow[0],glowC:[1,.80,.55],glow:.6,focus:foc,ap:.010*U,solid:0,gain:1};
  if(dbg){if(part!=='coda')return;const z=2.4*R,kk=z*U/cam.f,at=(sx,sy)=>add(add(add(cam.eye,cam.fw,z),cam.right,sx*kk),cam.down,sy*kk),upS=mul(cam.down,-1),toC=mul(cam.fw,-1);
   if(dbg==='feather'){const tl=(a)=>norm(add(mul(toC,Math.cos(a)),cam.right,Math.sin(a))),L=[];
    const mk1=(sx,sy,len,wr,kind,a,o)=>L.push(feathers.one(Object.assign({P:at(sx,sy+len/2),Y:upS,N:tl(a),L:len*kk,W:len*wr*kk,kind,seed:.31+kind*.17},o||{})));
    mk1(-.30,-.42,1.05,.15,0,.35,{curl:.25});mk1(.06,-.50,.80,.17,1,-.3,{curl:.2});mk1(.33,-.72,.36,.30,2,.2);mk1(.33,-.30,.26,.32,3,.2);mk1(.33,-.02,.18,.5,4,0);
    mk1(-.28,.52,.95,.15,0,2.6,{curl:-.7,tw:.5});mk1(.02,.50,.80,.15,0,1.25,{curl:.5,tw:.3,W:-.80*.15*kk});mk1(.32,.45,.34,.30,2,-.5,{curl:-.4});L.push(feathers.one({P:at(.33,.80),Y:upS,N:toC,L:.12*kk,W:.06*kk,kind:5}));
    feathers.draw(cm,[],L,Object.assign({},base,{focus:z,glow:.25}))}
   else if(dbg==='owl'){feathers.draw(cm,[],owlAt(at(0,.62),.50*kk,norm(add(toC,cam.right,.25)),1,cam.eye),Object.assign({},base,{focus:z,glow:.25,C:at(0,.75),R:.5*kk}))}
   else{const mkW=(sx,sy,o)=>{const r0=o.r0||1e4*R;return Object.assign({C:add(at(sx,sy),cam.down,-r0),A:toC,E1:cam.down,r0,b:0,pitch:0,th0:0,dir:1,splay:Math.PI/2,spread:1,curl:.15,h0:0,size:.95*kk,lit:1,seed:3,flutter:.3},o,{r0})};
    const ws=dbg==='wing2'?[mkW(-.05,-.55,{r0:.16*kk,b:.10,size:1.1*kk}),mkW(-.1,.45,{r0:.10*kk,splay:2.6,curl:-.5,size:.9*kk,A:norm(add(mul(toC,.5),cam.down,-.86)),E1:norm(add(mul(cam.down,.5),toC,.86))})]
     :[mkW(-.40,-.62,{}),mkW(.40,-.08,{dir:-1,seed:5}),mkW(-.42,.45,{spread:.5,size:.6*kk}),mkW(.15,.40,{spread:0,size:.6*kk})];
    feathers.draw(cm,ws,[],Object.assign({},base,{focus:z,glow:.25}))}
   return}
  if(flight!=='score')return;
  if(part==='drums'){const G=tube(x);if(!S.drumWings||!G||bareNow(x)||triNow(x)>.02||x<188.2||x>242.5)return;   /* 1 Jan: Laurie wants no literal feathers in the drums; stage.settings.drumWings=1 brings them back */const BARL=bars(1)-bars(0);
   const pose=(t,i)=>{const g=tube(t)||G,bar=(t-bars(0))/BARL,burst=ease((t-240.94)/0.9);let cl=(.5-.5*Math.cos(Math.PI*bar))*(1-.85*g.dust)*(1-.9*g.rise)*(1-burst);const e=.8*cl*cl*(3-2*cl);
    return{C,A:up,E1:e1,dir:1,seed:i+1,r0:R*lerp(1.12,.30,e)*(1+2.5*burst),b:lerp(.16,.03,e)+.22*g.rise,pitch:0,th0:i*Math.PI/2+t*.10+1.4*e,splay:lerp(1.62,2.20,e),spread:lerp(1,.9,e),curl:lerp(.25,-.95,e),h0:R*lerp(.10,1.0,e),size:R*2.3*(1+.35*g.rise),twist:0}};
   const ws=[0,1,2,3].map(i=>Object.assign(pose(x,i),{prev:pose(x-.3,i),lit:G.crown,flutter:.5+1.5*G.lit}));tube(x);
   feathers.draw(cm,ws,[],Object.assign({},base,{glow:.45+1.2*G.lit,glowC:[1,.62,.32],solid:clamp(1-1.4*K('scatter',x))*K('fade',x)}));return}
  if(x<257.4||x>268.5)return;
  const toCam=norm(sub(cam.eye,C));
  if(!S.embrace)return;   /* 1 Jan, Laurie: "Wing closing over the pot at the end goes, until the feathers aren't so janky". stage.settings.embrace=1 brings it back */
  const pose=(t,i)=>{const a=ease((t-257.6)/4.2),e=ease((t-261.4)/2.9)*(1-.30*ease((t-265.2)/1.4)),fd=ease((t-265.6)/2.6),A=norm(add(mul(up,1),toCam,.9*(1-e)*(1-fd))),E1=norm(add(e1,A,-dot(e1,A)));
   return{C,A,E1,dir:-1,flip:1,seed:i+11,r0:R*lerp(lerp(3.0,1.30,a),.42,e),b:lerp(lerp(.40,.28,a),.04,e),pitch:0,th0:i*Math.PI/2+(t-257.6)*.22+1.6*a+1.6*e,splay:lerp(1.60,2.20,e),spread:lerp(.55,1,ease((t-257.6)/2.2))*(1-.95*fd),curl:lerp(-.30,.95,e),h0:R*(lerp(.05,1.5,e)-.9*fd),size:R*4.2,twist:0}};
  const lit=ease((x-257.5)/1.6)*(1-ease((x-267.2)/1.2)),e=ease((x-261.4)/2.9)*(1-.30*ease((x-265.2)/1.4));
  const ws=[0,1,2,3].map(i=>Object.assign(pose(x,i),{prev:pose(x-.35,i),lit,flutter:.5}));const loose=[];
  {const u=(x-257.9)/4.2;if(S.closeFeather&&u>0&&u<1){const z=R*(3.5-0.95*ease(u*1.5)),kk=z*U/cam.f,sx=0.42-0.62*u,sy=0.60-0.10*ease(u*2.2)+1.25*ease((u-0.72)/0.28),ctr=add(add(add(cam.eye,cam.fw,z),cam.right,sx*kk),cam.down,sy*kk),a=1.02+0.36*u,b=0.50*Math.sin(u*3.4+0.6)+0.2+1.2*ease((u-0.70)/0.30);
    const Y=norm(add(mul(cam.down,-Math.cos(a)),cam.right,Math.sin(a))),N0=norm(add(mul(cam.fw,-Math.cos(b)),cam.right,Math.sin(b))),X=norm(cross(Y,N0)),N=cross(X,Y),L=2.7*R;
    loose.push(feathers.one({P:add(ctr,Y,-L/2),Y,N,L,W:L*.15,kind:0,curl:.45+.2*Math.sin(u*5),tw:.3,lit:ease(u/0.10)*(1-ease((u-0.93)/0.07)),seed:.37,fl:.8,d:0}))}}
  {const ow=ease((x-265.4)/1.4)*(1-ease((x-267.5)/0.8));if(ow>.004&&feathers.owl)for(const f of owlAt(C,R,norm(add(toCam,up,-dot(toCam,up))),ow,cam.eye))loose.push(f)}
  feathers.draw(cm,ws,loose,Object.assign({},base,{glow:.5+1.25*e,glowC:[1,.72,.45],solid:clamp(1-1.4*K('scatter',x))*K('fade',x)}))};
 const coda=(w,h,scene,cam)=>{feaShow(w,h,cam,'drums');if(!(typeof window!=='undefined'&&window.__fea))codaGlass(w,h,scene,cam);feaShow(w,h,cam,'coda')};
 // his words
 let words=null;const wordsReady=(async()=>{const j=await(await get('words.json')).json(),bmp=await createImageBitmap(await(await get('letters.png')).blob(),{colorSpaceConversion:'none'});
  const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,bmp);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.activeTexture(gl.TEXTURE0);
  const ABC='abcdefghijklmnopqrstuvwxyz\'',a=[],L=[];j.lines.forEach(l=>{const from=a.length/6;let x=0,n=0;l.forEach(([w,t],i)=>{const till=l[i+1]?l[i+1][1]:t+0.9;for(const c of w){const k=ABC.indexOf(c);if(k<0)continue;const v=j.adv[c];x+=v/2;a.push(x,k,n+++from,0,t,till);x+=v/2}x+=0.30});L.push({from,n:a.length/6-from,wide:x-0.30,at:l[0][1],last:l[l.length-1][1]})});
  // how fast he sings decides how many lines stand together: up to three when they come quickly, one when they come slowly, and one at a time all through the edge (2:06 to 2:52)
  const P=[];L.forEach((l,i)=>{const p=P[P.length-1];if(p&&p.length<3&&l.at-L[i-1].at<=3.75&&!(l.at>120))p.push(l);else P.push([l])});
  const pages=P.map(p=>({L:p,at:p[0].at-1.1,wide:Math.max(...p.map(l=>l.wide))}));pages.forEach((p,i)=>{const nx=pages[i+1],last=p.L[p.L.length-1].last;p.end=Math.min(last+5,nx?nx.at-0.1:1e9)});
  const vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);for(const i of[0,1]){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1)}gl.bindVertexArray(emptyVAO);words={vao,vb,pages}})().catch(e=>console.warn('words',e));
 // inside: true while the tunnel is open, when the words belong to the scene and are caught in its mirrors; otherwise they go on last, over the finished picture
 const wordsAt={x:0,y:0,r:0.5,t:-9};
 const sayWords=(w,h,inside)=>{const x=sT,G=flight==='score'?tube(x):null;if(!words||S.words<=0||(inside&&(!G||bareNow(x))))return;const U=Math.min(w,h),tall=h/U;
  // they keep their place while the camera breathes: the arc follows the pot very slowly
  {const want=G?0.56:clamp(potAt[2]*1.22+0.13,0.44,Math.max(0.24,Math.min(0.60,0.5*tall-0.34))),k=Math.abs(x-wordsAt.t)>1.5?1:1-Math.exp(-Math.abs(x-wordsAt.t)*0.5);wordsAt.x+=(potAt[0]*0.5-wordsAt.x)*k;wordsAt.y+=(clamp(potAt[1],-0.08,0.08)-wordsAt.y)*k;wordsAt.r+=(want-wordsAt.r)*k;wordsAt.t=x}
  let Q=null;for(const p of words.pages){if(x<p.at||x>p.end+1.4)continue;const lit=ease((x-p.at)/1.0)*(1-ease((x-p.end)/0.9))*Math.min(1,S.words)*K('fade',x);if(lit<0.01)continue;
   if(!Q){Q=P.word;gl.useProgram(Q.p);gl.bindVertexArray(words.vao);gl.bindBuffer(gl.ARRAY_BUFFER,words.vb);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform1i(Q.u('abc'),7);gl.uniform2f(Q.u('vp'),w,h);gl.uniform1f(Q.u('T'),x);gl.uniform2f(Q.u('mid'),wordsAt.x,wordsAt.y)}
   const R0=wordsAt.r,RV=1.05,em=Math.min(0.092,0.86*Math.min(1,w/U)/p.wide,(0.5*tall-0.06+wordsAt.y-R0)/(1.12*(p.L.length-1)+0.5));gl.uniform1f(Q.u('em'),em);gl.uniform2f(Q.u('mid'),wordsAt.x,wordsAt.y-R0+RV);   /* a shallow smile under the crown, never climbing its sides */gl.uniform1f(Q.u('lit'),lit*(G?1.15:1));
   p.L.forEach((l,i)=>{gl.uniform1f(Q.u('rad'),RV+i*1.12*em);gl.uniform1f(Q.u('half_'),l.wide/2);gl.vertexAttribPointer(0,4,gl.FLOAT,false,24,l.from*24);gl.vertexAttribPointer(1,2,gl.FLOAT,false,24,l.from*24+16);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,l.n)})}if(Q){gl.bindVertexArray(emptyVAO);gl.disable(gl.BLEND)}};
 const target=(w,h,deep)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);if(deep&&deepOK)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
  for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
  const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h}};
 let skyReady=false;
 if(sky.photo)Promise.all(['sky-off.jpg','sky-on.jpg','moon-melt.jpg'].map(async(u,i)=>{const bmp=await createImageBitmap(await (await get(u)).blob());
   const t=gl.createTexture();gl.activeTexture(gl.TEXTURE2+i);gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,bmp);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,i<2?gl.REPEAT:gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.activeTexture(gl.TEXTURE0)})).then(()=>{skyReady=true}).catch(()=>{});
 const hex=h=>[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);

 // ---- the flight, as a loop ----
 let flight=opts.flight||'score',feats=null,clock=0;
 const T=path.t,T0=T[0],Tn=T[T.length-1];
 const spline=(list,x)=>{const n=list.length,i=Math.floor(x),u=x-i,g=k=>path.p[list[((k%n)+n)%n]],a=g(i-1),b=g(i),c=g(i+1),d=g(i+2);
  return b.map((v,j)=>0.5*(2*v+(c[j]-a[j])*u+(2*a[j]-5*v+4*c[j]-d[j])*u*u+(3*v-a[j]-3*c[j]+d[j])*u*u*u))};
 const all=[...Array(T.length).keys()];
 const raw=x=>{let i=0;while(i<T.length-2&&T[i+1]<x)i++;return spline(all,i+(x-T[i])/(T[i+1]-T[i]))};
 const loopLen=()=>flight==='close'?path.close.length/0.8:flight==='drift'?96:flight==='orbit'?90:flight==='score'?DUR:(Tn-T0)*0.9;
 const low=a=>[a,0.5+0.26*Math.sin(2*a+0.6),R*(3.5+0.5*Math.sin(a+1))]; // the low orbit: the pot as a body in space
 const drift=a=>[a,1.28+0.13*Math.sin(a),R*(5.1-0.35*Math.cos(a))];
 function pose(sec){if(flight==='close')return spline(path.close,(sec*0.8)%path.close.length);
  const L=loopLen(),u=sec%L,B=(Tn-T0)-L,a=raw(T0+u);if(u>=B)return a;const w=ease(u/B),b=raw(T0+L+u);return a.map((v,j)=>b[j]+(v-b[j])*w)}
 const orbitEye=(az,el,d)=>add(add(C,add(mul(e1,Math.cos(az)),e2,Math.sin(az)),d*Math.cos(el)),up,d*Math.sin(el));
 const eyeAt=u=>flight==='score'?orbitEye(AZ0+AZV*u*DUR,K('el',u*DUR),R*K('dist',u*DUR)):flight==='drift'?orbitEye(...drift(6.2832*u)):flight==='orbit'?orbitEye(...low(6.2832*u)):pose(u*loopLen()).slice(0,3);
 function measure(){const M=240,E=[...Array(M)].map((_,i)=>sub(eyeAt(i/M),C));
  const sm=a=>{for(let p=0;p<4;p++)a=a.map((v,i)=>(a[(i+M-3)%M]+a[(i+M-1)%M]+v+a[(i+1)%M]+a[(i+3)%M])/5);return a};
  const unit=a=>{const lo=Math.min(...a),hi=Math.max(...a);return a.map(v=>(v-lo)/(hi-lo||1))},n=E.map(norm);
  return{dist:sm(E.map(e=>Math.hypot(...e))),near:unit(sm(E.map(e=>Math.log(Math.hypot(...e))))).map(v=>1-v),fast:unit(sm(n.map((v,i)=>Math.hypot(...sub(v,n[(i+1)%M]))))),
   az:sm(n.map(v=>dot(v,e2))),az2:sm(n.map(v=>dot(v,e1))),high:unit(sm(n.map(v=>dot(v,up))))}}
 const at=(a,u)=>{const x=u*a.length,i=x|0,k=x-i;return a[i%a.length]*(1-k)+a[(i+1)%a.length]*k};
 let seed=7,gens;
 const makeGens=()=>{const r=rng(seed);gens=Array.from({length:24},()=>[1+(r()*3|0),3+(r()*4|0),7+(r()*6|0)].map((n,i)=>[n,[1,.5,.25][i],r()*6.2832]))};makeGens();
 const gen=(i,u)=>0.5+0.5*gens[i].reduce((v,[n,a,p])=>v+a*Math.sin(6.2832*n*u+p),0)/1.75;

 // ---- her field recordings: play them, listen for transients ----
 const snd={ctx:null,an:null,gain:null,list:null,i:0,next:0,packs:new Map(),data:null,prev:null,mean:[0,0,0],peak:[1,1,1],hits:[],level:0,own:null,dead:false,state:'off',last:0,src_name:opts.sound||'song',token:0,loopStart:0,loopDur:1};
 const loops={drip:null,song:null},PL=opts.player||null;let resting=false;   // PL: the element that is heard; see player.js
 const urlOf=nm=>base+(nm==='song'?'darkling.mp3':'drip.mp3');
 const cueUp=at=>{if(!PL||resting||!(snd.src_name in loops))return;const u=urlOf(snd.src_name);if(PL.src!==u)PL.use(u,{loop:true,at:snd.src_name==='song'?Tfree:0,title:snd.src_name==='song'?'darkling':'drip and bird'});else if(at!==undefined)PL.seek(at)};
 get('audio.json').then(r=>r.json()).then(j=>{snd.list=j}).catch(()=>{});
 const pack=k=>{let p=snd.packs.get(k);if(!p){p=get(snd.list.packs+String(k).padStart(2,'0')+'.mp3').then(r=>r.arrayBuffer());p.catch(()=>snd.packs.delete(k));snd.packs.set(k,p)}return p};
 async function queue(){if(snd.busy||snd.own||snd.src_name!=='bed'||!snd.list)return;snd.busy=true;
  try{const[p,o,n]=snd.list.clips[snd.i%snd.list.clips.length];const b=await snd.ctx.decodeAudioData((await pack(p)).slice(o,o+n));
   const s=snd.ctx.createBufferSource();s.buffer=b;s.connect(snd.gain);const at=Math.max(snd.next,snd.ctx.currentTime+0.05);s.start(at);snd.next=at+b.duration-snd.list.lap;snd.i++;snd.src=s;
   opts.onsound&&opts.onsound('playing')}
  catch(e){snd.i++;snd.fail=(snd.fail||0)+1;opts.onsound&&opts.onsound('failed')}
  snd.busy=false}
 const halt=()=>{try{snd.src&&snd.src.stop()}catch(e){}snd.src=null;snd.next=0};
 const loopIt=(b,at=0)=>{const x=snd.ctx.createBufferSource();x.buffer=b;x.loop=true;x.connect(snd.gain);at=((at%b.duration)+b.duration)%b.duration;x.start(0,at);snd.src=x;snd.loopStart=snd.ctx.currentTime-at;snd.loopDur=b.duration};
 async function drip(){const nm=snd.src_name;if(!(nm in loops)||snd.src||!snd.list||snd.loading)return;
  const url=nm==='song'?(snd.list.song&&snd.list.song.file):snd.list.default;if(!url)return;snd.loading=true;const tk=snd.token;
  try{loops[nm]=loops[nm]||await snd.ctx.decodeAudioData(await (await get(url)).arrayBuffer());if(tk===snd.token&&!snd.src)loopIt(loops[nm],PL?PL.time():nm==='song'?Tfree:0)}
  catch(e){snd.fail=(snd.fail||0)+1;opts.onsound&&opts.onsound('failed')}snd.loading=false}
 // seconds into the song itself, or -1 when it is not the thing playing
 const songTime=()=>PL?(snd.src_name==='song'&&!resting&&PL.src===urlOf('song')&&PL.playing()?PL.time():-1):snd.src_name==='song'&&snd.src&&snd.list&&snd.list.song?snd.list.song.offset+((snd.ctx.currentTime-snd.loopStart)%snd.loopDur):-1;
 function source(name){snd.token++;halt();snd.src_name=name;snd.own=null;wake()}
 function wake(){
  if(S.sound&&navigator.audioSession)navigator.audioSession.type='playback';if(!snd.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;snd.ctx=new AC();snd.an=snd.ctx.createAnalyser();snd.an.fftSize=1024;snd.an.smoothingTimeConstant=0;
    snd.gain=snd.ctx.createGain();snd.gain.connect(snd.an);if(PL){const z=snd.ctx.createGain();z.gain.value=0;snd.an.connect(z);z.connect(snd.ctx.destination)}else snd.an.connect(snd.ctx.destination);snd.data=new Uint8Array(512)}
  if(S.sound){snd.ctx.resume();if(PL&&!resting){cueUp();if(!PL.playing())PL.play()}}}
 function listen(now){if(!snd.ctx||snd.ctx.state!=='running')return;
  if(!snd.fail||snd.fail<4)drip();
  if(!snd.own&&(!snd.fail||snd.fail<4)&&snd.ctx.currentTime>snd.next-4)queue();
  if(PL){PL.volume(S.volume);if(snd.src&&!snd.own&&PL.playing()&&now-(snd.sync||0)>1500){snd.sync=now;const D=snd.loopDur,e=((snd.ctx.currentTime-snd.loopStart-PL.time())%D+D*1.5)%D-D/2;if(Math.abs(e)>0.15){const b=loops[snd.src_name];if(b){halt();loopIt(b,PL.time())}}}}
  snd.gain.gain.value=PL?0.8:S.volume;snd.an.getByteFrequencyData(snd.data);const d=snd.data,hz=snd.ctx.sampleRate/1024;
  const bands=[[30,250],[250,2000],[2000,9000]];let total=0;
  if(snd.prev)bands.forEach(([lo,hi],b)=>{let flux=0,n=0;for(let k=Math.max(1,lo/hz|0);k<Math.min(512,hi/hz|0);k++){flux+=Math.max(0,d[k]-snd.prev[k]);total+=d[k];n++}flux/=n||1;
    snd.peak[b]=Math.max(flux,snd.peak[b]*0.995,4);
    const over=(flux-snd.mean[b]*1.7-1.5)/snd.peak[b];
    if(over>0.18&&now-(snd['t'+b]||0)>2200){snd['t'+b]=now;snd.hits.push({t:now,k:clamp(0.35+over),b});if(snd.hits.length>4)snd.hits.shift()}
    snd.mean[b]+=(flux-snd.mean[b])*0.06});
  snd.level+=(Math.min(1,total/40000)-snd.level)*0.025;snd.prev=d.slice()}
 function own(file){wake();if(!snd.ctx)return;file.arrayBuffer().then(a=>snd.ctx.decodeAudioData(a)).then(b=>{snd.token++;halt();snd.src_name='own';snd.own=b;loopIt(b);S.sound=true;if(PL){PL.use(URL.createObjectURL(file),{loop:true,title:file.name||'yours'});PL.play()}snd.ctx.resume();opts.onsound&&opts.onsound('own')}).catch(()=>opts.onsound&&opts.onsound('failed'))}

 // ---- touch ----
 let yaw=0,pitch=1.0,dist=1,now0=performance.now();
 const taps=[],ptr=new Map(),finger={x:0,y:0,on:0,down:false,speed:0},lamps={want:true,on:0,age:0,pull:0};
 const toUnit=e=>{const r=cv.getBoundingClientRect(),U=Math.min(r.width,r.height);return[(e.clientX-r.left-r.width/2)/U,(e.clientY-r.top-r.height/2)/U]};
 let lastTap=0,lastPos=[9,9],downAt=0,downPos=[0,0];
 // Taking the camera by hand while the song plays: the song's own light and matter carry on, only the camera is yours, from exactly where it was.
 // Leave it alone for about four measures (13 s) and, on a bar line, the designed camera travels over and takes it back
 let mine=null,seen=null;const HOLD=4,BACK=1.5;
 const goFree=()=>{if(flight==='score'){if(!seen)return;if(!mine||mine.back>=0){mine={...seen,idle:0,back:-1,age:0};yaw=seen.az;pitch=seen.el;dist=seen.dist/3.2}mine.idle=0;return}
  if(flight!=='free'){flight='free';opts.onflight&&opts.onflight('free')}};
 const h={
  pointerdown:e=>{wake();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);const u=toUnit(e);downAt=e.timeStamp;downPos=u;
   if(ptr.size===1&&!S.look){finger.x=u[0];finger.y=u[1];finger.down=true;pending=true;taps.push({x:u[0],y:u[1],t:performance.now(),k:0.8});if(taps.length>4)taps.shift()}else finger.down=false},
  pointermove:e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
   if(ptr.size===1){if(S.look){goFree();yaw-=dx*0.008;pitch=clamp(pitch+dy*0.008,-0.5,1.55)}
     else{const u=toUnit(e);finger.speed=Math.min(1,finger.speed+Math.hypot(u[0]-finger.x,u[1]-finger.y)*4);spin.v=clamp(spin.v+(finger.x*(u[1]-finger.y)-finger.y*(u[0]-finger.x))*7,-1.6,1.6);finger.x=u[0];finger.y=u[1]}}
   else{const o=[...ptr].find(([k])=>k!==e.pointerId)[1];goFree();yaw-=dx*0.004;pitch=clamp(pitch+dy*0.004,-0.5,1.55);
     dist=clamp(dist*Math.hypot(p[0]-o[0],p[1]-o[1])/Math.max(1,Math.hypot(e.clientX-o[0],e.clientY-o[1])),0.35,7)}
   ptr.set(e.pointerId,[e.clientX,e.clientY])},
  pointerup:e=>{wake();ptr.delete(e.pointerId);finger.down=false;const t=e.timeStamp,u=toUnit(e);
   if(t-downAt<300&&Math.hypot(u[0]-downPos[0],u[1]-downPos[1])<0.04){
     if(t-lastTap<450&&Math.hypot(u[0]-lastPos[0],u[1]-lastPos[1])<0.12){api.spotlights(!lamps.want);lastTap=0}else{lastTap=t;lastPos=u}}},
  pointercancel:e=>{ptr.delete(e.pointerId);finger.down=false},
  wheel:e=>{e.preventDefault();goFree();dist=clamp(dist*Math.exp(e.deltaY*0.001),0.35,7)}};
 for(const k in h)cv.addEventListener(k,h[k],{passive:false});

 // ---- ripples and twist left behind by the finger ----
 let far=3.4;const rotAbout=(v,k,a)=>add(add(mul(v,Math.cos(a)),cross(k,v),Math.sin(a)),k,dot(k,v)*(1-Math.cos(a)));const mote={stir:0},pull={f:0,v:0,at:-9,key:-2};
 // the plate's figures: worked out from the real modes of a thin round steel plate, bowed at its rim at the notes he sings and the strings play
 let sand=null;get('sand.json').then(r=>r.json()).then(j=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.texImage2D(gl.TEXTURE_2D,0,gl.RG8,2048,j.figs*3,0,gl.RG,gl.UNSIGNED_BYTE,unb64(j.b64));gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);gl.activeTexture(gl.TEXTURE0);sand=j}).catch(()=>{});
 const settle=(a,x,run,let_go)=>{let i=a.length-1;while(i>=0&&a[i][0]>x)i--;if(i<0)return{a:0,b:0,k:1,loose:1,on:0};const s=a[i],p=i?a[i-1]:null,since=x-s[1];
  // sand that had gone loose is gathered again by the next note
  const was=p?ease((s[0]-p[1]-0.3)/let_go):1,k=ease((x-s[0])/run);return{a:p?p[2]:0,b:s[2],k,loose:Math.max(was*(1-k),ease((since-0.3)/let_go)),on:(s[3]===undefined?1:s[3])*(0.25+0.75*k)*(1-0.8*ease((since-1)/(let_go*1.6)))}};const slowly=()=>Math.max(0.1,Math.min(1,Math.pow(3.6/far,1.6)));   // the further away the pot, the slower a ripple crosses it: a big thing, seen from a long way off
 const rips=[],spin={x:0,v:0};let pending=false,lastRip={x:9,y:9,t:0};

 let moonsNow=[1,1],moonAt=[0,-0.6],potAt=[0,0,.4];
 // ---- the voice and the strings, pulled out of the song ahead of time and baked down to numbers ----
 let voiceData=null,voiceFps=31.3,voiceCols=15;const vNow=new Float32Array(15),strS=new Float32Array(12);let voiceSlow=0,vE=0,vP=0.5,vB=0.5;
 get('voice.json').then(r=>r.json()).then(j=>{voiceFps=j.fps;voiceCols=j.cols;voiceData=unb64(j.b64)}).catch(()=>{});
 const sampleVoice=x=>{if(!voiceData)return vNow.fill(0);const f=Math.max(0,x*voiceFps),i=Math.min(f|0,voiceData.length/voiceCols-2),k=f-i;
  for(let c=0;c<voiceCols;c++)vNow[c]=(voiceData[i*voiceCols+c]*(1-k)+voiceData[(i+1)*voiceCols+c]*k)/255;return vNow};
 // ---- the score: one arc across the whole song, each line a list of [second, value] ----
 const SCORE=Object.assign({
  fade:   [[0,0],[5,1],[262,1],[274.3,1],[275.45,0]],
  reveal: [[0,0],[13.6,0],[16.6,0.5],[30,1],[104,1],[118,0.62],[124,0.6],[131,1],[258,1],[268,1],[275.5,0.85]],
  scatter: [[0,1],[10,0.9],[27,0],[43,0],[46,0.14],[62,0.1],[69,0.26],[75,0.14],[86,0.2],[104,0.5],[117,0.85],[130,0.25],[138,0.3],[150,0.72],[160,0.55],[166,0.18],[173,0.22],[180,0.3],[188,0.35],[190.5,0.2],[203,0.28],[207,0.62],[210,0.85],[215.0,0.8],[215.23,0],[240.9,0.03],[241.14,1],[245.5,0.5],[249.5,0.1],[254,0.02],[262,0.25],[268.2,0.8],[275,1]],
  split:  [[0,0],[65,0],[70,0.9],[74.5,0.9],[77,0.45],[84,0.15],[91,0]],
  rise:   [[0,0.5],[20,0],[86,0],[104,0.8],[118,1],[127,0],[138,0],[144,-0.3],[152,-1],[162,-0.2],[168,0],[258,0],[272,0.8]],
  ghost:  [[0,0.5],[26,0.15],[44,0.32],[70,0.5],[76,0.95],[84,0.5],[104,0.8],[118,1],[130,0.25],[149,0.9],[166,0.4],[176,0.5],[188,0.6],[190,1.7],[240,1.7],[244.5,0.3],[252,0.15],[262,0.5],[273,0]],
  form:   [[0,0],[40,0],[46,2],[62,2],[70,0.2],[84,0],[92,1],[118,1],[128,0],[160,0],[166,2],[184,2],[192,1],[240,1],[247,0],[275,0]],
  bird: [[0,0],[44,0.55],[62,0.9],[108,1],[121,1.25],[189,1],[275,1]],                    // owl, pigeon, peacock: the bird before darkling on the record, and the one after
  glowk:  [[0,0.5],[24,0.7],[70,0.8],[76,1],[84,0.8],[104,0.6],[126,0.3],[150,0.35],[165,0.8],[188,0.6],[195,0.5],[240,0.5],[246,0.9],[262,0.6],[275,0.2]],
  sharp:  [[0,0.35],[24,0.6],[31,1],[43,1],[50,0.88],[66,0.85],[74,1],[84,1],[100,0.8],[124,0.65],[131,1],[142,0.85],[156,0.65],[165,1],[188,1],[245,1],[262,1],[272,0.5]],
  moon:   [[0,0],[70,0],[75,0.08],[82.5,1],[104,1],[122,0.35],[150,0],[186,0],[196,1],[240,1],[252,0.4],[275,0]],
  beat:   [[0,0],[40,0],[44,1],[62,0.8],[70,0.3],[86,0.4],[126,0.2],[163,0.3],[170,0.5],[180,0.8],[189,1.2],[240,1.1],[244.5,0.2],[254,0]],
  dim:    [[0,0],[120,0],[127,0.5],[134,0.85],[141,0.75],[150,0.5],[158,0.2],[164,0]],
  spin:   [[0,0.07],[27,0.028],[104,0.034],[112,0.098],[126,0.028],[150,0.084],[166,0.028],[180,0.07],[189,0.196],[240,0.168],[244.5,0.022],[262,0.042],[273,0.112]],
  sat:    [[0,1],[130,1],[136,0.8],[150,1],[188,1],[191,1.3],[240,1.3],[247,0.5],[270,0.45]],
  tr:     [[0,0.8],[44,1],[68,1.0],[75,1.15],[84,1],[96,1.15],[118,0.9],[128,1.25],[136,1.1],[150,0.6],[164,1],[190,1.22],[240,1.22],[246,1.1]],
  tg:     [[0,0.9],[44,0.95],[68,0.82],[75,1.08],[84,1],[96,0.98],[118,0.95],[128,0.85],[136,0.5],[150,1.0],[164,1],[190,1.15],[240,1.15],[246,1.1]],
  tb:     [[0,1.15],[44,0.95],[68,1.15],[75,0.9],[84,1],[96,0.8],[118,1.1],[128,0.5],[136,0.3],[150,1.1],[164,1],[190,1.25],[240,1.25],[246,1.12]],
  el:     [[0,0.10],[12,0.11],[30,0.3],[60,0.42],[70,0.5],[76,0.34],[100,0.3],[118,0.16],[130,0.45],[140,0.62],[152,0.8],[166,0.5],[188,0.4],[196,0.7],[230,0.55],[244,0.35],[262,0.14],[275,0.10]],
  dist:   [[0,15],[8,13.5],[30,4.4],[60,3.6],[76,4.4],[96,4.2],[106,9.5],[120,12.5],[131,3.6],[150,3.9],[166,3.3],[188,3.6],[197,3.3],[230,3.5],[244,3.8],[250,4.2],[259.5,7],[263.6,4.3],[266.2,4.3],[268.6,8.5],[275,10]]
 },opts.score||{});
 S.lens=1;Object.assign(SCORE,{
  lopen: [[0,1],[16,1.6],[24,2.6],[31,2.0],[44,2.0],[62,1.6],[68,1.2],[74.4,0.6],[82,0.3],[89,0.5],[92,2.6],[102,2.2],[106,1.2],[118,0.8],[125,1.2],[127.5,2.8],[139,2.4],[146,1.6],[152.6,1.2],[153.4,1.8],[165,1.8],[166.3,0.4],[172,0.6],[179,2.6],[187,2.2],[189.5,1.3],[202,1.3],[204,1.6],[215.19,1.6],[215.23,0],[216.85,0],[217.2,1.2],[222,0.8],[224.5,0],[230.5,0],[233,1.2],[240.9,1.4],[243.5,2.2],[250,2.4],[257,1.6],[262,1.2],[266,0.6],[268.3,0],[275.5,0]],
  lnear: [[0,1],[31,1],[33.4,0.72],[43.4,0.72],[45.6,1],[54,1],[56.4,0.82],[65.6,0.82],[68,1],[90.8,1],[93.4,0.86],[100.6,0.88],[104,1],[189,1],[190.6,0.86],[201.6,0.86],[203.4,1],[243,1],[245.4,0.82],[254.6,0.85],[257.4,1],[275.5,1]],
  lflare:[[0,0.5],[4.6,1.0],[8,1.1],[13.5,0.6],[70,0.5],[80,0.9],[84,1.3],[93,0.7],[150,0.55],[153.4,1.25],[161,1.35],[166.2,0.6],[188,0.55],[216.8,0.6],[217.1,1.5],[220.2,1.2],[224.9,1.0],[225.2,1.6],[230,1.0],[234,0.6],[262,0.6],[264.2,1.5],[265.6,1.3],[268.2,0.55],[275.5,0.4]]});
 const RACK=[[0,0],[24.0,-0.18],[31.84,0],[38.39,-0.22],[41.66,0.2],[44.94,0],[54.76,-0.2],[61.31,0.15],[67.86,0],[90.79,-0.25],[97.34,0.1],[103.89,0],[126.81,-0.3],[133.36,0.25],[139.91,0],[156.29,0.55],[162.84,0],[179.21,-0.2],[185.76,0],[203.0,-0.35],[207.32,0.2],[211.13,-0.2],[215.23,0],[233.0,-0.15],[240.94,0],[244.0,-0.2],[250.0,0.1],[257.0,0]];
 const rackNow=x=>{let v=0;for(const r of RACK){if(r[0]>x)break;v=r[1]}return v};
 const K=(n,x)=>{const a=SCORE[n];if(x<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++)if(x<a[i][0]){const p=a[i-1],q=a[i];return p[1]+(q[1]-p[1])*ease((x-p[0])/(q[0]-p[0]))}return a[a.length-1][1]};
 // ---- the percussion, counted in bars. Laurie: "any bird and every bird, for we are gasoline that is burnt and become plasma and become dust and become gasoline and become glass and become sand"
 const BAR=3.2752,B0=189.05,bars=n=>B0+n*BAR,NONE=new Float32Array(5),mats=new Float32Array(5);
 const TURN=[[0,2,0],[2,4,1],[4,6,2],[6,8,3],[8,10,0],[10,13,5],[13,16.8,4]];                    // from bar, to bar: 0 gasoline 1 fire 2 plasma 3 dust 5 glass 4 sand
 const matterNow=x=>{mats.fill(0);for(const[a,b,k]of TURN){const p=bars(a),q=bars(b),w=ease((x-p+0.25)/0.9)*(1-ease((x-q+0.25)/0.9));if(k<5)mats[k]+=w}return mats};
 const FLOCK=[1,4,2,5,7,3,6,1,5,2,4,6,2,7,5,1,6];
 const birdNow=x=>{const n=(x-B0)/BAR;if(n>=0&&n<16.6){const i=Math.min(FLOCK.length-1,Math.floor(n));return[FLOCK[Math.max(0,i-1)],FLOCK[i],ease((n-i)*BAR/1.1)]}const v=K('bird',x),a=Math.min(1,Math.floor(v));return[a,a+1,v-a]};
 // ---- the tunnel, only while the drums play. It has no one shape: the drums break it, the strings let it heal, and it never heals into the shape it had.
 // each line: bar, the three angles between the mirrors, how near they stand, and how far our eye has moved into the sharpest corner, where the star opens round us. The change begins on the drum hit nearest that bar
 const HITS=[187.94,188.48,189.06,190.97,192.33,194.27,195.59,197.51,198.04,198.87,200.78,201.33,201.87,202.14,202.95,204.06,205.42,206.22,207.32,208.68,209.48,210.31,211.13,212.76,213.87,214.41,214.97,215.23,216.03,217.14,218.5,219.31,220.42,220.95,221.77,223.41,223.91,224.24,224.61,225.05,225.76,226.56,227.03,227.44,227.85,228.32,229.11,230.34,231.6,232.4,233.5,234.03,234.87,238.84,239.64,240.13,240.54,240.94];
 const SHAPES=[[-0.35,[90,45,45],0.62,0],[0.55,[90,45,45],0.43,0.6],[1.6,[72,72,36],0.365,0.9],[2.6,[90,60,30],0.315,0.93],[3.6,[67.5,67.5,45],0.275,0.9],[4.25,[75,75,30],0.24,0.93],[5.2,[90,45,45],0.21,0.92],[5.9,[72,72,36],0.185,0.93],[7.0,[67.5,67.5,45],0.165,0.92],[8.1,[90,60,30],0.148,0.93],[8.9,[78.75,78.75,22.5],0.13,0.95],[9.6,[67.5,67.5,45],0.115,0.93],[10.1,[90,60,30],0.101,0.95],[10.5,[75,75,30],0.088,0.95],[10.75,[90,45,45],0.077,0.93],[11,[72,72,36],0.067,0.95],[11.45,[90,60,30],0.056,0.95],[11.85,[67.5,67.5,45],0.046,0.95],[12.5,[75,75,30],0.075,0.94],[13.1,[75,75,30],0.13,0.94],[13.7,[75,75,30],0.19,0.94]].map(([n,a,w,e])=>{const t=bars(n);let h=HITS[0];for(const x of HITS)if(Math.abs(x-t)<Math.abs(h-t))h=x;return{t:h,a,w,e}});
 const spring=u=>u<=0?0:1-Math.exp(-u*3.0)*(1+u*3.0);             // arrives without ever going back on itself
 let tubeAt=-1,tubeIs=null;
 // Laurie: "for a second just a no harmonics real pan then an eye for a beat then a clown nose for a beat then it's the pan with the harmonics and lights ramping up"
 // (the clown nose that followed is saved for another song. In its place, for longer: three pots, churning, in all their harmonics, bright enough to make the eye squint)
 const BARE=[215.23,216.03,216.85],bareNow=x=>flight==='score'&&x>=BARE[0]&&x<BARE[2]?(x<BARE[1]?1:2):0;
 const TRI=[216.85,219.0,220.1],triNow=x=>flight==='score'&&x>=TRI[0]&&x<TRI[2]?ease((x-TRI[0])/0.16)*(1-ease((x-TRI[1])/(TRI[2]-TRI[1]))):0;
 const harmNow=x=>{if(flight!=='score'||x<BARE[0]||x>244)return 1;if(x<BARE[2])return 0;const G=tube(x);return (1+0.55*triNow(x))*(1+0.85*(G?G.rise:0))};
 const tube=x=>{if(x===tubeAt)return tubeIs;tubeAt=x;if(x<187.94||x>242.6)return tubeIs=null;
  let a=[90,45,45],lw=Math.log(1.75),mut=0,n=0,last=0,ey=0;for(const s of SHAPES){const u=x-s.t;if(u<=0)break;const k=spring(u);a=a.map((v,i)=>v+(s.a[i]-v)*k);ey+=(s.e-ey)*(1-Math.exp(-u*2)*(1+u*2));lw+=(Math.log(s.w)-lw)*(1-Math.exp(-u*2.2)*(1+u*2.2));mut=Math.max(mut*0.4,u*2.6*Math.exp(1-u*2.6));n++;last=u}
  const calm=ease((x-bars(12.3))/1.6);                                                              // after the zenith it settles into one twelve-pointed star and is left alone
  lw+=(Math.log(1.75)-lw)*ease((x-240.94)/1.7);                                                    // and the mirrors stand back and are gone
  let hit=HITS[0],j=0;for(let i=0;i<HITS.length&&HITS[i]<=x;i++){hit=HITS[i];j=i}
  const u=x-hit,grow=clamp((x-B0)/(bars(11.4)-B0)),top=ease((x-bars(10.2))/3)*(1-ease((x-bars(12.5))/2.6)),strong=j%3===0||top>0.5?1:0.45;
  const w=Math.exp(lw),trip=clamp((Math.log(0.62)-lw)/Math.log(0.62/0.046)),far1=ease((x-188.2)/2.6)*(1-ease((x-240.94)/1.5)),rise=ease((x-219.4)/(bars(11.3)-219.4))*(1-ease((x-bars(12.5))/(bars(13.7)-bars(12.5)))),th0=0.9+x*0.045+0.25*Math.sin(x*0.21),g=a.map(v=>Math.PI-v*Math.PI/180),t1=th0,t2=th0+g[0],t3=t2+g[1];
  const mir=[t1,t2,t3].flatMap(v=>[Math.cos(v),Math.sin(v),1]);
  const cd=(t3+Math.PI*2+th0)/2,cr=ey*w/Math.cos((Math.PI*2+th0-t3)/2);
  return tubeIs={w,mir,eye:[cr*Math.cos(cd),cr*Math.sin(cd)],mag:Math.max(1,0.44/w),mut:mut*(0.10+0.22*grow)*(1-calm),crown:far1,rise,trip,dust:ease((x-203.5)/5)*(1-ease((x-214.3)/0.9)),since:u,hard:strong,hitN:j,crack:((0.02+0.10*trip*trip)*Math.exp(-last*1.7)*(1-Math.exp(-last*30))+0.022*trip*trip*trip)*(1-calm),seed:n>=13?3:1+n,pulse:u*1.25,lit:strong*Math.exp(-u*0.9)*(1-0.5*top),n:Math.round(clamp(2.4/w,8,30))}};
 // ---- the cameras. A rig like the one Duik builds: a body that travels, and an aim that follows it a beat behind.
 // each shot: from, turn, height a>b, distance a>b, lens a>b, sky lens a>b, moon across, moon up a>b, roll a>b, then how it is carried:
 //   move: seconds it takes to travel here from the shot before (none = a cut, on the bar); hand: how much of a person is holding it
 // shots without numbers follow the long orbit written in the score
 /* ---- the ice, 174.3 to 188.75 s. One slab, constant thickness, square-on, one motion along the view axis. From behind us: its leading face takes the lens from the edges in,
 we are inside it for about three seconds, its trailing face passes the lens on the bar line, and it goes on ahead toward the pot, clear, cracking three times: a triangle round the crown */
 let iceP=null,iceG=null;try{iceP={m:mk(quadVS,iceFS),b:mk(quadVS,iceBodyFS),c:mk(quadVS,iceCauFS)}}catch(e){console.warn('ice',String(e).slice(0,900))}
 const ICE=[174.3,188.45],ICK=[175.95,182.50,186.59,1e9],ICFZ=1.25,ICH=0.25,
  ICC=[[-0.158,0.008,1.396,0.06,0.95,0.3],[0.055,-0.170,0.349,-0.07,0.85,1.7],[0.103,0.103,-0.698,0.05,0.80,3.1],[0.02,-0.02,1.92,-0.045,0.60,4.6]];
 const icePose=x=>{const dt_=x-ICE[0],zc=-ICH-0.02+0.0702*dt_+0.00847*dt_*dt_,aim=ease((x-179.2)/3.2)*Math.max(zc,0)/ICFZ;return[potAt[0]*aim+0.012*Math.sin(x*0.13),potAt[1]*aim,zc]};
 const iceKey=(a,x)=>{if(x<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++)if(x<a[i][0]){const k=(x-a[i-1][0])/(a[i][0]-a[i-1][0]);return a[i-1][1]+(a[i][1]-a[i-1][1])*k*k*(3-2*k)}return a[a.length-1][1]};
 const iceMake=scene=>{const G={a:null,b:null},rep=()=>{for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)};
  gl.activeTexture(gl.TEXTURE22);G.body=target(256,256);rep();gl.viewport(0,0,256,256);gl.disable(gl.BLEND);gl.useProgram(iceP.b.p);gl.bindVertexArray(emptyVAO);gl.drawArrays(gl.TRIANGLES,0,3);
  gl.activeTexture(gl.TEXTURE23);G.cau=target(256,256);rep();gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.activeTexture(gl.TEXTURE22);gl.generateMipmap(gl.TEXTURE_2D);return G};
 /* ---- the cracks outlive the ice (1 Jan, Laurie: "the cracks seamlessly become the tunnel ... broken into lines and attached ... part of the kaleido tunnel actual geometry and then
 without catching the eye ... dissolving into non noticeable dust"). Three hairlines left in the air: each straightens, is cut to length and travels to one edge of the first triangle of mirrors as they
 close in; once there it is drawn from the tunnel's own numbers every frame (tube(x).mir, .w, .eye and the pot's place), so it IS that edge through every change of shape. Then it goes to motes */
 const ISK={t0:[187.95,188.2,188.45],D:1.7,dis:[194.5,196,197.5],DD:5.5,map:null};
 const isTri=G=>{const m=G.mir,w=G.w,N=[[m[0],m[1]],[m[3],m[4]],[m[6],m[7]]],cor=(i,j)=>{const d=N[i][0]*N[j][1]-N[i][1]*N[j][0];return[w*(N[j][1]-N[i][1])/d,w*(N[i][0]-N[j][0])/d]};
  return[[cor(0,1),cor(0,2)],[cor(1,2),cor(1,0)],[cor(2,0),cor(2,1)]]};
 const isCrack=(i,x)=>{const Pc=icePose(x),dz=Math.max(Pc[2]-ICH,0.05),c=ICC[i],age=Math.max(x-ICK[i],0),len=c[4]*(1-Math.exp(-age*6))+0.03*age/(age+6),td=[Math.cos(c[2]),Math.sin(c[2])],n2=[-td[1],td[0]],off=ICH*Math.tan(c[3]),k=ICFZ/dz,
   C0=[(c[0]+n2[0]*off+Pc[0])*k,(c[1]+n2[1]*off+Pc[1])*k];return{A:[C0[0]-td[0]*len*k,C0[1]-td[1]*len*k],B:[C0[0]+td[0]*len*k,C0[1]+td[1]*len*k],len,k,td}};
 const isMap=()=>{const G=tube(188.6),tri=isTri(G),ed=tri.map(e=>{const d=[e[1][0]-e[0][0],e[1][1]-e[0][1]],l=Math.hypot(d[0],d[1])||1;return[d[0]/l,d[1]/l]}),cr=[0,1,2].map(i=>isCrack(i,188.6).td);
  let best=null,bs=-9;for(const pm of[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]){let sc=0;for(let i=0;i<3;i++)sc+=Math.abs(cr[i][0]*ed[pm[i]][0]+cr[i][1]*ed[pm[i]][1]);if(sc>bs){bs=sc;best=pm}}
  return best.map((j,i)=>[j,cr[i][0]*ed[j][0]+cr[i][1]*ed[j][1]<0?1:0])};
 const iceSeamU=(Q,mid,G)=>{const x=sT,on=flight==='score'&&S.ice!==0&&iceP&&x>186.9&&x<206.5;gl.uniform1f(Q.u('isOn'),on?1:0);if(!on)return;
  if(!ISK.map){ISK.map=isMap();tubeAt=-1;G=tube(x)}
  const A=new Float32Array(12),K=new Float32Array(12),Dd=new Float32Array(12),tri=G?isTri(G):null,fin=ease((x-186.9)/0.6),ex=G?G.eye[0]:0,ey=G?G.eye[1]:0;
  for(let i=0;i<3;i++){const cr=isCrack(i,x),u=G?clamp((x-ISK.t0[i])/ISK.D):0,kk=u*u*u*(u*(6*u-15)+10);let a=cr.A,b=cr.B;
   if(tri&&kk>0){const e=tri[ISK.map[i][0]],fl=ISK.map[i][1],E1=e[fl?1:0],E2=e[fl?0:1],P1=[E1[0]+mid[0]-ex,E1[1]+mid[1]-ey],P2=[E2[0]+mid[0]-ex,E2[1]+mid[1]-ey];
    a=[a[0]+(P1[0]-a[0])*kk,a[1]+(P1[1]-a[1])*kk];b=[b[0]+(P2[0]-b[0])*kk,b[1]+(P2[1]-b[1])*kk]}
   const tl=ISK.t0[i]+ISK.D,fls=x>tl?Math.exp(-(x-tl)/0.35):0,dis=clamp((x-ISK.dis[i])/ISK.DD),gone=1-ease((x-ISK.dis[i]-ISK.DD-2.0)/0.8);
   A.set([a[0],a[1],b[0],b[1]],i*4);K.set([fin*(0.34+0.30*fls)*gone,cr.k*(1-kk)*(1-kk),ICC[i][5],cr.len],i*4);Dd.set([dis,0,0.6*ease((x-tl)/1.0),ISK.DD],i*4)}
  gl.uniform4fv(Q.u('isA[0]'),A);gl.uniform4fv(Q.u('isK[0]'),K);gl.uniform4fv(Q.u('isD[0]'),Dd);gl.uniform2f(Q.u('isC'),mid[0]-ex,mid[1]-ey)};
 const ice=(w,h,scene,cam,skyF)=>{const x=sT;if(!iceP||S.ice===0||flight!=='score'||x<ICE[0]||x>ICE[1])return;
  const G=iceG||(iceG=iceMake(scene)),Q=iceP.m,U=Math.min(w,h);
  if(!G.a||G.a.w!==w||G.a.h!==h){for(const q of[G.a,G.b])if(q){gl.deleteTexture(q.t);gl.deleteFramebuffer(q.f)}
   const mir=()=>{for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT)};gl.activeTexture(gl.TEXTURE20);G.a=target(w,h,true);mir();gl.activeTexture(gl.TEXTURE21);G.b=target(Math.max(2,w>>1),Math.max(2,h>>1));mir();gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)}
  /* the looping light, once round every four bars */
  gl.disable(gl.BLEND);gl.bindVertexArray(emptyVAO);gl.bindFramebuffer(gl.FRAMEBUFFER,G.cau.f);gl.viewport(0,0,256,256);gl.useProgram(iceP.c.p);gl.uniform1f(iceP.c.u('uTau'),(x/(4*BAR))%1);gl.drawArrays(gl.TRIANGLES,0,3);
  const blit=q=>{gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scene.f);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,q.f);gl.blitFramebuffer(0,0,w,h,0,0,q.w,q.h,gl.COLOR_BUFFER_BIT,q.w===w?gl.NEAREST:gl.LINEAR);gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,w,h)};
  blit(G.a);blit(G.b);
  gl.activeTexture(gl.TEXTURE23);gl.bindTexture(gl.TEXTURE_2D,G.cau.t);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE22);gl.bindTexture(gl.TEXTURE_2D,G.body.t);
  gl.activeTexture(gl.TEXTURE21);gl.bindTexture(gl.TEXTURE_2D,G.b.t);gl.generateMipmap(gl.TEXTURE_2D);gl.activeTexture(gl.TEXTURE20);gl.bindTexture(gl.TEXTURE_2D,G.a.t);
  /* where the sheet is. No turning: it travels along the view axis only, gathering way like something let go. z is how far its middle has come past the lens */
  const Pc=icePose(x),Ua=[1,0,0],Va=[0,1,0],Wa=[0,0,1],O=[-Pc[0],-Pc[1],-Pc[2]],hb=ICH,hf=ICH;
  const my=-moonAt[1],mv=norm([moonAt[0],my,ICFZ]);let ML=[dot(mv,Ua),dot(mv,Va),dot(mv,Wa)];ML[2]=Math.max(0.22,ML[2]);ML=norm(ML);
  const bp=(x/5.4)%1,br=bp<0.4?ease(bp/0.4):1-ease((bp-0.4)/0.6),ck=new Float32Array(16),cg=new Float32Array(16);
  ICC.forEach((c,i)=>{const age=x-ICK[i];ck.set([c[0],c[1],c[2],c[3]],i*4);cg.set([age<0?-1:age,c[4],c[5],age<0?0:1-Math.exp(-age*3)],i*4)});
  gl.useProgram(Q.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  const f1=(n,a)=>gl.uniform1f(Q.u(n),a),f2=(n,a,b)=>gl.uniform2f(Q.u(n),a,b),f3=(n,v)=>gl.uniform3f(Q.u(n),v[0],v[1],v[2]);
  gl.uniform1i(Q.u('uA'),20);gl.uniform1i(Q.u('uBl'),21);gl.uniform1i(Q.u('uBody'),22);gl.uniform1i(Q.u('uCau'),23);gl.uniform1i(Q.u('uFilm'),5);
  gl.uniformMatrix3fv(Q.u('uRm'),false,[Ua[0],Ua[1],Ua[2],Va[0],Va[1],Va[2],Wa[0],Wa[1],Wa[2]]);gl.uniform4fv(Q.u('uCk'),ck);gl.uniform4fv(Q.u('uCg'),cg);
  f2('vp',w,h);f2('uMoon',moonAt[0],my);f2('uWd',0,0);f1('uHairK',1-ease((x-187.0)/0.6));f2('uExt',2.3*Math.max(0.66,0.75*w/U/ICFZ),2.3*Math.max(1.2,0.75*h/U/ICFZ));f2('uFr',0.5*w/U/ICFZ*1.95,0.5*h/U/ICFZ*1.95);f1('uSdB',0.02);f1('uIris',6);f1('uAirK',0.08);f1('uBub',iceKey([[178.4,0.6],[179.8,0.07]],x));f1('uCkD',0.06);f1('uTint',iceKey([[178.6,1],[181,0.22]],x));f1('uUnd',iceKey([[178.6,1],[181,0.35]],x));f3('uO',O);f3('uPot',potAt);f3('uML',ML);f1('T',x);f1('uFz',ICFZ);f1('uHf',hf);f1('uHb',hb);f1('uSd',0.035);
  f1('uFrost',iceKey([[179.2,0.45],[185,0.6]],x));f1('uCol',0.08);f1('uWet',0);
  f1('uMurk',iceKey([[174.3,0.42],[178.5,0.42],[180.5,0.05],[188.7,0.04]],x));f1('uOut',ease((x-187.3)/1.1));f1('uMoonI',0.3+0.7*Math.min(1,moonsNow[0]));
  f1('uHalo',iceKey([[175.9,0],[176.9,1],[178.5,1],[179.3,0]],x));f1('uHaloR',0.384*(skyF||0.46));f1('uBreath',br);f1('uWin',0);f1('uGain',1);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.activeTexture(gl.TEXTURE0)};
 // ---- the kaleidoscope, lowered from the eye. Only the Vessel site asks for it (stage.tube); see tube_parts.py for what is modelled
 let tubeP=null;try{tubeP={l:mk(quadVS,tubeFS),c:mk(quadVS,tubeCFS)}}catch(e){console.warn('tube',String(e).slice(0,900))}
 const TUBE={u:-1,at:0,tex:null,has:false,pw:1,ph:1,lay:null,on:false,test:null},TUBETH=0.30;
 const tubeSee=cv=>{gl.activeTexture(gl.TEXTURE28);if(!TUBE.tex){TUBE.tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,TUBE.tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
   for(const k of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.MIRRORED_REPEAT)}
  gl.bindTexture(gl.TEXTURE_2D,TUBE.tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
  try{gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,cv);gl.generateMipmap(gl.TEXTURE_2D);TUBE.has=true;TUBE.pw=cv.width||1;TUBE.ph=cv.height||1}catch(e){}
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.activeTexture(gl.TEXTURE0)};
 // a made-up picture for stills: a six-fold star of warm and iridescent glass on the dark
 const tubeTestPic=()=>{const c=document.createElement('canvas');c.width=540;c.height=1170;const x=c.getContext('2d');x.fillStyle='#05060d';x.fillRect(0,0,540,1170);x.translate(270,585);x.globalCompositeOperation='lighter';
  const R=mulberry=>{let a=mulberry;return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}},rn=R(7);
  const shapes=[];for(let i=0;i<46;i++)shapes.push([rn()*620,rn()*0.5,14+rn()*90,[28,44,190,265,320,160][i%6]+rn()*24,55+rn()*30,rn()]);
  for(let k=0;k<12;k++){x.save();x.rotate(k*Math.PI/3);if(k>5)x.scale(1,-1);for(const[r,a,s,h,l,q]of shapes){x.save();x.rotate(a);x.translate(r,0);x.rotate(q*6);const g=x.createLinearGradient(-s,0,s,0);g.addColorStop(0,'hsla('+h+',90%,'+l+'%,0)');g.addColorStop(.5,'hsla('+h+',95%,'+l+'%,.42)');g.addColorStop(1,'hsla('+(h+40)+',90%,'+l+'%,0)');
    x.fillStyle=g;x.beginPath();x.moveTo(-s,0);x.quadraticCurveTo(0,-s*(.25+q*.5),s,0);x.quadraticCurveTo(0,s*(.12+q*.3),-s,0);x.fill();x.restore()}x.restore()}
  const g=x.createRadialGradient(0,0,0,0,0,120);g.addColorStop(0,'rgba(255,226,170,.38)');g.addColorStop(1,'rgba(255,180,90,0)');x.fillStyle=g;x.beginPath();x.arc(0,0,120,0,7);x.fill();x.globalCompositeOperation='source-over';x.fillStyle='#fff6d8';x.beginPath();x.arc(-190,-500,22,0,7);x.fill();x.fillStyle='#05060d';x.beginPath();x.arc(-180,-506,19,0,7);x.fill();return c};
 const tubeRot=(v,ax,an)=>{const c=Math.cos(an),s=Math.sin(an),d=dot(ax,v),k=cross(ax,v);return[v[0]*c+k[0]*s+ax[0]*d*(1-c),v[1]*c+k[1]*s+ax[1]*d*(1-c),v[2]*c+k[2]*s+ax[2]*d*(1-c)]};
 // where the kaleidoscope is when the arm has gone u of the way down. The eye is at the origin, looking down -z; metres.
 // It comes straight back off the eye; the wrist turns its side to us while the forearm starts down (the hero view: eyepiece near and low on the left, the body
 // going away to the right); then the arm drops it out of the bottom of the frame, far end first tipping down. Keys: u, the eyepiece's place, yaw, pitch down, roll.
 // Everything but a breath of tremor is a function of u alone, so raising it is the same film backwards.
 const TUBEK=[[0,0,0,-0.004,0,0,0],[0.08,0,-0.001,-0.040,0,0.01,0.02],[0.18,-0.006,-0.008,-0.130,0.08,0.04,0.12],[0.32,-0.048,-0.038,-0.255,0.40,0.14,0.40],[0.48,-0.070,-0.080,-0.300,0.55,0.24,0.70],
   [0.64,-0.060,-0.150,-0.310,0.68,0.40,0.94],[0.82,-0.035,-0.275,-0.330,0.80,0.62,1.16],[1,0.020,-0.500,-0.340,0.90,0.90,1.36]];
 const tubeKey=u=>{const n=TUBEK.length;let i=0;while(i<n-2&&u>TUBEK[i+1][0])i++;const a=TUBEK[Math.max(0,i-1)],b=TUBEK[i],c=TUBEK[i+1],d=TUBEK[Math.min(n-1,i+2)],t=clamp((u-b[0])/(c[0]-b[0])),o=[];
  for(let k=1;k<7;k++){const m1=i>0?(c[k]-a[k])/(c[0]-a[0])*(c[0]-b[0]):(c[k]-b[k]),m2=i<n-2?(d[k]-b[k])/(d[0]-b[0])*(c[0]-b[0]):(c[k]-b[k]),t2=t*t,t3=t2*t;o.push((2*t3-3*t2+1)*b[k]+(t3-2*t2+t)*m1+(-2*t3+3*t2)*c[k]+(t3-t2)*m2)}return o};
 const tubePose=(u,t,ay)=>{const sm=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)},q=tubeKey(u),tr=u>0.02&&u<0.98?Math.min(1,u*8):0,yaw=q[3]+0.004*tr*Math.sin(t*6.1+2),pit=q[4]*(ay>1.3?1:0.8)+0.003*tr*Math.sin(t*4.7),
   P=[q[0]+0.0006*tr*Math.sin(t*7.3),q[1]*(ay>1.3?1:0.62)+0.0007*tr*Math.sin(t*9.1+1),q[2]],Z=norm([Math.sin(yaw)*Math.cos(pit),-Math.sin(pit),-Math.cos(yaw)*Math.cos(pit)]);
  let X=norm(cross(Z,[0,1,0])),Y=cross(X,Z);const ro=q[5]+0.004*tr*Math.sin(t*5.3),cr=Math.cos(ro),sr=Math.sin(ro),X2=[0,1,2].map(i=>X[i]*cr+Y[i]*sr),Y2=[0,1,2].map(i=>-X[i]*sr+Y[i]*cr),dist=Math.hypot(P[0],P[1],P[2]);
  // accommodation, in dioptres: from the far field to the eyepiece (no nearer than a near point of about 10 cm), a beat late; and away again as it leaves
  const Df=1/6,Dn=1/Math.max(0.10,dist+0.02),a1=sm((u-0.13)/0.22),a2=sm((u-0.80)/0.2),D=Df+(Dn-Df)*a1*(1-a2);
  return{P,X:X2,Y:Y2,Z,focus:1/D,pupil:0.0016+0.0019*sm(u/0.9),dist}};
 const tubeDo=(w,h,scene)=>{TUBE.on=false;if(!tubeP)return;let u=TUBE.u;const now=performance.now();
  if(S.tubeTest){u=flight==='score'?clamp(sT/3.4):-1;if(!TUBE.has)tubeSee(TUBE.test||(TUBE.test=tubeTestPic()))}else if(now-TUBE.at>2500)u=-1;
  if(!(u>=0&&u<1)||!TUBE.has)return;
  TUBE.on=true;if(sT<6)night=true;
  const sm=x=>{x=clamp(x);return x*x*x*(x*(6*x-15)+10)},U=Math.min(w,h),ay=h/U,q=tubePose(u,now/1000,ay),k=w*h>520000&&q.dist<0.10?0.5:1,lw=Math.max(2,Math.round(w*k)),lh=Math.max(2,Math.round(h*k));
  if(!TUBE.lay||TUBE.lay.w!==lw||TUBE.lay.h!==lh){if(TUBE.lay){gl.deleteTexture(TUBE.lay.t);gl.deleteFramebuffer(TUBE.lay.f)}gl.activeTexture(gl.TEXTURE29);TUBE.lay=target(lw,lh,true)}
  const my=-moonAt[1],L=norm([moonAt[0]*1.1,my*1.1+0.12,-1]),fa=[w/U,h/U],pa=[TUBE.pw/Math.min(TUBE.pw,TUBE.ph),TUBE.ph/Math.min(TUBE.pw,TUBE.ph)],ck=Math.max(fa[0]/pa[0],fa[1]/pa[1]);
  const wasB=gl.isEnabled(gl.BLEND),wasD=gl.isEnabled(gl.DEPTH_TEST);gl.bindVertexArray(emptyVAO);gl.disable(gl.BLEND);gl.disable(gl.DEPTH_TEST);
  gl.activeTexture(gl.TEXTURE29);gl.bindTexture(gl.TEXTURE_2D,TUBE.lay.t);gl.activeTexture(gl.TEXTURE28);gl.bindTexture(gl.TEXTURE_2D,TUBE.tex);
  // the thing itself, at half the pixels on a large screen: seen through a pupil it has no edge finer than that
  let Q=tubeP.l;gl.bindFramebuffer(gl.FRAMEBUFFER,TUBE.lay.f);gl.viewport(0,0,lw,lh);gl.useProgram(Q.p);
  gl.uniform1i(Q.u('uPic'),28);gl.uniform1i(Q.u('uFilm'),5);gl.uniform2f(Q.u('vp'),lw,lh);gl.uniform2f(Q.u('uPa'),pa[0]*ck,pa[1]*ck);gl.uniformMatrix3fv(Q.u('uR'),false,[q.X[0],q.X[1],q.X[2],q.Y[0],q.Y[1],q.Y[2],q.Z[0],q.Z[1],q.Z[2]]);
  gl.uniform3f(Q.u('uP'),q.P[0],q.P[1],q.P[2]);gl.uniform3f(Q.u('uL'),L[0],L[1],L[2]);gl.uniform4f(Q.u('uK'),TUBETH,q.focus,q.pupil,(now/1000)%64);
  gl.uniform4f(Q.u('uV'),S.tubeWarm==null?1:S.tubeWarm,0.62*TUBETH*sm((u-0.04)/0.22),1+0.45*sm((u-0.10)/0.4),sm((u-0.03)/0.14));gl.uniform1f(Q.u('uPicK'),Math.min(TUBE.pw,TUBE.ph));
  gl.drawArrays(gl.TRIANGLES,0,3);
  // laid over the night: the scene behind dimmed as a dark-adapting eye has it, the afterimage, and at the very start the picture itself, whole
  Q=tubeP.c;gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,w,h);gl.useProgram(Q.p);gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.ONE,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
  const Kf=sT<6?1:K('fade',sT),adapt=0.10+0.90*Math.pow(sm((u-0.10)/0.90),1.4),after=0.26*sm((u-0.10)/0.2)*(1-sm((u-0.42)/0.58));
  gl.uniform1i(Q.u('uLay'),29);gl.uniform1i(Q.u('uPic'),28);gl.uniform2f(Q.u('vp'),w,h);gl.uniform2f(Q.u('uPa'),pa[0]*ck,pa[1]*ck);gl.uniform4f(Q.u('uC'),1-sm(u/0.05),Kf*adapt,after,TUBETH);
  gl.drawArrays(gl.TRIANGLES,0,3);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);if(!wasB)gl.disable(gl.BLEND);if(wasD)gl.enable(gl.DEPTH_TEST);gl.activeTexture(gl.TEXTURE0)};
 const cut=n=>2.3626+n*BAR,SHOTS=[
  [0,{hand:0.1}],                                                                                                   // from very far off, drifting in as it gathers
  [cut(9), 2.3,[0.3,0.36],[3.0,3.5],[1,1],[0.5,0.56],-0.12,[0.66,0.58],[0.05,-0.02],{move:5.2,hand:0.28}],          // travels down to the rim and walks along it
  [cut(13),{move:4.6,hand:0.2}],
  [cut(20),0.6,[1.32,1.12],[3.9,3.3],[1,1],[0.46,0.5],0.1,[0.7,0.62],[-0.12,0.1],{move:3.6,hand:0.12}],             // a crane, up and over: an eye
  [cut(22),1.0,[0.3,0.42],[3.7,16],[0.85,1.15],[0.42,0.5],0.0,[0.62,0.5],[0,0],{move:3.6,hand:0.06}],                        // sun and moon: we fall back and back
  [cut(27),-0.7,[-0.42,-0.24],[3.8,3.4],[1,1],[0.5,0.5],0.16,[0.5,0.6],[0.1,0.02],{move:5,hand:0.3}],               // then dive, all that way, and pass beneath
  [cut(31),{move:5,hand:0.15}],                                                                                     // out again, as it comes apart
  [cut(38),3.1,[0.5,0.68],[3.1,2.6],[1,1],[0.46,0.46],0,[0.72,0.72],[0,0.09],{move:4.4,hand:0.26}],                           // into the ember, in the hand
  [cut(42),{move:5,hand:0.2}],
  [cut(46),0.4,[0.26,0.34],[8.2,7.2],[1.75,1.75],[0.8,0.95],0.14,[0.42,0.36],[0,0],{move:5.2,hand:0.05}],                    // a long lens, locked off: small pot, great moon
  [cut(50),2.2,[0.62,0.5],[15,11],[1,1],[0.34,0.38],-0.06,[0.6,0.56],[0.04,-0.04],{move:4.6,hand:0.05}],                     // as far back as we go: a coin in the dark
  [cut(52),{move:5,hand:0.22}],
  [cut(54),1.9,[0.26,0.5],[3.7,2.5],[1,1],[0.46,0.6],-0.1,[0.6,0.66],[-0.1,0.06],{move:4,hand:0.28}],                // the push in, before the drums
  [bars(0),0,[0.46,0.52],[3.4,3.1],[1,1],[0.46,0.5],0,[0.62,0.62],[0,0.06],{move:2.8,hand:0.3}],
  [bars(2),2.6,[0.3,0.42],[3.1,3.5],[1,1],[0.6,0.66],0.1,[0.56,0.5],[0.1,0],{move:2.6,hand:0.38}],                            // fire, from the ground, running
  [bars(4),0.9,[1.3,1.36],[3.3,2.7],[1,1],[0.46,0.46],0,[0.7,0.7],[-0.2,0.15],{move:1.7,hand:0.2}],                 // plasma: thrown up over it
  [bars(6),-1.2,[0.34,0.24],[8,15],[1,1],[0.36,0.32],0.05,[0.5,0.46],[0,0],{move:3.4,hand:0}],                               // dust: dead still, and very wide
  [215.23,0.9,[1.3,1.33],[5.2,5.1],[1,1],[0.5,0.5],0,[0.6,0.6],[0,0],{hand:0.04}],                                  // a cut, on the bar: nothing but a pan, seen from above. Then an eye. Then a nose
  [219.31,0.9,[1.33,1.44],[9.5,2.75],[1,1],[0.5,0.44],0,[0.6,0.62],[0.4,0.04],{move:1.4,hand:0.1}],                 // Laurie: "the pan base flies up to the camera". We go over the top of it and it comes up the tube like a moon up a well, slowly, then all at once
  [bars(11.4),0.9,[1.44,1.47],[2.75,2.6],[1,1],[0.44,0.44],0,[0.62,0.62],[0.04,-0.03],{move:0.3,hand:0.06}],        // it has arrived: face to face with the base, at the zenith
  [bars(12.6),1.5,[0.4,0.62],[3.4,12],[1,1],[0.62,0.44],0.08,[0.52,0.42],[0.06,0],{move:3.4,hand:0.15}],            // and it falls away from us, into sand
  [cut(74),{move:5,hand:0.1}]];
 const PM=(sky.photo||{moonA:[160,56]}).moonA.map(v=>v*Math.PI/180);
 const posed=(i,x)=>{const s=SHOTS[i],o=s[s.length-1];if(s.length<4){const az=AZ0+AZV*x,el=K('el',x);return{az,el,dist:K('dist',x),lens:1,sky:0.46,skyAz:PM[0]-0.36*Math.sin(az),skyEl:-0.2-0.7*Math.min(el,0.85),roll:0,hand:o.hand}}
  const end=i+1<SHOTS.length?SHOTS[i+1][0]:DUR,k=clamp((x-s[0])/(end-s[0])),e=k*k*(3-2*k)*0.55+k*0.45,m=v=>v[0]+(v[1]-v[0])*e,F=m(s[5]);
  return{az:AZ0+AZV*x+s[1],el:m(s[2]),dist:m(s[3]),lens:m(s[4]),sky:F,skyAz:PM[0]-s[6]/F,skyEl:PM[1]-m(s[7])/F,roll:m(s[8]),hand:o.hand}};
 const turnTo=(a,b)=>a+((b-a+Math.PI*9)%(Math.PI*2)-Math.PI),swoop=k=>k*k*k*(k*(6*k-15)+10);
 const body=x=>{let i=SHOTS.length-1;while(i>0&&x<SHOTS[i][0])i--;const s=SHOTS[i],o=s[s.length-1],P=posed(i,x);P.i=i;P.since=x-s[0];P.cutAt=o.move?-1e3:s[0];
  if(i&&o.move&&P.since<o.move){const A=posed(i-1,x),k=swoop(P.since/o.move),q=n=>A[n]+(P[n]-A[n])*k;const t=turnTo(A.az,P.az),u=turnTo(A.skyAz,P.skyAz);
   Object.assign(P,{az:A.az+(t-A.az)*k,skyAz:A.skyAz+(u-A.skyAz)*k,el:q('el'),dist:Math.exp(Math.log(A.dist)*(1-k)+Math.log(P.dist)*k),lens:q('lens'),sky:q('sky'),skyEl:q('skyEl'),roll:q('roll'),hand:q('hand')})}
  return P};
 // a hand: slow sway, the small corrections on top of it, and a breath
 const sway3=(x,p)=>0.55*Math.sin(x*0.83+p)+0.3*Math.sin(x*1.91+p*2.3)+0.06*Math.sin(x*3.1+p*3.1);
 const held=(x,h)=>({pan:h*0.017*sway3(x,1.3),tilt:h*(0.013*sway3(x*0.93,4.1)+0.004*Math.sin(x*1.6)),roll:h*0.013*sway3(x*0.71,2.2),dist:1+h*0.012*sway3(x*0.6,5.5)});
 const shotNow=(x,beat)=>{const P=body(x),L=body(Math.max(x-0.5,P.cutAt,0)),same=P.i===L.i||P.cutAt<0,H=held(x,P.hand);
  let pan=H.pan,tilt=H.tilt;if(same){pan+=clamp((turnTo(L.az,P.az)-L.az)*0.3,-0.13,0.13);tilt+=clamp((P.el-L.el)*0.3,-0.1,0.1)}                    // the aim arrives after the body
  const k=P.hand*0.008*Math.exp(-P.since*2.2);if(P.since>0){pan+=k*Math.sin(P.since*4.5);tilt+=k*0.7*Math.sin(P.since*3.6+0.6)}                     // and a hand has to find its frame after a cut
  tilt+=beat*P.hand*0.006;P.pan=pan;P.tilt=tilt;P.roll+=H.roll+clamp((turnTo(L.az,P.az)-L.az)*(same?-0.12:0),-0.06,0.06);P.dist*=H.dist*(S.lens>0?K('lnear',x):1);return P};
 const DUR=opts.duration||275.5,AZ0=1.2,AZV=0.035;let sT=0,Tfree=0,spinT=0;const look={az:0,el:0,taz:0,tel:0};
 const order=new Int32Array(N),depth=new Float32Array(N);
 let raf=0,last=0,fr=null;
 let frozen=false,gongAt=0,offline=0,slow=0.016,lastDrop=0,quality=1,drops=0,tier=0,fine=1,M=N,night=false;   // tier 1: a phone that is still struggling at half the pixels. fine: how much of the detailed pot is in the picture
 // ---- the air: bodies under gravity round the pot, and the paths the voice burns with them
 S.air=1;Object.assign(SCORE,{
  lstars:[[0,0],[14,0],[20,0.3],[44,0.35],[62,0.5],[73,0.5],[77,1],[89,1],[93,0.4],[100,1],[122,1],[127,0.3],[148,0.4],[152,0.9],[171,0.9],[176,0.5],[187,0.5],[190,0.32],[214.9,0.32],[215.23,0],[216.9,0],[218,0.3],[240,0.3],[243,0.5],[258,0.5],[266,0.15],[272,0]],
  ltrail:[[0,0],[300,0]],   /* 1 Jan, Laurie: "the note line comets are confusing and can be turned off". The score they had is kept in shelf/air_parts_v1-live.py */
  lgrav: [[0,0],[106,0],[110,1],[119,1],[124,0],[149,0],[152.5,0.9],[160,0.9],[164,0],[241.2,0],[242.3,1],[247,0.8],[250,0],[275.5,0]]});
 const GPASS=[[106,124],[149,164],[241.2,250]],gravNow=x=>{if(flight!=='score'||!(S.air>0))return[0,0,0];for(const g of GPASS)if(x>=g[0]&&x<g[1])return[K('lgrav',x),x-g[0],0.6*K('lgrav',x)];return[0,0,0]};
 const AIR=(()=>{const N=220,TR=5,T0=3,TL=300,LIFE=5.6,GM=1,P=new Float32Array(N*3),W=new Float32Array(N*3),M=new Float32Array(N),SD=new Float32Array(N),SZ=new Float32Array(N),HT=new Float32Array(N),acc=new Float32Array(N*3),buf=new Float32Array((N+TR*TL)*8);
  let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  for(let i=0;i<N;i++){const r=i>=3&&i<8?1.9+0.28*(i-3):1.3+2.7*Math.pow(rnd(),0.8),a=rnd()*6.2832,inc=(rnd()-0.5)*0.8,v=Math.sqrt(GM/r)*(0.78+0.36*rnd());
   P[i*3]=r*Math.cos(a);P[i*3+1]=r*inc*Math.sin(a+1);P[i*3+2]=r*Math.sin(a);W[i*3]=-v*Math.sin(a);W[i*3+1]=v*inc*Math.cos(a+1);W[i*3+2]=v*Math.cos(a);M[i]=i<3?0.035:0.0006+0.003*rnd()*rnd();SD[i]=rnd();SZ[i]=i<3?1:Math.pow(rnd(),3)}
  // one step of the sim: the pot holds them all, they hold each other a little, the three heavy ones gather company and throw it away again
  const step=h=>{acc.fill(0);for(let i=0;i<N;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],q=x*x+y*y+z*z,r2=q+0.09,k=-GM/(r2*Math.sqrt(r2)),r=Math.sqrt(q)||1e-3,out=r<1.25?1.6*(1.25-r)/r:r>5.2?-0.25*(r-5.2)/r:0;
     acc[i*3]+=(k+out)*x;acc[i*3+1]+=(k*1.5+out)*y;acc[i*3+2]+=(k+out)*z;
     for(let j=i+1;j<N;j++){const dx=P[j*3]-x,dy=P[j*3+1]-y,dz=P[j*3+2]-z,d2=dx*dx+dy*dy+dz*dz+0.014,inv=1/(d2*Math.sqrt(d2)),a=M[j]*inv,b=M[i]*inv;acc[i*3]+=a*dx;acc[i*3+1]+=a*dy;acc[i*3+2]+=a*dz;acc[j*3]-=b*dx;acc[j*3+1]-=b*dy;acc[j*3+2]-=b*dz}}
    for(let i=0;i<N*3;i++){W[i]+=acc[i]*h;P[i]+=W[i]*h}};
  for(let i=0;i<90;i++)step(0.05);
  // the paths: each of five motes keeps the last three seconds of where it has been, stamped with the second of the song
  const hist=[],head=new Int32Array(TR),sung=new Float32Array(TR);for(let k=0;k<TR;k++)hist.push(new Float32Array(TL*4).fill(-99));
  const put=(k,x,y,z,ts)=>{const h=hist[k],i=head[k]*4;h[i]=x;h[i+1]=y;h[i+2]=z;h[i+3]=ts;head[k]=(head[k]+1)%TL};
  // a second of the film: the sim moves on, and whoever the voice has taken is carried to the height of the note, quickens, and writes
  const tick=(x,dt,e,pitch)=>{const want=flight==='score'&&S.air>0?K('ltrail',x):0,n=Math.round(want*TR);step(Math.min(dt,0.05)*0.5);
   for(let k=0;k<TR;k++){const i=T0+k,on=k<n&&e>0.2,b=i*3;sung[k]+=((on?1:0)-sung[k])*Math.min(1,dt*(on?5:1.2));HT[i]=sung[k];
    if(sung[k]>0.02){const yT=-0.15+1.75*pitch+0.22*Math.sin(k*2.4),px=P[b],py=P[b+1],pz=P[b+2];P[b+1]+=(yT-py)*Math.min(1,dt*3.4)*sung[k];W[b+1]*=1-Math.min(1,dt*3)*sung[k];
     const r=Math.hypot(P[b],P[b+2])||1,tx=-P[b+2]/r,tz=P[b]/r,vt=W[b]*tx+W[b+2]*tz,goal=(vt<0?-1:1)*1.75*Math.sqrt(GM/Math.max(r,1.3));W[b]+=tx*(goal-vt)*Math.min(1,dt*1.5)*sung[k];W[b+2]+=tz*(goal-vt)*Math.min(1,dt*1.5)*sung[k];
     if(on){put(k,(px+P[b])/2,(py+P[b+1])/2,(pz+P[b+2])/2,x-dt/2);put(k,P[b],P[b+1],P[b+2],x)}}}};
  let prog=null,vao=null,vbo=null,at=-9;
  const draw=(w,ht,V,f,t,dt,x,focusD,ap,moon,lit,e,pitch)=>{
   if(Math.abs(x-at)>0.6&&flight==='score'&&K('ltrail',x)>0){for(let k=0;k<TR;k++){hist[k].fill(-99);sung[k]=0}for(let u=x-5.5;u<x;u+=0.05){const v=sampleVoice(u);tick(u,0.05,Math.min(1,v[0]*1.8),v[1])}}   // after a jump in the song, the last three seconds are lived again so the paths are there
   else if(lit>=0.004||(flight==='score'&&K('ltrail',x)>0))tick(x,dt,e,pitch);at=x;if(lit<0.004)return;
   if(!prog){prog=mk(airVS,airFS);vao=gl.createVertexArray();vbo=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,buf.byteLength,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,32,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,32,16)}
   let n=0;for(let i=0;i<N;i++){const o=n*8;buf[o]=P[i*3];buf[o+1]=P[i*3+1];buf[o+2]=P[i*3+2];buf[o+3]=SD[i];buf[o+4]=0;buf[o+5]=0;buf[o+6]=SZ[i];buf[o+7]=HT[i];n++}
   for(let k=0;k<TR;k++){const h=hist[k];for(let j=0;j<TL;j++){const a=(x-h[j*4+3])/LIFE;if(a<0||a>=1)continue;const o=n*8;buf[o]=h[j*4];buf[o+1]=h[j*4+1];buf[o+2]=h[j*4+2];buf[o+3]=j/TL+k;buf[o+4]=1;buf[o+5]=a;buf[o+6]=0.5;buf[o+7]=1;n++}}
   const Q=prog;gl.useProgram(Q.p);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferSubData(gl.ARRAY_BUFFER,0,buf,0,n*8);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
   gl.uniformMatrix4fv(Q.u('view'),false,V);gl.uniform2f(Q.u('focal'),f,f);gl.uniform2f(Q.u('vp'),w,ht);gl.uniform2f(Q.u('moon'),moon[0],moon[1]);gl.uniform3fv(Q.u('uC'),C);gl.uniform3fv(Q.u('uE1'),e1);gl.uniform3fv(Q.u('uUp'),up);gl.uniform3fv(Q.u('uE2'),e2);
   gl.uniform1f(Q.u('uR'),R);gl.uniform1f(Q.u('time'),t);gl.uniform1f(Q.u('lit'),lit);gl.uniform1f(Q.u('focusD'),focusD);gl.uniform1f(Q.u('ap'),ap);gl.drawArrays(gl.POINTS,0,n);gl.bindVertexArray(emptyVAO);gl.bindBuffer(gl.ARRAY_BUFFER,null)};
  return{draw,step,N}})();
 function frame(now){raf=requestAnimationFrame(frame);
  // if the phone cannot keep up, ask for fewer pixels, never fewer frames
  const gone=last?Math.min(0.1,(now-last)/1000):0;if(!opts.size&&!offline&&gone>0){slow=slow*0.97+gone*0.03;if(slow>0.034&&now-lastDrop>2500&&quality<=0.5&&!tier){tier=1;lastDrop=now;slow=0.02}else if(slow>0.034&&now-lastDrop>2500&&quality>0.5){quality=Math.max(0.5,quality*0.84);lastDrop=now;slow=0.02;drops++}else if(slow<0.0215&&quality<1&&!tier&&drops<6&&now-lastDrop>7000){quality=Math.min(1,quality/0.84);lastDrop=now}}   // when it is running easily again the pixels come back
  const dpr=Math.min(devicePixelRatio||1,2)*quality,w=opts.size?opts.size[0]:cv.clientWidth*dpr|0,ht=opts.size?opts.size[1]:cv.clientHeight*dpr|0;if(!w||!ht)return;
  if(cv.width!==w||cv.height!==ht){cv.width=w;cv.height=ht}
  const dt=last?Math.min(0.1,(now-last)/1000):0;last=now;clock+=dt*S.speed;const t=(now-now0)/1000,Umin=Math.min(w,ht);
  // where we are in the song: its own clock while it plays, a silent clock otherwise
  {const sgt=songTime();if(sgt>=0&&(PL||snd.ctx.state==='running')&&!offline){sT=sgt%DUR;Tfree=sT}else{Tfree=(Tfree+(frozen?0:dt*S.speed))%DUR;sT=Tfree}}
  spinT+=dt*K('spin',sT)*S.speed;look.az+=(look.taz-look.az)*Math.min(1,dt*6);look.el+=(look.tel-look.el)*Math.min(1,dt*6);
  const bp=((sT-0.725)/(60/73.28))%1,beat=K('beat',sT)*0.4*(0.5-0.5*Math.cos(Math.PI*((sT-0.725)/(60/73.28))));
  finger.on+=((finger.down?1:0)-finger.on)*Math.min(1,dt*(finger.down?12:3));finger.speed*=Math.exp(-dt*3);
  lamps.on+=((lamps.want?1:0)-lamps.on)*Math.min(1,dt*2.5);spin.v+=(-0.7*spin.x-1.5*spin.v)*dt;spin.x=clamp(spin.x+spin.v*dt,-1.7,1.7);
  lamps.pull+=((finger.down?1:0)-lamps.pull)*Math.min(1,dt*2);
  listen(performance.now());
  const hv=new Float32Array(16),hn=performance.now();let flare=0;snd.hits.forEach((q,i)=>{const age=(hn-q.t)/1000,k=age<5?q.k*Math.min(1.4,S.react):0;hv.set([age,k,q.b,0],i*4);flare+=k*Math.exp(-age/0.6)});lamps.flare=Math.min(1,flare);
  const moonAng=t*0.13+(flight==='score'?0:yaw*0.3), visit=S.moon*ease((Math.sin(t*6.2832/75-2.2)-0.78)/0.2);
  const shot=flight==='score'?shotNow(sT,beat):null;
  if(shot&&mine){mine.age+=dt;const bar=Math.floor((sT-2.3626)/BAR),key=shot.i;if(ptr.size<2)mine.idle+=dt;
   if(mine.back<0&&mine.idle>=(HOLD-0.5)*BAR&&(bar!==mine.bar||mine.idle>=(HOLD+0.6)*BAR)){mine.back=0;mine.len=BACK+1.3*Math.min(1,Math.abs(turnTo(shot.az,yaw)-shot.az)/2.6)}                                  // the first bar line after three and a half measures: never more than half a bar from four
   else if(mine.back>=0){mine.back+=dt;if(key!==mine.key&&shot.cutAt>=0)mine.back=1e3}                                                        // if the film cuts on the way back, take the cut
   mine.bar=bar;mine.key=key;const w=mine.back<0?1:1-swoop(clamp(mine.back/(mine.len*BAR)));
   if(w<=0)mine=null;else{const a=Math.exp(-mine.age*0.9),H=held(sT,0.15),u={az:yaw,el:pitch,dist:dist*3.2,lens:mine.lens,sky:mine.sky,roll:mine.roll*a+H.roll*(1-a),pan:mine.pan*a+H.pan*(1-a),tilt:mine.tilt*a+H.tilt*(1-a),hand:0.15,
     skyAz:mine.skyAz+(yaw-mine.az)*0.36,skyEl:clamp(mine.skyEl-0.5*(pitch-mine.el),-0.9,0.5)},q=n=>shot[n]+(u[n]-shot[n])*w;
    // which way round it goes is decided once, and kept, even if the film's own camera crosses to the other side meanwhile
    const way=(k,to,from)=>{let d=turnTo(from,to)-from;if(mine[k]!==undefined)d+=Math.PI*2*Math.round((mine[k]-d)/(Math.PI*2));return mine[k]=d},da=way('da',u.az,shot.az),ds=way('ds',u.skyAz,shot.skyAz);
    Object.assign(shot,{az:shot.az+da*w,skyAz:shot.skyAz+ds*w,el:q('el'),dist:Math.exp(Math.log(shot.dist)*(1-w)+Math.log(u.dist)*w),lens:q('lens'),sky:q('sky'),skyEl:q('skyEl'),roll:q('roll'),pan:q('pan'),tilt:q('tilt'),hand:q('hand'),i:-9,cutAt:-1e3})}}
  seen=shot?{...shot}:null;
  const u=flight==='free'?(clock%40)/40:flight==='score'?sT/DUR:(clock%loopLen())/loopLen(); if(!feats&&flight!=='free')feats=measure();
  const Fv={near:.5,fast:.3,az:0,az2:0,high:.5,dist:R*2.8};if(feats&&flight!=='free')for(const k in feats)Fv[k]=at(feats[k],u);
  const bareK=bareNow(sT),m=bareK?0:S.animate?S.motion:0,g=i=>gen(i,u),Ph=6.2832*u;
  let eye,fw,right,down,f=Umin*1.35,aim=[0,0];
  if(flight==='mine'||flight==='close'){const k=pose(clock);eye=k.slice(0,3);
   // her route; the aim leans towards the pot and the zoom keeps it large
   fw=norm(add(mul(norm(k.slice(3,6)),0.3),norm(sub(C,eye)),0.7));const dn=k.slice(6,9);down=norm(add(dn,fw,-dot(dn,fw)));right=cross(down,fw);
   f=Umin*clamp(Fv.dist/R*0.46,1.15,5.5)}
  else{let d=R*3.2*dist,el=pitch,az=yaw;if(flight==='drift'){[az,el,d]=drift(Ph);d*=dist}
   if(flight==='orbit'){[az,el,d]=low(Ph);d*=dist}
   if(shot){az=shot.az;el=shot.el;d=R*shot.dist;f*=shot.lens}
   far=d/R*Umin*1.35/f;eye=orbitEye(az,el,d);fw=norm(sub(C,eye));right=norm(cross(fw,up));down=cross(fw,right);
   aim=shot?[shot.pan,shot.tilt]:(h=>[h.pan,h.tilt])(held(t,0.2));fw=norm(add(add(fw,right,aim[0]),down,aim[1]));right=norm(cross(fw,up));down=cross(fw,right)}
  const roll=(shot?shot.roll:0)+(flight==='drift'?0:m*0.2)*Math.sin(Ph*2+Fv.az*3)*Fv.fast,r0=right,d0=down;
  right=add(mul(r0,Math.cos(roll)),d0,Math.sin(roll));down=add(mul(d0,Math.cos(roll)),r0,-Math.sin(roll));
  f*=1+m*0.12*(g(20)-0.5);
  const V=[right[0],down[0],fw[0],0,right[1],down[1],fw[1],0,right[2],down[2],fw[2],0,-dot(right,eye),-dot(down,eye),-dot(fw,eye),1];
  // where the finger meets the base of the pot, so the lamps can follow it
  let touch=null;{const dir=norm(add(add(mul(right,finger.x*Umin/f),down,finger.y*Umin/f),fw,1)),den=dot(dir,up);
   if(Math.abs(den)>0.08){const s=dot(sub(C,eye),up)/den;if(s>0){touch=add(eye,dir,s);const o=sub(touch,C),L=Math.hypot(...o);if(L>R*1.3)touch=add(C,o,R*1.3/L)}}}
  const tp=touch?sub(touch,C):[0,0,0],tuv=[dot(tp,e1)/R,dot(tp,e2)/R],tm=performance.now();
  if(touch&&(pending||(finger.down&&Math.hypot(tuv[0]-lastRip.x,tuv[1]-lastRip.y)>0.3&&tm-lastRip.t>220/slowly()))){rips.push({x:tuv[0],y:tuv[1],t:tm,k:pending?1:0.6});if(rips.length>6)rips.shift();lastRip={x:tuv[0],y:tuv[1],t:tm};pending=false}
  if(flight==='score'){for(const g of[225.05,229.11,240.94])if(gongAt<g&&sT>=g&&sT-g<0.5){rips.push({x:0,y:0,t:tm,k:1});if(rips.length>6)rips.shift()}gongAt=sT}   // as it arrives it is struck once, like the pan it is, and once more as it leaves
  // the detailed pot is 46,000 splats, the light one 16,000. When it is tiny, or scattered to dust, or the phone is slow, nobody can tell: so it is switched off, not merely faded
  {const want=!tier&&((flight==='score'&&sT>214.3&&sT<217.9)||(far<7.5&&(!shot||(K('sharp',sT)>0.2&&K('scatter',sT)<0.8))))?1:0;fine=offline?want:clamp(fine+(want?1:-1)*dt/0.7);M=fine>0.004?N:nA}
  for(let k=0;k<M;k++){order[k]=k;depth[k]=fw[0]*pos[k*3]+fw[1]*pos[k*3+1]+fw[2]*pos[k*3+2]}
  order.subarray(0,M).sort((a,b)=>depth[b]-depth[a]);
  if(!targets||targets[0].w!==w||targets[0].h!==ht){if(targets)for(const x of targets){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}
   targets=[target(w,ht)];for(let i=1;i<=6;i++)targets.push(target(Math.max(2,w>>i),Math.max(2,ht>>i),true))}
  const scene=targets[0],pyr=targets.slice(1);
  // sky
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,w,ht);gl.disable(gl.BLEND);gl.bindVertexArray(emptyVAO);
  const camAz=Math.atan2(dot(fw,e2),dot(fw,e1)),camEl=Math.asin(clamp(-dot(fw,up),-1,1));
  let Q=P.sky;gl.useProgram(Q.p);gl.uniform2f(Q.u('vp'),w,ht);const skyF=shot?shot.sky:0.46;gl.uniform1f(Q.u('focal'),Umin*(skyReady?skyF:0.85));gl.uniform1f(Q.u('sroll'),shot?shot.roll:0);const sway=Math.sin(camAz),st=songTime(),cue=snd.list&&snd.list.song&&snd.list.song.cue,bump=(x,w)=>Math.exp(-x*x/(w*w));
  // the moon: steady, flaring on its two words, then waxing and waning; it melts from one shape to the other where the score says
  const melt=K('moon',sT);let mG=0.85;
  if(st>=0&&cue){mG+=0.5*bump(st-cue.first-0.25,0.42)+0.5*bump(st-cue.second-0.3,0.5);
   const wv=ease((st-cue.wax[0])/0.8)*(1-ease((st-cue.wax[1])/2.5));mG*=1+0.3*wv*Math.sin((st-cue.wax[0])*1.9)}
  mG*=1-0.6*K('dim',sT);moonsNow=[mG,melt];
  const PH=sky.photo||{moonA:[160,56],crop:[70,32],moon_on:[0],moon_off:[0]},skyAz=(shot?shot.skyAz:PH.moonA[0]*Math.PI/180+0.36*sway)+aim[0]+look.az,skyEl=(shot?shot.skyEl:-0.2-0.7*Math.min(camEl,0.85))-aim[1]+look.el;   // in a framed shot the sky is hung so the moon sits where the shot wants it
  gl.uniform1f(Q.u('az'),skyReady?skyAz:camAz+t*0.012);
  gl.uniform1i(Q.u('skyA'),2);gl.uniform1i(Q.u('skyB'),3);gl.uniform1i(Q.u('moonTex'),4);gl.uniform1f(Q.u('hasSky'),skyReady?1:0);gl.uniform1f(Q.u('gain'),S.sky);gl.uniform2f(Q.u('moons'),mG,0);
  gl.uniform4f(Q.u('moonP'),PH.moonA[0],PH.moonA[1],PH.crop[0],PH.crop[1]);gl.uniform1f(Q.u('skyMix'),skyReady?melt:0);
  gl.uniform1f(Q.u('shiftB'),skyReady?PH.moon_on[0]-PH.moon_off[0]:0);
  // where the moon sits on the screen, so its light can follow it
  {const da=PH.moonA[0]*Math.PI/180-skyAz,em=PH.moonA[1]*Math.PI/180,xw=Math.cos(em)*Math.sin(da),yw=Math.sin(em),zw=Math.cos(em)*Math.cos(da),ce=Math.cos(skyEl),se=Math.sin(skyEl),
    yv=yw*ce-zw*se,zv=zw*ce+yw*se,th=Math.acos(clamp(zv,-1,1)),l=Math.hypot(xw,yv)||1,F=skyF,X=F*th*xw/l,Y=-F*th*yv/l,cr=Math.cos(shot?shot.roll:0),sr=Math.sin(shot?shot.roll:0);moonAt=[X*cr+Y*sr,-X*sr+Y*cr];eclSky=[skyAz,skyEl,F,shot?shot.roll:0,PH.moonA[0]*Math.PI/180,PH.moonA[1]*Math.PI/180]}
  gl.uniform1f(Q.u('el'),skyReady?skyEl:0.42-0.22*camEl+m*0.06*Math.sin(Ph*3));gl.uniform1f(Q.u('sun'),S.sun);gl.uniform1f(Q.u('time'),t);
  {const d=sub(C,eye),z=Math.max(0.1,dot(d,fw));potAt=[dot(d,right)*f/z/Umin,-dot(d,down)*f/z/Umin,f*R/z/Umin];gl.uniform3f(Q.u('pot'),dot(d,right)*f/z,-dot(d,down)*f/z+Umin*0.012*Math.sin(t*0.5),f*R/z);gl.uniform1f(Q.u('pigeon'),S.pigeon)}
  gl.uniform1f(Q.u('moonAz'),sky.moon[0]+18*Math.sin(t*0.05));gl.uniform1f(Q.u('moonEl'),sky.moon[1]-13);
  sky.colours.forEach((c,i)=>gl.uniform3fv(Q.u('c'+i),mul(hex(c),S.sky)));gl.uniform1fv(Q.u('line[0]'),sky.skyline);gl.drawArrays(gl.TRIANGLES,0,3);
  ECB.fr++;{const ecLive=ECB.live&&flight==='score'&&sT>ECL[0]-2.6&&sT<ECL[3]+3.2&&(!tier||(ECB.fr&1));
  if(S.eclipse!==0&&ECB.fr>3&&(ECB.n!==N||ecLive)){const t0=performance.now(),first=ECB.n!==N,au=gl.getParameter(gl.ACTIVE_TEXTURE),Z=ECB.S,sd=ECB.side;ECB.n=N;
   if(!ECB.T){gl.activeTexture(gl.TEXTURE31);ECB.F=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,ECB.F);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,32,48,0,gl.RGBA,gl.UNSIGNED_BYTE,ECF);
    for(const kk of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,kk,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.activeTexture(gl.TEXTURE30);ECB.T=target(Z,Z)}
   /* the eye really travels, and the picture is taken through a shift lens: the film plane stays parallel to the base and the base's own plane is held
      exactly where it was in the picture, so the outline and every mark on the base stand still while whatever lies off that plane slides: the walls a little,
      the mirrored world beneath the metal a great deal. That sliding is the pot's living reflection. */
   const lp=6.2831853*(sT-ECB.t0)/ECB.loop,ev=ECB.eyeFix||[ECB.azc+ECB.azw*Math.cos(lp),ECB.elc+ECB.elw*Math.sin(lp),ECB.d],ce=Math.cos(ev[1]),se=Math.sin(ev[1]);
   const Ee=add(add(add(C,e1,R*ev[2]*ce*Math.cos(ev[0])),e2,R*ev[2]*ce*Math.sin(ev[0])),up,R*ev[2]*se),dE=sub(Ee,C);
   const fb=mul(up,-sd),rb=norm(e1),db=cross(fb,rb),Z0=Math.max(0.2*R,sd*(dot(dE,up)-ECB.ph*R)),rb2=add(rb,fb,(dot(dE,rb)-ECB.cen[0]*R)/Z0),db2=add(db,fb,(dot(dE,db)-ECB.cen[1]*R)/Z0),fo=Z*ECB.kd*Z0/R;
   const Vb=[rb2[0],db2[0],fb[0],0,rb2[1],db2[1],fb[1],0,rb2[2],db2[2],fb[2],0,-dot(rb2,Ee),-dot(db2,Ee),-dot(fb,Ee),1];
   if(first||!ECB.ob||ECB.ob.length!==N||ECB.sd0!==sd){ECB.sd0=sd;ECB.ob=new Int32Array(N);const ob=ECB.ob;for(let k=0;k<N;k++){ob[k]=k;depth[k]=fb[0]*pos[k*3]+fb[1]*pos[k*3+1]+fb[2]*pos[k*3+2]}ob.sort((a,b)=>depth[b]-depth[a])}
   const Qb=P.splat,sb=(n,v)=>gl.uniform1f(Qb.u(n),v);gl.useProgram(Qb.p);gl.bindVertexArray(splatVAO);gl.activeTexture(au);gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,ECB.ob,gl.DYNAMIC_DRAW);
   gl.bindFramebuffer(gl.FRAMEBUFFER,ECB.T.f);gl.viewport(0,0,Z,Z);gl.clearBufferfv(gl.COLOR,0,[0,0,0,0]);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.uniformMatrix4fv(Qb.u('view'),false,Vb);gl.uniform2f(Qb.u('focal'),fo,fo);gl.uniform2f(Qb.u('vp'),Z,Z);gl.uniform3fv(Qb.u('cam'),Ee);gl.uniform1i(Qb.u('nA'),nA);gl.uniform1i(Qb.u('uCopy'),0);
   for(const n of['aperture','uBok','uZone','uSwirl','uFlow','uRipple','uTwist','uStretch','uSpin','uHue','uWave','uExt','uScatter','uSplit','uRise','uBeat','uGhost','uDim','uLevel','uVoiceS','uForm','uDrag','uPull','uWarp','uLights'])sb(n,0);sb('uIrid',ECB.irid);
   sb('uSize',1);sb('uSat',1);sb('uExpo',1);sb('uReveal',1);sb('mixv',1);sb('focusD',R*8);
   {const gb=ECB.g,gw=ECB.gw,gp=6.2831853*(sT-ECB.t0)/(ECB.loop*1.5);gl.uniform3f(Qb.u('uG'),gb[0]*Math.exp(gw*Math.sin(gp)),gb[1]*Math.exp(gw*Math.sin(gp+2.1)),gb[2]*Math.exp(gw*Math.sin(gp+4.2)))}gl.uniform3f(Qb.u('uTint'),1,1,1);gl.uniform3f(Qb.u('uGrav'),0,0,0);gl.uniform3f(Qb.u('uVoice'),0,0,0);
   gl.uniform4fv(Qb.u('uHit[0]'),new Float32Array(16));gl.uniform4fv(Qb.u('uTap[0]'),new Float32Array(16));gl.uniform4fv(Qb.u('uRip[0]'),new Float32Array(24));gl.uniform4f(Qb.u('uFinger'),0,0,0,0);gl.uniform4f(Qb.u('uMus'),0,9,0,0);gl.uniform2f(Qb.u('uPotS'),0,0);
   gl.uniform3fv(Qb.u('uMoonL[0]'),[0,-1,0.5,0,1,0.5]);gl.uniform3fv(Qb.u('uMoonC[0]'),[0.75,0.78,0.84,0.75,0.78,0.84]);gl.uniform1fv(Qb.u('uStr[0]'),new Float32Array(12));
   gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);
   gl.activeTexture(gl.TEXTURE30);gl.bindTexture(gl.TEXTURE_2D,ECB.T.t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
   gl.activeTexture(au);gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,w,ht);gl.disable(gl.BLEND);const ms=performance.now()-t0;if(first)ECB.ms=ms;else ECB.lms=ECB.lms?ECB.lms*0.9+ms*0.1:ms}}
  // splats
  Q=P.splat;gl.useProgram(Q.p);gl.bindVertexArray(splatVAO);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,order.subarray(0,M),gl.DYNAMIC_DRAW);
  const set=(n,v)=>gl.uniform1f(Q.u(n),v);
  // the focus puller: chooses what matters, follows it, arrives a little late and settles
  const range=Math.max(0.05,dot(sub(C,eye),fw))/R,near01=clamp((4.2-range)/2.6);
  {const fd=dot(fw,up),toC=sub(C,eye);let want=fd<-0.15?dot(toC,up)/fd:dot(toC,fw);want=clamp(want,dot(toC,fw)-R*0.95,dot(toC,fw)+R*0.95);      // where the lens points, but always somewhere on the pot
   if(touch&&finger.down)want=dot(sub(touch,eye),fw);                                                                                             // or whatever is being touched
   else if(shot&&shot.hand<0.6)want-=R*0.45*near01*(0.5+0.5*Math.sin(sT*0.31));                                                                   // close in, it wanders between the near rim and the plate
   if(flight==='score'&&S.lens>0&&!(touch&&finger.down)){const lo=K('lopen',sT);want+=R*0.38*clamp((lo-1.2)/1.2)*Math.sin(sT*0.23+1.3);want*=Math.exp(rackNow(sT))}
   want=Math.max(0.12*R,want);const key=shot?shot.i:-1,jump=Math.abs(sT-pull.at)>0.6||(key!==pull.key&&shot&&shot.cutAt>=0);
   if(!pull.f||jump){pull.f=Math.log(want)+(shot&&!offline?0.16*Math.min(1,shot.hand+0.2)*near01:0);pull.v=0}                                     // after a cut, a hand has to find it
   const h=Math.min(dt,0.05),e=Math.log(want)-pull.f;pull.v+=(e*26-pull.v*7.6)*h;pull.f+=pull.v*h;pull.at=sT;pull.key=key}
  const focusD=Math.exp(pull.f);
  const lb=Math.log(S.boost)*harmNow(sT),band=v=>S.animate?Math.exp(lb*(0.35+0.6*clamp(v))):S.boost;
  gl.uniform3f(Q.u('uG'),band(0.55*g(0)+0.65*Fv.near),band(0.7*g(1)+0.35+0.4*Fv.az),band(0.6*g(2)+0.6*Fv.fast));
  gl.uniformMatrix4fv(Q.u('view'),false,V);gl.uniform2f(Q.u('focal'),f,f);gl.uniform2f(Q.u('vp'),w,ht);gl.uniform3fv(Q.u('cam'),eye);gl.uniform1i(Q.u('nA'),nA);
  gl.uniform3fv(Q.u('uUp'),up);gl.uniform3fv(Q.u('uC'),C);set('uR',R);set('time',t);set('focusD',focusD);
  // how open the lens is: set from how blurred the nearest rim should look, so a close shot is shallow but never mush, and a far one is sharp from end to end
  const openTo=S.dof*Umin*(0.0035+0.021*near01+0.004*clamp((f/Umin/1.35-1)/0.75))*(1+0.35*Math.min(1,Math.abs(pull.v))),aperture=openTo/Math.max(0.12,1/Math.max(0.3,range-1));
  const lop=flight==='score'&&S.lens>0?K('lopen',sT):1;set('aperture',Math.min(aperture*(lop<=1?lop:1+(lop-1)*1.9),Umin*0.045));set('uBok',flight==='score'&&S.lens>0?clamp((lop-0.5)/0.7):0);set('uZone',flight==='score'&&S.lens>0?0.2*clamp(lop/1.4):0);
  set('uSwirl',m*(1.4*(g(3)-0.5)+0.9*Fv.az2));
  set('uFlow',m*0.028*g(4)**2*(1.3-Fv.fast));set('uFlowPh',Ph*5+Fv.az*2);
  set('uRipple',m*0.07*g(5)**3*(0.5+Fv.high));set('uRipPh',Ph*7+Fv.az2*2);
  set('uTwist',m*0.45*(g(6)-0.5)*(0.4+Fv.near));
  set('uSize',1+m*(0.55*(g(7)-0.5)+0.25*(0.5-Fv.near)));
  set('uStretch',m*Math.min(1,0.9*g(8)**3+0.35*Fv.fast*g(9)));
  set('uSpin',m*2.2*(g(10)-0.5));
  set('uHue',m*0.9*(g(11)-0.5)*(0.3+Fv.near)*Math.min(1,lb/2));
  set('uSat',bareK?1:(1+m*(0.7*g(12)-0.25))*K('sat',sT));set('uExpo',1+m*0.3*(g(13)-0.45));
  set('uWave',Math.min(0.85,m*0.8*g(14)**3));set('uWavePh',Ph*4+Fv.az*3);
  gl.uniform4fv(Q.u('uHit[0]'),hv);gl.uniform3fv(Q.u('uE1'),e1);gl.uniform3fv(Q.u('uE2'),e2);set('uExt',9*S.react);
  gl.uniform3fv(Q.u('uGrav'),gravNow(sT));set('uReveal',K('reveal',sT));set('uScatter',K('scatter',sT));set('uSplit',K('split',sT));set('uRise',K('rise',sT));set('uBeat',bareK?0:beat);set('uGhost',(bareK?0:1)*K('ghost',sT)*Math.pow(Math.min(1,4.6/far),0.9));set('uSpinT',spinT);set('uDim',K('dim',sT));set('uLevel',bareK?0:snd.level*S.react);
  {const v=sampleVoice(sT),e=Math.min(1,v[0]*1.8)*S.voice;voiceSlow+=(e-voiceSlow)*Math.min(1,dt*(e>voiceSlow?1.6:0.22));
   for(let i=0;i<12;i++)strS[i]+=(v[3+i]*S.strings-strS[i])*Math.min(1,dt*1.5);
   vE+=(e-vE)*Math.min(1,dt*(e>vE?3:0.9));if(e>0.15)vP+=(v[1]-vP)*Math.min(1,dt*0.8);vB+=(v[2]-vB)*Math.min(1,dt*1.2);gl.uniform3f(Q.u('uVoice'),vE,vP,vB);set('uVoiceS',Math.min(1,voiceSlow*1.6));set('uForm',K('form',sT));gl.uniform1fv(Q.u('uStr[0]'),strS)}
  if(bareK)gl.uniform3f(Q.u('uTint'),1,1,1);else gl.uniform3f(Q.u('uTint'),K('tr',sT),K('tg',sT),K('tb',sT));
  {const dC=sub(C,eye),zC=Math.max(0.1,dot(dC,fw));gl.uniform2f(Q.u('uPotS'),dot(dC,right)*f/zC/Umin,dot(dC,down)*f/zC/Umin);
   // the moon's light comes from wherever the moon is; the garden lights, when they are on, warm the near side
   const pS=[dot(dC,right)*f/zC/Umin,dot(dC,down)*f/zC/Umin],mx=moonAt[0]-pS[0],my=moonAt[1]-pS[1],ml=Math.hypot(mx,my)||1;
   gl.uniform3fv(Q.u('uMoonL[0]'),[mx/ml,my/ml,0.75*moonsNow[0],0,1,0.5*moonsNow[1]]);gl.uniform3fv(Q.u('uMoonC[0]'),[0.5,0.6,0.86,1.0,0.62,0.3])}
  set('uIrid',(bareK?0:S.irid)*(0.85+0.35*Math.sin(Ph*3+Fv.az*2)+0.6*snd.level));gl.uniform2f(Q.u('uMoon'),moonAng,0.6*visit);
  set('mixv',clamp(flight==='score'?K('sharp',sT)*S.mix/0.85:S.mix+m*1.1*(g(15)-0.55))*fine);
  const tv=new Float32Array(16),tn=performance.now();taps.forEach((q,i)=>{const age=q.a=(q.a||0)+dt*slowly();tv.set([q.x,q.y,age,age<2.5?q.k:0],i*4)});
  gl.uniform4fv(Q.u('uTap[0]'),tv);gl.uniform4f(Q.u('uFinger'),finger.x,finger.y,finger.on,finger.x*4+finger.y*3);
  const rv=new Float32Array(24);rips.forEach((q,i)=>{const age=q.a=(q.a||0)+dt*slowly();if(i<rips.length-5)q.k*=Math.exp(-dt*5);rv.set([q.x,q.y,age,age<10?q.k:0],i*4)});
  gl.uniform4fv(Q.u('uRip[0]'),rv);gl.uniform2f(Q.u('uTouch'),tuv[0],tuv[1]);set('uDrag',spin.x*S.warp);set('uPull',lamps.pull);set('uWarp',S.warp);
  {const G=flight==='score'?tube(sT):null;set('uLights',lamps.on*S.lights*(bareK?0:1)*(1+1.8*triNow(sT))*(G?(1+G.crown*(0.9+0.9*G.lit))*(1+1.2*G.rise):1));gl.uniform4f(Q.u('uMus'),G?G.crown:0,G?G.since:9,G?G.hard:0,G?G.hitN:0)};set('uSun',S.sun);
  gl.uniform1i(Q.u('uCopy'),0);
  {const tri=triNow(sT);if(tri>0.004){ // three pots. Each is the one pot, turned and moved only in the plane of the picture, so the order its points were sorted in still holds
    const c=[0,1,2].map(k=>V[k]*C[0]+V[4+k]*C[1]+V[8+k]*C[2]+V[12+k]),u=sT-TRI[0],th=1.9*u+0.5*Math.sin(u*3.84),rho=R*0.78*tri*(1+0.10*Math.sin(u*7.67)),sc=1-0.42*tri,Vi=new Float32Array(16);
    for(let i=0;i<3;i++){const ph=th+i*2.0944,a=(-2.7*u+i*2.1)*tri,ca=Math.cos(a)*sc,sa=Math.sin(a)*sc,tx=c[0]-(ca*c[0]-sa*c[1])+rho*Math.cos(ph),ty=c[1]-(sa*c[0]+ca*c[1])+rho*Math.sin(ph),tz=c[2]-sc*c[2];
     for(let j=0;j<4;j++){const x=V[4*j],y=V[4*j+1],z=V[4*j+2],w_=V[4*j+3];Vi[4*j]=ca*x-sa*y+tx*w_;Vi[4*j+1]=sa*x+ca*y+ty*w_;Vi[4*j+2]=sc*z+tz*w_;Vi[4*j+3]=w_}
     gl.uniformMatrix4fv(Q.u('view'),false,Vi);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,M)}
    gl.uniformMatrix4fv(Q.u('view'),false,V)}else gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,M)}
  if(!bareK&&K('ghost',sT)>0.01&&S.copies>0){gl.blendFunc(gl.ONE,gl.ONE);for(let c=1;c<=(tier?1:S.copies);c++){gl.uniform1i(Q.u('uCopy'),c);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,M)}gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  if(voiceData&&!bareK){gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1i(Q.u('uCopy'),3);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,M);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  // the little moon
  {const verts=[],proj=p=>{const d=sub(p,eye),z=dot(d,fw);return z<0.08?null:[dot(d,right)*f/z,dot(d,down)*f/z]};
   const quad=(x,y,r,col,al)=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])verts.push(x+a*r,y+b*r,a,b,col[0],col[1],col[2],al)};
   for(let n=0;n<14;n++){const a=moonAng-n*0.085,q=proj(add(add(add(C,e1,R*0.93*Math.cos(a)),e2,R*0.93*Math.sin(a)),up,R*0.06));if(!q||visit<0.01)continue;const fade=(1-n/14)**2;
     if(!n){quad(q[0],q[1],Umin*0.04,[0.55,0.65,1],0.28*visit);quad(q[0],q[1],Umin*0.012,[1,0.97,0.9],0.8*Math.min(1,visit))}else quad(q[0],q[1],Umin*0.012,[0.6,0.7,1],0.12*fade*visit)}
   gl.useProgram(P.fx.p);gl.bindVertexArray(fxVAO);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STREAM_DRAW);
   gl.uniform2f(P.fx.u('vp'),w,ht);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,verts.length/8)}
  // two great plates of dust around the pot: the inner leans toward us and is drawn by his voice, the outer lies flat and is drawn by the strings
  if(sand&&S.sand>0&&(shot||flight==='free')){Q=P.sand;gl.useProgram(Q.p);gl.bindVertexArray(emptyVAO);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1i(Q.u('figs'),6);gl.uniformMatrix4fv(Q.u('view'),false,V);gl.uniform2f(Q.u('focal'),f,f);gl.uniform2f(Q.u('vp'),w,ht);gl.uniform2f(Q.u('moon'),moonAt[0],moonAt[1]);gl.uniform1f(Q.u('time'),sT);gl.uniform1f(Q.u('aperture'),Math.min(aperture,Umin*0.06));gl.uniform1f(Q.u('focusD'),focusD);gl.uniform1f(Q.u('Rr'),R);
   const lit=(bareK?0:S.sand)*K('fade',sT)*(1-0.5*K('dim',sT))*Math.min(1,0.4+0.6*moonsNow[0]);
   const plate=(q,size,lift,amp,ring,cp)=>{if(q.on*amp*lit<0.012)return;const Z=up,X=rotAbout(e1,up,spin.x*S.warp),Y=cross(up,X);gl.uniform3fv(Q.u('uC'),add(C,up,R*lift));gl.uniform3fv(Q.u('X'),X);gl.uniform3fv(Q.u('Y'),Y);gl.uniform3fv(Q.u('Z'),Z);
    gl.uniform2i(Q.u('fig'),q.a,q.b);gl.uniform1f(Q.u('k'),q.k);gl.uniform1f(Q.u('loose'),q.loose);gl.uniform1f(Q.u('amp'),amp*q.on*lit);gl.uniform1f(Q.u('size'),size*R);gl.uniform1f(Q.u('seed'),ring*3.7);gl.uniform1f(Q.u('ring'),ring);gl.drawArrays(gl.POINTS,0,6144*(tier?1:cp))};
   // both lie as the pot lies, and turn with it when it is turned. His follows the voice you can see: its strength, and how high the note
   const wide=Math.pow(Math.min(1,7/far),0.9)*(0.22+0.78*clamp(Math.abs(dot(norm(sub(eye,C)),up))*2.2));      // seen edge-on it stacks up, so it is let go darker
   gl.uniform3f(Q.u('sing'),Math.min(1,vE*1.25),0.35+1.75*vP,voiceSlow);
   plate(settle(sand.str,sT,2.6,4),3.1,-0.05,0.13*wide,1,2);plate(settle(sand.voice,sT,1.6,3.5),2.3,-0.02,0.50*wide*Math.min(1,0.12+1.1*voiceSlow+0.5*vE),0,4)}
  // dust in the moonlight, nearer than the pot. Tilt the phone and it slides, near dust further than far; it is stirred by turning or touching, and settles
  {const v=Math.abs(look.taz-look.az)+Math.abs(look.tel-look.el);mote.stir=Math.min(1,mote.stir*Math.exp(-dt*0.5)+v*dt*5+finger.speed*dt*2);
   const come=ease((Math.sin(sT*0.137+1.1)+0.6*Math.sin(sT*0.061+4)-0.45)/0.7),az=shot?shot.az:yaw,el=shot?shot.el:pitch,lit=(bareK?0:S.motes)*Math.max(0.75*come,Math.min(1,mote.stir*1.6))*(shot?K('fade',sT):1)*Math.min(1,0.35+0.65*moonsNow[0]);
   Q=P.mote;gl.useProgram(Q.p);gl.bindVertexArray(emptyVAO);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform2f(Q.u('vp'),w,ht);gl.uniform2f(Q.u('slide'),-(look.az*0.95+az*0.3+aim[0]*0.8),look.el*0.95+el*0.3-aim[1]*0.8);
   gl.uniform2f(Q.u('moon'),moonAt[0],moonAt[1]);gl.uniform1f(Q.u('time'),t);gl.uniform1f(Q.u('stir'),mote.stir);gl.uniform1f(Q.u('lit'),lit);gl.drawArrays(gl.POINTS,0,330);
   if(S.air>0){const sc=flight==='score',lo=sc&&SCORE.lopen&&S.lens>0?K('lopen',sT):1,al=(bareK?0:S.motes)*(sc?K('lstars',sT)*K('fade',sT):0.3)*Math.min(1,0.4+0.6*moonsNow[0]);AIR.draw(w,ht,V,f,t,dt,sT,focusD,Math.min(aperture*(lo<=1?lo:1+(lo-1)*1.9),Umin*0.045),moonAt,al,vE,vP)}}
  sayWords(w,ht,true);opening(w,ht);coda(w,ht,scene,{V,f,eye,right,down,fw});tubeDo(w,ht,scene);ice(w,ht,scene,{V,f,eye,right,down,fw},skyF);
  // bloom, then rays and the lens
  gl.disable(gl.BLEND);gl.bindVertexArray(emptyVAO);gl.activeTexture(gl.TEXTURE0);Q=P.down;gl.useProgram(Q.p);
  const pass=(a,b)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform2f(Q.u('px'),1/a.w,1/a.h)};
  pyr.forEach((b,i)=>{pass(i?pyr[i-1]:scene,b);gl.uniform1f(Q.u('thresh'),i?0:0.3);gl.drawArrays(gl.TRIANGLES,0,3)});
  Q=P.up;gl.useProgram(Q.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  for(let i=pyr.length-1;i>0;i--){pass(pyr[i],pyr[i-1]);const k=i/(pyr.length-1);gl.uniform3f(Q.u('tint'),1+0.06*k,1-0.06*k,1-0.16*k);gl.drawArrays(gl.TRIANGLES,0,3)}   // red travels a little further than blue, as in film
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,ht);Q=P.post;gl.useProgram(Q.p);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,pyr[0].t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.uniform1i(Q.u('glow'),1);{const m=flight==='score'&&!!tube(sT);if(m)gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,m?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR)}
  if(sT>6)night=false;gl.uniform1f(Q.u('fade'),(night||TUBE.on)?1:K('fade',sT));   // coming from the mandala the sky is already here
  const post={bloom:(1+m*(1.1*g(16)+0.6*(1-Fv.high)-0.8))*(1+0.1*snd.level*S.react+0.1*(lamps.flare||0))*(flight==='score'?K('glowk',sT):1),ca:1+m*(2.2*Fv.fast+g(19)-1),grain:1+m*0.5*(g(21)-0.5),vig:1+m*0.5*(g(22)-0.4+0.3*Fv.near)};
  for(const k in post)gl.uniform1f(Q.u(k),S[k]*Math.max(0,post[k]));
  let src=[0.5,0.8],rays=0.25*m*g(23);
  if(finger.on>0.02){src=[0.5+finger.x*Umin/w,0.5-finger.y*Umin/ht];rays=Math.max(rays,0.12*finger.on)}
  {const sc=flight==='score',tn=sc&&!!tube(sT),fk=S.lens>0?(sc?K('lflare',sT):0.5):0,ax=w/Umin,ay=ht/Umin;gl.uniform4f(Q.u('kfl'),fk,t,0.45+0.55*fk,0.30);gl.uniform4f(Q.u('ksrc'),0.5+moonAt[0]/ax,0.5-moonAt[1]/ay,0.5+potAt[0]/ax,0.5+potAt[1]/ay);gl.uniform3f(Q.u('kgate'),tn?0:1,tn?0:1,0.5)}
  ecl(Q);gl.uniform2fv(Q.u('src'),src);gl.uniform1f(Q.u('rays'),rays);gl.uniform1f(Q.u('kspin'),sT*0.03);mirrors(Q,potAt);gl.uniform1f(Q.u('time'),t);gl.drawArrays(gl.TRIANGLES,0,3);sayWords(w,ht,false);eyeDo(w,ht,dt,scene,pyr);
 }
 const EYE=(window.PotEye||window.Eye)?(window.PotEye||window.Eye)(gl,'#version 300 es\nprecision highp float;precision highp int;\n'):null;if(EYE){EYE.rec=true;EYE.quiet=true;EYE.plan=()=>({peak:226})}   // the peak of darkling, for Vessel's own crying: the zenith of the drums
 const eyeSee={lum:0,top:0,n:0,ok:true,buf:null,was:-1,want:0};
 const eyeDo=(w,ht,dt,scene,pyr)=>{if(!EYE||S.eye<=0)return;const b=pyr[pyr.length-1];
  if(eyeSee.ok&&(eyeSee.n++%8)===0){if(!eyeSee.buf||eyeSee.buf.length!==b.w*b.h*4)eyeSee.buf=new Float32Array(b.w*b.h*4);gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.readPixels(0,0,b.w,b.h,gl.RGBA,gl.FLOAT,eyeSee.buf);if(gl.getError()){eyeSee.ok=false}else{let m=0,M=0;const a=eyeSee.buf;for(let i=0;i<a.length;i+=4){const l=0.3*a[i]+0.55*a[i+1]+0.15*a[i+2];m+=l;if(l>M)M=l}eyeSee.lum=m/(a.length/4);eyeSee.top=M}gl.bindFramebuffer(gl.FRAMEBUFFER,null)}
  const x=sT;if(flight==='score'){for(const g of[0.06,87.52])if(eyeSee.was<g&&x>=g&&x-g<0.5&&!(g<1&&TUBE.on))EYE.blink(g<1?0.8:1.3)}eyeSee.was=x;
  eyeSee.want=Math.max(clamp((eyeSee.top-0.24)/0.12)*0.4,flight==='score'?0.85*triNow(x):0,window.__ecl?window.__ecl(x):0);EYE.hand.squint=eyeSee.want>0.03?eyeSee.want*S.eye:null;
  EYE.hand.tear=flight==='score'&&x>266?0.16*ease((x-266)/5)*S.eye:null;                                 // and at the bench, at the very end
  EYE.step({dt,t:Math.max(x,3.7),song:8,calm:false,long:DUR+3.6,record:true,low:snd.level||0});
  if(EYE.idle()&&(EYE.mix||0)<0.003)return;
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  const keep=[1,2,3].map(u=>{gl.activeTexture(gl.TEXTURE0+u);return gl.getParameter(gl.TEXTURE_BINDING_2D)});                 // the eye borrows three texture slots that the sky and moons live in: put them back
  EYE.draw(w,ht,scene.t);keep.forEach((t,i)=>{gl.activeTexture(gl.TEXTURE1+i);gl.bindTexture(gl.TEXTURE_2D,t)});gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)};
 const api={tube(u,cv){TUBE.u=+u;TUBE.at=performance.now();if(u>=0&&u<1&&cv)tubeSee(cv)},blink(k){if(EYE)EYE.blink(k||1)},eyeState:()=>EYE&&({lum:eyeSee.lum,top:eyeSee.top,want:eyeSee.want,ok:eyeSee.ok,squint:EYE.now.squint,tear:EYE.now.tear,back:EYE.now.back,mix:EYE.mix}),crisp(q){quality=q;tier=0},ready:Promise.all([manReady,wordsReady]),settings:S,splats:N,
  spotlights(on){lamps.want=on;opts.onlamps&&opts.onlamps(on)},
  variation(){seed=(seed*31+17)%100003;makeGens()},
  own,source,wake,songTime,now:()=>sT,rest(on){cancelAnimationFrame(raf);resting=!!on;if(on){if(snd.ctx)snd.ctx.suspend()}else{last=0;if(S.sound&&(snd.ctx||PL)){wake()}raf=requestAnimationFrame(frame)}},step(d){offline=(offline||last||performance.now())+d*1000;cancelAnimationFrame(raf);frame(offline);cancelAnimationFrame(raf)},   // for filming it frame by frame, off the clock
  seek(x){Tfree=((x%DUR)+DUR)%DUR;if(PL&&PL.src===urlOf('song'))PL.seek(Tfree);if(snd.src&&snd.src_name==='song'){const b=loops.song;halt();loopIt(b,Tfree)}},look(az,el){look.taz=az;look.tel=clamp(el,-1.0,1.0)},moons:()=>moonsNow,fromNight(){night=true},hold(on){frozen=!!on},ecPix(){if(!ECB.T)return null;const Z=ECB.S,px=new Uint8Array(Z*Z*4);gl.bindFramebuffer(gl.FRAMEBUFFER,ECB.T.f);gl.readPixels(0,0,Z,Z,gl.RGBA,gl.UNSIGNED_BYTE,px);gl.bindFramebuffer(gl.FRAMEBUFFER,null);const cv=document.createElement('canvas');cv.width=cv.height=Z;const cx=cv.getContext('2d'),im=cx.createImageData(Z,Z);im.data.set(px);cx.putImageData(im,0,0);return{png:cv.toDataURL('image/png'),ms:ECB.ms,lms:ECB.lms,N:ECB.n,dbg:ECB.dbg}},ecSet(o){Object.assign(ECB,o);if(o.redo)ECB.n=-1;return ECB.dbg},load:()=>({drawn:M,of:N,fine,tier,quality}),energy:()=>({level:snd.level,flare:lamps.flare||0}),sound(on){S.sound=on;if(on){cueUp(snd.src_name==='song'?Tfree:undefined);wake()}else{if(PL)PL.pause();snd.ctx&&snd.ctx.suspend()}},heard:()=>({hits:snd.hits.length,state:snd.ctx&&snd.ctx.state,i:snd.i,fail:snd.fail||0}),
  camera:()=>seen&&{az:seen.az,el:seen.el,dist:seen.dist,mine:mine?(mine.back<0?'yours':'returning'):'film'},flight(n){flight=n;mine=null;feats=null;clock=0;opts.onflight&&opts.onflight(n)},
  destroy(){cancelAnimationFrame(raf);{const x=gl.getExtension('WEBGL_lose_context');x&&x.loseContext()}snd.ctx&&snd.ctx.close();for(const k in h)cv.removeEventListener(k,h[k])}};
 raf=requestAnimationFrame(frame);
 return api;
}
return{mount};
})();
