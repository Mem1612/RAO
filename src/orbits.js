'use strict';
// Etapa 3: laboratorio de órbitas y proceso de Penrose. Usa globales de app.js.
(function () {
  const COLORS = ['#f2b35b', '#6fb7ff', '#8be38b', '#ff7a9a', '#c08cff', '#ffe066', '#5ee0d8', '#ff9f5a'];
  const O = { open: false, tab: 'orb', view: '3d', yaw: -0.7, pitch: 0.6, dist: 40, playing: true, speed: 1,
    parts: [], next: 0, r0: 12, k: 1, psi: 0, incl: 0, dir: 1, pen: null, penT: 0, penPlay: false };
  window.ORB = O;
  const cv = $('#orbC'), ctx = cv.getContext('2d');

  // ---------- Partículas ----------
  function addParticle(opts) {
    const a = S.a, o = Object.assign({ r0: O.r0, k: O.k, psi: O.psi, incl: O.incl, dir: O.dir }, opts || {});
    const rp = hz().rp;
    if (o.r0 < rp * 1.05) { toast('Esa distancia está dentro o pegada al horizonte.'); return; }
    const L = P.launch(a, o.r0, o.k, o.psi * Math.PI / 180, o.incl * Math.PI / 180, o.dir);
    const pos = L.st.slice(0, 3), d = P.deriv(L.st, L.pt, a).d.slice(0, 3);
    let n = [pos[1] * d[2] - pos[2] * d[1], pos[2] * d[0] - pos[0] * d[2], pos[0] * d[1] - pos[1] * d[0]];
    const nn = Math.hypot(...n) || 1; n = n.map(v => v / nn);
    const e1 = pos.map(v => v / Math.hypot(...pos)), e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    const p = { id: O.next, color: COLORS[O.next % COLORS.length], st: L.st.slice(), pt: L.pt, E: -L.pt, Lz: pos[0] * L.st[4] - pos[1] * L.st[3],
      trail: [pos.slice()], status: 'orbit', t: 0, e1, e2, ang: 0, lastA: 0, rPrev: Math.hypot(...pos), falling: false, peris: [], name: o.name || 'Partícula', v: L.v, r0: o.r0 };
    O.next++;
    O.parts.push(p); if (O.parts.length > 8) O.parts.shift();
    if (O.dist < o.r0 * 2) O.dist = o.r0 * 2.4;
    listInfo();
  }
  function stepParticles(dtM) {
    const a = S.a;
    for (const p of O.parts) {
      if (p.status !== 'orbit') continue;
      const res = P.orbitStep(p.st, p.pt, a, dtM); p.t += dtM;
      const pos = p.st.slice(0, 3), r = P.geom(pos[0], pos[1], pos[2], a).r;
      // ángulo acumulado en el plano inicial de la órbita
      const A = Math.atan2(pos[0] * p.e2[0] + pos[1] * p.e2[1] + pos[2] * p.e2[2], pos[0] * p.e1[0] + pos[1] * p.e1[1] + pos[2] * p.e1[2]);
      let dA = A - p.lastA; if (dA > Math.PI) dA -= 2 * Math.PI; if (dA < -Math.PI) dA += 2 * Math.PI; p.ang += dA; p.lastA = A;
      if (r > p.rPrev) { if (p.falling) p.peris.push({ ang: p.ang, r: p.rPrev }); p.falling = false; } else p.falling = true;
      p.rPrev = r;
      const last = p.trail[p.trail.length - 1];
      if (Math.hypot(pos[0] - last[0], pos[1] - last[1], pos[2] - last[2]) > 0.04 * Math.max(r, 2)) { p.trail.push(pos); if (p.trail.length > 2500) p.trail.shift(); }
      if (res === 'hole') { p.status = 'hole'; p.trail.push(pos); }
      else if (r > 400 && p.E >= 1) p.status = 'out';
    }
  }
  function precession(p) {
    if (p.peris.length < 2) return null;
    const k = p.peris.length - 1;
    return Math.abs(p.peris[k].ang - p.peris[k - 1].ang) - 2 * Math.PI;
  }
  function listInfo() {
    if (O.tab !== 'orb') return;
    const a = S.a;
    let h = `<p class="note">Giro del agujero: ${a.toFixed(3).replace('.', ',')} (se cambia en la vista del agujero). El tiempo de esta vista es una coordenada que deja seguir a la partícula a través del horizonte; un observador lejano la vería congelarse al llegar.</p>`;
    for (const p of O.parts.slice().reverse()) {
      const pos = p.st.slice(0, 3), r = P.geom(pos[0], pos[1], pos[2], a).r, pr = precession(p);
      const st = p.status === 'hole' ? '<span class="hot">cayó al agujero</span>' : p.status === 'out' ? 'escapó' : `orbitando · r = ${fmt(r, 2)} M`;
      h += `<div class="prow"><i style="background:${p.color}"></i><div><b>${p.name}</b> — ${st}<br><span class="note">vueltas: ${fmt(Math.abs(p.ang) / (2 * Math.PI), 1)}` +
        (pr != null ? ` · avance del punto más cercano: ${fmt(pr * 180 / Math.PI, 1)}° por vuelta` : '') +
        ` · E = ${fmt(p.E, 4)} · L = ${fmt(p.Lz, 3)}</span></div></div>`;
    }
    if (!O.parts.length) h += '<p class="note">Elegí un ejemplo o configurá una y tocá «Soltar».</p>';
    $('#orbList').innerHTML = h;
  }

  // ---------- Ejemplos ----------
  const PRESETS = {
    circular: () => ({ name: 'Circular', r0: Math.max(1.6 * P.iscoR(S.a, true), 8), k: 1, psi: 0, incl: 0, dir: 1 }),
    precesion: () => ({ name: 'Precesión', r0: 10, k: 1.12, psi: 0, incl: 0, dir: 1 }),
    whirl: () => { const k = P.zoomWhirlK(S.a, 40, 0, 1); return k ? { name: 'Zoom-whirl', r0: 40, k, psi: 0, incl: 0, dir: 1 } : null; },
    cae: () => ({ name: 'Cae', r0: 20, k: 0.3, psi: 0, incl: 0, dir: 1 }),
    escapa: () => ({ name: 'Escapa', r0: 10, k: 1.6, psi: 20, incl: 0, dir: 1 }),
    inclinada: () => ({ name: 'Inclinada', r0: 7, k: 1, psi: 0, incl: 60, dir: 1 }),
    contra: () => ({ name: 'En contra', r0: Math.max(1.3 * P.iscoR(S.a, false), 10), k: 1, psi: 0, incl: 0, dir: -1 }),
  };
  document.querySelectorAll('#orbPresets [data-p]').forEach(b => b.addEventListener('click', () => {
    const o = PRESETS[b.dataset.p](); if (!o) { toast('Con este giro no se puede armar ese ejemplo.'); return; }
    addParticle(o); fit();
  }));

  // ---------- Penrose ----------
  function penCompute() {
    O.pen = P.penrose(S.a); O.penT = 0; O.penPlay = O.pen.ok;
    penInfo(); syncPlay();
  }
  const STEPS = [
    ['Llega', 'Una partícula cae desde lejos. Su energía total vale 1 (la de su masa en reposo).'],
    ['Entra a la ergosfera', 'Adentro de la ergosfera nada puede quedarse quieto: el giro del agujero arrastra todo.'],
    ['Se parte', 'En su punto más cercano se divide en dos pedazos, conservando energía y momento.'],
    ['Energía negativa', 'Un pedazo sale hacia atrás, contra el giro. Medida desde lejos su energía es negativa: solo puede existir dentro de la ergosfera, y cae al agujero.'],
    ['Sale con ganancia', 'El otro pedazo escapa con más energía de la que trajo la partícula original. La diferencia se la quitó al giro del agujero.'],
  ];
  function penPhase() { // 0..4 según el tiempo de animación (0–1)
    const t = O.penT; return t < 0.3 ? 0 : t < 0.45 ? 1 : t < 0.52 ? 2 : t < 0.8 ? 3 : 4;
  }
  function penInfo() {
    if (O.tab !== 'pen') return;
    const R = O.pen;
    if (!R || !R.ok) {
      $('#penInfo').innerHTML = `<p class="warn">Con giro ${S.a.toFixed(3).replace('.', ',')} la ergosfera es demasiado angosta para esta versión del experimento: una partícula que llega desde lejos no alcanza a rebotar adentro de ella. Hace falta un giro de al menos ${fmt(R ? R.aMin : 0.828, 3)}.</p><button id="penSpin" class="primary">Usar giro 0,998</button>`;
      $('#penSpin').addEventListener('click', () => { const sp = $('#spin'); sp.value = 0.998; sp.dispatchEvent(new Event('input')); penCompute(); fit(); });
      return;
    }
    const ph = penPhase();
    let h = '<ol class="steps">' + STEPS.map((s, i) => `<li class="${i === ph ? 'on' : i < ph ? 'done' : ''}"><b>${s[0]}.</b> ${s[1]}</li>`).join('') + '</ol>';
    h += row('penE', 'Energía que entra (E₀)', fmt(R.E0, 4));
    h += row('penE1', 'Pedazo que cae (E₁)', `<span class="hot">${fmt(R.E1, 4)}</span>`);
    h += row('penE', 'Pedazo que sale (E₂)', `${fmt(R.E2, 4)} (+${fmt((R.E2 / R.E0 - 1) * 100, 1)} %)`);
    h += row('penL', 'Giro que pierde el agujero', `${fmt(-R.L1, 3)} (por unidad de masa que entra)`);
    h += row('penR', 'Dónde se parte', `r = ${fmt(R.rSplit, 3)} M (ergosfera hasta 2 M)`);
    h += `<p class="note">El máximo teórico de este proceso es ~21 %, con giro máximo y partiendo justo en el horizonte. Acá se parte en el punto de retorno de una partícula que llega desde lejos.</p>`;
    $('#penInfo').innerHTML = h;
  }

  // ---------- Dibujo ----------
  function proj() {
    const W = cv.clientWidth, H = cv.clientHeight, narrow = innerWidth < 860;
    const cx = W / 2 - (narrow ? 0 : 186), cy = narrow ? H * 0.3 : H / 2;
    const yaw = O.yaw, pitch = O.view === 'top' ? Math.PI / 2 - 0.0001 : O.pitch;
    const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const fl = Math.min(W, narrow ? H * 0.55 : H) / 2 / Math.tan(25 * Math.PI / 180);
    return {
      f: (p) => {
        const x = p[0] * cyw + p[1] * syw, y = -p[0] * syw + p[1] * cyw, z = p[2];
        const up = y * sp + z * cp, depth = O.dist + y * cp - z * sp;
        if (depth < O.dist * 0.05) return null;
        return [cx + fl * x / depth, cy - fl * up / depth, depth];
      },
      sc: (d) => fl / d,
    };
  }
  function ringEq(pr, r, color, dash, w, label) {
    const R = Math.sqrt(r * r + S.a * S.a); ctx.beginPath(); let first = true, lab = null;
    for (let k = 0; k <= 96; k++) { const t = k / 96 * 2 * Math.PI, s = pr.f([R * Math.cos(t), R * Math.sin(t), 0]); if (!s) { first = true; continue; } if (first) { ctx.moveTo(s[0], s[1]); first = false; } else ctx.lineTo(s[0], s[1]); if (!lab || s[1] > lab[1]) lab = s; }
    ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = w || 1; ctx.stroke(); ctx.setLineDash([]);
    if (label && lab) { ctx.fillStyle = color; ctx.font = '11px system-ui'; ctx.fillText(label, lab[0] + 5, lab[1] + 12); }
  }
  function poly(pr, pts, color, w, upto) {
    ctx.beginPath(); let first = true; const n = upto == null ? pts.length : Math.min(upto, pts.length);
    for (let i = 0; i < n; i++) { const s = pr.f(pts[i]); if (!s) { first = true; continue; } if (first) { ctx.moveTo(s[0], s[1]); first = false; } else ctx.lineTo(s[0], s[1]); }
    ctx.strokeStyle = color; ctx.lineWidth = w || 1.4; ctx.stroke();
  }
  function dot(pr, p, color, r) { const s = pr.f(p); if (!s) return; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(s[0], s[1], r || 4, 0, 2 * Math.PI); ctx.fill(); }
  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
    const pr = proj(), a = S.a, { rp } = hz();
    const pen = O.tab === 'pen';
    if (a > 0.001) ringEq(pr, 2, pen ? 'rgba(192,140,255,.95)' : 'rgba(192,140,255,.8)', [6, 4], pen ? 2 : 1.2, 'ergosfera');
    if (!pen) {
      ringEq(pr, P.photonR(a, true), 'rgba(255,255,255,.35)', [3, 3], 1, a > 0.001 ? 'luz (a favor)' : 'órbita de la luz');
      if (a > 0.001) ringEq(pr, P.photonR(a, false), 'rgba(255,255,255,.25)', [3, 3], 1);
      ringEq(pr, P.iscoR(a, true), 'rgba(242,179,91,.7)', null, 1.2, 'última órbita estable');
      if (a > 0.001) ringEq(pr, P.iscoR(a, false), 'rgba(242,179,91,.4)', [5, 4], 1);
    }
    // horizonte
    const sb = pr.f([0, 0, 0]);
    if (sb) { ctx.beginPath(); ctx.arc(sb[0], sb[1], Math.max(rp * pr.sc(sb[2]), 2), 0, 2 * Math.PI); ctx.fillStyle = '#000'; ctx.fill(); ctx.strokeStyle = 'rgba(255,122,89,.9)'; ctx.lineWidth = 1.4; ctx.stroke(); }
    // eje de giro
    const ax0 = pr.f([0, 0, -1.6 * rp]), ax1 = pr.f([0, 0, 1.6 * rp]);
    if (ax0 && ax1 && a > 0.001) { ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ax0[0], ax0[1]); ctx.lineTo(ax1[0], ax1[1]); ctx.stroke(); }
    if (O.tab === 'orb') {
      for (const p of O.parts) {
        poly(pr, p.trail, p.color, 1.4);
        if (p.status !== 'out') dot(pr, p.st.slice(0, 3), p.color, p.status === 'hole' ? 2.5 : 4.5);
      }
    } else if (O.pen && O.pen.ok) {
      const R = O.pen, t = O.penT;
      const n0 = R.path0.length, u0 = Math.min(1, t / 0.5);
      poly(pr, R.path0, '#f2b35b', 1.8, Math.max(2, Math.floor(u0 * n0)));
      if (t < 0.5) dot(pr, R.path0[Math.min(n0 - 1, Math.floor(u0 * n0))], '#f2b35b', 5);
      if (t >= 0.5) {
        const u = Math.min(1, (t - 0.5) / 0.5);
        poly(pr, R.path1, '#ff7a59', 1.8, Math.max(2, Math.floor(u * R.path1.length)));
        poly(pr, R.path2, '#6fb7ff', 1.8, Math.max(2, Math.floor(u * R.path2.length)));
        dot(pr, R.path1[Math.min(R.path1.length - 1, Math.floor(u * R.path1.length))], '#ff7a59', 4);
        dot(pr, R.path2[Math.min(R.path2.length - 1, Math.floor(u * R.path2.length))], '#6fb7ff', 5);
        const sp = pr.f(R.split);
        if (sp) { ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.font = '11px system-ui'; ctx.fillText('se parte acá', sp[0] + 8, sp[1] - 8); }
        if (sp && t < 0.6) { ctx.strokeStyle = 'rgba(255,255,255,' + (1 - (t - 0.5) * 10) + ')'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sp[0], sp[1], 6 + (t - 0.5) * 200, 0, 2 * Math.PI); ctx.stroke(); }
      }
    }
  }

  // ---------- Bucle ----------
  let last = 0, infoT = 0;
  function loop(now) {
    if (!O.open) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
    if (O.tab === 'orb' && O.playing) stepParticles(dt * 25 * O.speed);
    if (O.tab === 'pen' && O.penPlay && O.pen && O.pen.ok) { const ph0 = penPhase(); O.penT = Math.min(1, O.penT + dt / 12 * O.speed); if (penPhase() !== ph0) penInfo(); if (O.penT >= 1) { O.penPlay = false; syncPlay(); } }
    draw();
    if ((infoT += dt) > 0.4) { infoT = 0; listInfo(); }
    requestAnimationFrame(loop);
  }
  function fit() {
    let R = 12;
    if (O.tab === 'orb') for (const p of O.parts) { for (const q of p.trail) R = Math.max(R, Math.min(Math.hypot(...q), 150)); R = Math.max(R, p.r0); }
    else R = 5;
    O.dist = R * 2.6;
  }
  function syncPlay() { $('#orbPlay').textContent = (O.tab === 'orb' ? O.playing : O.penPlay) ? '❚❚' : '▶'; }
  function setTab(t) {
    O.tab = t;
    document.querySelectorAll('#orbTabs button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
    $('#orbPaneOrb').hidden = t !== 'orb'; $('#orbPanePen').hidden = t !== 'pen'; $('#orbClear').hidden = t !== 'orb';
    if (t === 'pen') { penCompute(); O.pitch = 0.9; } else listInfo();
    fit(); syncPlay();
  }
  function open() { O.open = true; window.ORB_OPEN = true; $('#orb').hidden = false; setTab(O.tab); if (!O.parts.length) { addParticle(PRESETS.precesion()); fit(); } requestAnimationFrame(loop); }
  function close() { O.open = false; window.ORB_OPEN = false; $('#orb').hidden = true; markDirty(); }

  // ---------- Controles ----------
  $('#toolOrb').addEventListener('click', open);
  $('#orbBack').addEventListener('click', close);
  document.querySelectorAll('#orbTabs button').forEach(b => b.addEventListener('click', () => setTab(b.dataset.t)));
  document.querySelectorAll('#orbView button').forEach(b => b.addEventListener('click', () => { O.view = b.dataset.v; document.querySelectorAll('#orbView button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#orbFit').addEventListener('click', fit);
  $('#orbPlay').addEventListener('click', () => {
    if (O.tab === 'orb') O.playing = !O.playing;
    else { if (O.penT >= 1) O.penT = 0; O.penPlay = !O.penPlay; }
    syncPlay();
  });
  $('#orbSpeed').addEventListener('change', (e) => { O.speed = +e.target.value; });
  $('#orbClear').addEventListener('click', () => { O.parts = []; listInfo(); });
  $('#orbLaunch').addEventListener('click', () => { addParticle({ name: 'Partícula ' + (O.next + 1) }); });
  const lab = (id, f) => { const el = $('#' + id), out = $('#' + id + 'V'); const u = () => { f(+el.value); if (out) out.textContent = fmtOrb(id, +el.value); }; el.addEventListener('input', u); u(); };
  const fmtOrb = (id, v) => id === 'orbR' ? fmt(Math.pow(10, v), 1) + ' M' : id === 'orbK' ? '×' + fmt(v, 2) + ' la circular' : v + '°';
  lab('orbR', (v) => { O.r0 = Math.pow(10, v); });
  lab('orbK', (v) => { O.k = v; });
  lab('orbPsi', (v) => { O.psi = v; });
  lab('orbIncl', (v) => { O.incl = v; });
  document.querySelectorAll('#orbDir button').forEach(b => b.addEventListener('click', () => { O.dir = +b.dataset.d; document.querySelectorAll('#orbDir button').forEach(x => x.classList.toggle('on', x === b)); }));
  $('#orbGrip').addEventListener('click', () => $('#orbPanel').classList.toggle('closed'));
  // gestos
  const ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const v = [...ptr.values()]; pinch = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); } });
  const up = (e) => { ptr.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointermove', (e) => {
    if (!ptr.has(e.pointerId)) return;
    const p0 = ptr.get(e.pointerId), dx = e.clientX - p0[0], dy = e.clientY - p0[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const v = [...ptr.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (pinch) O.dist *= pinch / d; pinch = d; return; }
    O.yaw += dx * 0.006; O.pitch = Math.max(-1.5, Math.min(1.5, O.pitch + dy * 0.006));
  });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); O.dist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });

  Object.assign(EXPL, {
    orbLab: ['Laboratorio de órbitas', 'Cada partícula sigue exactamente la geometría de Kerr (sin aproximaciones newtonianas). Se suelta desde una distancia con una velocidad medida por un observador que flota sin girar: ×1 es la velocidad de la órbita circular ahí. Con menos cae hacia adentro, con más se aleja; el ángulo inclina la velocidad hacia afuera o hacia adentro, y la inclinación saca a la órbita del plano del ecuador. Es una vista de posiciones (sin lente): el agujero es una esfera negra del tamaño del horizonte.'],
    orbPre: ['Ejemplos', 'Circular: una órbita estable. Precesión: la órbita no se cierra, su punto más cercano avanza en cada vuelta (como Mercurio, pero muchísimo más). Zoom-whirl: la partícula llega con justo el momento angular necesario para no caer, da varias vueltas pegada al agujero y se va. Cae: sin suficiente giro propio no puede orbitar. Escapa: supera la velocidad de escape. Inclinada: el arrastre del giro hace rotar el plano de la órbita (efecto Lense-Thirring). En contra: las órbitas contra el giro son más grandes e inestables antes.'],
    penLab: ['Proceso de Penrose', 'Roger Penrose mostró en 1969 que se puede sacar energía del giro de un agujero negro. Dentro de la ergosfera existen trayectorias con energía negativa medida desde lejos; si un pedazo de materia cae por una de ellas, el agujero pierde masa y giro, y la energía que falta sale con el otro pedazo. Los números de acá salen de la física exacta: la partición conserva energía y momento, el fotón que cae tiene energía negativa y el otro pedazo escapa.'],
    penE: ['Energía medida desde lejos', 'La energía conservada de cada pedazo, tal como la mediría alguien muy lejos (incluye la masa en reposo). Se conserva en la partición: E₀ = E₁ + E₂.'],
    penE1: ['Energía negativa', 'Solo dentro de la ergosfera algo puede tener energía negativa medida desde lejos. Al caer al agujero, le resta esa energía: el agujero queda con menos masa.'],
    penL: ['Giro que pierde', 'El pedazo que cae lleva momento angular en contra del giro: el agujero gira un poco menos. Repetido muchas veces, se puede extraer hasta ~29 % de la masa de un agujero con giro máximo.'],
    penR: ['Dónde se parte', 'En el punto más cercano de la trayectoria de la partícula, que queda dentro de la ergosfera (en el ecuador, la ergosfera llega hasta 2 M).'],
  });
})();
