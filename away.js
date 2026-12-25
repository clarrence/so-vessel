/* away.js: taking the eye off the eyepiece (25 Dec 2026). Laurie's own sky, a captured EXR, lies outside the tube. Now and then the tube wall clears and it shows through;
   pinch the tube away (or press E) and the tube hangs small in that sky. Also the water of "like": a real ripple tank, 96 by 96, worked out from the wave equation. */
window.Away = function (gl, HEAD) {
'use strict';
const o = { away: 0, clear: 0, R: 3, pan: [0, 0], wet: 0, water: null }; let sky = null, asked = false;
o.want = () => { if (asked) return; asked = true; const im = new Image(); im.onload = () => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); sky = t; }; im.src = 'skies/away.jpg'; };
const F = HEAD + `in vec2 v;out vec4 o;uniform sampler2D uSky;uniform vec2 uAsp,uPan;uniform vec4 uW;
void main(){vec2 p=v*uAsp;float r=length(p),t=uW.w;vec3 d=normalize(vec3(p*.62,1.));float a=.74+uPan.y,c=cos(a),s=sin(a);d=vec3(d.x,d.y*c+d.z*s,d.z*c-d.y*s);
 vec2 uv=vec2(atan(d.x,d.z)/6.28318+.31+t*.0012+uPan.x,.5-asin(clamp(d.y,-1.,1.))/3.14159);vec3 k=texture(uSky,uv).rgb;k*=.92+.16*sin(t*.13);
 float R=uW.z,out_=smoothstep(R*1.09-.006,R*1.09+.006,r),in_=smoothstep(R-.006,R+.006,r),x=clamp((r-R)/(R*.09),0.,1.),up=.5+.5*dot(p/max(r,.01),vec2(-.55,.83));
 vec3 rim=mix(vec3(.05,.035,.03),vec3(.95,.72,.42),pow(sin(x*3.14159),2.)*(.12+.88*pow(up,3.)));rim=mix(rim,k*1.05,.55*uW.y);
 float see=uW.y*(1.-in_)*smoothstep(.45,1.35,r/min(R,1.15))*.62;
 float shade=1.-.45*exp(-max(0.,r-R*1.09)*9.);o=vec4(mix(k*see,mix(rim,k*shade,out_),in_),max(in_,see));}`;
const V = HEAD + 'in vec2 p;out vec2 v;void main(){v=p;gl_Position=vec4(p,0.,1.);}', P = gl.createProgram(); for (const [t, x] of [[gl.VERTEX_SHADER, V], [gl.FRAGMENT_SHADER, F]]) { const h = gl.createShader(t); gl.shaderSource(h, x); gl.compileShader(h); gl.attachShader(P, h); } gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P); let U = null;
o.draw = (ax, ay, t) => { if (!sky || o.away < .004 && o.clear < .004) return; if (!U) { if (!gl.getProgramParameter(P, gl.LINK_STATUS)) { console.error('away', gl.getAttachedShaders(P).map(h => gl.getShaderInfoLog(h)).join('\n')); sky = null; return; } U = {}; for (const k of ['uSky', 'uAsp', 'uPan', 'uW']) U[k] = gl.getUniformLocation(P, k); }
  gl.useProgram(P); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sky); gl.uniform1i(U.uSky, 0); gl.uniform2f(U.uAsp, ax, ay); gl.uniform2fv(U.uPan, o.pan); gl.uniform4f(U.uW, o.away, o.clear, o.R, t); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
// ---- the ripple tank ----
const N = 96; let h = new Float32Array(N * N), was = new Float32Array(N * N); const g = new Float32Array(N * N * 2);
/** x, y from 0 to 1 */
o.drop = (x, y, a, w = 2.4) => { const cx = x * N, cy = y * N, q = Math.ceil(w * 2.5); for (let j = Math.max(1, Math.floor(cy - q)); j < Math.min(N - 1, cy + q); j++) for (let i = Math.max(1, Math.floor(cx - q)); i < Math.min(N - 1, cx + q); i++) h[j * N + i] -= a * Math.exp(-((i - cx) ** 2 + (j - cy) ** 2) / (w * w)); };
o.step = on => { o.wet += ((on ? 1 : 0) - o.wet) * .012; if (o.wet < .004) { if (!on) o.wet = 0; if (!on) return; } for (let k = 0; k < 2; k++) { for (let j = 1; j < N - 1; j++) for (let i = 1, c = j * N + 1; i < N - 1; i++, c++) was[c] = (h[c] * 2 - was[c] + .20 * (h[c - 1] + h[c + 1] + h[c - N] + h[c + N] - 4 * h[c])) * .9925; const z = h; h = was; was = z; }
  for (let j = 1; j < N - 1; j++) for (let i = 1, c = j * N + 1; i < N - 1; i++, c++) { g[c * 2] = h[c + 1] - h[c - 1]; g[c * 2 + 1] = h[c + N] - h[c - N]; }
  gl.activeTexture(gl.TEXTURE0); if (!o.water) { o.water = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, o.water); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RG16F, N, N); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); } else gl.bindTexture(gl.TEXTURE_2D, o.water); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, N, N, gl.RG, gl.FLOAT, g); };
return o; };
