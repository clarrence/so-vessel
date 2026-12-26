/* orbs.js: ten drops of light that are the songs, and the song's name turning to stone (25 Dec 2026).
   Each orb holds the live kaleidoscope upside down, as a real drop does, and its number as light focused inside it: almost readable. An orb is rough and bitten until its song has been
   listened to, and whole when it has. The one playing glows from within, with a thin ring of light for how far the song has got. They gather out of glints, and go back into them.
   The name begins as quiet serif. One letter catches it and passes it on: 1 colour creeps round the edge, 2 facets turn one at a time, 3 cut stone, 4 a rosette opens in it, 5 it is set in gold
   and ultramarine, 6 it leaves as light. Every step waits for a sound in the song. First drafts of both shaders: qwen on the Shard. */
window.Orbs = function (gl, HEAD, A, TA, S0, S1) {
'use strict';
const o = { vis: 0, rects: [], heard: [], play: -1, at: 0, tints: [], title: null, still: false }, CELL = 256;
const F = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uPic,uTab,uInk;uniform vec2 uAsp,uC;uniform vec4 uA,uB,uU;uniform vec3 uTint;uniform float uT;uniform int uMode;
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*1.7);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1.,0.)),f.x),mix(h1(i+vec2(0.,1.)),h1(i+1.),f.x),f.y);}
vec3 film(float c,float s){return max(texture(uTab,vec2(clamp(c,.004,.996),clamp((s-${S0.toFixed(3)})/${(S1 - S0).toFixed(3)},.01,.99))).rgb,0.);}
vec3 back(vec2 n,float r,float l){vec3 c=textureLod(uPic,clamp((uC+n*r)/uAsp*.5+.5,.01,.99),l).rgb;return c*c;}
vec4 mask(vec2 p,float l){vec2 q=clamp(vec2(p.x,-p.y)*.5+.5,.02,.98),uv=uU.xy+q*uU.zw;return l<.1?texture(uInk,uv):textureLod(uInk,uv,l);}
const vec3 GOLD=vec3(1.,.70,.30),ULTRA=vec3(.05,.12,.62);
vec3 out_(vec3 c){float h=max(c.r,max(c.g,c.b)),t=1.-exp(-h*1.25);return sqrt(c*t/max(h,1e-4));}
// uA: heard, playing, born, how far through. uB: seed, radius
vec4 orb(vec2 q){float r=length(q),an=atan(q.y,q.x),hd=uA.x,pl=uA.y,bo=uA.z,id=uB.x;vec3 c=vec3(0.);float al=0.;
 float whole=smoothstep(.35,1.,bo),rough=1.-hd,bite=rough*(.05+.17*smoothstep(.45,.9,ns(vec2(cos(an),sin(an))*1.6+id*7.))+.05*ns(q*5.+id)),R=1.-bite,px=fwidth(r)*1.2,ball=smoothstep(R+px,R-px,r)*whole;
 if(ball>.001){float z=sqrt(max(0.,1.-r*r));vec2 n=-q*(1.15-.35*z);float fr=rough*.85*smoothstep(.35,.75,ns(q*3.4+id*3.));
  vec3 g=vec3(back(n*1.03,.62,2.6+3.*fr).r,back(n,.62,2.6+3.*fr).g,back(n*.97,.62,2.6+3.*fr).b);g=g*1.25+uTint*(.05+.13*(1.-r))+ULTRA*.10*(1.-z);
  float sw=.5+.5*sin(uT*.7+id*2.1),lo=.6+2.2*sw+1.2*rough;vec2 w=vec2(ns(q*1.7+uT*.13+id),ns(q*1.7-uT*.11+id+4.))-.5,m=q*(1.03+.25*r*r)+w*(.10+.16*sw);float sp=.035+.05*sw;
  vec3 nu=vec3(mask(m*(1.-sp)+vec2(sp,0.),lo).g,mask(m,lo).g,mask(m*(1.+sp)-vec2(sp,0.),lo).g);c=g*(1.-.55*nu.g)+nu*(uTint*.8+vec3(.42,.46,.55))*(1.15-.35*sw);
  c+=film(z,.94+.16*ns(q+id+uT*.05))*pow(r,4.)*(.30+.9*hd);c+=ns(q*9.+id)*fr*.16*(uTint+.3);
  float b=length(q-vec2(-.36,.42));c+=vec3(1.,.97,.9)*(exp(-b*b*70.)*1.6+exp(-b*b*9.)*.10)*(.35+.65*hd);b=length(q-vec2(.34,-.48));c+=uTint*exp(-b*b*9.)*.35;
  c+=(uTint*.9+GOLD*.25)*pl*(.20+.08*sin(uT*1.2))*(1.2-r);c*=ball;al=ball*.96;}
 // the glow, and the ring of how far the song has got
 float hal=exp(-max(0.,r-1.)*3.2)*(1.-ball)*pl*(.26+.07*sin(uT*1.2))*whole;c+=(uTint+GOLD*.2)*hal;
 if(pl>.01){float a01=fract(.25-an/6.28318),w=.035+px*.6,on=smoothstep(uA.w+.004,uA.w-.004,a01),l=exp(-pow((r-1.36)/w,2.)),soft_=exp(-pow((r-1.36)/.13,2.)),h=(uA.w)*6.28318;vec2 hp=1.36*vec2(sin(h),cos(h));float hd_=length(q-hp);
  vec3 rc=mix(uTint*1.3+.12,GOLD*1.2+.2,a01/max(uA.w,.01)*.8);c+=(rc*(l*.95+soft_*.20)*on+uTint*l*.10+vec3(1.,.95,.85)*(exp(-hd_*hd_*240.)*1.5+exp(-hd_*hd_*28.)*.35))*pl*whole;}
 // born: a few glints draw in and close
 float g_=bo*(1.-bo)*4.;if(g_>.01)for(int i=0;i<5;i++){float f=float(i),a=f*2.4+id*1.7+bo*2.2,rr=(1.-bo)*(1.1+.7*h1(vec2(f,id)));vec2 d=q-vec2(cos(a),sin(a))*rr;float x=dot(d,d);c+=mix(uTint,vec3(1.),.5)*(exp(-x*120.)*1.5+.10*exp(-x*14.)+.35*exp(-abs(d.x)*26.)*exp(-d.y*d.y*900.))*g_;}
 float rim_=1.-smoothstep(1.55,1.93,max(r,max(abs(q.x),abs(q.y))));return vec4(out_(c*rim_),al*rim_);}
// uA: how far this letter has gone, how far it has left, how strong, letter size. uB: seed
vec4 stone(vec2 p){float k=uA.x,ex=uA.y,sd=uB.x;vec2 cp=p*3.3+sd*5.,ip=floor(cp),id=vec2(0.);float d1=9.,d2=9.;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){vec2 g=ip+vec2(float(i),float(j)),q=vec2(h1(g),h1(g+7.7)),e=g+q-cp;float d=dot(e,e);if(d<d1){d2=d1;d1=d;id=q;}else if(d<d2)d2=d;}
 float bd=sqrt(d2)-sqrt(d1),th=.14+.52*(.55*id.x+.45*clamp(length(p)*.8,0.,1.)),x=k-th,m=smoothstep(0.,.09,x),front=exp(-x*x*520.)*step(.001,k);
 vec2 e=vec2(.05,0.);vec4 M=mask(p,0.),S=mask(p,2.6),W=mask(p,4.2);vec2 sl=vec2(mask(p+e,2.4).g-mask(p-e,2.4).g,mask(p+e.yx,2.4).g-mask(p-e.yx,2.4).g);
 float go=smoothstep(-.08,.10,ex*1.2-(.10+.9*id.y)),ink=M.r,gem=smoothstep(.32,.68,M.g),al=mix(ink,gem,m)*(1.-go);
 // 1: plain ink, then colour creeping round its edge
 float rim=clamp(4.*ink*(1.-ink)+S.r*(1.-S.r)*1.6,0.,1.),creep=smoothstep(.0,.16,k)*(1.-m);vec3 c=mix(vec3(.93,.88,.78),film(.5+.4*id.x,.92+.24*ns(p*1.4+uT*.12)),creep*.75)*1.1+rim*creep*film(.9,1.+.12*sin(uT*.4+p.x*2.))*.7;
 // 3 and 4: cut stone, and a rosette folded into it
 float ro=smoothstep(.58,.92,k),r=length(p),n_=sd>.5?8.:6.,a=atan(p.y,p.x)+uT*.035,sg=6.28318/n_;a=abs(mod(a,sg)-sg*.5);vec2 f=r*vec2(cos(a),sin(a));float pet=sin(f.x*15.-uT*.22)*cos(f.y*19.),rz=smoothstep(.0,.9,pet);
 vec2 nn=(id-.5)*mix(1.5,.7,ro)+sl*1.15+ro*.5*vec2(cos(f.x*9.),sin(f.y*11.));float nz=1./sqrt(1.+dot(nn,nn));
 vec3 b=vec3(back(nn*1.06+p*.3,.42,1.6).r,back(nn+p*.3,.42,1.6).g,back(nn*.94+p*.3,.42,1.6).b),fl=film(nz,.90+.20*id.y+.07*sin(uT*.21+id.x*6.)+.06*ro*pet);
 float li=pow(max(0.,dot(normalize(vec3(nn,1.)),normalize(vec3(-.55+.35*sin(uT*.17),.7,.75)))),7.);
 vec3 g=b*1.1+fl*(.42+1.5*li)+ULTRA*(.45*(1.-li))+uTint*.12;g+=GOLD*rz*ro*(.10+.55*li)+fl*rz*ro*.35;g*=.62+.38*smoothstep(.0,.10,bd);g+=vec3(1.,.96,.86)*pow(li,5.)*.85;
 // 5: the setting
 float se=smoothstep(.80,1.,k),line=4.*gem*(1.-gem);g+=line*mix(fl*1.4,GOLD*1.7,se)*(.75+.7*li);c=mix(c,g,m);
 float in_=max(ink,gem);c+=(film(.8,1.+.1*id.x)*1.2+.5)*front*.9;al=max(al,front*in_*.8*(1.-go));c*=al;
 c+=mix(ULTRA*1.3,uTint,.45)*W.g*(1.-al)*(.10*m+.34*se)*(1.-ex);
 // 6: it leaves as light
 float lv=exp(-pow((ex*1.2-(.10+.9*id.y))*9.,2.))*step(.001,ex);c+=(GOLD*.6+fl)*lv*gem*exp(-d1*22.)*1.8;
 return vec4(out_(c)*uA.z,al*uA.z);}
// the setting under a stone: a dark blue rosette with gold tracery, which opens petal by petal as the stone is finished
vec4 bezel(vec2 p){float k=smoothstep(.30,1.,uA.x),ex=1.-smoothstep(.0,.7,uA.y),n_=uB.x>.5?8.:6.,r=length(p),a=atan(p.y,p.x)+(uB.x-.5)*.5+uT*.02*(uB.x>.5?1.:-1.),sg=6.28318/n_,b=abs(mod(a,sg)-sg*.5);
 float open_=k*(.80+.14*sin(floor(a/sg)*2.4)*(1.-k)),R=open_*(.80+.13*cos(b*n_)),px=fwidth(r)+.004;float in_=smoothstep(R+.10,R-.16,r);vec2 f=r*vec2(cos(b),sin(b));
 float l1=abs(r-R*.94),l2=abs(length(f-vec2(R*.46,0.))-R*.40),l3=abs(length(f-vec2(R*.62,R*.30))-R*.30),g=exp(-l1*l1/(px*px*1.6))*.8+(exp(-l2*l2/(px*px*1.2))*.55+exp(-l3*l3/(px*px*1.2))*.35)*step(r,R);
 float li=.35+.65*pow(.5+.5*sin(a+uT*.23),3.);vec3 c=mix(ULTRA*.16,uTint*.05,.3)*in_+mix(GOLD,film(.7,1.+.12*sin(a*2.+uT*.2)),.45)*g*li*.85;float e=1.-smoothstep(.82,.99,max(abs(p.x),abs(p.y)));float al=in_*.80*k;return vec4(out_(c*k),al)*ex*e*uA.z;}
void main(){vec2 p=v;if(uMode==0){o=orb(p*1.95);return;}if(uMode==2){o=bezel(p);return;}o=stone(p)*(1.-smoothstep(.84,.99,max(abs(p.x),abs(p.y))));}`;
const V = HEAD + 'in vec2 p;out vec2 v;uniform vec2 uAsp,uC;uniform vec2 uR;void main(){v=p;gl_Position=vec4((uC+p*uR)/uAsp,0.,1.);}', P = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(P, h); } gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); let U = null, bad = false;
const quad = gl.createVertexArray(), qb = gl.createBuffer(); gl.bindVertexArray(quad); gl.bindBuffer(gl.ARRAY_BUFFER, qb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
/** red: quiet serif. green: his own letters. */
function sheet(list, cols, rows, one) { const c = document.createElement('canvas'); c.width = cols * CELL; c.height = rows * CELL; const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'lighter'; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
  list.forEach((ch, i) => { const X = (i % cols + .5) * CELL, Y = Math.floor(i / cols) * CELL + CELL * (one ? .5 : .66); for (const [f, col] of [['so-old', '#f00'], ['soWeave', '#0f0']]) { let s = CELL * (one ? .74 : f === 'soWeave' ? .58 : .62); x.font = s + 'px ' + (one ? 'so-sharp' : f) + ', Georgia, serif'; x.fillStyle = col; const m = x.measureText(ch), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight; if (w > CELL * .84) { s *= CELL * .84 / w; x.font = s + 'px ' + (one ? 'so-sharp' : f) + ', Georgia, serif'; } const q = x.measureText(ch); x.save(); x.beginPath(); x.rect(X - CELL / 2, Math.floor(i / cols) * CELL, CELL, CELL); x.clip(); x.fillText(ch, X + (one ? (q.actualBoundingBoxLeft - q.actualBoundingBoxRight) / 2 : 0), one ? Y + (q.actualBoundingBoxAscent - q.actualBoundingBoxDescent) / 2 : Y); x.restore(); } });
  const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return { t, cols, rows, x }; }
let nums = null, name = null, nameOf = -1; const ready = () => document.fonts.check('20px soWeave') && document.fonts.check('20px so-old') && document.fonts.check('20px so-sharp');
const soft = x => (x = Math.max(0, Math.min(1, x)), x * x * (3 - 2 * x)), hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
// ---- when each letter turns: it is caught from its neighbour, and each waits for a sound ----
const plans = []; function plan(i) { if (plans[i]) return plans[i]; const s = A[i].title, L = [...s], n = L.length, E = (window.EVENTS || [])[i] || {}, Fo = (window.FOLEY || [])[i], hits = []; for (const k of ['k', 's', 'h']) for (const h of E[k] || []) if (h[0] < 16) hits.push(h[0]); if (Fo) for (const h of Fo.hits || []) if (h[0] < 16) hits.push(h[0]); for (const l of ((window.SUNG || [])[i] || { lines: [] }).lines.slice(0, 5)) for (const w of l) if (w[1] < 16) hits.push(w[1]);
  const from = Math.floor(hash(i, 3) * n), far = Math.max(from, n - 1 - from, 1), few = A[i].few, first = 2.4, span = i ? 4.2 : 3.2, long = i ? few ? 6.5 : 4.6 : 3.8;
  const T = L.map((_, j) => { let t = first + span * Math.abs(j - from) / far + .35 * hash(i * 31 + j, 5); let b = t, g = .32; for (const h of hits) if (Math.abs(h - t) < g) { g = Math.abs(h - t); b = h; } return b; }); const out = i ? 12.4 : 9.7; return plans[i] = { L, T, long, out, gone: i ? 3.2 : 2.2, few }; }
o.until = i => { const p = plan(i); return p.out + p.gone + .4; };
o.draw = (w, h, ax, ay, t, pic, tab, reserve) => { const T = o.title, showing = T && T.t > .3 && T.t < o.until(T.song); if (bad || o.vis < .004 && !showing || !ready()) return; if (!U) { if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.error('orbs', gl.getAttachedShaders(P).map(h => gl.getShaderInfoLog(h)).join('\n')); bad = true; return; } U = {}; for (const k of ['uPic', 'uTab', 'uInk', 'uAsp', 'uC', 'uA', 'uB', 'uU', 'uTint', 'uT', 'uMode', 'uR']) U[k] = gl.getUniformLocation(P, k); }
  if (!nums) nums = sheet(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], 5, 2, true); if (showing && nameOf !== T.song) { if (name) gl.deleteTexture(name.t); name = sheet(plan(T.song).L, 8, 4, false); nameOf = T.song; }
  gl.useProgram(P); gl.bindVertexArray(quad); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pic); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, tab); gl.activeTexture(gl.TEXTURE2); gl.uniform1i(U.uPic, 0); gl.uniform1i(U.uTab, 1); gl.uniform1i(U.uInk, 2); gl.uniform2f(U.uAsp, ax, ay); gl.uniform1f(U.uT, t);
  if (showing) { const r = Math.min(h - 1, Math.ceil(reserve * h / innerHeight)), scale = (h - r) / h; gl.viewport(Math.floor(w * (1 - scale) / 2), r, Math.floor(w * scale), h - r); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, r, w, h - r); const p = plan(T.song), n = p.L.length, m = name.x; const cellOf = 1 / .62; let rows = [[0, n]]; const wide = f => { m.font = CELL * (f ? .58 : .62) + 'px ' + (f ? 'soWeave' : 'so-old') + ', Georgia, serif'; return p.L.map(c => (c === ' ' ? (f ? .34 : .30) : m.measureText(c).width / CELL / .62 + (f ? .045 : .02))); }, ws = p.ws || (p.ws = [wide(0), wide(1)]);
    if (ax < 1.3 && n > 11) { let b = 0; for (let j = 0; j < n; j++) if (p.L[j] === ' ' && Math.abs(j - n / 2) < Math.abs(b - n / 2)) b = j; if (b) rows = [[0, b], [b + 1, n]]; }
    const sum = (a, r) => { let s = 0; for (let j = r[0]; j < r[1]; j++) s += a[j]; return s; }, big = Math.max(...rows.map(r => Math.max(sum(ws[0], r), sum(ws[1], r)))), em = Math.min(.34, 1.66 * ax / big, ay * .32 / rows.length); gl.bindTexture(gl.TEXTURE_2D, name.t); gl.uniform1i(U.uMode, 1); gl.uniform3fv(U.uTint, o.tints[T.song] || [.5, .6, .9]);
    for (const ps of [2, 1]) { gl.uniform1i(U.uMode, ps); rows.forEach((r, ri) => { let x0 = -sum(ws[0], r) / 2, x1 = -sum(ws[1], r) / 2; for (let j = r[0]; j < r[1]; j++) { const k = Math.max(0, Math.min(1, (T.t - p.T[j]) / p.long)), kk = o.still ? soft((T.t - 4) / 3) : k, mv = soft(kk * 1.5 - .2), x = (x0 + ws[0][j] / 2) * (1 - mv) + (x1 + ws[1][j] / 2) * mv; x0 += ws[0][j]; x1 += ws[1][j]; if (p.L[j] === ' ') continue; const inn = soft((T.t - .5 - .07 * j) / 1.6), ex = soft((T.t - p.out - .5 * hash(j, T.song)) / (p.gone - .5)), R = em * cellOf / 2, lift = o.still ? 0 : .02 * Math.sin(t * .35 + j * 1.3) * mv;
        gl.uniform2f(U.uC, x * em, ((rows.length - 1) / 2 - ri) * em * 1.25 + ay * .66 + (lift - ex * .10 * hash(j, 9)) * em + (1 - inn) * -.05 * em); gl.uniform2f(U.uR, R, R); gl.uniform4f(U.uA, p.few ? kk * .86 : kk, ex, inn * (1 - soft((ex - .86) / .14)), em); gl.uniform4f(U.uB, hash(j, T.song + 1), 0, 0, 0); gl.uniform4f(U.uU, j % 8 / 8, Math.floor(j / 8) / 4, 1 / 8, 1 / 4); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }); } }
  gl.disable(gl.SCISSOR_TEST); gl.viewport(0, 0, w, h); if (o.vis > .004) { gl.bindTexture(gl.TEXTURE_2D, nums.t); gl.uniform1i(U.uMode, 0); const px = 2 / Math.min(innerWidth, innerHeight); o.rects.forEach((q, i) => { if (!q || !q[2]) return; const b = o.still ? o.vis : soft(o.vis * 1.75 - .75 * (Math.abs(i - 4.5) / 4.5) * .8 - .15 * hash(i, 2) + .0); if (b < .004) return; const R = q[2] * px, y = Math.sin(t * .3 + i * .9) * .05 * R * (o.still ? 0 : 1); gl.uniform2f(U.uC, (q[0] - innerWidth / 2) * px, (innerHeight / 2 - q[1]) * px + y); gl.uniform2f(U.uR, R * 1.95, R * 1.95); gl.uniform4f(U.uA, .15 + .85 * (o.heard[i] || 0), i === o.play ? 1 : 0, b, o.at); gl.uniform4f(U.uB, i + 1, R, 0, 0); gl.uniform3fv(U.uTint, o.tints[i] || [.5, .6, .9]); gl.uniform4f(U.uU, i % 5 / 5, Math.floor(i / 5) / 2, 1 / 5, 1 / 2); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }); }
  gl.bindVertexArray(null); };
return o; };
