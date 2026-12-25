/* things.js: real things in the object chamber (25 Dec 2026). Now and then a kaleidoscope holds something from the world: a telly, a clock, a bulb.
   Twelve models, Poly Haven, CC0, each baked at 24 angles by tools/things.mjs into two pictures (eye/things/). Here they are lit again, by the same one lamp as the blades:
   dark until lamp, surface and eye agree; then a narrow light, and a hem of the song's own feather colour. Part of each is always lost in the oil.
   Between two baked angles each picture is slid towards the other by how near every point is, so it turns and does not cross-fade.
   One call draws up to 24. Nothing is loaded until want() is called. */
window.Things = function (gl, HEAD, COMMON, filmGLSL) {
'use strict';
const NF = 24, NM = 12, MAX = 24, NAMES = ['megaphone', 'telly', 'boombox', 'cassette', 'projector', 'bulb', 'clock', 'walkman', 'telly2', 'radio', 'spacecraft', 'camera'];
const VS = HEAD + `uniform vec4 uI[${MAX * 2}];uniform vec2 uMid;uniform float uHalf;out vec2 vQ,vP;flat out vec4 vA,vB;flat out vec3 vF;flat out mat3 vM0,vM1;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,s,0,-s,c);}mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0,-s,0,1,0,s,0,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0,-s,c,0,0,0,1);}
mat3 turn(float f){float a=f*6.2831853;return rx(.26+.16*sin(a+.6))*rz(.12*sin(a+2.1))*ry(a);}      // the same turntable as in tools/things.mjs: change one, change both
void main(){vA=uI[gl_InstanceID*2];vB=uI[gl_InstanceID*2+1];vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;if(vB.z<.004){gl_Position=vec4(2.,2.,0.,1.);return;}
 float x=fract(vB.x)*${NF}.,i=floor(x);vF=vec3(i,mod(i+1.,${NF}.),x-i);mat3 T=turn(x/${NF}.);vM0=turn(i/${NF}.)*transpose(T);vM1=turn((i+1.)/${NF}.)*transpose(T);
 vQ=k*1.24;float c=cos(vA.w),s=sin(vA.w);vP=vA.xy+mat2(c,s,-s,c)*vQ*vA.z;gl_Position=vec4((vP-uMid)/uHalf,0.,1.);}`;
const FS = HEAD + `in vec2 vQ,vP;flat in vec4 vA,vB;flat in vec3 vF;flat in mat3 vM0,vM1;out vec4 o;uniform sampler2D uA,uN,uTab;uniform vec3 uLamp;uniform float uT,uPx;
` + COMMON + filmGLSL + `
vec3 rich_(vec3 c,float k){float y=dot(c,vec3(.3,.55,.15));c=max(vec3(0.),mix(vec3(y),c,k));c.g+=.26*max(0.,c.b-c.g);c.r+=.05*max(0.,c.b-c.r);return c;}
vec2 at(vec2 s,float col){s=clamp(s,-.985,.985);return vec2((col+s.x*.5+.5)/${NF}.,(vB.y+.5-s.y*.5)/${NM}.);}
// when a thing is drawn larger than it was baked: four soft fetches in place of one, so its edges stay round
vec4 cub(sampler2D T,vec2 u){vec2 S=vec2(textureSize(T,0)),p=u*S-.5,i=floor(p),f=p-i,g=1.-f,w0=g*g*g/6.,w1=2./3.-.5*f*f*(2.-f),w3=f*f*f/6.,w2=1.-w0-w1-w3,a=w0+w1,b=w2+w3,x=(i-.5+w1/a)/S,y=(i+1.5+w3/b)/S;return(textureLod(T,x,0.)*a.x+textureLod(T,vec2(y.x,x.y),0.)*b.x)*a.y+(textureLod(T,vec2(x.x,y.y),0.)*a.x+textureLod(T,y,0.)*b.x)*b.y;}
// one baked angle, slid to where this angle needs it. M turns the present view into the baked one; the eye is 5 away
void look(vec2 q,float col,mat3 M,float lod,out vec4 c,out vec4 n){vec2 s=q;float Z=textureLod(uN,at(q,col),lod+1.6).b*3.-1.5;for(int i=0;i<(lod>.01?2:3);i++){vec3 p=M*vec3(q*(1.-Z*.2),Z);s=p.xy/(1.-p.z*.2);float z=textureLod(uN,at(s,col),lod+1.2).b*3.-1.5;Z=mix(Z,dot(M[2],vec3(s*(1.-z*.2),z)),.8);}
 vec2 e=smoothstep(vec2(1.02),vec2(.97),abs(s));vec2 u=at(s,col);vec4 m;if(lod<=0.){c=cub(uA,u);m=cub(uN,u);}else{c=textureLod(uA,u,lod);m=textureLod(uN,u,lod);}c*=e.x*e.y;vec2 xy=(m.rg*255.-128.)/127.;n=vec4(transpose(M)*vec3(xy,sqrt(max(.0004,1.-dot(xy,xy)))),m.a);}
// both neighbours, weighed by how close each is. r is the width of a soft focus: the two neighbours take different places on its circle
void both(vec2 q,float r,float lod,out vec4 c,out vec4 n){vec4 c0,c1,n0,n1;if(r<=0.){look(q,vF.x,vM0,lod,c0,n0);look(q,vF.y,vM1,lod,c1,n1);}
 else{vec4 a,b,e,f;vec2 d=vec2(.82,.57)*r,g=vec2(-d.y,d.x);look(q+d,vF.x,vM0,lod,a,e);look(q-d,vF.x,vM0,lod,b,f);c0=(a+b)*.5;n0=(e+f)*.5;look(q+g,vF.y,vM1,lod,a,e);look(q-g,vF.y,vM1,lod,b,f);c1=(a+b)*.5;n1=(e+f)*.5;}
 float a=(1.-vF.z)*(c0.a+.002),b=vF.z*(c1.a+.002);c=mix(c0,c1,vF.z);n=(n0*a+n1*b)/(a+b);}
void main(){float soft=clamp(vB.w,0.,1.),tpp=uPx*float(textureSize(uA,0).x)*${(.5 / NF).toFixed(6)}/vA.z,lod=max(0.,log2(tpp))+soft*3.;vec2 q=vQ;vec4 c,n;
 // what lies round it is a little darker: it is in the oil, not on the picture
 float sh=0.;for(int i=0;i<3;i++){float a=float(i)*2.094+.5;sh+=textureLod(uA,at(q*.94+vec2(cos(a),sin(a))*.05,vF.z<.5?vF.x:vF.y),3.6).a/3.;}vec2 fe=smoothstep(vec2(1.24),vec2(.9),abs(q));sh*=fe.x*fe.y;
 if(sh<.004)discard;
 both(q,soft<.06?0.:soft*.085,lod,c,n);
 float w=mix(.16,.5,soft),A=smoothstep(.5-w,.5+w,c.a);vec3 al=c.rgb/max(c.a,.02);al*=al;
 float cs=cos(vA.w),sn=sin(vA.w),m=n.w,gls=smoothstep(.84,.96,m),met=smoothstep(.50,.58,m)*(1.-gls),sm=m<.53?m*2.:clamp((m-.56)/.24,0.,1.);sm=mix(sm,1.,gls);
 // nothing is quite flat: a slow swell in every panel, as old plastic and pressed tin have
 vec2 e1=vec2(ns(q*2.1+vB.y*5.),ns(q*2.1+vB.y*5.+31.))-.5,e2=vec2(ns(q*7.+3.),ns(q*7.+47.))-.5;n.xy+=(e1*.20+e2*.07)*(1.-.93*gls);
 vec3 N=normalize(vec3(cs*n.x-sn*n.y,sn*n.x+cs*n.y,n.z));vec2 d=mat2(cs,sn,-sn,cs)*q;
 // the lamp is near: it falls across a thing and never fills a whole side of it
 vec3 L=normalize(vec3(uLamp.xy*.95-d*.62,1.)),H=normalize(L+normalize(vec3(-d*.20,1.)));float P=uLamp.z,nz=clamp(N.z,0.,1.),ch=max(0.,dot(N,H)),up=dot(N.xy,uLamp.xy);
 // the oil has clear places and cloudy ones, and they drift: some of the thing is always missing
 float veil=smoothstep(.30,.62,fbm(vP*1.15+vec2(uT*.031,-uT*.023)+vA.xy*.7));
 float wear=ns(q*31.+vB.y*7.)*.6+ns(q*83.)*.4,th=1.+.10*(ns(q*1.9+vec2(uT*.02,0.))-.5)+.05*(1.-nz);
 vec3 F=rich_(film(mix(nz,ch,.5),th),1.35),R=rich_(film(clamp(.25+.6*max(0.,up),0.,1.),th+.03),1.5);
 float lobe=exp((ch-1.)/mix(.050,.009,sm)),wide=exp((ch-1.)/.075);
 vec3 I=al*(1.-.85*met)*(.006+P*.32*wide*(.6+.8*wear));                                    // its own colour, only where the lamp nearly agrees
 I+=mix(F,F*.4+al*1.3,met*.6)*P*lobe*mix(.12,1.1,sm)*mix(.40,1.40,wear);                    // the narrow light
 float rim=pow(1.-nz,2.6);I+=R*rim*P*(.02+.70*pow(max(0.,up),3.))*(.35+.65*wide);           // the hem: feather colour on the side that faces the lamp
 // a hair of light along every edge that looks at the lamp, as the blades have: on the outline, and on the ridges inside it
 vec2 g=vec2(dFdx(c.a),dFdy(c.a));float ga=length(g);g=ga>1e-5?-g/ga:vec2(0.);float fc=max(0.,dot(g,uLamp.xy));vec4 far=textureLod(uN,at(q,vF.z<.5?vF.x:vF.y),lod+2.);vec2 rd=n.xy-(far.rg*255.-128.)/127.;rd=vec2(cs*rd.x-sn*rd.y,sn*rd.x+cs*rd.y);
 float hair=(1.-smoothstep(.52,.86,c.a))*(1.-smoothstep(1.1,1.7,ga/max(tpp,.05)))*fc*fc*fc*1.3+.55*smoothstep(.12,.55,dot(rd,uLamp.xy))*(1.-gls);I+=mix(vec3(1.),F*1.6,.6)*hair*P*.42*(1.-.8*soft)*(.25+.75*wear);
 // glass: a last glow left in it, deepest in the middle, a coat of colour, and one hard glint
 vec2 hd=N.xy-H.xy,lt=vec2(uLamp.y,-uLamp.x),ld=vec2(dot(hd,lt),dot(hd,uLamp.xy)+.9*dot(hd,lt)*dot(hd,lt));float glint=exp(-ld.x*ld.x*30.-ld.y*ld.y*1300.);      // a long thin light, as a window leaves on a curved screen: round dots in pairs turn into eyes
 float warm=smoothstep(.0,.35,al.r-al.b),swell=.10+.90*pow(.5+.5*sin(uT*.21+vA.x*4.+vA.y*7.),2.);vec3 G=al*mix(vec3(1.),al,.6)*mix(.10,.012+.52*swell*pow(clamp(nz-dot(d,d)*.25,0.,1.),9.),warm)+F*wide*P*mix(.075,.05,warm)+vec3(1.,.97,.92)*glint*P*.45+R*rim*P*.5;I=mix(I,G,gls);
 I*=mix(.20,1.25,veil);float al_=min(1.,vB.z),a=A*mix(.55,.97,veil)*al_,s=.55*sh*al_*mix(.5,1.,veil);
 o=vec4(sqrt(clamp(I,0.,24.))*A*al_*sqrt(al_),a+(1.-a)*s);if(o.r!=o.r||o.g!=o.g||o.b!=o.b)o=vec4(0.);}`;
// the two pictures arrive as four grey planes and one colour picture; this packs the planes together once: lean across, lean up, how near, how shiny
const PV = HEAD + 'void main(){vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(k*2.-1.,0.,1.);}', PF = HEAD + `uniform sampler2D uG;out vec4 o;void main(){ivec2 p=ivec2(gl_FragCoord.xy);int W=textureSize(uG,0).x,H=textureSize(uG,0).y*2/5;vec2 h=(vec2(p)+.5)*.5;h.x=clamp(h.x,.5,float(W/2)-.5);h.y=clamp(h.y,.5,float(H/2)-.5);vec2 S=vec2(textureSize(uG,0));o=vec4(texelFetch(uG,p,0).r,texelFetch(uG,p+ivec2(0,H),0).r,textureLod(uG,(h+vec2(0.,float(H*2)))/S,0.).r,textureLod(uG,(h+vec2(float(W/2),float(H*2)))/S,0.).r);}`;
const make = (v, f) => { const p = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const s = gl.createShader(t); gl.shaderSource(s, x); gl.compileShader(s); gl.attachShader(p, s); } gl.linkProgram(p); return p; };
const ready = p => { if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('things: ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join('\n')); return new Proxy({}, { get: (o, k) => k in o ? o[k] : (o[k] = gl.getUniformLocation(p, k)) }); };
const o = { ready: false, NAMES, MAX, error: null }; let prog = null, U = null, tA = null, tN = null, vao = null, asked = false;
const tex = (min) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
const wait = () => new Promise(r => setTimeout(r, 30));
/** Call some seconds before the first thing is due. Costs nothing if called again. */
o.want = async () => { if (asked) return; asked = true; try {
  const kept = window.THINGS_KEPT = window.THINGS_KEPT || {}; await Promise.all(['a', 'n'].map(async k => { if (!kept[k]) { const r = await fetch('things/' + k + '.webp'); if (!r.ok) throw new Error('things/' + k + '.webp ' + r.status); kept[k] = await r.blob(); } }));      // kept as they came, about 0.8 MB, so a lost graphics chip needs no second download
  prog = make(VS, FS); const pack = make(PV, PF), open = async (b, p) => { try { return await createImageBitmap(b, { premultiplyAlpha: p, colorSpaceConversion: 'none' }); } catch { return createImageBitmap(b); } };
  // one row of things at a time, with a rest between, so that the picture on the screen never waits long
  const strips = async (im, fmt, inner, w, h, levels, min) => { const t = tex(min); gl.texStorage2D(gl.TEXTURE_2D, levels, inner, w, h); const st = Math.ceil(h / 9); for (let y = 0; y < h; y += st) { const c = await createImageBitmap(im, 0, y, w, Math.min(st, h - y), { premultiplyAlpha: fmt === gl.RGBA ? 'premultiply' : 'none', colorSpaceConversion: 'none' }); if (gl.isContextLost()) return null; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, fmt === gl.RGBA); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, y, fmt, gl.UNSIGNED_BYTE, c); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); c.close(); await wait(); } return t; };
  let im = await open(kept.a, 'premultiply'); const W = im.width, H = im.height, a = await strips(im, gl.RGBA, gl.RGBA8, W, H, 6, gl.LINEAR_MIPMAP_LINEAR); im.close(); if (!a) return; gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, a); gl.generateMipmap(gl.TEXTURE_2D); await wait();
  im = await open(kept.n, 'none'); const g = await strips(im, gl.RED, gl.R8, W, im.height, 1, gl.LINEAR); im.close(); if (!g) return;
  const n = tex(gl.LINEAR_MIPMAP_LINEAR); gl.texStorage2D(gl.TEXTURE_2D, 6, gl.RGBA8, W, H); const f = gl.createFramebuffer(), was = gl.getParameter(gl.FRAMEBUFFER_BINDING), V = gl.getParameter(gl.VIEWPORT), bl = gl.isEnabled(gl.BLEND); vao = gl.createVertexArray(); const wv = gl.getParameter(gl.VERTEX_ARRAY_BINDING), u = ready(pack); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, n, 0); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.useProgram(pack); gl.bindTexture(gl.TEXTURE_2D, g); gl.uniform1i(u.uG, 0); gl.bindVertexArray(vao); gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindVertexArray(wv); gl.bindFramebuffer(gl.FRAMEBUFFER, was); gl.viewport(...V); if (bl) gl.enable(gl.BLEND); gl.bindTexture(gl.TEXTURE_2D, n); gl.generateMipmap(gl.TEXTURE_2D); gl.deleteTexture(g); gl.deleteFramebuffer(f); gl.deleteProgram(pack); { const x = gl.getExtension('KHR_parallel_shader_compile'); if (x) for (let i = 0; i < 400 && !gl.getProgramParameter(prog, x.COMPLETION_STATUS_KHR); i++) await wait(); } await wait(); U = ready(prog); tA = a; tN = n; o.ready = true;
} catch (e) { o.error = e.message; console.warn('things', e.message); setTimeout(() => { if (!o.ready) asked = false; }, 20000); } };      // want() may be called on every frame: if a picture is missing it tries again after 20 s, not 60 times a second
/** Gives the pictures' memory on the graphics chip back (about 50 MB). want() brings them again without a download. */
o.rest = () => { if (!o.ready) return; o.ready = asked = false; for (const t of [tA, tN]) gl.deleteTexture(t); gl.deleteProgram(prog); };
o.lost = () => { o.ready = asked = false; o.want(); };
const buf = new Float32Array(MAX * 8);
/** s: { mid, half, lamp: [x, y, power], t, px (one dot of the target, in cell units), tab, items: up to 24 of x, y, size, turn, angle 0 to 1, which, alpha, blur }. Draws into the framebuffer that is bound; leaves blending off, no vertex array bound. */
o.draw = s => { if (!o.ready || !s.items) return 0; const n = Math.min(MAX, Math.floor(s.items.length / 8)); let k = 0; for (let i = 0; i < n; i++) if (s.items[i * 8 + 6] > .004) { for (let j = 0; j < 8; j++) buf[k * 8 + j] = s.items[i * 8 + j]; k++; } if (!k) return 0;
  gl.useProgram(prog); gl.bindVertexArray(vao); [[tA, U.uA], [tN, U.uN], [s.tab, U.uTab]].forEach(([t, u], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); gl.uniform1i(u, i); });
  gl.uniform4fv(U.uI, buf); gl.uniform2f(U.uMid, s.mid[0], s.mid[1]); gl.uniform1f(U.uHalf, s.half); gl.uniform1f(U.uPx, s.px); gl.uniform1f(U.uT, s.t); gl.uniform3f(U.uLamp, s.lamp[0], s.lamp[1], s.lamp[2]);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, k); gl.disable(gl.BLEND); gl.bindVertexArray(null); return k; };
return o; };
// ---- where they lie: worked out from the time alone, so any second can be opened and looks as it does when played to. No graphics here: scene.js may call these ----
(() => { const T = window.Things, NF_ = 6.2831853, rnd = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }, ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * x * (x * (x * 6 - 15) + 10); };
  // how far each may turn from its best side before it is only a box: tellies, clocks and tape players have dull backs
  const GOOD = T.GOOD = [.5, .17, .17, .15, .5, .5, .14, .16, .17, .5, .15, .18], FAST = i => .5 + .5 * rnd(i, 71); const angle = (w, t, k, s) => GOOD[w] > .4 ? (rnd(k, s) + t * .012 * (rnd(k, s + 1) < .5 ? 1 : -1)) % 1 : GOOD[w] * Math.sin(t * .10 * FAST(k) + rnd(k, s) * NF_);
  /** One thing, half behind a mirror, for a moment. tri: scene's st.tri. t: song time. t0, long: when it comes and for how long (12 to 20 s is right). It arrives out of focus, is clear for a breath, and goes. Returns 8 numbers, or null when it is not there. */
  T.one = (tri, t, t0, long, which, seed = 1) => { const x = (t - t0) / long; if (x <= 0 || x >= 1) return null; const a = ease(x / .34) * ease((1 - x) / .34), side = rnd(seed, 3) < .5 ? 4 : 8, ex = tri[side] - tri[0], ey = tri[side + 1] - tri[1], l = Math.hypot(ex, ey), D = Math.min(tri[3], 2.6), size = .62 + .16 * rnd(seed, 5), s = D * (.58 + .16 * rnd(seed, 7)) + .10 * (x - .5), n = side === 4 ? 1 : -1, off = size * (which === 6 ? .02 + .10 * x : .22 + .20 * x), cx = (tri[4] + tri[8]) / 2 - tri[0], cy = (tri[5] + tri[9]) / 2 - tri[1]; let nx = -ey / l, ny = ex / l; if (nx * cx + ny * cy < 0) { nx = -nx; ny = -ny; }
    return new Float32Array([tri[0] + ex / l * s + nx * off, tri[1] + ey / l * s + ny * off, size, (rnd(seed, 9) - .5) * 1.8 + (x - .5) * .5 * n, angle(which, t, seed, 11), which, .92 * a, .70 * (1 - ease(Math.min(x, 1 - x) / .42))]); };
  /** Everything, everywhere. a: 0 none, 1 all of them (use the scene's own peak). They come one after another as a grows, far ones first, and go the same way. n: up to 24. */
  const out = new Float32Array(24 * 8); T.many = (tri, t, seed, a, n = 18) => { if (a < .01) return null; n = Math.min(24, n); const P = []; for (let i = 0; i < n; i++) { let u = ((i + 1) * .7549 + rnd(i, seed) * .12) % 1, v = ((i + 1) * .5698 + rnd(i, seed + 1) * .12) % 1; if (u + v > 1) { u = 1 - u; v = 1 - v; } const x = tri[0] + (tri[4] - tri[0]) * u + (tri[8] - tri[0]) * v, y = tri[1] + (tri[5] - tri[1]) * u + (tri[9] - tri[1]) * v; P.push({ x, y, e: Math.min(u, v, 1 - u - v), w: (i * 5 + Math.floor(rnd(seed, 2) * 12)) % 12 }); }
    // a clock by a mirror makes a pair of eyes: it takes the place furthest from all three
    { let k = 0, best = 0; P.forEach((p, i) => { if (p.e > P[best].e) best = i; if (p.w === 6 && i < 12) k = i; }); if (P[k].w === 6) { const w = P[best].w; P[best].w = 6; P[k].w = w; } } out.fill(0);
    P.forEach((p, i) => { const far = 1 - i / n, z = rnd(i, seed + 4), q = i * 8, al = ease((a * 1.7 - .7 * i / n)); out[q] = p.x + .10 * Math.sin(t * .13 + i * 2.1); out[q + 1] = p.y + .10 * Math.sin(t * .11 + i * 1.3 + 1); out[q + 2] = (p.w === 5 ? .30 : .36) + .34 * far * far + .16 * z; out[q + 3] = (z - .5) * 2.2 + t * .035 * (i % 2 ? 1 : -1); out[q + 4] = angle(p.w, t, i, seed + 6); out[q + 5] = p.w; out[q + 6] = al * (.72 + .28 * (1 - far)); out[q + 7] = .55 * far * far + .5 * (1 - al); }); return out; }; })();
