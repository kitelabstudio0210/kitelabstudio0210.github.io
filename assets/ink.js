/* Colour in the dark: four colours of light carried by a small fluid simulation behind the page.
   Elements marked data-shade keep the colour dim behind them so their text stays readable.
   Pages and games add colour with a "klg-ink" event: { x, y } in viewport pixels, hue 0 red, 1 yellow, 2 green, 3 blue. */
(function () {
  'use strict';
  const doc = document.documentElement;
  const cv = document.createElement('canvas'); cv.id = 'ink'; cv.setAttribute('aria-hidden', 'true');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl || !gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) { doc.classList.add('still'); return; }
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.body.prepend(cv);

  const VERT = `#version 300 es
in vec2 p;out vec2 u;void main(){u=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
  const HEAD = `#version 300 es
precision highp float;precision highp sampler2D;in vec2 u;out vec4 o;
uniform sampler2D A,B;uniform vec2 e,q,shift;uniform float k,z,r;uniform vec4 w;uniform vec4 box[9];uniform float dim[9];
`;
  const AROUND = 'vec4 L=texture(A,u-vec2(e.x,0)),R=texture(A,u+vec2(e.x,0)),D=texture(A,u-vec2(0,e.y)),U=texture(A,u+vec2(0,e.y));';
  let ok = true;
  function program(body) {
    const P = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, HEAD + body]].forEach(([t, src]) => {
      const s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { ok = false; console.error(gl.getShaderInfoLog(s)); }
      gl.attachShader(P, s);
    });
    gl.bindAttribLocation(P, 0, 'p'); gl.linkProgram(P);
    const at = {}; return { P, u: n => n in at ? at[n] : (at[n] = gl.getUniformLocation(P, n)) };
  }
  const advect = program('void main(){vec2 c=u-k*texture(B,u).xy*vec2(1./r,1.)+shift;o=(c.y<-.02||c.y>1.02)?vec4(0):texture(A,c)*z;}');
  const splat = program('void main(){vec2 v=u-q;v.x*=r;o=texture(A,u)+w*exp(-dot(v,v)/k);}');
  const curl = program('void main(){' + AROUND + 'o=vec4(R.y-L.y-U.x+D.x,0,0,1);}');
  const swirl = program('void main(){' + AROUND + 'float C=texture(A,u).x;vec2 f=vec2(abs(U.x)-abs(D.x),abs(L.x)-abs(R.x));f/=length(f)+.0001;f*=k*C;o=vec4(texture(B,u).xy+clamp(f,-3.,3.)*.016,0,1);}');
  const diverge = program('void main(){' + AROUND + 'o=vec4(.5*(R.x-L.x+U.y-D.y),0,0,1);}');
  const press = program('void main(){' + AROUND + 'o=vec4((L.x+R.x+U.x+D.x-texture(B,u).x)*.25,0,0,1);}');
  const project = program('void main(){' + AROUND + 'o=vec4(texture(B,u).xy-.5*vec2(R.x-L.x,U.x-D.x),0,1);}');
  const show = program(`void main(){
 // Thin colour falls away to black instead of turning muddy.
 vec4 a=texture(A,u);a*=smoothstep(.02,.34,a);vec4 l=texture(A,u-e*1.5),h=texture(A,u+e*1.5);float s=dot(l-h,vec4(1));
 float sum=dot(a,vec4(1)),top=max(max(a.x,a.y),max(a.z,a.w));a*=mix(vec4(1),a/(top+.001)*min(1.,1.6/(sum+.001)),smoothstep(.9,2.,sum));
 vec3 t=a.x*vec3(1.5,.07,.24)+a.y*vec3(2.,.82,.03)+a.z*vec3(.02,.85,.42)+a.w*vec3(.07,.24,1.7);
 vec3 c=min((1.-exp(-t*2.1))*.9*(1.+clamp(s*1.1,-.5,.6)),vec3(.95));
 float g=1.;for(int i=0;i<9;i++){vec2 d=abs(u-box[i].xy)-box[i].zw;d.x*=r;float m=length(max(d,0.));g=min(g,mix(dim[i],1.,smoothstep(0.,.17,m)));}
 float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 o=vec4(c*g+vec3(.027,.027,.045)+(n-.5)*.014,1);}`);
  if (!ok) { cv.remove(); doc.classList.add('still'); return; }

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  function target(w, h) {
    const t = gl.createTexture(), f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null);
    [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER].forEach(n => gl.texParameteri(gl.TEXTURE_2D, n, gl.LINEAR));
    [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(n => gl.texParameteri(gl.TEXTURE_2D, n, gl.CLAMP_TO_EDGE));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    return { t, f, w, h };
  }
  const pair = (w, h) => ({ a: target(w, h), b: target(w, h), swap() { const t = this.a; this.a = this.b; this.b = t; } });
  const drop = t => { gl.deleteTexture(t.t); gl.deleteFramebuffer(t.f); };
  let vel, dye, prs, crl, div, ratio, level = 0;

  function run(p, to, A, B, un) {
    gl.useProgram(p.P);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, A.t); gl.uniform1i(p.u('A'), 0);
    if (B) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, B.t); gl.uniform1i(p.u('B'), 1); }
    gl.uniform2f(p.u('e'), 1 / A.w, 1 / A.h); gl.uniform1f(p.u('r'), ratio);
    for (const n in un) { const v = un[n]; if (Array.isArray(v)) gl['uniform' + v.length + 'f'](p.u(n), ...v); else gl.uniform1f(p.u(n), v); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null);
    gl.viewport(0, 0, to ? to.w : cv.width, to ? to.h : cv.height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function size() {
    if (vel) { [vel.a, vel.b, dye.a, dye.b, prs.a, prs.b, crl, div].forEach(drop); }
    const w = cv.clientWidth, h = cv.clientHeight, d = level ? 0.75 : Math.min(1.25, devicePixelRatio || 1);
    cv.width = Math.round(w * d); cv.height = Math.round(h * d); ratio = w / h;
    const fit = n => ratio > 1 ? [Math.round(n * ratio), n] : [n, Math.round(n / ratio)];
    const v = fit(level ? 80 : 128), c = fit(w < 760 ? (level ? 220 : 340) : (level ? 340 : 540));
    vel = pair(...v); prs = pair(...v); crl = target(...v); div = target(...v); dye = pair(...c);
  }
  function add(x, y, vx, vy, hue, amount, spread) {
    run(splat, vel.b, vel.a, null, { q: [x, y], k: spread * 1.4, w: [vx, vy, 0, 0] }); vel.swap();
    const w = [0, 0, 0, 0]; w[hue] = amount;
    run(splat, dye.b, dye.a, null, { q: [x, y], k: spread, w }); dye.swap();
  }
  let scrolled = 0;
  function step() {
    run(curl, crl, vel.a); run(swirl, vel.b, crl, vel.a, { k: 1.1 }); vel.swap();
    run(diverge, div, vel.a);
    for (let i = level ? 9 : 16; i--;) { run(press, prs.b, prs.a, div); prs.swap(); }
    run(project, vel.b, prs.a, vel.a); vel.swap();
    run(advect, vel.b, vel.a, vel.a, { k: 0.016, z: 0.994, shift: [0, scrolled] }); vel.swap();
    run(advect, dye.b, dye.a, vel.a, { k: 0.016, z: 0.9965, shift: [0, scrolled] }); dye.swap();
    scrolled = 0;
  }

  // Text zones, measured once per layout and moved with the scroll.
  let zones = [], moods = [];
  function measure() {
    const top = scrollY;
    zones = [...document.querySelectorAll('[data-shade]')].map(el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top + top, w: r.width, h: r.height, d: +el.dataset.shade }; });
    moods = [...document.querySelectorAll('[data-hues]')].map(el => { const r = el.getBoundingClientRect(); return { y: r.top + top, h: r.height, hues: el.dataset.hues.split('').map(Number) }; });
  }
  const box = new Float32Array(36), dim = new Float32Array(9);
  function draw() {
    const W = cv.clientWidth, H = cv.clientHeight, s = scrollY;
    dim.fill(1); box.fill(-9);
    let i = 0;
    for (const z of zones) {
      if (i > 8) break;
      const y = z.y - s; if (y > H * 1.2 || y + z.h < -H * 0.2) continue;
      box[i * 4] = (z.x + z.w / 2) / W; box[i * 4 + 1] = 1 - (y + z.h / 2) / H; box[i * 4 + 2] = z.w / 2 / W; box[i * 4 + 3] = z.h / 2 / H; dim[i++] = z.d;
    }
    gl.useProgram(show.P); gl.uniform4fv(show.u('box'), box); gl.uniform1fv(show.u('dim'), dim);
    run(show, null, dye.a);
  }
  function hues() {
    const mid = scrollY + innerHeight * 0.5, m = moods.find(m => mid >= m.y && mid < m.y + m.h);
    return m ? m.hues : [0, 1, 2, 3];
  }

  let n = 0, hue = 0, was = null, line = null;
  function wander() {
    const t = n * 0.016, set = hues();
    for (let i = 0; i < 8; i++) {
      if ((n + i * 23) % 92 > 33 || i > 2 && fed && n - fed < 20) continue; // the kites do most of it while they fly
      const s = i * 1.7, x = 0.55 + 0.42 * Math.sin(t * 0.31 + s * 2.1), y = 0.5 + 0.44 * Math.cos(t * 0.43 + s * 1.3);
      add(x, y, 0.9 * Math.cos(t * 0.7 + s * 3), 0.9 * Math.sin(t * 0.9 + s * 2), set[i % set.length], 0.17, 0.0008);
    }
    if (line) {
      const r = line.el.getBoundingClientRect(), u = (n * 0.016 * 1.1) % 1;
      add(r.left / innerWidth + u * r.width / innerWidth, 1 - (r.top + r.height * 0.55) / cv.clientHeight, 1.6, 0.25 * Math.sin(n), line.hue, 0.42, 0.0009);
    }
  }
  function splash(e) {
    if (calm || window.klgHold) return;
    const d = e.detail, x = d.x / innerWidth, y = 1 - d.y / cv.clientHeight, f = d.force || 1;
    for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283 + n; add(x + Math.cos(a) * 0.012, y + Math.sin(a) * 0.012, Math.cos(a) * 2.6 * f, Math.sin(a) * 2.6 * f, d.hue, 0.3 * f, 0.0013); }
  }
  // One thread of colour, for things that move: position in viewport pixels, speed in the same direction.
  let fed = 0;
  window.klgTrail = (x, y, vx, vy, hue, amount) => {
    if (calm || y < -40 || y > innerHeight + 40) return;
    fed = n; add(x / innerWidth, 1 - y / cv.clientHeight, vx, -vy, hue, amount, 0.0006);
  };
  addEventListener('klg-ink', splash);
  addEventListener('message', e => { if (e.data && e.data.klgInk >= 0) { const f = [...document.querySelectorAll('iframe')].find(f => f.contentWindow === e.source); if (f) { const r = f.getBoundingClientRect(); splash({ detail: { x: r.left + r.width * (e.data.x || 0.5), y: r.top + r.height * (e.data.y || 0.55), hue: e.data.klgInk & 3, force: 1.5 } }); } } });
  addEventListener('pointermove', e => {
    if (calm) return;
    const x = e.clientX / innerWidth, y = 1 - e.clientY / cv.clientHeight;
    if (was) {
      const dx = x - was[0], dy = y - was[1], m = Math.hypot(dx, dy), set = hues(), cap = v => Math.max(-4, Math.min(4, v));
      if (m > 0.001) { hue += m * 1.3; add(x, y, cap(dx * 46 * ratio), cap(dy * 46), set[Math.floor(hue) % set.length], Math.min(0.4, 0.08 + m * 4), 0.0011); }
    }
    was = [x, y];
  }, { passive: true });
  addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') was = null; });
  document.addEventListener('pointerleave', () => { was = null; });
  document.querySelectorAll('[data-hue]').forEach(el => {
    const on = () => { line = { el, hue: +el.dataset.hue }; }, off = () => { line = null; };
    el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') on(); }); el.addEventListener('focus', on);
    el.addEventListener('pointerleave', off); el.addEventListener('blur', off);
  });

  let y0 = scrollY;
  addEventListener('scroll', () => { const d = scrollY - y0; y0 = scrollY; if (calm) requestAnimationFrame(draw); else scrolled = Math.max(-0.12, Math.min(0.12, scrolled - d / innerHeight * 0.45)); }, { passive: true });
  let wide = innerWidth;
  addEventListener('resize', () => { measure(); if (innerWidth !== wide) { wide = innerWidth; size(); warm(); } if (calm) draw(); });
  new ResizeObserver(() => { measure(); if (calm) draw(); }).observe(document.body);
  cv.addEventListener('webglcontextlost', () => { cv.remove(); doc.classList.add('still'); lost = true; });
  let lost = false;
  function warm() { for (let i = 0; i < (calm ? 170 : 70); i++) { n++; wander(); step(); } }

  // Slow devices get a smaller simulation, then half the frames, then a held picture.
  let last = 0, slow = 0, seen = 0, half = false, held = false;
  function frame(now) {
    if (lost || held) return;
    requestAnimationFrame(frame);
    if (window.klgHold) { last = now; return; } // a game is covering the page
    const dt = now - last; if (dt < 12 || half && dt < 28) return;
    last = now;
    if (dt < 400) { seen++; slow += dt; }
    if (seen >= 60) {
      const avg = slow / seen; seen = slow = 0;
      if (avg > 24 && !level) { level = 1; size(); warm(); }
      else if (avg > 30 && !half) half = true;
      else if (avg > 55) { held = true; addEventListener('scroll', () => requestAnimationFrame(draw), { passive: true }); }
    }
    n++; wander(); step(); draw();
  }
  size(); measure(); warm(); draw(); doc.classList.add('inked');
  if (!calm) requestAnimationFrame(frame);
})();
