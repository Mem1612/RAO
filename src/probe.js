// Sección "Sonda con láser": una nave suelta una sonda hacia un agujero negro; la sonda manda un pulso verde
// a intervalos fijos de su reloj. Desde la nave los pulsos llegan cada vez más separados y más rojos, y nunca se la ve cruzar.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const P = window.ProbePhys;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const TSUN = 4.9255e-6; // GM☉/c³ en segundos
const tfmt = (s) => { const a = Math.abs(s); return !isFinite(a) ? 'nunca' : a < 1e-3 ? fmt(a * 1e6, 0) + ' µs' : a < 1 ? fmt(a * 1e3, 1) + ' ms' : a < 120 ? fmt(a, 1) + ' s' : a < 7200 ? fmt(a / 60, 1) + ' min' : a < 172800 ? fmt(a / 3600, 1) + ' h' : fmt(a / 86400, 1) + ' días'; };
const wfmt = (nm) => !isFinite(nm) ? '—' : nm < 1000 ? fmt(nm, 0) + ' nm' : nm < 1e6 ? fmt(nm / 1000, 1) + ' µm (infrarrojo)' : nm < 1e9 ? fmt(nm / 1e6, 1) + ' mm (microondas)' : fmt(nm / 1e9, 1) + ' m (radio)';
const PR = { open: false, view: 'nave', M: 10, R0: 20, u: 0, play: true, speed: 1, fps: 60, last: 0, N: 24 };
const cv = $('#prbC'), g = cv.getContext('2d');
let F = null, PUL = [], Robs = 20, tMax = 1;
function setup() { Robs = PR.R0; F = P.fall(PR.R0, Math.sqrt(1 - 2 / PR.R0)); PUL = [];
  const dtau = F.tauH / PR.N; for (let k = 0; k < PR.N * 3; k++) { const tau = k * dtau; if (tau >= F.tauS) break; const s = P.stateAtTau(F, tau), inside = tau >= F.tauH;
    PUL.push({ tau, r: inside ? null : s.r, te: s.t, ta: inside ? Infinity : P.arrival(s.t, s.r, Robs), z: inside ? Infinity : P.redshift(F, Math.max(tau, 1e-9), Robs) }); }
  // la vista desde la nave dura hasta que llega un pulso 1000 veces más rojo
  let lo = 0, hi = F.tauH; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (P.redshift(F, m, Robs) < 1000) lo = m; else hi = m; } const s = P.stateAtTau(F, lo); tMax = P.arrival(s.t, s.r, Robs) * 1.02; }
const shipTau = (t) => t * Math.sqrt(1 - 2 / Robs); // la nave está quieta en Robs: su reloj marcha √(1 − 2/Robs) del de lejos
const sec = (x) => x * PR.M * TSUN;
// en el modo "nave", lo que la nave ve ahora: la última emisión que ya le llegó
function seenAt(t) { let lo = 0, hi = F.tauH; for (let k = 0; k < 70; k++) { const m = (lo + hi) / 2, s = P.stateAtTau(F, m); if (P.arrival(s.t, s.r, Robs) <= t) lo = m; else hi = m; } return lo; }

function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05060b'; g.fillRect(0, 0, W, H);
  const wide = innerWidth >= 860, b = $('#prbBar').getBoundingClientRect(), top = (wide ? 60 : 104) * dpr, bot = b.top * dpr - 12 * dpr, aw = wide ? W - 384 * dpr : W;
  const x0 = 24 * dpr, x1 = aw - 30 * dpr, X = (r) => x0 + (x1 - x0) * r / (Robs * 1.04), cy = top + (bot - top) * 0.42, k = (x1 - x0) / (Robs * 1.04);
  // el agujero: horizonte en r = 2
  const gl = g.createRadialGradient(X(0), cy, 2 * k, X(0), cy, 4.5 * k); gl.addColorStop(0, 'rgba(255,170,90,.45)'); gl.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gl; g.beginPath(); g.arc(X(0), cy, 4.5 * k, 0, 7); g.fill();
  g.fillStyle = '#000'; g.beginPath(); g.arc(X(0), cy, 2 * k, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,210,160,.8)'; g.lineWidth = 1.2 * dpr; g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(X(2), cy); g.lineTo(X(Robs), cy); g.stroke();
  g.fillStyle = 'rgba(230,232,240,.6)'; g.font = `${10 * dpr}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText('horizonte', X(2), cy + 2.4 * k + 4 * dpr);
  // la nave
  g.fillStyle = '#9fc2ff'; g.beginPath(); g.moveTo(X(Robs) + 10 * dpr, cy); g.lineTo(X(Robs) - 6 * dpr, cy - 7 * dpr); g.lineTo(X(Robs) - 6 * dpr, cy + 7 * dpr); g.closePath(); g.fill(); g.fillText('nave', X(Robs), cy + 12 * dpr);
  if (PR.view === 'nave') {
    const t = PR.u * tMax;
    for (const p of PUL) { if (!isFinite(p.ta) || t < p.te || t > p.ta) continue; const r = P.rOfRstar(P.rstar(p.r) + (t - p.te)), col = P.wlColor(532 * p.z); g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(X(r), cy, 3 * dpr, 0, 7); g.fill(); }
    const tauS = seenAt(t), s = P.stateAtTau(F, tauS), z = P.redshift(F, Math.max(tauS, 1e-9), Robs), col = P.wlColor(532 * z), a = Math.max(0.08, Math.min(1, 1 / (z * z)));
    g.globalAlpha = a; g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(X(s.r), cy, 6 * dpr, 0, 7); g.fill(); g.globalAlpha = 1;
    g.fillStyle = 'rgba(230,232,240,.8)'; g.textBaseline = 'bottom'; g.fillText('lo que ve la nave', X(s.r), cy - 10 * dpr);
    strip(dpr, x0, x1, bot, t, 'nave');
  } else {
    const tau = PR.u * F.tauS, inside = tau >= F.tauH; let r;
    if (!inside) r = P.stateAtTau(F, tau).r; else { // adentro: la misma cicloide sigue hasta r = 0
      const R0 = PR.R0, A = Math.sqrt(R0 ** 3 / 8); let lo = 0, hi = Math.PI; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (A * (m + Math.sin(m)) < tau) lo = m; else hi = m; } r = R0 / 2 * (1 + Math.cos(lo)); }
    for (const p of PUL) { if (p.tau > tau) break; const col = isFinite(p.z) ? P.wlColor(532 * p.z) : [120, 120, 120]; g.fillStyle = `rgb(${col})`; const xr = X(p.r === null ? 1 : p.r); g.fillRect(xr - 1 * dpr, cy - 16 * dpr, 2 * dpr, 8 * dpr); }
    g.fillStyle = inside ? '#ff8a6a' : '#7dff8a'; g.beginPath(); g.arc(X(r), cy, 6 * dpr, 0, 7); g.fill();
    g.fillStyle = 'rgba(230,232,240,.8)'; g.textBaseline = 'bottom'; g.fillText(inside ? 'adentro: ningún pulso sale' : 'la sonda', X(r), cy - 20 * dpr);
    strip(dpr, x0, x1, bot, tau, 'sonda');
  }
}
// tira inferior: los pulsos en el reloj de quien mira, con su color al llegar
function strip(dpr, x0, x1, bot, now, mode) {
  const h = 46 * dpr, y = bot - h, end = mode === 'nave' ? tMax : F.tauS, X = (t) => x0 + (x1 - x0) * Math.min(1, t / end);
  g.fillStyle = 'rgba(12,14,22,.85)'; g.strokeStyle = 'rgba(255,255,255,.1)'; g.fillRect(x0, y, x1 - x0, h); g.strokeRect(x0, y, x1 - x0, h);
  for (const p of PUL) { const t = mode === 'nave' ? p.ta : p.tau; if (!isFinite(t) || t > end) continue; const col = isFinite(p.z) ? P.wlColor(532 * (mode === 'nave' ? p.z : 1)) : [100, 100, 100]; g.globalAlpha = t <= now ? 1 : 0.25; g.fillStyle = `rgb(${col})`; g.fillRect(X(t) - 1.2 * dpr, y + 16 * dpr, 2.4 * dpr, h - 22 * dpr); }
  g.globalAlpha = 1; if (mode === 'sonda') { g.strokeStyle = 'rgba(255,138,106,.8)'; g.beginPath(); g.moveTo(X(F.tauH), y); g.lineTo(X(F.tauH), y + h); g.stroke(); }
  g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(X(now), y); g.lineTo(X(now), y + h); g.stroke();
  g.fillStyle = 'rgba(230,232,240,.75)'; g.font = `${10 * dpr}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(mode === 'nave' ? 'Pulsos que recibe la nave (su reloj)' : 'Pulsos que manda la sonda (su reloj) · línea roja: cruza el horizonte', x0 + 6 * dpr, y + 3 * dpr);
}
function loop(now) {
  if (!PR.open) return;
  const dt = Math.min(0.1, (now - (PR.last || now)) / 1000); PR.last = now; if (dt > 0) PR.fps = PR.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(PR.fps);
  if (PR.play) { PR.u = Math.min(1, PR.u + dt * PR.speed / 24); if (PR.u >= 1) { PR.play = false; syncPlay(); } }
  const sl = $('#prbSlider'); if (!sl._drag) sl.value = Math.round(PR.u * 1000); $('#prbTimeL').textContent = timeLabel();
  if (innerWidth < 860) { const pn = $('#prbPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, b = $('#prbBar'); if (b._b !== bb) { b._b = bb; b.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#prbBar').style.bottom) $('#prbBar').style.bottom = '';
  if ((PR._pt = (PR._pt || 0) + dt) > 0.25) { PR._pt = 0; live(); }
  try { draw(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
function timeLabel() { return PR.view === 'nave' ? 'nave: ' + tfmt(sec(shipTau(PR.u * tMax))) : 'sonda: ' + tfmt(sec(PR.u * F.tauS)); }
function syncPlay() { $('#prbPlay').textContent = PR.play ? '❚❚' : '▶'; }
const row = (k, l, q) => `<div class="row"><span>${l}</span><b data-v="${k}">—</b>${q ? `<button class="q" data-q="${q}">?</button>` : ''}</div>`;
function panel() {
  const h = `<div class="tabs sbtabs"><button data-v2="nave" class="${PR.view === 'nave' ? 'on' : ''}">Desde la nave</button><button data-v2="sonda" class="${PR.view === 'sonda' ? 'on' : ''}">Desde la sonda</button></div>
    <p>${PR.view === 'nave' ? 'La nave suelta la sonda y la mira. Cada pulso tarda más en salir del pozo que el anterior: llegan cada vez más separados, más rojos y más débiles. La imagen de la sonda se congela sobre el horizonte y se apaga: <b>nunca</b> se la ve cruzar.' : 'Para la sonda no pasa nada raro: su reloj marcha normal, manda los pulsos a ritmo fijo y cruza el horizonte en un tiempo finito, sin notar nada en ese lugar. Los pulsos que manda adentro no salen jamás.'}</p>
    <div class="chips" id="prbM">${[['10 masas solares', 10], ['Sagitario A* (4,3 millones)', 4.3e6], ['M87* (6500 millones)', 6.5e9]].map(([n, m]) => `<button data-m="${m}" class="${PR.M === m ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="ctl"><label>La nave está a <b id="prbRV"></b></label><input id="prbR" type="range" min="6" max="50" step="0.5" value="${PR.R0}"></div>
    ${PR.view === 'nave' ? row('st', 'Reloj de la sonda (lo que se ve)', '') + row('sh', 'Reloj de la nave', 'prbShip') + row('nr', 'Pulsos recibidos', '') + row('wl', 'Color del último pulso recibido', 'prbZ') + row('br', 'Brillo comparado con el primero', 'prbBr') + row('sp', 'Separación entre los últimos dos', '') : row('st', 'Reloj de la sonda', '') + row('rr', 'Distancia al centro', '') + row('nr', 'Pulsos enviados', '')}
    <h4>Resultado</h4>${row('th', 'La sonda llega al horizonte en (su reloj)', '')}${row('ts', 'Y a la singularidad en', 'prbSing')}${row('lp', 'Último pulso que sale: llega a la nave a las', '')}
    <h4>Fuentes</h4><ul class="src"><li>Caída radial en Schwarzschild (Misner, Thorne y Wheeler, cap. 25 y 31)</li></ul>`;
  const el = $('#prbBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y; live();
}
const set = (k, v) => { const e = document.querySelector(`#prbBody [data-v="${k}"]`); if (e) e.textContent = v; };
function live() {
  const rv = $('#prbRV'); if (rv) rv.textContent = fmt(PR.R0, 1) + ' GM/c² (' + fmt(PR.R0 * PR.M * 1.4766, PR.M < 100 ? 0 : 0) + ' km)';
  let tauNow, tShip; if (PR.view === 'nave') { const t = PR.u * tMax; tShip = shipTau(t); tauNow = seenAt(t); } else { tauNow = PR.u * F.tauS; const s = P.stateAtTau(F, Math.min(tauNow, F.tauH * 0.999999)); tShip = isFinite(s.t) ? shipTau(s.t) : Infinity; }
  set('st', tfmt(sec(tauNow))); if (PR.view === 'sonda') { const inside = tauNow >= F.tauH; set('rr', inside ? 'adentro del horizonte' : fmt(P.stateAtTau(F, tauNow).r * PR.M * 1.4766, 0) + ' km'); } set('sh', PR.view === 'nave' ? tfmt(sec(tShip)) : '—');
  const tNow = PR.view === 'nave' ? PR.u * tMax : Infinity, got = PUL.filter((p) => p.ta <= tNow), sent = PUL.filter((p) => p.tau <= (PR.view === 'nave' ? tauNow : PR.u * F.tauS));
  set('nr', PR.view === 'nave' ? got.length + ' de ' + PUL.filter((p) => p.tau < F.tauH).length + ' enviados antes del horizonte' : sent.length + (sent.length > PUL.filter((p) => p.tau < F.tauH).length ? ' (los últimos, desde adentro: no saldrán)' : ''));
  const last = got[got.length - 1]; set('wl', last ? wfmt(532 * last.z) : '—'); set('br', last ? fmt(100 / (last.z * last.z), last.z > 10 ? 3 : 1) + ' %' : '—');
  set('sp', got.length > 1 ? tfmt(sec(shipTau(got[got.length - 1].ta - got[got.length - 2].ta))) : '—');
  set('th', tfmt(sec(F.tauH))); set('ts', tfmt(sec(F.tauS))); const lp = PUL.filter((p) => isFinite(p.ta)).pop(); set('lp', lp ? tfmt(sec(shipTau(lp.ta))) : '—');
}
$('#prbBody').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.v2) { PR.view = b.dataset.v2; PR.u = 0; PR.play = true; syncPlay(); panel(); return; }
  if (b.dataset.m) { PR.M = +b.dataset.m; panel(); } });
$('#prbBody').addEventListener('input', (e) => { if (e.target.id !== 'prbR') return; PR.R0 = +e.target.value; clearTimeout(PR._t); PR._t = setTimeout(() => { setup(); live(); }, 80); live(); });
$('#prbPlay').addEventListener('click', () => { if (!PR.play && PR.u >= 1) PR.u = 0; PR.play = !PR.play; syncPlay(); });
$('#prbSlider').addEventListener('input', (e) => { e.target._drag = true; PR.u = +e.target.value / 1000; PR.play = false; syncPlay(); live(); });
$('#prbSlider').addEventListener('change', (e) => { e.target._drag = false; });
$('#prbSpeed').addEventListener('change', (e) => { PR.speed = +e.target.value; });
$('#prbGrip').addEventListener('click', () => $('#prbPanel').classList.toggle('closed'));
function open() { if (!F) setup(); PR.open = true; window.PRB_OPEN = true; $('#prb').hidden = false; if (innerWidth < 860) $('#prbPanel').classList.add('closed'); panel(); syncPlay(); PR.last = 0; requestAnimationFrame(loop); }
function close() { PR.open = false; window.PRB_OPEN = false; $('#prb').hidden = true; if (window.__sim) window.__sim.markDirty(); }
Object.assign(window.EXPL || {}, {
  prbShip: ['Reloj de la nave', 'La nave está quieta a distancia fija (con sus motores), así que su reloj marcha √(1 − 2GM/rc²) veces el de un observador muy lejano.'],
  prbZ: ['Corrimiento al rojo', 'Cada pulso sale verde (532 nm). Al subir del pozo de gravedad, y porque la sonda se aleja cada vez más rápido, llega estirado en un factor 1 + z. Cerca del horizonte ese factor crece sin límite: el color pasa a rojo, infrarrojo, microondas y radio.'],
  prbBr: ['Brillo', 'Los pulsos llegan con menos energía cada uno y más separados: el brillo cae como 1/(1 + z)² . La imagen de la sonda se apaga en pocos instantes.'],
  prbSing: ['Singularidad', 'Una vez adentro del horizonte, ir hacia el centro es tan inevitable como ir hacia el futuro. Desde el reposo, el tiempo total de caída es π·√(R³/8GM) según el reloj de la sonda.'],
});
window.PRB_UI = { set: (o) => { const re = o.R0 !== undefined && o.R0 !== PR.R0; Object.assign(PR, o); if (re || !F) setup(); if (PR.open) { panel(); syncPlay(); } }, open, close, metrics: () => [['Vista', PR.view === 'nave' ? 'Desde la nave' : 'Desde la sonda'], ['Tiempo', timeLabel()], ['Cuadros/s', Math.round(PR.fps)]], _PR: PR, _setup: setup };
})();
