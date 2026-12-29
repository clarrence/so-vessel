/* pot.js: the pot-as-a-galaxy scene for "darkling".
   It renders in its own offscreen WebGL canvas (pot/splat-stage.js, scored across the whole song) and is painted
   into the kaleidoscope's cell as light, so the glass mirrors it like everything else in the chamber.
   so.js calls Pot.step(on, songSeconds, dt) every frame and passes Pot.state() to the glass; glass.js calls the painter. */
window.Pot = (() => {
  let cv = null, stage = null, opening = false, alpha = 0, want = false;
  const size = () => matchMedia('(pointer:coarse)').matches ? 576 : 832;
  function open() {
    if (cv || opening || !window.SplatStage) return; opening = true;
    const c = document.createElement('canvas'); c.width = c.height = size();
    window.SplatStage.mount(c, { base: 'pot/', size: [c.width, c.height], preserve: true, flight: 'score', copies: 1 })
      .then(s => { stage = s; cv = c; opening = false; if (!want) close(); }).catch(() => { opening = false; });
  }
  function close() { if (stage) { stage.destroy(); stage = null; } cv = null; alpha = 0; }
  return {
    step(on, time, dt) {
      want = on; if (on) { open(); if (stage) stage.seek(time); }
      alpha += ((on && stage ? 1 : 0) - alpha) * Math.min(1, (dt || .016) * 1.2);
      if (!on && alpha < .003 && stage) close();
    },
    state() { return cv && alpha > .001 ? { canvas: cv, alpha } : null; },
    // draws the scene into whichever framebuffer is bound, using the glass's own quad (corner positions at attribute 0)
    paint(gl) {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); return o; }, p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nlayout(location=0) in vec2 p; out vec2 v; void main(){ v = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }'));
      gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D uT; uniform float uA; in vec2 v; out vec4 o;\n' +
        'void main(){ vec3 c = texture(uT, vec2(v.x, 1. - v.y)).rgb; float l = max(c.r, max(c.g, c.b)); o = vec4(c * uA * 1.15, uA * smoothstep(.02, .35, l)); }')); // dark sky stays clear, light replaces
      gl.linkProgram(p); const uT = gl.getUniformLocation(p, 'uT'), uA = gl.getUniformLocation(p, 'uA'), tex = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex);
      for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
      return st => {
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, st.canvas);
        gl.useProgram(p); gl.uniform1i(uT, 0); gl.uniform1f(uA, st.alpha);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
      };
    }
  };
})();
