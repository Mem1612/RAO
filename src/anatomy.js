// Sección Anatomía: corte 3D de cada astro y corte meridional del agujero negro de Kerr.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const BODIES = window.ANATOMY;
const ST = { s: 'Sólido', l: 'Líquido', g: 'Gas / fluido', p: 'Plasma', m: 'Mezcla', d: 'Materia degenerada' };
const KIND = { s: 0, l: 1, g: 2, p: 3, m: 4, d: 5 };
const SURF = { rock: 0, earth: 1, bands: 2, flat: 3, cloud: 4, star: 5, ice: 6, ns: 7, wd: 8, haze: 9, mars: 10, moon: 11, io: 12, comet: 13, metal: 14, rubble: 15, ice2: 16, ice3: 17, triton: 18, pluto: 19, charon: 20, ceres: 21, iapetus: 22, rock2: 23, hotj: 24, ocean: 25 };
const A = { open: false, idx: BODIES.findIndex((b) => b.id === 'tierra'), sel: -1, scale: 'auto', yaw: 0.55, pitch: -0.32, spin: 0, dist: 3.2, auto: true, dirty: true,
  bhA: 0.9, fps: 0, last: 0, t0: performance.now() };
const cv = $('#anaC'), bhc = $('#anaBH');
let gl = null, prog = null, U = {}, vao = null;

const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes, uOff; uniform mat3 uRot; uniform float uDist, uTime, uBump, uCut, uSpin; uniform vec3 uAxes, uLook;
uniform int uN, uSel, uSurf; uniform float uR[16]; uniform vec3 uC[16]; uniform float uK[16]; uniform float uU[16];
out vec4 o;
float h3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p*=2.03; a*=.5; } return s; }
vec3 surface(vec3 p, vec3 n, float mu0, out float emis){
  emis = 0.; vec3 c = uLook; float f = fbm(p*4.0);
  if (uSurf==5){ float mu = mu0; emis=1.; float g = fbm(p*18.+uTime*.05);
    return c*(0.55+0.45*pow(mu,0.5))*(0.85+0.3*g); }
  if (uSurf==7){ emis=1.; return mix(vec3(.6,.75,1.), vec3(1.), fbm(p*10.)); }
  if (uSurf==8){ emis=1.; return vec3(.88,.92,1.)*(0.9+0.1*f); }
  if (uSurf==1){ float land = smoothstep(.52,.56,fbm(p*2.5+3.)); vec3 g = mix(vec3(.1,.25,.55), mix(vec3(.25,.45,.2), vec3(.55,.45,.3), fbm(p*7.)), land);
    float ice = smoothstep(.82,.9,abs(p.y)); g = mix(g, vec3(.95), ice); float cl = smoothstep(.55,.75,fbm(p*3.+vec3(uTime*.01,0,0)));
    return mix(g, vec3(1.), cl*.75); }
  if (uSurf==2||uSurf==24){ float b = p.y*9.+fbm(p*vec3(2.,8.,2.))*2.5; float s = .5+.5*sin(b);
    vec3 c2 = uSurf==24 ? vec3(.9,.45,.2) : c*vec3(.78,.7,.62); if(uSurf==24) emis=.35; return mix(c, c2, s)*(0.9+0.15*f); }
  if (uSurf==3) return c*(0.92+0.12*fbm(vec3(p.x, p.y*6., p.z)));
  if (uSurf==4||uSurf==9) return c*(0.85+0.25*fbm(p*vec3(2.,5.,2.)+uTime*.01));
  if (uSurf==6||uSurf==16){ float cr = smoothstep(.02,.0,abs(fbm(p*5.)-.5)); return mix(c*(0.9+0.15*f), vec3(.55,.42,.35), cr*(uSurf==6?.8:.3)); }
  if (uSurf==10){ float d = fbm(p*3.); return mix(vec3(.55,.25,.12), vec3(.8,.45,.25), d)*(0.8+0.3*fbm(p*12.)); }
  if (uSurf==11||uSurf==0||uSurf==23){ float cra = smoothstep(.62,.66,fbm(p*9.)); return c*(0.7+0.45*f)*(1.-.25*cra); }
  if (uSurf==12){ float sp = smoothstep(.6,.64,fbm(p*6.)); return mix(c*(0.85+0.25*f), vec3(.25,.12,.05), sp); }
  if (uSurf==13||uSurf==15) return c*(0.6+0.8*fbm(p*10.));
  if (uSurf==14) return c*(0.75+0.5*fbm(p*14.));
  if (uSurf==17) return mix(c*0.8, vec3(.85), smoothstep(.66,.7,fbm(p*10.))*.6);
  if (uSurf==18) return mix(vec3(.75,.65,.62), vec3(.92,.86,.82), fbm(p*6.));
  if (uSurf==19){ float heart = smoothstep(.5,.3,length(p.xy-vec2(.35,-.1))); return mix(vec3(.55,.35,.22)*(0.8+0.4*f), vec3(.95,.9,.85), heart); }
  if (uSurf==20) return mix(vec3(.55,.53,.52), vec3(.45,.22,.15), smoothstep(.75,.9,p.y))*(0.85+0.3*f);
  if (uSurf==21) return c*(0.8+0.4*f) + vec3(1.)*smoothstep(.75,.78,fbm(p*12.))*.6;
  if (uSurf==22) return mix(vec3(.12,.1,.08), vec3(.9,.88,.84), smoothstep(-.2,.2,p.x+0.3*fbm(p*3.)));
  if (uSurf==25) return mix(vec3(.08,.25,.6), vec3(.9), smoothstep(.55,.75,fbm(p*3.+uTime*.01))*.7);
  return c*(0.8+0.4*f);
}
vec3 layerCol(int i, vec3 p, float r, out float emis){
  vec3 c = uC[i]; float k = uK[i]; emis = 0.;
  float rin = i>0 ? uR[i-1] : 0., rout = uR[i], t = clamp((r-rin)/max(rout-rin,1e-4),0.,1.);
  if (k<.5) c *= 0.82+0.32*fbm(p*26.);
  else if (k<1.5) c *= 0.88+0.14*sin(r*70.+fbm(p*5.+uTime*.05)*7.);
  else if (k<2.5) c *= mix(1.12, .88, t)*(0.95+0.08*fbm(p*8.));
  else if (k<3.5){ c *= 0.9+0.25*fbm(p*12.+vec3(0.,uTime*.08,0.)); emis = 1.; }
  else if (k<4.5) c = mix(c, c*0.55, step(.58, n3(p*48.)))*(0.9+0.15*fbm(p*9.));
  else { c *= 0.92+0.1*sin(p.x*90.)*sin(p.y*90.)*sin(p.z*90.); emis = .6; }
  return c;
}
void main(){
  vec2 fc = gl_FragCoord.xy - uOff;
  vec2 q = (2.*fc - uRes)/min(uRes.x, uRes.y);
  vec3 ro = vec3(0.,0.,uDist), rd = normalize(vec3(q*0.55, -1.));
  vec3 rob = uRot*ro, rdb = uRot*rd;
  vec3 so = rob/uAxes, sd = rdb/uAxes;
  float a = dot(sd,sd), b = dot(so,sd), c0 = dot(so,so)-1., D = b*b-a*c0;
  vec3 bg = vec3(.02,.025,.04) + vec3(.03,.035,.05)*(1.-length(q)*.5);
  if (D<0.) { o = vec4(bg,1.); return; }
  float sq = sqrt(D), t0 = (-b-sq)/a, t1 = (-b+sq)/a;
  if (t1<0.) { o = vec4(bg,1.); return; }
  vec3 p = so + t0*sd; vec3 L = normalize(uRot*normalize(vec3(.5,.6,1.)));
  bool cut = uCut>.5 && p.x>0. && p.z>0.;
  if (!cut){
    vec3 n = normalize(p/uAxes); n = normalize(n + uBump*(vec3(fbm(p*5.),fbm(p*5.+7.),fbm(p*5.+13.))-.5));
    float emis; float mu0 = clamp(dot(n, normalize(-sd)), 0., 1.); float cs = cos(uSpin), ss = sin(uSpin); vec3 ps = vec3(cs*p.x+ss*p.z, p.y, -ss*p.x+cs*p.z); vec3 col = surface(ps, n, mu0, emis);
    float dif = max(dot(n,L),0.);
    vec3 lit = col*(0.18+0.95*dif);
    col = mix(lit, col*(0.75+0.35*dif), emis);
    o = vec4(col,1.); return;
  }
  float tx = sd.x<0. ? -so.x/sd.x : 1e9, tz = sd.z<0. ? -so.z/sd.z : 1e9;
  float te = min(tx,tz);
  if (te>=t1) { o = vec4(bg,1.); return; }
  vec3 pc = so + te*sd; vec3 n = tx<tz ? vec3(1.,0.,0.) : vec3(0.,0.,1.);
  float r = length(pc);
  int li = uN-1; for (int i=0;i<16;i++){ if (i>=uN) break; if (r<=uR[i]) { li = i; break; } }
  float emis; vec3 col = layerCol(li, pc, r, emis);
  float fw = fwidth(r)*1.3;
  for (int i=0;i<16;i++){ if (i>=uN-1) break; float d = abs(r-uR[i]);
    float line = 1.-smoothstep(0., fw, d);
    if (uU[i]>.5 || uU[i+1]>.5) { float ang = atan(tx<tz ? pc.z : pc.x, pc.y); line *= step(.5, fract(ang*18.)); }
    col = mix(col, vec3(.05), line*.85); }
  if (li==uSel){ col = col*1.25+vec3(.06); float dIn = li>0 ? r-uR[li-1] : 1., dOut = uR[li]-r;
    float edge = 1.-smoothstep(0., fw*2.2, min(dIn,dOut)); col = mix(col, vec3(1.,.82,.45), edge); }
  float dif = 0.55+0.45*max(dot(n,L),0.);
  col = mix(col*dif, col, emis*.7);
  float rim = smoothstep(.985,1.,r); col = mix(col, col*.6, rim);
  o = vec4(col,1.);
}`;

function initGL() {
  gl = cv.getContext('webgl2', { antialias: false, preserveDrawingBuffer: false });
  if (!gl) return false;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  for (const n of ['uRes', 'uOff', 'uRot', 'uDist', 'uTime', 'uBump', 'uCut', 'uSpin', 'uAxes', 'uLook', 'uN', 'uSel', 'uSurf', 'uR', 'uC', 'uK', 'uU']) U[n] = gl.getUniformLocation(prog, n);
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  return true;
}
const body = () => BODIES[A.idx];
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
function scaleMode() { return A.scale === 'auto' ? (body().visible ? 'vis' : 'real') : A.scale; }
function dispRadii(b) {
  const L = b.L, real = L.map((l) => l.r);
  if (scaleMode() === 'real') return real.map((r, i) => Math.max(r, (i + 1) * 0.004));
  const th = L.map((l, i) => Math.max(l.r - (i ? L[i - 1].r : 0), 0));
  const minT = Math.min(0.09, 0.5 / L.length);
  const t2 = th.map((t) => Math.min(Math.max(t, minT), L.length > 2 ? 0.45 : 1)); const sum = t2.reduce((s, x) => s + x, 0);
  let acc = 0; return t2.map((t) => (acc += t / sum));
}
function rotM() {
  const cy = Math.cos(A.yaw), sy = Math.sin(A.yaw), cp = Math.cos(A.pitch), sp = Math.sin(A.pitch);
  // cámara→cuerpo: primero inclinación (x), luego giro (y)
  const Rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp], Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy];
  const m = (a, b) => { const r = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[i * 3 + k] * b[k * 3 + j]; r.push(s); } return r; };
  return m(Ry, Rx);
}
const mulV = (m, v) => [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]];
function off(el) { // centro óptico corrido por el panel (escritorio: a la izquierda del panel; celular: arriba de la hoja)
  el = el || cv; const dpr = el.clientWidth ? el.width / el.clientWidth : 1;
  if (innerWidth >= 860) return [-(372 * dpr) / 2, 0];
  const pn = $('#anaPanel'); const ph = pn.classList.contains('closed') ? 64 : Math.min(pn.offsetHeight, innerHeight * 0.5);
  return [0, (ph * dpr) / 2 * 0.9];
}
function draw() {
  const b = body();
  if (b.bh) { drawBH(); return; }
  const dpr = Math.min(devicePixelRatio || 1, innerWidth < 860 ? 1.5 : 1.75);
  const W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  gl.viewport(0, 0, W, H); gl.useProgram(prog); gl.bindVertexArray(vao);
  const R = dispRadii(b), n = R.length;
  const rr = new Float32Array(16), cc = new Float32Array(48), kk = new Float32Array(16), uu = new Float32Array(16);
  for (let i = 0; i < n; i++) { rr[i] = R[i]; const c = hex(b.L[i].c); cc.set(c, i * 3); kk[i] = KIND[b.L[i].st]; uu[i] = b.L[i].u ? 1 : 0; }
  const o2 = off();
  gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uOff, o2[0], o2[1]);
  gl.uniformMatrix3fv(U.uRot, true, new Float32Array(rotM()));
  gl.uniform1f(U.uDist, A.dist); gl.uniform1f(U.uTime, (performance.now() - A.t0) / 1000);
  gl.uniform1f(U.uBump, b.bumpy || 0); gl.uniform1f(U.uCut, 1); gl.uniform1f(U.uSpin, A.spin);
  const ax = axesOf(b); gl.uniform3f(U.uAxes, ax[0], ax[1], ax[2]);
  gl.uniform3fv(U.uLook, b.look || [.6, .6, .6]);
  gl.uniform1i(U.uN, n); gl.uniform1i(U.uSel, A.sel); gl.uniform1i(U.uSurf, SURF[b.surf] ?? 0);
  gl.uniform1fv(U.uR, rr); gl.uniform3fv(U.uC, cc); gl.uniform1fv(U.uK, kk); gl.uniform1fv(U.uU, uu);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}
function axesOf(b) { const ax = b.axes || (b.obl ? [1, 1 - b.obl, 1] : [1, 1, 1]); return b.axes ? [ax[0], ax[2], ax[1]] : ax; }
// misma geometría que el sombreador, para saber qué capa tocó el dedo
function pick(cx, cy) {
  const b = body(); if (b.bh) return pickBH(cx, cy);
  const rect = cv.getBoundingClientRect(), dpr = cv.width / rect.width, o2 = off();
  const fx = (cx - rect.left) * dpr - o2[0], fy = (rect.height - (cy - rect.top)) * dpr - o2[1];
  const mn = Math.min(cv.width, cv.height), qx = (2 * fx - cv.width) / mn, qy = (2 * fy - cv.height) / mn;
  const M = rotM(), ax = axesOf(b);
  let rd = [qx * 0.55, qy * 0.55, -1]; const l = Math.hypot(...rd); rd = rd.map((x) => x / l);
  const rob = mulV(M, [0, 0, A.dist]), rdb = mulV(M, rd);
  const so = rob.map((x, i) => x / ax[i]), sd = rdb.map((x, i) => x / ax[i]);
  const a = sd[0] ** 2 + sd[1] ** 2 + sd[2] ** 2, bb = so[0] * sd[0] + so[1] * sd[1] + so[2] * sd[2], c = so[0] ** 2 + so[1] ** 2 + so[2] ** 2 - 1, D = bb * bb - a * c;
  if (D < 0) return -2;
  const t0 = (-bb - Math.sqrt(D)) / a, t1 = (-bb + Math.sqrt(D)) / a; if (t1 < 0) return -2;
  const p = so.map((x, i) => x + t0 * sd[i]);
  if (!(p[0] > 0 && p[2] > 0)) return b.L.length - 1;
  const tx = sd[0] < 0 ? -so[0] / sd[0] : 1e9, tz = sd[2] < 0 ? -so[2] / sd[2] : 1e9, te = Math.min(tx, tz);
  if (te >= t1) return -2;
  const pc = so.map((x, i) => x + te * sd[i]), r = Math.hypot(...pc), R = dispRadii(b);
  for (let i = 0; i < R.length; i++) if (r <= R[i]) return i;
  return R.length - 1;
}

// ─── Agujero negro: corte meridional exacto en coordenadas de Kerr-Schild ──
function bhGeom(a) { const s = Math.sqrt(Math.max(0, 1 - a * a)); return { rp: 1 + s, rm: 1 - s }; }
function bhR(x, z, a) { const R2 = x * x + z * z, d = R2 - a * a; return Math.sqrt((d + Math.sqrt(d * d + 4 * a * a * z * z)) / 2); }
function bhRegion(x, z, a) {
  const g = bhGeom(a), r = bhR(x, z, a), ct = r > 1e-9 ? z / r : 0, rE = 1 + Math.sqrt(Math.max(0, 1 - a * a * ct * ct));
  if (r > rE + 1e-9) return -1; if (r > g.rp) return 0; if (r > g.rm) return 1; return 2;
}
const BHL = [
  { n: 'Ergosfera', st: 'g', c: '#7a4fd1', why: 'Entre el horizonte y esta superficie el espacio mismo gira con el agujero (arrastre de marcos): nada puede quedarse quieto respecto de las estrellas, ni siquiera la luz. Pero todavía se puede salir. De acá se puede extraer energía del giro: el proceso de Penrose.' },
  { n: 'Entre los dos horizontes', st: 'g', c: '#a8322a', why: 'Cruzado el horizonte externo, "r" deja de ser un lugar y pasa a comportarse como el tiempo: disminuye inevitablemente, como el tiempo avanza. Ninguna fuerza permite quedarse a una distancia fija.' },
  { n: 'Dentro del horizonte interno', st: 'g', c: '#2a6f9e', why: 'Pasado el horizonte interno (o de Cauchy), r vuelve a ser una dirección del espacio: en la solución exacta se podría evitar la singularidad. Pero ese horizonte es inestable: la radiación que cae se acumula ahí con energía infinitamente amplificada ("inflación de masa"), así que en un agujero real esta región probablemente no existe tal cual.' },
  { n: 'Anillo singular', st: 'd', c: '#ffffff', why: 'Donde la curvatura se vuelve infinita: un anillo de radio a·M en el plano ecuatorial, no un punto. La relatividad general deja de valer acá; hace falta una teoría cuántica de la gravedad.' },
  { n: 'Disco r = 0', st: 'g', c: '#ffd27a', why: 'La superficie plana encerrada por el anillo. En la solución matemática, atravesarla lleva a una región con r negativo donde la gravedad repele y hay curvas cerradas en el tiempo. Casi seguro no es física: es donde la solución ideal deja de ser creíble.' },
];
function bhView() { const w = bhc.clientWidth, h = bhc.clientHeight, o2 = off(bhc), dpr = w ? bhc.width / w : 1; const sc = Math.min(innerWidth >= 860 ? w - 372 : w, h) / 5.2; return { w, h, cx: (innerWidth >= 860 ? (w - 372) / 2 : w / 2), cy: h / 2 - (o2[1] / Math.max(dpr, 1)), sc }; }
function drawBH() {
  const dpr = Math.min(devicePixelRatio || 1, 2), w = bhc.clientWidth, h = bhc.clientHeight;
  if (bhc.width !== Math.round(w * dpr)) { bhc.width = Math.round(w * dpr); bhc.height = Math.round(h * dpr); }
  const g = bhc.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const V = bhView(), a = A.bhA, G = bhGeom(a);
  g.fillStyle = '#05060a'; g.fillRect(0, 0, w, h);
  // relleno por píxel a media resolución
  const step = 2, iw = Math.ceil(w / step), ih = Math.ceil(h / step), img = g.createImageData(iw, ih);
  const cols = BHL.slice(0, 3).map((l) => hex(l.c));
  for (let j = 0; j < ih; j++) for (let i = 0; i < iw; i++) {
    const x = (i * step - V.cx) / V.sc, z = -(j * step - V.cy) / V.sc;
    const reg = bhRegion(x, z, a), k = (j * iw + i) * 4;
    if (reg < 0) { const gr = (Math.abs((x * 2) % 1) < 0.02 || Math.abs((z * 2) % 1) < 0.02) ? 18 : 8; img.data[k] = gr; img.data[k + 1] = gr; img.data[k + 2] = gr + 6; img.data[k + 3] = 255; continue; }
    const c = cols[reg], sel = A.sel === reg ? 1.35 : 1;
    img.data[k] = Math.min(255, c[0] * 200 * sel); img.data[k + 1] = Math.min(255, c[1] * 200 * sel); img.data[k + 2] = Math.min(255, c[2] * 200 * sel); img.data[k + 3] = 255;
  }
  const tmp = document.createElement('canvas'); tmp.width = iw; tmp.height = ih; tmp.getContext('2d').putImageData(img, 0, 0);
  g.imageSmoothingEnabled = true; g.drawImage(tmp, 0, 0, iw * step, ih * step);
  // contornos exactos
  const P = (x, z) => [V.cx + x * V.sc, V.cy - z * V.sc];
  const ell = (r, col, dash) => { g.strokeStyle = col; g.setLineDash(dash || []); g.lineWidth = 1.5; g.beginPath(); for (let t = 0; t <= 64; t++) { const th = t / 64 * 2 * Math.PI; const [px, py] = P(Math.sqrt(r * r + a * a) * Math.sin(th), r * Math.cos(th)); t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); g.setLineDash([]); };
  g.strokeStyle = '#c9a8ff'; g.lineWidth = 1.5; g.beginPath();
  for (let t = 0; t <= 96; t++) { const th = t / 96 * 2 * Math.PI, ct = Math.cos(th), rE = 1 + Math.sqrt(1 - a * a * ct * ct); const [px, py] = P(Math.sqrt(rE * rE + a * a) * Math.sin(th), rE * ct); t ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke();
  ell(G.rp, '#ffb08a'); if (G.rm > 1e-3) ell(G.rm, '#8fd0ff', [5, 4]);
  const [ax1, ay] = P(-a, 0), [ax2] = P(a, 0);
  g.strokeStyle = A.sel === 4 ? '#fff' : '#ffd27a'; g.setLineDash([3, 3]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(ax1, ay); g.lineTo(ax2, ay); g.stroke(); g.setLineDash([]);
  g.fillStyle = '#fff'; for (const xx of [ax1, ax2]) { g.beginPath(); g.arc(xx, ay, A.sel === 3 ? 5 : 3.5, 0, 7); g.fill(); }
  // eje de giro y etiquetas
  g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(V.cx, V.cy - 2.9 * V.sc); g.lineTo(V.cx, V.cy + 2.9 * V.sc); g.stroke();
  g.font = '12px system-ui, sans-serif'; g.fillStyle = '#e8e6e1';
  const lab = (t, x, z, al) => { const [px, py] = P(x, z); g.textAlign = al || 'left'; g.fillText(t, px, py); };
  lab('eje de giro', 0.08, 2.75);
  lab('Ergosfera', Math.sqrt(4 + a * a) * 0.98 - 0.1, 0.55, 'right');
  lab('Horizonte externo r₊', Math.sqrt(G.rp * G.rp + a * a) * 0.7 + 0.15, G.rp * 0.71 + 0.12);
  if (G.rm > 0.05) lab('Horizonte interno r₋', -Math.sqrt(G.rm * G.rm + a * a) - 0.1, -0.35, 'right');
  lab('Anillo singular', a + 0.08, -0.18);
  g.fillStyle = 'rgba(255,255,255,.55)'; g.textAlign = 'left'; const yb = Math.min(V.cy + 2.45 * V.sc, h - 140); g.fillText('Corte que contiene el eje de giro (Kerr-Schild).', 12, yb); g.fillText('Cada cuadro mide 0,5 M. Tocá una región.', 12, yb + 16);
}
function pickBH(cx, cy) {
  const rect = bhc.getBoundingClientRect(), V = bhView(), a = A.bhA;
  const x = (cx - rect.left - V.cx) / V.sc, z = -(cy - rect.top - V.cy) / V.sc;
  if (Math.abs(z) < 0.08 && Math.abs(Math.abs(x) - a) < 0.1 && a > 0.05) return 3;
  if (Math.abs(z) < 0.06 && Math.abs(x) < a) return 4;
  return bhRegion(x, z, a);
}

// ─── Panel ────────────────────────────────────────────────────────────────
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
function km(x) { if (x >= 1e6) return fmt(x / 1e6, 1) + ' millones de km'; if (x >= 100) return fmt(Math.round(x)) + ' km'; if (x >= 1) return fmt(x, 1) + ' km'; return fmt(x * 1000) + ' m'; }
function sizeCompare(b) {
  const RE = 6371, refs = [['la Tierra', RE], ['la Luna', 1737.4], ['el Sol', 695700], ['Júpiter', 69911]];
  const pick = b.R > 200000 ? refs[2] : b.R > 20000 ? refs[3] : b.R > 1000 ? refs[0] : refs[1];
  const k = b.R / pick[1];
  const txt = k >= 1 ? `${fmt(k, k < 10 ? 2 : 0)} veces el radio de ${pick[0]}` : `${fmt(k * 100, k < 0.1 ? 2 : 0)} % del radio de ${pick[0]}`;
  const big = Math.max(b.R, pick[1]), s1 = Math.max(2, 44 * b.R / big), s2 = Math.max(2, 44 * pick[1] / big);
  return `<div class="cmp"><svg viewBox="0 0 120 100" width="120" height="100"><circle cx="${8 + s1}" cy="50" r="${s1}" fill="${b.L.length ? b.L[b.L.length - 1].c : '#888'}"/><circle cx="${112 - s2}" cy="50" r="${s2}" fill="none" stroke="#9a978f" stroke-dasharray="3 2"/></svg><div><b>${txt}</b><br><span class="note">Izquierda: ${b.n}. Derecha punteada: ${pick[0]}.</span></div></div>`;
}
function layerRange(b, i) {
  const L = b.L, rin = (i ? L[i - 1].r : 0) * b.R, rout = L[i].r * b.R;
  const d1 = b.R - rout, d2 = b.R - rin;
  return d1 < 0.5 ? `desde la superficie hasta ${km(d2)} de profundidad` : `de ${km(d1)} a ${km(d2)} de profundidad`;
}
function bhRows() {
  const a = A.bhA, G = bhGeom(a);
  return `<div class="row"><span>Giro a</span><b>${a.toFixed(3)}</b></div>
  <div class="row"><span>Horizonte externo r₊</span><b>${G.rp.toFixed(3)} M</b></div>
  <div class="row"><span>Horizonte interno r₋</span><b>${G.rm.toFixed(3)} M</b></div>
  <div class="row"><span>Ergosfera en el ecuador</span><b>2 M</b></div>
  <div class="row"><span>Radio del anillo singular</span><b>${a.toFixed(3)} M</b></div>
  <div class="ctl"><label>Giro <span id="anaSpinV">${a.toFixed(3)}</span></label><input id="anaSpin" type="range" min="0" max="0.999" step="0.001" value="${a}"></div>
  <p class="note">M es la masa en unidades geométricas: para 10 masas solares, 1 M = 14,8 km. Sin giro (a = 0) los dos horizontes se vuelven uno, la ergosfera coincide con él y el anillo se achica a un punto.</p>`;
}
function layerCard(b, i) {
  if (b.bh) { const l = BHL[i]; return `<div class="lcard"><h3><i style="background:${l.c}"></i>${l.n}</h3><p>${l.why}</p></div>`; }
  const l = b.L[i];
  return `<div class="lcard"><h3><i style="background:${l.c}"></i>${l.n}${l.u ? ' <em>incierto</em>' : ''}</h3>
  <div class="row"><span>Dónde</span><b>${layerRange(b, i)}</b></div>
  <div class="row"><span>De qué es</span><b>${l.comp}</b></div>
  <div class="row"><span>Estado</span><b>${ST[l.st]}</b></div>
  <div class="row"><span>Temperatura</span><b>${l.T}</b></div>
  <div class="row"><span>Densidad</span><b>${l.rho}</b></div>
  <p><b>Por qué está ahí y es así.</b> ${l.why}</p></div>`;
}
function panel() {
  const b = body(), el = $('#anaBody');
  let h = `<h2>${b.n}</h2><p class="note">${b.g}${b.typ ? ' · ' + b.typ : ''}</p>`;
  if (b.bh) h += bhRows();
  else {
    h += `<div class="row"><span>Radio medio</span><b>${km(b.R)}</b></div>`;
    if (b.M) h += `<div class="row"><span>Masa</span><b>${b.M}</b></div>`;
    h += `<div class="row"><span>Densidad media</span><b>${b.rho >= 1000 ? b.rho.toExponential(0).replace('e+', ' × 10^') : fmt(b.rho, 2)} g/cm³</b><button class="q" data-q="anaRho">?</button></div>`;
    if (b.moi) h += `<div class="row"><span>Factor de momento de inercia</span><b>${fmt(b.moi, 4)}</b><button class="q" data-q="anaMoi">?</button></div>`;
  }
  h += `<h4>Capas · tocá una</h4><div class="layers">`;
  const LL = b.bh ? BHL : b.L;
  for (let i = LL.length - 1; i >= 0; i--) { const l = LL[i];
    h += `<button data-li="${i}" class="${A.sel === i ? 'on' : ''}"><i style="background:${l.c}"></i><span>${l.n}</span><small>${ST[l.st]}${l.u ? ' · incierto' : ''}</small></button>`; }
  h += `</div><div id="anaSel">${A.sel >= 0 ? layerCard(b, A.sel) : '<p class="note">Tocá una capa en el corte o en la lista para ver de qué está hecha y por qué está ahí.</p>'}</div>`;
  if (!b.bh && scaleMode() === 'vis') h += `<p class="warn">Capas agrandadas para que se vean: los grosores no están a escala. Tocá "Escala real" para verlos como son.</p>`;
  h += `<h4>Cómo lo sabemos</h4><p>${b.how}</p><h4>La clave</h4><p>${b.key}</p>`;
  if (!b.bh && b.R) h += `<h4>Tamaño</h4>${sizeCompare(b)}`;
  h += `<h4>Fuentes</h4><ul class="src">${b.src.map((s) => `<li>${s}</li>`).join('')}</ul>`;
  el.innerHTML = h;
  $('#anaPick').textContent = b.n + ' ▾';
  for (const x of document.querySelectorAll('#anaScale button')) x.classList.toggle('on', x.dataset.s === scaleMode());
  $('#anaScale').hidden = !!b.bh; cv.hidden = !!b.bh; bhc.hidden = !b.bh;
  const sp = $('#anaSpin'); if (sp) sp.addEventListener('input', (e) => { A.bhA = +e.target.value; $('#anaSpinV').textContent = A.bhA.toFixed(3); A.dirty = true; panelSoon(); });
}
let pT = 0; function panelSoon() { clearTimeout(pT); pT = setTimeout(() => { const y = $('#anaBody').scrollTop; panel(); $('#anaBody').scrollTop = y; }, 120); }
function select(i, fromTap, ev) {
  A.sel = i; A.dirty = true;
  const b = body(), y = $('#anaBody').scrollTop; panel(); $('#anaBody').scrollTop = y;
  const tag = $('#anaTag');
  if (fromTap && i >= 0) { const l = (b.bh ? BHL : b.L)[i]; tag.textContent = l.n; tag.style.left = ev.clientX + 'px'; tag.style.top = ev.clientY + 'px'; tag.hidden = false; clearTimeout(tag._t); tag._t = setTimeout(() => (tag.hidden = true), 1800); }
  if (fromTap && i >= 0) { const s = $('#anaSel'); if (s) s.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); if (innerWidth < 860) $('#anaPanel').classList.remove('closed'); }
}
function setBody(k) { A.idx = (k + BODIES.length) % BODIES.length; A.sel = -1; A.dirty = true; const b = body(); A.dist = b.axes ? 3.6 : 3.2; panel(); $('#anaBody').scrollTop = 0; $('#anaList').hidden = true; }
function list() {
  let h = '', g = '';
  BODIES.forEach((b, i) => { if (b.g !== g) { if (g) h += '</div>'; g = b.g; h += `<h4>${g}</h4><div class="chips">`; } h += `<button data-bi="${i}" class="${i === A.idx ? 'on' : ''}">${b.n}</button>`; });
  $('#anaListIn').innerHTML = h + '</div>';
}

// ─── Interacción ──────────────────────────────────────────────────────────
let drag = null, pinch = null;
const host = $('#ana');
function onDown(e) {
  if (e.target !== cv && e.target !== bhc) return;
  if (e.pointerType === 'touch' && pinch) return;
  drag = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, id: e.pointerId, t: performance.now() };
}
const pts = new Map();
host.addEventListener('pointerdown', (e) => { pts.set(e.pointerId, e); if (pts.size === 2) { const [p1, p2] = [...pts.values()]; pinch = { d: Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY), dist: A.dist }; drag = null; } else onDown(e); });
host.addEventListener('pointermove', (e) => {
  if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
  if (pinch && pts.size === 2) { const [p1, p2] = [...pts.values()]; const d = Math.hypot(p1.clientX - p2.clientX, p1.clientY - p2.clientY); A.dist = Math.min(8, Math.max(1.6, pinch.dist * pinch.d / Math.max(d, 1))); A.dirty = true; return; }
  if (!drag || e.pointerId !== drag.id || body().bh) return;
  A.yaw -= (e.clientX - drag.x) * 0.008; A.pitch = Math.max(-1.4, Math.min(1.4, A.pitch - (e.clientY - drag.y) * 0.008));
  drag.x = e.clientX; drag.y = e.clientY; A.dirty = true;
});
const up = (e) => {
  pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
  if (drag && e.pointerId === drag.id) { const moved = Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0); if (moved < 8) { const i = pick(e.clientX, e.clientY); if (i >= 0) select(i, true, e); else if (i === -2 || i === -1) select(-1); } drag = null; }
};
host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
host.addEventListener('wheel', (e) => { if (e.target !== cv) return; e.preventDefault(); A.dist = Math.min(8, Math.max(1.6, A.dist * Math.exp(e.deltaY * 0.001))); A.dirty = true; }, { passive: false });
$('#anaBody').addEventListener('click', (e) => { const b = e.target.closest('[data-li]'); if (b) select(+b.dataset.li); });
$('#anaPick').addEventListener('click', () => { list(); $('#anaList').hidden = false; });
$('#anaListClose').addEventListener('click', () => ($('#anaList').hidden = true));
$('#anaListIn').addEventListener('click', (e) => { const b = e.target.closest('[data-bi]'); if (b) setBody(+b.dataset.bi); });
$('#anaPrev').addEventListener('click', () => setBody(A.idx - 1));
$('#anaNext').addEventListener('click', () => setBody(A.idx + 1));
$('#anaSpinBtn').addEventListener('click', () => { A.auto = !A.auto; $('#anaSpinBtn').classList.toggle('on', A.auto); });
$('#anaScale').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (!b) return; A.scale = b.dataset.s; A.dirty = true; panel(); });
$('#anaGrip').addEventListener('click', () => { $('#anaPanel').classList.toggle('closed'); A.dirty = true; });

function loop(now) {
  if (!A.open) return;
  const dt = Math.min(0.1, (now - (A.last || now)) / 1000); A.last = now;
  if (dt > 0) A.fps = A.fps * 0.9 + 0.1 / Math.max(dt, 1e-3);
  const b = body();
  const animated = !b.bh && (A.auto || b.L.some((l) => l.st === 'p' || l.st === 'l') || b.surf === 'star');
  if (A.auto && !b.bh) { A.spin += dt * 0.25; A.dirty = true; }
  if (A.dirty || animated) { try { draw(); } catch (err) { console.error(err); } A.dirty = false; }
  requestAnimationFrame(loop);
}
function open() {
  if (!gl && !initGL()) { $('#anaBody').innerHTML = '<p class="warn">Este navegador no tiene WebGL2.</p>'; }
  A.open = true; window.ANA_OPEN = true; $('#ana').hidden = false; if (innerWidth < 860) $('#anaPanel').classList.add('closed');
  panel(); A.dirty = true; A.last = 0; requestAnimationFrame(loop);
}
function close() { A.open = false; window.ANA_OPEN = false; $('#ana').hidden = true; if (window.__sim) window.__sim.markDirty(); }
addEventListener('resize', () => { A.dirty = true; });

Object.assign(window.EXPL || {}, {
  anaScale: ['Escala real o capas visibles', 'En muchos astros las capas exteriores son finísimas: la corteza terrestre es menos del 1 % del radio, y en una estrella de neutrones la corteza es 1 km de 12. "Escala real" respeta los grosores; "Capas visibles" les da a todas un grosor mínimo para poder tocarlas y verlas, pero deforma las proporciones.'],
  anaMoi: ['Factor de momento de inercia', 'Mide cuán concentrada está la masa hacia el centro: C/(M·R²). Una esfera uniforme da 0,4; si hay un núcleo denso da menos. Se obtiene de cómo precesiona el eje del astro o de su forma achatada por el giro, sin tocarlo. Es la primera pista para saber si un astro tiene núcleo: la Tierra 0,331, la Luna 0,393, el Sol 0,07.'],
  anaRho: ['Densidad media', 'Masa dividida por volumen. El agua es 1 g/cm³, la roca unos 3, el hierro casi 8. Si un cuerpo tiene 2 g/cm³, más o menos la mitad de su masa es hielo y la otra roca. La masa se mide por cómo el astro atrae a sondas o lunas; el volumen, por su tamaño.'],
});
window.ANATOMY_UI = { open, close, metrics: () => { const b = body(); const sel = A.sel >= 0 ? (b.bh ? BHL : b.L)[A.sel].n : '—';
  return b.bh ? [['Astro', 'Agujero negro'], ['Giro a', A.bhA.toFixed(3)], ['r₊', bhGeom(A.bhA).rp.toFixed(3) + ' M'], ['Región', sel]]
    : [['Astro', b.n], ['Radio', km(b.R)], ['Densidad', (b.rho >= 1000 ? b.rho.toExponential(0) : fmt(b.rho, 2)) + ' g/cm³'], ['Capa', sel], ['Cuadros/s', Math.round(A.fps)]]; },
  _A: A, _pick: pick, _setBody: setBody, _bodies: BODIES };
})();
