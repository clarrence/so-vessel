/* A small, iridescent octopus in the cell, cued by the existing sung-word timing. */
window.Octopus = (() => {
  const soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function state(song, t, calm) {
    if (song !== 3) return null;
    const lines = window.SUNG?.[song]?.lines || [];
    const word = lines.flat().find(q => /^octopus\b/i.test(q[0]));
    if (!word) return null;
    const age = t - word[1], alpha = soft((age + 1.5) / 1.5) * (1 - soft((age - 5) / 2));
    return alpha > .001 ? { alpha, time: calm ? 0 : age } : null;
  }
  function paint(gl, head) {
    const vertex = head + `in vec2 p;out vec2 v;uniform vec3 uAt,uCell;
void main(){v=p;gl_Position=vec4((uAt.xy+p*uAt.z-uCell.xy)/uCell.z,0.,1.);}`;
    const fragment = head + `in vec2 v;out vec4 o;uniform sampler2D uTab;uniform float uT,uA;
float seg(vec2 p,vec2 a,vec2 b){vec2 d=b-a;float k=clamp(dot(p-a,d)/dot(d,d),0.,1.);return length(p-a-d*k);}
void main(){
 vec2 p=v;float mantle=length((p-vec2(0.,.26))/vec2(.19,.28))-1.;
 float body=length((p-vec2(0.,.035))/vec2(.18,.15))-1.;
 float shape=min(mantle,body)*.16;
 for(int i=0;i<8;i++){
  float k=float(i),angle=3.14159265+(k+.5)*3.14159265/8.,wave=sin(uT*.8+k*1.7)*.055;
  vec2 root=vec2((k-3.5)*.032,-.04),tip=vec2(cos(angle)*.83,sin(angle)*.76-.02);
  vec2 a=root,b=mix(root,tip,.36)+vec2(wave,.10),c=mix(root,tip,.70)+vec2(-wave*1.6,.06);
  shape=min(shape,seg(p,a,b)-.027);shape=min(shape,seg(p,b,c)-.020);shape=min(shape,seg(p,c,tip)-.011);
 }
 float edge=1.-smoothstep(-.009,.009,shape);if(edge<.001)discard;
 vec3 F=max(textureLod(uTab,vec2(.35+.4*clamp(.5+p.x,0.,1.),.45+.22*p.y),0.).rgb,0.);
 F/=max(max(F.r,F.g),F.b)+.02;vec3 col=mix(vec3(.10,.20,.27),F,.70);
 float glint=exp(-length((p-vec2(-.07,.35))*vec2(8.,5.))*4.);
 float eyes=(1.-smoothstep(.012,.025,length(p-vec2(-.065,.16))))+(1.-smoothstep(.012,.025,length(p-vec2(.065,.16))));
 col=mix(col,vec3(.008,.015,.035),clamp(eyes,0.,1.));col+=glint*vec3(.8,.9,1.);
 float a=edge*uA*.82;o=vec4(col*a,a);
}`;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'p'); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('octopus: ' + gl.getProgramInfoLog(program) + gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n'));
    const u = {}; for (const k of ['uAt', 'uCell', 'uTab', 'uT', 'uA']) u[k] = gl.getUniformLocation(program, k);
    return (cell, tab, form) => {
      gl.useProgram(program); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tab); gl.uniform1i(u.uTab, 0);
      gl.uniform3f(u.uCell, cell.mid[0], cell.mid[1], cell.half);
      gl.uniform3f(u.uAt, (cell.tri[0] + cell.tri[4]) / 2, (cell.tri[1] + cell.tri[5]) / 2, cell.half * .25);
      gl.uniform1f(u.uT, form.time); gl.uniform1f(u.uA, form.alpha);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
    };
  }
  return { state, paint };
})();
