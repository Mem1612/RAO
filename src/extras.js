'use strict';
// Etapa 2: «De dónde viene la luz», «Embudo del espacio». Usa globales de app.js.
(function () {
  // ---------------- Proyección 3D simple para diagramas ----------------
  function proj3(cv, yaw, pitch, scale, cy0) {
    const W = cv.clientWidth, H = cv.clientHeight;
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    return (p) => {
      const x = p[0] * cy + p[1] * sy, y = -p[0] * sy + p[1] * cy, z = p[2];
      const yy = y * sp + z * cp, dep = y * cp - z * sp;
      return [W / 2 + x * scale, (cy0 != null ? cy0 : H / 2) - yy * scale, dep];
    };
  }
  function prepCanvas(cv) {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H); return c;
  }
  function circle3(c, f, r, z, color, dash, width) {
    c.beginPath();
    for (let k = 0; k <= 72; k++) { const t = k / 72 * 2 * Math.PI, s = f([r * Math.cos(t), r * Math.sin(t), z]); if (k) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
    c.setLineDash(dash || []); c.strokeStyle = color; c.lineWidth = width || 1; c.stroke(); c.setLineDash([]);
  }
  function dragRotate(cv, st, redraw) {
    const ptr = new Map(); let pinch = 0;
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const v = [...ptr.values()]; pinch = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); } });
    const up = (e) => { ptr.delete(e.pointerId); pinch = 0; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointermove', (e) => {
      if (!ptr.has(e.pointerId)) return;
      const p0 = ptr.get(e.pointerId), dx = e.clientX - p0[0], dy = e.clientY - p0[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
      if (ptr.size === 2) { const v = [...ptr.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (pinch) st.zoom *= d / pinch; pinch = d; redraw(); return; }
      st.yaw += dx * 0.008; st.pitch = Math.max(-1.45, Math.min(1.45, st.pitch + dy * 0.008)); redraw();
    });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); st.zoom *= Math.exp(-e.deltaY * 0.0012); redraw(); }, { passive: false });
  }

  // ---------------- De dónde viene la luz ----------------
  const RAY = { on: false, res: null, cam: null, view: { yaw: -0.4, pitch: 0.6, zoom: 1 } };
  const btnRay = $('#toolRay');
  btnRay.addEventListener('click', () => {
    RAY.on = !RAY.on; btnRay.classList.toggle('on', RAY.on);
    if (RAY.on) toast('Tocá un punto de la imagen para ver de dónde viene esa luz.', 4000); else hideRay();
  });
  let downAt = null;
  canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!RAY.on || !downAt) return;
    if (Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
    traceAt(e.clientX, e.clientY);
  });
  function traceAt(x, y) {
    const cam = camera(); if (!cam) return;
    const cw = canvas.clientWidth, ch = canvas.clientHeight, r0 = canvas.getBoundingClientRect();
    let nx = (x - r0.left) / cw * 2 - 1, ny = 1 - (y - r0.top) / ch * 2;
    nx -= isNarrow() ? 0 : -372 / cw; ny -= isNarrow() ? 64 / ch : 0;
    const asp = cw / ch, sc = asp >= 1 ? [nx * asp, ny] : [nx, ny / asp];
    const th = Math.tan(S.fov * Math.PI / 360);
    let d = [sc[0] * th, sc[1] * th, 1]; const n = Math.hypot(...d); d = d.map(v => v / n);
    const p = P.initRay(cam.T, cam.pos, S.a, d);
    const res = P.traceRay(cam.pos, p, S.a, { path: true, quality: 2, maxSteps: 6000, diskOut: S.diskOn ? disk.rOut : 0, diskIn: disk.rIn });
    RAY.res = res; RAY.cam = cam.pos.slice();
    const mk = $('#rayMark'); mk.style.left = (x - r0.left) + 'px'; mk.style.top = (y - r0.top) + 'px'; mk.hidden = false;
    $('#rayCard').hidden = false; RAY.view.zoom = 1;
    if (innerWidth < 860) $('#panel').classList.add('closed'); // en el celu la tarjeta y el panel comparten el borde de abajo
    rayText(res); drawRay();
  }
  function hideRay() { $('#rayCard').hidden = true; $('#rayMark').hidden = true; }
  $('#rayClose').addEventListener('click', () => { hideRay(); });
  function rayText(res) {
    const deg = res.sweep * 180 / Math.PI, { rp } = hz(), rph = P.photonR(S.a, true), rphR = P.photonR(S.a, false);
    let h = '';
    if (res.fate === 'hole') {
      h += `<p><b>De ningún lado.</b> Si seguís esta luz hacia atrás, termina cayendo al horizonte: ningún rayo puede llegarte desde esa dirección. Por eso ese punto es negro: es la <b>sombra</b>.</p>`;
    } else if (res.fate === 'sky') {
      const g = S.doppler ? 1 / res.pt : 1;
      h += `<p><b>Del cielo de fondo</b> (una estrella o la Vía Láctea).</p>`;
      h += row('rGiro', 'Giró alrededor del agujero', fmt(deg, 0) + '°');
      if (deg > 360) h += `<p class="note">Dio más de una vuelta: esta es una <b>imagen secundaria</b>. La misma estrella también se ve en otro lugar del cielo, por un camino más corto.</p>`;
      else if (deg > 200) h += `<p class="note">La gravedad la curvó tanto que pasó por detrás del agujero: sin gravedad sería una línea recta, con menos de 180°.</p>`;
      h += row('rColor', 'Color con que te llega', g > 1.001 ? `${fmt(g, 3)}× más energía (más azul)` : g < 0.999 ? `${fmt(1 / g, 3)}× menos energía (más roja)` : 'sin cambio');
    } else if (res.fate === 'disk') {
      const Te = (S.visualT ? S.Tvis : disk.Tmax) * diskTAt(res.r), g = S.doppler ? res.g : 1;
      h += `<p><b>Del disco de acreción</b>, a ${fmt(res.r, 2)} M del centro (${kmStr(res.r)}).</p>`;
      h += row('rGiro', 'Giró alrededor del agujero', fmt(deg, 0) + '°');
      if (deg > 270) h += `<p class="note">La luz rodeó al agujero antes de llegarte: estás viendo una parte del disco que en línea recta quedaría oculta (por ejemplo, su cara de abajo).</p>`;
      h += row('rDop', 'Cambio de energía (Doppler + gravedad)', `×${fmt(g, 3)} ${g > 1 ? '(el gas viene hacia vos)' : '(el gas se aleja y/o la luz sube del pozo)'}`);
      if (Te > 0) h += row('rTemp', 'Temperatura del gas → como la ves', `${fmt(Te, 0)} K → ${fmt(Te * g, 0)} K`);
    } else {
      h += `<p><b>No se pudo seguir hasta el final:</b> el rayo da muchísimas vueltas cerca de la órbita de la luz, o (si estás dentro del horizonte o de la ergosfera) viene de materia que cayó antes. Se dibuja negro.</p>`;
    }
    if (res.rMin != null) {
      h += row('rMin', 'Distancia mínima al centro', `${fmt(res.rMin, 2)} M`);
      if (res.fate !== 'hole' && res.rMin < 1.15 * rphR && res.rMin > 0.9 * rph) h += `<p class="note">Pasó muy cerca de la órbita de la luz (${fmt(rph, 2)}–${fmt(rphR, 2)} M): por eso cerca del borde de la sombra las imágenes se apilan en un anillo fino.</p>`;
    }
    h += `<p class="note">El dibujo sigue la luz hacia atrás: sale de tu cámara (punto azul) y va hasta su origen. Arrastrá para girarlo.</p>`;
    $('#rayText').innerHTML = h;
  }
  function diskTAt(r) { const t = disk.table, u = Math.max(0, Math.min(1, (r - disk.rIn) / (disk.rOut - disk.rIn))) * (t.length - 1), i = Math.floor(u); return t[i] + (t[Math.min(i + 1, t.length - 1)] - t[i]) * (u - i); }
  function drawRay() {
    const cv = $('#rayC'), c = prepCanvas(cv), res = RAY.res; if (!res) return;
    const camR = Math.hypot(...RAY.cam), span = Math.max(12, Math.min(camR * 1.15, 80));
    const f = proj3(cv, RAY.view.yaw, RAY.view.pitch, Math.min(cv.clientWidth, cv.clientHeight) / 2 / span * RAY.view.zoom);
    const { rp } = hz();
    if (S.diskOn) { circle3(c, f, disk.rIn, 0, 'rgba(242,179,91,.5)'); circle3(c, f, disk.rOut, 0, 'rgba(242,179,91,.3)'); }
    circle3(c, f, P.photonR(S.a, true), 0, 'rgba(255,255,255,.25)', [3, 3]);
    circle3(c, f, P.photonR(S.a, false), 0, 'rgba(255,255,255,.25)', [3, 3]);
    // horizonte
    const sb = f([0, 0, 0]), rad = rp * Math.min(cv.clientWidth, cv.clientHeight) / 2 / span * RAY.view.zoom;
    c.beginPath(); c.arc(sb[0], sb[1], rad, 0, 2 * Math.PI); c.fillStyle = '#000'; c.fill(); c.strokeStyle = 'rgba(255,122,89,.9)'; c.stroke();
    // camino
    const pth = res.path; c.lineWidth = 1.6;
    for (let k = 1; k < pth.length; k++) {
      const a0 = f(pth[k - 1]), a1 = f(pth[k]); const t = k / pth.length;
      c.strokeStyle = `rgb(${(110 + 145 * t) | 0},${(183 - 20 * t) | 0},${(255 - 165 * t) | 0})`;
      c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.stroke();
    }
    const s0 = f(RAY.cam); c.fillStyle = '#6fb7ff'; c.beginPath(); c.arc(s0[0], s0[1], 4, 0, 2 * Math.PI); c.fill();
    const e = f(pth[pth.length - 1]); c.fillStyle = res.fate === 'disk' ? '#f2b35b' : res.fate === 'sky' ? '#fff' : '#ff7a59'; c.beginPath(); c.arc(e[0], e[1], 3.5, 0, 2 * Math.PI); c.fill();
  }
  dragRotate($('#rayC'), RAY.view, drawRay);

  // ---------------- Embudo del espacio ----------------
  const FUN = { yaw: 0.5, pitch: 0.3, zoom: 1, emb: null, rMax: 30 };
  function funnelOpen() { window.FUNNEL_OPEN = true; $('#funnel').hidden = false; FUN.zoom = 1; buildFunnel(); drawFunnel(); funnelInfo(); }
  function funnelClose() { window.FUNNEL_OPEN = false; $('#funnel').hidden = true; markDirty(); }
  $('#toolFunnel').addEventListener('click', funnelOpen);
  $('#funBack').addEventListener('click', funnelClose);
  function buildFunnel() {
    FUN.rMax = Math.max(10, Math.min(30, 1.2 * P.iscoR(S.a, false)));
    FUN.emb = P.embedding(S.a, FUN.rMax, 500);
  }
  function zAt(r) { const E = FUN.emb; if (r <= E[0].r) return 0; for (let k = 1; k < E.length; k++) if (E[k].r >= r) { const t = (r - E[k - 1].r) / (E[k].r - E[k - 1].r); return E[k - 1].z + t * (E[k].z - E[k - 1].z); } return E[E.length - 1].z; }
  function RAt(r) { return Math.sqrt(r * r + S.a * S.a + 2 * S.a * S.a / r); }
  function drawFunnel() {
    const cv = $('#funC'), c = prepCanvas(cv), E = FUN.emb, zTop = E[E.length - 1].z;
    const narrow = innerWidth < 860;
    const scale = Math.min(cv.clientWidth * 0.94, cv.clientHeight * (narrow ? 0.62 : 0.8)) / 2 / (FUN.rMax * 1.02) * FUN.zoom;
    const cy0 = narrow ? cv.clientHeight * 0.36 : cv.clientHeight * 0.45;
    const f = proj3(cv, FUN.yaw, FUN.pitch, scale, cy0);
    const P3 = (r, t) => { const R = RAt(r), z = zAt(r) - zTop; return f([R * Math.cos(t), R * Math.sin(t), z]); };
    const { rp } = hz();
    // anillos (más densos cerca del horizonte) y meridianos
    const rings = []; for (let k = 0; k <= 26; k++) rings.push(rp + (FUN.rMax - rp) * Math.pow(k / 26, 2));
    c.lineWidth = 1;
    for (const r of rings) { c.beginPath(); for (let k = 0; k <= 72; k++) { const s = P3(r, k / 72 * 2 * Math.PI); if (k) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); } c.strokeStyle = 'rgba(160,180,220,.22)'; c.stroke(); }
    for (let m = 0; m < 24; m++) { const t = m / 24 * 2 * Math.PI; c.beginPath(); for (let k = 0; k < E.length; k += 5) { const s = P3(E[k].r, t); if (k) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); } c.strokeStyle = 'rgba(160,180,220,.18)'; c.stroke(); }
    const labels = [];
    const mark = (r, color, dash, label, w, ang) => {
      if (r < rp || r > FUN.rMax) return;
      c.beginPath();
      for (let k = 0; k <= 96; k++) { const s = P3(r, k / 96 * 2 * Math.PI); if (k) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
      c.setLineDash(dash || []); c.strokeStyle = color; c.lineWidth = w || 1.6; c.stroke(); c.setLineDash([]);
      if (label) labels.push([P3(r, ang - FUN.yaw), label, color]);
    };
    // rótulos repartidos alrededor (frente, derecha, izquierda, atrás) para que no se pisen
    mark(rp, '#ff7a59', null, 'horizonte', 2.2, -Math.PI / 2);
    if (S.a > 0.001) mark(2, '#c08cff', [6, 4], 'ergosfera', 1.6, Math.PI * 0.75);
    mark(P.photonR(S.a, true), 'rgba(255,255,255,.75)', [3, 3], S.a > 0.001 ? 'órbita de la luz (a favor)' : 'órbita de la luz', 1.6, Math.PI);
    if (S.a > 0.001) mark(P.photonR(S.a, false), 'rgba(255,255,255,.55)', [3, 3], 'luz (en contra)', 1.6, Math.PI * 0.25);
    mark(P.iscoR(S.a, true), '#f2b35b', null, 'última órbita estable', 1.6, 0);
    c.font = '11px system-ui';
    for (const [p2, t, col] of labels) { c.fillStyle = 'rgba(5,6,10,.7)'; const w2 = c.measureText(t).width; c.fillRect(p2[0] + 4, p2[1] - 11, w2 + 6, 15); c.fillStyle = col; c.fillText(t, p2[0] + 7, p2[1]); c.beginPath(); c.arc(p2[0], p2[1], 2.5, 0, 2 * Math.PI); c.fill(); }
    const cam = camera(); if (cam) { const rc = P.geom(cam.pos[0], cam.pos[1], cam.pos[2], S.a).r; if (rc <= FUN.rMax && rc > rp) { const s = P3(rc, Math.atan2(cam.pos[1], cam.pos[0])); c.fillStyle = '#6fb7ff'; c.beginPath(); c.arc(s[0], s[1], 5, 0, 2 * Math.PI); c.fill(); c.font = '11px system-ui'; c.fillText('tu cámara', s[0] + 7, s[1] - 6); } }
  }
  function funnelInfo() {
    const a = S.a, { rp } = hz(), ri = P.iscoR(a, true), cam = camera();
    let h = row('embudo', 'Qué estás viendo', 'tocá el ?');
    h += row('regla', `Con regla: de la última órbita estable al horizonte`, `${fmt(P.properDist(a, rp, ri), 2)} M (Δr = ${fmt(ri - rp, 2)} M)`);
    h += row('regla', 'Con regla: de 10 M al horizonte', `${fmt(P.properDist(a, rp, 10), 2)} M (Δr = ${fmt(10 - rp, 2)} M)`);
    if (cam) { const rc = P.geom(cam.pos[0], cam.pos[1], cam.pos[2], a).r; if (rc > rp * 1.001) h += row('regla', 'Con regla: de tu cámara al horizonte', `${fmt(P.properDist(a, rp, rc), 2)} M (Δr = ${fmt(rc - rp, 2)} M)`); }
    h += `<p class="note">Giro ${a.toFixed(3).replace('.', ',')} — se cambia en la vista del agujero. Arrastrá para girar, pellizcá para acercar.</p>`;
    $('#funInfo').innerHTML = h;
  }
  dragRotate($('#funC'), FUN, drawFunnel);
  window.addEventListener('resize', () => { if (window.FUNNEL_OPEN) drawFunnel(); if (!$('#rayCard').hidden) drawRay(); });

  Object.assign(EXPL, {
    rGiro: ['Cuánto giró la luz', 'El ángulo total que recorrió el rayo alrededor del agujero. Sin gravedad, cualquier recta pasa con menos de 180°. Los rayos que rozan la órbita de la luz pueden dar una, dos o más vueltas antes de seguir: cada vuelta extra produce otra imagen, cada vez más fina, pegada al borde de la sombra.'],
    rColor: ['Color con que llega', 'Cuánto cambió la energía de la luz entre su origen y tu cámara: por caer en el pozo gravitacional (se vuelve más azul) y por tu movimiento. Con el interruptor de Doppler apagado no se aplica.'],
    rDop: ['Doppler más gravedad', 'Factor g = energía que te llega / energía con que salió. Mayor que 1: más azul y brillante (el gas viene hacia vos). Menor que 1: más rojo y tenue (se aleja, o la luz tuvo que trepar el pozo gravitacional).'],
    rTemp: ['Temperatura vista', 'Una superficie que brilla como cuerpo negro a T se ve, después del corrimiento, exactamente como un cuerpo negro a g·T. Por eso el color del disco cambia de un lado al otro.'],
    rMin: ['Distancia mínima', 'Lo más cerca del centro que pasó el rayo (coordenada r). Si baja de la órbita de la luz sin rebotar, ya no puede salir.'],
    embudo: ['El embudo del espacio', 'Es la forma del espacio en el plano del ecuador, en un instante, dibujada como una superficie dentro de un espacio plano de una dimensión más. La altura no existe en la realidad ni es un «pozo» hacia abajo: lo único que importa son las distancias medidas sobre la superficie. Cerca del horizonte la superficie se vuelve casi vertical: avanzar un poquito en r cuesta mucha distancia real. Sin giro es el paraboloide de Flamm. Con giro, esta rodaja ecuatorial se puede dibujar entera; lo que no se puede dibujar así con giros mayores a 0,87 es la superficie del propio horizonte cerca de los polos.'],
    regla: ['Distancia con regla', 'La distancia que medirías tendiendo una regla en el plano del ecuador (a tiempo fijo), comparada con la diferencia de la coordenada r. Siempre es mayor: el espacio cerca del agujero está estirado.'],
  });
})();

// En el celu la hoja de datos, la tarjeta del rayo y la del observador lejano comparten el borde de abajo:
// se muestra una sola por vez para que ninguna tape los botones de otra.
(function () {
  const $ = (s) => document.querySelector(s);
  const panel = $('#panel'), ray = $('#rayCard'), far = $('#farCard');
  if (!panel || !ray || !far) return;
  const small = () => innerWidth < 860;
  const hideFar = () => { if (!far.hidden) { far.hidden = true; const t = $('#farToggle'); if (t) t.classList.remove('on'); } };
  new MutationObserver(() => { if (small() && !panel.classList.contains('closed')) { hideFar(); } }).observe(panel, { attributes: true, attributeFilter: ['class'] });
  // la tarjeta del rayo y la del observador lejano ocupan el mismo lugar también en la PC
  new MutationObserver(() => { if (!ray.hidden) hideFar(); }).observe(ray, { attributes: true, attributeFilter: ['hidden'] });
  new MutationObserver(() => { if (!far.hidden) { if (small()) panel.classList.add('closed'); ray.hidden = true; } }).observe(far, { attributes: true, attributeFilter: ['hidden'] });
})();
