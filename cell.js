/* cell.js: what lies at the far end of the tube (24 Dec 2026): a bird, a landscape, and nothing that was not made of feathers.
   The bird is not drawn on top of the plumage. It is the plumage: rings of arches round one eye, kept where the bird is and let go where it is not.
   One shape does two jobs: the pointed arch is a feather, and rings of arches, each half a step round from the last, are both a
   muqarnas dome seen from below and a bird's plumage. Each arch is filled with thin fins with dark between them, like a barb's
   barbules or the bent coil Laurie photographed: where a patch is bent it shows less gap and another angle, so it changes in
   brightness and in colour together. Over that, a cut-glass star (Hankin's crossing lines) bends what is under it.
   No colour is chosen for the feather: it is looked up by angle and thickness in the table feather.js works out. */
window.Cell = function (HEAD, COMMON, OIL, TA, TS, S0, S1) {
'use strict';
return HEAD + `in vec2 v;out vec4 o;uniform sampler2D uWorld,uTab;uniform vec2 uAsp,uTilt,uWing;uniform float uT,uOpen,uSpin,uHush,uPx;uniform vec4 uEar,uCell,uArch,uFin,uCut,uMatA,uMatB,uMark,uNote;uniform vec4 uRing[4];uniform vec4 uView,uForm,uB0,uB1,uB2,uB3,uHue,uLand;uniform vec3 uGround;uniform vec4 uMac;uniform float uHalf;uniform vec2 uMid;uniform vec4 uTone[6];
` + COMMON + OIL + `
#define PI 3.14159265
vec3 film(float c,float s){return max(textureLod(uTab,vec2((clamp(c,0.,1.)*${TA - 1}.+.5)/${TA}.,((clamp(s,${S0.toFixed(2)},${S1.toFixed(2)})-${S0.toFixed(2)})/${(S1 - S0).toFixed(2)}*${TS - 1}.+.5)/${TS}.),0.).rgb,0.);}
vec3 fit(vec3 c){float y=max(0.,dot(c,vec3(.2126,.7152,.0722))),lo=min(c.r,min(c.g,c.b));if(lo<0.)c=y+(c-y)*(y/(y-lo+1e-6));float hi=max(c.r,max(c.g,c.b));if(hi>.75)c*=(.75+.36*log(1.+(hi-.75)/.36))/hi;return pow(max(c,0.)/(1.+.18*max(c,0.)),vec3(.5));}
vec3 world(vec2 p,float b){vec3 c=textureLod(uWorld,p/vec2(4.,2.4)+.5,b).rgb;return c*c;}
vec3 ember(float t){return vec3(1.,.42*t+.10*t*t,.02+.22*t*t*t)*t*t*2.2;}                      // a glowing body, dull red to pale gold; t is 0 to 1 for about 900 to 2400 K
float sea(vec2 p,float t){vec2 i=p;float c=0.;for(int n=0;n<3;n++){float s=t*(1.-.28*float(n));i=p+vec2(cos(s-i.x)+sin(s+i.y),sin(s-i.y)+cos(s+i.x));c+=1./length(vec2(p.x/(sin(i.x+s)*180.),p.y/(cos(i.y+s)*180.))+1e-4);}c/=3.;c=1.17-pow(abs(c*.0105),1.4);return pow(abs(c),8.);}      // light through moving water, on the sea floor
float x,y,R,k,ea,d,h,xs,got,sh,part;
// one feather: from its foot, along ang, len long and wid wide. True if we are on it
bool arch(vec2 p,vec2 foot,float ang,float len,float wid,float T,float id,float pt){if(len<.004)return false;vec2 e=vec2(cos(ang),sin(ang)),q=p-foot;float xx=dot(q,e)/len,yy=dot(q,vec2(-e.y,e.x))/len,hh=wid/len,s_=1.-T,cc=max(0.,(T*T-hh*hh)/(2.*hh)),ay=abs(yy),dd=xx>s_?length(vec2(xx-s_,ay+cc))-(hh+cc):max(ay-hh*mix(.34,1.,smoothstep(0.,s_,xx)),-xx);
 if(dd<0.){x=xx;y=yy;R=len;k=id;ea=ang;d=dd;h=hh;xs=s_;got=1.;part=pt;return true;}sh*=mix(.45,1.,smoothstep(0.,.10,dd));return false;}
float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}
float cone(vec2 p,vec2 a,vec2 b,float ra,float rb){vec2 e=b-a;float t=clamp(dot(p-a,e)/dot(e,e),0.,1.);return length(p-a-e*t)-mix(ra,rb,t);}
// the bird, eye at the origin, looking right. uB0: head, body, how long the body, which way it lies. uB1: bill length, thickness, curve, crest
// uB2: tail length, spread, feathers, fork. uB3: wing length, how much shorter the last one is, how it stands, how wide it opens
vec2 bAx(){return vec2(cos(uB0.w),sin(uB0.w));}vec2 bHead(){return vec2(-uB0.x*.34,-uB0.x*.12);}vec2 bChest(){return bHead()+bAx()*(uB0.x*.55+uB0.y*.95);}
float sil(vec2 p){vec2 X=bAx(),c1=bChest(),c2=c1+X*uB0.z*.5,c3=c1+X*uB0.z;float s=length(p-bHead())-uB0.x;s=smin(s,cone(p,c1,c2,uB0.y,uB0.y*.94),uB0.x*.9);return smin(s,cone(p,c2,c3,uB0.y*.90,uB0.y*.26),.05);}
// a wing or a tail: fans of blades. One loop for them all, row by row, so that the machine has only one to learn
bool fans(vec2 p,vec2 foot,vec4 F,vec4 G,int rows,float pt,float A){vec2 q=p-foot;float m=.5*(F.x+F.y),an=m+mod(atan(q.y,q.x)-m+PI,2.*PI)-PI,t0=clamp((an-F.x)/(F.y-F.x),0.,1.);if(dot(q,q)>F.w*F.w*1.05)return false;
 for(int n=0;n<rows*4;n++){int r_=rows-1-n/4,j=n%4;float f=r_==0?1.:r_==1?.60:.34,N=F.z-float(r_),i=floor(t0*N+.5)+float(j)-1.;if(i<0.||i>N)continue;float t=i/N,g=clamp(A*1.7-.35-.35*t,0.,1.);g=g*g*(3.-2.*g);float l=F.w*f*mix(1.,G.y,pow(t,1.15))*g*(1.+.02*sin(i*7.));if(arch(p,foot,mix(F.x,F.y,t),l,max(G.x,l*sin(abs(F.y-F.x)/N)*.60)*(1.+.25*float(r_)),.36,i+float(r_)*12.,pt+float(r_)))return true;}return false;}
// the country behind: the sky itself, hills in scallops with haze between, and for the first song the skirt of a tent
vec3 land(vec2 p,float t){vec3 c=world(p*vec2(.62,.62)+vec2(0,.16),1.);{float y=dot(c,vec3(.33));c*=(.42/(.42+y))*.62;}
 if(uLand.y>.01){vec2 a=vec2(.15,2.6);vec2 q=p-a;float an=atan(q.x,-q.y),n=an*11.,s=smoothstep(-.10,.10,sin(n*PI)),dr=.5+.5*cos(n*2.*PI);float hem=length(q)-(2.55+.10*abs(sin(n*PI*.5))+.02*sin(uT*.5+n));vec3 cl=mix(vec3(.50,.012,.030),vec3(.66,.44,.23),s)*(.22+.75*dr*(.6+.4*sin(an*3.+1.)))*(.55+.9*dot(world(vec2(0.,.3),5.),vec3(.33)));cl+=vec3(.8,.42,.10)*exp(-pow((hem+.035)*60.,2.))*.8;c=mix(c,cl,uLand.y*(1.-smoothstep(-.006,.006,hem)));}
 for(int i=0;i<4;i++){float f=float(i),base=uLand.z-.16*f*(1.+.35*f),w=p.x*(1.1-.16*f)+f*2.7+uT*.006*(f+1.);float top=base+.17*sin(w*1.7)+.08*sin(w*3.9+1.+f)+.030*sin(w*9.);if(p.y<top){float dp=top-p.y;vec2 g=vec2(p.x*(7.-f),dp*(9.-1.2*f));float rw=floor(g.y);float bright=0.;for(int j=0;j<2;j++){float ro=rw-float(j)+1.;vec2 u=vec2(fract(g.x+ro*.5)-.5,g.y-ro);float q=length(u*vec2(1.,.9));if(q<.80){bright=.45+.55*cos(q*31.);break;}}
   vec3 hz=world(vec2(p.x*.4,.05),4.)*.42;vec3 tint=uGround*(.25+.5*bright);tint=tint*.6+film(.55+.4*sin(w),.88+.05*f)*.30*bright*(.3+dot(hz,vec3(.4)));c=mix(tint*(.6+.8*dot(hz,vec3(.33))),hz,.62-.17*f);c+=hz*exp(-dp*26.)*.45;}}
 return c;}
float gFoc=1.;vec3 look(vec2 p){
 float px=uPx,r=max(length(p),1e-4),a=atan(p.y,p.x),M=uCell.y,N=uCell.w,hp=PI/N,A=uForm.x;vec2 q=p;
 float lg=uArch.z,b=0.,lift=0.;x=0.;y=0.;R=1.;k=0.;ea=0.;d=9.;sh=1.;h=.2;xs=.6;got=0.;part=0.;float bird=0.,W=PI/M,soft_=1.;vec2 X=bAx(),Y=vec2(X.y,-X.x),cho=bChest(),sho=cho+Y*uB0.y*.30-X*uB0.y*.1;
 float zone=0.;      // 0 back, 1 throat, 2 belly, 3 wing, 4 tail, 5 bill
 // the eye: a dark wet bead, there only when the bird is
 float er_=uB0.x*.20,eo=uForm.y;if(eo>.01&&r<er_*1.35){float e=r/er_;vec3 c=vec3(.006);c+=world(p/er_*1.2+vec2(0.,.3),2.)*.35*smoothstep(1.,.2,e)*smoothstep(0.,1.,.5+p.y/er_);c+=vec3(1.)*smoothstep(.22,.12,length(p/er_-vec2(.36,.40)))*1.2+vec3(.5)*smoothstep(.10,.05,length(p/er_-vec2(-.30,-.34)));vec3 lid=film(.7+.3*sin(a*3.),1.)*.8+.04;c=mix(c,lid,smoothstep(.93,1.,e));gFoc=1.;if(e<mix(0.,1.35,eo)&&(e<1.||e<1.22))return c;}
 // the bill lies over everything
 if(A>.3){vec2 f=bHead()+vec2(uB0.x*.86,-uB0.x*.10);float t=(p.x-f.x)/max(uB1.x*smoothstep(.3,.8,A),.001);if(t>-.12&&t<1.){float my=f.y-uB1.z*t*t*uB1.x,w=uB1.y*(1.-pow(max(t,0.),.8)*.86)+.002,dy=p.y-my;if(abs(dy)<w){float u=dy/w,g=exp(-pow((u-.42)*3.2,2.));gFoc=1.;return uTone[5].rgb*(.10+.35*max(0.,u+.3))+world(vec2(u*.6,.6),4.)*g*.8+vec3(.02)-.03*exp(-pow((u+.12)*16.,2.));}}}
 bool nearw=false;if(A>.12&&uB3.x>.01){float a0=uB3.z+uForm.z;if(fans(p,sho,vec4(a0,a0+uB3.w,9.,uB3.x),vec4(uB3.x*.050,uB3.y,0.,0.),3,1.,A)){bird=1.;zone=3.;nearw=true;}}
 float Si=sil(p);
 if(got<.5){float thr=3.2*(1.-A)*(1.-A),k0=ceil((log(r)-uArch.w)/lg-.001);
 for(int i=0;i<5;i++){float kk=k0+float(i),RR=exp(kk*lg+uArch.w),off=mod(kk,2.)*hp,id=floor((a-off+hp)/(2.*hp)),c_=id*2.*hp+off,da=a-c_;
  float own_=h1(kk*17.3+mod(id,2.*N)*5.1),lf=uNote.y*smoothstep(.45,.95,own_)*(.75+.25*sin(uT*.8+own_*40.));
  float at=sil(RR*.66*vec2(cos(c_),sin(c_)))+.05*(own_-.5),g=A<.02?1.:1.-smoothstep(thr-.03-.25*(1.-A),thr+.012,at);if(g<.06)continue;
  float beat=uWing.x*sin(uWing.y-kk*.75),sq=(1.-.30*beat*beat-.22*max(0.,beat))*(1.+.13*lf)*mix(.72,1.,g),xx=(r*cos(da)/RR-.62*(1.-g))/sq,yy=r*sin(da)/RR/(1.+.10*lf)/g;
  float T=mix(.20,.46,uArch.x),s_=1.-T,hh=s_*sin(hp)*mix(.80,1.32,uArch.y),cc=max(0.,(T*T-hh*hh)/(2.*hh)),ay=abs(yy),dd=xx>s_?length(vec2(xx-s_,ay+cc))-(hh+cc):ay-hh*mix(.50,1.,smoothstep(.1,s_,xx));
  if(dd<0.&&xx>-.05){x=xx;y=yy;R=RR;k=kk;ea=c_;d=dd;h=hh;xs=s_;b=beat;lift=lf;got=1.;vec2 cp=RR*.7*vec2(cos(c_),sin(c_))-cho;float al=dot(cp,X),ac=dot(cp,Y);zone=ac<uB0.y*(-.05+.25*al/max(uB0.z,.1))?(al<uB0.y*.45?1.:2.):0.;part=zone;break;}sh*=mix(mix(.38,.22,lf),1.,smoothstep(0.,.085+.10*lf,dd));}}
 if(got<.5&&A>.12){vec2 v=cho+X*uB0.z;float ta=uB0.w+.10*sin(uT*.4);if(fans(p,v-X*.04,vec4(ta-uB2.y,ta+uB2.y,uB2.z,uB2.x),vec4(.03,uB2.w,0.,0.),1,4.,A)){bird=1.;zone=4.;}}
 if(got<.5&&A>.12&&uB3.x>.01){float a0=uB3.z-.62-uForm.z*.8;sh=1.;if(fans(p,sho-Y*.05,vec4(a0,a0+uB3.w*.8,8.,uB3.x*.92),vec4(uB3.x*.048,uB3.y,0.,0.),2,1.,A)){bird=1.;zone=3.;sh*=.55;}}
 vec3 back=vec3(0.);if(got<.5||A>.9){back=land(p,0.)*.50;back*=1./(1.+1.5*max(0.,dot(back,vec3(.33))-.10));}
 if(got<.5){gFoc=.25;return back*mix(1.,.72+.28*smoothstep(0.,.35,Si),A);}
 vec2 er=vec2(cos(ea),sin(ea)),et=vec2(-er.y,er.x);float side=y<0.?-1.:1.,u=clamp(abs(y)/h,0.,1.);
 // ---- the fins, and where they are bent
 vec2 fc=R*.7*vec2(cos(abs(mod(ea+W,2.*W)-W)),sin(abs(mod(ea+W,2.*W)-W)));float own=ns(fc*2.3+k*1.7+uT*.05)-.5,b1=ns(q*3.3+vec2(uT*.035,k*3.1))-.5,b2=ns(q*7.1+vec2(k*5.3,-uT*.045))-.5;
 // barbs. A feather has only so many: go closer and they get bigger, not more. They clump, split and break
 float sl=uFin.y,lv=clamp(log2(R/px/mix(10.,64.,uMac.x)),2.,6.4),nf=exp2(floor(lv)),ml=smoothstep(.25,.75,fract(lv)),pb=x-abs(y)*sl+uFin.z*(b1*.10+b2*.035);
 float worn=smoothstep(.56,.78,ns(vec2(x*5.+k*7.3,y/h*2.2+ea*3.1))),bar=pb*nf;bar+=worn*.62*sin(bar*1.5708+own*9.)+.10*sin(bar*2.3+k);pb=bar/nf;float bn=floor(bar),bh=h1(bn*3.71+k*11.3+floor(ea*20.)+side*5.);
 float w=px/R*nf*mix(1.,2.,ml)*sqrt(1.+sl*sl),see=1.-smoothstep(.28,.75,w),c1=fract(pb*nf)-.5,c2=fract(pb*nf*2.)-.5,c=mix(c1,c2,ml);
 // closer: each barb carries its own two rows of barbules, and each barbule is a string of plates about 2.5 microns long. Every plate is a hair thicker or thinner than the next
 float along=abs(y)*nf*sqrt(1.+sl*sl)*9.+abs(c1)*5.5,wB=px/R*nf*11.,seeB=(1.-smoothstep(.22,.70,wB))*(1.-ml*.6),bb=fract(along)-.5,bi=floor(along),bv=h2(vec2(bi+bn*17.,side+k*3.)),plate=0.,pv=0.;
 if(seeB>.01){vec2 pq=vec2(abs(c1)*9.,bb*2.2+bi*.37);vec2 pi_=floor(pq);pv=h2(pi_+bn*7.)-.5;vec2 pf=fract(pq)-.5;plate=smoothstep(.52,.30,length(pf*vec2(.95,1.05)))*(1.-smoothstep(.3,.9,wB*2.6));}
vec2 fn=vec2(1.,-side*sl)/sqrt(1.+sl*sl),ft=vec2(sl,side)/sqrt(1.+sl*sl);
 vec2 t=vec2((x-.70)*.75+.10*own,side*u*.42)+uFin.z*vec2(b1*1.5,b2*1.1)+own*vec2(.30,.16*side)+vec2(b*.85+lift*.55,lift*.35*sin(k*3.+uT*.6));
 vec2 wave=vec2(0.);float shift=0.;float rp=length(p);for(int i=0;i<4;i++){vec4 G=uRing[i];if(G.z<=.001)continue;float e=(rp-G.x)/G.y;e=G.z*exp(-e*e);wave+=p/max(rp,.02)*e;shift+=e*G.w;}
 float bendN=dot(t,fn);t+=fn*c*mix(1.15,1.7,uMac.x)*see;t+=seeB*uMac.x*(ft*(bb*.95+.75*(bv-.5))+fn*(.55*pv+.35*(bh-.5)));vec2 tw=er*t.x+et*t.y+wave*.8;vec3 n=normalize(vec3(tw,1.));
 float gap=clamp(uMatB.w*(1.-.75*min(1.,abs(bendN)*1.4))*(1.-.35*bird),0.,.85),hf=.5-.5*gap,cov=mix(1.-gap,mix(1.-smoothstep(hf-w-.02,hf+w+.02,abs(c1)),1.-smoothstep(hf-w-.02,hf+w+.02,abs(c2)),ml),see);
 // what time has done to it: barbs lost, tips frayed, the unzipped places open
 float lost=step(.955,bh)*smoothstep(.15,.4,u)+step(.80,bh)*smoothstep(-.10*bh,-.015,d)+worn*.55*smoothstep(.30,.48,abs(c1));cov*=1.-clamp(lost,0.,.92)*see;cov*=mix(1.,.30+.70*smoothstep(.50,.30,abs(bb)+.05*bv),seeB*(1.-smoothstep(.02,.07,.5-abs(c1))*0.));cov*=1.-seeB*.45*step(.93,bv);
 // ---- thickness: a feather is a little thinner at its tip; the voice stretches it; the bird's own mark is a change of thickness
 float th=1.+uNote.x+(zone<.5?uHue.y:zone<1.5?uHue.x:zone<2.5?uHue.z:uHue.w)+shift*.10+.07*(.6-x)+.06*own+.03*b1+see*.035*(bh-.5)+seeB*(.075*(bv-.5)+.085*pv*plate)*(1.+.8*uMac.x)+uMac.x*(.10*own+.05*(bh-.5)),white=0.,ink=1.,lobe=1.;float mk=uMark.x,ms=uMark.y,ma=uMark.z;
 if(mk>.5&&mk<1.5){float e=length(vec2((x-.70)/(.215*ms),y/(h*.78*ms)));th+=ma*((1.-smoothstep(.30,.36,e))*-.17+(smoothstep(.30,.36,e)-smoothstep(.56,.62,e))*-.06+(smoothstep(.56,.62,e)-smoothstep(.86,1.,e))*.13);ink*=1.-.55*ma*(1.-smoothstep(.24,.32,length(vec2((x-.665)/(.215*ms),y/(h*.78*ms)))));}      // an eye: dark heart, turquoise, bronze
 else if(mk<2.5&&mk>1.5){float e=x-xs-.34*(1.-xs)-.55*abs(y)/h*(1.-xs)*.5;white=ma*smoothstep(0.,.02,e)*smoothstep(.0,.012,-d)*ms;}      // a spangle: a pale heart at the tip
 else if(mk<3.5&&mk>2.5){float e=fract(x*5.*ms+.12*b1);float e1=smoothstep(.0,.06,e)-smoothstep(.42,.5,e);th+=ma*(.10-.24*smoothstep(.0,.5,e));ink*=mix(1.,.10,ma*(1.-e1)*.9);white=ma*.75*(smoothstep(.46,.5,e)-smoothstep(.60,.64,e));}      // bars: blue into black into white
 else if(mk<4.5&&mk>3.5){lobe=mix(1.,.05+1.9*smoothstep(.80,.985,n.z),ma);}      // a throat patch: black until it faces you
 else if(mk<5.5&&mk>4.5){ink*=1.-.80*ma*smoothstep(-.075*ms,-.012,d);th-=ma*.10*smoothstep(-.12,0.,d);}      // scales: a dark hem round each
 else if(mk<6.5&&mk>5.5){float e=ns(vec2(x*42.,y*16.+k*9.))*.7+ns(vec2(x*11.,y*30.))*.5;white=ma*(.62-.5*smoothstep(.62,.72,e)-.45*exp(-pow((x-.72)*16.,2.)-pow(y/h*3.,2.)));}      // an owl: white, finely written on
 else if(mk>6.5){float e=mod(k,3.);if(e<.5){white=ma*.85;}else if(e<1.5)ink*=1.-.8*ma;}      // a wing bar: one ring white, one black
 if(uLand.w>.01&&zone<2.5){float m=mod(k+floor(ea/hp+.5),4.);if(zone<.5||zone>1.5)th+=uLand.w*(m<.5?.0:m<1.5?.20:m<2.5?.08:.02);ink*=m>2.5?1.-.60*uLand.w:1.;}
 // ---- light: all the sky, and one sun. Colour goes by how squarely the light meets the fin
 vec3 S=normalize(vec3(-.48+uTilt.x,.58+uTilt.y,.66)),H=normalize(S+vec3(0.,0.,1.));float mean=dot(world(vec2(0.,.2),7.),vec3(.33)),ex=.62/(.16+mean);vec2 rf=2.*n.z*n.xy;vec3 env=world(rf*1.15,4.)*ex;env=mix(env,vec3(dot(env,vec3(.33))),.70)+.06;
 vec3 T3=normalize(vec3(er*ft.x+et*ft.y,-dot(tw,er*ft.x+et*ft.y)));float th_=dot(T3,H),line=pow(max(0.,1.-th_*th_),mix(26.,60.,see)),up=max(0.,dot(n,H)),spec=line*pow(up,9.);
 float hot=(zone>.5&&zone<1.5)?1.:0.;vec3 F=film(mix(n.z,1.,.30+.45*hot),th),Fs=film(mix(dot(S,H),1.,.5*hot),th);{float yF=dot(F,vec3(.3,.55,.15));F=max(vec3(0.),mix(vec3(yF),F,1.30+.55*hot));F.g+=.20*max(0.,F.b-F.g);Fs.g+=.20*max(0.,Fs.b-Fs.g);}lobe*=1.+hot*(1.5*smoothstep(.80,.99,n.z)-.25);float hush=1.-.55*uHush;
 vec3 col=(F*env*(1.05+.75*uEar.x)*mix(1.,.10+1.1*pow(up,5.),uMac.x)+Fs*spec*(2.1+2.6*uEar.z)*mix(1.,1.7,uMac.x))*lobe*ink;float wl=.55+.45*up;col=mix(col,vec3(.93,.90,.83)*env*1.05*wl+F*.25,clamp(white,0.,1.));
 col*=cov;col*=mix(1.,.62+.62*plate,seeB*.8);{float rm=smoothstep(.10,.03,abs(c1))*seeB;col=mix(col,vec3(.20,.13,.08)*env*(.3+up)+spec*.3,rm*.75);}      // the barb's own spine, plain brown horn
 // ---- what is in the dark between the fins: sea, or fire, or nothing at all
 vec2 dw=p*.9+tw*.10;vec3 under=world(dw,1.5)*(.05+.40*uMatB.y);float fl=fbm(vec2(q.x*5.-uT*.12,q.y*5.+k)+vec2(0.,x*2.));under+=ember(clamp(fl*1.5-.28+.35*uEar.y-.4*u,0.,1.))*uMatA.y*(.5+1.3*uEar.y);col+=under*(1.-cov)*(.35+.65*sh);
 // the shaft; and plasma, which runs outward along it when a sound is struck
 float qu=exp(-abs(y)*R/max(px*1.1,.0042*R)*.8)*smoothstep(0.,.05,-d);float run=pow(.5+.5*sin(k*2.1+x*4.-uT*1.5),8.);col+=qu*(Fs*.35+mix(vec3(.20,.9,.55),vec3(.55,.25,1.),clamp(x*1.2+own,0.,1.))*uMatA.z*(.25+3.2*uEar.w)*run);
 // petroleum on the sea: a second skin, thicker and thinner as it drifts
 if(uMatB.x>.01){vec2 z=q*2.4+vec2(uT*.045,-uT*.03);float m=ns(z+1.7*vec2(ns(z*1.3+uT*.05),ns(z*1.3+7.-uT*.04)));vec3 O=oil(170.+560.*m+60.*uEar.y,n.z);O=mix(vec3(dot(O,vec3(.3,.5,.2))),O,.86);float fr=.06+.62*pow(1.-n.z,1.1)+.8*spec;col=col*(1.-.25*uMatB.x*O)+O*env*uMatB.x*fr*(.6+.8*uEar.x);}
 // the hem of each arch, in gold leaf; the shadow of the arch above
 float hem=smoothstep(-.030,-.010,d)*(1.-smoothstep(-.006,0.,d));float hv=smoothstep(.0,.012,.030-px/R);vec3 au=vec3(1.05,.62,.20)*(env*.9+1.7*pow(up,6.)+.05);col=mix(col,au,hem*uMatA.w*(.35+.65*hv)*(1.-.80*uMac.x));col*=mix(1.,.55,smoothstep(-.012,0.,d));col*=sh;
 if(uMatB.y>.01){float cs=min(sea(p*3.1+tw*.5+vec2(31.,17.+uT*.1),uT*.42),1.6);col*=1.+uMatB.y*(cs*1.5-.28);}
 {vec4 tn=uTone[int(zone+.5)];float k_=(1.-tn.a)*smoothstep(.1,.7,A);col=mix(col,tn.rgb*env*(.55+.75*up)*mix(cov,1.,.55)*sh*(1.-.35*smoothstep(-.05,0.,d))+Fs*spec*.35,k_);}
 // dust, scurf, a thread or two
 {vec2 g=p/uView.z*9.;vec2 gi=floor(g),gf=fract(g)-.5;float gh=h2(gi+3.7);vec2 go=vec2(h2(gi+1.3),h2(gi+8.1))-.5;float sz=.015+.09*pow(h2(gi+5.5),6.),gd=length(gf-go*.7+.02*vec2(ns(g*7.),ns(g*7.+4.)));float sp=step(.80,gh)*smoothstep(sz,sz*.5,gd);col=mix(col,vec3(.55,.52,.46)*env*(.35+.7*h2(gi+2.)),sp*.55*uMac.x);float th_r=abs(ns(p/uView.z*1.3+11.)-.5+.02*ns(p/uView.z*9.));col+=uMac.x*vec3(.10,.095,.085)*env*smoothstep(.0035,.0008,th_r)*smoothstep(.55,.7,ns(p/uView.z*.9+3.));}
 // the sun catches the rim of it, as it does in daydreaming
 if(A>.3){float rm=smoothstep(-.035,-.004,Si)*step(zone,2.5);vec2 g=vec2(sil(p+vec2(.01,0.))-Si,sil(p+vec2(0.,.01))-Si);col+=A*rm*pow(max(0.,dot(normalize(g+1e-5),normalize(vec2(-.48+uTilt.x,.62+uTilt.y)))),2.)*vec3(1.,.74,.42)*.8*env;}
 col=mix(col,film(.9,th)*env*.22,1.-smoothstep(3.,11.,R/px));
 col*=mix(1.,mix(.06,1.,smoothstep(.015,.13,r)),smoothstep(.7,1.,A));      // round the eye every bird is dark
 gFoc=mix(.62,1.,smoothstep(.15,.7,A));
 // macro: the focus is a sheet as thin as a wafer, lying aslant; it slides through the feather
 if(uMac.x>.01){vec2 f=(p-uView.xy)/uView.z;float e=(f.y*.80+f.x*.35+.55*(x-.5)*R/uView.z*0.+.25*t.x-uMac.y)/uMac.z;gFoc=mix(gFoc,exp(-e*e),uMac.x);}
 if(uMac.x>.01){float y=dot(col,vec3(.3,.55,.15));col=mix(col,max(vec3(0.),mix(vec3(y),col,1.55))*smoothstep(-.02,.42,y)*1.55,uMac.x);}
 return col;}
void main(){vec2 p=v*uHalf+uMid;float cs=cos(uView.w),sn=sin(uView.w);p=mat2(cs,sn,-sn,cs)*p*uView.z;
 // chaos: the cell is shaken, and nothing holds its place
 if(uForm.w>.004){vec2 q=p*1.7/max(uView.z,.3);p+=uForm.w*uView.z*.34*(vec2(fbm(q+uT*.11),fbm(q.yx+7.3-uT*.09))-.47);float a_=uForm.w*.9*sin(length(p)*2.2/uView.z-uT*.35);p=mat2(cos(a_),sin(a_),-sin(a_),cos(a_))*p;}
 vec3 c=look(p+uView.xy);c+=(h2(gl_FragCoord.xy)-.5)/255.;o=vec4(fit(c),gFoc);}`;
};
