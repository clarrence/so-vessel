/* The first eye's later lives. Times are compositional choices, not sound labels. */
window.Metamorph = (() => {
  const soft = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const pulse = (t, a, b, fade) => soft((t - a) / fade) * (1 - soft((t - b) / fade));
  const appearance = (t, horns) => horns.reduce((m, h) => Math.max(m, pulse(t, h - .55, h + 1.5, .4)), 0);
  function squeeze(t, horns, calm) {
    if (calm) return 0;
    return horns.reduce((m, h) => {
      const q = (t - h) / .55;
      return q > 0 && q < 1 ? Math.max(m, Math.sin(Math.PI * q) * Math.exp(-1.3 * q)) : m;
    }, 0);
  }
  function state(t, ice, horns, calm) {
    const nose = (1 - ice) * appearance(t, horns);
    const iceSquish = squeeze(t, horns, calm);
    const squish = iceSquish * nose;
    let a = pulse(t, 68, 153, 4);
    if (calm) {
      a *= soft(Math.abs(t - 79) / 4) * soft(Math.abs(t - 114.5) / 4);
      return { alpha: Math.max(nose, a), nose, squish, iceSquish, sun: t >= 79 && t < 114.5 ? 1 : 0, bird: t >= 114.5 ? 1 : 0 };
    }
    return { alpha: Math.max(nose, a), nose, squish, iceSquish, sun: soft((t - 75) / 8) * (1 - soft((t - 110) / 9)), bird: soft((t - 110) / 9) };
  }
  function paint(gl, head, vertex) {
    const fragment = head + `in vec2 v;out vec4 o;
uniform vec3 uCell,uSkyTop,uSkyLow,uGlow;uniform vec4 uForm;uniform float uSquish;
float ell(vec3 p,vec3 r){return (length(p/r)-1.)*min(r.x,min(r.y,r.z));}
float field(vec3 p){
 float sphere=ell(p,vec3(.29*(1.+.3*uSquish),.29*(1.-.5*uSquish),.29));
 float body=ell(p-vec3(-.03,0.,0.),vec3(.29,.18,.17));
 float head=length(p-vec3(.22,.09,.0))-.105;
 float beak=ell(p-vec3(.34,.075,0.),vec3(.11,.025,.025));
 float wing=ell(p-vec3(-.03,.15,0.),vec3(.23,.18,.065));
 float tail=ell(p-vec3(-.30,-.04,0.),vec3(.18,.065,.045));
 float bird=min(min(min(body,head),beak),min(wing,tail));
 return mix(sphere,bird,uForm.z);
}
vec3 normal(vec3 p){vec2 e=vec2(.002,0);return normalize(vec3(field(p+e.xyy)-field(p-e.xyy),field(p+e.yxy)-field(p-e.yxy),field(p+e.yyx)-field(p-e.yyx)));}
void main(){
 vec2 p=v*uCell.z+uCell.xy;vec3 ro=vec3(p,1.8),rd=vec3(0,0,-1),q;
 float d=0.,t=1.;for(int i=0;i<60;i++){q=ro+rd*t;d=field(q);if(d<.001||t>2.5)break;t+=max(.003,d*.8);}
 float sun=uForm.y, bird=uForm.z, nose=uForm.w;
 float r=length(p),angle=atan(p.y,p.x);
 float rays=sun*exp(-abs(r-.33)*15.)*pow(max(0.,cos(angle*8.)),12.)*.18;
 vec3 c=vec3(.95,.60,.21)*rays;float a=rays;
 if(d<.001&&t<2.5){
  vec3 n=normal(q),L=normalize(vec3(-.5,.65,.7)),R=reflect(rd,n);
  vec3 sky=mix(uSkyLow,uSkyTop,clamp(.5+.5*R.y,0.,1.));
  float light=.25+.75*max(0.,dot(n,L)),rim=pow(1.-max(0.,n.z),3.);
  vec3 iris=mix(vec3(.12,.05,.09),vec3(.85,.48,.20),smoothstep(.07,.20,length(q.xy)));
  iris*=.7+.3*cos(atan(q.y,q.x)*27.);iris=mix(iris,vec3(.025,.025,.045),1.-smoothstep(.07,.085,length(q.xy)));
  vec3 gold=vec3(1.,.51,.13)*(1.1+.35*light);
  vec3 plumage=mix(vec3(.12,.24,.25),vec3(.48,.16,.28),smoothstep(-.2,.3,q.x+q.y));
  vec3 base=mix(iris,gold,sun);base=mix(base,plumage,bird);vec3 rubber=vec3(.85,.025,.025);vec3 sheen=.5+.5*cos(vec3(0.,2.1,4.2)+8.*(1.-n.z)+uSquish*3.);rubber*=1.+.35*uSquish*sheen;base=mix(base,rubber,nose);
  c+=base*light+sky*(.18+.65*rim)+uGlow*pow(max(0.,dot(R,L)),32.)*.8;
  a=1.;
 }
 a=clamp(a*uForm.x,0.,1.);o=vec4(c*a,a);
}`;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('metamorph: ' + gl.getProgramInfoLog(program) + gl.getAttachedShaders(program).map(s => gl.getShaderInfoLog(s)).join('\n'));
    const u = {}; for (const k of ['uCell', 'uForm', 'uSquish', 'uSkyTop', 'uSkyLow', 'uGlow']) u[k] = gl.getUniformLocation(program, k);
    return (hour, cell, form) => {
      gl.useProgram(program);
      gl.uniform3fv(u.uSkyTop, hour.topC); gl.uniform3fv(u.uSkyLow, hour.lowC); gl.uniform3fv(u.uGlow, hour.glowC);
      gl.uniform3f(u.uCell, cell.mid[0], cell.mid[1], cell.half);
      gl.uniform4f(u.uForm, form.alpha, form.sun, form.bird, form.nose);
      gl.uniform1f(u.uSquish, form.squish);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.disable(gl.BLEND);
    };
  }
  return { state, paint, squeeze, appearance };
})();
