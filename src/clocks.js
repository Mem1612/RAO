// Sección "Gemelos y relojes": el tiempo no pasa igual para todos. Tres experimentos con números reales.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const P = window.RelPhys;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const yfmt = (y) => { const a = Math.abs(y); return a < 1 / 365.25 ? fmt(a * 8766, 1) + ' h' : a < 1 ? fmt(a * 365.25, 1) + ' días' : a < 1e4 ? fmt(a, a < 100 ? 2 : 0) + ' años' : fmt(a, 0) + ' años'; };
const CK = { open: false, tab: 'gemelos', u: 0, play: true, speed: 1, fps: 60, last: 0, D: 4.24, mode: 'const', b: 0.8, g: 1, alt: 20200, days: 0, a: 0, r: 8, Mbh: 4.3e6 };
const cv = $('#clkC'), g = cv.getContext('2d');
let WL = null;
function trip() { return CK.mode === 'const' ? P.tripConst(CK.D, CK.b) : P.tripAccel(CK.D, CK.g); }
function rebuild() { WL = P.worldline(CK.D, CK.mode === 'const' ? { mode: 'const', b: CK.b } : { mode: 'acc', g: CK.g }); }
function shipAt(t) { for (let i = 1; i < WL.length; i++) if (t <= WL[i][0]) { const a = WL[i - 1], b = WL[i], f = (t - a[0]) / Math.max(b[0] - a[0], 1e-12); return [a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; } const l = WL[WL.length - 1]; return [l[1], l[2]]; }

// ─── Dibujo ─────────────────────────────────────────────────────────────────
function frame(dpr) { const W = cv.width, H = cv.height, wide = innerWidth >= 860, b = $('#clkBar').getBoundingClientRect();
  return { x0: 14 * dpr, y0: (wide ? 64 : 104) * dpr, w: (wide ? W - 384 * dpr : W) - 28 * dpr, h: b.top * dpr - (wide ? 64 : 104) * dpr - 16 * dpr }; }
function clockCard(x, y, w, label, val, col, dpr, sub) {
  g.fillStyle = 'rgba(14,16,24,.9)'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.lineWidth = 1; rr(x, y, w, 62 * dpr, 12 * dpr); g.fill(); g.stroke();
  g.fillStyle = col; g.font = `600 ${11 * dpr}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(label, x + 10 * dpr, y + 8 * dpr);
  g.fillStyle = '#f2f3f7'; g.font = `700 ${20 * dpr}px system-ui`; g.fillText(val, x + 10 * dpr, y + 24 * dpr);
  if (sub) { g.fillStyle = 'rgba(230,232,240,.6)'; g.font = `${10 * dpr}px system-ui`; g.fillText(sub, x + 10 * dpr, y + 48 * dpr); } }
function rr(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#06070c'; g.fillRect(0, 0, W, H); g.textBaseline = 'middle';
  const F = frame(dpr); if (CK.tab === 'gemelos') twins(F, dpr); else if (CK.tab === 'gps') gpsDraw(F, dpr); else bhDraw(F, dpr);
}
function twins(F, dpr) {
  const T = trip(), t = CK.u * T.earth, [xs, tau] = shipAt(t), cw = Math.min(170 * dpr, F.w * 0.42);
  const cx0 = F.x0 + F.w - 2 * cw - 8 * dpr;
  clockCard(cx0, F.y0, cw, 'GEMELO EN LA TIERRA', yfmt(t), '#7fb0ff', dpr, 'edad: ' + fmt(20 + t, t < 100 ? 1 : 0));
  clockCard(cx0 + cw + 8 * dpr, F.y0, cw, 'GEMELO EN LA NAVE', yfmt(tau), '#f2b35b', dpr, 'edad: ' + fmt(20 + tau, tau < 100 ? 1 : 0));
  // diagrama espacio-tiempo: x en años luz, t en años, misma escala (la luz va a 45°)
  const top = F.y0 + 80 * dpr, hh = F.h - 96 * dpr, k = hh / T.earth, kx = Math.min(k, (F.w - 80 * dpr) / CK.D), sx = kx / k; // misma escala (luz a 45°) salvo que no entre a lo ancho
  const ox = F.x0 + Math.max(50 * dpr, (F.w - CK.D * kx) / 2), X = (x) => ox + x * kx, Y = (tt) => top + hh - tt * k;
  g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0), Y(T.earth)); g.moveTo(X(0), Y(0)); g.lineTo(X(CK.D), Y(0)); g.stroke();
  g.fillStyle = 'rgba(230,232,240,.6)'; g.font = `${10 * dpr}px system-ui`; g.textAlign = 'center'; g.fillText(fmt(CK.D, CK.D < 10 ? 2 : 0) + ' años luz', X(CK.D), Y(0) + 10 * dpr); g.fillText('distancia →', X(CK.D / 2), Y(0) + 10 * dpr);
  g.save(); g.translate(X(0) - 14 * dpr, Y(T.earth / 2)); g.rotate(-Math.PI / 2); g.fillText('tiempo en la Tierra →', 0, 0); g.restore();
  // conos de luz desde la partida (a 45° si las escalas son iguales)
  g.setLineDash([4 * dpr, 4 * dpr]); g.strokeStyle = 'rgba(255,230,150,.3)'; g.beginPath(); g.moveTo(X(0), Y(0)); const lx = Math.min(CK.D, T.earth); g.lineTo(X(lx), Y(lx)); g.stroke(); g.setLineDash([]);
  // líneas de universo con marcas de tiempo propio: cada marca es un cumpleaños
  const step = niceStep(T.earth / 18); g.lineWidth = 2.5 * dpr; g.strokeStyle = '#7fb0ff'; g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(0), Y(t)); g.stroke();
  g.strokeStyle = 'rgba(127,176,255,.25)'; g.beginPath(); g.moveTo(X(0), Y(t)); g.lineTo(X(0), Y(T.earth)); g.stroke();
  g.fillStyle = '#7fb0ff'; for (let s = step; s <= T.earth; s += step) { g.globalAlpha = s <= t ? 1 : 0.3; g.fillRect(X(0) - 5 * dpr, Y(s) - 1 * dpr, 10 * dpr, 2 * dpr); } g.globalAlpha = 1;
  g.lineWidth = 2.5 * dpr; for (const pass of [0, 1]) { g.strokeStyle = pass ? '#f2b35b' : 'rgba(242,179,91,.25)'; g.beginPath(); let first = true; for (const p of WL) { if (pass && p[0] > t) break; if (first) g.moveTo(X(p[1]), Y(p[0])); else g.lineTo(X(p[1]), Y(p[0])); first = false; } if (pass) g.lineTo(X(xs), Y(t)); g.stroke(); }
  g.fillStyle = '#f2b35b'; let nxt = step; for (const p of WL) { if (p[2] >= nxt) { g.globalAlpha = p[0] <= t ? 1 : 0.3; g.beginPath(); g.arc(X(p[1]), Y(p[0]), 2.6 * dpr, 0, 7); g.fill(); nxt += step; } } g.globalAlpha = 1;
  g.fillStyle = '#fff'; g.beginPath(); g.arc(X(xs), Y(t), 5 * dpr, 0, 7); g.fill(); g.beginPath(); g.arc(X(0), Y(t), 5 * dpr, 0, 7); g.fill();
  g.textAlign = 'left'; g.fillStyle = 'rgba(230,232,240,.7)'; g.fillText(`marcas: cada ${yfmt(step)} de cada reloj`, X(0) + 10 * dpr, top + 6 * dpr);
  if (sx < 0.95) g.fillText(`(distancias achicadas ×${fmt(sx, 2)} para que entren: la luz ya no va a 45°)`, X(0) + 10 * dpr, top + 20 * dpr);
}
function niceStep(v) { const e = Math.pow(10, Math.floor(Math.log10(v))), m = v / e; return (m < 2 ? 1 : m < 5 ? 2 : 5) * e; }
function gpsDraw(F, dpr) {
  const R = P.gps(CK.alt), days = CK.u * 30, cw = Math.min(170 * dpr, F.w * 0.42);
  const cx0 = F.x0 + F.w - 2 * cw - 8 * dpr;
  clockCard(cx0, F.y0, cw, 'RELOJ EN EL SUELO', fmt(days, 2) + ' días', '#7fb0ff', dpr, '');
  clockCard(cx0 + cw + 8 * dpr, F.y0, cw, 'RELOJ EN ÓRBITA', (R.net >= 0 ? '+' : '−') + fmt(Math.abs(R.net * days), 1) + ' µs', '#f2b35b', dpr, 'adelanto acumulado');
  const top = F.y0 + 80 * dpr, hh = F.h - 90 * dpr, cx = F.x0 + F.w / 2, cy = top + hh / 2, k = Math.min(F.w, hh) * 0.46 / (P.RE / 1e3 + Math.max(CK.alt, 20200));
  const re = P.RE / 1e3 * k, ro = (P.RE / 1e3 + CK.alt) * k;
  const gr = g.createRadialGradient(cx - re * 0.3, cy - re * 0.3, re * 0.1, cx, cy, re); gr.addColorStop(0, '#5e9be6'); gr.addColorStop(1, '#1d3d6b'); g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, re, 0, 7); g.fill();
  g.strokeStyle = 'rgba(242,179,91,.4)'; g.setLineDash([4 * dpr, 4 * dpr]); g.beginPath(); g.arc(cx, cy, ro, 0, 7); g.stroke(); g.setLineDash([]);
  const per = 2 * Math.PI * (P.RE + CK.alt * 1e3) / R.v / 86400, ang = -Math.PI / 2 + 2 * Math.PI * days / per * 0.02; // giro lento para que se vea
  g.fillStyle = '#f2b35b'; g.beginPath(); g.arc(cx + ro * Math.cos(ang), cy + ro * Math.sin(ang), 5 * dpr, 0, 7); g.fill();
  // error de posición si nadie corrigiera: crece ≈ c × adelanto
  const err = Math.abs(R.err * days), ek = Math.min(re * 0.9, err * k); g.strokeStyle = '#ff7b6a'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(cx, cy - re, Math.max(3 * dpr, ek), 0, 7); g.stroke();
  g.fillStyle = '#ff9a8a'; g.textAlign = 'center'; g.font = `${11 * dpr}px system-ui`; g.fillText(`posición que daría el GPS sin corregir: error de ${fmt(err, 1)} km`, cx, cy - re - Math.max(3 * dpr, ek) - 12 * dpr);
}
function bhDraw(F, dpr) {
  const tFar = CK.u * 3600 * 10, rs = P.orbitRate(CK.r, CK.a), st = P.staticRate(CK.r, CK.a), cw = Math.min(150 * dpr, (F.w - 16 * dpr) / 3);
  const cx0 = F.x0 + F.w - 3 * cw - 16 * dpr;
  clockCard(cx0, F.y0, cw, 'LEJOS', yfmt(tFar / P.YR), '#7fb0ff', dpr, 'el tiempo de referencia');
  clockCard(cx0 + cw + 8 * dpr, F.y0, cw, 'QUIETO AHÍ', yfmt(tFar * st / P.YR), '#9fe0a8', dpr, '× ' + fmt(st, 4));
  clockCard(cx0 + 2 * (cw + 8 * dpr), F.y0, cw, 'EN ÓRBITA', rs > 0 ? yfmt(tFar * rs / P.YR) : 'no hay órbita', '#f2b35b', dpr, rs > 0 ? '× ' + fmt(rs, 4) : 'más adentro que la última');
  const top = F.y0 + 80 * dpr, hh = F.h - 90 * dpr, cx = F.x0 + F.w / 2, cy = top + hh / 2, rmax = Math.max(CK.r * 1.15, 10), k = Math.min(F.w, hh) * 0.47 / rmax;
  const rh = P.horizon(CK.a) * k, ri = P.isco(CK.a) * k;
  const gl = g.createRadialGradient(cx, cy, rh, cx, cy, rh * 2.2); gl.addColorStop(0, 'rgba(255,170,90,.5)'); gl.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, rh * 2.2, 0, 7); g.fill();
  g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, rh, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,190,120,.8)'; g.lineWidth = 1.5 * dpr; g.stroke();
  g.setLineDash([3 * dpr, 4 * dpr]); g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(cx, cy, ri, 0, 7); g.stroke(); g.setLineDash([]);
  g.fillStyle = 'rgba(230,232,240,.6)'; g.font = `${10 * dpr}px system-ui`; g.textAlign = 'center'; g.fillText('última órbita estable', cx, cy - ri - 8 * dpr);
  const ro = CK.r * k, w = Math.pow(CK.r, -1.5) / (1 + CK.a * Math.pow(CK.r, -1.5)), ang = (performance.now() / 1000) * Math.min(3, w * 40);
  g.strokeStyle = 'rgba(242,179,91,.35)'; g.beginPath(); g.arc(cx, cy, ro, 0, 7); g.stroke();
  if (rs > 0) { g.fillStyle = '#f2b35b'; g.beginPath(); g.arc(cx + ro * Math.cos(ang), cy + ro * Math.sin(ang), 5 * dpr, 0, 7); g.fill(); }
  g.fillStyle = '#9fe0a8'; g.beginPath(); g.arc(cx, cy - ro, 5 * dpr, 0, 7); g.fill();
}

// ─── Bucle ───────────────────────────────────────────────────────────────────
function loop(now) {
  if (!CK.open) return;
  const dt = Math.min(0.1, (now - (CK.last || now)) / 1000); CK.last = now; if (dt > 0) CK.fps = CK.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(CK.fps);
  if (CK.play) { CK.u = Math.min(1, CK.u + dt * CK.speed / 20); if (CK.u >= 1) { CK.play = false; syncPlay(); } }
  const sl = $('#clkSlider'); if (!sl._drag) sl.value = Math.round(CK.u * 1000); $('#clkTimeL').textContent = timeLabel();
  if (innerWidth < 860) { const pn = $('#clkPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, b = $('#clkBar'); if (b._b !== bb) { b._b = bb; b.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#clkBar').style.bottom) $('#clkBar').style.bottom = '';
  if ((CK._pt = (CK._pt || 0) + dt) > 0.25) { CK._pt = 0; live(); }
  try { draw(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
function timeLabel() { return CK.tab === 'gemelos' ? yfmt(CK.u * trip().earth) : CK.tab === 'gps' ? fmt(CK.u * 30, 1) + ' días' : fmt(CK.u * 10, 1) + ' h lejos'; }
function syncPlay() { $('#clkPlay').textContent = CK.play ? '❚❚' : '▶'; }

// ─── Panel ───────────────────────────────────────────────────────────────────
const row = (k, l, q) => `<div class="row"><span>${l}</span><b data-v="${k}">—</b>${q ? `<button class="q" data-q="${q}">?</button>` : ''}</div>`;
const sld = (id, l, min, max, step, v) => `<div class="ctl"><label>${l} <b id="${id}V"></b></label><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${v}"></div>`;
const L10 = Math.log10;
function panel() {
  let h = `<div class="tabs sbtabs">${[['gemelos', 'Gemelos'], ['gps', 'GPS'], ['agujero', 'Agujero negro']].map(([k, n]) => `<button data-tab="${k}" class="${CK.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  if (CK.tab === 'gemelos') h += `<p>Dos gemelos de 20 años: uno se queda y el otro viaja a una estrella y vuelve. Al reencontrarse, el viajero es más joven. No es una ilusión: los dos relojes lo muestran.</p>
    <div class="chips" id="clkDst">${[['Próxima Centauri', 4.24], ['Sirio', 8.6], ['Vega', 25], ['Centro de la galaxia', 26000], ['Andrómeda', 2.5e6]].map(([n, d]) => `<button data-d="${d}" class="${CK.D === d ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${sld('clkD', 'Distancia', 0, 6.4, 0.01, L10(CK.D))}
    <div class="chips"><button data-mode="const" class="${CK.mode === 'const' ? 'on' : ''}">Velocidad constante</button><button data-mode="acc" class="${CK.mode === 'acc' ? 'on' : ''}">Acelerando y frenando</button></div>
    ${CK.mode === 'const' ? sld('clkB', 'Velocidad', 0.1, 4, 0.01, Math.atanh(CK.b)) : sld('clkG', 'Aceleración', -1, 0.5, 0.01, L10(CK.g))}
    ${row('te', 'Tiempo en la Tierra (ida y vuelta)', '')}${row('ts', 'Tiempo en la nave', 'ckTau')}${row('dif', 'El viajero vuelve más joven por', '')}${row('vm', 'Velocidad máxima', '')}${row('gm', 'Factor de Lorentz máximo', 'ckGamma')}
    <p class="note">¿Por qué no es simétrico, si cada uno ve al otro moverse? Porque solo el viajero cambia de sistema de referencia al dar la vuelta (siente la aceleración); el de la Tierra no. En el diagrama: el camino quebrado entre dos sucesos es el que acumula menos tiempo propio.</p>`;
  else if (CK.tab === 'gps') h += `<p>Los satélites GPS llevan relojes atómicos. Dos efectos los desfasan de los del suelo: arriba la gravedad es más débil y el tiempo pasa <b>más rápido</b>; pero se mueven a casi 4 km/s y eso lo hace pasar <b>más lento</b>. Sin corregir, el GPS fallaría por kilómetros en un día.</p>
    <div class="chips">${[['Estación espacial', 400], ['GPS', 20200], ['Geoestacionario', 35786]].map(([n, a]) => `<button data-alt="${a}" class="${CK.alt === a ? 'on' : ''}">${n}</button>`).join('')}</div>
    ${sld('clkAlt', 'Altura de la órbita', 2, 4.7, 0.005, L10(CK.alt))}
    ${row('gg', 'Por la gravedad', 'ckGrav')}${row('gv', 'Por la velocidad', 'ckVel')}${row('gn', 'Neto, por día', '')}${row('ge', 'Error de posición por día', 'ckErr')}
    <p class="note">A unos 3190 km de altura los dos efectos se cancelan: más abajo gana la velocidad (el reloj atrasa), más arriba la gravedad (adelanta).</p>`;
  else h += `<p>Cerca de un agujero negro el tiempo pasa más lento. El efecto depende solo de cuántos radios de Schwarzschild te separan del centro; la masa fija qué tan rápido se ve todo.</p>
    ${sld('clkA', 'Giro del agujero', 0, 0.999, 0.001, CK.a)}${sld('clkR', 'Distancia al centro (en GM/c²)', 0, 1.7, 0.002, L10(CK.r))}
    <div class="chips"><button data-r="isco">Última órbita estable</button><button data-r="10">10 GM/c²</button><button data-r="50">50 GM/c²</button></div>
    ${row('sr', 'Reloj quieto a esa distancia', 'ckStat')}${row('or', 'Reloj en órbita', 'ckOrb')}${row('h1', '1 hora en órbita equivale lejos a', '')}${row('hz', 'Horizonte', '')}${row('ic', 'Última órbita estable', '')}
    <p class="note">En "Interstellar", el planeta de Miller (1 hora = 7 años) necesita un agujero con un giro muchísimo más cercano al máximo que 0,999, como explicó Kip Thorne.</p>`;
  h += `<h4>Fuentes</h4><ul class="src"><li>Ashby 2003, "Relativity in the Global Positioning System"</li><li>Bardeen, Press y Teukolsky 1972 (órbitas de Kerr)</li></ul>`;
  const el = $('#clkBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y; live();
}
const set = (k, v) => { const e = document.querySelector(`#clkBody [data-v="${k}"]`); if (e) e.textContent = v; };
const lab = (id, v) => { const e = $('#' + id + 'V'); if (e) e.textContent = v; };
function live() {
  if (CK.tab === 'gemelos') { const T = trip(); set('te', yfmt(T.earth)); set('ts', yfmt(T.ship)); set('dif', yfmt(T.earth - T.ship)); set('vm', fmt(T.vmax * 100, T.vmax > 0.999 ? 6 : 2) + ' % de la luz'); set('gm', fmt(P.gamma(Math.min(T.vmax, 1 - 1e-15)), 2));
    lab('clkD', fmt(CK.D, CK.D < 10 ? 2 : 0) + ' años luz'); lab('clkB', fmt(CK.b * 100, CK.b > 0.99 ? 3 : 1) + ' % de c'); lab('clkG', fmt(CK.g, 2) + ' g'); }
  else if (CK.tab === 'gps') { const R = P.gps(CK.alt); set('gg', '+' + fmt(R.grav, 2) + ' µs/día'); set('gv', '−' + fmt(-R.vel, 2) + ' µs/día'); set('gn', (R.net >= 0 ? '+' : '−') + fmt(Math.abs(R.net), 2) + ' µs/día'); set('ge', fmt(Math.abs(R.err), 1) + ' km'); lab('clkAlt', fmt(CK.alt) + ' km'); }
  else { const s = P.staticRate(CK.r, CK.a), o = P.orbitRate(CK.r, CK.a), isco = P.isco(CK.a); set('sr', s > 0 ? 'marcha a ' + fmt(s, 4) + ' del de lejos' : 'imposible: adentro del horizonte'); set('or', CK.r >= isco - 1e-9 && o > 0 ? 'marcha a ' + fmt(o, 4) : 'no hay órbita estable acá'); set('h1', CK.r >= isco - 1e-9 && o > 0 ? yfmt(1 / o / 8766) : '—'); set('hz', fmt(P.horizon(CK.a), 3) + ' GM/c²'); set('ic', fmt(isco, 3) + ' GM/c²'); lab('clkA', fmt(CK.a, 3)); lab('clkR', fmt(CK.r, 2) + ' GM/c²'); }
}

// ─── Eventos ─────────────────────────────────────────────────────────────────
$('#clkBody').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.tab) { CK.tab = b.dataset.tab; CK.u = 0; CK.play = true; syncPlay(); panel(); return; }
  if (b.dataset.d) { CK.D = +b.dataset.d; if (CK.D > 1000) CK.mode = 'acc'; rebuild(); CK.u = 0; CK.play = true; syncPlay(); panel(); return; }
  if (b.dataset.mode) { CK.mode = b.dataset.mode; rebuild(); panel(); return; }
  if (b.dataset.alt) { CK.alt = +b.dataset.alt; panel(); return; }
  if (b.dataset.r) { CK.r = b.dataset.r === 'isco' ? P.isco(CK.a) * 1.0005 : +b.dataset.r; panel(); } });
$('#clkBody').addEventListener('input', (e) => { const v = +e.target.value;
  switch (e.target.id) { case 'clkD': CK.D = Math.pow(10, v); rebuild(); break; case 'clkB': CK.b = Math.tanh(v); rebuild(); break; case 'clkG': CK.g = Math.pow(10, v); rebuild(); break;
    case 'clkAlt': CK.alt = Math.pow(10, v); break; case 'clkA': CK.a = v; CK.r = Math.max(CK.r, P.horizon(v) * 1.001); break; case 'clkR': CK.r = Math.max(Math.pow(10, v), P.horizon(CK.a) * 1.001); break; default: return; }
  for (const b of document.querySelectorAll('#clkBody .chips button[data-d], #clkBody .chips button[data-alt]')) b.classList.remove('on'); live(); });
$('#clkPlay').addEventListener('click', () => { if (!CK.play && CK.u >= 1) CK.u = 0; CK.play = !CK.play; syncPlay(); });
$('#clkSlider').addEventListener('input', (e) => { e.target._drag = true; CK.u = +e.target.value / 1000; CK.play = false; syncPlay(); });
$('#clkSlider').addEventListener('change', (e) => { e.target._drag = false; });
$('#clkSpeed').addEventListener('change', (e) => { CK.speed = +e.target.value; });
$('#clkGrip').addEventListener('click', () => $('#clkPanel').classList.toggle('closed'));
function open() { if (!WL) rebuild(); CK.open = true; window.CLK_OPEN = true; $('#clk').hidden = false; if (innerWidth < 860) $('#clkPanel').classList.add('closed'); panel(); syncPlay(); CK.last = 0; requestAnimationFrame(loop); }
function close() { CK.open = false; window.CLK_OPEN = false; $('#clk').hidden = true; if (window.__sim) window.__sim.markDirty(); }
Object.assign(window.EXPL || {}, {
  ckTau: ['Tiempo propio', 'El tiempo que marca un reloj que viaja con la nave. Para un viaje a velocidad v, cada año de la Tierra son √(1 − v²/c²) años a bordo. Con aceleración constante a: τ = (c/a)·arccosh(1 + a·d/c²) para cada tramo de distancia d acelerando.'],
  ckGamma: ['Factor de Lorentz', 'γ = 1/√(1 − v²/c²): cuánto más lento marcha el reloj de la nave visto desde la Tierra. A 0,8c vale 1,67; a 0,99c, 7,1. Crece sin límite al acercarse a la luz.'],
  ckGrav: ['Efecto de la gravedad', 'Un reloj más arriba en el pozo de gravedad marcha más rápido: la diferencia por segundo es (GM/c²)·(1/R_Tierra − 1/r). A la altura del GPS: +45,7 µs por día.'],
  ckVel: ['Efecto de la velocidad', 'Un reloj que se mueve marcha más lento: −v²/(2c²) por segundo. A 3,87 km/s (GPS): −7,2 µs por día.'],
  ckErr: ['Error de posición', 'El GPS calcula distancias con el tiempo que tarda la señal (a la velocidad de la luz). Cada microsegundo de error son 300 m. Por eso los relojes de los satélites se fabrican marchando apenas más lento, para compensar.'],
  ckStat: ['Reloj quieto', 'Un reloj que se mantiene a distancia fija del agujero (con un cohete) marcha √(1 − 2GM/rc²) veces el de lejos: se detiene en el horizonte.'],
  ckOrb: ['Reloj en órbita', 'Suma los dos efectos: la gravedad y la velocidad de la órbita. Sin giro, en la última órbita estable (6 GM/c²) marcha a √½ ≈ 0,71. Con giro, las órbitas se acercan más y el efecto crece mucho.'],
});
window.CLK_UI = { set: (o) => { Object.assign(CK, o); rebuild(); if (CK.open) { panel(); syncPlay(); } }, open, close, metrics: () => [['Experimento', { gemelos: 'Gemelos', gps: 'GPS', agujero: 'Agujero negro' }[CK.tab]], ['Tiempo', timeLabel()], ['Cuadros/s', Math.round(CK.fps)]], _CK: CK };
})();
