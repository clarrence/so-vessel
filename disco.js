/* Light from an unseen mirror ball, drawn into the chamber before mirroring. */
window.Disco = function (gl) {
'use strict';
const head = '#version 300 es\nprecision highp float;\n';
const vs = head + `layout(location=0) in vec2 a;out vec2 v;
void main(){v=a;gl_Position=vec4(a,0.,1.);}`;
const fs = head + `in vec2 v;
out vec4 o;
uniform float uTime,uEnergy,uOpacity,uIntensity;
void main(){
 vec2 d=v-vec2(-1.42,1.38);vec3 c=vec3(0.);
 for(int i=0;i<8;i++){
  float n=float(i),angle=-1.05+n*.085+.055*sin(uTime*.09+n*1.7);
  vec2 dir=vec2(cos(angle),sin(angle));
  float along=dot(d,dir),across=abs(dot(d,vec2(-dir.y,dir.x)));
  float width=.008+.006*mod(n,3.);
  float beam=exp(-across*across/(width*width))*.22+
             exp(-across*across/(width*width*14.))*.045;
  beam*=smoothstep(0.,.35,along)*exp(-max(0.,along)*.32);
  vec3 tint=.78+.22*cos(n*1.4+vec3(0.,2.1,4.2));
  c+=tint*beam;
 }
 c*=uOpacity*uIntensity*(.65+.35*uEnergy);
 o=vec4(c,0.);
}`;
function shader(type, source) {
 const s = gl.createShader(type);
 gl.shaderSource(s, source); gl.compileShader(s);
 if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
  const message = gl.getShaderInfoLog(s); gl.deleteShader(s);
  throw new Error('disco shader: ' + message);
 }
 return s;
}
const v = shader(gl.VERTEX_SHADER, vs), f = shader(gl.FRAGMENT_SHADER, fs);
const program = gl.createProgram();
gl.attachShader(program, v); gl.attachShader(program, f); gl.linkProgram(program);
gl.deleteShader(v); gl.deleteShader(f);
if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
 const message = gl.getProgramInfoLog(program); gl.deleteProgram(program);
 throw new Error('disco program: ' + message);
}
const u = {};
for (const name of ['uTime', 'uEnergy', 'uOpacity', 'uIntensity'])
 u[name] = gl.getUniformLocation(program, name);
const vao = gl.createVertexArray(), buffer = gl.createBuffer();
gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindVertexArray(null);
const bounded = (x, fallback, low, high) =>
 Number.isFinite(x) ? Math.min(high, Math.max(low, x)) : fallback;
let heldEnergy = 0, hasEnergy = false;
return {
 draw({ time, energy, playing, still, opacity = 1, intensity = 1 }) {
  if (playing !== false || !hasEnergy) {
   heldEnergy = bounded(energy, 0, 0, 1); hasEnergy = true;
  }
  const amount = bounded(opacity, 1, 0, 1);
  if (!amount) return;
  gl.useProgram(program); gl.bindVertexArray(vao);
  gl.uniform1f(u.uTime, still ? 0 : bounded(time, 0, 0, 86400));
  gl.uniform1f(u.uEnergy, still ? 0 : heldEnergy); gl.uniform1f(u.uOpacity, amount);
  gl.uniform1f(u.uIntensity, bounded(intensity, 1, 0, 1));
  gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.disable(gl.BLEND); gl.bindVertexArray(null);
 },
 dispose() { gl.deleteBuffer(buffer); gl.deleteVertexArray(vao); gl.deleteProgram(program); }
};
};
