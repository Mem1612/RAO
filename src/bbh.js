// Sección "Fusión de dos agujeros negros": espiral, unión y campaneo, con la onda que llega a la Tierra y su sonido.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const B = window.BBHPhys;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const sci = (x, d = 1) => { if (!isFinite(x) || x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); const m = x / 10 ** e; const sup = String(e).replace(/-/g, '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]); return `${fmt(m, d)} × 10${sup}`; };
const tfmt = (s) => { const a = Math.abs(s); return a < 1e-3 ? fmt(a * 1e6, 0) + ' µs' : a < 1 ? fmt(a * 1000, a < 0.01 ? 2 : 1) + ' ms' : a < 120 ? fmt(a, 2) + ' s' : a < 7200 ? fmt(a / 60, 1) + ' min' : a < 172800 ? fmt(a / 3600, 1) + ' h' : fmt(a / 86400, 1) + ' días'; };
const ffmt = (f) => f < 1 ? fmt(f * 1000, 2) + ' mHz' : fmt(f, f < 100 ? 1 : 0) + ' Hz';

const PRE = [
  { id: 'gw150914', n: 'GW150914', m1: 36, m2: 29, D: 410, d: 'La primera onda gravitacional detectada, el 14 de septiembre de 2015, por los dos detectores LIGO. Duró unas dos décimas de segundo en la banda del detector.' },
  { id: 'gw190521', n: 'GW190521', m1: 85, m2: 66, D: 5300, d: 'La fusión más pesada de las primeras campañas: dejó un agujero de unas 142 masas solares, de "masa intermedia". Tan pesada que casi solo se ve la unión y el campaneo.' },
  { id: 'gw190814', n: 'GW190814', m1: 23, m2: 2.6, D: 241, d: 'Masas muy distintas: el compañero chico (2,6 masas solares) es o la estrella de neutrones más pesada o el agujero negro más liviano conocidos. Con masas tan desiguales casi no gira al final.' },
  { id: 'iguales', n: 'Dos iguales de 10', m1: 10, m2: 10, D: 400, d: 'Dos agujeros de 10 masas solares, típicos de estrellas grandes que murieron. Más livianos: más vueltas y más agudos que GW150914.' },
  { id: 'supermasivos', n: 'Supermasivos', m1: 1e6, m2: 1e6, D: 6700, d: 'Dos agujeros de un millón de masas solares, como los de los centros de galaxias que chocan. Su onda dura horas y vibra en milihertz: la buscará el detector espacial LISA, no LIGO.' },
];
const BB = { open: false, pre: 'gw150914', m1: 36, m2: 29, D: 410, S: null, ph: 0, play: true, speed: 1, tab: 'ahora', waves: true, near: false, fps: 60, last: 0 };
const cv = $('#bbhC'), g = cv.getContext('2d');

// ─── Línea de tiempo: el deslizador recorre la fase (ciclos de la onda), que crece siempre ────────────
function setup() {
  const S = B.system(BB.m1, BB.m2, BB.D); BB.S = S;
  S.t0 = S.tc - S.tauOf(Math.max(0.3 * S.fm, 1e-9)); S.t1 = 7 * S.tq;
  S.p0 = S.phase(S.t0); S.p1 = S.phase(S.t1);
  S.sep0 = S.sepM(S.freq(S.t0));
  BB.ph = 0; BB.wave = null; BB.peakFlash = 0;
}
function tOfPhase(p) { const S = BB.S, target = S.p0 + p * (S.p1 - S.p0); let a = S.t0, b = S.t1; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (S.phase(m) < target) a = m; else b = m; } return (a + b) / 2; }
function now() { return tOfPhase(BB.ph); }
function stage(t) { const S = BB.S; return t < S.tm ? 'Espiral' : t < 0 ? 'Unión' : 'Campaneo'; }

// ─── Dibujo: la "tela" del espacio vista en perspectiva, con los pozos y las ondas que salen ──────────
let V = {};
function proj(x, y, z) { const s = V.k / (1 + y * V.pk); return [V.cx + x * s, V.cy + (y * V.ct - z * V.st) * s]; }
function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2) * (window.RAOQ ? window.RAOQ.scale() : 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const wide = innerWidth >= 860, b = $('#bbhBar').getBoundingClientRect(), top = (wide ? 50 : 100) * dpr, bot = b.top * dpr - 70 * dpr, aw = wide ? W - 384 * dpr : W;
  const S = BB.S, t = now(), R = BB.near ? Math.max(40, S.sep0 * 3.6) : Math.max(170, S.sep0 * 14); // lejos: entran varias longitudes de onda
  V = { cx: aw / 2, cy: (top + bot) / 2 + 10 * dpr, k: Math.min(aw * 0.48, (bot - top) * 0.9) / R, ct: Math.cos(1.05), st: Math.sin(1.05), pk: 0.0035 / R * 60 };
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05060b'; g.fillRect(0, 0, W, H);
  // dónde está cada agujero
  const f = S.freq(Math.min(t, 0)), orb = S.phase(t) / 2, M = S.M; let sep;
  if (t < S.tm) sep = S.sepM(f); else if (t < 0) { const u = (t - S.tm) / (-S.tm); sep = S.sepM(S.fm) * (1 - u * u); } else sep = 0;
  const r1 = sep * BB.m2 / M, r2 = sep * BB.m1 / M, c = Math.cos(orb), s = Math.sin(orb);
  const bh = t < 0 ? [[r1 * c, r1 * s, BB.m1 / M], [-r2 * c, -r2 * s, BB.m2 / M]] : [[0, 0, S.rem.Mf / M]];
  // la tela: pozos (profundidad según la masa) + ondas que viajan a la velocidad de la luz (1 M de distancia por cada GM/c³ de tiempo)
  const N = innerWidth < 860 ? 40 : 56, n = innerWidth < 860 ? 96 : 130, A = BB.waves ? 0.12 * R : 0, TM = S.TM;
  const zAt = (x, y) => { let z = 0; for (const q of bh) { const dx = x - q[0], dy = y - q[1]; z -= 7 * q[2] / Math.sqrt(dx * dx + dy * dy + 5); }
    if (A) { const r = Math.hypot(x, y), tr = t - r * TM; if (tr > S.t0 - 5 * (S.t1 - S.t0)) { const amp = S.amp(tr) / S.hPeak, ph = S.phase(tr) - 2 * Math.atan2(y, x);
      z += A * amp * Math.cos(ph) * Math.sqrt(8 / Math.max(r, 8)); } }
    return z; };
  g.lineWidth = 1 * dpr;
  for (let dir = 0; dir < 2; dir++) for (let i = 0; i <= N; i++) {
    const u = -R + 2 * R * i / N; g.beginPath(); let zs = 0;
    for (let j = 0; j <= n; j++) { const v = -R + 2 * R * j / n, x = dir ? v : u, y = dir ? u : v, z = zAt(x, y); zs += Math.abs(z); const p = proj(x, y, z); if (j) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }
    const fade = 1 - Math.abs(u) / R; g.strokeStyle = `rgba(${130 + Math.min(110, zs / n * 30)},${170 + Math.min(70, zs / n * 18)},255,${0.12 + 0.35 * fade})`; g.stroke();
  }
  // los agujeros: sombra negra (2,6 veces su radio de Schwarzschild) y el borde de luz que rodea la sombra
  for (const q of bh) { const rs = 2 * q[2] * (t >= 0 ? (1 + Math.sqrt(1 - S.a * S.a)) / 2 : 1), p = proj(q[0], q[1], zAt(q[0], q[1]) * 0.6), rr = Math.max(3 * dpr, 2.6 * rs * V.k);
    const gr = g.createRadialGradient(p[0], p[1], rr * 0.9, p[0], p[1], rr * 1.9); gr.addColorStop(0, 'rgba(255,200,130,.95)'); gr.addColorStop(0.3, 'rgba(255,140,60,.35)'); gr.addColorStop(1, 'rgba(255,120,40,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(p[0], p[1], rr * 1.9, 0, 7); g.fill(); g.fillStyle = '#000'; g.beginPath(); g.arc(p[0], p[1], rr, 0, 7); g.fill(); }
  if (t >= 0 && t < S.tq * 2) { const p = proj(0, 0, 0), a = 1 - t / (S.tq * 2); g.fillStyle = `rgba(255,240,210,${0.35 * a})`; g.beginPath(); g.arc(p[0], p[1], 40 * dpr * (1 + t / S.tq), 0, 7); g.fill(); }
  strip(dpr, W, H, aw, t);
}
// tira con la onda completa y un cursor: lo que registraría un detector
function strip(dpr, W, H, aw, t) {
  const S = BB.S, b = $('#bbhBar').getBoundingClientRect(), h = 54 * dpr, y0 = b.top * dpr - h - 10 * dpr, x0 = (innerWidth >= 860 ? 10 : 10) * dpr, w = (innerWidth >= 860 ? aw - 20 * dpr : W - 20 * dpr);
  if (!BB.wave || BB.wave.w !== w) { const pts = []; for (let i = 0; i <= 600; i++) { const p = i / 600, tt = tOfPhase(p); pts.push([p, S.h(tt) / S.hPeak]); } BB.wave = { w, pts }; }
  g.fillStyle = 'rgba(10,12,20,.78)'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1 * dpr; roundRect(x0, y0, w, h, 10 * dpr); g.fill(); g.stroke();
  g.save(); g.beginPath(); g.rect(x0, y0, w * BB.ph, h); g.clip(); line('#f2b35b'); g.restore();
  g.save(); g.beginPath(); g.rect(x0 + w * BB.ph, y0, w * (1 - BB.ph), h); g.clip(); line('rgba(242,179,91,.28)'); g.restore();
  const cx = x0 + w * BB.ph; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(cx, y0 + 3 * dpr); g.lineTo(cx, y0 + h - 3 * dpr); g.stroke();
  g.fillStyle = 'rgba(230,232,240,.8)'; g.font = `${10.5 * dpr}px system-ui, sans-serif`; g.textBaseline = 'top'; g.fillText(`Onda que llega a la Tierra · ${stage(t)} · ${ffmt(BB.S.freq(Math.min(t, 0)))}`, x0 + 8 * dpr, y0 + 4 * dpr);
  function line(col) { g.strokeStyle = col; g.lineWidth = 1.3 * dpr; g.beginPath(); BB.wave.pts.forEach(([p, v], i) => { const X = x0 + w * p, Y = y0 + h * 0.58 - v * h * 0.36; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.stroke(); }
}
function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ─── Bucle ───────────────────────────────────────────────────────────────────
function loop(nowT) {
  if (!BB.open) return;
  const dt = Math.min(0.1, (nowT - (BB.last || nowT)) / 1000); BB.last = nowT; if (dt > 0) BB.fps = BB.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(BB.fps);
  if (BB.play) { // cada ciclo de la onda dura ≈0,7 s en pantalla (cámara lenta variable); el campaneo, más despacio
    const S = BB.S, cyc = (S.p1 - S.p0) / (2 * Math.PI), t = now(), slow = t > 0 ? 0.55 : 1;
    BB.ph = Math.min(1, BB.ph + dt * BB.speed * slow / (0.7 * cyc)); if (BB.ph >= 1) { BB.play = false; syncPlay(); } }
  if (!$('#bbhSlider')._drag) $('#bbhSlider').value = Math.round(BB.ph * 1000); $('#bbhTimeL').textContent = timeLabel();
  if (innerWidth < 860) { const pn = $('#bbhPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, b = $('#bbhBar'); if (b._b !== bb) { b._b = bb; b.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#bbhBar').style.bottom) $('#bbhBar').style.bottom = '';
  if ((BB._pt = (BB._pt || 0) + dt) > 0.25) { BB._pt = 0; live(); }
  try { draw(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
function timeLabel() { const t = now(); return t < 0 ? '−' + tfmt(-t) : '+' + tfmt(t); }
function syncPlay() { $('#bbhPlay').textContent = BB.play ? '❚❚' : '▶'; }

// ─── Panel ───────────────────────────────────────────────────────────────────
const row = (k, l, q) => `<div class="row"><span>${l}</span><b data-v="${k}">—</b>${q ? `<button class="q" data-q="${q}">?</button>` : ''}</div>`;
const slider = (id, l, min, max, step, v) => `<div class="ctl"><label>${l} <b id="${id}V"></b></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const lg = (x) => Math.log10(x);
function panel() {
  let h = `<div class="tabs sbtabs">${[['ahora', 'Ahora'], ['sistema', 'Sistema'], ['final', 'Resultado']].map(([k, n]) => `<button data-tab="${k}" class="${BB.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (BB.tab === 'ahora') h += `<div class="nsNow"><h3 id="bbhStage">—</h3><p id="bbhTxt"></p></div>
    ${row('t', 'Tiempo hasta el pico de la onda', 'bbT')}${row('f', 'Frecuencia de la onda (en la Tierra)', 'bbF')}${row('orb', 'Vueltas por segundo', '')}${row('sep', 'Distancia entre los horizontes', 'bbSep')}${row('v', 'Velocidad del más liviano', 'bbV')}${row('h', 'Estiramiento del espacio al llegar', 'bbH')}${row('lig', 'Cambio de un brazo de LIGO', 'bbLigo')}${row('pro', 'Comparado con un protón', '')}${row('L', 'Potencia en ondas', 'bbL')}
    <div class="chips"><button data-a="snd">▶ Escuchar el chirrido</button><button data-a="waves" class="${BB.waves ? 'on' : ''}">Ondas en la tela</button><button data-a="near" class="${BB.near ? 'on' : ''}">Acercarse</button></div><p class="note" id="bbhSndNote"></p><p class="note">En la tela, la altura de las ondas está muy exagerada (de verdad son 10²¹ veces más chicas), pero su forma, su largo de onda y su velocidad (la de la luz) son los reales.</p>`;
  else if (BB.tab === 'sistema') {
    h += `<h4>Casos reales y ejemplos</h4><div class="chips" id="bbhPre">${PRE.map((p) => `<button data-p="${p.id}" class="${BB.pre === p.id ? 'on' : ''}">${p.n}</button>`).join('')}</div><p id="bbhPreTxt" class="note">${(PRE.find((p) => p.id === BB.pre) || { d: 'Sistema a medida.' }).d}</p>
      <h4>A medida</h4>${slider('bbM1', 'Masa del primero (M☉)', 0, lg(300), 0.01, lg(BB.m1))}${slider('bbM2', 'Masa del segundo (M☉)', 0, lg(300), 0.01, lg(BB.m2))}${slider('bbD', 'Distancia a la Tierra', 1, 4.3, 0.01, lg(BB.D))}
      <p class="note">Masas de 1 a 300 soles. Los agujeros no giran antes de juntarse (con giro el resultado cambia un poco).</p>`;
  } else {
    h += `${row('mf', 'Masa del agujero final', 'bbMf')}${row('af', 'Giro del agujero final', 'bbAf')}${row('er', 'Energía que se fue en ondas', 'bbE')}${row('ej', 'En joules', '')}${row('es', 'Comparado con el Sol', 'bbSol')}${row('rf', 'Frecuencia del campaneo', 'bbQnm')}${row('rt', 'Se apaga a la mitad cada', 'bbQnm')}
      <h4>Lo que mide el detector</h4>${row('z', 'Corrimiento al rojo z', 'bbZ')}${row('mc', 'Masa de chirrido (en el detector)', 'bbMc')}${row('band', 'Tiempo desde 20 Hz hasta el choque', 'bbBand')}${row('cyc', 'Ciclos de onda desde 20 Hz', '')}
      <p class="note">La masa final y el giro salen de ajustes a simulaciones de relatividad numérica; la frecuencia y el tiempo del campaneo, de las vibraciones propias (modos cuasinormales) de un agujero de Kerr.</p>`;
  }
  h += `<h4>Fuentes</h4><ul class="src"><li>Abbott et al. (LIGO-Virgo), GW150914 y GW190521</li><li>Rezzolla et al. 2008; Barausse, Morozova y Rezzolla 2012</li><li>Berti, Cardoso y Will 2006</li></ul>`;
  const el = $('#bbhBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y; live(); sliderLabels();
}
const set = (k, v) => { const e = document.querySelector(`#bbhBody [data-v="${k}"]`); if (e) e.textContent = v; };
const TXT = { Espiral: 'Giran uno alrededor del otro perdiendo energía en ondas gravitacionales. Cada vuelta los acerca un poco y los apura: la onda sube de tono y de volumen (el "chirrido").', 'Unión': 'Los horizontes se tocan y se funden en uno solo, deformado. Es el momento de más potencia: por unos milisegundos brilla en ondas más que todas las estrellas del universo visible juntas.', Campaneo: 'El agujero nuevo vibra como una campana golpeada y se calma en pocos ciclos hasta quedar redondo y girando. El tono y lo rápido que se apaga dependen solo de su masa y su giro.' };
function live() {
  const S = BB.S, t = now(), st = stage(t), f = S.freq(Math.min(t, 0)), Mkm = S.M * B.MSUN * B.G / B.C ** 2 / 1000;
  set('t', t < 0 ? tfmt(-t) : 'ya pasó (' + tfmt(t) + ')'); set('f', ffmt(f)); set('orb', t < 0 ? fmt(f / 2, f < 2 ? 4 : 1) : '—');
  if (t < S.tm) { const sep = S.sepM(f); set('sep', fmt(Math.max(0, sep - 2) * Mkm, 0) + ' km'); // los dos radios de Schwarzschild suman 2GM/c²
    set('v', fmt(Math.pow(Math.PI * f * S.TM, 1 / 3) * Math.max(BB.m1, BB.m2) / S.M * 100, 0) + ' % de la luz'); set('L', sci(S.L(f), 2) + ' W'); } // el más liviano es el que más rápido gira set('L', sci(S.L(f), 2) + ' W'); }
  else { set('sep', t < 0 ? 'se tocan' : 'un solo agujero'); set('v', t < 0 ? 'cerca de la mitad de la luz' : '—'); set('L', t < 0 ? 'cerca del pico (no hay fórmula simple)' : 'bajando rápido'); }
  const hh = Math.abs(S.amp(Math.max(t, S.t0))); set('h', sci(hh, 1)); set('lig', sci(hh * 4000, 1) + ' m'); set('pro', fmt(1.7e-15 / (hh * 4000), 0) + ' veces más chico');
  const e = $('#bbhStage'); if (e && e.textContent !== st) { e.textContent = st; $('#bbhTxt').textContent = TXT[st]; }
  const R = S.rem, EJ = R.Erad * B.MSUN * B.C ** 2;
  set('mf', fmt(R.Mf, R.Mf > 1e4 ? 0 : 1) + ' M☉'); set('af', fmt(S.a, 3)); set('er', fmt(R.Erad, R.Erad > 1e3 ? 0 : 2) + ' M☉ (' + fmt(R.erad * 100, 1) + ' %)'); set('ej', sci(EJ, 1) + ' J');
  set('es', fmt(EJ / 1.2e44, 0) + ' veces todo lo que el Sol emite en su vida'); set('rf', ffmt(S.fq)); set('rt', tfmt(S.tq * Math.LN2));
  set('z', fmt(S.z, 3)); set('mc', fmt(S.Mc * (1 + S.z), 1) + ' M☉');
  const f20 = Math.min(20, S.fm * 0.999); set('band', S.fm > 20 ? tfmt(S.tauOf(20)) : 'nunca entra en la banda de LIGO'); set('cyc', S.fm > 20 ? fmt(S.cycles(20, S.fm), 0) + ' (hasta el final de la espiral)' : '—');
}
function sliderLabels() { const L = (id, v) => { const e = $('#' + id + 'V'); if (e) e.textContent = v; }; L('bbM1', fmt(BB.m1, BB.m1 < 10 ? 1 : 0)); L('bbM2', fmt(BB.m2, BB.m2 < 10 ? 1 : 0)); L('bbD', BB.D >= 1000 ? fmt(BB.D / 1000, 2) + ' Gpc' : fmt(BB.D) + ' Mpc'); }

// ─── Sonido: la onda tal cual, o subida de tono si queda fuera del oído ─────────────────
let AC = null;
function sound() {
  const S = BB.S; AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
  const kf = S.fq < 120 || S.fq > 1500 ? 300 / S.fq : 1, sr = AC.sampleRate, end = 5 * S.tq;
  let tsA = S.tc - S.tauOf(Math.max(20 / kf, S.fm * 0.05)); tsA = Math.max(tsA, end - 3.5 * kf); // como mucho 3,5 s de audio
  const n = Math.round((end - tsA) / kf * sr), buf = AC.createBuffer(1, n, sr), d = buf.getChannelData(0);
  let mx = 0; for (let i = 0; i < n; i++) { const t = tsA + i / sr * kf; d[i] = S.h(t); mx = Math.max(mx, Math.abs(d[i])); }
  const fade = Math.round(sr * 0.05); for (let i = 0; i < n; i++) { let a = 0.8 / mx; if (i < fade) a *= i / fade; d[i] *= a; }
  const src = AC.createBufferSource(); src.buffer = buf; src.connect(AC.destination); src.start();
  const note = $('#bbhSndNote'); if (note) note.textContent = kf === 1 ? `Velocidad real: ${fmt(n / sr, 2)} s, de ${ffmt(S.freq(tsA))} hasta el campaneo a ${ffmt(S.fq)}. Así sonaría si las ondas se pudieran oír.` : `Subido ${fmt(kf, kf < 10 ? 1 : 0)} veces de tono (y acelerado igual) porque la onda real ${S.fq < 120 ? 'es demasiado grave' : 'es demasiado aguda'}: el campaneo real está en ${ffmt(S.fq)}.`;
}

// ─── Eventos ─────────────────────────────────────────────────────────────────
$('#bbhBody').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { BB.tab = b.dataset.tab; panel(); return; }
  if (b.dataset.p) { const p = PRE.find((x) => x.id === b.dataset.p); Object.assign(BB, { pre: p.id, m1: p.m1, m2: p.m2, D: p.D }); setup(); BB.play = true; syncPlay(); panel(); return; }
  if (b.dataset.a === 'snd') { try { sound(); } catch (err) { const n = $('#bbhSndNote'); if (n) n.textContent = 'Este navegador no deja reproducir sonido.'; } return; }
  if (b.dataset.a === 'waves') { BB.waves = !BB.waves; b.classList.toggle('on', BB.waves); }
  if (b.dataset.a === 'near') { BB.near = !BB.near; b.classList.toggle('on', BB.near); } });
$('#bbhBody').addEventListener('input', (e) => { const id = e.target.id, v = Math.pow(10, +e.target.value); if (!/^bb(M1|M2|D)$/.test(id)) return;
  if (id === 'bbM1') BB.m1 = v; else if (id === 'bbM2') BB.m2 = v; else BB.D = v; BB.pre = null; for (const b of document.querySelectorAll('#bbhPre button')) b.classList.remove('on');
  const t = $('#bbhPreTxt'); if (t) t.textContent = 'Sistema a medida.'; sliderLabels(); clearTimeout(BB._st); BB._st = setTimeout(() => { setup(); live(); }, 120); });
$('#bbhPlay').addEventListener('click', () => { if (!BB.play && BB.ph >= 1) BB.ph = 0; BB.play = !BB.play; syncPlay(); });
$('#bbhSlider').addEventListener('input', (e) => { e.target._drag = true; BB.ph = +e.target.value / 1000; BB.play = false; syncPlay(); live(); });
$('#bbhSlider').addEventListener('change', (e) => { e.target._drag = false; });
$('#bbhSpeed').addEventListener('change', (e) => { BB.speed = +e.target.value; });
$('#bbhGrip').addEventListener('click', () => $('#bbhPanel').classList.toggle('closed'));

function open() { if (!BB.S) setup(); BB.open = true; window.BBH_OPEN = true; $('#bbh').hidden = false; if (innerWidth < 860) $('#bbhPanel').classList.add('closed'); panel(); syncPlay(); BB.last = 0; requestAnimationFrame(loop); }
function close() { BB.open = false; window.BBH_OPEN = false; $('#bbh').hidden = true; if (window.__sim) window.__sim.markDirty(); }

Object.assign(window.EXPL || {}, {
  bbT: ['Tiempo hasta el pico', 'Cuánto falta para el momento de máxima amplitud de la onda, que es cuando se unen. En la espiral se calcula con la fórmula de Einstein para dos masas que pierden energía en ondas: el tiempo que queda depende solo de la frecuencia y de la masa de chirrido.'],
  bbF: ['Frecuencia de la onda', 'El doble de las vueltas por segundo: la forma de la órbita se repite cada media vuelta. Es la frecuencia medida en la Tierra, más baja que en la fuente por la expansión del universo (factor 1+z).'],
  bbSep: ['Distancia entre los horizontes', 'Separación entre los centros (de la órbita de Kepler a esa frecuencia) menos los dos radios de Schwarzschild. Al final quedan a unos cientos de kilómetros girando cientos de veces por segundo.'],
  bbV: ['Velocidad', 'La velocidad relativa entre los dos es v/c = (πGMf/c³)^(1/3) (Kepler); el más liviano se lleva la parte m_grande/M. Al juntarse se acercan a la mitad de la velocidad de la luz.'],
  bbH: ['Estiramiento del espacio (h)', 'Cuánto se estira y encoge el espacio al pasar la onda: una regla de largo L cambia en h·L. Se calcula con la orientación más favorable (el sistema de frente); en la realidad suele ser algo menos.'],
  bbLigo: ['LIGO', 'Cada brazo de LIGO mide 4 km. La onda lo estira y encoge en h × 4 km: miles de veces menos que el tamaño de un protón. Se mide con un láser que recorre cada brazo cientos de veces.'],
  bbL: ['Potencia en ondas', 'Energía por segundo que se va en ondas, con la fórmula del cuadrupolo: (32/5)·(c⁵/G)·(πGM_c f/c³)^(10/3). En la unión crece mucho más: para GW150914 el pico fue de 3,6 × 10⁴⁹ W.'],
  bbMf: ['Masa final', 'La suma de las masas menos la energía que se llevaron las ondas (E = mc²). Sale de un ajuste a simulaciones de relatividad numérica.'],
  bbAf: ['Giro final', 'Aunque ninguno giraba, el agujero final gira: hereda el giro de la órbita. Con masas iguales llega a 0,69 del máximo posible.'],
  bbE: ['Energía radiada', 'Para masas iguales se va cerca del 5 % de la masa total, la conversión de masa en energía más eficiente conocida después de la aniquilación de materia y antimateria.'],
  bbSol: ['Comparado con el Sol', 'El Sol emite unos 3,8 × 10²⁶ W durante unos 10 000 millones de años: ≈1,2 × 10⁴⁴ J en toda su vida.'],
  bbQnm: ['Campaneo', 'El agujero final vibra en su "modo cuasinormal" principal (l = m = 2). Su tono y cuánto dura dependen solo de la masa y el giro: medirlos es pesar el agujero negro. Ajuste de Berti, Cardoso y Will (2006).'],
  bbZ: ['Corrimiento al rojo', 'Mientras la onda viaja, el universo se expande y la estira: todo llega más grave y más lento en un factor 1 + z. Por eso las masas "en el detector" parecen (1 + z) veces mayores.'],
  bbMc: ['Masa de chirrido', '(m₁m₂)^(3/5)/(m₁+m₂)^(1/5): la combinación de masas que fija cómo sube el tono durante la espiral. Es lo primero y lo mejor que se mide de cada detección.'],
  bbBand: ['Banda de LIGO', 'LIGO escucha desde unos 20 Hz. Los sistemas livianos pasan segundos subiendo de tono en la banda; los muy pesados entran casi en la unión.'],
});
window.BBH_UI = { preset: (id, o) => { const p = PRE.find((x) => x.id === id); if (p) Object.assign(BB, { pre: p.id, m1: p.m1, m2: p.m2, D: p.D }); setup(); Object.assign(BB, o || {}); if (BB.open) { panel(); syncPlay(); } }, open, close, metrics: () => { const t = now(); return [['Etapa', stage(t)], ['Tiempo', timeLabel()], ['Frecuencia', ffmt(BB.S.freq(Math.min(t, 0)))], ['Cuadros/s', Math.round(BB.fps)]]; }, _BB: BB, _setup: setup };
})();
