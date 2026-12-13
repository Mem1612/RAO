// Sandbox de gravedad: N cuerpos con física real sobre una malla que muestra cómo cada masa hunde el espacio.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const P = window.GravPhys, G = P.G;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const sci = (x, d = 2) => { if (!isFinite(x)) return '—'; if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e >= -2 && e < 6) return fmt(x, Math.max(0, d - Math.max(e, 0))); return fmt(x / 10 ** e, d) + ' × 10' + String(e).replace('-', '⁻').replace(/\d/g, (k) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[k]); };
const tfmt = (y) => { const s = Math.abs(y) * P.YR; if (s < 60) return fmt(s, 1) + ' s'; if (s < 3600) return fmt(s / 60, 1) + ' min'; if (s < 86400 * 2) return fmt(s / 3600, 1) + ' h'; if (Math.abs(y) < 2) return fmt(s / 86400, 1) + ' días'; if (Math.abs(y) < 1e4) return fmt(y, 1) + ' años'; return sci(y) + ' años'; };
const distfmt = (au) => au < 0.01 ? fmt(au * P.AU / 1000) + ' km' : fmt(au, au < 10 ? 3 : 1) + ' UA';
const massfmt = (m) => m >= 0.01 ? sci(m) + ' M☉' : m >= 1e-7 ? fmt(m / 3.003e-6, 3) + ' M⊕' : sci(m * P.MSUN) + ' kg';

const SB = { open: false, w: new P.World(), preset: 'interior', rate: 0.5, speed: 1, play: true, scale: 2, yaw: 0.5, pitch: 0.5, tx: 0, ty: 0, tz: 0,
  sel: null, follow: null, grid: true, zones: true, trails: true, boost: 'auto', mode: 'mirar', addType: 'rocoso', addMass: -5.5, addHow: 'orbita', lag: false, fps: 60, last: 0, trailsMap: new Map(), drag: null, ghost: null };

// ─── WebGL: malla, astros y estelas ─────────────────────────────────────────
const cv = $('#sbC'), ov = $('#sbO');
let gl, pMesh, pBody, pLine, meshBuf, meshN = 0, bodyBuf, lineBuf;
const VSM = `#version 300 es
in vec2 g; uniform mat4 uPV; uniform vec3 uC; uniform float uExt, uDepth, uSoft; uniform int uN; uniform vec4 uM[48];
out float vD; out float vF;
void main(){ vec2 p = uC.xz + g*uExt; float phi = 0.;
  for (int i=0;i<48;i++){ if (i>=uN) break; vec2 d = p - uM[i].xy; phi += uM[i].z * uM[i].w / sqrt(dot(d,d) + uM[i].w*uM[i].w); }
  float y = -uDepth*phi; vD = y; vF = length(g);
  gl_Position = uPV*vec4(p.x, uC.y + y, p.y, 1.); }`;
const FSM = `#version 300 es
precision mediump float; in float vD; in float vF; uniform vec3 uCol; uniform float uExtD; out vec4 o;
void main(){ float a = (1.-smoothstep(.55,1.,vF))*.55; o = vec4(mix(uCol, vec3(.95,.75,.45), clamp(-vD/uExtD,0.,1.)*.8), a); }`;
const VSB = `#version 300 es
in vec4 a; in vec4 c; uniform mat4 uPV; uniform float uPx; out vec4 vC; out float vR;
void main(){ vec4 q = uPV*vec4(a.xyz,1.); gl_Position = q; float r = a.w*uPx/q.w; gl_PointSize = clamp(r*2., 3., 220.); vR = r; vC = c; }`;
const FSB = `#version 300 es
precision mediump float; in vec4 vC; in float vR; out vec4 o;
void main(){ vec2 p = gl_PointCoord*2.-1.; float d = dot(p,p);
  if (vC.a > 1.5) { // agujero negro: disco negro con anillo de luz
    if (d>1.) discard; float ring = smoothstep(.55,.72,d)*(1.-smoothstep(.78,1.,d)); o = vec4(vec3(1.,.62,.28)*ring*1.4, 1.); if (d<.55) o = vec4(0.,0.,0.,1.); return; }
  if (vC.a > .5) { // estrella: núcleo brillante y halo
    float core = 1.-smoothstep(.0,.36,d), halo = exp(-d*3.)*.6; if (d>1.) discard; o = vec4(vC.rgb*(halo+core*1.2)+vec3(core*.4), max(core, halo)); return; }
  if (d>1.) discard; vec3 n = vec3(p.x, -p.y, sqrt(1.-d)); float l = .25+.85*max(dot(n, normalize(vec3(-.4,.6,.7))),0.); o = vec4(vC.rgb*l, 1.); }`;
const VSL = `#version 300 es
in vec4 a; uniform mat4 uPV; out float vA; void main(){ gl_Position = uPV*vec4(a.xyz,1.); vA = a.w; }`;
const FSL = `#version 300 es
precision mediump float; in float vA; uniform vec3 uCol; out vec4 o; void main(){ o = vec4(uCol, vA); }`;
function prog(vs, fs, names, attrs) { const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); (attrs || []).forEach((a, i) => gl.bindAttribLocation(p, i, a)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; for (const n of names) U[n] = gl.getUniformLocation(p, n); return { p, U }; }
function initGL() {
  gl = cv.getContext('webgl2', { antialias: true, alpha: false }); if (!gl) return false;
  pMesh = prog(VSM, FSM, ['uPV', 'uC', 'uExt', 'uDepth', 'uSoft', 'uN', 'uM', 'uCol', 'uExtD'], ['g']);
  pBody = prog(VSB, FSB, ['uPV', 'uPx'], ['a', 'c']); pLine = prog(VSL, FSL, ['uPV', 'uCol'], ['a']);
  // malla de líneas en [-1, 1]²
  const n = 96, v = []; for (let i = 0; i <= n; i++) { const s = i / n * 2 - 1; for (let j = 0; j < n; j++) { const a = j / n * 2 - 1, b = (j + 1) / n * 2 - 1; v.push(s, a, s, b, a, s, b, s); } }
  meshN = v.length / 2; meshBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
  bodyBuf = gl.createBuffer(); lineBuf = gl.createBuffer();
  return true;
}
// cámara: perspectiva mirando al objetivo desde (yaw, pitch); unidades de la escena = UA
function camera() {
  const W = cv.width, H = cv.height, asp = W / H, f = 1 / Math.tan(0.5 * 0.9), d = SB.scale * 2.2;
  const cy = Math.cos(SB.pitch), ex = SB.tx + d * cy * Math.sin(SB.yaw), ey = SB.ty + d * Math.sin(SB.pitch), ez = SB.tz + d * cy * Math.cos(SB.yaw);
  let zx = ex - SB.tx, zy = ey - SB.ty, zz = ez - SB.tz; const zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl;
  let xx = zz, xz = -zx; const xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl; const yx = zy * xz - 0, yy = zz * xx - zx * xz, yz = -zy * xx; // y = z × x
  const n = d * 0.002, fr = d * 40;
  const V = [xx, yx, zx, 0, 0, yy, zy, 0, xz, yz, zz, 0, -(xx * ex + xz * ez), -(yx * ex + yy * ey + yz * ez), -(zx * ex + zy * ey + zz * ez), 1];
  const Pm = [f / asp, 0, 0, 0, 0, f, 0, 0, 0, 0, (fr + n) / (n - fr), -1, 0, 0, 2 * fr * n / (n - fr), 0];
  const PV = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { let s = 0; for (let k = 0; k < 4; k++) s += Pm[k * 4 + j] * V[i * 4 + k]; PV[i * 4 + j] = s; }
  return { PV, eye: [ex, ey, ez], f, asp, d };
}
function project(C, x, y, z) { const m = C.PV, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Wc = m[3] * x + m[7] * y + m[11] * z + m[15];
  if (Wc <= 0) return null; return [(X / Wc * 0.5 + 0.5) * cv.clientWidth, (1 - (Y / Wc * 0.5 + 0.5)) * cv.clientHeight, Wc]; }
// rayo de la pantalla al plano y = 0
function toPlane(C, sx, sy) { const r = cv.getBoundingClientRect(), nx = (sx - r.left) / r.width * 2 - 1, ny = 1 - (sy - r.top) / r.height * 2;
  const e = C.eye; let zx = e[0] - SB.tx, zy = e[1] - SB.ty, zz = e[2] - SB.tz; const zl = Math.hypot(zx, zy, zz); zx /= zl; zy /= zl; zz /= zl;
  let xx = zz, xz = -zx; const xl = Math.hypot(xx, xz) || 1; xx /= xl; xz /= xl; const yx = zy * xz, yy = zz * xx - zx * xz, yz = -zy * xx;
  const dx = nx * C.asp / C.f * xx + ny / C.f * yx - zx, dy = ny / C.f * yy - zy, dz = nx * C.asp / C.f * xz + ny / C.f * yz - zz;
  // el rayo se cruza con la malla curva: se busca el cambio de signo de (altura del rayo − altura de la malla) y se afina por bisección
  const f = (t) => e[1] + t * dy - lift(e[0] + t * dx, e[2] + t * dz), tmax = C.d * 12; let t0 = 0, f0 = f(0), t1 = -1;
  for (let k = 1; k <= 200; k++) { const t = tmax * k / 200, ft = f(t); if (ft <= 0) { t1 = t; break; } t0 = t; f0 = ft; }
  if (t1 < 0) return null;
  for (let k = 0; k < 30; k++) { const tm = (t0 + t1) / 2; if (f(tm) > 0) t0 = tm; else t1 = tm; }
  return [e[0] + t1 * dx, 0, e[2] + t1 * dz]; }
function visR(b) { // radio que se dibuja: real, agrandado o con un mínimo en píxeles
  if (SB.solar) { const km = b.r * P.AU / 1000; return SB.scale * (b.name === 'Sol' ? 0.022 : 0.005 + 0.0035 * Math.log10(Math.max(km, 1000) / 1000)); }
  const k = SB.boost === 'real' ? 1 : SB.boost === 'auto' ? 0 : +SB.boost;
  if (b.type === 'agujero') return Math.max(b.r * 2.6 * Math.max(k, 1), SB.scale * 0.012);
  if (k === 0) return Math.max(b.r, SB.scale * (P.TYPES[b.type] && P.TYPES[b.type].glow ? 0.02 : b.fragment ? 0.004 : 0.008) * Math.min(1, 0.6 + Math.log10(1 + b.m / 3e-6) * 0.15));
  return b.r * k;
}
let WELLS = [];
function wells() { const top = [...SB.w.B].sort((a, b) => b.m - a.m).slice(0, 48), mmax = top.length ? top[0].m : 1;
  WELLS = top.map((b) => { const wgt = Math.pow(b.m / mmax, 0.3); return [b.x, b.z, wgt, Math.max(visR(b) * 2, SB.scale * (0.035 + 0.2 * wgt))]; }); }
function lift(x, z) { if (!SB.grid) return 0; let phi = 0; for (const w of WELLS) { const dx = x - w[0], dz = z - w[1]; phi += w[2] * w[3] / Math.sqrt(dx * dx + dz * dz + w[3] * w[3]); } return -SB.scale * 0.5 * phi; }
function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2) * (window.RAOQ ? window.RAOQ.scale() : 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  gl.viewport(0, 0, W, H); gl.clearColor(0.105, 0.12, 0.155, 1); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const C = camera(), B = SB.w.B; wells();
  // malla: profundidad ∝ log(1 + Φ/Φ0) para que se vean a la vez el pozo del Sol y el de un planeta
  if (SB.grid) {
    // pozo de cada astro: profundidad ∝ (m/m_max)^0,3 (comprimida para que se vean juntos el del Sol y el de un planeta)
    const M = new Float32Array(48 * 4), top = WELLS; top.forEach((w, i) => M.set(w, i * 4));
    gl.useProgram(pMesh.p); const U = pMesh.U;
    gl.uniformMatrix4fv(U.uPV, false, C.PV); gl.uniform3f(U.uC, SB.tx, 0, SB.tz); gl.uniform1f(U.uExt, SB.scale * 2.6);
    gl.uniform1f(U.uDepth, SB.scale * 0.5); gl.uniform1f(U.uSoft, 1); gl.uniform1i(U.uN, top.length); gl.uniform4fv(U.uM, M);
    gl.uniform3f(U.uCol, .42, .5, .62); gl.uniform1f(U.uExtD, SB.scale * 0.4);
    gl.bindBuffer(gl.ARRAY_BUFFER, meshBuf); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.LINES, 0, meshN);
  }
  // estelas
  if (SB.trails) {
    const seg = [];
    for (const b of B) { const tr = SB.trailsMap.get(b.id); if (!tr || tr.length < 2) continue; for (let i = 1; i < tr.length; i++) { const a0 = (i - 1) / tr.length, a1 = i / tr.length; seg.push(tr[i - 1][0], tr[i - 1][1] + lift(tr[i - 1][0], tr[i - 1][2]), tr[i - 1][2], a0 * .7, tr[i][0], tr[i][1] + lift(tr[i][0], tr[i][2]), tr[i][2], a1 * .7); } }
    if (seg.length) { gl.useProgram(pLine.p); gl.uniformMatrix4fv(pLine.U.uPV, false, C.PV); gl.uniform3f(pLine.U.uCol, .75, .82, .95);
      gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.LINES, 0, seg.length / 4); }
  }
  if (SB.solar && SS.orbits && SS.lines.length) { const seg = []; for (const L of SS.lines) for (let i = 1; i < L.length; i++) seg.push(L[i - 1][0], L[i - 1][1] + lift(L[i - 1][0], L[i - 1][2]), L[i - 1][2], .35, L[i][0], L[i][1] + lift(L[i][0], L[i][2]), L[i][2], .35);
    gl.useProgram(pLine.p); gl.uniformMatrix4fv(pLine.U.uPV, false, C.PV); gl.uniform3f(pLine.U.uCol, .6, .7, .85); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(seg), gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.LINES, 0, seg.length / 4); }
  // astros como esferas dibujadas en un punto (rápido para cientos)
  const arr = new Float32Array(B.length * 8);
  B.forEach((b, i) => { const st = P.TYPES[b.type] && P.TYPES[b.type].glow ? 1 : 0, c = b.color || [.7, .7, .7];
    arr.set([b.x, b.y + lift(b.x, b.z) + visR(b) * 0.6, b.z, visR(b), c[0], c[1], c[2], b.type === 'agujero' ? 2 : st], i * 8); });
  gl.useProgram(pBody.p); gl.uniformMatrix4fv(pBody.U.uPV, false, C.PV); gl.uniform1f(pBody.U.uPx, C.f * H / 2);
  gl.bindBuffer(gl.ARRAY_BUFFER, bodyBuf); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
  gl.drawArrays(gl.POINTS, 0, B.length); gl.disableVertexAttribArray(1);
  overlay(C);
}
// capa 2D: nombres, zonas de influencia (Hill), radio de marea del seleccionado y la flecha de lanzamiento
function overlay(C) {
  const w = ov.clientWidth, h = ov.clientHeight, dp = Math.min(devicePixelRatio || 1, 2);
  if (ov.width !== Math.round(w * dp)) { ov.width = Math.round(w * dp); ov.height = Math.round(h * dp); }
  const g = ov.getContext('2d'); g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, w, h);
  const ring = (cx, cy, cz, r, col, dash) => { g.strokeStyle = col; g.setLineDash(dash || []); g.beginPath(); let first = true;
    for (let k = 0; k <= 48; k++) { const a = k / 48 * Math.PI * 2, p = project(C, cx + r * Math.cos(a), cy, cz + r * Math.sin(a)); if (!p) { first = true; continue; } first ? g.moveTo(p[0], p[1]) : g.lineTo(p[0], p[1]); first = false; } g.stroke(); g.setLineDash([]); };
  g.lineWidth = 1;
  if (SB.zones) for (const b of SB.w.B) { if (b.fragment || b.m < 1e-9) continue; const o = SB.w.orbit(b); if (!o || !o.bound || !o.hill) continue; const yy = b.y + lift(b.x, b.z); const p = project(C, b.x, yy, b.z); if (!p) continue;
    const pr = project(C, b.x + o.hill, yy, b.z); if (pr && Math.abs(pr[0] - p[0]) > 3) ring(b.x, yy, b.z, o.hill, 'rgba(140,200,255,.45)', [4, 4]); }
  if (SB.sel && !SB.sel.dead) { const b = SB.sel, o = SB.w.orbit(b);
    if (o) { const rt = 1.5 * b.r * Math.cbrt(o.P.m / b.m); if (b.type !== 'agujero' && rt > o.P.r) ring(o.P.x, o.P.y + lift(o.P.x, o.P.z), o.P.z, rt, 'rgba(255,140,90,.7)', [2, 3]); }
    const p = project(C, b.x, b.y + lift(b.x, b.z), b.z); if (p) { g.strokeStyle = '#f2b35b'; g.lineWidth = 1.5; g.beginPath(); g.arc(p[0], p[1], 10, 0, 7); g.stroke(); } }
  g.font = '12px system-ui, sans-serif'; g.textBaseline = 'middle';
  const named = SB.w.B.filter((b) => b.name).sort((a, b) => (b === SB.sel) - (a === SB.sel) || b.m - a.m).slice(0, 14), placed = [];
  for (const b of named) { const p = project(C, b.x, b.y + lift(b.x, b.z), b.z); if (!p || p[0] < 0 || p[0] > w || p[1] < 0 || p[1] > h) continue;
    const x0 = p[0] + 9, y0 = p[1] - 9, bw = g.measureText(b.name).width; // sin encimar etiquetas: gana el elegido y después el de más masa
    if (placed.some((r) => x0 < r[0] + r[2] + 4 && x0 + bw + 4 > r[0] && Math.abs(y0 - r[1]) < 14)) continue; placed.push([x0, y0, bw]);
    g.fillStyle = 'rgba(230,232,240,.85)'; g.fillText(b.name, x0, y0); }
  if (SB.ghost) { const gh = SB.ghost, p = project(C, gh.x, lift(gh.x, gh.z), gh.z); if (p) { g.fillStyle = 'rgba(242,179,91,.9)'; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill();
    if (gh.vx !== undefined) { const q = project(C, gh.x + gh.ax, lift(gh.x + gh.ax, gh.z + gh.az), gh.z + gh.az); if (q) { g.strokeStyle = gh.esc ? '#ff8a6a' : '#f2b35b'; g.lineWidth = 2; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.fillStyle = g.strokeStyle; g.fillText(gh.label, q[0] + 8, q[1]); } } } }
  // escala (no tiene sentido con las distancias comprimidas del sistema solar)
  if (SB.solar && SS.comp) return;
  const s0 = project(C, SB.tx, 0, SB.tz), s1 = project(C, SB.tx + niceLen(), 0, SB.tz);
  if (s0 && s1) { const L = Math.abs(s1[0] - s0[0]); g.strokeStyle = 'rgba(230,232,240,.6)'; g.lineWidth = 2; const y = h - (innerWidth < 860 ? 196 : 76); g.beginPath(); g.moveTo(14, y); g.lineTo(14 + L, y); g.stroke(); g.fillStyle = 'rgba(230,232,240,.75)'; g.fillText(distfmt(niceLen()), 18 + L, y); }
}
function niceLen() { const t = SB.scale * 0.4, e = Math.pow(10, Math.floor(Math.log10(t))), m = t / e; return (m < 2 ? 1 : m < 5 ? 2 : 5) * e; }

// ─── Modo "Sistema solar real": posiciones de JPL para cualquier fecha ─────────
const EPH = window.Ephem, ANA = { Sol: 'sol', Mercurio: 'mercurio', Venus: 'venus', Tierra: 'tierra', Luna: 'luna', Marte: 'marte', 'Júpiter': 'jupiter', Saturno: 'saturno', Urano: 'urano', Neptuno: 'neptuno', 'Plutón': 'pluton' };
const SS = { jd: 0, dps: 5, comp: true, orbits: true, lines: [] };
const disp = (p) => { const X = p[0], Y = p[1], Z = p[2]; if (!SS.comp) return [X, Z, -Y]; const r = Math.hypot(X, Y, Z) || 1e-9, k = 4 * Math.sqrt(r) / r; return [X * k, Z * k, -Y * k]; };
function solarWorld() {
  const w = new P.World(); w.add({ type: 'estrella', m: 1, name: 'Sol' });
  for (const pl of P.PLANETS) w.add({ name: pl[0], m: pl[1], type: pl[8], color: pl[9] });
  w.add({ name: 'Luna', type: 'luna', m: 3.694e-8 }); w.add({ name: 'Plutón', type: 'luna', m: 6.55e-9, color: [.85, .72, .6] });
  return w;
}
function solarPlace() {
  const pos = EPH.all(SS.jd), E = pos.Tierra;
  for (const b of SB.w.B) {
    if (b.name === 'Sol') { b.x = b.y = b.z = 0; continue; }
    let q = pos[b.name]; if (!q) continue;
    if (b.name === 'Luna' && SS.comp) { const d = [q[0] - E[0], q[1] - E[1], q[2] - E[2]], L = Math.hypot(...d), de = disp(E), k = 0.06 * SB.scale / L; b.x = de[0] + d[0] * k; b.y = de[1] + d[2] * k; b.z = de[2] - d[1] * k; continue; }
    const v = disp(q); b.x = v[0]; b.y = v[1]; b.z = v[2];
  }
}
function solarOrbits() { SS.lines = [];
  for (const n of Object.keys(EPH.EL)) { const el = EPH.EL[n][0], T = 365.25 * Math.pow(el[0], 1.5), pts = [];
    for (let k = 0; k <= 160; k++) pts.push(disp(EPH.helio(n === 'Tierra' ? 'Tierra' : n, SS.jd + T * k / 160)));
    SS.lines.push(pts); } }
function solarTrue(name, jd) { if (name === 'Sol') return [0, 0, 0]; const a = EPH.all(jd)[name]; return a; }
function toSandbox() { // las posiciones y velocidades reales de hoy pasan al sandbox para alterarlas
  const w = new P.World(), j = SS.jd, sc = (p) => [p[0], p[2], -p[1]];
  w.add({ type: 'estrella', m: 1, name: 'Sol' });
  const list = P.PLANETS.map((p) => ({ name: p[0], m: p[1], type: p[8], color: p[9] })).concat([{ name: 'Luna', m: 3.694e-8, type: 'luna' }]);
  for (const o of list) { const a = sc(solarTrue(o.name, j - 0.5)), b = sc(solarTrue(o.name, j + 0.5)), c = sc(solarTrue(o.name, j));
    w.add(Object.assign(o, { x: c[0], y: c[1], z: c[2], vx: (b[0] - a[0]) * 365.25, vy: (b[1] - a[1]) * 365.25, vz: (b[2] - a[2]) * 365.25 })); }
  w.recenter(); SB.pending = { w, name: 'Sistema solar del ' + dateStr(j) };
  window.RAO.go('sb');
}
const dateStr = (j) => new Date((j - 2440587.5) * 86400000).toLocaleDateString('es-AR', { day: 'numeric', month: 'long', year: 'numeric' });
const JUMPS = [['Hoy', null], ['Oposición de Marte (16/1/2025)', '2025-01-16'], ['Oposición de Júpiter (7/12/2024)', '2024-12-07'], ['Oposición de Saturno (8/9/2024)', '2024-09-08'], ['Conjunción inferior de Venus (23/3/2025)', '2025-03-23'], ['Perihelio de la Tierra (4/1/2025)', '2025-01-04']];

// ─── Simulación y estelas ───────────────────────────────────────────────────
function load(id) {
  const pr = P.PRESETS.find((p) => p.id === id) || P.PRESETS[0];
  SB.w = new P.World(); const o = pr.make(SB.w) || {}; SB.preset = pr.id; SB.rate = o.rate || 0.5; SB.speed = 1; SB.scale = o.scale || 3; SB.sel = null; SB.trailsMap.clear(); SB.w.gr = true;
  SB.follow = o.focus ? SB.w.B.find((b) => b.id === o.focus) : null; SB.recenter = !!o.recenter; if (o.recenter) SB.w.recenter();
  const t = SB.follow || com(); SB.tx = t.x; SB.ty = 0; SB.tz = t.z; SB.play = true; SB.pitch = 0.5; $('#sbSpeed').value = '1';
  SB.w.log(pr.n + ': ' + pr.why.split('. ')[0] + '.', 'info'); panel(); syncPlay();
}
function com() { let M = 0, x = 0, y = 0, z = 0; for (const b of SB.w.B) { M += b.m; x += b.m * b.x; y += b.m * b.y; z += b.m * b.z; } return M ? { x: x / M, y: y / M, z: z / M } : { x: 0, y: 0, z: 0 }; }
function step(dtReal) {
  const span = SB.rate * SB.speed * dtReal, N = SB.w.B.length, budget = Math.max(20, Math.min(4000, Math.round(1.5e6 / Math.max(1, N * N))));
  const nEv = SB.w.events.length, done = SB.w.advance(span, budget);
  SB.lag = done < span * 0.98;
  if (SB.w.events.length !== nEv) { const e = SB.w.events[SB.w.events.length - 1]; if (e.kind !== 'info') toast(e.text); panelSoon(); }
  if (SB.sel && SB.sel.dead) SB.sel = null; if (SB.follow && SB.follow.dead) SB.follow = null;
  // estelas: un punto cada cierto avance angular aproximado
  for (const b of SB.w.B) { let tr = SB.trailsMap.get(b.id); if (!tr) { tr = []; SB.trailsMap.set(b.id, tr); }
    const last = tr[tr.length - 1]; if (!last || Math.hypot(b.x - last[0], b.y - last[1], b.z - last[2]) > SB.scale * 0.006) { tr.push([b.x, b.y, b.z]); if (tr.length > (b.fragment ? 50 : 220)) tr.shift(); } }
  if (SB.trailsMap.size > SB.w.B.length * 2) { const ids = new Set(SB.w.B.map((b) => b.id)); for (const k of SB.trailsMap.keys()) if (!ids.has(k)) SB.trailsMap.delete(k); }
}
function loop(now) {
  if (!SB.open) return;
  const dt = Math.min(0.05, (now - (SB.last || now)) / 1000); SB.last = now; if (dt > 0) { SB.fps = SB.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(SB.fps); }
  if (SB.solar) { if (SB.play) SS.jd += SS.dps * dt; solarPlace(); } else if (SB.play) step(dt);
  if (innerWidth < 860) { const pn = $('#sbPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, bar = $('#sbBar'); if (bar._b !== bb) { bar._b = bb; bar.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#sbBar').style.bottom) $('#sbBar').style.bottom = '';
  const t = SB.follow && !SB.follow.dead ? SB.follow : SB.lockCom ? com() : null;
  if (t) { SB.tx += (t.x - SB.tx) * 0.2; SB.ty = 0; SB.tz += (t.z - SB.tz) * 0.2; }
  try { draw(); } catch (e) { console.error(e); }
  if ((SB._pt = (SB._pt || 0) + dt) > 0.4) { SB._pt = 0; if (SB.solar) solarLive(); else live(); }
  requestAnimationFrame(loop);
}

// ─── Panel ────────────────────────────────────────────────────────────────
const row = (k, l, v) => `<div class="row"><span>${l}</span><b>${v}</b>${k ? `<button class="q" data-q="${k}">?</button>` : ''}</div>`;
function selHTML() {
  const b = SB.sel; if (!b || b.dead) return '<p class="note">Tocá un astro para ver sus números, seguirlo con la cámara o borrarlo.</p>';
  const o = SB.w.orbit(b), v = Math.hypot(b.vx, b.vy, b.vz);
  let h = `<h3 class="sbh">${b.name || P.TYPES[b.type].n}</h3>` + row('', 'Tipo', P.TYPES[b.type].n) + row('', 'Masa', massfmt(b.m)) + row('', 'Radio', b.type === 'agujero' ? fmt(b.r * P.AU / 1000, 1) + ' km (horizonte)' : distfmt(b.r));
  if (o) { h += row('', 'Gira alrededor de', o.P.name || P.TYPES[o.P.type].n) + row('', 'Distancia', distfmt(o.r)) + row('', 'Velocidad relativa', P.fmtV(o.v)) + row('sbEsc', 'Velocidad de escape ahí', P.fmtV(o.vesc))
    + row('sbBound', 'Estado', o.bound ? 'ligado (en órbita)' : '<span style="color:#ff8a6a">escapa</span>');
    if (o.bound) h += row('sbA', 'Semieje mayor', distfmt(o.a)) + row('sbE', 'Excentricidad', fmt(o.e, 3)) + row('', 'Período', tfmt(o.T)) + row('', 'Punto más cercano', distfmt(o.peri)) + (o.hill ? row('sbHill', 'Zona de influencia (Hill)', distfmt(o.hill)) : '');
    if (b.type !== 'agujero') { const rt = 1.5 * b.r * Math.cbrt(o.P.m / b.m); h += row('sbRt', 'Radio de marea de ' + (o.P.name || 'su centro'), distfmt(rt)); } }
  else h += row('', 'Velocidad', P.fmtV(v));
  return h;
}
const actHTML = () => SB.sel && !SB.sel.dead ? `<div class="chips"><button data-a="seguir">${SB.follow === SB.sel ? 'Dejar de seguir' : 'Seguir'}</button><button data-a="empujar">Empujar +10 %</button><button data-a="frenar">Frenar −10 %</button><button data-a="borrar">Borrar</button></div>` : '';
// solo se reescriben los números; los botones quedan quietos para que ningún toque se pierda
function live() { const s = $('#sbSel'); if (s) { if (SB._selShown !== (SB.sel && !SB.sel.dead ? SB.sel.id : 0)) panel(); else s.innerHTML = selHTML(); } const t = $('#sbTimeL'); if (t) t.textContent = tfmt(SB.w.t) + (SB.lag ? ' · al límite' : '');
  const e = $('#sbEv'); if (e) e.innerHTML = evHTML(); }
function evHTML() { const ev = SB.w.events.slice(-8).reverse(); return ev.length ? ev.map((e) => `<p class="note"><b>${tfmt(e.t)}</b> · ${e.text}</p>`).join('') : '<p class="note">Todavía no pasó nada notable.</p>'; }
function solarSelHTML() {
  const b = SB.sel; if (!b) return '<p class="note">Tocá un planeta para ver dónde está hoy y entrar a su interior.</p>';
  const tp = solarTrue(b.name, SS.jd), E = solarTrue('Tierra', SS.jd), rS = Math.hypot(...tp), rE = Math.hypot(tp[0] - E[0], tp[1] - E[1], tp[2] - E[2]);
  let h = `<h3 class="sbh">${b.name}</h3>` + (b.name !== 'Sol' ? row('', 'Distancia al Sol', distfmt(rS)) : '') + (b.name !== 'Tierra' ? row('', 'Distancia a la Tierra', distfmt(rE)) + row('sbLuz', 'La luz tarda', tfmt(rE * 499.005 / P.YR)) : '');
  const el = EPH.EL[b.name]; if (el) h += row('sbA', 'Semieje mayor', distfmt(el[0][0])) + row('sbE', 'Excentricidad', fmt(el[0][1], 4)) + row('', 'Período', tfmt(Math.pow(el[0][0], 1.5)));
  if (ANA[b.name]) h += `<div class="chips"><button data-a="ana">Ver por dentro</button></div>`;
  return h;
}
function solarLive() { const s = $('#sbSel'); if (s) s.innerHTML = solarSelHTML(); const t = $('#sbTimeL'); if (t) t.textContent = dateStr(SS.jd); }
function solarPanel() {
  const tab = SB.tab === 'fecha' ? 'fecha' : 'astro';
  let h = `<div class="tabs sbtabs">${[['astro', 'Planeta'], ['fecha', 'Fecha']].map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (tab === 'astro') h += `<div id="sbSel">${solarSelHTML()}</div>`;
  else h += `<p>Posiciones calculadas con los elementos orbitales aproximados de JPL (válidos de 1800 a 2050, error de minutos de arco) y una teoría simple de la Luna.</p>
    <div class="ctl"><label>Ir a una fecha</label><input id="ssDate" type="date" value="${new Date((SS.jd - 2440587.5) * 86400000).toISOString().slice(0, 10)}"></div>
    <h4>Saltar a</h4><div class="chips" id="ssJumps">${JUMPS.map(([n, d], i) => `<button data-j="${i}">${n}</button>`).join('')}</div>
    <p class="note">En una oposición, la Tierra pasa entre el Sol y el planeta: quedan alineados y el planeta se ve toda la noche.</p>`;
  h += `<h4>Alterarlo</h4><p class="note">Pasá los planetas con sus posiciones y velocidades de esta fecha al sandbox y agregales lo que quieras.</p><div class="chips"><button data-a="tosb">Llevar al sandbox</button></div>
    <h4>Escala</h4><p class="note">${SS.comp ? 'Distancias comprimidas (r → √r) para que entren todos; la distancia de la Luna está agrandada.' : 'Distancias reales: los planetas interiores quedan amontonados cerca del Sol.'} Los tamaños de los astros siempre están agrandados.</p>
    <h4>Fuentes</h4><ul class="src"><li>JPL, "Approximate Positions of the Planets"</li></ul>`;
  const el = $('#sbBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y;
  $('#ssScale').textContent = SS.comp ? 'Escala: comprimida' : 'Escala: real'; $('#ssOrb').classList.toggle('on', SS.orbits); $('#sbGrid').classList.toggle('on', SB.grid);
}
function panel() {
  if (SB.solar) return solarPanel();
  const pr = P.PRESETS.find((p) => p.id === SB.preset), tab = SB.tab || 'sit';
  let h = `<div class="tabs sbtabs">${[['sit', 'Situación'], ['astro', 'Astro'], ['add', 'Agregar'], ['fis', 'Física']].map(([k, n]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (tab === 'sit') h += `<h3 class="sbh">${pr.n}</h3><p>${pr.why}</p><h4>Lo que pasó</h4><div id="sbEv">${evHTML()}</div>`;
  if (tab === 'astro') { h += `<div id="sbSel">${selHTML()}</div><div id="sbAct">${actHTML()}</div>`; SB._selShown = SB.sel && !SB.sel.dead ? SB.sel.id : 0; }
  if (tab === 'add') { const TY = ['estrella', 'enana_roja', 'enana_blanca', 'neutrones', 'agujero', 'gigante', 'hielo', 'rocoso', 'luna', 'asteroide'];
    h += `<p class="note">Elegí qué agregar y tocá un lugar de la malla. Con "Lanzar", arrastrá desde ese lugar para darle velocidad: la flecha se pone roja cuando alcanza para escapar.</p>
    <div class="chips" id="sbTypes">${TY.map((t) => `<button data-t="${t}" class="${SB.addType === t ? 'on' : ''}">${P.TYPES[t].n}</button>`).join('')}</div>
    <div class="ctl"><label>Masa <span id="sbMv">${massfmt(10 ** SB.addMass)}</span></label><input id="sbMass" type="range" min="-12" max="7" step="0.05" value="${SB.addMass}"></div>
    <div class="chips" id="sbHow"><button data-h="orbita" class="${SB.addHow === 'orbita' ? 'on' : ''}">Órbita circular</button><button data-h="lanzar" class="${SB.addHow === 'lanzar' ? 'on' : ''}">Lanzar</button><button data-h="quieto" class="${SB.addHow === 'quieto' ? 'on' : ''}">Quieto</button></div>
    <p class="note">Masas de referencia: Luna 3,7 × 10⁻⁸ M☉, Tierra 3 × 10⁻⁶ M☉, Júpiter ≈0,001 M☉, Sol 1 M☉.</p>`; }
  if (tab === 'fis') h += `<div class="ctl sw"><label><input type="checkbox" id="sbGR" ${SB.w.gr ? 'checked' : ''}> Corrección relativista</label><button class="q" data-q="sbGR">?</button></div>
    <div class="ctl sw"><label><input type="checkbox" id="sbCol" ${SB.w.collide ? 'checked' : ''}> Choques</label><button class="q" data-q="sbCol">?</button></div>
    <div class="ctl"><label>Material en los choques <button class="q" data-q="sbMat">?</button></label><div class="chips" id="sbMat"><button data-c="1.9" class="${SB.w.cstar === 1.9 ? 'on' : ''}">Planetas (fluidos)</button><button data-c="5" class="${SB.w.cstar === 5 ? 'on' : ''}">Planetesimales (sólidos)</button></div></div>
    <div class="ctl"><label>Tamaños dibujados <button class="q" data-q="sbBoost">?</button></label><select id="sbBoost">${[['auto', 'Visibles (recomendado)'], ['real', 'Reales'], ['10', '×10'], ['100', '×100'], ['1000', '×1000']].map(([v, n]) => `<option value="${v}" ${SB.boost === v ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
    <div class="ctl sw"><label><input type="checkbox" id="sbLock" ${SB.lockCom ? 'checked' : ''}> Cámara en el centro de masa</label></div>
    <h4>Modo exacto alrededor de un agujero que gira</h4><p class="note">Acá la gravedad es Newton con corrección relativista. Para órbitas exactas de Kerr, el proceso de Penrose y la forma exacta del espacio:</p>
    <div class="chips"><button data-a="exorb">Órbitas exactas y Penrose</button><button data-a="exfun">Forma exacta del espacio</button></div>`;
  h += `<h4>Fuentes</h4><ul class="src"><li>Leinhardt y Stewart 2012, ApJ (choques)</li><li>GRAVITY 2020, A&A (precesión de S2)</li><li>Chenciner y Montgomery 2000 (figura ocho)</li><li>JPL, elementos orbitales aproximados de los planetas</li></ul>`;
  const el = $('#sbBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y;
  $('#sbPick').textContent = pr.n + ' ▾';
  $('#sbAdd').classList.toggle('on', SB.mode === 'agregar');
  for (const [id, k] of [['#sbGrid', 'grid'], ['#sbZones', 'zones'], ['#sbTrails', 'trails']]) $(id).classList.toggle('on', SB[k]);
}
let pT = 0; function panelSoon() { clearTimeout(pT); pT = setTimeout(panel, 120); }
function syncPlay() { $('#sbPlay').textContent = SB.play ? '❚❚' : '▶'; }
let tT = 0; function toast(t) { const e = $('#toast'); if (!e) return; e.textContent = t; e.hidden = false; clearTimeout(tT); tT = setTimeout(() => (e.hidden = true), 3200); }
function presetList() { let h = '', g = ''; for (const p of P.PRESETS) { if (p.g !== g) { if (g) h += '</div>'; g = p.g; h += `<h4>${g}</h4><div class="chips">`; } h += `<button data-p="${p.id}" class="${p.id === SB.preset ? 'on' : ''}">${p.n}</button>`; } $('#sbListIn').innerHTML = h + '</div>'; }

// ─── Interacción ──────────────────────────────────────────────────────────
const host = $('#sb'), pts = new Map(); let pinch = null, drag = null;
function pickBody(sx, sy) { const C = camera(), r = cv.getBoundingClientRect(); let best = null, bd = 22;
  for (const b of SB.w.B) { const p = project(C, b.x, b.y + lift(b.x, b.z), b.z); if (!p) continue; const d = Math.hypot(p[0] + r.left - sx, p[1] + r.top - sy); if (d < bd) { bd = d; best = b; } } return best; }
function addAt(x, z, vel) {
  const m = 10 ** SB.addMass, t = SB.addType, nb = { type: t, m, x, y: 0, z, vx: 0, vy: 0, vz: 0, name: '' };
  const pr = SB.w.primary(Object.assign({}, nb, { m })) || [...SB.w.B].sort((a, b) => b.m - a.m)[0];
  if (pr) { nb.vx = pr.vx; nb.vz = pr.vz; }
  if (SB.addHow === 'orbita' && pr) { const dx = x - pr.x, dz = z - pr.z, r = Math.hypot(dx, dz), v = Math.sqrt(G * (pr.m + m) / r); nb.vx += -dz / r * v * -1; nb.vz += dx / r * v * -1; }
  if (SB.addHow === 'lanzar' && vel) { nb.vx += vel[0]; nb.vz += vel[1]; }
  const b = SB.w.add(nb); b.name = P.TYPES[t].n + ' ' + (SB.w.B.filter((o) => o.type === t).length);
  SB.w.log(`Agregaste ${b.name} (${massfmt(m)})`, 'info'); SB.sel = b; panelSoon();
}
function launchVel(x, z, ex, ez) { // arrastrar 1/4 del campo visual = velocidad circular en ese punto
  const pr = [...SB.w.B].sort((a, b) => b.m / ((a.x - x) ** 2 + (a.z - z) ** 2 + 1e-12) - a.m / ((b.x - x) ** 2 + (b.z - z) ** 2 + 1e-12))[0];
  const r = pr ? Math.max(Math.hypot(x - pr.x, z - pr.z), 1e-9) : 1, vc = pr ? Math.sqrt(G * pr.m / r) : 1, k = vc / (SB.scale * 0.5);
  const vx = (ex - x) * k, vz = (ez - z) * k, v = Math.hypot(vx, vz), vesc = vc * Math.SQRT2;
  return { v: [vx, vz], label: `${P.fmtV(v)} · ${fmt(v / vc, 2)} × circular${v >= vesc ? ' · escapa' : ''}`, esc: v >= vesc };
}
host.addEventListener('pointerdown', (e) => { if (e.target !== ov && e.target !== cv) return; pts.set(e.pointerId, e);
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), s: SB.scale }; drag = null; SB.ghost = null; return; }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY };
  if (SB.mode === 'agregar') { const p = toPlane(camera(), e.clientX, e.clientY); if (p && Math.hypot(p[0] - SB.tx, p[2] - SB.tz) < SB.scale * 8) { drag.add = p; SB.ghost = { x: p[0], z: p[2] }; } else toast('Tocá sobre la malla para poner el astro'); } });
host.addEventListener('pointermove', (e) => { if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
  if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; SB.scale = Math.min(5e4, Math.max(1e-5, pinch.s * pinch.d / Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)))); return; }
  if (!drag || drag.id !== e.pointerId) return;
  if (drag.add) { if (SB.addHow === 'lanzar') { const p = toPlane(camera(), e.clientX, e.clientY); if (p) { const L = launchVel(drag.add[0], drag.add[2], p[0], p[2]); SB.ghost = { x: drag.add[0], z: drag.add[2], vx: 1, ax: p[0] - drag.add[0], az: p[2] - drag.add[2], label: L.label, esc: L.esc }; } } return; }
  SB.yaw -= (e.clientX - drag.x) * 0.006; SB.pitch = Math.max(0.05, Math.min(1.55, SB.pitch + (e.clientY - drag.y) * 0.006)); drag.x = e.clientX; drag.y = e.clientY; });
const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
  if (drag && drag.id === e.pointerId) {
    const moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0);
    if (drag.add) { const p = toPlane(camera(), e.clientX, e.clientY); let vel = null; if (SB.addHow === 'lanzar' && p && moved > 6) vel = launchVel(drag.add[0], drag.add[2], p[0], p[2]).v; addAt(drag.add[0], drag.add[2], vel); SB.ghost = null; }
    else if (moved < 8) { const b = pickBody(e.clientX, e.clientY); SB.sel = b; if (b) { SB.tab = 'astro'; if (innerWidth < 860) $('#sbPanel').classList.remove('closed'); } panel(); }
    drag = null; } };
host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
host.addEventListener('wheel', (e) => { if (e.target !== ov && e.target !== cv) return; e.preventDefault(); SB.scale = Math.min(5e4, Math.max(1e-5, SB.scale * Math.exp(e.deltaY * 0.0012))); }, { passive: false });
$('#sbPlay').addEventListener('click', () => { SB.play = !SB.play; syncPlay(); });
$('#ssScale').addEventListener('click', () => { SS.comp = !SS.comp; SB.scale = SS.comp ? 32 : 40; solarOrbits(); panel(); });
$('#ssOrb').addEventListener('click', () => { SS.orbits = !SS.orbits; panel(); });
$('#ssSpeed').addEventListener('change', (e) => { SS.dps = +e.target.value; });
$('#ssToday').addEventListener('click', () => { SS.jd = EPH.jd(new Date()); solarOrbits(); solarLive(); });
$('#sbSpeed').addEventListener('change', (e) => { SB.speed = +e.target.value; });
$('#sbReset').addEventListener('click', () => load(SB.preset));
$('#sbPick').addEventListener('click', () => { presetList(); $('#sbList').hidden = false; });
$('#sbListClose').addEventListener('click', () => ($('#sbList').hidden = true));
$('#sbListIn').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; $('#sbList').hidden = true; load(b.dataset.p); });
$('#sbAdd').addEventListener('click', () => { SB.mode = SB.mode === 'agregar' ? 'mirar' : 'agregar'; if (SB.mode === 'agregar') SB.tab = 'add'; panel(); if (SB.mode === 'agregar' && innerWidth < 860) $('#sbPanel').classList.add('closed'); toast(SB.mode === 'agregar' ? 'Tocá la malla para poner el astro' : 'Modo mirar'); });
$('#sbGrid').addEventListener('click', () => { SB.grid = !SB.grid; panel(); });
$('#sbZones').addEventListener('click', () => { SB.zones = !SB.zones; panel(); });
$('#sbTrails').addEventListener('click', () => { SB.trails = !SB.trails; if (!SB.trails) SB.trailsMap.clear(); panel(); });
$('#sbGrip').addEventListener('click', () => $('#sbPanel').classList.toggle('closed'));
$('#sbBody').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.tab) { SB.tab = t.dataset.tab; panel(); return; }
  if (t.dataset.t) { SB.addType = t.dataset.t; const def = { estrella: 0, enana_roja: -0.6, enana_blanca: -0.22, neutrones: 0.15, agujero: 1, gigante: -3, hielo: -4.3, rocoso: -5.5, luna: -7.4, asteroide: -10 }[t.dataset.t]; SB.addMass = def; panel(); return; }
  if (t.dataset.h) { SB.addHow = t.dataset.h; panel(); return; }
  if (t.dataset.c) { SB.w.cstar = +t.dataset.c; panel(); return; }
  const b = SB.sel; const a = t.dataset.a;
  if (a === 'exorb') { window.RAO.go('orb'); return; } if (a === 'exfun') { window.RAO.go('fun'); return; }
  if (a === 'tosb') { toSandbox(); return; }
  if (t.dataset.j !== undefined) { const d = JUMPS[+t.dataset.j][1]; SS.jd = d ? EPH.jd(new Date(d + 'T00:00:00Z')) : EPH.jd(new Date()); SB.play = false; syncPlay(); solarOrbits(); panel(); solarLive(); return; }
  if (a === 'ana' && SB.sel) { const id = ANA[SB.sel.name]; window.RAO.go('ana'); const U = window.ANATOMY_UI; U._setBody(U._bodies.findIndex((x) => x.id === id)); return; }
  if (!b) return;
  if (a === 'seguir') SB.follow = SB.follow === b ? null : b;
  if (a === 'borrar') { SB.w.remove(b); SB.w.log(`Borraste ${b.name || P.TYPES[b.type].n}`, 'info'); SB.sel = null; }
  if (a === 'empujar' || a === 'frenar') { const o = SB.w.orbit(b), k = a === 'empujar' ? 1.1 : 0.9, P0 = o ? o.P : { vx: 0, vy: 0, vz: 0 }; b.vx = P0.vx + (b.vx - P0.vx) * k; b.vy = P0.vy + (b.vy - P0.vy) * k; b.vz = P0.vz + (b.vz - P0.vz) * k; }
  panel();
});
$('#sbBody').addEventListener('change', (e) => { if (e.target.id === 'ssDate' && e.target.value) { SS.jd = EPH.jd(new Date(e.target.value + 'T12:00:00Z')); SB.play = false; syncPlay(); solarOrbits(); solarLive(); } });
$('#sbBody').addEventListener('input', (e) => { if (e.target.id === 'sbMass') { SB.addMass = +e.target.value; $('#sbMv').textContent = massfmt(10 ** SB.addMass); } });
$('#sbBody').addEventListener('change', (e) => { const id = e.target.id;
  if (id === 'sbGR') SB.w.gr = e.target.checked; if (id === 'sbCol') SB.w.collide = e.target.checked; if (id === 'sbBoost') SB.boost = e.target.value; if (id === 'sbLock') SB.lockCom = e.target.checked; });

function open(solar) { if (!gl && !initGL()) { $('#sbBody').innerHTML = '<p class="warn">Este navegador no tiene WebGL2.</p>'; return; }
  SB.open = true; $('#sb').hidden = false; if (innerWidth < 860) $('#sbPanel').classList.add('closed');
  const was = SB.solar; SB.solar = !!solar; window.SB_OPEN = !solar; window.SOLAR_OPEN = !!solar; $('#sb').classList.toggle('solar', SB.solar);
  if (SB.solar) { SB.saved = was ? SB.saved : { w: SB.w, preset: SB.preset, scale: SB.scale, grid: SB.grid, zones: SB.zones, trails: SB.trails, rate: SB.rate };
    SB.w = solarWorld(); SS.jd = SS.jd || EPH.jd(new Date()); SB.scale = SS.comp ? 32 : 40; SB.tx = SB.tz = SB.ty = 0; SB.follow = null; SB.sel = null; SB.grid = false; SB.zones = false; SB.trails = false; SB.tab = 'astro'; SB.play = true; solarOrbits(); solarPlace(); panel(); }
  else { if (was && SB.saved) { Object.assign(SB, SB.saved); SB.saved = null; SB.sel = null; SB.trailsMap.clear(); }
    if (SB.pending) { const pd = SB.pending; SB.pending = null; SB.w = pd.w; SB.preset = 'vacio'; SB.rate = 0.5; SB.speed = 1; SB.scale = 6; SB.tx = SB.tz = 0; SB.sel = null; SB.follow = null; SB.trailsMap.clear(); SB.grid = true; SB.zones = true; SB.trails = true; SB.play = true; SB.w.log(pd.name + ': planetas con sus posiciones y velocidades reales. Agregá lo que quieras.', 'info'); SB.tab = 'sit'; }
    if (!SB.w.B.length) load(SB.preset); else panel(); }
  syncPlay(); SB.last = 0; requestAnimationFrame(loop); }
function close() { SB.open = false; window.SB_OPEN = false; window.SOLAR_OPEN = false; $('#sb').hidden = true; if (window.__sim) window.__sim.markDirty(); }

Object.assign(window.EXPL || {}, {
  sbLuz: ['Tiempo de la luz', 'Lo que tarda la luz en llegar desde ese astro hasta la Tierra en esta fecha: lo vemos como era hace ese tiempo. Del Sol a la Tierra son unos 8 minutos y 20 segundos.'],
  sbGR: ['Corrección relativista', 'Cerca de un agujero negro o de una estrella muy compacta se suma el primer término de la relatividad (post-newtoniano): a = GM/(c²r³)·[(4GM/r − v²)·r + 4(r·v)·v]. Hace que las órbitas cercanas giren (como la de Mercurio o la de S2). Lejos casi no cambia nada. Para órbitas muy cerca del horizonte hace falta la relatividad completa: está en el modo exacto.'],
  sbCol: ['Choques', 'Si dos astros se tocan, se compara la energía del choque por kilo (Q) con la que hace falta para dispersar la mitad de la masa (Q*, Leinhardt y Stewart 2012). Si el choque es más lento que la velocidad de escape mutua, se fusionan; si no, queda un resto de masa 1 − Q/(2Q*) y el resto sale en fragmentos. Las estrellas siempre se fusionan.'],
  sbMat: ['Material', 'Q* depende de qué tan fácil se deforma el material: c* ≈ 1,9 para planetas que se comportan como fluidos y ≈ 5 para planetesimales sólidos (Leinhardt y Stewart 2012).'],
  sbBoost: ['Tamaños', 'Los astros son diminutos frente a sus órbitas: a escala real la Tierra sería invisible a la distancia del Sol. "Visibles" los dibuja con un tamaño mínimo; los choques igual se calculan con los radios reales.'],
  sbEsc: ['Velocidad de escape', '√(2GM/r): con esa velocidad o más, el astro se aleja para siempre de su centro.'],
  sbBound: ['Ligado o escapa', 'Se suma la energía de movimiento y la gravitatoria respecto del cuerpo dominante: si es negativa, el astro está atrapado en una órbita cerrada.'],
  sbA: ['Semieje mayor', 'La mitad del largo de la elipse. Por la tercera ley de Kepler fija el período: T² = a³/M (en años, UA y masas solares).'],
  sbE: ['Excentricidad', '0 es un círculo; cerca de 1, una elipse muy alargada; 1 o más, una trayectoria abierta.'],
  sbHill: ['Zona de influencia (esfera de Hill)', 'r_H ≈ a(1 − e)·(m/3M)^(1/3): dentro de esa distancia domina la gravedad del astro sobre la de su centro. Una luna tiene que estar bastante adentro (menos de la mitad) para ser estable. Son los círculos punteados celestes.'],
  sbRt: ['Radio de marea', 'r_t ≈ R·(M/m)^(1/3) (con un factor de forma): más cerca que eso, la diferencia de atracción entre su lado cercano y el lejano lo despedaza. Es el círculo punteado naranja alrededor del centro.'],
});
window.SB_UI = { open: () => open(false), openSolar: () => open(true), close, solarMetrics: () => [['Fecha', dateStr(SS.jd)], ['Velocidad', fmt(SS.dps, 1) + ' días/s'], ['Seleccionado', SB.sel ? SB.sel.name : '—'], ['Cuadros/s', Math.round(SB.fps)]], _SS: SS, metrics: () => { const pr = P.PRESETS.find((p) => p.id === SB.preset); return [['Situación', pr ? pr.n : '—'], ['Tiempo', tfmt(SB.w.t)], ['Astros', SB.w.B.length], ['Paso de cálculo', tfmt(SB.w.lastDt)], ['Cuadros/s', Math.round(SB.fps)]]; }, _SB: SB, _load: load };
})();
