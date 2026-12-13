'use strict';
const P = window.KerrPhys;
const $ = (s) => document.querySelector(s);
const MSUN_KM = 1.4766, MSUN_S = 4.9255e-6, GM_SUN = 1.32712e20;

// ---------------- Estado ----------------
const isTouch = matchMedia('(pointer: coarse)').matches;
const S = {
  mass: 10, a: 0.6,
  diskOn: true, mdot: 0.1, diskOut: 20, doppler: true, visualT: false, Tvis: 6500, turb: true,
  spinDisk: false, spinRate: 30, bloom: true, diskTime: 0, eht: false, ehtRes: 20, ehtGain: 0.5,
  ev: -1, stars: 1, milky: 1, fov: 60, quality: isTouch ? 'media' : 'alta',
  mode: 'orbit',
  orbit: { az: Math.PI * 1.0, el: 0.15, R: 32 },
  fly: { pos: [0, 0, 0], yaw: 0, pitch: 0 },
  fall: null,
};
let disk = null, dirty = true, lastInteract = 0, refineRow = -1, refineBand = 24;
let interScale = isTouch ? 0.4 : 0.6;

// ---------------- WebGL ----------------
const canvas = $('#c');
const gl = canvas.getContext('webgl2', { antialias: false, depth: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' });
if (!gl) { $('#nogl').hidden = false; throw new Error('WebGL2 no disponible'); }

function compile(type, src) {
  const sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
  return sh;
}
function program(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const U = {}; const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const info = gl.getActiveUniform(p, i); const nm = info.name.replace('[0]', ''); U[nm] = gl.getUniformLocation(p, info.name); }
  return { p, U };
}
const VS = `#version 300 es
void main(){ vec2 v = vec2((gl_VertexID<<1)&2, gl_VertexID&2); gl_Position = vec4(v*2.0-1.0,0.0,1.0); }`;
const BLIT = `#version 300 es
precision mediump float; uniform sampler2D uT; uniform vec2 uR; out vec4 o;
void main(){ o = texture(uT, gl_FragCoord.xy / uR); }`;
const rt = program(VS, document.getElementById('kerr-shader').textContent.trim());
const blit = program(VS, BLIT);
const BRIGHT = `#version 300 es
precision mediump float; uniform sampler2D uT; uniform vec2 uR; uniform vec2 uDir; uniform int uPass; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy / uR;
  if (uPass == 0) { vec3 c = texture(uT, uv).rgb; float l = dot(c, vec3(.2126,.7152,.0722)); o = vec4(c * smoothstep(.72, 1.0, l), 1.); return; }
  vec3 s = texture(uT, uv).rgb * .2270; vec2 d = uDir / uR;
  s += (texture(uT, uv + d*1.3846).rgb + texture(uT, uv - d*1.3846).rgb) * .3162;
  s += (texture(uT, uv + d*3.2308).rgb + texture(uT, uv - d*3.2308).rgb) * .0703;
  o = vec4(s, 1.); }`;
const bright = program(VS, BRIGHT);
gl.bindVertexArray(gl.createVertexArray());

function makeTarget() {
  const tex = gl.createTexture(), fb = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return { tex, fb, w: 0, h: 0 };
}
function sizeTarget(t, w, h) {
  if (!(w >= 1 && h >= 1 && w <= 16384 && h <= 16384)) { console.warn('tamaño de imagen inválido', w, h); return; } // una textura de 0 o NaN deja el dibujo roto
  if (t.w === w && t.h === h) return;
  t.w = w; t.h = h;
  gl.bindTexture(gl.TEXTURE_2D, t.tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.tex, 0);
}
const low = makeTarget(), high = makeTarget(), ehtA = makeTarget(), ehtB = makeTarget(), ehtC = makeTarget();
const BLUR = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uR, uDir; uniform float uSig, uScale, uLog; uniform int uMap; out vec4 o;
vec3 afmhot(float x) { return clamp(vec3(2.0 * x, 2.0 * x - 0.5, 2.0 * x - 1.0), 0.0, 1.0); }
void main() {
  vec2 uv = gl_FragCoord.xy / uR;
  float acc = 0.0, wsum = 0.0;
  if (uSig < 0.3) { acc = pow(texture(uT, uv).r, 2.2); wsum = 1.0; }
  else for (int k = -40; k <= 40; k++) {
    float fk = float(k); if (abs(fk) > 3.0 * uSig) continue;
    float w = exp(-0.5 * fk * fk / (uSig * uSig));
    acc += w * pow(texture(uT, uv + uDir * fk / uR).r, 2.2); wsum += w;
  }
  float v = acc / wsum;
  float x = min(v * uScale, 1.0); if (uLog > 0.5) x = log(1.0 + 40.0 * x) / log(41.0);
  o = uMap == 1 ? vec4(afmhot(pow(x, 0.8)), 1.0) : vec4(vec3(pow(v, 1.0 / 2.2)), 1.0);
}`;
const blurP = program(VS, BLUR);

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(canvas.clientWidth * dpr);
  canvas.height = Math.round(canvas.clientHeight * dpr);
  markDirty();
}
window.addEventListener('resize', resize);
canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); toast('La placa de video se reinició (el sistema cortó el dibujo por tardar demasiado). Recargá la página; si se repite, bajá la Calidad en la pestaña Vista y contámelo.', 60000); });

const QCAP = { baja: 0.45e6, media: 1.0e6, alta: 2.2e6, ultra: 3.6e6 };
function highSize() {
  const cap = QCAP[S.quality] || QCAP.alta;
  const W = canvas.width, H = canvas.height, s = Math.min(1, Math.sqrt(cap / (W * H)));
  return [Math.max(1, Math.round(W * s)), Math.max(1, Math.round(H * s))];
}

// ---------------- Física derivada ----------------
function recomputeDisk() { disk = P.diskProfile(S.a, S.mdot, S.mass, Math.max(S.diskOut, P.iscoR(S.a, true) + 1)); }
const hz = () => P.horizons(S.a);

function lookVecs(fwd) {
  const n = Math.hypot(...fwd); fwd = fwd.map(v => v / n);
  let upW = [0, 0, 1];
  if (Math.abs(fwd[2]) > 0.999) upW = [1, 0, 0];
  let right = [fwd[1] * upW[2] - fwd[2] * upW[1], fwd[2] * upW[0] - fwd[0] * upW[2], fwd[0] * upW[1] - fwd[1] * upW[0]];
  const rn = Math.hypot(...right); right = right.map(v => v / rn);
  const up = [right[1] * fwd[2] - right[2] * fwd[1], right[2] * fwd[0] - right[0] * fwd[2], right[0] * fwd[1] - right[1] * fwd[0]];
  return { fwd, right, up };
}
const yawPitchVec = (y, p) => [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)];
function followCenter() { return null; }
function orbitR() { return S.orbit.R; }
function orbitPos() { const o = S.orbit, R = orbitR(); return [R * Math.cos(o.el) * Math.cos(o.az), R * Math.cos(o.el) * Math.sin(o.az), R * Math.sin(o.el)]; }
const rOf = (pos) => P.geom(pos[0], pos[1], pos[2], S.a).r;
const hoverMin = () => hz().rp * 1.06 + 0.05;

function camera() {
  let pos, fwd, u, kind;
  if (S.mode === 'orbit') { pos = orbitPos(); fwd = pos.map(v => -v); const c = followCenter(); if (c) { pos = pos.map((v, i) => v + c[i]); } }
  else if (S.mode === 'fly') { pos = S.fly.pos; fwd = yawPitchVec(S.fly.yaw, S.fly.pitch); }
  else { const F = S.fall; pos = F.st.slice(0, 3); fwd = yawPitchVec(F.yaw, F.pitch); }
  if (S.mode === 'fall' && F_released()) { u = P.raise([S.fall.pt, ...S.fall.st.slice(3)], pos, S.a); kind = 'fall'; }
  else { const z = P.zamo(pos, S.a); u = z ? z.u : null; kind = 'zamo'; }
  if (!u) return null;
  const L = lookVecs(fwd);
  const T = P.tetrad(u, pos, S.a, L.fwd, L.right, L.up);
  return { pos, T, kind, u };
}
const F_released = () => S.fall && S.fall.released;

// ---------------- Render ----------------
function setUniforms(cam, w, h, quality, maxSteps) {
  const U = rt.U, { rp, rm } = hz();
  gl.useProgram(rt.p);
  gl.uniform2f(U.uRes, w, h);
  const cw = canvas.clientWidth, ch = canvas.clientHeight;
  gl.uniform2f(U.uCenter, isNarrow() ? 0 : -372 / cw, isNarrow() ? 64 / ch : 0);
  gl.uniform1f(U.uA, S.a); gl.uniform1f(U.uRp, rp); gl.uniform1f(U.uRm, rm); gl.uniform1f(U.uRph, P.photonR(S.a, true));
  gl.uniform1i(U.uInside, rOf(cam.pos) < rp ? 1 : 0);
  gl.uniform1f(U.uQuality, quality); gl.uniform1i(U.uMaxSteps, maxSteps);
  gl.uniform3fv(U.uPos, cam.pos);
  const lw = (v) => P.lowerVec(v, cam.pos, S.a);
  gl.uniform4fv(U.uUl, lw(cam.T.u)); gl.uniform4fv(U.uERl, lw(cam.T.eR));
  gl.uniform4fv(U.uEUl, lw(cam.T.eU)); gl.uniform4fv(U.uEFl, lw(cam.T.eF));
  const th = Math.tan(S.fov * Math.PI / 360);
  gl.uniform1f(U.uTanHalf, th);
  gl.uniform1f(U.uPixAng, 2 * th / Math.min(w, h));
  gl.uniform1f(U.uDiskOn, S.diskOn && !S.eht ? 1 : 0); gl.uniform1i(U.uEHT, S.eht ? 1 : 0); gl.uniform1f(U.uEHTgain, S.ehtGain); gl.uniform1f(U.uDiskIn, disk.rIn); gl.uniform1f(U.uDiskOut, disk.rOut);
  gl.uniform1f(U.uDoppler, S.doppler ? 1 : 0); gl.uniform1f(U.uTurb, S.turb ? 1 : 0); gl.uniform1f(U.uTime, S.diskTime % 1e5);
  gl.uniform1fv(U.uDiskT, disk.table);
  const Te = S.visualT ? S.Tvis : disk.Tmax;
  gl.uniform1f(U.uTemit, Te); gl.uniform1f(U.uTref, Te);
  gl.uniform1f(U.uDiskBright, 1.0);
  gl.uniform1f(U.uExposure, Math.pow(2, S.ev));
  gl.uniform1f(U.uStarBright, S.stars); gl.uniform1f(U.uMilky, S.milky);
  gl.uniformMatrix3fv(U.uSkyRot, false, SKYROT);
}
const SKYROT = (() => { // banda galáctica inclinada 62° respecto del ecuador del agujero
  const t = 62 * Math.PI / 180, y = 0.7;
  const Rx = [[1, 0, 0], [0, Math.cos(t), -Math.sin(t)], [0, Math.sin(t), Math.cos(t)]];
  const Rz = [[Math.cos(y), -Math.sin(y), 0], [Math.sin(y), Math.cos(y), 0], [0, 0, 1]];
  const M = Rx.map((row, i) => [0, 1, 2].map(j => row[0] * Rz[0][j] + row[1] * Rz[1][j] + row[2] * Rz[2][j]));
  return new Float32Array([M[0][0], M[1][0], M[2][0], M[0][1], M[1][1], M[2][1], M[0][2], M[1][2], M[2][2]]); // column-major
})();

function drawRT(target, cam, quality, maxSteps, y0, y1) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
  gl.viewport(0, 0, target.w, target.h);
  setUniforms(cam, target.w, target.h, quality, maxSteps);
  if (y0 !== undefined) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, target.w, y1 - y0); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.disable(gl.SCISSOR_TEST);
}
function present(rowsDone) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(blit.p);
  gl.uniform2f(blit.U.uR, canvas.width, canvas.height);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, low.tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (rowsDone > 0) {
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, canvas.width, Math.floor(rowsDone / high.h * canvas.height));
    gl.bindTexture(gl.TEXTURE_2D, high.tex); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
  }
  if (S.bloom && S.quality !== 'baja') bloom();
}
// destello: se extraen las zonas casi saturadas, se desenfocan a media resolución y se suman (efecto de lente de cámara)
const bloomA = makeTarget(), bloomB = makeTarget();
function bloom() {
  const w = Math.max(16, low.w >> 1), h = Math.max(16, low.h >> 1);
  sizeTarget(bloomA, w, h); sizeTarget(bloomB, w, h);
  gl.useProgram(bright.p); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(bright.U.uT, 0);
  const pass = (src, dst, p, dir) => { gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb); gl.viewport(0, 0, w, h); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform2f(bright.U.uR, w, h); gl.uniform1i(bright.U.uPass, p); gl.uniform2f(bright.U.uDir, dir[0], dir[1]); gl.drawArrays(gl.TRIANGLES, 0, 3); };
  pass(low, bloomA, 0, [0, 0]);
  for (const k of [1, 2]) { pass(bloomA, bloomB, 1, [k, 0]); pass(bloomB, bloomA, 1, [0, k]); }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(blit.p); gl.uniform2f(blit.U.uR, canvas.width, canvas.height); gl.bindTexture(gl.TEXTURE_2D, bloomA.tex);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.blendColor(0, 0, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.BLEND);
}

// Vista tipo EHT: emisión en radio a baja resolución, desenfoque gaussiano del tamaño del haz del EHT y mapa de color.
function renderEHT(cam) {
  const W = canvas.width, H = canvas.height, k = (S.ehtRes ? 300 : 520) / Math.max(W, H);
  const w = Math.max(32, Math.round(W * k)), h = Math.max(32, Math.round(H * k));
  sizeTarget(ehtA, w, h); sizeTarget(ehtB, w, h); sizeTarget(ehtC, w, h);
  drawRT(ehtA, cam, 1.2, 600);
  const maxLin = (t) => { const px = new Uint8Array(w * h * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, px); let mx = 0; for (let i = 0; i < px.length; i += 4) if (px[i] > mx) mx = px[i]; return { mx, lin: Math.pow(mx / 255, 2.2) }; };
  const A = maxLin(ehtA); // que la imagen cruda no se sature ni quede sin rango
  if (A.mx >= 254 || (A.mx > 0 && A.lin < 0.3)) { S.ehtGain *= A.mx >= 254 ? 0.5 : Math.min(4, 0.7 / Math.max(A.lin, 1e-3)); setTimeout(markDirty, 0); }
  const th = Math.tan(S.fov * Math.PI / 360), pixAng = 2 * th / Math.min(w, h);
  const D = Math.max(rOf(cam.pos), 3), sig = S.ehtRes ? (S.ehtRes / 42 * 2 * Math.sqrt(27) / 2.355) / D / pixAng : 0; // haz en µas relativo a un anillo de 42 µas
  const pass = (src, dst, dir, map, scale) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst ? dst.fb : null);
    const ww = dst ? dst.w : canvas.width, hh = dst ? dst.h : canvas.height;
    gl.viewport(0, 0, ww, hh); gl.useProgram(blurP.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src.tex); gl.uniform1i(blurP.U.uT, 0);
    gl.uniform2f(blurP.U.uR, ww, hh); gl.uniform2f(blurP.U.uDir, dir[0] * ww / src.w, dir[1] * hh / src.h);
    gl.uniform1f(blurP.U.uSig, map ? 0 : Math.min(sig, 13)); gl.uniform1i(blurP.U.uMap, map); gl.uniform1f(blurP.U.uScale, scale || 1); gl.uniform1f(blurP.U.uLog, S.ehtRes === 20 ? 0 : 1);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  pass(ehtA, ehtB, [1, 0], 0);
  pass(ehtB, ehtC, [0, 1], 0);
  const C = maxLin(ehtC);                       // normalizar después del desenfoque
  pass(ehtC, null, [0, 0], 1, C.lin > 0 ? 0.95 / C.lin : 1);
}
function markDirty() { dirty = true; lastInteract = performance.now(); refineRow = -1; }

let lastT = performance.now(), frameAvg = 30, curCam = null;
function frame(now) {
  try { frameInner(now); } catch (err) { console.error(err); showErr('Error al dibujar: ' + (err && err.message || err)); }
  requestAnimationFrame(frame);
}
let lastErr = '';
function showErr(m) { if (m === lastErr) return; lastErr = m; toast(m + ' — si lo ves, contámelo tal cual.', 15000); }
function frameInner(now) {
  const dt = Math.min((now - lastT) / 1000, 0.1); lastT = now;
  frameAvg = frameAvg * 0.8 + (dt * 1000) * 0.2;
  if (window.LAB_OPEN || window.FUNNEL_OPEN || window.ORB_OPEN) return;
  let moved = stepInput(dt) | stepFall(dt);
  if (S.spinDisk && S.diskOn && S.turb) { S.diskTime += dt * S.spinRate; moved = true; }
  if (moved) markDirty();
  if (dirty && S.eht) { curCam = camera(); if (curCam) { renderEHT(curCam); updateData(curCam); } dirty = false; refineRow = 9e9; return; }
  if (S.eht) return;
  if (dirty) {
    curCam = camera();
    if (curCam) {
      if (frameAvg > 50) interScale = Math.max(0.2, interScale * 0.9);
      else if (frameAvg < 24) interScale = Math.min(0.8, interScale * 1.05);
      const [hw, hh] = highSize();
      sizeTarget(low, Math.max(1, Math.round(hw * interScale)), Math.max(1, Math.round(hh * interScale)));
      drawRT(low, curCam, 0.75, 260);
      present(0);
      updateData(curCam);
    }
    dirty = false;
  } else if (curCam && refineRow < 0 && now - lastInteract > 180) {
    const [hw, hh] = highSize(); sizeTarget(high, hw, hh); refineRow = 0;
  }
  if (curCam && refineRow >= 0 && refineRow < high.h) {
    const y1 = Math.min(high.h, refineRow + refineBand);
    drawRT(high, curCam, 1.6, 700, refineRow, y1);
    refineRow = y1;
    if (frameAvg > 45) refineBand = Math.max(4, Math.round(refineBand * 0.7));
    else if (frameAvg < 25) refineBand = Math.min(400, Math.round(refineBand * 1.3));
    present(refineRow);
  }
  const ge = gl.getError(); if (ge && !gl.isContextLost()) showErr('WebGL ' + ge);
}

// ---------------- Entrada ----------------
const keys = new Set();
window.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; keys.add(e.key.toLowerCase()); });
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());
const joy = { x: 0, y: 0, active: false }, vert = { v: 0 };

function stepInput(dt) {
  if (S.mode !== 'fly') return false;
  let f = joy.y, s = joy.x, v = vert.v;
  if (keys.has('w') || keys.has('arrowup')) f += 1;
  if (keys.has('s') || keys.has('arrowdown')) f -= 1;
  if (keys.has('d') || keys.has('arrowright')) s += 1;
  if (keys.has('a') || keys.has('arrowleft')) s -= 1;
  if (keys.has('e') || keys.has(' ')) v += 1;
  if (keys.has('q') || keys.has('c')) v -= 1;
  if (!f && !s && !v) return false;
  const F = S.fly, r = rOf(F.pos), L = lookVecs(yawPitchVec(F.yaw, F.pitch));
  const speed = 0.7 * Math.max(r - hz().rp, 0.4) * (keys.has('shift') ? 3 : 1);
  const d = [0, 1, 2].map(i => (L.fwd[i] * f + L.right[i] * s) * speed * dt + [0, 0, 1][i] * v * speed * dt);
  const np = F.pos.map((c, i) => c + d[i]);
  const nr = rOf(np);
  if (nr < hoverMin() && nr < r) { toast('No se puede flotar más cerca. Usá «Caer» para cruzar el horizonte.'); return false; }
  if (Math.hypot(...np) > 450) return false;
  F.pos = np; return true;
}

// Punteros: arrastre, pellizco, rueda
const ptrs = new Map();
let pinch0 = 0;
canvas.addEventListener('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, [e.clientX, e.clientY]); if (ptrs.size === 2) pinch0 = pinchDist(); });
canvas.addEventListener('pointerup', (e) => { ptrs.delete(e.pointerId); pinch0 = 0; });
canvas.addEventListener('pointercancel', (e) => { ptrs.delete(e.pointerId); pinch0 = 0; });
function pinchDist() { const v = [...ptrs.values()]; return Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); }
canvas.addEventListener('pointermove', (e) => {
  if (!ptrs.has(e.pointerId)) return;
  const prev = ptrs.get(e.pointerId), dx = e.clientX - prev[0], dy = e.clientY - prev[1];
  ptrs.set(e.pointerId, [e.clientX, e.clientY]);
  if (ptrs.size === 2) {
    const d = pinchDist(); if (pinch0 > 0 && S.mode === 'orbit') zoom(pinch0 / d); pinch0 = d; return;
  }
  const k = 0.0045 * (S.fov / 60);
  if (S.mode === 'orbit') { S.orbit.az -= dx * k; S.orbit.el = clamp(S.orbit.el + dy * k, -1.45, 1.45); }
  else if (S.mode === 'fly') { S.fly.yaw -= dx * k; S.fly.pitch = clamp(S.fly.pitch - dy * k, -1.5, 1.5); }
  else { S.fall.yaw -= dx * k; S.fall.pitch = clamp(S.fall.pitch - dy * k, -1.5, 1.5); }
  markDirty();
});
canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (S.mode === 'orbit') zoom(Math.exp(e.deltaY * 0.0012)); }, { passive: false });
function camAbsPos() { const p = orbitPos(), c = followCenter(); return c ? p.map((v, i) => v + c[i]) : p; }
function zoom(f) {
  const o = S.orbit, old = o.R;
  o.R = clamp(o.R * f, 1, 1e6);
  if (rOf(orbitPos()) < hoverMin()) { o.R = old; if (f < 1) toast('No se puede flotar más cerca. Usá «Caer» para cruzar el horizonte.'); }
  syncDist(); markDirty();
}
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// Joystick táctil
(function () {
  const base = $('#joy'), knob = $('#knob');
  let id = null, cx = 0, cy = 0;
  base.addEventListener('pointerdown', (e) => { id = e.pointerId; base.setPointerCapture(id); const r = base.getBoundingClientRect(); cx = r.left + r.width / 2; cy = r.top + r.height / 2; move(e); });
  base.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  const end = () => { id = null; joy.x = joy.y = 0; knob.style.transform = ''; };
  base.addEventListener('pointerup', end); base.addEventListener('pointercancel', end);
  function move(e) {
    let x = (e.clientX - cx) / 50, y = (e.clientY - cy) / 50; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    joy.x = x; joy.y = -y; knob.style.transform = `translate(${x * 34}px,${y * 34}px)`;
  }
  for (const [sel, v] of [['#up', 1], ['#down', -1]]) {
    const b = $(sel);
    b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); vert.v = v; });
    const st = () => { vert.v = 0; }; b.addEventListener('pointerup', st); b.addEventListener('pointercancel', st);
  }
})();

// ---------------- Caída libre ----------------
function startFallSetup() {
  const pos = S.mode === 'orbit' ? camAbsPos() : S.fly.pos.slice();
  const fwd = S.mode === 'orbit' ? orbitPos().map(v => -v) : yawPitchVec(S.fly.yaw, S.fly.pitch);
  const yaw = Math.atan2(fwd[1], fwd[0]), pitch = Math.asin(fwd[2] / Math.hypot(...fwd));
  S.fall = { start: pos.slice(), st: [...pos, 0, 0, 0], pt: 0, tau: 0, released: false, ended: false, yaw, pitch, y0: yaw, p0: pitch, running: false, rate: S.fall ? S.fall.rate : 6 };
}
function releaseFall() {
  const F = S.fall, pos = F.st.slice(0, 3), z = P.zamo(pos, S.a);
  const p = P.lowerVec(z.u, pos, S.a);
  F.st = [...pos, p[1], p[2], p[3]]; F.pt = p[0]; F.released = true; F.running = true; F.tau = 0; F.ended = false;
  const r0 = rOf(pos); F.tKS = 0; F.tNow = 0; F.hist = [[0, 0, r0]]; F.alpha0 = z.alpha; F.rObs = Math.max(60, 4 * r0);
  updateFallUI(); markDirty();
}
function resetFall() {
  const F = S.fall; F.st = [...F.start, 0, 0, 0]; F.released = false; F.running = false; F.ended = false; F.tau = 0; F.yaw = F.y0; F.pitch = F.p0;
  updateFallUI(); markDirty();
}
function stepFall(dt) {
  const F = S.fall;
  if (S.mode === 'fall' && F && F.released && F.ended && F.running === false && F.farClock) { F.tNow += dt * F.rate; farUpdate(); return false; }
  if (S.mode !== 'fall' || !F || !F.released || !F.running || F.ended) return false;
  let rem = dt * F.rate;
  const { rm } = hz(), rStop = S.a > 0.02 ? rm + 0.01 : 0.03;
  let guard = 0;
  while (rem > 1e-9 && guard++ < 4000) {
    const r = rOf(F.st);
    if (r < rStop) {
      F.ended = true; F.running = false; F.farClock = true;
      toast(S.a > 0.02 ? 'La cámara llegó al horizonte interior. Más allá, la solución de Kerr deja de ser confiable físicamente: la simulación se detiene acá.' : 'La cámara llegó a la singularidad, donde la relatividad general deja de valer.', 7000);
      updateFallUI(); break;
    }
    const h = Math.min(rem, 0.01 * Math.max(r, 0.05) + 0.001, 0.5);
    const RK = P.rk4(F.st, F.pt, S.a, h); F.st = RK.st; F.tau += h; F.tKS += RK.dt; F.tNow = F.tKS; rem -= h;
    if (F.hist.length < 60000) F.hist.push([F.tau, F.tKS, rOf(F.st)]);
  }
  farUpdate();
  return true;
}

// ---------------- Lo que ve alguien lejos ----------------
let farT = 0;
function farUpdate(force) {
  const F = S.fall, card = $('#farCard');
  if (!F || !F.released || card.hidden) return;
  const now = performance.now(); if (!force && now - farT < 120) return; farT = now;
  const V = P.farView(F.hist, S.a, F.rObs, F.alpha0), sv = V.seen(F.tNow), M = S.mass, sec = M * MSUN_S;
  const { rp } = hz(), crossed = F.hist.some(h => h[2] <= rp);
  const tauCross = crossed ? F.hist.find(h => h[2] <= rp)[0] : null;
  const delay = (F.rObs - rOf(F.hist[0].length ? [F.rObs, 0, 0] : [0, 0, 0])); // no usado
  let h = '';
  h += row('farClock', 'Reloj de la sonda (el suyo)', `${fmt(F.tau, 2)} M · ${timeStr(F.tau * sec)}`);
  if (sv.before) h += row('farClock', 'Lo que ve el lejano en ese reloj', 'todavía la ve quieta: la luz de la caída no le llegó');
  else h += row('farClock', 'Lo que ve el lejano en ese reloj', `${fmt(sv.tau, 3)} M · ${timeStr(sv.tau * sec)}`);
  if (!sv.before) {
    const g = sv.g;
    h += row('farRate', 'Cada segundo del lejano, ve pasar', g > 1e-4 ? `${fmt(g, g < 0.01 ? 4 : 3)} s de la sonda` : 'casi nada: está congelada');
    h += row('farZ', 'Corrimiento al rojo', g > 1e-6 ? `ondas ${fmt(1 / g, 1)} veces más largas` : 'enorme');
    h += row('farB', 'Brillo que le llega', g > 0 ? (g ** 4 > 1e-3 ? fmt(g ** 4 * 100, 2) + ' %' : '10' + sup(Math.round(Math.log10(g ** 4))) + ' del original') : '0');
  }
  if (crossed) h += `<p class="note">La sonda ya cruzó el horizonte (a los ${fmt(tauCross, 2)} M de su reloj). El lejano nunca lo ve: la imagen se congela justo antes y se apaga; su luz cae a la mitad cada ${fmt(Math.LN2 * 4 * rp / (rp - hz().rm), 2)} M = ${timeStr(Math.LN2 * 4 * rp / (rp - hz().rm) * sec)}.</p>`;
  if (S.a > 0.02) h += `<p class="note">Con giro el cálculo es aproximado (supone luz que sale en dirección radial); sin giro es exacto.</p>`;
  $('#farText').innerHTML = h;
  farDraw(F, V, sv, tauCross);
}
function farDraw(F, V, sv, tauCross) {
  const cv = $('#farC'), dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
  if (cv.width !== Math.round(W * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
  const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
  // izquierda: la vista del lejano (esquema): sombra y la sonda delante
  const cx = H / 2, cy = H / 2, R = H * 0.32;
  c.fillStyle = '#000'; c.beginPath(); c.arc(cx, cy, R, 0, 2 * Math.PI); c.fill(); c.strokeStyle = 'rgba(255,200,150,.25)'; c.stroke();
  const g = sv.before ? 1 : sv.g, T = 6000 * g;
  if (g > 1e-3) {
    const col = bbJS(T), b = Math.max(0, Math.min(1, 1 + Math.log10(Math.max(g ** 4, 1e-9)) / 4));
    c.fillStyle = `rgba(${col[0] | 0},${col[1] | 0},${col[2] | 0},${b})`; c.beginPath(); c.arc(cx, cy, 3 + 5 * b, 0, 2 * Math.PI); c.fill();
  }
  c.fillStyle = 'rgba(255,255,255,.55)'; c.font = '10px system-ui'; c.fillText('lo que ve', 4, 12); c.fillText('el lejano', 4, 24);
  // derecha: reloj visto vs tiempo del lejano
  const x0 = H + 10, x1 = W - 6, y0 = H - 14, y1 = 8;
  const tEnd = Math.max(F.tNow, 1), tauMax = Math.max(F.tau, tauCross || 0, 1);
  c.strokeStyle = 'rgba(255,255,255,.2)'; c.beginPath(); c.moveTo(x0, y1); c.lineTo(x0, y0); c.lineTo(x1, y0); c.stroke();
  const px = (t) => x0 + (t / tEnd) * (x1 - x0), py = (tau) => y0 - Math.max(0, tau) / tauMax * (y0 - y1);
  if (tauCross) { c.setLineDash([3, 3]); c.strokeStyle = 'rgba(255,122,89,.8)'; c.beginPath(); c.moveTo(x0, py(tauCross)); c.lineTo(x1, py(tauCross)); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,122,89,.9)'; c.fillText('cruce', x1 - 30, py(tauCross) - 3); }
  c.strokeStyle = '#6fb7ff'; c.lineWidth = 1.5; c.beginPath();
  for (let k = 0; k <= 80; k++) { const t = tEnd * k / 80, s2 = V.seen(t); const X = px(t), Y = py(s2.tau); if (k) c.lineTo(X, Y); else c.moveTo(X, Y); } c.stroke();
  c.strokeStyle = '#f2b35b'; c.beginPath(); c.moveTo(px(0), py(0)); c.lineTo(px(F.tKS), py(F.tau)); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)'; c.fillText('reloj de la sonda: real (naranja) y visto de lejos (azul)', x0 + 4, y1 + 8);
}
function bbJS(T) {
  const lam = [0.611, 0.549, 0.464], ref = [0.3229, 0.3628, 0.3987];
  const v = lam.map((l, i) => { const x = 14388 / (l * Math.max(T, 1)); const e = x < 0.01 ? x + x * x / 2 : Math.exp(Math.min(x, 80)) - 1; return 1 / (Math.pow(l, 5) * e) / ref[i]; });
  const m = Math.max(...v) || 1; return v.map(q => 255 * q / m);
}
$('#farToggle').addEventListener('click', () => { const c = $('#farCard'); c.hidden = !c.hidden; if (!c.hidden && innerWidth < 860) $('#panel').classList.add('closed'); $('#farToggle').classList.toggle('on', !c.hidden); farUpdate(true); });
$('#farClose').addEventListener('click', () => { $('#farCard').hidden = true; $('#farToggle').classList.remove('on'); });

// ---------------- Panel de datos ----------------
const fmt = (x, d = 2) => {
  if (!isFinite(x)) return '—';
  const ax = Math.abs(x);
  if (ax !== 0 && (ax >= 1e6 || ax < 1e-3)) { const e = Math.floor(Math.log10(ax)); return (x / 10 ** e).toFixed(2).replace('.', ',') + '×10' + sup(e); }
  return x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
};
const sup = (n) => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)] || (c === '-' ? '⁻' : c)).join('');
function kmStr(rM) { const km = rM * S.mass * MSUN_KM; return km >= 1e9 ? fmt(km / 1.496e8, 2) + ' UA' : fmt(km, km < 100 ? 2 : 0) + ' km'; }
function timeStr(sec) {
  if (!isFinite(sec)) return '—';
  if (sec < 1e-3) return fmt(sec * 1e6, 1) + ' µs'; if (sec < 1) return fmt(sec * 1e3, 1) + ' ms';
  if (sec < 120) return fmt(sec, 1) + ' s'; if (sec < 7200) return fmt(sec / 60, 1) + ' min';
  if (sec < 2 * 86400) return fmt(sec / 3600, 1) + ' h'; if (sec < 3.15e7 * 2) return fmt(sec / 86400, 1) + ' días';
  return fmt(sec / 3.156e7, 1) + ' años';
}
function row(key, label, val) { return `<div class="row"><span>${label}</span><b>${val}</b><button class="q" data-q="${key}" aria-label="Qué es">?</button></div>`; }

function updateData(cam) {
  const a = S.a, { rp, rm } = hz(), M = S.mass;
  const both = (r) => `${fmt(r, 3)} M · ${kmStr(r)}`;
  let h = `<h4>El agujero negro</h4>`;
  h += row('unidad', 'Escala: 1 M =', `${kmStr(1)} · ${timeStr(M * MSUN_S)}`);
  h += row('horizonte', 'Horizonte de eventos', both(rp));
  if (a > 0.001) h += row('interior', 'Horizonte interior', both(rm));
  h += row('ergo', 'Ergosfera (ecuador)', both(2));
  h += row('fotones', 'Órbita de la luz', a > 0.001 ? `${fmt(P.photonR(a, true), 2)} M a favor · ${fmt(P.photonR(a, false), 2)} M en contra` : both(3));
  h += row('isco', 'Última órbita estable', a > 0.001 ? `${fmt(P.iscoR(a, true), 2)} M a favor · ${fmt(P.iscoR(a, false), 2)} M en contra` : both(6));
  h += row('sombra', 'Ancho de la sombra (de lejos)', a > 0.001 ? `≈ ${fmt(P.criticalB(a, true) + P.criticalB(a, false), 2)} M en el ecuador` : `${fmt(2 * Math.sqrt(27), 2)} M`);
  h += row('eficiencia', 'Masa convertida en luz', fmt(disk.eta * 100, 1) + ' %');
  h += row('tdisco', 'Temperatura máx. del disco', fmt(disk.Tmax, 0) + ' K' + (S.visualT ? ' (mostrando ' + fmt(S.Tvis, 0) + ' K)' : ''));
  const holeH = h; h = `<h4>Tu cámara</h4>`;
  const r = rOf(cam.pos);
  h += row('distancia', 'Distancia (r)', both(r));
  if (cam.kind === 'zamo') {
    const z = P.zamo(cam.pos, a);
    h += row('reloj', 'Tu reloj vs. uno lejano', `1 s lejos = ${fmt(z.alpha, 4)} s tuyos`);
    const om = frameDrag(cam.pos);
    if (a > 0.001) h += row('arrastre', 'Arrastre del espacio', om > 0 ? `1 vuelta cada ${timeStr(2 * Math.PI / om * M * MSUN_S)}` : '—');
    if (a > 0.001 && inErgo(cam.pos)) h += `<p class="warn">Estás dentro de la ergosfera: acá es imposible quedarse quieto respecto de las estrellas; la cámara gira con el espacio.</p>`;
  } else {
    const F = S.fall;
    h += row('tpropio', 'Tiempo en tu reloj', `${fmt(F.tau, 2)} M · ${timeStr(F.tau * M * MSUN_S)}`);
    const inside = r < rp;
    h += row('estado', 'Estado', inside ? '<span class="hot">dentro del horizonte</span>' : 'fuera del horizonte');
    if (!inside) {
      const z = P.zamo(cam.pos, a);
      if (z) { const g = -P.dot4(cam.u, z.u, cam.pos, a); h += row('vlocal', 'Velocidad local', fmt(Math.sqrt(Math.max(1 - 1 / (g * g), 0)) * 100, 2) + ' % de c'); }
    } else if (a < 0.02) {
      const x = Math.min(r / 2, 1), tmax = 2 * (Math.asin(Math.sqrt(x)) - Math.sqrt(x * (1 - x)));
      h += row('tmax', 'Tiempo máximo que te queda', `${fmt(tmax, 3)} M · ${timeStr(tmax * M * MSUN_S)}`);
    }
  }
  const Rm = r * M * MSUN_KM * 1000, tid = 2 * GM_SUN * M * 2 / (Rm * Rm * Rm) / 9.81;
  h += row('marea', 'Estirón de marea (cuerpo de 2 m)', `≈ ${fmt(tid, tid < 10 ? 3 : 0)} g`);
  $('#data').innerHTML = h + holeH;
}
function inErgo(pos) { // g_tt > 0  ⇔  f > 1
  return P.geom(pos[0], pos[1], pos[2], S.a).f > 1;
}
function frameDrag(pos) { // ω = -g_tφ/g_φφ (Killing ∂φ = -y∂x + x∂y)
  const G = P.geom(pos[0], pos[1], pos[2], S.a);
  const lphi = -pos[1] * G.lx + pos[0] * G.ly;
  const gtp = G.f * lphi, gpp = pos[0] ** 2 + pos[1] ** 2 + G.f * lphi * lphi;
  return gpp > 1e-9 ? -gtp / gpp : NaN;
}

// ---------------- Explicaciones ----------------
const EXPL = {
  unidad: ['La unidad M', 'Todo se mide en M = GM/c², la mitad del radio del horizonte de un agujero sin giro. Para 1 masa solar, M ≈ 1,48 km o 4,9 microsegundos. Por eso la imagen es idéntica para cualquier masa si medís las distancias en M: la masa solo cambia la escala (kilómetros, segundos, fuerza de marea y temperatura del disco), no la forma.'],
  horizonte: ['Horizonte de eventos', 'La superficie de no retorno: lo que la cruza hacia adentro no puede volver a salir, ni siquiera la luz. Su radio es r₊ = M + √(M² − a²). Sin giro mide 2M (el radio de Schwarzschild); con giro máximo se acerca a 1M.'],
  interior: ['Horizonte interior', 'Solo existe si el agujero gira. Entre los dos horizontes todo está obligado a avanzar hacia adentro, como el tiempo obliga a avanzar hacia el futuro. Más allá del horizonte interior, la solución de Kerr es inestable y no se la considera una descripción confiable de un agujero real; por eso la caída se detiene ahí.'],
  ergo: ['Ergosfera', 'Zona fuera del horizonte donde el giro arrastra el espacio con tanta fuerza que nada puede quedarse quieto respecto de las estrellas lejanas: todo está obligado a girar con el agujero. En el ecuador su borde está siempre en 2M y en los polos toca el horizonte. A diferencia del horizonte, de la ergosfera sí se puede salir.'],
  fotones: ['Órbita de la luz', 'Radio donde la luz puede dar vueltas en círculo. Esas órbitas son inestables: un rayo que pasa cerca da algunas vueltas y después cae o escapa. Esa luz forma el anillo fino y brillante que bordea la sombra. A favor del giro la órbita queda más cerca del agujero; en contra, más lejos. Por eso con giro la sombra se aplana de un lado.'],
  isco: ['Última órbita estable (ISCO)', 'La órbita circular estable más cercana. Más adentro el gas ya no puede orbitar y cae en espiral, así que ahí empieza el borde interior del disco. Sin giro está en 6M; con giro máximo y a favor del giro baja casi hasta 1M, y en contra sube a 9M.'],
  sombra: ['La sombra', 'La zona oscura que se ve de lejos es más grande que el horizonte: la gravedad curva los rayos que pasan cerca, y todos los que pasan a menos de cierta distancia terminan cayendo. Sin giro, el radio aparente es √27·M ≈ 5,2M, unas 2,6 veces el radio del horizonte. Es lo que fotografió el Event Horizon Telescope en M87* y Sgr A*.'],
  eficiencia: ['Masa convertida en luz', 'Fracción de la masa del gas que se convierte en radiación mientras baja en espiral hasta la última órbita estable. Es la energía de enlace de esa órbita: 5,7 % sin giro y hasta ~32 % con giro máximo. Como comparación, la fusión nuclear en el Sol convierte el 0,7 %.'],
  tdisco: ['Temperatura del disco', 'Temperatura máxima de la superficie del disco según el modelo de disco delgado de Novikov-Thorne (perfil de Page-Thorne), con la tasa de alimentación elegida. Un agujero de 10 M☉ tiene el disco a millones de grados y emite sobre todo rayos X. Los agujeros más masivos tienen discos más fríos: la misma tasa relativa de alimentación se reparte sobre un área mucho mayor.'],
  distancia: ['Distancia (r)', 'Coordenada radial de Boyer-Lindquist: el radio de la esfera que pasa por tu posición, definido de modo que su área es (casi) 4πr². Cerca del agujero, la distancia que medirías con una regla hasta el horizonte es mayor que la diferencia de r: el espacio está estirado.'],
  reloj: ['Dilatación gravitacional del tiempo', 'Cuánto tiempo pasa en tu reloj por cada segundo de un observador muy lejano. Cerca del horizonte tu reloj va cada vez más lento respecto del lejano, y tiende a cero justo en el horizonte. La cámara está «flotando» sin momento angular (observador ZAMO), sostenida por cohetes imaginarios.'],
  arrastre: ['Arrastre del espacio', 'El giro del agujero arrastra el espacio a su alrededor (efecto Lense-Thirring). Para flotar sin momento angular, la cámara tiene que girar con ese arrastre: acá se muestra cuánto tarda en dar una vuelta completa, medido por un reloj lejano. Lejos del agujero el arrastre es despreciable; cerca del horizonte, enorme.'],
  farClock: ['El reloj visto desde lejos', 'Un observador quieto y lejos ve el reloj de la sonda por la luz que le llega. Cada señal tarda más que la anterior en salir del pozo, así que ve el reloj ir cada vez más lento y congelarse en un valor apenas anterior al cruce del horizonte. No es una ilusión de la vista: para él, la sonda nunca cruza en ningún momento de su tiempo. Para la sonda, en cambio, el cruce ocurre en un tiempo finito y sin nada especial.'],
  farRate: ['Ritmo visto', 'Cuántos segundos del reloj de la sonda ve pasar el lejano por cada segundo propio. Combina la dilatación gravitacional del tiempo y el efecto Doppler de alejarse cayendo.'],
  farZ: ['Corrimiento al rojo', 'La luz llega con longitudes de onda estiradas por el mismo factor que el reloj se ve frenado: lo verde se vuelve rojo, luego infrarrojo, luego ondas de radio, y después no se detecta.'],
  farB: ['Brillo', 'Llega menos energía por fotón, y los fotones llegan cada vez más espaciados, así que el brillo total cae muy rápido (con la cuarta potencia del factor de corrimiento). Cerca del horizonte se apaga exponencialmente, a un ritmo fijado por la «gravedad superficial» del horizonte.'],
  tpropio: ['Tiempo en tu reloj', 'El tiempo propio: el que marca el reloj de quien cae. Para un observador lejano, la caída parece congelarse en el horizonte, pero para vos no hay nada especial ahí: lo cruzás en un tiempo finito.'],
  estado: ['Dentro o fuera', 'Dentro del horizonte, avanzar hacia el centro es tan inevitable como avanzar hacia el futuro. Mirá hacia atrás: el universo exterior se sigue viendo, porque la luz de afuera sigue entrando.'],
  vlocal: ['Velocidad local', 'Tu velocidad medida por un observador que flota en ese mismo punto. Se acerca a la de la luz a medida que te acercás al horizonte, donde ya ningún observador puede flotar.'],
  tmax: ['Tiempo máximo restante', 'Sin giro, una vez dentro del horizonte llegar a la singularidad es inevitable. El tiempo propio máximo que te queda (si apagaras los motores en el momento justo) es como mucho πM desde el horizonte. Encender cohetes para «resistir» solo lo acorta.'],
  marea: ['Estirón de marea', 'Diferencia de aceleración entre la cabeza y los pies de un cuerpo de 2 m que apunta hacia el agujero (aproximación newtoniana, 2GML/r³). Es lo que estira los cuerpos (espaguetificación). Con 10 M☉ es letal mucho antes del horizonte; con millones de masas solares cruzás el horizonte sin notar nada.'],
  doppler: ['Efectos relativistas en la luz', 'El gas del disco gira cerca de la velocidad de la luz: el lado que viene hacia vos se ve más brillante y azulado, y el que se aleja, más tenue y rojizo (efecto Doppler relativista). Además, la luz pierde energía al salir del pozo gravitacional (corrimiento al rojo gravitacional), y tu propio movimiento también cambia los colores del cielo. Si los apagás ves una versión que no es real, útil para comparar.'],
  visualT: ['Temperatura visual', 'El disco real de un agujero estelar está a millones de grados: casi toda su luz son rayos X, y la poca luz visible se ve blanco-azulada. Esta opción le asigna una temperatura que el ojo distingue como color, para ver mejor cómo cambia con el Doppler y el corrimiento al rojo. No es real.'],
  eht: ['Vista tipo EHT', 'El Event Horizon Telescope observa en ondas de radio de 1,3 mm. A esa longitud de onda lo que brilla no es un disco delgado y opaco (como el de la vista normal) sino gas muy caliente, ralo y transparente que rodea al agujero y gira con él. Esta vista suma la emisión de ese gas a lo largo de cada rayo (con el refuerzo g³ del Doppler y el corrimiento al rojo: el lado que se acerca brilla más), y después la desenfoca con el tamaño del haz del EHT, que es más o menos la mitad del diámetro del anillo para M87* y Sgr A*. El resultado se parece a las fotos reales: un anillo borroso, más brillante de un lado, con la sombra en el medio. El modelo del gas es simple (una nube gruesa con brillo que cae con la distancia), no una simulación magnetohidrodinámica como las del EHT.'],
  bloom: ['Destello', 'Las zonas casi saturadas se desenfocan y se suman encima, como pasa en las lentes de una cámara o en tu ojo al mirar algo muy brillante. No es física del agujero: es cómo lo registraría una cámara. Se puede apagar.'],
  ehtBlur: ['Resolución del telescopio', 'Un telescopio del tamaño de la Tierra, observando a 1,3 mm, resuelve unos 20 microsegundos de arco, y el anillo de M87* mide unos 42: por eso la imagen real es un anillo grueso y borroso. Las fotos publicadas se ven algo más nítidas porque son reconstrucciones hechas con algoritmos a partir de los datos. Con resolución perfecta ves lo que no se puede fotografiar todavía: el anillo de fotones, fino y nítido.'],
  spinDisk: ['Disco que gira', 'Anima la textura del disco: cada anillo gira con su propia velocidad de órbita (Kepler en Kerr), así que el interior da vueltas mucho más rápido que el borde y las manchas se estiran en espirales. La velocidad está acelerada: abajo ves a cuánto tiempo real equivale cada segundo. Mientras gira, la imagen se recalcula todo el tiempo a menor resolución, así que gasta más batería. La forma y los colores del disco (Doppler, corrimiento) no cambian con el giro: ya estaban calculados para un disco que gira.'],
  turb: ['Turbulencia', 'Los discos reales son turbulentos por sus campos magnéticos. La textura de esta opción es ilustrativa: no sale de una simulación de esa turbulencia, pero ayuda a seguir con la vista cómo la lente deforma el disco.'],
  estrellas: ['Brillo de las estrellas', 'En una foto real con la exposición ajustada al disco, las estrellas de fondo no se verían. Esta perilla las hace visibles para poder ver la lente gravitacional. Las estrellas son generadas, no un mapa del cielo real.'],
  mdot: ['Tasa de alimentación', 'Cuánto gas cae, como fracción del límite de Eddington (el ritmo al que la presión de la luz emitida frena la caída del gas). El modelo de disco delgado vale bien por debajo de ~0,3.'],
  giro: ['Giro (a/M)', 'Momento angular del agujero en unidades de su masa. 0 = sin giro (Schwarzschild). El máximo teórico es 1. En la práctica, el gas que cae y emite luz lo frena cerca de 0,998 (límite de Thorne), por eso el control llega hasta ahí.'],
  gargantua: ['Gargantúa (Interstellar)', 'El agujero negro de la película Interstellar, con los valores que usa Kip Thorne en The Science of Interstellar: 100 millones de masas solares y un giro muy rápido, cerca del máximo. Este simulador llega hasta 0,998 de giro, así que el preset usa ese tope. Es un agujero de ficción con parámetros pensados para ser físicamente posibles.'],
  masa: ['Masa', 'Masa del agujero en masas solares. Cambia la escala física (kilómetros, tiempos, fuerza de marea y temperatura del disco), pero no la forma de la imagen si medís las distancias en M.'],
  modos: ['Modos de cámara', 'Orbitar y Volar: la cámara «flota» sin momento angular (como sostenida por cohetes) y por eso no puede acercarse más que un poco por encima del horizonte. Caer: la soltás desde donde está y cae libremente siguiendo las ecuaciones de la relatividad general; puede cruzar el horizonte. En todos los modos podés mirar alrededor arrastrando.'],
};
function showExpl(k) { const e = EXPL[k]; if (!e) return; $('#exT').textContent = e[0]; $('#exB').textContent = e[1]; $('#ex').hidden = false; }
document.addEventListener('click', (e) => { const q = e.target.closest('[data-q]'); if (q) showExpl(q.dataset.q); });
$('#exClose').addEventListener('click', () => { $('#ex').hidden = true; });

// ---------------- Controles ----------------
let toastTimer = 0;
function toast(msg, ms = 3200) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, ms); }

function massFromSlider(v) { return Math.pow(10, v); }
function bind(id, fn, fmtFn) {
  const el = $('#' + id), out = $('#' + id + 'V');
  const upd = () => { fn(el.type === 'checkbox' ? el.checked : parseFloat(el.value)); if (out && fmtFn) out.textContent = fmtFn(parseFloat(el.value)); };
  el.addEventListener('input', upd); upd();
}
function physChanged() {
  if (S.mode === 'fall' && F_released()) resetFall();
  // mantener la cámara fuera del mínimo al cambiar el giro
  if (S.mode === 'orbit') { let g = 0; while (rOf(camAbsPos()) < hoverMin() && g++ < 200) S.orbit.R *= 1.05; }
  if (S.mode === 'fly') while (rOf(S.fly.pos) < hoverMin()) S.fly.pos = S.fly.pos.map(v => v * 1.05);
  recomputeDisk(); syncDist(); markDirty();
}
bind('mass', (v) => { S.mass = massFromSlider(v); physChanged(); }, (v) => fmt(massFromSlider(v), 0) + ' M☉');
bind('spin', (v) => { S.a = v; physChanged(); }, (v) => v.toFixed(3).replace('.', ','));
bind('diskOn', (v) => { S.diskOn = v; markDirty(); });
bind('mdot', (v) => { S.mdot = Math.pow(10, v); recomputeDisk(); markDirty(); }, (v) => fmt(Math.pow(10, v), 3).replace(/^/, '') + ' × Eddington');
bind('diskOut', (v) => { S.diskOut = v; recomputeDisk(); markDirty(); }, (v) => v + ' M');
bind('doppler', (v) => { S.doppler = v; markDirty(); });
bind('visualT', (v) => { S.visualT = v; $('#TvisRow').hidden = !v; markDirty(); updateDataSoon(); });
bind('Tvis', (v) => { S.Tvis = v; markDirty(); }, (v) => fmt(v, 0) + ' K');
bind('turb', (v) => { S.turb = v; markDirty(); });
bind('spinDisk', (v) => { S.spinDisk = v; $('#spinRow').hidden = !v; if (v && !S.turb) { const t = $('#turb'); t.checked = true; t.dispatchEvent(new Event('input')); } markDirty(); });
bind('spinRate', (v) => { S.spinRate = Math.pow(10, v); }, (v) => { const r = Math.pow(10, v); return fmt(r, 0) + ' M/s · 1 s = ' + timeStr(r * S.mass * MSUN_S); });
bind('ev', (v) => { S.ev = v; markDirty(); }, (v) => (v > 0 ? '+' : '') + v.toFixed(1).replace('.', ','));
bind('stars', (v) => { S.stars = v; markDirty(); }, (v) => v.toFixed(2).replace('.', ','));
bind('milky', (v) => { S.milky = v; markDirty(); }, (v) => v.toFixed(2).replace('.', ','));
bind('fov', (v) => { S.fov = v; markDirty(); }, (v) => v + '°');
bind('bloom', (v) => { S.bloom = v; markDirty(); });
bind('eht', (v) => { S.eht = v; $('#ehtRow').hidden = !v; S.ehtGain = 0.5; markDirty(); });
$('#ehtRes').addEventListener('change', (e) => { S.ehtRes = +e.target.value; markDirty(); });
$('#ehtM87').addEventListener('click', () => { if (S.mode !== 'orbit') setMode('orbit'); S.orbit.el = 73 * Math.PI / 180; S.orbit.R = 80; S.orbit.az = Math.PI * 1.5; syncDist(); const f = $('#fov'); f.value = 16; f.dispatchEvent(new Event('input')); const e = $('#eht'); if (!e.checked) { e.checked = true; e.dispatchEvent(new Event('input')); } markDirty(); });
bind('dist', (v) => { S.orbit.R = Math.pow(10, v); zoom(1); }, (v) => fmt(Math.pow(10, v), Math.pow(10, v) < 10 ? 1 : 0) + ' M');
$('#quality').value = S.quality;
$('#quality').addEventListener('change', (e) => { if (!QCAP[e.target.value]) { e.target.value = S.quality; return; } S.quality = e.target.value; markDirty(); });
function updateDataSoon() { if (curCam) updateData(curCam); }
function syncDist() { const d = $('#dist'); d.value = Math.log10(S.orbit.R); $('#distV').textContent = fmt(S.orbit.R, S.orbit.R < 10 ? 1 : 0) + ' M'; }
function applyPreset(b) {
  const m = $('#mass'); m.value = Math.log10(+b.dataset.mass); m.dispatchEvent(new Event('input'));
  if (b.dataset.spin) { const sp = $('#spin'); sp.value = b.dataset.spin; sp.dispatchEvent(new Event('input')); }
  if (b.dataset.toast) toast(b.dataset.toast, 9000);
}
document.querySelectorAll('#pHole [data-mass]').forEach(b => b.addEventListener('click', () => applyPreset(b)));

// Pestañas del panel
// (solo las del panel principal: las otras secciones tienen sus propias pestañas y paneles)
document.querySelectorAll('#panel .tabs button[data-pane]').forEach(b => b.addEventListener('click', () => {
  const open = b.classList.contains('on') && !$('#panel').classList.contains('closed');
  document.querySelectorAll('#panel .tabs button[data-pane]').forEach(x => x.classList.toggle('on', x === b));
  document.querySelectorAll('#panel .pane').forEach(p => p.hidden = p.id !== b.dataset.pane);
  $('#panel').classList.toggle('closed', open && isNarrow());
}));
const isNarrow = () => innerWidth < 860;
$('#grip').addEventListener('click', () => $('#panel').classList.toggle('closed'));

// Modos
function setMode(m) {
  if (m === S.mode) return;
  if (m === 'fly') {
    const pos = S.mode === 'orbit' ? camAbsPos() : (S.fall && !F_released() ? S.fall.start.slice() : S.fly.pos);
    const src = S.mode === 'orbit' ? orbitPos().map(v => -v) : (S.fall ? yawPitchVec(S.fall.yaw, S.fall.pitch) : [1, 0, 0]);
    S.fly.pos = pos.slice(); S.fly.yaw = Math.atan2(src[1], src[0]); S.fly.pitch = Math.asin(src[2] / Math.hypot(...src));
  }
  if (m === 'fall') startFallSetup();
  if (m === 'orbit' && S.mode === 'fall') { /* volver a la órbita guardada */ }
  S.mode = m;
  document.querySelectorAll('#modes button[data-mode]').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
  $('#flyUI').hidden = !(m === 'fly' && isTouch);
  $('#fallUI').hidden = m !== 'fall';
  $('#distRow').hidden = m !== 'orbit';
  if (m === 'fly' && !isTouch) toast('WASD para moverte, Q/E para bajar/subir, Shift para ir más rápido. Arrastrá para mirar.', 5000);
  updateFallUI(); markDirty();
}
document.querySelectorAll('#modes button[data-mode]').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
function updateFallUI() {
  const F = S.fall; if (!F) return;
  $('#fallGo').textContent = !F.released ? 'Soltar' : F.ended ? 'Terminó' : F.running ? 'Pausa' : 'Seguir';
  $('#fallGo').disabled = F.ended;
}
$('#fallGo').addEventListener('click', () => { const F = S.fall; if (!F.released) releaseFall(); else if (!F.ended) { F.running = !F.running; updateFallUI(); markDirty(); } });
$('#fallReset').addEventListener('click', resetFall);
bind('rate', (v) => { if (S.fall) S.fall.rate = v; else S.fallRate = v; }, (v) => v + ' M/s');


// ---------------- Inicio ----------------
recomputeDisk();
resize(); syncDist();
$('#panel').classList.toggle('closed', isNarrow());
requestAnimationFrame(frame);
window.__sim = { rt, gl, S, markDirty, setMode, camera, releaseFall, stepFall, P, status: () => ({ row: refineRow, h: high.h, inter: interScale, frame: frameAvg }) };
