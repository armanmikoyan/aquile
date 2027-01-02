const vertex = `#version 300 es
void main() {
  gl_Position=vec4(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float t, scale, strength;
const vec3 A=vec3(0.,110.,255.)/255.;
const vec3 B=vec3(21.,255.,230.)/255.;
const vec3 C=vec3(163.,207.,255.)/255.;
out vec4 pixel;
void main(){
  vec2 v=(gl_FragCoord.xy-.5*size)/max(size.x,size.y);v.y=-v.y;
  float x=v.x,y=v.y,p=t*1.09;
  float a=-.32-.13*sin(p*.7);
  vec2 uv=v+vec2(.034*sin(6.*y+2.*x+p),.046*cos(5.*x+p*.83)+.025*sin(4.*y-3.*x-p));
  uv=mat2(cos(a),sin(a),-sin(a),cos(a))*uv;
  float w=y*9.4+2.85*sin(4.6*x+p)+.68*sin(9.*x-1.24*p+3.*y)-1.22*p;
  float l=.5+.5*cos(w);
  float phase=3.*x+5.*y+1.7*sin(.7*w)+p;
  vec2 grid=uv*scale*max(size.x,size.y);
  vec2 g=vec2(grid.x,grid.y/.866025);
  vec2 b=vec2(fract(g.x+.5)-.5,(fract(g.y*.5+.5)-.5)*1.73205);
  vec2 c=vec2(fract(g.x)-.5,(fract(g.y*.5)-.5)*1.73205);
  // Invert the local warp so each point stays circular on a bending row.
  mat2 J=mat2(dFdx(grid),dFdy(grid))/scale;
  vec2 delta=inverse(J)*(dot(b,b)<dot(c,c)?b:c);
  float dist=length(delta);
  float swell=.5+.5*cos(9.*x-5.*y-1.65*p+.52*sin(5.*y+p));
  float crest=exp(-6.*(1.-cos(w+.34)))*(.26+.74*swell);
  float echo=exp(-3.6*(1.-cos(w-1.27+.46*sin(5.*x-p))));
  float lift=.16+.74*pow(l,1.35)+.42*crest+.23*echo;
  float radius=.1+.084*lift+.018*crest;
  float edge=.65*scale;
  float core=1.-smoothstep(radius-edge,radius+edge,dist);
  float haze=exp(-dist*dist*12.);
  vec3 hue=mix(A,B,.12+.82*(.5+.5*sin(phase*.82+.4*sin(p*.63))));
  hue=mix(hue,vec3(.47,.96,1.),.48*crest);
  vec3 bed=strength*(A*(.126*l)+hue*(.135*l+.085*crest)+vec3(.054,.029,.17)*echo);
  vec3 color=bed+(.045+strength*lift)*(hue*(1.26*core+.33*haze)+C*(.15*l+.52*crest)*core);
  vec3 light=1.-exp(-color*2.02);
  pixel=vec4(light,max(light.r,max(light.g,light.b)));

}`;
export function mountTide(canvas: HTMLCanvasElement, intensity: () => number) {
  if (typeof WebGL2RenderingContext === "undefined") return;
  const gl = canvas.getContext("webgl2", { antialias: false });
  const program = gl?.createProgram();
  if (!gl || !program) return;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) {
      gl.deleteProgram(program);
      return;
    }
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return;
  }
  gl.useProgram(program);
  const size = gl.getUniformLocation(program, "size"),
    scale = gl.getUniformLocation(program, "scale"),
    time = gl.getUniformLocation(program, "t"),
    strength = gl.getUniformLocation(program, "strength");
  let frame = 0,
    previous = 0,
    clock = 0,
    power = intensity();
  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    const dt = Math.min(0.1, (now - previous) / 1000);
    if (dt < 0.015) return;
    previous = now;
    clock += dt * 0.86;
    power += (intensity() - power) * (1 - Math.exp(-5 * dt));
    gl.uniform1f(time, clock);
    gl.uniform1f(strength, power);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = Math.min(devicePixelRatio || 1, 2, 1600 / Math.max(w, h));
    canvas.width = Math.round(w * ratio);
    canvas.height = Math.round(h * ratio);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(scale, 1 / (Math.max(10, Math.max(w, h) / 52) * ratio * 0.8));
  });
  resize.observe(canvas);
  canvas.style.backgroundImage = "none";
  const visibility = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry?.isIntersecting) frame = requestAnimationFrame(draw);
  });
  visibility.observe(canvas);
  return () => {
    visibility.disconnect();
    canvas.style.removeProperty("background-image");
    gl.clear(gl.COLOR_BUFFER_BIT);
    resize.disconnect();
    cancelAnimationFrame(frame);
    gl.useProgram(null);
    gl.deleteProgram(program);
  };
}
