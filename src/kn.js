// Sección "Agujero con carga": la familia completa de agujeros negros (masa, giro y carga eléctrica: Kerr-Newman).
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const P = window.KNPhys;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const KN = { open: false, a: 0.6, Q: 0.6, inc: Math.PI / 2, u: 1, play: false, dir: -1, speed: 1, fps: 60, last: 0, Msun: 10 };
const cv = $('#knC'), g = cv.getContext('2d');
let SH = null, SH0 = null, key = '';
function shapes() { const k = KN.a.toFixed(4) + KN.Q.toFixed(4) + KN.inc.toFixed(3); if (k === key) return; key = k; SH = P.shadow(KN.a, KN.Q, KN.inc); SH0 = P.shadow(0, 0, 1); }
function clampAQ(which) { const s = KN.a * KN.a + KN.Q * KN.Q; if (s > 0.9999) { const f = Math.sqrt(0.9999 / s); if (which === 'a') KN.Q = Math.sqrt(Math.max(0, 0.9999 - KN.a * KN.a)); else if (which === 'Q') KN.a = Math.sqrt(Math.max(0, 0.9999 - KN.Q * KN.Q)); else { KN.a *= f; KN.Q *= f; } } }

function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05060b'; g.fillRect(0, 0, W, H);
  const wide = innerWidth >= 860, b = $('#knBar').getBoundingClientRect(), top = (wide ? 60 : 104) * dpr, bot = b.top * dpr - 14 * dpr, aw = wide ? W - 384 * dpr : W;
  shapes();
  const side = aw > (bot - top) * 1.2, w2 = side ? aw / 2 : aw, h2 = side ? bot - top : (bot - top) / 2;
  cut(10 * dpr, top, w2 - 20 * dpr, h2 - 10 * dpr, dpr); sky(side ? w2 + 10 * dpr : 10 * dpr, side ? top : top + h2, w2 - 20 * dpr, h2 - 10 * dpr, dpr);
}
function title(x, y, t, dpr, w) { g.fillStyle = 'rgba(230,232,240,.75)'; g.font = `600 ${11 * dpr}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(t, x + w / 2, y); }
// corte por el eje de giro, en coordenadas de Kerr-Schild: x = √(r² + a²)·sen θ, z = r·cos θ
function cut(x0, y0, w, h, dpr) {
  title(x0, y0, 'POR DENTRO (corte por el eje de giro)', dpr, w);
  const cx = x0 + w / 2, cy = y0 + h / 2 + 8 * dpr, k = Math.min(w, h - 20 * dpr) / 2 / 2.6, a = KN.a, Q = KN.Q;
  const surf = (rf, fill, stroke, dash) => { g.beginPath(); for (let i = 0; i <= 180; i++) { const th = Math.PI * 2 * i / 180, r = rf(th), X = Math.sqrt(r * r + a * a) * Math.sin(th), Z = r * Math.cos(th); if (i) g.lineTo(cx + X * k, cy - Z * k); else g.moveTo(cx + X * k, cy - Z * k); } g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.setLineDash(dash || []); g.strokeStyle = stroke; g.lineWidth = 1.5 * dpr; g.stroke(); g.setLineDash([]); } };
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(cx, cy - h / 2 + 20 * dpr); g.lineTo(cx, cy + h / 2 - 10 * dpr); g.stroke();
  surf((th) => P.ergo(a, Q, th), 'rgba(255,150,60,.18)', 'rgba(255,170,90,.7)');
  surf(() => P.rPlus(a, Q), '#000', 'rgba(255,220,170,.9)');
  if (P.rMinus(a, Q) > 1e-3) surf(() => P.rMinus(a, Q), null, 'rgba(150,190,255,.85)', [4 * dpr, 3 * dpr]);
  // singularidad: un punto sin giro, un anillo de radio a con giro
  g.fillStyle = '#ff5a5a'; if (a > 1e-3) { for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * a * k, cy, 3 * dpr, 0, 7); g.fill(); } g.strokeStyle = 'rgba(255,90,90,.5)'; g.beginPath(); g.ellipse(cx, cy, a * k, a * k * 0.18, 0, 0, 7); g.stroke(); } else { g.beginPath(); g.arc(cx, cy, 3 * dpr, 0, 7); g.fill(); }
  // leyenda
  const L = [['rgba(255,170,90,.9)', 'ergosfera: nada puede quedarse quieto'], ['rgba(255,220,170,.9)', 'horizonte de sucesos'], ['rgba(150,190,255,.9)', 'horizonte interno'], ['#ff5a5a', a > 1e-3 ? 'singularidad en anillo' : 'singularidad']];
  g.font = `${10 * dpr}px system-ui`; g.textBaseline = 'middle'; L.forEach(([c, t], i) => { const yy = y0 + h - (L.length - i) * 14 * dpr + 4 * dpr; g.fillStyle = c; g.fillRect(x0, yy - 3 * dpr, 10 * dpr, 6 * dpr); g.fillStyle = 'rgba(230,232,240,.75)'; g.fillText(t, x0 + 16 * dpr, yy); });
  if (KN.a > 0.02) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1.2 * dpr; g.beginPath(); g.ellipse(cx, cy - h / 2 + 34 * dpr, 16 * dpr, 5 * dpr, 0, Math.PI * 0.15, Math.PI * 1.85); g.stroke(); g.fillStyle = 'rgba(230,232,240,.6)'; g.fillText('gira', cx + 22 * dpr, cy - h / 2 + 34 * dpr); }
}
// la sombra vista desde lejos, comparada con la de un agujero sin giro ni carga
function sky(x0, y0, w, h, dpr) {
  title(x0, y0, `DE LEJOS: LA SOMBRA (inclinación ${fmt(KN.inc * 180 / Math.PI)}°)`, dpr, w);
  const cx = x0 + w / 2, cy = y0 + h / 2 + 8 * dpr, k = Math.min(w, h - 20 * dpr) / 2 / 7.6;
  const path = (pts) => { g.beginPath(); pts.forEach(([al, be], i) => { const X = cx + al * k, Y = cy - be * k; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); }); g.closePath(); };
  path(SH); g.save(); g.shadowColor = 'rgba(255,170,90,.9)'; g.shadowBlur = 18 * dpr; g.strokeStyle = 'rgba(255,200,140,.95)'; g.lineWidth = 2.5 * dpr; g.stroke(); g.restore(); g.fillStyle = '#000'; g.fill();
  path(SH0); g.setLineDash([4 * dpr, 4 * dpr]); g.strokeStyle = 'rgba(160,190,255,.55)'; g.lineWidth = 1.2 * dpr; g.stroke(); g.setLineDash([]);
  g.strokeStyle = 'rgba(230,232,240,.5)'; g.beginPath(); g.moveTo(x0 + 8 * dpr, y0 + h - 8 * dpr); g.lineTo(x0 + 8 * dpr + 2 * k, y0 + h - 8 * dpr); g.stroke(); g.fillStyle = 'rgba(230,232,240,.7)'; g.font = `${10 * dpr}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'bottom'; g.fillText('2 GM/c²', x0 + 12 * dpr + 2 * k, y0 + h - 4 * dpr);
  g.textAlign = 'right'; g.fillStyle = 'rgba(160,190,255,.8)'; g.fillText('punteado: sin giro ni carga', x0 + w, y0 + h - 4 * dpr);
}

function loop(now) {
  if (!KN.open) return;
  const dt = Math.min(0.1, (now - (KN.last || now)) / 1000); KN.last = now; if (dt > 0) KN.fps = KN.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(KN.fps);
  if (KN.play) { KN.u += KN.dir * dt * KN.speed / 6; if (KN.u <= 0 || KN.u >= 1) { KN.u = Math.max(0, Math.min(1, KN.u)); KN.dir *= -1; } KN.inc = KN.u * Math.PI / 2; }
  const sl = $('#knSlider'); if (!sl._drag) sl.value = Math.round(KN.u * 1000); $('#knTimeL').textContent = fmt(KN.inc * 180 / Math.PI) + '° de inclinación';
  if (innerWidth < 860) { const pn = $('#knPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, b = $('#knBar'); if (b._b !== bb) { b._b = bb; b.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#knBar').style.bottom) $('#knBar').style.bottom = '';
  if ((KN._pt = (KN._pt || 0) + dt) > 0.25) { KN._pt = 0; live(); }
  try { draw(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
function syncPlay() { $('#knPlay').textContent = KN.play ? '❚❚' : '▶'; }
const row = (k, l, q) => `<div class="row"><span>${l}</span><b data-v="${k}">—</b>${q ? `<button class="q" data-q="${q}">?</button>` : ''}</div>`;
const sld = (id, l, min, max, step, v) => `<div class="ctl"><label>${l} <b id="${id}V"></b></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const PRE = [['Sin giro ni carga (Schwarzschild)', 0, 0], ['Girando (Kerr 0,9)', 0.9, 0], ['Con carga (Reissner-Nordström 0,9)', 0, 0.9], ['Giro y carga casi al máximo', 0.6, 0.799], ['Giro casi máximo', 0.9999, 0]];
function panel() {
  const h = `<p>Según la relatividad general, un agujero negro queda descrito por solo tres números: su <b>masa</b>, su <b>giro</b> y su <b>carga eléctrica</b>. Todo lo demás de lo que lo formó se pierde. Con los tres a la vez es la solución de Kerr-Newman (1965).</p>
    <div class="chips" id="knPre">${PRE.map(([n, a, q], i) => `<button data-p="${i}">${n}</button>`).join('')}</div>
    ${sld('knA', 'Giro (a/M)', 0, 0.9999, 0.0001, KN.a)}${sld('knQ', 'Carga (Q/M)', 0, 0.9999, 0.0001, KN.Q)}
    <p class="note" id="knLim"></p>
    ${row('rp', 'Horizonte de sucesos', 'knRp')}${row('rm', 'Horizonte interno', 'knRm')}${row('er', 'Ergosfera en el ecuador', 'knErg')}${row('ph', 'Órbitas circulares de la luz', 'knPh')}${row('sw', 'Ancho de la sombra (de costado)', '')}${row('th', `Temperatura de Hawking (${KN.Msun} M☉)`, 'knT')}${row('qc', `Carga en coulombs (${KN.Msun} M☉)`, 'knQc')}
    <h4>¿Existen con carga?</h4><p>Casi seguro que no con carga apreciable: un agujero cargado atraería cargas opuestas del gas que lo rodea hasta neutralizarse muy rápido. La carga máxima de uno de ${KN.Msun} masas solares sería de 10²¹ coulombs, una fuerza eléctrica que ningún objeto real mantiene. Por eso los agujeros reales se describen con masa y giro (Kerr); la carga sirve para entender la teoría.</p>
    <h4>Fuentes</h4><ul class="src"><li>Newman et al. 1965 (la solución)</li><li>Bardeen 1973; de Vries 2000 (sombras)</li></ul>`;
  const el = $('#knBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y; live();
}
const set = (k, v) => { const e = document.querySelector(`#knBody [data-v="${k}"]`); if (e) e.textContent = v; };
function live() {
  const a = KN.a, Q = KN.Q, rp = P.rPlus(a, Q), rm = P.rMinus(a, Q), po = P.photonOrbits(a, Q); shapes();
  set('rp', fmt(rp, 3) + ' GM/c²'); set('rm', rm > 1e-3 ? fmt(rm, 3) + ' GM/c²' : 'no hay'); set('er', fmt(P.ergo(a, Q, Math.PI / 2), 3) + ' GM/c²'); set('ph', po.map((r) => fmt(r, 3)).join(' y ') + ' GM/c²');
  let lo = 1e9, hi = -1e9; for (const [x] of P.shadow(a, Q, Math.PI / 2)) { lo = Math.min(lo, x); hi = Math.max(hi, x); } set('sw', fmt(hi - lo, 2) + ' GM/c² (sin giro ni carga: 10,39)');
  const T = P.hawkingK(a, Q, KN.Msun); set('th', T > 0 ? fmt(T * 1e9, 2) + ' nK' : '0 (extremo)'); set('qc', (Q * P.qMaxC(KN.Msun)).toExponential(2).replace('e+', ' × 10^') + ' C');
  const la = $('#knAV'), lq = $('#knQV'); if (la) la.textContent = fmt(a, 4); if (lq) lq.textContent = fmt(Q, 4);
  const lim = $('#knLim'); if (lim) lim.textContent = `a² + Q² = ${fmt(a * a + Q * Q, 4)} (máximo 1: más que eso no habría horizonte y la singularidad quedaría a la vista, algo que se cree imposible).`;
}
$('#knBody').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.dataset.p === undefined) return; const p = PRE[+b.dataset.p]; KN.a = p[1]; KN.Q = p[2]; panel(); });
$('#knBody').addEventListener('input', (e) => { if (e.target.id === 'knA') { KN.a = +e.target.value; clampAQ('a'); } else if (e.target.id === 'knQ') { KN.Q = +e.target.value; clampAQ('Q'); } else return;
  const A = $('#knA'), Qs = $('#knQ'); if (A && e.target !== A) A.value = KN.a; if (Qs && e.target !== Qs) Qs.value = KN.Q; live(); });
$('#knPlay').addEventListener('click', () => { KN.play = !KN.play; syncPlay(); });
$('#knSlider').addEventListener('input', (e) => { e.target._drag = true; KN.u = +e.target.value / 1000; KN.inc = KN.u * Math.PI / 2; KN.play = false; syncPlay(); });
$('#knSlider').addEventListener('change', (e) => { e.target._drag = false; });
$('#knSpeed').addEventListener('change', (e) => { KN.speed = +e.target.value; });
$('#knGrip').addEventListener('click', () => $('#knPanel').classList.toggle('closed'));
function open() { KN.open = true; window.KN_OPEN = true; $('#kn').hidden = false; if (innerWidth < 860) $('#knPanel').classList.add('closed'); panel(); syncPlay(); KN.last = 0; requestAnimationFrame(loop); }
function close() { KN.open = false; window.KN_OPEN = false; $('#kn').hidden = true; if (window.__sim) window.__sim.markDirty(); }
Object.assign(window.EXPL || {}, {
  knRp: ['Horizonte de sucesos', 'r₊ = M + √(M² − a² − Q²). Lo que cruza no vuelve a salir. Con giro o carga el horizonte se achica: en el caso extremo queda en r = M.'],
  knRm: ['Horizonte interno', 'r₋ = M − √(M² − a² − Q²). Aparece con giro o carga. Adentro, según la teoría, el tiempo y el espacio vuelven a cambiar de papel; se cree que es inestable y que en un agujero real no existe tal cual.'],
  knErg: ['Ergosfera', 'Región entre el horizonte y la superficie r = M + √(M² − Q² − a²cos²θ). Ahí el espacio gira tan rápido que nada puede quedarse quieto respecto de las estrellas lejanas. De ahí se puede sacar energía del giro (proceso de Penrose).'],
  knPh: ['Órbitas de la luz', 'Radios donde la luz puede dar vueltas en círculo en el ecuador: una a favor del giro (más cerca) y otra en contra (más lejos). Son las que dibujan el borde de la sombra.'],
  knT: ['Temperatura de Hawking', 'Por efectos cuánticos un agujero emite como un cuerpo negro a T = ħκ/(2πck), con κ la gravedad en el horizonte. Para masas estelares es de nanokelvin, imposible de medir. En el caso extremo κ = 0 y la temperatura es cero.'],
  knQc: ['Carga en coulombs', 'Q·√(4πε₀G)·M: la carga que pondría a este agujero en ese punto. La carga máxima de una masa solar es 1,7 × 10²⁰ C.'],
});
window.KN_UI = { set: (o) => { Object.assign(KN, o); if (o.u !== undefined) KN.inc = KN.u * Math.PI / 2; clampAQ(); if (KN.open) { panel(); syncPlay(); } }, open, close, metrics: () => [['Giro', fmt(KN.a, 3)], ['Carga', fmt(KN.Q, 3)], ['Horizonte', fmt(P.rPlus(KN.a, KN.Q), 3) + ' M'], ['Cuadros/s', Math.round(KN.fps)]], _KN: KN };
})();
