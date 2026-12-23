/* The renderer: takes the built city, the pictures and a camera, and puts one
   finished frame on the canvas. Nothing here knows any rules of the game. */
(function (root) {
  'use strict';
  // Picture quality, best first. px: drawn pixels per screen pixel; mir: size of the road's reflection; near: how far fine work is drawn.
  var LEVELS = [
    { px: 2, msaa: 4, mir: .5, near: 115, far: 420, rain: 1 }, { px: 1.5, msaa: 4, mir: .42, near: 95, far: 380, rain: .9 },
    { px: 1.15, msaa: 2, mir: .38, near: 80, far: 330, rain: .7 }, { px: .85, msaa: 2, mir: .34, near: 62, far: 280, rain: .5 }, { px: .6, msaa: 0, mir: .30, near: 45, far: 230, rain: .35 }];
  var UNITS = { uNoise: 0, uLight: 1, uBeams: 2, uEnv: 3, uSheet: 4, uRooms: 5, uMirror: 6, uPaint: 7, uMask: 8, uPanels: 9, uT: 10, uB: 11, uSoft: 12, uLong: 13, uDash: 14, uRear: 15 }, STRIDE = 36, DYN = 128, SEAL = .28;

  function create(canvas, opt) {
    var gl = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.keep }); if (!gl) return null;
    var P = opt.plan, full = !!gl.getExtension('EXT_color_buffer_float'), half = full || !!gl.getExtension('EXT_color_buffer_half_float'), par = gl.getExtension('KHR_parallel_shader_compile'), aniso = gl.getExtension('EXT_texture_filter_anisotropic'); gl.getExtension('OES_texture_float_linear');
    var small = full && opt.touch, IF = small ? gl.R11F_G11F_B10F : half ? gl.RGBA16F : gl.RGBA8, FF = small ? gl.RGB : gl.RGBA, FT = half ? gl.HALF_FLOAT : gl.UNSIGNED_BYTE, LF = half ? gl.RGBA16F : gl.RGBA8;

    /* ---------- programs: all sent off at once, checked when they are done ---------- */
    var prog = {}, Look = root.Look;
    function shader(t, src) { var s = gl.createShader(t); gl.shaderSource(s, src); gl.compileShader(s); return s; }
    function begin(k) { var p = gl.createProgram(), a = shader(gl.VERTEX_SHADER, Look[k][0]), b = shader(gl.FRAGMENT_SHADER, Look[k][1]); gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p); prog[k] = { p: p, a: a, b: b, u: {}, ok: false }; }
    Object.keys(Look).forEach(function (k) { if (k !== 'cab') begin(k); });   // the cab is sent off later, by itself
    function finish(q, name) {
      if (!gl.getProgramParameter(q.p, gl.LINK_STATUS)) throw new Error(name + ': ' + (gl.getShaderInfoLog(q.a) || '') + (gl.getShaderInfoLog(q.b) || '') + (gl.getProgramInfoLog(q.p) || ''));
      var n = gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS), i; gl.useProgram(q.p); for (i = 0; i < n; i++) { var u = gl.getActiveUniform(q.p, i).name, l = gl.getUniformLocation(q.p, u); if (!l) continue; q.u[u] = l; if (UNITS[u] !== undefined) gl.uniform1i(l, UNITS[u]); }
      var b = gl.getUniformBlockIndex(q.p, 'Frame'); if (b !== gl.INVALID_INDEX) gl.uniformBlockBinding(q.p, b, 0); q.ok = true;
    }
    function ready() { var all = Object.keys(prog), n = all.filter(function (k) { var q = prog[k]; if (q.ok) return true; if (par && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) return false; finish(q, k); return true; }).length; ready.part = n / all.length; return n === all.length; }

    /* ---------- buffers ---------- */
    function buffer(data, use) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, use || gl.STATIC_DRAW); return b; }
    function attr(i, n, type, norm, stride, off, div) { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, type, norm, stride, off); if (div) gl.vertexAttribDivisor(i, 1); }
    var quadB = buffer(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1])), quadV = gl.createVertexArray(); gl.bindVertexArray(quadV); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); attr(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    // Every mesh is made of quads, so they share one list of indices.
    var QUADS = 40000, ib = gl.createBuffer(); (function () { var a = new Uint32Array(QUADS * 6); for (var i = 0, k = 0, v = 0; i < QUADS; i++, v += 4) { a[k++] = v; a[k++] = v + 1; a[k++] = v + 2; a[k++] = v; a[k++] = v + 2; a[k++] = v + 3; } gl.bindVertexArray(null); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, a, gl.STATIC_DRAW); })();
    function mesh(buf, n, inst) { return shape(buffer(buf), n / 4 * 6, inst); }
    function shape(b, n, inst) {
      var v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); attr(0, 3, gl.FLOAT, false, STRIDE, 0); attr(1, 2, gl.FLOAT, false, STRIDE, 12); attr(2, 4, gl.BYTE, true, STRIDE, 20); attr(3, 4, gl.UNSIGNED_BYTE, true, STRIDE, 24); attr(4, 4, gl.UNSIGNED_BYTE, true, STRIDE, 28); attr(5, 4, gl.UNSIGNED_BYTE, true, STRIDE, 32);
      if (inst) { gl.bindBuffer(gl.ARRAY_BUFFER, inst); for (var i = 0; i < 5; i++) attr(6 + i, 4, gl.FLOAT, false, 80, i * 16, 1); } gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bindVertexArray(null); return { v: v, n: n, b: b };
    }
    function sprites(b, n) { var v = gl.createVertexArray(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, quadB); attr(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (var i = 0; i < n; i++) attr(1 + i, 4, gl.FLOAT, false, n * 16, i * 16, 1); gl.bindVertexArray(null); return v; }
    function pool(max, vec) { var a = new Float32Array(max * vec * 4), b = buffer(a, gl.DYNAMIC_DRAW); return { a: a, b: b, v: sprites(b, vec), max: max, vec: vec, n: 0 }; }
    function fill(p, src) { p.n = Math.min(p.max, src.length / (p.vec * 4) | 0); if (!p.n) return; var k = p.n * p.vec * 4; for (var i = 0; i < k; i++) p.a[i] = src[i]; gl.bindBuffer(gl.ARRAY_BUFFER, p.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, p.a, 0, k); }
    var sparks = pool(1600, 2), shades = pool(420, 2), lights = pool(160, 3);

    /* ---------- textures ---------- */
    function texture(w, h, f, fmt, type, data, o) {
      o = o || {}; var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); if (data && data.length === undefined) gl.texImage2D(gl.TEXTURE_2D, 0, f, fmt, type, data); else gl.texImage2D(gl.TEXTURE_2D, 0, f, w, h, 0, fmt, type, data || null);
      if (o.mip) { gl.generateMipmap(gl.TEXTURE_2D); if (aniso && o.mip > 1) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(o.mip, gl.getParameter(aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT))); }
      var m = o.near ? gl.NEAREST : gl.LINEAR; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, o.mip ? gl.LINEAR_MIPMAP_LINEAR : m); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, m); var wr = o.wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wr); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wr); return t;
    }
    function bind(name, t, cube) { gl.activeTexture(gl.TEXTURE0 + UNITS[name]); gl.bindTexture(cube ? gl.TEXTURE_CUBE_MAP : gl.TEXTURE_2D, t); }
    // Four fields of soft noise that tile, one in each channel.
    function noise() {
      var S = 256, d = new Uint8Array(S * S * 4), r = root.Plan.rng(77); for (var c = 0; c < 4; c++) { var f = new Float32Array(S * S), i, x, y; for (var o = 0; o < 5; o++) { var n = 6 << o, g = new Float32Array(n * n), w = Math.pow(.56, o); for (i = 0; i < n * n; i++) g[i] = r(); for (y = 0; y < S; y++) { var fy = y / S * n, iy = fy | 0, ty = fy - iy; ty = ty * ty * (3 - 2 * ty); var a0 = iy * n, a1 = (iy + 1) % n * n; for (x = 0; x < S; x++) { var fx = x / S * n, ix = fx | 0, tx = fx - ix, jx = (ix + 1) % n; tx = tx * tx * (3 - 2 * tx); var a = g[a0 + ix], b = g[a0 + jx], e = g[a1 + ix], h = g[a1 + jx]; f[y * S + x] += w * (a + (b - a) * tx + (e - a) * ty + (a - b - e + h) * tx * ty); } } } var lo = 9, hi = -9; for (i = 0; i < S * S; i++) { if (f[i] < lo) lo = f[i]; if (f[i] > hi) hi = f[i]; } for (i = 0; i < S * S; i++) d[i * 4 + c] = (f[i] - lo) / (hi - lo) * 255; }
      return texture(S, S, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, d, { mip: 4, wrap: 1 });
    }
    var tNoise = noise(), blank = texture(1, 1, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([40, 40, 44, 255])), pics = { uSheet: blank, uRooms: blank, uPaint: blank, uMask: blank, uPanels: blank, uDash: blank };
    function picture(name, img, o) { pics[name] = texture(0, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, img, o); }

    /* ---------- the block of numbers every program reads ---------- */
    var ub = gl.createBuffer(), F = new Float32Array(52); gl.bindBuffer(gl.UNIFORM_BUFFER, ub); gl.bufferData(gl.UNIFORM_BUFFER, F.byteLength, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ub);
    function send() { gl.bindBuffer(gl.UNIFORM_BUFFER, ub); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, F); }
    var B = P.bounds, MW = 1024, MH = Math.round(MW * (B.z1 - B.z0) / (B.x1 - B.x0));
    function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    // Camera: place, yaw (0 north, clockwise), pitch, roll, tangent of half the height, shape, slide of the picture.
    function view(e, yaw, pitch, roll, ty, asp, near, far, sx, sy, mir) {
      var cy = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll || 0), sr = Math.sin(roll || 0), f = [s * cp, sp, cy * cp], r0 = [cy, 0, -s], u0 = [-s * sp, cp, -cy * sp], r = [0, 1, 2].map(function (i) { return r0[i] * cr + u0[i] * sr; }), u = [0, 1, 2].map(function (i) { return u0[i] * cr - r0[i] * sr; });
      var tx = ty * asp, A = (far + near) / (far - near), C = -2 * far * near / (far - near), fd = -dot(f, e), m = new Float32Array(16), i; sx = sx || 0; sy = sy || 0;
      for (i = 0; i < 3; i++) { var g = mir && i === 1 ? -1 : 1; m[i * 4] = (r[i] / tx + sx * f[i]) * g; m[i * 4 + 1] = (u[i] / ty + sy * f[i]) * g; m[i * 4 + 2] = A * f[i] * g; m[i * 4 + 3] = f[i] * g; } m[12] = -dot(r, e) / tx + sx * fd; m[13] = -dot(u, e) / ty + sy * fd; m[14] = A * fd + C; m[15] = fd;
      if (mir) { f = [f[0], -f[1], f[2]]; r = [r[0], -r[1], r[2]]; u = [u[0], -u[1], u[2]]; e = [e[0], -e[1], e[2]]; }
      return { m: m, e: e, f: f, r: r, u: u, tx: tx, ty: ty };
    }
    function use(v, f, w, h, above) {
      F.set(v.m, 0); F.set([v.e[0], v.e[1], v.e[2], f.time, f.fog[0], f.fog[1], f.fog[2], f.reach, B.x0, B.z0, 1 / (B.x1 - B.x0), 1 / (B.z1 - B.z0), f.focus[0] - DYN / 2, f.focus[1] - DYN / 2, 1 / DYN, 0, f.night[0], f.night[1], f.night[2], f.wet, w, h, f.rain, above || 0, v.f[0], v.f[1], v.f[2], v.seal || 0, v.r[0], v.r[1], v.r[2], 0, v.u[0], v.u[1], v.u[2], 0], 16); send();
    }
    // Six planes, pulled out of the matrix; a box is hidden if it lies wholly behind one.
    function planes(m) { var p = []; for (var k = 0; k < 3; k++) for (var s = -1; s < 2; s += 2) p.push([m[3] + s * m[k], m[7] + s * m[4 + k], m[11] + s * m[8 + k], m[15] + s * m[12 + k]]); return p; }
    function seen(p, b) { for (var i = 0; i < 6; i++) { var q = p[i]; if (q[0] * (q[0] > 0 ? b[3] : b[0]) + q[1] * (q[1] > 0 ? b[4] : b[1]) + q[2] * (q[2] > 0 ? b[5] : b[2]) + q[3] < 0) return false; } return true; }

    /* ---------- targets ---------- */
    var T = null, W = 0, H = 0, Q = LEVELS[1], cube = null, dummy = null, faces = [], cubeD = null, tLight, fLight, tBeam, fBeam;
    function target(w, h, depth, mip, f) { f = f || IF; var t = texture(w, h, f, f === IF ? FF : gl.RGBA, f === gl.RGB10_A2 ? gl.UNSIGNED_INT_2_10_10_10_REV : FT, null), b = gl.createFramebuffer(), d = null; gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); if (depth) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } if (mip) { gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.generateMipmap(gl.TEXTURE_2D); } return { t: t, f: b, d: d, w: w, h: h }; }
    function samples(n) { var l = gl.getInternalformatParameter(gl.RENDERBUFFER, IF, gl.SAMPLES) || [], i; for (i = 0; i < l.length; i++) if (l[i] <= n) return l[i]; return Math.min(n, l.length ? l[l.length - 1] : 0); }   // the chip lists what it can do, best first
    function drop(o) { if (!o) return; if (o.t) gl.deleteTexture(o.t); if (o.d) gl.deleteRenderbuffer(o.d); if (o.c) gl.deleteRenderbuffer(o.c); gl.deleteFramebuffer(o.f); }
    function resize(w, h, q) {
      if (T) { [T.main, T.mir, T.soft, T.long, T.print, T.ms].concat(T.b).forEach(drop); } W = w; H = h; Q = q; T = { main: target(w, h, !q.msaa), mir: target(Math.max(2, Math.round(w * q.mir)), Math.max(2, Math.round(h * q.mir)), true), b: [], ms: null }; T.soft = target(T.mir.w, Math.max(2, T.mir.h >> 2)); T.long = target(Math.max(2, T.mir.w >> 1), Math.max(2, T.mir.h >> 4)); T.print = target(w, h, false, false, gl.RGB10_A2);
      for (var i = 0, k = 4; i < 5; i++, k *= 2) T.b.push(target(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k))));
      if (q.msaa) { var f = gl.createFramebuffer(), c = gl.createRenderbuffer(), d = gl.createRenderbuffer(), n = samples(q.msaa); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.bindRenderbuffer(gl.RENDERBUFFER, c); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, IF, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, c); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); T.ms = { f: f, c: c, d: d }; if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { drop(T.ms); T.ms = null; drop(T.main); T.main = target(w, h, true); } }
    }
    function into(f, w, h) { gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, w, h); }
    var ENV = 64; function makeCube(n) { var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_CUBE_MAP, t); for (var i = 0; i < 6; i++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, 0, n > 1 ? LF : gl.RGBA8, n, n, 0, gl.RGBA, n > 1 ? FT : gl.UNSIGNED_BYTE, n > 1 ? null : new Uint8Array([6, 7, 12, 255])); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, n > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R].forEach(function (k) { gl.texParameteri(gl.TEXTURE_CUBE_MAP, k, gl.CLAMP_TO_EDGE); }); return t; }
    cube = makeCube(ENV); dummy = makeCube(1); cubeD = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, cubeD); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, ENV, ENV); for (var i = 0; i < 6; i++) { var fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + i, cube, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, cubeD); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); faces.push(fb); } gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube); gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    var li = target(MW, MH, false, true, LF); tLight = li.t; fLight = li.f; var be = target(256, 256, false, false, LF); tBeam = be.t; fBeam = be.f;

    // Every lamp, shop and sign, added up once on a map of the ground.
    function lightMap() {
      var a = [], b = [], v; P.lights.forEach(function (l) { a.push(l.x, l.y, l.z, l.r, l.c[0] * l.k, l.c[1] * l.k, l.c[2] * l.k, 0, l.nx || 0, l.nz || 0, l.nx || l.nz ? 1 : 0, 0); }); P.buildings.forEach(function (o) { b.push(o.x0, o.z0, o.x1, o.z1); });
      into(fLight, MW, MH); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); v = sprites(buffer(new Float32Array(a)), 3); gl.useProgram(prog.lamp.p); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, a.length / 12); gl.blendFunc(gl.ZERO, gl.SRC_COLOR); v = sprites(buffer(new Float32Array(b)), 1); gl.useProgram(prog.foot.p); gl.bindVertexArray(v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b.length / 4); gl.disable(gl.BLEND); gl.activeTexture(gl.TEXTURE15); gl.bindTexture(gl.TEXTURE_2D, tLight); gl.generateMipmap(gl.TEXTURE_2D);
    }

    /* ---------- what there is to draw ---------- */
    var cells = [], ground = null, water = null, panels = [], movers = {}, rainV = null, RAIN = 700;
    function add(r) {   // a piece from the builder
      if (r.ground) { ground = mesh(r.buf, r.n); return; }
      if (r.mover) { var b = buffer(new Float32Array(20 * r.max), gl.DYNAMIC_DRAW), a = new Float32Array(20 * r.max); movers[r.mover] = { b: b, a: a, m: mesh(r.buf, r.n, b), n: 0, max: r.max, walk: r.walk }; return; }
      var c = { box: r.box, d: 0, on: false, k: {} }; Object.keys(r.kinds).forEach(function (k) { c.k[k] = mesh(r.kinds[k].buf, r.kinds[k].n); }); if (r.glow.length) c.glow = { v: sprites(buffer(r.glow), 2), n: r.glow.length / 8 }; if (r.glowF.length) c.glowF = { v: sprites(buffer(r.glowF), 2), n: r.glowF.length / 8 }; cells.push(c);
    }
    (function () { // the river, and a cloud of rain
      var y = P.river.y, d = new Float32Array([-900, y, -900, -140, y, -900, -140, y, 900, -900, y, -900, -140, y, 900, -900, y, 900]), v = gl.createVertexArray(); gl.bindVertexArray(v); buffer(d); attr(0, 3, gl.FLOAT, false, 0, 0); water = v; var r = root.Plan.rng(5), a = new Float32Array(RAIN * 4); for (var i = 0; i < a.length; i++) a[i] = r(); rainV = sprites(buffer(a), 1);
    })();
    // Gates of lights. table: name -> [x, y, w, h] in bulbs on the panel sheet; m: metres per bulb.
    function gates(table) {
      P.panels.forEach(function (p) { var t = table[p.art]; if (t) panel(p.art, p.x, p.y, p.z, p.v ? 0 : Math.PI / 2, t, (p.half * 2 - (p.wide || 0)) / t[2], .5); if (p.art === 'fare' && table.park) panel('park', p.x, p.y, p.z, Math.PI / 2, table.park, p.half * 2 / table.park[2], .5); });
      (P.boards || []).forEach(function (b) { var t = table[b.art]; if (t) panel(b.art, b.x, b.y, b.z, b.h, t, b.w / t[2], 0, true, b.flip); });
    }
    // h: the heading of somebody looking at its face.
    function panel(name, x, y, z, h, t, m, gap, one, flip) {
      var w = t[2] * m / 2, hh = t[3] * m, d = []; (one ? [0] : [0, 1]).forEach(function (back) { var a = h + back * Math.PI, rx = Math.cos(a), rz = -Math.sin(a), ox = x - Math.sin(a) * gap, oz = z - Math.cos(a) * gap; [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]].forEach(function (c) { d.push(ox + rx * w * c[0], y + hh * c[1], oz + rz * w * c[0], (c[0] * (flip ? -.5 : .5) + .5) * t[2], c[1] * t[3], t[0], t[1], t[2], t[3], -Math.sin(a), -Math.cos(a)); }); });
      var v = gl.createVertexArray(); gl.bindVertexArray(v); buffer(new Float32Array(d)); attr(0, 3, gl.FLOAT, false, 44, 0); attr(1, 2, gl.FLOAT, false, 44, 12); attr(2, 4, gl.FLOAT, false, 44, 20); attr(3, 2, gl.FLOAT, false, 44, 36); gl.bindVertexArray(null); panels.push({ v: v, n: d.length / 11, name: name, x: x, z: z, box: [x - w - 1, y, z - w - 1, x + w + 1, y + hh, z + w + 1] });
    }

    /* ---------- what stands in the way ----------
       In a street most of the city is behind houses. A cell is drawn only if one of its marks can be seen from the eye. */
    var BLOCKS = P.buildings.map(function (b) { return [b.x0 + .2, b.x1 - .2, b.z0 + .2, b.z1 - .2, b.h - .4]; });
    function cuts(b, e, x, y, z) {
      var dx = x - e[0], dz = z - e[2], t0 = 0, t1 = 1, a, c, q; if (dx > 1e-6 || dx < -1e-6) { a = (b[0] - e[0]) / dx; c = (b[1] - e[0]) / dx; if (a > c) { q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; } else if (e[0] < b[0] || e[0] > b[1]) return false;
      if (t0 >= t1) return false; if (dz > 1e-6 || dz < -1e-6) { a = (b[2] - e[2]) / dz; c = (b[3] - e[2]) / dz; if (a > c) { q = a; a = c; c = q; } if (a > t0) t0 = a; if (c < t1) t1 = c; } else if (e[2] < b[2] || e[2] > b[3]) return false;
      return t0 < t1 && Math.min(e[1] + (y - e[1]) * t0, e[1] + (y - e[1]) * t1) < b[4];
    }
    // memo remembers what blocked the view last time, which is usually still there.
    function clear(e, x, y, z, memo) { var k = memo.k; if (k >= 0 && cuts(BLOCKS[k], e, x, y, z)) return false; for (var i = 0; i < BLOCKS.length; i++) if (cuts(BLOCKS[i], e, x, y, z)) { memo.k = i; return false; } memo.k = -1; return true; }
    function marks(c) {
      var b = c.box, m = [], x, z; function on(x, y, z) { m.push({ x: x, y: y, z: z, k: -1 }); } P.buildings.forEach(function (o) { var x = (o.x0 + o.x1) / 2, z = (o.z0 + o.z1) / 2; if (x < b[0] || x > b[3] || z < b[2] || z > b[5]) return; [[o.x0, o.z0], [o.x1, o.z0], [o.x0, o.z1], [o.x1, o.z1], [x, o.z0], [x, o.z1], [o.x0, z], [o.x1, z]].forEach(function (p) { on(p[0], o.h + 1.5, p[1]); on(p[0], o.h * .5, p[1]); }); });
      for (x = b[0]; x <= b[3] + .1; x += Math.max(4, (b[3] - b[0]) / 8)) for (z = b[2]; z <= b[5] + .1; z += Math.max(4, (b[5] - b[2]) / 8)) if (!BLOCKS.some(function (o) { return x > o[0] && x < o[1] && z > o[2] && z < o[3]; })) { on(x, 2.4, z); on(x, 9, z); if (b[4] > 14) on(x, b[4], z); } return m;
    }
    function look(e) { cells.forEach(function (c) { if (stats.all) { c.hid = false; return; } var m = c.m || (c.m = marks(c)), i, b = c.box; if (e[0] > b[0] - 12 && e[0] < b[3] + 12 && e[2] > b[2] - 12 && e[2] < b[5] + 12) { c.hid = false; return; } var l = m[c.last || 0]; if (l && clear(e, l.x, l.y, l.z, l)) { c.hid = false; return; } for (i = 0; i < m.length; i++) if (clear(e, m[i].x, m[i].y, m[i].z, m[i])) { c.last = i; c.hid = false; return; } c.hid = true; }); }

    /* ---------- drawing ---------- */
    var STATIC = [['wall', 'wall'], ['thing', 'thing'], ['thing', 'thingF'], ['sheet', 'sheet'], ['glass', 'glass'], ['sheet', 'sheetF'], ['leaf', 'leaf']], calls = 0, verts = 0;
    function elements(m, inst) { gl.bindVertexArray(m.v); if (inst) gl.drawElementsInstanced(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0, inst); else gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); calls++; verts += m.n / 6 * 4 * (inst || 1); }
    function city(v, far, near, pass, f) {
      var p = planes(v.m), list = cells.filter(function (c) { var b = c.box, dx = Math.max(b[0] - v.e[0], 0, v.e[0] - b[3]), dz = Math.max(b[2] - v.e[2], 0, v.e[2] - b[5]); c.d = Math.hypot(dx, dz, f.above > .5 ? v.e[1] * .6 : 0); return c.d < far && !(c.hid && !(f.above > .5)) && seen(p, b); }).sort(function (a, b) { return a.d - b.d; });
      STATIC.forEach(function (s) { var fine = s[1].charAt(s[1].length - 1) === 'F'; if (fine && !near) return; if (pass === 2 && (s[1] === 'leaf' || s[1] === 'glass')) return; var by = prog[s[0]], close = pass === 0 && !(f.above > .5) && prog[s[0] + 'N'], now = by; gl.useProgram(by.p); if (s[1] === 'sheetF' || s[1] === 'leaf') { if (pass === 0 && T.ms) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); } list.forEach(function (c) { if (!c.k[s[1]] || fine && c.d > near) return; if (close) { var want = c.d < 6 ? close : by; if (want !== now) gl.useProgram((now = want).p); } elements(c.k[s[1]]); }); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); });
      if (panels.length) { gl.useProgram(prog.panel.p); var net = pass === 0 && T.ms ? .55 : 0; if (net) gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); panels.forEach(function (q) { var lit = q.name === 'title' ? f.title : q.name === 'studio' ? f.studio : q.name === 'fare' ? f.rank * 2 - 1 : q.name === 'park' ? 1 - f.rank * 2 : 1; if (lit <= 0 && q.name !== 'title' || !seen(p, q.box)) return; gl.uniform4f(prog.panel.u.uShow, lit, q.name === 'title' ? f.titleGlow : 1, net, 0); gl.bindVertexArray(q.v); gl.drawArrays(gl.TRIANGLES, 0, q.n); calls++; }); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); }
      return list;
    }
    var open = 0; function moving(pass, hero) {   // pass 0: everything solid; 1: bodies seen through; 2: their glass
      Object.keys(movers).forEach(function (k) { var q = movers[k], own = k === 'hero' || k === 'door'; if (!q.n || (hero !== undefined && own !== hero)) return; if (q.walk) { if (pass === 2) return; gl.useProgram(prog.walk.p); } else { gl.useProgram(prog.car.p); gl.uniform1f(prog.car.u.uPass, own ? pass : 0); gl.uniform1f(prog.car.u.uDoor, k === 'hero' ? open : 0); if (pass === 2 && !own) return; } elements(q.m, q.n); });
    }
    // In the wet road a lighter car will do for the one you drive.
    var own = null; function stand(on) { var h = movers.hero, a = movers.amby; if (!h || !a) return; if (on) { own = h.m; h.m = h.lite || (h.lite = shape(a.m.b, a.m.n, h.b)); } else h.m = own; }
    function lightsOn(list, v, far, near, scale) {
      gl.useProgram(prog.glow.p); gl.uniform2f(prog.glow.u.uSize, scale, 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false);
      list.forEach(function (c) { if (c.glow) { gl.bindVertexArray(c.glow.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c.glow.n); calls++; } if (c.glowF && c.d < near) { gl.bindVertexArray(c.glowF.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, c.glowF.n); calls++; } });
      if (sparks.n) { gl.bindVertexArray(sparks.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, sparks.n); } gl.depthMask(true); gl.disable(gl.BLEND);
    }
    function sky(v, f) { var q = prog.sky; gl.useProgram(q.p); gl.uniform1f(q.u.uZ, .99999); gl.uniform2f(q.u.uTan, v.tx, v.ty); gl.uniform4f(q.u.uMoon, f.moon[0], f.moon[1], f.moon[2], f.moon[3]); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    function put(list) {   // f.movers: name -> array of twenty numbers each
      Object.keys(movers).forEach(function (k) { var q = movers[k], a = list[k]; q.n = a ? Math.min(q.max, a.length / 20 | 0) : 0; if (!q.n) return; for (var i = 0, n = q.n * 20; i < n; i++) q.a[i] = a[i]; gl.bindBuffer(gl.ARRAY_BUFFER, q.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, q.a, 0, q.n * 20); });
    }
    function screen(q, t, w, h, set) { into(t, w, h); gl.useProgram(q.p); if (q.u.uZ) gl.uniform1f(q.u.uZ, 0); if (set) set(q.u); gl.bindVertexArray(quadV); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }

    var face = 0, FACE = [[Math.PI / 2, 0], [-Math.PI / 2, 0], [0, Math.PI / 2], [0, -Math.PI / 2], [0, 0], [Math.PI, 0]], mapped = false, stats = {};
    /* One frame. f: eye, yaw, pitch, roll, tan, slide, near; time; fog, reach, night, wet, rain; focus (middle of the moving light);
       movers, sparks, shades, beams; title, titleGlow; above (1 from the air); rush, fade, lift, flash; moon. */
    function draw(f) {
      calls = verts = 0; gl.disable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1);
      var asp = W / H, v = view(f.eye, f.yaw, f.pitch, f.roll, f.tan, asp, f.near || .3, f.far || 1200, f.slide[0], f.slide[1]), px = 2 * f.tan / H * 1.05, above = f.above > .5;
      if (!above) look(f.eye); put(f.movers); open = f.door ? 1 : 0; fill(sparks, f.sparks); fill(shades, f.shades); fill(lights, f.beams);
      bind('uNoise', tNoise); Object.keys(pics).forEach(function (k) { bind(k, pics[k]); }); bind('uEnv', dummy, true); bind('uLight', tLight); bind('uBeams', tBeam); use(v, f, W, H, above ? 1 : 0);
      if (!mapped) { gl.activeTexture(gl.TEXTURE0 + UNITS.uLight); gl.bindTexture(gl.TEXTURE_2D, null); lightMap(); bind('uLight', tLight); mapped = true; }
      // Light that moves.
      gl.activeTexture(gl.TEXTURE0 + UNITS.uBeams); gl.bindTexture(gl.TEXTURE_2D, null); into(fBeam, 256, 256); gl.disable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); if (lights.n) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(prog.beam.p); gl.bindVertexArray(lights.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, lights.n); gl.disable(gl.BLEND); } bind('uBeams', tBeam); gl.clearColor(0, 0, 0, 1); gl.enable(gl.DEPTH_TEST);
      // What shiny things near the taxi see: one side of a small cube each frame.
      if (!above) for (var n = f.cube || 1; n--;) {
        var e = view([f.focus[2], 1.5, f.focus[3]], 0, 0, 0, 1, 1, .5, 260), k = face; face = (face + 1) % 6; e = cubeView([f.focus[2], 1.5, f.focus[3]], k); into(faces[k], ENV, ENV); use(e, f, ENV, ENV, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); var l0 = city(e, 85, 0, 2, f); sky(e, f); var s0 = sparks.n; sparks.n = 0; lightsOn(l0, e, 85, 0, .03); sparks.n = s0;
        if (k === 5 || f.cube) { gl.activeTexture(gl.TEXTURE0 + UNITS.uEnv); gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); bind('uEnv', dummy, true); }
      }
      bind('uEnv', cube, true); var inside = !above && f.cab && seated(); if (inside && (turnB ^= 1)) behind(f);
      // The street upside down, for the wet road.
      if (!above) { var m = view(f.eye, f.yaw, f.pitch, f.roll, f.tan, asp, f.near || .3, f.far || 1200, f.slide[0], f.slide[1], true); gl.activeTexture(gl.TEXTURE0 + UNITS.uMirror); gl.bindTexture(gl.TEXTURE_2D, null); into(T.mir.f, T.mir.w, T.mir.h); use(m, f, T.mir.w, T.mir.h, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); var l1 = city(m, Q.far * .62, 0, 1, f); if (inside && !f.cab.melt) moving(0, false); else { stand(true); moving(0); stand(false); } sky(m, f); lightsOn(l1, m, Q.far * .62, 0, px / Q.mir * 1.3); bind('uMirror', T.mir.t); gl.disable(gl.DEPTH_TEST); [[T.mir, T.soft, 'uSoft'], [T.soft, T.long, 'uLong']].forEach(function (s) { bind(s[2], null); bind('uT', s[0].t); screen(prog.smear, s[1].f, s[1].w, s[1].h, function (u) { gl.uniform2f(u.uPx, 1 / s[0].w, 1 / s[0].h); }); bind(s[2], s[1].t); }); gl.enable(gl.DEPTH_TEST); }
      // The street the right way up.
      v.seal = T.ms ? SEAL : 0; into(T.ms ? T.ms.f : T.main.f, W, H); use(v, f, W, H, above ? 1 : 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (inside) { var c = f.cab, cv = view(c.eye, c.yaw, c.pitch, c.roll, f.tan, asp, .03, 9, f.slide[0], f.slide[1]); gl.depthRange(0, .05); bind('uRear', rear.t); interior(cv.m, c.eye, f, 'cab'); gl.depthRange(.05, 1); }
      var list = city(v, above ? 900 : Q.far, above ? 0 : Q.near, 0, f), solid = inside && !f.cab.melt; moving(0, false); moving(solid ? 3 : 1, true);
      if (ground) { gl.useProgram(prog.ground.p); elements(ground); } gl.useProgram(prog.water.p); gl.bindVertexArray(water); gl.drawArrays(gl.TRIANGLES, 0, 6); sky(v, f);
      gl.enable(gl.BLEND); gl.depthMask(false); if (shades.n) { gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(prog.shade.p); gl.bindVertexArray(shades.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, shades.n); } gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); if (!solid) moving(2, true); gl.depthMask(true); gl.disable(gl.BLEND);
      lightsOn(list, v, Q.far, Q.near, px);
      if (f.rain > .01 && !above) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.depthMask(false); gl.useProgram(prog.rain.p); gl.uniform3f(prog.rain.u.uFall, f.wind[0], .42, f.wind[1]); gl.bindVertexArray(rainV); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, Math.round(RAIN * f.rain * Q.rain)); gl.depthMask(true); gl.disable(gl.BLEND); }
      if (inside) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.depthRange(0, .05); interior(cv.m, c.eye, f, 'pane'); gl.depthRange(0, 1); gl.depthMask(true); gl.disable(gl.BLEND); }
      if (T.ms) { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.main.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST); if (gl.invalidateFramebuffer) gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]); }
      // Glow: down in five steps, back up again, then the print.
      gl.disable(gl.DEPTH_TEST); var b = T.b, i; for (i = 0; i < 5; i++) { var s = i ? b[i - 1] : T.main; bind('uT', s.t); screen(prog.down, b[i].f, b[i].w, b[i].h, function (u) { gl.uniform2f(u.uPx, 1 / s.w, 1 / s.h); gl.uniform1f(u.uCut, i ? 0 : .55); gl.uniform1f(u.uSeal, i ? 0 : v.seal); }); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); for (i = 4; i > 0; i--) { bind('uT', b[i].t); screen(prog.up, b[i - 1].f, b[i - 1].w, b[i - 1].h, function (u) { gl.uniform2f(u.uPx, 1 / b[i].w, 1 / b[i].h); gl.uniform1f(u.uK, .82); }); } gl.disable(gl.BLEND);
      bind('uT', T.main.t); bind('uB', b[0].t); screen(prog.print, T.print.f, W, H, function (u) { gl.uniform1f(u.uSeal, v.seal); gl.uniform1f(u.uRush, f.rush || 0); gl.uniform1f(u.uFade, f.fade); gl.uniform1f(u.uLift, f.lift || 1); gl.uniform2f(u.uMid, .5 + f.slide[0] / 2, .5 + f.slide[1] / 2); gl.uniform3fv(u.uFlash, f.flash || [0, 0, 0]); });
      bind('uT', T.print.t); screen(prog.develop, null, canvas.width, canvas.height, function (u) { gl.uniform2f(u.uPx, 1 / W, 1 / H); gl.uniform1f(u.uTime, f.time % 10); gl.uniform1f(u.uSame, canvas.width === W && canvas.height === H ? 1 : 0); });
      stats.calls = calls; stats.verts = Math.round(verts); stats.cells = list.length; last = v;
    }
    // Cube faces have their own idea of right and up.
    function cubeView(e, k) {
      var f = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]][k], r = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]][k], u = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]][k], n = .5, fa = 260, A = (fa + n) / (fa - n), C = -2 * fa * n / (fa - n), m = new Float32Array(16), fd = -dot(f, e), i; for (i = 0; i < 3; i++) { m[i * 4] = r[i]; m[i * 4 + 1] = u[i]; m[i * 4 + 2] = A * f[i]; m[i * 4 + 3] = f[i]; } m[12] = -dot(r, e); m[13] = -dot(u, e); m[14] = A * fd + C; m[15] = fd; return { m: m, e: e, f: f, r: r, u: u, tx: 1, ty: 1 };
    }
    var last = null, dbg = gl.getExtension('WEBGL_debug_renderer_info'), chip = String(gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || '');
    /* ---------- the cab ----------
       Drawn first, with its own near plane and the front slice of the depth range, so nothing behind the dash costs anything. */
    var cab = null, rear = null, turnB = 0;
    function cabin(b) { if (cab) return; begin('cab'); cab = { cab: mesh(b.cab.buf, b.cab.n), pane: mesh(b.pane.buf, b.pane.n), back: mesh(b.back.buf, b.back.n), piv: new Float32Array(36), lamp: new Float32Array(12), tint: new Float32Array(12) }; root.Cab.PIVOT.forEach(function (p, i) { cab.piv.set(p, i * 3); }); rear = target(320, 104, true); }
    function seated() { if (!cab) return false; var q = prog.cab; if (!q.ok) { if (par && !gl.getProgramParameter(q.p, par.COMPLETION_STATUS_KHR)) return false; finish(q, 'cab'); } return pics.uDash !== blank; }
    function interior(m, eye, f, what) {
      var q = prog.cab, u = q.u, c = f.cab; gl.useProgram(q.p); gl.uniformMatrix4fv(u.uCab, false, m); gl.uniform4f(u.uCar, c.x, c.z, Math.cos(c.h), Math.sin(c.h)); gl.uniform4f(u.uFit, c.tall, c.shift, what === 'back' ? 0 : c.melt, .5 + .5 * (Math.tan(-f.pitch) / f.tan + f.slide[1])); gl.uniform3fv(u['uPiv[0]'], cab.piv); gl.uniform3fv(u['uRot[0]'], c.rot); gl.uniform1fv(u['uDig[0]'], c.dig); gl.uniform3fv(u.uEye, eye); gl.uniform4f(u.uWarm, c.dials, c.radio, c.meter, 0);
      for (var i = 0; i < 3; i++) { var l = c.lamps[i]; cab.lamp.set([l.p[0], l.p[1], l.p[2], 0], i * 4); cab.tint.set([l.c[0], l.c[1], l.c[2], 0], i * 4); } gl.uniform4fv(u['uLamp[0]'], cab.lamp); gl.uniform4fv(u['uTint[0]'], cab.tint); elements(cab[what]);
    }
    // The mirror over the dash: the street behind, the traffic in it, and whoever is on the back seat.
    function behind(f) {
      var c = f.cab, s = Math.sin(c.h), q = Math.cos(c.h), at = [.02, 1.44, .40], asp = rear.w / rear.h, ty = .150, e = view([c.x + at[0] * q + at[2] * s, c.y + at[1], c.z + at[2] * q - at[0] * s], c.h + Math.PI + .10, -.105, 0, ty, asp, .2, 400), l;
      gl.activeTexture(gl.TEXTURE0 + UNITS.uRear); gl.bindTexture(gl.TEXTURE_2D, null); into(rear.f, rear.w, rear.h); use(e, f, rear.w, rear.h, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); interior(view(at, Math.PI + .10, -.105, 0, ty, asp, .2, 400).m, at, f, 'back'); l = city(e, 110, 0, 1, f); moving(0, false); if (ground) { gl.useProgram(prog.ground.p); elements(ground); } sky(e, f); lightsOn(l, e, 110, 0, .012);
    }
    // Where a spot in the city lands on the page: 0 to 1 from the top left, and how far off it is.
    function project(x, y, z) { if (!last) return null; var m = last.m, w = m[3] * x + m[7] * y + m[11] * z + m[15]; if (w < .5) return null; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w * .5 + .5, .5 - (m[1] * x + m[5] * y + m[9] * z + m[13]) / w * .5, w]; }
    // And back: the point on the ground under a spot on the page.
    function pick(u, v) { if (!last) return null; var a = u * 2 - 1, b = 1 - v * 2, l = last, d = [0, 1, 2].map(function (i) { return l.f[i] + l.r[i] * a * l.tx + l.u[i] * b * l.ty; }); if (d[1] > -.01) return null; var t = -l.e[1] / d[1]; return [l.e[0] + d[0] * t, l.e[2] + d[2] * t]; }
    return { gl: gl, cabin: cabin, seated: seated, ready: ready, resize: resize, add: add, picture: picture, gates: gates, panel: panel, draw: draw, project: project, pick: pick, clear: clear, stats: stats, cells: cells, movers: movers, chip: chip, soft: /swiftshader|llvmpipe|software|basic render/i.test(chip) };
  }
  root.Stage = { create: create, LEVELS: LEVELS };
})(typeof self !== 'undefined' ? self : globalThis);
