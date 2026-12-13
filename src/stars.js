// Sección "Vida de las estrellas": el camino de una estrella en el diagrama de Hertzsprung-Russell según su masa,
// y un cúmulo entero envejeciendo (por qué las estrellas grandes se van primero).
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const P = window.StarPhys;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const yfmt = (y) => y < 1e3 ? fmt(y, 0) + ' años' : y < 1e6 ? fmt(y / 1e3, y < 1e4 ? 1 : 0) + ' mil años' : y < 1e9 ? fmt(y / 1e6, y < 1e7 ? 2 : 0) + ' millones de años' : fmt(y / 1e9, 2) + ' mil millones de años';
const lfmt = (L) => L >= 1e4 ? fmt(L / 1e3, 0) + ' mil' : L >= 10 ? fmt(L, 0) : L >= 0.01 ? fmt(L, 3) : L.toExponential(1).replace('e', ' × 10^');
const ST = { open: false, mode: 'estrella', M: 1, u: 0.3, play: true, speed: 1, age: 1e8, fps: 60, last: 0 };
const cv = $('#stlC'), g = cv.getContext('2d');
let TR = null, PROG = null;
function rebuild() { TR = P.track(ST.M); // el deslizador da más lugar a las fases cortas: la secuencia principal ocupa 40 %
  const n = TR.length - 1, nms = 20, w = []; for (let i = 0; i < n; i++) w.push(i < nms ? 0.4 / nms : 0.6 / (n - nms));
  PROG = [0]; for (const x of w) PROG.push(PROG[PROG.length - 1] + x); }
function ageOf(u) { if (u >= 0.999) return TR[TR.length - 1].t + 10; // al final: ya colapsó (o es una enana blanca vieja)
  for (let i = 1; i < PROG.length; i++) if (u <= PROG[i]) { const f = (u - PROG[i - 1]) / (PROG[i] - PROG[i - 1]), a = TR[i - 1].t, b = TR[i].t; return TR[i].ph === 'wd' && TR[i - 1].ph === 'wd' ? a * Math.pow(b / a, f) : a + (b - a) * f; } return TR[TR.length - 1].t * 1.0001; }
const cur = () => P.at(ST.M, ageOf(ST.u), TR);

// ─── Diagrama HR ─────────────────────────────────────────────────────────────
let A = {};
const X = (T) => A.x0 + (A.lt0 - Math.log10(T)) / (A.lt0 - A.lt1) * A.w, Y = (L) => A.y0 + A.h - (Math.log10(L) - A.ll0) / (A.ll1 - A.ll0) * A.h;
function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const wide = innerWidth >= 860, b = $('#stlBar').getBoundingClientRect(), top = (wide ? 60 : 108) * dpr, bot = b.top * dpr - 26 * dpr, aw = wide ? W - 384 * dpr : W;
  A = { x0: 46 * dpr, y0: top, w: aw - 60 * dpr, h: Math.max(120 * dpr, bot - top), lt0: 5.15, lt1: 3.38, ll0: -5, ll1: 6.6 };
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#06070c'; g.fillRect(0, 0, W, H);
  g.font = `${10.5 * dpr}px system-ui, sans-serif`; g.textBaseline = 'middle';
  // franjas por tipo espectral y su color
  const cls = [['O', 125000, 30000], ['B', 30000, 10000], ['A', 10000, 7500], ['F', 7500, 6000], ['G', 6000, 5200], ['K', 5200, 3700], ['M', 3700, 2400]];
  for (const [c, t0, t1] of cls) { const x0 = X(t0), x1 = X(t1), col = P.bbColor(Math.sqrt(t0 * t1)); g.fillStyle = `rgba(${col},.05)`; g.fillRect(x0, A.y0, x1 - x0, A.h); g.fillStyle = `rgba(${col},.8)`; g.textAlign = 'center'; g.fillText(c, (x0 + x1) / 2, A.y0 - 9 * dpr); }
  // ejes
  g.strokeStyle = 'rgba(255,255,255,.1)'; g.lineWidth = 1; g.fillStyle = 'rgba(230,232,240,.6)';
  for (let e = -4; e <= 6; e += 2) { const y = Y(10 ** e); g.beginPath(); g.moveTo(A.x0, y); g.lineTo(A.x0 + A.w, y); g.stroke(); g.textAlign = 'right'; g.fillText(e === 0 ? '1' : '10' + sup(e), A.x0 - 5 * dpr, y); }
  for (const T of [100000, 30000, 10000, 5000, 3000]) { const x = X(T); g.beginPath(); g.moveTo(x, A.y0); g.lineTo(x, A.y0 + A.h); g.stroke(); g.textAlign = 'center'; g.fillText(fmt(T) + ' K', x, A.y0 + A.h + 10 * dpr); }
  g.save(); g.translate(12 * dpr, A.y0 + A.h / 2); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.fillText('Luminosidad (Soles)', 0, 0); g.restore();
  // líneas de radio constante: L = R²(T/5772)⁴
  g.setLineDash([3 * dpr, 4 * dpr]); g.strokeStyle = 'rgba(160,190,255,.18)';
  for (const R of [0.01, 0.1, 1, 10, 100, 1000]) { g.beginPath(); let first = true; for (let lt = A.lt1; lt <= A.lt0; lt += 0.05) { const T = 10 ** lt, L = R * R * (T / 5772) ** 4, y = Y(L); if (y < A.y0 || y > A.y0 + A.h) { first = true; continue; } if (first) g.moveTo(X(T), y); else g.lineTo(X(T), y); first = false; } g.stroke();
    const T = 2900, L = R * R * (T / 5772) ** 4; if (Y(L) > A.y0 + 8 && Y(L) < A.y0 + A.h - 8) { g.fillStyle = 'rgba(160,190,255,.55)'; g.textAlign = 'left'; g.fillText(`${fmt(R, 2)} R☉`, X(T) + 3 * dpr, Y(L) - 7 * dpr); } }
  g.setLineDash([]);
  // estrellas conocidas
  for (const [n, L, T] of P.STARS) { const x = X(T), y = Y(L); g.fillStyle = 'rgba(230,232,240,.5)'; g.beginPath(); g.arc(x, y, 2.2 * dpr, 0, 7); g.fill(); g.textAlign = 'left'; g.fillStyle = 'rgba(230,232,240,.55)'; g.fillText(n, x + 5 * dpr, y); }
  g.save(); g.beginPath(); g.rect(A.x0, A.y0, A.w, A.h); g.clip();
  if (ST.mode === 'estrella') drawTrack(dpr, aw); else drawCluster(dpr);
  g.restore(); if (ST.mode === 'estrella') inset(dpr, aw, cur());
}
const sup = (e) => String(e).replace(/-/g, '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]);
function drawTrack(dpr, aw) {
  const s = cur(), age = s.t; let last = null;
  // camino completo tenue, recorrido brillante
  for (const pass of [0, 1]) { g.lineWidth = (pass ? 2.2 : 1.5) * dpr; g.strokeStyle = pass ? '#f2b35b' : 'rgba(242,179,91,.22)'; g.beginPath(); let first = true;
    const end = pass ? age : TR[TR.length - 1].t; const N = 500;
    for (let k = 0; k <= N; k++) { const u = k / N, t = ageOf(u); if (t > end) break; const q = P.at(ST.M, t, TR); if (!q.alive) break; const x = X(q.T), y = Y(q.L); if (first) g.moveTo(x, y); else g.lineTo(x, y); first = false; last = [x, y]; }
    g.stroke(); }
  if (s.alive) { const x = X(s.T), y = Y(s.L), col = P.bbColor(s.T), r = Math.max(4, Math.min(16, 6 + 2.4 * Math.log10(Math.max(s.R, 0.005)))) * dpr;
    const gl = g.createRadialGradient(x, y, 0, x, y, r * 2.6); gl.addColorStop(0, `rgba(${col},1)`); gl.addColorStop(0.35, `rgba(${col},.6)`); gl.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 2.6, 0, 7); g.fill(); }
  else if (last) { const F = s.fate; g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = `600 ${12 * dpr}px system-ui`; g.fillText(F.kind === 'agujero negro' ? '✦ colapso → agujero negro' : '✦ supernova → estrella de neutrones', last[0], last[1] - 18 * dpr); }
}
// la estrella dibujada, con su tamaño en escala logarítmica
function inset(dpr, aw, s) {
  const R = (innerWidth < 860 ? 28 : 40) * dpr, cx = A.x0 + R + 16 * dpr, cy = A.y0 + A.h - R - 26 * dpr; // abajo a la izquierda: muy caliente y muy tenue, ahí no hay estrellas
  g.fillStyle = 'rgba(12,14,22,.8)'; g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.arc(cx, cy, R + 10 * dpr, 0, 7); g.fill(); g.stroke();
  if (s.alive) { const col = P.bbColor(s.T), r = R * Math.max(0.08, Math.min(1, (Math.log10(Math.max(s.R, 0.005)) + 2.5) / 6));
    const gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r); gr.addColorStop(0, `rgb(${col.map((c) => Math.min(255, c + 40))})`); gr.addColorStop(1, `rgb(${col.map((c) => c * 0.75)})`);
    g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); }
  else { g.fillStyle = '#000'; g.strokeStyle = '#ffb066'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(cx, cy, 8 * dpr, 0, 7); g.fill(); g.stroke(); }
  g.fillStyle = 'rgba(230,232,240,.8)'; g.textAlign = 'center'; g.font = `${10 * dpr}px system-ui`; g.fillText('tamaño (escala log.)', cx, cy + R + 20 * dpr);
}
function drawCluster(dpr) {
  const age = ST.age; let to = null;
  for (let i = 0; i < 90; i++) { const M = 0.5 * Math.pow(120, i / 89), s = P.at(M, age); if (!s.alive) continue; const x = X(s.T), y = Y(s.L); if (s.ph !== 'ms' && to === null) to = M;
    const col = P.bbColor(s.T); g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(x, y, Math.max(2, Math.min(7, 3 + 1.2 * Math.log10(Math.max(s.R, 0.01)))) * dpr, 0, 7); g.fill(); }
  ST.turnoff = to;
}

// ─── Bucle ───────────────────────────────────────────────────────────────────
function loop(now) {
  if (!ST.open) return;
  const dt = Math.min(0.1, (now - (ST.last || now)) / 1000); ST.last = now; if (dt > 0) ST.fps = ST.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(ST.fps);
  if (ST.play) { if (ST.mode === 'estrella') { ST.u = Math.min(1, ST.u + dt * ST.speed / 40); if (ST.u >= 1) { ST.play = false; syncPlay(); } }
    else { ST.age = Math.min(1.4e10, ST.age * Math.pow(10, dt * ST.speed * 0.25)); if (ST.age >= 1.4e10) { ST.play = false; syncPlay(); } } }
  const sl = $('#stlSlider'); if (!sl._drag) sl.value = Math.round(ST.mode === 'estrella' ? ST.u * 1000 : (Math.log10(ST.age) - 6) / (Math.log10(1.4e10) - 6) * 1000);
  $('#stlTimeL').textContent = ST.mode === 'estrella' ? yfmt(cur().t) : yfmt(ST.age);
  if (innerWidth < 860) { const pn = $('#stlPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, b = $('#stlBar'); if (b._b !== bb) { b._b = bb; b.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#stlBar').style.bottom) $('#stlBar').style.bottom = '';
  if ((ST._pt = (ST._pt || 0) + dt) > 0.25) { ST._pt = 0; live(); }
  try { draw(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}
function syncPlay() { $('#stlPlay').textContent = ST.play ? '❚❚' : '▶'; }

// ─── Panel ───────────────────────────────────────────────────────────────────
const row = (k, l, q) => `<div class="row"><span>${l}</span><b data-v="${k}">—</b>${q ? `<button class="q" data-q="${q}">?</button>` : ''}</div>`;
const PRE = [['Enana roja', 0.5], ['El Sol', 1], ['Sirio A', 2.06], ['Estrella B', 5], ['Como Betelgeuse', 18], ['Muy masiva', 45]];
const TXT = { ms: 'Fusiona hidrógeno en helio en el centro. Es la etapa más larga: la presión del gas caliente equilibra a la gravedad. Cuanto más masa, más rápido quema: una estrella diez veces más pesada dura unas mil veces menos.', sub: 'El centro se quedó sin hidrógeno. El núcleo de helio se contrae y se calienta, y el hidrógeno sigue ardiendo en una cáscara alrededor: la estrella empieza a hincharse.', rgb: 'La envoltura se expande cientos de veces y se enfría: se ve roja aunque brilla miles de veces más. El núcleo, cada vez más denso, se calienta hasta encender el helio.', he: 'Fusiona helio en carbono y oxígeno en el centro. En estrellas como el Sol empieza de golpe (destello de helio) y se acomoda en una etapa estable y más corta.', agb: 'Se acabó también el helio central. Arden dos cáscaras (helio e hidrógeno) y la estrella se infla todavía más y pierde masa en vientos fuertes: así se fabrican carbono y otros elementos que después forman planetas y seres vivos.', pn: 'La envoltura se escapa y queda a la vista el núcleo caliente, que ilumina el gas expulsado: una nebulosa planetaria (no tiene nada que ver con planetas; el nombre es histórico).', wd: 'Queda el núcleo desnudo: una enana blanca del tamaño de la Tierra con la masa de medio Sol. Ya no fusiona nada; se enfría muy despacio durante miles de millones de años.', rsg: 'Una supergigante: tan grande que en lugar del Sol llegaría a la órbita de Júpiter. Fusiona elementos cada vez más pesados en capas, como una cebolla, hasta formar hierro en el centro.', wr: 'Pierde su envoltura por vientos tan fuertes que queda a la vista su interior caliente, de más de 50 000 °C: una estrella Wolf-Rayet.', rem: 'El núcleo de hierro no puede fusionar más: colapsa en menos de un segundo.' };
function panel() {
  const tabs = `<div class="tabs sbtabs">${[['estrella', 'Una estrella'], ['cumulo', 'Un cúmulo']].map(([k, n]) => `<button data-m="${k}" class="${ST.mode === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  let h = tabs;
  if (ST.mode === 'estrella') h += `<div class="ctl"><label>Masa al nacer <b id="stlMV"></b></label><input id="stlM" type="range" min="${Math.log10(0.5)}" max="${Math.log10(100)}" step="0.005" value="${Math.log10(ST.M)}"></div>
    <div class="chips" id="stlPre">${PRE.map(([n, m]) => `<button data-p="${m}" class="${Math.abs(m - ST.M) < 1e-6 ? 'on' : ''}">${n}</button>`).join('')}</div>
    <div class="nsNow"><h3 id="stlPh">—</h3><p id="stlTxt"></p></div>
    ${row('age', 'Edad', '')}${row('L', 'Brillo (luminosidad)', 'stL')}${row('T', 'Temperatura de la superficie', 'stT')}${row('R', 'Radio', 'stR')}${row('col', 'Color', '')}${row('ms', 'Vida quemando hidrógeno', 'stMS')}${row('fate', 'Cómo termina', 'stFate')}
    <div class="chips" id="stlGo"></div>`;
  else h += `<p>Todas las estrellas de un cúmulo nacen juntas, con masas distintas. Al pasar el tiempo, las más pesadas dejan la secuencia principal primero: el punto donde la "doblan" dice la edad del cúmulo. Así se fecharon los cúmulos más viejos de la galaxia.</p>
    ${row('cage', 'Edad del cúmulo', '')}${row('to', 'Masa que está dejando la secuencia principal', 'stTO')}${row('dead', 'Ya terminaron su vida (enanas blancas, estrellas de neutrones y agujeros)', '')}
    <div class="chips"><button data-age="1e7">10 millones de años</button><button data-age="1e8">Pléyades (≈100 millones)</button><button data-age="6.25e8">Híades (≈600 millones)</button><button data-age="4.6e9">Edad del Sol</button><button data-age="1.2e10">Cúmulo globular (≈12 000 millones)</button></div>`;
  h += `<h4>Fuentes</h4><ul class="src"><li>Modelos de Ginebra (Schaller et al. 1992) y Hurley, Pols y Tout 2000</li><li>Cummings et al. 2018 (masa de las enanas blancas)</li><li>Trayectorias esquemáticas: números aproximados</li></ul>`;
  const el = $('#stlBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y; live();
}
const set = (k, v) => { const e = document.querySelector(`#stlBody [data-v="${k}"]`); if (e) e.textContent = v; };
function live() {
  if (ST.mode === 'estrella') {
    const s = cur(), mv = $('#stlMV'); if (mv) mv.textContent = fmt(ST.M, ST.M < 10 ? 2 : 0) + ' M☉';
    const ph = s.alive ? s.ph : 'rem', e = $('#stlPh'); if (e && e.dataset.ph !== ph) { e.dataset.ph = ph; e.textContent = P.PH[ph]; $('#stlTxt').textContent = TXT[ph] + (ph === 'rem' ? (s.fate.kind === 'agujero negro' ? (s.fate.direct ? ' Es tan masiva que probablemente se hunde directo en un agujero negro, con poca o ninguna explosión.' : ' Explota como supernova, pero cae tanto material de vuelta que el resto se vuelve un agujero negro.') : ' Explota como supernova y el centro queda como una estrella de neutrones de unos 20 km.') : '');
      const go = $('#stlGo'); go.innerHTML = ph === 'ms' && ST.M >= 0.9 && ST.M <= 1.1 ? '<button data-ana="sol">Ver el Sol por dentro</button>' : ph === 'ms' && ST.M < 0.7 ? '<button data-ana="enana_roja">Ver una enana roja por dentro</button>' : ph === 'rgb' || ph === 'agb' ? '<button data-ana="gigante_roja">Ver una gigante roja por dentro</button>' : ph === 'rsg' ? '<button data-ana="supergigante">Ver una supergigante por dentro</button>' : ph === 'wd' ? '<button data-ana="enana_blanca">Ver una enana blanca por dentro</button>' : ph === 'rem' ? (s.fate.kind === 'agujero negro' ? '<button data-sec="bh">Ir al agujero negro</button>' : '<button data-sec="ns">Ir a estrellas de neutrones</button>') : ''; }
    set('age', yfmt(s.t)); set('L', s.alive ? lfmt(s.L) + ' Soles' : '—'); set('T', s.alive ? fmt(s.T) + ' K (' + fmt(s.T - 273) + ' °C)' : '—');
    set('R', s.alive ? (s.R < 0.05 ? fmt(s.R * 696000) + ' km' : fmt(s.R, s.R < 10 ? 2 : 0) + ' veces el Sol') : '—'); set('col', s.alive ? colorName(s.T) : '—');
    set('ms', yfmt(P.tMS(ST.M))); const F = P.fate(ST.M); set('fate', F.kind + ' de ' + fmt(F.m, 2) + ' M☉');
  } else { set('cage', yfmt(ST.age)); set('to', ST.turnoff ? fmt(ST.turnoff, 2) + ' M☉' : 'ninguna todavía'); let d = 0, mmin = 0; for (let i = 89; i >= 0; i--) { const M = 0.5 * Math.pow(120, i / 89), q = P.at(M, ST.age); if (!q.alive || q.ph === 'wd' || q.ph === 'pn') { d++; mmin = M; } } set('dead', d ? d + ' de 90: todas las que nacieron con más de ' + fmt(mmin, 2) + ' M☉' : 'ninguna'); }
}
function colorName(T) { return T > 25000 ? 'azul' : T > 10000 ? 'blanco azulado' : T > 7500 ? 'blanco' : T > 6000 ? 'blanco amarillento' : T > 5200 ? 'amarillo' : T > 3700 ? 'naranja' : 'rojo'; }

// ─── Eventos ─────────────────────────────────────────────────────────────────
$('#stlBody').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.m) { ST.mode = b.dataset.m; ST.play = false; syncPlay(); panel(); return; }
  if (b.dataset.p) { ST.M = +b.dataset.p; rebuild(); ST.u = 0; ST.play = true; syncPlay(); panel(); return; }
  if (b.dataset.age) { ST.age = +b.dataset.age; ST.play = false; syncPlay(); live(); return; }
  if (b.dataset.ana) { const id = b.dataset.ana; window.RAO.go('ana'); const U = window.ANATOMY_UI; U._setBody(U._bodies.findIndex((x) => x.id === id)); return; }
  if (b.dataset.sec) { window.RAO.go(b.dataset.sec); } });
$('#stlBody').addEventListener('input', (e) => { if (e.target.id !== 'stlM') return; const u = ST.u; ST.M = Math.pow(10, +e.target.value); rebuild(); ST.u = u; for (const b of document.querySelectorAll('#stlPre button')) b.classList.remove('on'); live(); });
$('#stlPlay').addEventListener('click', () => { if (!ST.play) { if (ST.mode === 'estrella' && ST.u >= 1) ST.u = 0; if (ST.mode === 'cumulo' && ST.age >= 1.4e10) ST.age = 1e6; } ST.play = !ST.play; syncPlay(); });
$('#stlSlider').addEventListener('input', (e) => { const f = +e.target.value / 1000; e.target._drag = true; ST.play = false; syncPlay(); if (ST.mode === 'estrella') ST.u = f; else ST.age = Math.pow(10, 6 + f * (Math.log10(1.4e10) - 6)); live(); });
$('#stlSlider').addEventListener('change', (e) => { e.target._drag = false; });
$('#stlSpeed').addEventListener('change', (e) => { ST.speed = +e.target.value; });
$('#stlGrip').addEventListener('click', () => $('#stlPanel').classList.toggle('closed'));

function open() { if (!TR) rebuild(); ST.open = true; window.STL_OPEN = true; $('#stl').hidden = false; if (innerWidth < 860) $('#stlPanel').classList.add('closed'); panel(); syncPlay(); ST.last = 0; requestAnimationFrame(loop); }
function close() { ST.open = false; window.STL_OPEN = false; $('#stl').hidden = true; if (window.__sim) window.__sim.markDirty(); }
Object.assign(window.EXPL || {}, {
  stL: ['Luminosidad', 'Toda la energía que emite por segundo, comparada con la del Sol (3,8 × 10²⁶ W). En una estrella de la secuencia principal crece muy rápido con la masa: el doble de masa da unas diez veces más brillo.'],
  stT: ['Temperatura de la superficie', 'Define el color: las frías (3000 K) se ven rojas, las calientes (más de 10 000 K) blanco azuladas. En el diagrama va al revés de lo habitual: las calientes a la izquierda, por tradición.'],
  stR: ['Radio', 'Sale del brillo y la temperatura con la ley de Stefan-Boltzmann: L = 4πR²σT⁴. A igual temperatura, más brillo significa más superficie. Las líneas punteadas del diagrama marcan radios constantes.'],
  stMS: ['Vida en la secuencia principal', 'Cuánto tarda en gastar el hidrógeno del centro. Tiene más combustible si es más pesada, pero lo quema muchísimo más rápido: el Sol dura unos 10 000 millones de años; una de 25 masas solares, 6,5 millones.'],
  stFate: ['Cómo termina', 'Depende casi solo de la masa al nacer: hasta unas 8 masas solares termina como enana blanca; más, explota como supernova y deja una estrella de neutrones o, si es muy grande, un agujero negro. Los límites exactos dependen de la composición y del giro.'],
  stTO: ['Punto de desvío', 'La masa de las estrellas que justo ahora terminan su secuencia principal. Como la vida depende de la masa, ese punto es un reloj: así se miden las edades de los cúmulos.'],
});
window.STL_UI = { set: (o) => { const m = o.M !== undefined && o.M !== ST.M; Object.assign(ST, o); if (m || !TR) rebuild(); if (o.u !== undefined) ST.u = o.u; if (ST.open) { panel(); syncPlay(); } }, open, close, metrics: () => { const s = cur(); return ST.mode === 'estrella' ? [['Masa', fmt(ST.M, 2) + ' M☉'], ['Etapa', s.alive ? P.PH[s.ph] : 'Resto'], ['Edad', yfmt(s.t)], ['Cuadros/s', Math.round(ST.fps)]] : [['Cúmulo', yfmt(ST.age)], ['Cuadros/s', Math.round(ST.fps)]]; }, _ST: ST, _rebuild: rebuild };
})();
