// Sección "Viaje al centro de la Tierra": bajar capa por capa con los datos de PREM,
// ver cómo viajan las ondas de un sismo (y por qué sabemos que el núcleo externo es líquido)
// y caer por un túnel que atraviesa el planeta.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const P = window.GeoPhys, RE = P.RE;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const mmss = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ' min ' + String(s % 60).padStart(2, '0') + ' s'; };
const GEO = { open: false, mode: 'bajar', depth: 0, play: false, speed: 1, zoom: true, tab: 'ahora', chart: 'rho', fps: 60, last: 0,
  qT: 0, waves: { P: true, S: true }, rays: null, tun: { t: 0, x: RE * 1e3, v: 0, done: false }, tunHalf: P.tunnel().half };
const cv = $('#geoC'), g = cv.getContext('2d');

// ─── Textos de cada capa ───────────────────────────────────────────────────
const INFO = [
  ['Océano', 'Agua salada. Las ondas S no la cruzan porque un líquido no resiste que lo deformen de costado.'],
  ['Corteza', 'Roca liviana (granito en los continentes, basalto bajo los océanos). Tiene de 5 a 70 km: en proporción es más fina que la cáscara de una manzana. El pozo más profundo que se hizo, el de Kola (Rusia), llegó a 12,3 km.'],
  ['Manto superior', 'Roca sólida (peridotita, rica en olivino) muy caliente que igual fluye unos centímetros por año, como un glaciar. Ese movimiento lento arrastra las placas tectónicas. Desde los ~70-100 km la roca está cerca de fundirse y es más blanda: la astenosfera.'],
  ['Zona de transición', 'Entre 410 y 660 km la presión reordena los átomos del olivino en estructuras más compactas. Esos cambios de fase hacen saltar la densidad y la velocidad de las ondas: por eso aparecen como escalones en los gráficos.'],
  ['Manto inferior', 'La capa más grande de la Tierra: casi la mitad de su volumen. Roca (bridgmanita) sólida a más de 2000 °C, porque la presión no la deja fundirse.'],
  ['Capa D″', 'Los últimos ~200 km del manto, justo encima del núcleo. Es irregular: tiene manchas donde las ondas se frenan mucho, quizás roca parcialmente fundida, y de ahí podrían nacer las plumas que alimentan volcanes como Hawái.'],
  ['Núcleo externo', 'Hierro y níquel líquidos, con algo de elementos livianos. Este metal fundido se mueve y genera el campo magnético de la Tierra (la geodinamo). Lo sabemos líquido porque las ondas S no lo atraviesan.'],
  ['Núcleo interno', 'Una bola de hierro sólido del tamaño de 70 % de la Luna, tan caliente como la superficie del Sol. Es sólido a pesar del calor porque la presión, 3,3 a 3,6 millones de atmósferas, sube la temperatura a la que el hierro se funde. Crece despacio a medida que el núcleo se enfría.'],
];
const info = (name) => { for (const [k, t] of INFO) if (name.startsWith(k)) return [k, t]; return [name, '']; };
// color de cada capa (aproximado al calor y al material, solo para distinguirlas)
const COLS = [[1221.5, '#fff1b8', '#ffd36a'], [3480, '#ffb347', '#e86a1c'], [3630, '#a8341e', '#8a2a1a'], [5701, '#b6441f', '#8f3418'], [5971, '#c2582a', '#a8471f'], [6346.6, '#a86a3a', '#c4783c'], [6368, '#7b6a5a', '#9a8670'], [6371, '#2a5f9a', '#2a5f9a']];

// ─── Dibujo ─────────────────────────────────────────────────────────────────
let V = { cx: 0, cy: 0, k: 1, fx: 0, fy: 0 };
const toS = (x, y) => [V.cx + (x - V.fx) * V.k, V.cy - (y - V.fy) * V.k]; // y hacia arriba, km
function layout(W, H, dpr) {
  const wide = innerWidth >= 860, aw = wide ? W - 384 * dpr : W; let ah = H, top = 0;
  { const b = $('#geoBar').getBoundingClientRect(); top = (wide ? 50 : 100) * dpr; ah = Math.max(160 * dpr, b.top * dpr - top - 8 * dpr); } // el hueco entre la barra de arriba y la de abajo
  V.cx = aw / 2; V.cy = top + ah / 2; const R = Math.min(aw, ah) * 0.45; V.k0 = R / RE;
  if (GEO.mode === 'bajar' && GEO.zoom) { const span = Math.max(120, GEO.depth * 1.15 + 120); const z = Math.min(60, Math.max(1, RE / span)); V.k = V.k0 * z;
    V.fx = 0; V.fy = z > 1.05 ? RE - GEO.depth : 0; V.fy = V.fy * Math.min(1, (z - 1) / 2); }
  else { V.k = V.k0; V.fx = 0; V.fy = 0; }
}
function disc(r, a, b) { const [x, y] = toS(0, 0), R = r * V.k; if (R < 0.5) return; const gr = g.createRadialGradient(x, y, 0, x, y, R); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); }
function circle(r, col, w, dash) { const [x, y] = toS(0, 0); g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath(); g.arc(x, y, r * V.k, 0, 7); g.stroke(); g.setLineDash([]); }
function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2) * (window.RAOQ ? window.RAOQ.scale() : 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  layout(W, H, dpr); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#07080c'; g.fillRect(0, 0, W, H);
  for (let i = COLS.length - 1; i >= 0; i--) disc(COLS[i][0], COLS[i][1], COLS[i][2]);
  for (const r of [1221.5, 3480, 3630, 5701, 5971, 6151, 6346.6]) circle(r, 'rgba(0,0,0,.35)', 1);
  g.font = `${12 * dpr}px system-ui, sans-serif`; g.textBaseline = 'middle';
  if (GEO.mode === 'bajar') drawDescent(dpr, W, H); else if (GEO.mode === 'sismo') drawQuake(dpr); else drawTunnel(dpr);
}
function label(t, x, y, col, dpr, align) { g.textAlign = align || 'left'; g.fillStyle = 'rgba(0,0,0,.55)'; const w = g.measureText(t).width; const ox = align === 'right' ? -w - 4 : align === 'center' ? -w / 2 - 4 : -4; g.fillRect(x + ox, y - 9 * dpr, w + 8, 18 * dpr); g.fillStyle = col; g.fillText(t, x, y); g.textAlign = 'left'; }
function drawDescent(dpr, W, H) {
  const yM = RE - GEO.depth, [mx, my] = toS(0, yM), [sx, sy] = toS(0, RE);
  g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5 * dpr; g.setLineDash([5 * dpr, 4 * dpr]); g.beginPath(); g.moveTo(sx, sy); g.lineTo(mx, my); g.stroke(); g.setLineDash([]);
  if (GEO.zoom && V.k / V.k0 > 8) { const [kx, ky] = toS(0, RE - 12.262); g.fillStyle = '#9fd0ff'; g.fillRect(kx - 3 * dpr, Math.min(sy, ky), 6 * dpr, Math.abs(ky - sy)); label('Pozo de Kola, 12,3 km: lo más hondo que se excavó', kx - 10 * dpr, ky + 16 * dpr, '#9fd0ff', dpr, 'right'); }
  const gl = g.createRadialGradient(mx, my, 0, mx, my, 16 * dpr); gl.addColorStop(0, 'rgba(255,255,255,.95)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(mx, my, 16 * dpr, 0, 7); g.fill();
  g.fillStyle = '#f2b35b'; g.beginPath(); g.arc(mx, my, 5 * dpr, 0, 7); g.fill();
  const s = P.sample(GEO.depth); label(`${fmt(GEO.depth)} km · ${info(s.name)[0]}`, mx + 14 * dpr, my, '#ffe2b0', dpr);
  if (!GEO.zoom || V.k / V.k0 < 1.5) { // nombres de las capas
    const names = [[6371 - 20, 'Corteza'], [6371 - 300, 'Manto superior'], [6371 - 1800, 'Manto inferior'], [3480 - 1100, 'Núcleo externo (líquido)'], [500, 'Núcleo interno']];
    for (const [r, t] of names) { const [x, y] = pol(r, 0.5); label(t, x, y, 'rgba(255,255,255,.9)', dpr); }
  }
}
function ensureRays() {
  if (GEO.rays) return; const R = { P: [], S: [] };
  for (const w of ['P', 'S']) for (let k = 1; k <= 50; k++) { const a = P.ray(k / 50 * Math.PI / 2 * 0.998, w, 14); R[w].push(a); }
  GEO.rays = R; const F = { P: [], S: [] }; for (const w of ['P', 'S']) for (let k = 1; k <= 240; k++) F[w].push(P.ray(k / 240 * Math.PI / 2 * 0.999, w, 8)); GEO.qMax = Math.max(...R.P.map((a) => a.pts[a.pts.length - 1][2]), ...R.S.map((a) => a.pts[a.pts.length - 1][2]));
  // sombra: hasta dónde llega directa la P por el manto y desde dónde vuelve a llegar por el núcleo
  const dir = F.P.filter((a) => a.end && a.minR > 3480).map((a) => a.end), core = F.P.filter((a) => a.end && a.minR <= 3480 && a.minR > 1230).map((a) => a.end);
  GEO.shadow = [Math.max(...dir), Math.min(...core)]; GEO.sMax = Math.max(...F.S.filter((a) => a.end).map((a) => a.end));
}
const pol = (r, th) => toS(r * Math.sin(th), r * Math.cos(th));
function drawQuake(dpr) {
  ensureRays(); const t = GEO.qT;
  // zonas de sombra sobre la superficie
  const arc = (a0, a1, col, w) => { for (const sg of [1, -1]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); for (let k = 0; k <= 40; k++) { const th = sg * (a0 + (a1 - a0) * k / 40), [x, y] = pol(RE + 90, th); if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); } };
  if (GEO.waves.S) arc(GEO.sMax, Math.PI, 'rgba(110,170,255,.55)', 5 * dpr);
  if (GEO.waves.P) arc(GEO.shadow[0], GEO.shadow[1], 'rgba(255,120,80,.85)', 8 * dpr);
  for (const w of ['S', 'P']) { if (!GEO.waves[w]) continue; const col = w === 'P' ? [255, 170, 90] : [120, 180, 255];
    for (const a of GEO.rays[w]) for (const sg of [1, -1]) {
      g.lineWidth = 1.2 * dpr; g.strokeStyle = `rgba(${col},.16)`; g.beginPath(); a.pts.forEach((q, i) => { const [x, y] = pol(q[0], sg * q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
      g.strokeStyle = `rgba(${col},.85)`; g.beginPath(); let head = null;
      for (let i = 0; i < a.pts.length; i++) { const q = a.pts[i]; if (q[2] > t) { if (i) { const p0 = a.pts[i - 1], f = (t - p0[2]) / (q[2] - p0[2]); head = pol(p0[0] + (q[0] - p0[0]) * f, sg * (p0[1] + (q[1] - p0[1]) * f)); g.lineTo(head[0], head[1]); } break; }
        const [x, y] = pol(q[0], sg * q[1]); if (i) g.lineTo(x, y); else g.moveTo(x, y); }
      g.stroke(); if (head) { g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(head[0], head[1], 2.2 * dpr, 0, 7); g.fill(); }
      else if (a.end === null && a.stop && t >= a.pts[a.pts.length - 1][2]) { const q = a.pts[a.pts.length - 1], [x, y] = pol(q[0], sg * q[1]); g.fillStyle = `rgba(${col},.9)`; g.beginPath(); g.arc(x, y, 2.5 * dpr, 0, 7); g.fill(); }
    } }
  const [ex, ey] = pol(RE, 0); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex, ey, 6 * dpr, 0, 7); g.fill(); label('Sismo', ex, ey - 18 * dpr, '#fff', dpr, 'center');
  if (GEO.waves.P) { const m = (GEO.shadow[0] + GEO.shadow[1]) / 2, [x, y] = pol(RE * 0.62, -m); label(`Sombra de la onda P: ${fmt(GEO.shadow[0] * 180 / Math.PI)}° a ${fmt(GEO.shadow[1] * 180 / Math.PI)}°`, x, y, '#ff9a7a', dpr, 'center'); }
  if (GEO.waves.S) { const [x, y] = pol(RE + 500, Math.PI); label(`Las ondas S no llegan más allá de ${fmt(GEO.sMax * 180 / Math.PI)}°`, x, y + 6 * dpr, '#9cc4ff', dpr, 'center'); }
}
function drawTunnel(dpr) {
  const [ax, ay] = toS(0, RE), [bx, by] = toS(0, -RE); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 8 * dpr; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1 * dpr; g.stroke();
  const [x, y] = toS(0, GEO.tun.x / 1e3); g.fillStyle = '#f2b35b'; g.beginPath(); g.arc(x, y, 7 * dpr, 0, 7); g.fill();
  label(`${fmt(Math.abs(GEO.tun.v) / 1000, 2)} km/s`, x + 14 * dpr, y, '#ffe2b0', dpr);
  // fantasma: una Tierra de densidad pareja (oscilador armónico)
  const w = Math.sqrt(P.G * P.mass(RE) / (RE * 1e3) ** 3), xs = RE * Math.cos(w * GEO.tun.t), [gx, gy] = toS(0, xs);
  g.strokeStyle = 'rgba(160,200,255,.9)'; g.lineWidth = 2 * dpr; g.beginPath(); g.arc(gx, gy, 7 * dpr, 0, 7); g.stroke();
  label('Tierra de densidad pareja', gx - 14 * dpr, gy, '#a9c8ff', dpr, 'right');
}

// ─── Simulación ─────────────────────────────────────────────────────────────
function tunStep(dt) { const T = GEO.tun; let h = 0.25, left = dt;
  while (left > 0) { const s = Math.min(h, left), a = -Math.sign(T.x) * P.grav(Math.abs(T.x) / 1e3); T.v += a * s; T.x += T.v * s; T.t += s; left -= s; }
  if (T.t >= 2 * GEO.tunHalf) { T.t = 2 * GEO.tunHalf; T.x = -RE * 1e3; T.v = 0; GEO.play = false; syncPlay(); toast('Llegaste a la antípoda en ' + mmss(2 * GEO.tunHalf) + ', quieto: si nadie te agarra, volvés a caer.'); } }
function tunSet(t) { const T = GEO.tun; T.t = 0; T.x = RE * 1e3 - 1; T.v = 0; tunStep(Math.min(t, 2 * GEO.tunHalf)); }
function loop(now) {
  if (!GEO.open) return;
  const dt = Math.min(0.1, (now - (GEO.last || now)) / 1000); GEO.last = now; if (dt > 0) GEO.fps = GEO.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(GEO.fps);
  if (GEO.play) {
    if (GEO.mode === 'bajar') { GEO.depth = Math.min(RE, GEO.depth + dt * GEO.speed * RE / 60 * Math.max(0.04, Math.min(1, (GEO.depth + 30) / 900))); if (GEO.depth >= RE) { GEO.play = false; syncPlay(); toast('Llegaste al centro: 364 GPa, unos 6000 °C, y no pesás nada.'); } }
    else if (GEO.mode === 'sismo') { ensureRays(); GEO.qT += dt * GEO.speed * 60; if (GEO.qT >= GEO.qMax) { GEO.qT = GEO.qMax; GEO.play = false; syncPlay(); } }
    else tunStep(dt * GEO.speed * 60);
  }
  bar();
  if (innerWidth < 860) { const pn = $('#geoPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8, b = $('#geoBar'); if (b._b !== bb) { b._b = bb; b.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#geoBar').style.bottom) $('#geoBar').style.bottom = '';
  if ((GEO._pt = (GEO._pt || 0) + dt) > 0.25) { GEO._pt = 0; live(); }
  try { draw(); } catch (e) { console.error(e); }
  requestAnimationFrame(loop);
}

// ─── Barra inferior ─────────────────────────────────────────────────────────
function bar() { const s = $('#geoSlider'), L = $('#geoTimeL');
  if (GEO.mode === 'bajar') { if (!s._drag) s.value = Math.round(GEO.depth / RE * 1000); L.textContent = fmt(GEO.depth) + ' km'; }
  else if (GEO.mode === 'sismo') { ensureRays(); if (!s._drag) s.value = Math.round(GEO.qT / GEO.qMax * 1000); L.textContent = mmss(GEO.qT); }
  else { if (!s._drag) s.value = Math.round(GEO.tun.t / (2 * GEO.tunHalf) * 1000); L.textContent = mmss(GEO.tun.t); } }
function syncPlay() { $('#geoPlay').textContent = GEO.play ? '❚❚' : '▶'; }

// ─── Panel ──────────────────────────────────────────────────────────────────
const row = (k, l, q) => `<div class="row"><span>${l}</span><b data-v="${k}">—</b>${q ? `<button class="q" data-q="${q}">?</button>` : ''}</div>`;
const CH = { rho: ['Densidad', 'g/cm³', (s) => s.rho], P: ['Presión', 'GPa', (s) => s.P / 1e9], T: ['Temperatura', '°C', (s) => s.T - 273], g: ['Gravedad', 'm/s²', (s) => s.g], v: ['Ondas', 'km/s', (s) => s.vp] };
function panel() {
  let h = '';
  if (GEO.mode === 'bajar') {
    h += `<div class="tabs sbtabs">${[['ahora', 'Acá'], ['capas', 'Capas']].map(([k, n]) => `<button data-tab="${k}" class="${GEO.tab === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    if (GEO.tab === 'ahora') h += `<div class="nsNow"><h3 id="geoLayer">—</h3><p id="geoTxt"></p></div>
      ${row('d', 'Profundidad', '')}${row('rho', 'Densidad', 'geoRho')}${row('P', 'Presión', 'geoP')}${row('T', 'Temperatura', 'geoT')}${row('g', 'Gravedad', 'geoG')}${row('w', 'Tu peso (si pesás 70 kg)', 'geoPeso')}${row('vp', 'Onda P', 'geoVp')}${row('vs', 'Onda S', 'geoVs')}${row('st', 'Estado', 'geoState')}${row('m', 'Masa de la Tierra que queda debajo', 'geoM')}
      <h4>Cómo cambia con la profundidad</h4><div class="chips" id="geoCh">${Object.keys(CH).map((k) => `<button data-ch="${k}" class="${GEO.chart === k ? 'on' : ''}">${CH[k][0]}</button>`).join('')}</div>
      <canvas id="geoChart"></canvas><p class="note" id="geoChNote"></p>
      <div class="chips"><button data-a="zoom" class="${GEO.zoom ? 'on' : ''}">Seguir con la lupa</button></div>`;
    else h += `<p class="note">Tocá una capa para ir a ella.</p>` + [['Corteza', 0], ['Manto superior', 40], ['Zona de transición', 410], ['Manto inferior', 670], ['Capa D″', 2741], ['Núcleo externo', 2891], ['Núcleo interno', 5150]].map(([n, d]) => `<div class="row"><span><b>${n}</b><br><small>desde ${fmt(d)} km</small></span><button data-go="${d}">Ir</button></div><p class="note">${info(n)[1]}</p>`).join('');
  } else if (GEO.mode === 'sismo') {
    h += `<p>Un sismo sacude toda la Tierra. Sus ondas viajan por adentro y se doblan al cambiar de velocidad, como la luz al entrar al agua. <b>Mirando dónde llegan y dónde no</b>, los sismólogos dibujaron el interior sin poder ir.</p>
      <div class="chips"><button data-w="P" class="${GEO.waves.P ? 'on' : ''}">Ondas P (empujan)</button><button data-w="S" class="${GEO.waves.S ? 'on' : ''}">Ondas S (sacuden de costado)</button></div>
      ${row('qt', 'Tiempo desde el sismo', '')}${row('qp', 'Onda P más lejana llegando', 'geoQ')}
      <h4>Qué se descubrió así</h4>
      <p><b>1906, el núcleo:</b> Oldham ve que las ondas que pasan por el centro llegan tarde: ahí adentro hay algo más lento.</p>
      <p><b>1914, su tamaño:</b> Gutenberg mide la <b>zona de sombra</b> de las ondas P (en rojo): a unos 104° a 140° del sismo casi no llegan, porque al entrar al núcleo se doblan hacia adentro. Con eso ubica su borde a unos 2900 km de profundidad. En el dibujo la sombra empieza antes (≈${GEO.shadow ? fmt(GEO.shadow[0] * 180 / Math.PI) : 97}°) porque no están las ondas que se doblan rodeando el borde del núcleo (difracción).</p>
      <p><b>1926, es líquido:</b> Jeffreys muestra que las ondas S (azules) no lo cruzan nunca. Un líquido no resiste que lo deformen de costado, así que no puede llevar esa sacudida.</p>
      <p><b>1936, el núcleo interno:</b> Inge Lehmann nota ondas P débiles dentro de la zona de sombra. Las explica con un núcleo interno sólido y más rápido que las desvía.</p>
      <p class="note">Simplificado: se dibujan solo las ondas que atraviesan cada capa; las reflexiones, las conversiones P↔S y las que rozan el núcleo (que se meten un poco en la sombra) no están.</p>`;
  } else {
    h += `<p>Un túnel recto que pasa por el centro, sin aire ni rozamiento. Te soltás en la superficie y caés.</p>
      ${row('tt', 'Tiempo', '')}${row('tv', 'Velocidad', '')}${row('td', 'Distancia al centro', '')}${row('tg', 'Gravedad ahí', 'geoG')}
      <h4>Resultado</h4>${row('tx', 'Hasta la antípoda', 'geoTunel')}${row('tu', 'Si la Tierra fuera pareja', 'geoTunel')}${row('tm', 'Velocidad máxima (en el centro)', '')}
      <p>Al bajar, la gravedad primero <b>sube</b>: el núcleo, muy denso, sigue debajo tuyo mientras dejás atrás roca liviana. Recién en el núcleo empieza a caer, hasta cero en el centro. Por eso el viaje real es más corto que con una Tierra pareja.</p>
      <p class="note">Un túnel recto entre dos ciudades cualesquiera, sin pasar por el centro, tarda casi lo mismo si la Tierra fuera pareja: unos 42 minutos sin importar la distancia.</p>`;
  }
  h += `<h4>Fuentes</h4><ul class="src"><li>Dziewonski y Anderson (1981), modelo PREM</li><li>Temperatura: perfil aproximado; en el borde del núcleo interno, 6230 ± 500 K (Anzellini et al. 2013)</li></ul>`;
  const el = $('#geoBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y;
  for (const b of document.querySelectorAll('#geoTop [data-m]')) b.classList.toggle('on', b.dataset.m === GEO.mode);
  live();
}
const set = (k, v) => { const e = document.querySelector(`#geoBody [data-v="${k}"]`); if (e) e.textContent = v; };
function live() {
  if (GEO.mode === 'bajar') {
    const s = P.sample(GEO.depth), [n, t] = info(s.name), L = $('#geoLayer'); if (!L) return;
    if (L.textContent !== n) { L.textContent = n; $('#geoTxt').textContent = t; }
    set('d', fmt(GEO.depth) + ' km'); set('rho', fmt(s.rho, 2) + ' g/cm³'); set('P', s.P < 1e9 ? fmt(s.P / 101325) + ' atm' : fmt(s.P / 1e9, 1) + ' GPa (' + fmt(s.P / 101325 / 1e6, 2) + ' millones de atm)');
    set('T', fmt(s.T - 273) + ' °C'); set('g', fmt(s.g, 2) + ' m/s²'); set('w', fmt(70 * s.g / 9.81, 1) + ' kg'); set('vp', fmt(s.vp, 2) + ' km/s'); set('vs', s.vs > 0 ? fmt(s.vs, 2) + ' km/s' : 'no pasa');
    set('st', s.state); set('m', fmt(s.M / P.mass(RE) * 100, 1) + ' %'); chart(s);
  } else if (GEO.mode === 'sismo') { ensureRays(); set('qt', mmss(GEO.qT)); let far = 0; for (const a of GEO.rays.P) if (a.end && a.t <= GEO.qT) far = Math.max(far, a.end); set('qp', GEO.qT > 0 ? fmt(far * 180 / Math.PI) + '° (' + fmt(far * RE) + ' km por la superficie)' : '—'); }
  else { const T = GEO.tun, w = Math.sqrt(P.G * P.mass(RE) / (RE * 1e3) ** 3); set('tt', mmss(T.t)); set('tv', fmt(Math.abs(T.v) / 1000, 2) + ' km/s (' + fmt(Math.abs(T.v) * 3.6) + ' km/h)'); set('td', fmt(Math.abs(T.x) / 1000) + ' km'); set('tg', fmt(P.grav(Math.abs(T.x) / 1000), 2) + ' m/s²');
    set('tx', mmss(2 * GEO.tunHalf)); set('tu', mmss(Math.PI / w)); set('tm', fmt(P.tunnel().vmax / 1000, 2) + ' km/s'); }
}
function chart(s) {
  const c = $('#geoChart'); if (!c) return; const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * dpr), H = Math.round(140 * dpr); if (!W) return;
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; } const x = c.getContext('2d'), [name, unit, f] = CH[GEO.chart];
  if (!chart.cache || chart.cache.k !== GEO.chart) { const pts = []; for (let d = 0; d <= RE; d += 10) { const q = P.sample(Math.min(d, RE)); pts.push([d, f(q), GEO.chart === 'v' ? q.vs : null]); } chart.cache = { k: GEO.chart, pts, max: Math.max(...pts.map((p) => p[1])) * 1.08 }; }
  const { pts, max } = chart.cache, px = (d) => 6 * dpr + (W - 12 * dpr) * d / RE, py = (v) => H - 16 * dpr - (H - 26 * dpr) * v / max;
  x.clearRect(0, 0, W, H); x.fillStyle = 'rgba(255,255,255,.04)'; x.fillRect(0, 0, W, H);
  for (const [d0, d1, col] of [[2891, 5150, 'rgba(255,160,60,.12)'], [5150, RE, 'rgba(255,230,150,.12)']]) { x.fillStyle = col; x.fillRect(px(d0), 0, px(d1) - px(d0), H); }
  const line = (k, col) => { x.strokeStyle = col; x.lineWidth = 2 * dpr; x.beginPath(); let on = false; for (const p of pts) { const v = p[k]; if (v === null || (k === 2 && v <= 0)) { on = false; continue; } const X = px(p[0]), Y = py(v); if (on) x.lineTo(X, Y); else x.moveTo(X, Y); on = true; } x.stroke(); };
  line(1, '#f2b35b'); if (GEO.chart === 'v') line(2, '#7fb0ff');
  x.strokeStyle = '#fff'; x.lineWidth = 1 * dpr; x.beginPath(); x.moveTo(px(GEO.depth), 0); x.lineTo(px(GEO.depth), H); x.stroke();
  x.fillStyle = 'rgba(230,232,240,.8)'; x.font = `${10 * dpr}px system-ui`; x.textBaseline = 'alphabetic'; x.fillText('0 km', px(0), H - 3 * dpr); x.textAlign = 'right'; x.fillText('centro', px(RE), H - 3 * dpr); x.fillText(`${name} (${unit}) · máx ${fmt(max / 1.08, 1)}`, W - 6 * dpr, 12 * dpr); x.textAlign = 'center'; x.fillText('núcleo ext.', (px(2891) + px(5150)) / 2, H - 3 * dpr); x.textAlign = 'left';
  const n = $('#geoChNote'); if (n) n.textContent = { rho: 'Salta en cada cambio de material: la roca del manto pesa la mitad que el hierro del núcleo.', P: 'Sube sin parar: cada kilómetro suma el peso de todo lo que tenés encima.', T: 'Aproximada: nadie la midió. Los saltos grandes están en los bordes, donde el calor tiene que cruzar capas que no se mezclan.', g: 'Sube hasta el borde del núcleo y después cae hasta cero en el centro.', v: 'Naranja: ondas P. Azul: ondas S, que desaparecen en el núcleo externo líquido.' }[GEO.chart];
}

// ─── Eventos ────────────────────────────────────────────────────────────────
function setMode(m) { GEO.mode = m; GEO.play = false; syncPlay(); if (m === 'sismo') { ensureRays(); if (GEO.qT >= GEO.qMax) GEO.qT = 0; } panel(); }
$('#geoTop').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) setMode(b.dataset.m); });
$('#geoBody').addEventListener('click', (e) => { const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.tab) { GEO.tab = t.dataset.tab; panel(); return; }
  if (t.dataset.ch) { GEO.chart = t.dataset.ch; for (const b of document.querySelectorAll('#geoCh button')) b.classList.toggle('on', b === t); live(); return; }
  if (t.dataset.go !== undefined) { GEO.depth = +t.dataset.go + (+t.dataset.go ? 5 : 0); GEO.play = false; syncPlay(); GEO.tab = 'ahora'; panel(); return; }
  if (t.dataset.w) { GEO.waves[t.dataset.w] = !GEO.waves[t.dataset.w]; t.classList.toggle('on', GEO.waves[t.dataset.w]); return; }
  if (t.dataset.a === 'zoom') { GEO.zoom = !GEO.zoom; t.classList.toggle('on', GEO.zoom); } });
$('#geoPlay').addEventListener('click', () => {
  if (!GEO.play) { if (GEO.mode === 'bajar' && GEO.depth >= RE) GEO.depth = 0; if (GEO.mode === 'sismo' && GEO.qT >= (GEO.qMax || 1)) GEO.qT = 0; if (GEO.mode === 'tunel' && GEO.tun.t >= 2 * GEO.tunHalf) tunSet(0); }
  GEO.play = !GEO.play; syncPlay(); });
$('#geoSlider').addEventListener('input', (e) => { const f = +e.target.value / 1000; e.target._drag = true; GEO.play = false; syncPlay();
  if (GEO.mode === 'bajar') GEO.depth = f * RE; else if (GEO.mode === 'sismo') { ensureRays(); GEO.qT = f * GEO.qMax; } else tunSet(f * 2 * GEO.tunHalf); live(); });
$('#geoSlider').addEventListener('change', (e) => { e.target._drag = false; });
$('#geoSpeed').addEventListener('change', (e) => { GEO.speed = +e.target.value; });
$('#geoGrip').addEventListener('click', () => $('#geoPanel').classList.toggle('closed'));
let tT = 0; function toast(t) { const e = $('#toast'); if (!e) return; e.textContent = t; e.hidden = false; clearTimeout(tT); tT = setTimeout(() => (e.hidden = true), 4200); }
// tocar el corte en modo bajar: ir a esa profundidad
cv.addEventListener('pointerup', (e) => { if (GEO.mode !== 'bajar') return; const dpr = cv.width / cv.clientWidth, X = (e.clientX - cv.getBoundingClientRect().left) * dpr, Y = (e.clientY - cv.getBoundingClientRect().top) * dpr;
  const wx = (X - V.cx) / V.k + V.fx, wy = -(Y - V.cy) / V.k + V.fy, r = Math.hypot(wx, wy); if (r > RE * 1.02) return; GEO.zoom = false; GEO.depth = Math.max(0, Math.min(RE, RE - r)); GEO.play = false; syncPlay(); panel(); });

function open() { GEO.open = true; window.GEO_OPEN = true; $('#geo').hidden = false; if (innerWidth < 860) $('#geoPanel').classList.add('closed'); panel(); syncPlay(); GEO.last = 0; requestAnimationFrame(loop); }
function close() { GEO.open = false; window.GEO_OPEN = false; GEO.play = false; $('#geo').hidden = true; if (window.__sim) window.__sim.markDirty(); }

Object.assign(window.EXPL || {}, {
  geoRho: ['Densidad', 'Masa por volumen. El agua tiene 1 g/cm³, el granito 2,7, el hierro del centro 13. Sale de PREM, que la ajustó para que den bien la masa de la Tierra, su momento de inercia y cómo vibra entera después de un gran sismo.'],
  geoP: ['Presión', 'El peso de toda la roca y el metal que tenés encima, por cada metro cuadrado. Se calcula sumando capa por capa densidad × gravedad × espesor (equilibrio hidrostático). En el centro: unos 3,6 millones de atmósferas.'],
  geoT: ['Temperatura', 'La única magnitud que no sale de PREM: es un perfil aproximado armado con experimentos de fusión del hierro y modelos del manto. Abajo la duda es de varios cientos de grados.'],
  geoG: ['Gravedad', 'Solo te atrae la masa que queda debajo tuyo (una cáscara esférica no tira hacia ningún lado desde adentro): g = G·M(r)/r². Como el núcleo es muy denso, la gravedad sube hasta 10,7 m/s² en su borde y después baja a cero en el centro.'],
  geoPeso: ['Tu peso', 'Lo que marcaría una balanza a esa profundidad para alguien que pesa 70 kg en la superficie: 70 × g/9,81.'],
  geoVp: ['Onda P', 'Ondas de compresión, como el sonido: empujan y tiran en la dirección en que viajan. Cruzan sólidos y líquidos. Son las primeras en llegar después de un sismo.'],
  geoVs: ['Onda S', 'Ondas de corte: sacuden de costado. Solo viajan por sólidos, porque un líquido no resiste ese tipo de deformación. Que no crucen el núcleo externo es la prueba de que es líquido.'],
  geoState: ['Estado', 'Sólido o líquido. El manto es sólido aunque fluye despacio en millones de años; el núcleo externo es líquido; el interno, sólido por la enorme presión.'],
  geoM: ['Masa debajo', 'Qué parte de la masa de la Tierra queda más cerca del centro que vos. El núcleo es el 16 % del volumen pero casi un tercio de la masa.'],
  geoQ: ['Onda P más lejana', 'El punto más alejado del sismo al que ya llegó una onda P directa, medido como ángulo desde el centro de la Tierra.'],
  geoTunel: ['El túnel', 'Con una Tierra pareja, la gravedad dentro crece en proporción a la distancia al centro y el viaje es un vaivén perfecto de 42 minutos de ida. Con la densidad real (PREM) dura 38 minutos. Calculado paso a paso con la gravedad de cada profundidad, sin aire.'],
});
window.GEO_UI = { open, close, metrics: () => { const s = P.sample(GEO.depth); return GEO.mode === 'bajar' ? [['Profundidad', fmt(GEO.depth) + ' km'], ['Capa', info(s.name)[0]], ['Presión', fmt(s.P / 1e9, 1) + ' GPa'], ['Temperatura', fmt(s.T - 273) + ' °C'], ['Cuadros/s', Math.round(GEO.fps)]]
  : GEO.mode === 'sismo' ? [['Modo', 'Sismo'], ['Tiempo', mmss(GEO.qT)], ['Cuadros/s', Math.round(GEO.fps)]] : [['Modo', 'Túnel'], ['Tiempo', mmss(GEO.tun.t)], ['Velocidad', fmt(Math.abs(GEO.tun.v) / 1000, 2) + ' km/s'], ['Cuadros/s', Math.round(GEO.fps)]]; }, _GEO: GEO, _setMode: setMode, set: (o) => { Object.assign(GEO, o); if (GEO.open) { panel(); syncPlay(); } } };
})();
