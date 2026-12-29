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
uniform vec4 uTap[4]; uniform vec4 uFinger; uniform float uLights,uDrag,uPull,uWarp,uSun; uniform vec2 uTouch; uniform vec4 uRip[6]; uniform vec4 uHit[4]; uniform vec3 uE1,uE2; uniform float uExt,uIrid; uniform vec2 uMoon;
uniform int uCopy; uniform float uReveal,uScatter,uSplit,uRise,uBeat,uGhost,uSpinT,uDim,uLevel; uniform vec3 uTint; uniform vec3 uMoonL[2],uMoonC[2]; uniform vec2 uPotS; uniform vec3 uVoice; uniform float uStr[12];
in int idx; out vec4 col; out vec2 uvq;
vec4 T(int k){int t=idx*15+k; return texelFetch(data,ivec2(t%${TEX},t/${TEX}),0);}
vec3 rotA(vec3 v,vec3 k,float a){return v*cos(a)+cross(k,v)*sin(a)+k*dot(k,v)*(1.-cos(a));}
void main(){
 vec4 a=T(0),b=T(1),c=T(2); vec3 pos=a.xyz; float op=a.w*(idx<nA?1.0-mixv:mixv); vec3 s=b.xyz;
 gl_Position=vec4(0,0,2,1); if(op<0.004)return;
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
 rel=rotA(rel,uUp,(1.2+2.2*h2)*loose*(0.4+r0)+uSpinT*(0.5+0.25/(0.5+r0))*loose+cp*(1.9+2.6*h3)); // turning faster near the middle winds them into arms
// loose points bunch along two winding arms, the way a galaxy keeps its shape while everything in it moves
 float th0=atan(dot(rel,uE2),dot(rel,uE1)), armPh=2.0*th0-6.0*r0+uSpinT*0.6, bunch=(0.42+0.3*min(cp,1.0))*sin(armPh)*loose; rel=rotA(rel,uUp,bunch);
 float onArm=0.5+0.5*cos(armPh+2.0*bunch);
 rd=rel-uUp*dot(rel,uUp);
 rel+=rd*loose*(0.2+0.85*h3+0.3*cp+0.16*echo.x)+uUp*loose*((h1-0.35)*0.45+uRise*(0.3+1.3*h2)*(0.5+r0)+0.07*sin(time*0.22+h2*40.0));
 float sd=dot(rel,uE1); rel+=uE1*sign(sd)*uSplit*(0.4+0.22*h3)*smoothstep(0.0,0.06,abs(sd))+uUp*sign(sd)*uSplit*0.07; // the whole parts in two
 rel*=1.0+uBeat*0.05*(0.5+r0);
 if(voice){ // the voice has a body of its own: a second ring of light hung above the pot, sounding like a cord
  vec3 vr=rel-uUp*dot(rel,uUp); float vth=atan(dot(rel,uE2),dot(rel,uE1)), lob=3.0+7.0*uVoice.y;
  float cord=sin(lob*vth+time*0.9)*sin(vth*2.0-time*0.3);
  rel=rel*(0.92-0.27*uVoice.y)+vr*uVoice.x*0.2*cord+uUp*(0.42+0.6*uVoice.y+uVoice.x*0.08*cord); }
 float rN=length(rel-uUp*dot(rel,uUp));
 float gate=uReveal*1.38-(0.72*min(r0,1.3)/1.3+0.28*h1)-0.02, vis=smoothstep(0.0,0.14,gate), front=exp(-pow((gate-0.05)/0.07,2.0));
 rel=rotA(rel,uUp,(1.0-vis)*2.6); rel+=uUp*(1.0-vis)*(0.45+0.8*h2)+rd*(1.0-vis)*0.6;                        // arriving down a spiral
 op*=vis*mix(1.0,0.8,loose); if(voice) op*=uVoice.x*(0.4+0.6*h1)*0.2*smoothstep(0.5,0.85,r0)*step(0.3,h3); else if(uCopy>0) op*=uGhost*(0.15+0.25*h1)*(0.2+1.3*onArm*onArm)*(1.0+0.8*uVoice.x);
 if(op<0.004)return;
 pos=uC+rel*uR;
 float band=0.5+0.5*sin(rr*7.0+atan(rel.x,rel.y)*2.0-uWavePh);
 op*=1.0-uWave*smoothstep(0.55,1.0,band); s*=uSize*(1.0+0.35*uWave*(band-0.5));
 float big=max(s.x,max(s.y,s.z)); s*=mix(vec3(1.0-0.45*uStretch),vec3(1.0+1.6*uStretch),step(vec3(big*0.999),s));
 float part=voice?0.92:max(loose,1.0-vis);
 s=mix(s,vec3(min(max(s.x,max(s.y,s.z)),0.014*uR)*(0.35+0.6*h3)),part*0.88);                         // loose points shrink to motes
 s*=1.0+uBeat*0.2+front*1.3+echo.x*0.3+0.3*uLevel; if(voice) s*=0.8+0.5*uVoice.x;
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
 s*=1.0+swell*0.5;
 float w=q.x,x=q.y,y=q.z,z=q.w;
 mat3 R=mat3(1.-2.*(y*y+z*z),2.*(x*y+w*z),2.*(x*z-w*y), 2.*(x*y-w*z),1.-2.*(x*x+z*z),2.*(y*z+w*x), 2.*(x*z+w*y),2.*(y*z-w*x),1.-2.*(x*x+y*y));
 float sa=uSpin*sin(5.0*rr+hh*8.0-uFlowPh)+tw+swell*1.6+ta+fg*1.5;
 mat3 Q=mat3(rotA(R[0],uUp,sa),rotA(R[1],uUp,sa),rotA(R[2],uUp,sa));
 mat3 M=mat3(view)*Q*mat3(s.x,0,0,0,s.y,0,0,0,s.z); mat3 S=M*transpose(M);
 mat3 J=mat3(focal.x/pc.z,0,0, 0,focal.y/pc.z,0, -focal.x*pc.x/(pc.z*pc.z),-focal.y*pc.y/(pc.z*pc.z),0);
 mat3 P=J*S*transpose(J);
 float coc=aperture*abs(1.0-focusD/pc.z);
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
   lit+=hue*shape*(0.6+0.4*sin(time*(0.2+0.5*k.y)+k.x*20.0));}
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
 rgb*=mix(1.0,(0.4+0.6*(0.5+0.5*sin(time*(0.25+0.5*h2)+h1*60.0)))*(0.55+0.75*onArm),mote);
 // the strings light the dust in rings: low notes near the middle, high notes at the rim
 float sb=clamp(rN/2.1,0.0,0.999)*11.0; int si=int(sb); float sg=mix(uStr[si],uStr[min(si+1,11)],fract(sb));
 rgb+=sg*sg*mote*(0.5+0.5*cos(6.2832*(sb/12.0+0.6)+vec3(0.0,2.1,4.2)))*0.8;
 if(voice) rgb=mix(rgb,vec3(0.86,0.92,1.0)+0.35*cos(6.2832*(uVoice.y*0.8+h1*0.15)+vec3(0.0,2.1,4.2)),0.75)*(0.55+0.7*uVoice.z);
 // light from the two moons, falling on whichever side faces each
 vec2 fromPot=sp-uPotS; float fl=length(fromPot)+1e-4;
 for(int i=0;i<2;i++){ float facing=clamp(dot(fromPot/fl,uMoonL[i].xy)*0.7+0.45,0.0,1.0);
  rgb+=uMoonL[i].z*facing*facing*smoothstep(0.0,0.12,fl)*uMoonC[i]*(0.1+0.9*shine)*(1.0-0.6*mote); }
 rgb=rgb*uTint*(1.0-uDim*(0.6+0.35*h2*sin(time*4.0+h1*30.0)))*(1.0+uBeat*0.4+0.35*uLevel);         // tint, the guttering of a wick, the pulse
 // the moon circling the rim
 float ang=atan(dot(rel,uE2),dot(rel,uE1)), da=atan(sin(ang-uMoon.x),cos(ang-uMoon.x));
 float onRim=exp(-pow((rr-0.9)/0.17,2.0));
 rgb+=uMoon.y*onRim*(exp(-da*da/0.09)*vec3(0.62,0.7,0.95)+0.25*exp(-pow(da+0.55,2.0)/0.35)*film)*(0.35+shine);
 float sunward=clamp(0.5+(sp.x*0.4-sp.y*0.9)*2.2,0.0,1.0);
 rgb+=uSun*sunward*sunward*vec3(0.55,0.3,0.07)*(0.12+shine);
 rgb+=glint*(vec3(1.0,0.86,0.66)*0.18+rgb*0.55);
 col=vec4(min(rgb,1.0),op);
 vec2 quad=vec2((gl_VertexID&1)*2-1,(gl_VertexID&2)-1)*2.0; uvq=quad;
 vec2 px=(sp+push)*U+quad.x*major+quad.y*minor;
 gl_Position=vec4(px.x*2./vp.x,-px.y*2./vp.y,0,1);
}`;
const splatFS=`#version 300 es
precision highp float; in vec4 col; in vec2 uvq; out vec4 o;
void main(){float r=dot(uvq,uvq); if(r>4.)discard; float a=col.a*exp(-r); o=vec4(col.rgb*a,a);}`;
const quadVS=`#version 300 es
out vec2 uv; void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);uv=p;gl_Position=vec4(p*2.-1.,0,1);}`;
// night sky rebuilt from measurements of her own panorama: colours, skyline and where the moon stood
const skyFS=`#version 300 es
precision highp float; uniform vec2 vp; uniform float focal,az,el,time,moonAz,moonEl; uniform vec3 c0,c1,c2,c3,pot; uniform float pigeon,skyMix,hasSky,shiftB,gain,sun; uniform vec2 moons; uniform vec4 moonP; uniform sampler2D skyA,skyB,moonTex; uniform float line[72]; in vec2 uv; out vec4 o;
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
void main(){ vec2 p=(uv-.5)*vp; vec3 d=normalize(vec3(p.x/focal,p.y/focal,1.));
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
const blurFS=`#version 300 es
precision highp float; uniform sampler2D tex; uniform vec2 dir; uniform float thresh; in vec2 uv; out vec4 o;
void main(){float W[5]=float[](0.227,0.195,0.122,0.054,0.016); vec3 s=vec3(0);
 for(int i=-4;i<=4;i++){vec3 c=texture(tex,uv+dir*float(i)*1.5).rgb; if(thresh>0.){float l=max(c.r,max(c.g,c.b)); c*=smoothstep(thresh,thresh+0.3,l);} s+=c*W[abs(i)];}
 o=vec4(s,1);}`;
const postFS=`#version 300 es
precision highp float; uniform sampler2D tex,glow; uniform float bloom,ca,grain,vig,time,rays,fade; uniform vec2 src; in vec2 uv; out vec4 o;
void main(){vec2 d=uv-.5; vec2 off=d*dot(d,d)*ca*0.09;
 vec3 c=vec3(texture(tex,uv+off).r,texture(tex,uv).g,texture(tex,uv-off).b);
 vec3 g=vec3(texture(glow,uv+off).r,texture(glow,uv).g,texture(glow,uv-off).b);
 c=1.-(1.-c)*(1.-clamp(g*bloom*1.6,0.,1.));
 vec3 sk=vec3(0); for(int i=-7;i<=7;i++){sk+=texture(glow,uv+vec2(float(i)*0.024,0.)).rgb*(1.-abs(float(i))/8.);} c+=sk*vec3(0.3,0.5,1.0)*0.03*bloom;
 if(rays>0.01){vec2 p=uv, st=(src-uv)/28.; vec3 acc=vec3(0); float w=1.; for(int i=0;i<28;i++){p+=st; acc+=texture(glow,p).rgb*w; w*=0.93;}
  vec2 q=uv-src; float fan=0.6+0.4*sin(atan(q.y,q.x)*14.+time*1.7)*sin(atan(q.y,q.x)*5.-time);
  c+=acc*rays*0.16*fan*vec3(1.,0.9,0.78);}
 c*=1.-vig*smoothstep(0.2,0.75,length(d)); c*=fade;
 float nz=fract(sin(dot(gl_FragCoord.xy+fract(time)*517.,vec2(12.9898,78.233)))*43758.5453);
 c+=(nz-.5)*grain*0.2; o=vec4(c,1);}`;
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
 const S={boost:8,mix:0.85,motion:0.25,speed:1,animate:true,look:false,dof:0.6,bloom:1.0,ca:0.2,grain:0.26,vig:0.62,sky:1,react:0.9,irid:0.4,moon:0.4,sound:true,volume:0.8,copies:opts.copies==null?2:opts.copies,voice:1,strings:1,lights:0.7,warp:1,pigeon:0,sun:0};
 const up=norm(meta.up),e1=norm(meta.e1),e2=cross(up,e1),R=meta.R,C=meta.centre;
 const nA=sets[0].length/F,N=nA+sets[1].length/F,H=Math.ceil(N*15/TEX),tex=new Float32Array(TEX*H*4),pos=new Float32Array(N*3);
 let i=0;for(const s of sets)for(let k=0;k<s.length/F;k++,i++){tex.set(s.subarray(k*F,k*F+F),i*60);pos.set(s.subarray(k*F,k*F+3),i*3)}
 const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
 const mk=(v,f)=>{const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,v));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const c={};return{p,u:n=>n in c?c[n]:(c[n]=gl.getUniformLocation(p,n))}};
 const P={splat:mk(splatVS,splatFS),sky:mk(quadVS,skyFS),blur:mk(quadVS,blurFS),post:mk(quadVS,postFS),fx:mk(fxVS,fxFS)};
 const emptyVAO=gl.createVertexArray(),splatVAO=gl.createVertexArray(),fxVAO=gl.createVertexArray();
 const dataTex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA32F,TEX,H,0,gl.RGBA,gl.FLOAT,tex);
 for(const p of[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.NEAREST);
 gl.bindVertexArray(splatVAO);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);const loc=gl.getAttribLocation(P.splat.p,'idx');
 gl.enableVertexAttribArray(loc);gl.vertexAttribIPointer(loc,1,gl.INT,0,0);gl.vertexAttribDivisor(loc,1);
 gl.bindVertexArray(fxVAO);const fxBuf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);
 [['p',2,0],['q',2,8],['c',4,16]].forEach(([n,sz,off])=>{const l=gl.getAttribLocation(P.fx.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,sz,gl.FLOAT,false,32,off)});
 let targets=null;
 const target=(w,h)=>{const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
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
 const loops={drip:null,song:null};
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
  try{loops[nm]=loops[nm]||await snd.ctx.decodeAudioData(await (await get(url)).arrayBuffer());if(tk===snd.token&&!snd.src)loopIt(loops[nm],nm==='song'?Tfree:0)}
  catch(e){snd.fail=(snd.fail||0)+1;opts.onsound&&opts.onsound('failed')}snd.loading=false}
 // seconds into the song itself, or -1 when it is not the thing playing
 const songTime=()=>snd.src_name==='song'&&snd.src&&snd.list&&snd.list.song?snd.list.song.offset+((snd.ctx.currentTime-snd.loopStart)%snd.loopDur):-1;
 function source(name){snd.token++;halt();snd.src_name=name;snd.own=null;wake()}
 function wake(){
  if(S.sound&&navigator.audioSession)navigator.audioSession.type='playback';if(!snd.ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;snd.ctx=new AC();snd.an=snd.ctx.createAnalyser();snd.an.fftSize=1024;snd.an.smoothingTimeConstant=0;
    snd.gain=snd.ctx.createGain();snd.gain.connect(snd.an);snd.an.connect(snd.ctx.destination);snd.data=new Uint8Array(512)}
  if(S.sound)snd.ctx.resume()}
 function listen(now){if(!snd.ctx||snd.ctx.state!=='running')return;
  if(!snd.fail||snd.fail<4)drip();
  if(!snd.own&&(!snd.fail||snd.fail<4)&&snd.ctx.currentTime>snd.next-4)queue();
  snd.gain.gain.value=S.volume;snd.an.getByteFrequencyData(snd.data);const d=snd.data,hz=snd.ctx.sampleRate/1024;
  const bands=[[30,250],[250,2000],[2000,9000]];let total=0;
  if(snd.prev)bands.forEach(([lo,hi],b)=>{let flux=0,n=0;for(let k=Math.max(1,lo/hz|0);k<Math.min(512,hi/hz|0);k++){flux+=Math.max(0,d[k]-snd.prev[k]);total+=d[k];n++}flux/=n||1;
    snd.peak[b]=Math.max(flux,snd.peak[b]*0.995,4);
    const over=(flux-snd.mean[b]*1.7-1.5)/snd.peak[b];
    if(over>0.18&&now-(snd['t'+b]||0)>2200){snd['t'+b]=now;snd.hits.push({t:now,k:clamp(0.35+over),b});if(snd.hits.length>4)snd.hits.shift()}
    snd.mean[b]+=(flux-snd.mean[b])*0.06});
  snd.level+=(Math.min(1,total/40000)-snd.level)*0.025;snd.prev=d.slice()}
 function own(file){wake();if(!snd.ctx)return;file.arrayBuffer().then(a=>snd.ctx.decodeAudioData(a)).then(b=>{snd.token++;halt();snd.src_name='own';snd.own=b;loopIt(b);S.sound=true;snd.ctx.resume();opts.onsound&&opts.onsound('own')}).catch(()=>opts.onsound&&opts.onsound('failed'))}

 // ---- touch ----
 let yaw=0,pitch=1.0,dist=1,now0=performance.now();
 const taps=[],ptr=new Map(),finger={x:0,y:0,on:0,down:false,speed:0},lamps={want:true,on:0,age:0,pull:0};
 const toUnit=e=>{const r=cv.getBoundingClientRect(),U=Math.min(r.width,r.height);return[(e.clientX-r.left-r.width/2)/U,(e.clientY-r.top-r.height/2)/U]};
 let lastTap=0,lastPos=[9,9],downAt=0,downPos=[0,0];
 const goFree=()=>{if(flight!=='free'){flight='free';opts.onflight&&opts.onflight('free')}};
 const h={
  pointerdown:e=>{wake();cv.setPointerCapture(e.pointerId);ptr.set(e.pointerId,[e.clientX,e.clientY]);const u=toUnit(e);downAt=e.timeStamp;downPos=u;
   if(ptr.size===1&&!S.look){finger.x=u[0];finger.y=u[1];finger.down=true;pending=true;taps.push({x:u[0],y:u[1],t:performance.now(),k:0.8});if(taps.length>4)taps.shift()}else finger.down=false},
  pointermove:e=>{const p=ptr.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];
   if(ptr.size===1){if(S.look){goFree();yaw-=dx*0.008;pitch=clamp(pitch+dy*0.008,-0.2,1.55)}
     else{const u=toUnit(e);finger.speed=Math.min(1,finger.speed+Math.hypot(u[0]-finger.x,u[1]-finger.y)*4);spin.v=clamp(spin.v+(finger.x*(u[1]-finger.y)-finger.y*(u[0]-finger.x))*7,-1.6,1.6);finger.x=u[0];finger.y=u[1]}}
   else{const o=[...ptr].find(([k])=>k!==e.pointerId)[1];goFree();yaw-=dx*0.004;pitch=clamp(pitch+dy*0.004,-0.2,1.55);
     dist=clamp(dist*Math.hypot(p[0]-o[0],p[1]-o[1])/Math.max(1,Math.hypot(e.clientX-o[0],e.clientY-o[1])),0.35,3)}
   ptr.set(e.pointerId,[e.clientX,e.clientY])},
  pointerup:e=>{wake();ptr.delete(e.pointerId);finger.down=false;const t=e.timeStamp,u=toUnit(e);
   if(t-downAt<300&&Math.hypot(u[0]-downPos[0],u[1]-downPos[1])<0.04){
     if(t-lastTap<450&&Math.hypot(u[0]-lastPos[0],u[1]-lastPos[1])<0.12){api.spotlights(!lamps.want);lastTap=0}else{lastTap=t;lastPos=u}}},
  pointercancel:e=>{ptr.delete(e.pointerId);finger.down=false},
  wheel:e=>{e.preventDefault();goFree();dist=clamp(dist*Math.exp(e.deltaY*0.001),0.35,3)}};
 for(const k in h)cv.addEventListener(k,h[k],{passive:false});

 // ---- ripples and twist left behind by the finger ----
 const rips=[],spin={x:0,v:0};let pending=false,lastRip={x:9,y:9,t:0};

 let moonsNow=[1,1],moonAt=[0,-0.6];
 // ---- the voice and the strings, pulled out of the song ahead of time and baked down to numbers ----
 let voiceData=null,voiceFps=31.3,voiceCols=15;const vNow=new Float32Array(15);
 get('voice.json').then(r=>r.json()).then(j=>{voiceFps=j.fps;voiceCols=j.cols;voiceData=unb64(j.b64)}).catch(()=>{});
 const sampleVoice=x=>{if(!voiceData)return vNow.fill(0);const f=Math.max(0,x*voiceFps),i=Math.min(f|0,voiceData.length/voiceCols-2),k=f-i;
  for(let c=0;c<voiceCols;c++)vNow[c]=(voiceData[i*voiceCols+c]*(1-k)+voiceData[(i+1)*voiceCols+c]*k)/255;return vNow};
 // ---- the score: one arc across the whole song, each line a list of [second, value] ----
 const SCORE=Object.assign({
  fade:   [[0,0],[5,1],[262,1],[274.5,0]],
  reveal: [[0,0],[2.5,0],[12.5,0.5],[30,1],[104,1],[118,0.2],[124,0.3],[131,1],[258,1],[272.5,0]],
  scatter:[[0,1],[10,0.9],[27,0],[43,0],[46,0.14],[62,0.1],[69,0.26],[75,0.14],[86,0.2],[104,0.5],[117,0.85],[130,0.25],[138,0.3],[150,0.72],[160,0.55],[166,0.18],[173,0.22],[180,0.3],[188,0.35],[190.5,0.2],[212,0.3],[228,0.24],[240,0.3],[244.5,0.1],[252,0.02],[262,0.25],[273,1]],
  split:  [[0,0],[65,0],[70,0.9],[74.5,0.9],[77,0.45],[84,0.15],[91,0]],
  rise:   [[0,0.5],[20,0],[86,0],[104,0.8],[118,1],[127,0],[138,0],[144,-0.3],[152,-1],[162,-0.2],[168,0],[258,0],[272,0.8]],
  ghost:  [[0,0.5],[26,0.15],[44,0.32],[70,0.5],[76,0.95],[84,0.5],[104,0.8],[118,1],[130,0.25],[149,0.9],[166,0.4],[176,0.5],[188,0.6],[190,1.7],[240,1.7],[244.5,0.3],[252,0.15],[262,0.5],[273,0]],
  moon:   [[0,0],[70,0],[75,0.08],[82.5,1],[104,1],[122,0.35],[150,0],[186,0],[196,1],[240,1],[252,0.4],[275,0]],
  beat:   [[0,0],[40,0],[44,1],[62,0.8],[70,0.3],[86,0.4],[126,0.2],[163,0.3],[170,0.5],[180,0.8],[189,1.2],[240,1.1],[244.5,0.2],[254,0]],
  dim:    [[0,0],[120,0],[127,0.5],[134,0.85],[141,0.75],[150,0.5],[158,0.2],[164,0]],
  spin:   [[0,0.07],[27,0.028],[104,0.034],[112,0.098],[126,0.028],[150,0.084],[166,0.028],[180,0.07],[189,0.196],[240,0.168],[244.5,0.022],[262,0.042],[273,0.112]],
  sat:    [[0,1],[130,1],[136,0.8],[150,1],[188,1],[191,1.3],[240,1.3],[247,0.5],[270,0.45]],
  tr:     [[0,0.8],[44,1],[68,1.0],[75,1.15],[84,1],[96,1.15],[118,0.9],[128,1.25],[136,1.1],[150,0.6],[164,1],[190,1.22],[240,1.22],[246,1.1]],
  tg:     [[0,0.9],[44,0.95],[68,0.82],[75,1.08],[84,1],[96,0.98],[118,0.95],[128,0.85],[136,0.5],[150,1.0],[164,1],[190,1.15],[240,1.15],[246,1.1]],
  tb:     [[0,1.15],[44,0.95],[68,1.15],[75,0.9],[84,1],[96,0.8],[118,1.1],[128,0.5],[136,0.3],[150,1.1],[164,1],[190,1.25],[240,1.25],[246,1.12]],
  el:     [[0,0.10],[12,0.11],[30,0.3],[60,0.42],[70,0.5],[76,0.34],[100,0.3],[118,0.16],[130,0.45],[140,0.62],[152,0.8],[166,0.5],[188,0.4],[196,0.7],[230,0.55],[244,0.35],[262,0.14],[275,0.10]],
  dist:   [[0,5.6],[30,4.2],[60,3.6],[76,4.4],[104,3.8],[118,5.0],[130,3.4],[150,3.9],[166,3.3],[188,3.6],[197,3.3],[230,3.5],[244,3.8],[262,5.0],[275,5.8]]
 },opts.score||{});
 const K=(n,x)=>{const a=SCORE[n];if(x<=a[0][0])return a[0][1];for(let i=1;i<a.length;i++)if(x<a[i][0]){const p=a[i-1],q=a[i];return p[1]+(q[1]-p[1])*ease((x-p[0])/(q[0]-p[0]))}return a[a.length-1][1]};
 const DUR=opts.duration||275.5,AZ0=1.2,AZV=0.035;let sT=0,Tfree=0,spinT=0;const look={az:0,el:0,taz:0,tel:0};
 const order=new Int32Array(N),depth=new Float32Array(N);
 let raf=0,last=0,fr=null;
 function frame(now){raf=requestAnimationFrame(frame);
  const dpr=Math.min(devicePixelRatio||1,1.6),w=opts.size?opts.size[0]:cv.clientWidth*dpr|0,ht=opts.size?opts.size[1]:cv.clientHeight*dpr|0;if(!w||!ht)return;
  if(cv.width!==w||cv.height!==ht){cv.width=w;cv.height=ht}
  const dt=last?Math.min(0.1,(now-last)/1000):0;last=now;clock+=dt*S.speed;const t=(now-now0)/1000,Umin=Math.min(w,ht);
  // where we are in the song: its own clock while it plays, a silent clock otherwise
  {const sgt=songTime();if(sgt>=0&&snd.ctx.state==='running'){sT=sgt%DUR;Tfree=sT}else{Tfree=(Tfree+dt*S.speed)%DUR;sT=Tfree}}
  spinT+=dt*K('spin',sT)*S.speed;look.az+=(look.taz-look.az)*Math.min(1,dt*6);look.el+=(look.tel-look.el)*Math.min(1,dt*6);
  const bp=((sT-0.725)/(60/73.28))%1,beat=K('beat',sT)*0.6*(0.5-0.5*Math.cos(Math.PI*((sT-0.725)/(60/73.28))));
  finger.on+=((finger.down?1:0)-finger.on)*Math.min(1,dt*(finger.down?12:3));finger.speed*=Math.exp(-dt*3);
  lamps.on+=((lamps.want?1:0)-lamps.on)*Math.min(1,dt*2.5);spin.v+=(-0.7*spin.x-1.5*spin.v)*dt;spin.x=clamp(spin.x+spin.v*dt,-1.7,1.7);
  lamps.pull+=((finger.down?1:0)-lamps.pull)*Math.min(1,dt*2);
  listen(performance.now());
  const hv=new Float32Array(16),hn=performance.now();let flare=0;snd.hits.forEach((q,i)=>{const age=(hn-q.t)/1000,k=age<5?q.k*Math.min(1.4,S.react):0;hv.set([age,k,q.b,0],i*4);flare+=k*Math.exp(-age/0.6)});lamps.flare=Math.min(1,flare);
  const moonAng=t*0.13+yaw*0.3, visit=S.moon*ease((Math.sin(t*6.2832/75-2.2)-0.78)/0.2);
  const u=flight==='free'?(clock%40)/40:flight==='score'?sT/DUR:(clock%loopLen())/loopLen(); if(!feats&&flight!=='free')feats=measure();
  const Fv={near:.5,fast:.3,az:0,az2:0,high:.5,dist:R*2.8};if(feats&&flight!=='free')for(const k in feats)Fv[k]=at(feats[k],u);
  const m=S.animate?S.motion:0,g=i=>gen(i,u),Ph=6.2832*u;
  let eye,fw,right,down,f=Umin*1.35;
  if(flight==='mine'||flight==='close'){const k=pose(clock);eye=k.slice(0,3);
   // her route; the aim leans towards the pot and the zoom keeps it large
   fw=norm(add(mul(norm(k.slice(3,6)),0.3),norm(sub(C,eye)),0.7));const dn=k.slice(6,9);down=norm(add(dn,fw,-dot(dn,fw)));right=cross(down,fw);
   f=Umin*clamp(Fv.dist/R*0.46,1.15,5.5)}
  else{let d=R*3.2*dist,el=pitch,az=yaw;if(flight==='drift'){[az,el,d]=drift(Ph);d*=dist}
   if(flight==='orbit'){[az,el,d]=low(Ph);d*=dist}
   if(flight==='score'){az=AZ0+AZV*sT;el=K('el',sT);d=R*K('dist',sT)*dist}
   eye=orbitEye(az,el,d);fw=norm(sub(C,eye));right=norm(cross(fw,up));down=cross(fw,right)}
  const roll=(flight==='drift'?0:m*0.2)*Math.sin(Ph*2+Fv.az*3)*Fv.fast,r0=right,d0=down;
  right=add(mul(r0,Math.cos(roll)),d0,Math.sin(roll));down=add(mul(d0,Math.cos(roll)),r0,-Math.sin(roll));
  f*=1+m*0.12*(g(20)-0.5);
  const V=[right[0],down[0],fw[0],0,right[1],down[1],fw[1],0,right[2],down[2],fw[2],0,-dot(right,eye),-dot(down,eye),-dot(fw,eye),1];
  // where the finger meets the base of the pot, so the lamps can follow it
  let touch=null;{const dir=norm(add(add(mul(right,finger.x*Umin/f),down,finger.y*Umin/f),fw,1)),den=dot(dir,up);
   if(Math.abs(den)>0.08){const s=dot(sub(C,eye),up)/den;if(s>0){touch=add(eye,dir,s);const o=sub(touch,C),L=Math.hypot(...o);if(L>R*1.3)touch=add(C,o,R*1.3/L)}}}
  const tp=touch?sub(touch,C):[0,0,0],tuv=[dot(tp,e1)/R,dot(tp,e2)/R],tm=performance.now();
  if(touch&&(pending||(finger.down&&Math.hypot(tuv[0]-lastRip.x,tuv[1]-lastRip.y)>0.3&&tm-lastRip.t>220))){rips.push({x:tuv[0],y:tuv[1],t:tm,k:pending?1:0.6});if(rips.length>6)rips.shift();lastRip={x:tuv[0],y:tuv[1],t:tm};pending=false}
  for(let k=0;k<N;k++){order[k]=k;depth[k]=fw[0]*pos[k*3]+fw[1]*pos[k*3+1]+fw[2]*pos[k*3+2]}
  order.sort((a,b)=>depth[b]-depth[a]);
  if(!targets||targets[0].w!==w||targets[0].h!==ht){if(targets)for(const x of targets){gl.deleteTexture(x.t);gl.deleteFramebuffer(x.f)}
   targets=[target(w,ht),target(w>>2||1,ht>>2||1),target(w>>2||1,ht>>2||1)]}
  const[scene,b1,b2]=targets;
  // sky
  gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);gl.viewport(0,0,w,ht);gl.disable(gl.BLEND);gl.bindVertexArray(emptyVAO);
  const camAz=Math.atan2(dot(fw,e2),dot(fw,e1)),camEl=Math.asin(clamp(-dot(fw,up),-1,1));
  let Q=P.sky;gl.useProgram(Q.p);gl.uniform2f(Q.u('vp'),w,ht);gl.uniform1f(Q.u('focal'),Umin*(skyReady?0.46:0.85));const sway=Math.sin(camAz),st=songTime(),cue=snd.list&&snd.list.song&&snd.list.song.cue,bump=(x,w)=>Math.exp(-x*x/(w*w));
  // the moon: steady, flaring on its two words, then waxing and waning; it melts from one shape to the other where the score says
  const melt=K('moon',sT);let mG=0.85;
  if(st>=0&&cue){mG+=0.5*bump(st-cue.first-0.25,0.42)+0.5*bump(st-cue.second-0.3,0.5);
   const wv=ease((st-cue.wax[0])/0.8)*(1-ease((st-cue.wax[1])/2.5));mG*=1+0.3*wv*Math.sin((st-cue.wax[0])*1.9)}
  mG*=1-0.6*K('dim',sT);moonsNow=[mG,melt];
  const PH=sky.photo||{moonA:[160,56],crop:[70,32],moon_on:[0],moon_off:[0]},skyAz=PH.moonA[0]*Math.PI/180+0.36*sway+look.az,skyEl=-0.2-0.7*Math.min(camEl,0.85)+look.el;
  gl.uniform1f(Q.u('az'),skyReady?skyAz:camAz+t*0.012);
  gl.uniform1i(Q.u('skyA'),2);gl.uniform1i(Q.u('skyB'),3);gl.uniform1i(Q.u('moonTex'),4);gl.uniform1f(Q.u('hasSky'),skyReady?1:0);gl.uniform1f(Q.u('gain'),S.sky);gl.uniform2f(Q.u('moons'),mG,0);
  gl.uniform4f(Q.u('moonP'),PH.moonA[0],PH.moonA[1],PH.crop[0],PH.crop[1]);gl.uniform1f(Q.u('skyMix'),skyReady?melt:0);
  gl.uniform1f(Q.u('shiftB'),skyReady?PH.moon_on[0]-PH.moon_off[0]:0);
  // where the moon sits on the screen, so its light can follow it
  {const da=PH.moonA[0]*Math.PI/180-skyAz,em=PH.moonA[1]*Math.PI/180,xw=Math.cos(em)*Math.sin(da),yw=Math.sin(em),zw=Math.cos(em)*Math.cos(da),ce=Math.cos(skyEl),se=Math.sin(skyEl),
    yv=yw*ce-zw*se,zv=zw*ce+yw*se,th=Math.acos(clamp(zv,-1,1)),l=Math.hypot(xw,yv)||1,F=0.46;moonAt=[F*th*xw/l,-F*th*yv/l]}
  gl.uniform1f(Q.u('el'),skyReady?skyEl:0.42-0.22*camEl+m*0.06*Math.sin(Ph*3));gl.uniform1f(Q.u('sun'),S.sun);gl.uniform1f(Q.u('time'),t);
  {const d=sub(C,eye),z=Math.max(0.1,dot(d,fw));gl.uniform3f(Q.u('pot'),dot(d,right)*f/z,-dot(d,down)*f/z+Umin*0.012*Math.sin(t*0.5),f*R/z);gl.uniform1f(Q.u('pigeon'),S.pigeon)}
  gl.uniform1f(Q.u('moonAz'),sky.moon[0]+18*Math.sin(t*0.05));gl.uniform1f(Q.u('moonEl'),sky.moon[1]-13);
  sky.colours.forEach((c,i)=>gl.uniform3fv(Q.u('c'+i),mul(hex(c),S.sky)));gl.uniform1fv(Q.u('line[0]'),sky.skyline);gl.drawArrays(gl.TRIANGLES,0,3);
  // splats
  Q=P.splat;gl.useProgram(Q.p);gl.bindVertexArray(splatVAO);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  gl.bindTexture(gl.TEXTURE_2D,dataTex);gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,order,gl.DYNAMIC_DRAW);
  const set=(n,v)=>gl.uniform1f(Q.u(n),v);
  let focusD=(()=>{const fd=dot(fw,up),toC=sub(C,eye);return clamp(fd<-0.15?dot(toC,up)/fd:dot(toC,fw),0.15,R*8)})();
  focusD*=1+m*0.3*(g(17)-0.5)*(0.3+Fv.near);
  const lb=Math.log(S.boost),band=v=>S.animate?Math.exp(lb*(0.35+0.6*clamp(v))):S.boost;
  gl.uniform3f(Q.u('uG'),band(0.55*g(0)+0.65*Fv.near),band(0.7*g(1)+0.35+0.4*Fv.az),band(0.6*g(2)+0.6*Fv.fast));
  gl.uniformMatrix4fv(Q.u('view'),false,V);gl.uniform2f(Q.u('focal'),f,f);gl.uniform2f(Q.u('vp'),w,ht);gl.uniform3fv(Q.u('cam'),eye);gl.uniform1i(Q.u('nA'),nA);
  gl.uniform3fv(Q.u('uUp'),up);gl.uniform3fv(Q.u('uC'),C);set('uR',R);set('time',t);set('focusD',focusD);
  set('aperture',S.dof*Umin*0.028*(1+m*(1.2*Fv.near+0.8*g(18)-0.9)));
  set('uSwirl',m*(1.4*(g(3)-0.5)+0.9*Fv.az2));
  set('uFlow',m*0.028*g(4)**2*(1.3-Fv.fast));set('uFlowPh',Ph*5+Fv.az*2);
  set('uRipple',m*0.07*g(5)**3*(0.5+Fv.high));set('uRipPh',Ph*7+Fv.az2*2);
  set('uTwist',m*0.45*(g(6)-0.5)*(0.4+Fv.near));
  set('uSize',1+m*(0.55*(g(7)-0.5)+0.25*(0.5-Fv.near)));
  set('uStretch',m*Math.min(1,0.9*g(8)**3+0.35*Fv.fast*g(9)));
  set('uSpin',m*2.2*(g(10)-0.5));
  set('uHue',m*0.9*(g(11)-0.5)*(0.3+Fv.near)*Math.min(1,lb/2));
  set('uSat',(1+m*(0.7*g(12)-0.25))*K('sat',sT));set('uExpo',1+m*0.3*(g(13)-0.45));
  set('uWave',Math.min(0.85,m*0.8*g(14)**3));set('uWavePh',Ph*4+Fv.az*3);
  gl.uniform4fv(Q.u('uHit[0]'),hv);gl.uniform3fv(Q.u('uE1'),e1);gl.uniform3fv(Q.u('uE2'),e2);set('uExt',9*S.react);
  set('uReveal',K('reveal',sT));set('uScatter',K('scatter',sT));set('uSplit',K('split',sT));set('uRise',K('rise',sT));set('uBeat',beat);set('uGhost',K('ghost',sT));set('uSpinT',spinT);set('uDim',K('dim',sT));set('uLevel',snd.level*S.react);
  {const v=sampleVoice(sT);gl.uniform3f(Q.u('uVoice'),Math.min(1,v[0]*1.8)*S.voice,v[1],v[2]);gl.uniform1fv(Q.u('uStr[0]'),Array.from(v.subarray(3,15),x=>x*S.strings))}
  gl.uniform3f(Q.u('uTint'),K('tr',sT),K('tg',sT),K('tb',sT));
  {const dC=sub(C,eye),zC=Math.max(0.1,dot(dC,fw));gl.uniform2f(Q.u('uPotS'),dot(dC,right)*f/zC/Umin,dot(dC,down)*f/zC/Umin);
   // the moon's light comes from wherever the moon is; the garden lights, when they are on, warm the near side
   const pS=[dot(dC,right)*f/zC/Umin,dot(dC,down)*f/zC/Umin],mx=moonAt[0]-pS[0],my=moonAt[1]-pS[1],ml=Math.hypot(mx,my)||1;
   gl.uniform3fv(Q.u('uMoonL[0]'),[mx/ml,my/ml,0.75*moonsNow[0],0,1,0.5*moonsNow[1]]);gl.uniform3fv(Q.u('uMoonC[0]'),[0.5,0.6,0.86,1.0,0.62,0.3])}
  set('uIrid',S.irid*(0.85+0.35*Math.sin(Ph*3+Fv.az*2)+0.6*snd.level));gl.uniform2f(Q.u('uMoon'),moonAng,0.6*visit);
  set('mixv',clamp(S.mix+m*1.1*(g(15)-0.55)));
  const tv=new Float32Array(16),tn=performance.now();taps.forEach((q,i)=>{const age=(tn-q.t)/1000;tv.set([q.x,q.y,age,age<2.5?q.k:0],i*4)});
  gl.uniform4fv(Q.u('uTap[0]'),tv);gl.uniform4f(Q.u('uFinger'),finger.x,finger.y,finger.on,finger.x*4+finger.y*3);
  const rv=new Float32Array(24);rips.forEach((q,i)=>{const age=(tm-q.t)/1000;rv.set([q.x,q.y,age,age<10?q.k:0],i*4)});
  gl.uniform4fv(Q.u('uRip[0]'),rv);gl.uniform2f(Q.u('uTouch'),tuv[0],tuv[1]);set('uDrag',spin.x*S.warp);set('uPull',lamps.pull);set('uWarp',S.warp);
  set('uLights',lamps.on*S.lights);set('uSun',S.sun);
  gl.uniform1i(Q.u('uCopy'),0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);
  if(K('ghost',sT)>0.01&&S.copies>0){gl.blendFunc(gl.ONE,gl.ONE);for(let c=1;c<=S.copies;c++){gl.uniform1i(Q.u('uCopy'),c);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N)}gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  if(voiceData&&vNow[0]*S.voice>0.01){gl.blendFunc(gl.ONE,gl.ONE);gl.uniform1i(Q.u('uCopy'),3);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,N);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
  // the little moon
  {const verts=[],proj=p=>{const d=sub(p,eye),z=dot(d,fw);return z<0.08?null:[dot(d,right)*f/z,dot(d,down)*f/z]};
   const quad=(x,y,r,col,al)=>{for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]])verts.push(x+a*r,y+b*r,a,b,col[0],col[1],col[2],al)};
   for(let n=0;n<14;n++){const a=moonAng-n*0.085,q=proj(add(add(add(C,e1,R*0.93*Math.cos(a)),e2,R*0.93*Math.sin(a)),up,R*0.06));if(!q||visit<0.01)continue;const fade=(1-n/14)**2;
     if(!n){quad(q[0],q[1],Umin*0.04,[0.55,0.65,1],0.28*visit);quad(q[0],q[1],Umin*0.012,[1,0.97,0.9],0.8*Math.min(1,visit))}else quad(q[0],q[1],Umin*0.012,[0.6,0.7,1],0.12*fade*visit)}
   gl.useProgram(P.fx.p);gl.bindVertexArray(fxVAO);gl.bindBuffer(gl.ARRAY_BUFFER,fxBuf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STREAM_DRAW);
   gl.uniform2f(P.fx.u('vp'),w,ht);gl.blendFunc(gl.ONE,gl.ONE);gl.drawArrays(gl.TRIANGLES,0,verts.length/8)}
  // bloom, then rays and the lens
  gl.disable(gl.BLEND);gl.bindVertexArray(emptyVAO);Q=P.blur;gl.useProgram(Q.p);
  const blur=(a,b,dx,dy,th)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,b.f);gl.viewport(0,0,b.w,b.h);gl.bindTexture(gl.TEXTURE_2D,a.t);gl.uniform2f(Q.u('dir'),dx/b.w,dy/b.h);gl.uniform1f(Q.u('thresh'),th);gl.drawArrays(gl.TRIANGLES,0,3)};
  blur(scene,b1,1,0,0.42);blur(b1,b2,0,1,0);blur(b2,b1,2,0,0);blur(b1,b2,0,2,0);
  gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,w,ht);Q=P.post;gl.useProgram(Q.p);
  gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,b2.t);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,scene.t);gl.uniform1i(Q.u('glow'),1);
  gl.uniform1f(Q.u('fade'),K('fade',sT));
  const post={bloom:(1+m*(1.1*g(16)+0.6*(1-Fv.high)-0.8))*(1+0.9*snd.level*S.react+0.6*(lamps.flare||0)),ca:1+m*(2.2*Fv.fast+g(19)-1),grain:1+m*0.5*(g(21)-0.5),vig:1+m*0.5*(g(22)-0.4+0.3*Fv.near)};
  for(const k in post)gl.uniform1f(Q.u(k),S[k]*Math.max(0,post[k]));
  let src=[0.5,0.8],rays=0.25*m*g(23);
  if(finger.on>0.02){src=[0.5+finger.x*Umin/w,0.5-finger.y*Umin/ht];rays=Math.max(rays,0.12*finger.on)}
  gl.uniform2fv(Q.u('src'),src);gl.uniform1f(Q.u('rays'),rays);gl.uniform1f(Q.u('time'),t);gl.drawArrays(gl.TRIANGLES,0,3);
 }
 const api={settings:S,splats:N,
  spotlights(on){lamps.want=on;opts.onlamps&&opts.onlamps(on)},
  variation(){seed=(seed*31+17)%100003;makeGens()},
  own,source,wake,songTime,now:()=>sT,seek(x){Tfree=((x%DUR)+DUR)%DUR;if(snd.src&&snd.src_name==='song'){const b=loops.song;halt();loopIt(b,Tfree)}},look(az,el){look.taz=az;look.tel=clamp(el,-1.0,1.0)},moons:()=>moonsNow,energy:()=>({level:snd.level,flare:lamps.flare||0}),sound(on){S.sound=on;if(on)wake();else snd.ctx&&snd.ctx.suspend()},heard:()=>({hits:snd.hits.length,state:snd.ctx&&snd.ctx.state,i:snd.i,fail:snd.fail||0}),
  flight(n){flight=n;feats=null;clock=0;opts.onflight&&opts.onflight(n)},
  destroy(){cancelAnimationFrame(raf);{const x=gl.getExtension('WEBGL_lose_context');x&&x.loseContext()}snd.ctx&&snd.ctx.close();for(const k in h)cv.removeEventListener(k,h[k])}};
 raf=requestAnimationFrame(frame);
 return api;
}
return{mount};
})();
