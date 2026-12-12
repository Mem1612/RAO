'use strict';
// Laboratorio de marea: cálculo completo por adelantado y reproducción en 3D (o 2D desde arriba).
// Usa globales de app.js: S, P (KerrPhys), $, fmt, kmStr, timeStr, row, EXPL, toast, isTouch, MSUN_KM, MSUN_S, hz.
(function () {
  const BODY = {
    rock: { unit: 5.972e24, uName: 'M⊕', rho: 5.51, mMin: -1, mMax: 1, color: '#b9ada0' },
    gas: { unit: 1.898e27, uName: 'M♃', rho: 1.33, mMin: -1, mMax: 1.1, color: '#e0c49a' },
    star: { unit: 1.989e30, uName: 'M☉', rho: 1.41, mMin: -1, mMax: 1, color: '#ffe2b0' },
  };
  const FATE = ['#f2b35b', '#6fb7ff', '#555a66', null]; // ligado, escapa, tragado, entero (color del cuerpo)
  const L = {
    kind: 'star', mass: 1, rho: 1.41, beta: 2, incl: 25, N: isTouch ? 400 : 700,
    worker: null, data: null, frame: 0, playing: false, speed: 1, acc: 0,
    view: '3d', center: 'bh', yaw: -0.6, pitch: 0.55, dist: 0, bodyZoom: 1, colorBy: 'gas', gas: true,
  };
  window.LAB = L;
  const starTemp = (m) => 5772 * Math.pow(m, 0.505);
  // Color de cuerpo negro aproximado (mismo criterio que el shader), con tramos para lo que no brilla.
  function bbRGB(T) {
    const lam = [0.611, 0.549, 0.464], ref = [0.3229, 0.3628, 0.3987];
    const c = lam.map((l, i) => { const x = 14388 / (l * T); const e = x < 0.01 ? x + x * x / 2 : Math.exp(Math.min(x, 80)) - 1; return 1 / (Math.pow(l, 5) * e) / ref[i]; });
    const m = Math.max(...c); return c.map(v => v / m);
  }
  const GAS_BANDS = [[1500, 'roca y polvo / sólido', '#8c8174'], [5000, 'gas neutro (átomos)', '#e0703a'], [2e4, 'gas ionizado', '#ffd9a8'], [1e6, 'plasma (ultravioleta)', '#cfe0ff'], [Infinity, 'plasma (rayos X)', '#b49cff']];
  function gasBand(T) { for (const b of GAS_BANDS) if (T < b[0]) return b; return GAS_BANDS[GAS_BANDS.length - 1]; }
  function tempColor(T, kind) {
    if (T < 1500) return kind === 'star' ? '#c9603a' : BODY[kind].color;
    if (T >= 1e6) return '#b49cff';
    const c = bbRGB(Math.min(T, 4e4)), k = T < 5000 ? 0.75 : 1;
    return `rgb(${(c[0] * 255 * k) | 0},${(c[1] * 255 * k) | 0},${(c[2] * 255 * k) | 0})`;
  }
  const starRho = (m) => 1.41 * Math.pow(m, -1.4);
  const rmb = (a) => 2 - a + 2 * Math.sqrt(1 - a);

  function bodyPhys() {
    const B = BODY[L.kind], m = L.mass * B.unit, rho = L.rho * 1000;
    const Rm = Math.cbrt(3 * m / (4 * Math.PI * rho));
    const Mbh = S.mass * 1.989e30, Lm = S.mass * MSUN_KM * 1000;
    const R = Rm / Lm, q = m / Mbh, rt = R * Math.pow(q, -1 / 3);
    return { m, Rm, R, q, rt, rp: rt / L.beta };
  }

  // ---------- Cálculo ----------
  function cancel() {
    if (L.worker) L.worker.terminate(); L.worker = null;
    $('#labProg').hidden = true; $('#labCalc').textContent = L.data ? 'Recalcular' : 'Calcular';
  }
  function compute() {
    if (L.worker) { cancel(); return; }
    const b = bodyPhys(), rpH = hz().rp;
    const src = $('#phys-src').textContent + '\n' + $('#sim-src').textContent;
    L.worker = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
    L.data = null; L.playing = false; L.frame = 0; L.prog = 0;
    const rp = Math.max(b.rp, rpH * 1.05), r0 = Math.max(4 * rp, 3 * b.rt, 60);
    L.pending = { b, rp, r0, a: S.a, mass: S.mass, kind: L.kind, bodyMass: L.mass, inclUsed: L.incl };
    $('#labProg').hidden = false; $('#labProgBar').style.width = '0%';
    $('#labCalc').textContent = 'Cancelar';
    L.worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'prog') {
        const lr = (r) => Math.log(Math.max(r, rp) / rp);
        const fr = m.passed ? 0.5 + 0.5 * Math.min(1, lr(m.r) / lr(Math.max(0.6 * r0, 3 * rp))) : 0.5 * (1 - Math.min(1, lr(m.r) / lr(r0)));
        const fr2 = m.late != null ? 0.55 + 0.45 * Math.min(1, m.late) : Math.min(fr, 0.55);
        L.prog = Math.max(L.prog || 0, fr2);
        $('#labProgBar').style.width = (100 * Math.max(0, Math.min(1, L.prog))).toFixed(0) + '%';
      } else if (m.type === 'done') {
        L.data = Object.assign(m, L.pending);
        // radio que encierra el 90 % de lo que no escapa, por cuadro (para el encuadre automático)
        L.data.fitR = new Float32Array(m.n);
        for (let k = 0; k < m.n; k++) {
          const rr = [], off = k * 3 * m.N;
          for (let i = 0; i < m.N; i++) { if (m.fate[i] === 1) continue; const x = m.pos[off + 3 * i]; if (isFinite(x)) rr.push(Math.hypot(x, m.pos[off + 3 * i + 1], m.pos[off + 3 * i + 2])); }
          rr.sort((a1, b1) => a1 - b1); L.data.fitR[k] = rr.length ? rr[Math.floor(0.9 * (rr.length - 1))] : 0;
        }
        L.auto = true;
        L.frame = 0; L.playing = true; L.acc = 0;
        $('#labTime').max = m.n - 1; $('#labTime').value = 0;
        $('#labProg').hidden = true; $('#labCalc').textContent = 'Recalcular';
        if (m.cut) toast('Corté el cálculo a los 40 segundos para que no se cuelgue: se muestra lo que alcanzó. Con menos partículas (Detalle) llega más lejos.', 9000);
        if (!L.dist) fitView();
        L.diskDist = 0;
        syncPlay(); info(); draw();
        if (innerWidth < 860) $('#labPanel').classList.add('closed');
        L.worker.terminate(); L.worker = null;
      } else if (m.type === 'error') {
        toast('Error en el cálculo: ' + m.msg + ' — contámelo tal cual.', 12000);
        cancel();
      }
    };
    L.worker.onerror = (e) => { toast('Error en el cálculo: ' + e.message + ' — contámelo tal cual.', 12000); cancel(); };
    const coldT = { star: 4000, gas: 150, rock: 300 }[L.kind];
    L.worker.postMessage({ cmd: 'precompute', o: { a: S.a, q: b.q, R: b.R, N: L.N, rp, incl: L.incl * Math.PI / 180, phi0: PHI0, gas: L.gas, Msun: S.mass, mBodyG: b.m * 1000, coldT }, maxFrames: 1400, timeLimit: 40000 });
  }

  // ---------- Vista ----------
  const cv = $('#labC'), ctx = cv.getContext('2d');
  function fitView() {
    const d = L.data || {}; const b = bodyPhys();
    const span = Math.max(0.9 * (d.r0 || Math.max(4 * b.rp, 3 * b.rt, 60)), 8);
    L.dist = span * (L.view === 'top' ? 0.8 : 1.6); L.baseDist = L.dist; L.auto = true;
  }
  function viewDist() {
    if (L.center === 'disk') { const rp = L.data ? L.data.rp : bodyPhys().rp; if (!L.diskDist) L.diskDist = Math.max(5 * rp, 15) * (L.view === 'top' ? 0.8 : 1.6); return L.diskDist; }
    if (L.center !== 'body' && L.data && L.auto) {
      const target = Math.max(L.baseDist || L.dist, 1.3 * L.data.fitR[L.frame] * (L.view === 'top' ? 1 : 1.8));
      L.dist += (target - L.dist) * 0.12;
      return L.dist;
    }
    if (L.center !== 'body' || !L.data) return L.dist;
    const st = frameStat(), b = bodyPhys();
    return L.bodyZoom * Math.max(6 * b.R, 3 * (st ? st.extent : 0)) * (L.view === 'top' ? 0.8 : 1.6);
  }
  function frameStat() { return L.data ? L.data.stats[L.frame] : null; }
  function target() {
    if (L.center === 'body' && L.data) { const c = L.data.com[L.frame]; if (isFinite(c[0])) return c; }
    return [0, 0, 0];   // agujero o disco
  }
  // normal del plano de la órbita (inclinación alrededor del eje x inicial)
  const PHI0 = 2.6;
  function orbitNormal() { const i = (L.data ? L.data.inclUsed : L.incl) * Math.PI / 180; return [Math.sin(PHI0) * Math.sin(i), -Math.cos(PHI0) * Math.sin(i), Math.cos(i)]; }
  function camBasis() {
    let fwd, up;
    if (L.view === 'top') {
      const n = orbitNormal(); fwd = n.map(v => -v); up = [Math.cos(L.yaw), Math.sin(L.yaw), 0];
      const k = up[0] * fwd[0] + up[1] * fwd[1] + up[2] * fwd[2]; up = up.map((v, i) => v - k * fwd[i]);
    } else {
      fwd = [-Math.cos(L.pitch) * Math.cos(L.yaw), -Math.cos(L.pitch) * Math.sin(L.yaw), -Math.sin(L.pitch)];
      up = [0, 0, 1]; const k = fwd[2]; up = up.map((v, i) => v - k * fwd[i]);
    }
    const un = Math.hypot(...up); up = up.map(v => v / un);
    const right = [fwd[1] * up[2] - fwd[2] * up[1], fwd[2] * up[0] - fwd[0] * up[2], fwd[0] * up[1] - fwd[1] * up[0]];
    return { fwd, up, right };
  }
  function projector() {
    const W = cv.clientWidth, H = cv.clientHeight, B = camBasis(), T = target(), D = viewDist();
    const narrow = innerWidth < 860, pan = $('#labPanel');
    const ph = narrow ? (pan.classList.contains('closed') ? 80 : pan.offsetHeight + 60) : 60;
    const cx = W / 2 - (narrow ? 0 : 186), cy = narrow ? 50 + (H - ph - 50) / 2 : H / 2 - 20;
    if (L.view === 'top') {
      const sc = Math.min(W, H) / 2 / D;
      return { B, f: (p) => { const v = [p[0] - T[0], p[1] - T[1], p[2] - T[2]]; return [cx + sc * (v[0] * B.right[0] + v[1] * B.right[1] + v[2] * B.right[2]), cy - sc * (v[0] * B.up[0] + v[1] * B.up[1] + v[2] * B.up[2]), 1]; }, scaleAt: () => sc };
    }
    const fl = Math.min(W, H) / 2 / Math.tan(25 * Math.PI / 180);
    const C = T.map((v, i) => v - B.fwd[i] * D);
    return { D, B, f: (p) => { const v = [p[0] - C[0], p[1] - C[1], p[2] - C[2]]; const z = v[0] * B.fwd[0] + v[1] * B.fwd[1] + v[2] * B.fwd[2]; if (z <= D * 0.02) return null; return [cx + fl * (v[0] * B.right[0] + v[1] * B.right[1] + v[2] * B.right[2]) / z, cy - fl * (v[0] * B.up[0] + v[1] * B.up[1] + v[2] * B.up[2]) / z, z]; }, scaleAt: (z) => fl / z };
  }
  function ring(pr, r, n, color, dash, label) {
    const N = orbitNormal(), e1 = [Math.cos(PHI0), Math.sin(PHI0), 0], e2 = [N[1] * e1[2] - N[2] * e1[1], N[2] * e1[0] - N[0] * e1[2], N[0] * e1[1] - N[1] * e1[0]];
    ctx.beginPath(); let first = true, lab = null;
    for (let k = 0; k <= n; k++) {
      const t = k / n * 2 * Math.PI, p = [0, 1, 2].map(i => r * (Math.cos(t) * e1[i] + Math.sin(t) * e2[i]));
      const s = pr.f(p); if (!s) { first = true; continue; }
      if (first) { ctx.moveTo(s[0], s[1]); first = false; } else ctx.lineTo(s[0], s[1]);
      if (!lab || s[1] < lab[1]) lab = s;
    }
    ctx.setLineDash(dash || []); ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.stroke(); ctx.setLineDash([]);
    if (label && lab) { ctx.fillStyle = color; ctx.font = '11px system-ui'; ctx.fillText(label, lab[0] + 4, lab[1] - 4); }
  }
  function draw() {
    const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, W, H);
    const pr = projector(), d = L.data, b = bodyPhys();
    const rt = d ? d.rt : b.rt, rp = d ? d.rp : b.rp, rpH = hz().rp;
    // anillos de referencia en el plano de la órbita
    ring(pr, rt, 160, 'rgba(242,179,91,.55)', [5, 5], 'radio de marea');
    ring(pr, rp, 160, 'rgba(255,255,255,.22)', [2, 4], 'pericentro');
    // trayectoria del centro de masa
    if (d) {
      ctx.beginPath(); let first = true;
      for (let k = 0; k < d.n; k++) { const c = d.com[k]; if (!isFinite(c[0])) break; const s = pr.f(c); if (!s) { first = true; continue; } if (first) { ctx.moveTo(s[0], s[1]); first = false; } else ctx.lineTo(s[0], s[1]); }
      ctx.strokeStyle = 'rgba(111,183,255,.22)'; ctx.lineWidth = 1; ctx.stroke();
    }
    // agujero negro (horizonte a escala; sin lente)
    const sB = pr.f([0, 0, 0]);
    const items = [];
    if (sB) items.push({ z: sB[2], bh: true, s: sB, r: Math.max(rpH * pr.scaleAt(sB[2]), 1.5) });
    // partículas
    if (d) {
      const N = d.N, off = L.frame * 3 * N, pos = d.pos;
      const prad = b.R * 0.55 * Math.cbrt(4.19 / N);
      for (let i = 0; i < N; i++) {
        const x = pos[off + 3 * i]; if (!isFinite(x)) continue;
        const s = pr.f([x, pos[off + 3 * i + 1], pos[off + 3 * i + 2]]); if (!s) continue;
        let col;
        if (L.colorBy === 'gas' && d.gT) {
          const g = L.frame >= d.gFrom ? d.gState[L.frame * N + i] : 0;
          const T = g ? Math.pow(10, d.gT[L.frame * N + i] / 1000) : (d.kind === 'star' ? 4000 : d.kind === 'gas' ? 150 : 300);
          col = L.frame < d.gFrom && d.kind === 'star' && d.stats[L.frame].extent < 1.6 * d.R ? BODY.star.color : tempColor(T, d.kind);
        } else col = L.colorBy === 'fate' && FATE[d.fate[i]] ? FATE[d.fate[i]] : BODY[d.kind].color;
        const shock = d.gState && L.frame >= d.gFrom && d.gState[L.frame * N + i] === 1;
        items.push({ z: s[2], s, r: Math.max(prad * pr.scaleAt(s[2]), shock ? 2.6 : 1.1), c: col });
      }
    } else {
      // cuerpo antes de calcular: esfera en el punto de partida
      const r0 = Math.max(4 * b.rp, 3 * b.rt, 60), p0 = [r0 * Math.cos(PHI0), r0 * Math.sin(PHI0), 0];
      const s = pr.f(p0); if (s) items.push({ z: s[2], s, r: Math.max(b.R * pr.scaleAt(s[2]), 2), c: BODY[L.kind].color });
    }
    // gas del disco: cada partícula se dibuja como un anillo tenue a lo largo de su órbita
    if (d && d.gState && L.frame >= d.gFrom) {
      const N = d.N, off = L.frame * 3 * N, nrm = orbitNormal();
      let e1 = [1, 0, 0]; if (Math.abs(nrm[0]) > 0.9) e1 = [0, 1, 0];
      const k0 = e1[0] * nrm[0] + e1[1] * nrm[1] + e1[2] * nrm[2]; e1 = e1.map((v, j) => v - k0 * nrm[j]); const n1 = Math.hypot(...e1); e1 = e1.map(v => v / n1);
      const e2 = [nrm[1] * e1[2] - nrm[2] * e1[1], nrm[2] * e1[0] - nrm[0] * e1[2], nrm[0] * e1[1] - nrm[1] * e1[0]];
      ctx.lineWidth = 2; ctx.globalAlpha = 0.22;
      for (let i = 0; i < N; i++) {
        if (d.gState[L.frame * N + i] !== 2) continue;
        const x = d.pos[off + 3 * i]; if (!isFinite(x)) continue;
        const rr = Math.hypot(x, d.pos[off + 3 * i + 1], d.pos[off + 3 * i + 2]);
        const T = Math.pow(10, d.gT[L.frame * N + i] / 1000);
        ctx.strokeStyle = L.colorBy === 'gas' ? tempColor(T, d.kind) : FATE[0];
        ctx.beginPath(); let first = true;
        for (let k = 0; k <= 48; k++) { const t = k / 48 * 2 * Math.PI, p3 = [0, 1, 2].map(j => rr * (Math.cos(t) * e1[j] + Math.sin(t) * e2[j])); const sp = pr.f(p3); if (!sp) { first = true; continue; } if (first) { ctx.moveTo(sp[0], sp[1]); first = false; } else ctx.lineTo(sp[0], sp[1]); }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    items.sort((A, Bz) => Bz.z - A.z);
    for (const it of items) {
      if (it.bh) {
        ctx.beginPath(); ctx.arc(it.s[0], it.s[1], it.r, 0, 2 * Math.PI); ctx.fillStyle = '#000'; ctx.fill();
        ctx.strokeStyle = 'rgba(255,122,89,.9)'; ctx.lineWidth = 1.2; ctx.stroke();
        continue;
      }
      ctx.fillStyle = it.c;
      if (it.r < 1.6) ctx.fillRect(it.s[0] - it.r, it.s[1] - it.r, 2 * it.r, 2 * it.r);
      else { ctx.beginPath(); ctx.arc(it.s[0], it.s[1], it.r, 0, 2 * Math.PI); ctx.fill(); }
    }
    // etiqueta del horizonte
    if (sB) { ctx.fillStyle = 'rgba(255,122,89,.9)'; ctx.font = '11px system-ui'; ctx.fillText('horizonte', sB[0] + Math.max(rpH * pr.scaleAt(sB[2]), 2) + 4, sB[1] + 4); }
    // barra de escala
    const sc = pr.scaleAt(L.view === 'top' ? 1 : viewDist());
    const km = 120 / sc * S.mass * MSUN_KM, nice = Math.pow(10, Math.floor(Math.log10(km)));
    const px = nice / (S.mass * MSUN_KM) * sc;
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(14, H - 70, px, 2); ctx.font = '11px system-ui';
    ctx.fillText(fmt(nice, 0) + ' km' + (L.view === '3d' ? ' (a la distancia del centro)' : ''), 14, H - 76);
  }

  // ---------- Datos y tamaños ----------
  function sizes() {
    const b = bodyPhys(), Mk = S.mass * MSUN_KM, rpH = hz().rp;
    const list = [
      ['Horizonte (diámetro)', 2 * rpH * Mk, '#ff7a59'],
      ['Tu cuerpo (diámetro)', 2 * b.Rm / 1000, BODY[L.kind].color],
      ['Radio de marea', b.rt * Mk, '#f2b35b'],
      ['Pericentro', b.rp * Mk, '#cfd3da'],
      ['Tierra (diámetro)', 12742, '#5b8bd6'],
      ['Sol (diámetro)', 1.3927e6, '#ffd27a'],
      ['Tierra–Luna', 384400, '#9aa3b2'],
      ['Tierra–Sol', 1.496e8, '#9aa3b2'],
    ].sort((A, B) => A[1] - B[1]);
    const lo = Math.log10(list[0][1]) - 0.3, hi = Math.log10(list[list.length - 1][1]);
    let h = '<div class="sizes">';
    for (const [n, km, c] of list) {
      const w = 6 + 94 * (Math.log10(km) - lo) / (hi - lo);
      h += `<div class="sz"><span>${n}</span><div class="bar"><i style="width:${w.toFixed(1)}%;background:${c}"></i></div><b>${kmFmt(km)}</b></div>`;
    }
    return h + '<p class="note">Escala logarítmica: cada marca de largo multiplica por 10.</p></div>';
  }
  const kmFmt = (km) => km >= 1e9 ? fmt(km / 1.496e8, 1) + ' UA' : km >= 1e6 ? fmt(km / 1e6, km < 1e7 ? 2 : 0) + ' M km' : fmt(km, 0) + ' km';
  function state(st, R, rt) {
    if (!st) return '—';
    if (st.dead > 0.9) return 'tragado';
    if (st.extent < 1.6 * R) return st.r < 3 * rt ? 'resistiendo' : 'intacto';
    if (st.extent < 6 * R) return 'estirándose';
    return 'despedazado';
  }
  function info() {
    const b = bodyPhys(), a = S.a, mb = rmb(a), d = L.data;
    let h = `<p class="note">Agujero: ${fmt(S.mass, S.mass < 100 ? 0 : 0)} M☉, giro ${a.toFixed(3).replace('.', ',')} (se cambian en la vista del agujero).</p>`;
    h += row('rtidal', 'Radio de marea', `${fmt(b.rt, b.rt < 100 ? 2 : 0)} M · ${kmStr(b.rt)}`);
    h += row('beta', 'Pasa a', `${fmt(b.rp, b.rp < 100 ? 2 : 0)} M (β = ${fmt(L.beta, 2)})`);
    h += row('tamano', 'Radio del cuerpo', `${fmt(b.Rm / 1000, 0)} km`);
    if (b.rt < mb) h += `<p class="warn">El radio de marea (${fmt(b.rt, 2)} M) queda dentro de la zona de captura (~${fmt(mb, 2)} M): este agujero se traga el cuerpo entero sin romperlo.</p>`;
    else if (b.rp < mb) h += `<p class="warn">Pasa más cerca que la órbita de captura (~${fmt(mb, 2)} M): va a caer al agujero mientras se rompe.</p>`;
    if (b.R > 0.3 * b.rp) h += `<p class="warn">El cuerpo es casi tan grande como su órbita (${fmt(b.R / b.rp, 2)} veces el pericentro): el agujero lo atraviesa más que pasar al lado.</p>`;
    if (d) {
      const st = d.stats[L.frame];
      h += `<h4>Cuadro actual</h4>`;
      h += row('estadoMarea', 'Estado', `<span class="hot">${state(st, d.R, d.rt)}</span>`);
      h += row('marea2', 'Marea / gravedad propia', fmt(2 * Math.pow(d.rt / Math.max(st.r, 1e-6), 3), 2));
      h += row('distcuerpo', 'Distancia al agujero', `${fmt(st.r, st.r < 100 ? 2 : 0)} M`);
      h += row('largo', 'Largo del chorro', kmStr(2 * st.extent));
      if (d.intact && st.dead < 0.01) h += row('ligado', 'Destino', 'sobrevive entero');
      else if (d.intact || st.dead > 0.99) h += row('ligado', 'Tragado', `${fmt(st.dead * 100, 0)}%`);
      else h += row('ligado', 'Ligado · escapa · tragado', `${fmt(st.bound * 100, 0)}% · ${fmt(st.unbound * 100, 0)}% · ${fmt(st.dead * 100, 0)}%`);
      h += row('tiempoMarea', 'Tiempo (reloj lejano)', timeStr(st.t * S.mass * MSUN_S));
      if (d.tFb) h += row('vuelta', 'Vuelta de los restos ligados', '~' + timeStr(d.tFb * S.mass * MSUN_S) + ' después del paso');
      if (d.gT && st.L != null) {
        h += `<h4>Gas (modelo ilustrativo)</h4>`;
        h += row('estadosGas', 'Chocando · en disco · tragado', `${fmt(st.shock * 100, 0)}% · ${fmt(st.disk * 100, 0)}% · ${fmt(st.dead * 100, 0)}%`);
        h += row('brillo', 'Brillo ahora', st.L > 0 ? `${fmt(st.L, 0)} erg/s (${fmt(st.Ledd, st.Ledd < 0.1 ? 3 : 1)} × Eddington)` : 'casi nada todavía');
        if (st.Tmax > 0) h += row('estadosGas', 'Gas más caliente', `${fmt(st.Tmax, 0)} K · ${gasBand(st.Tmax)[1]}`);
      } else if (!d.intact) h += row('despues', 'Qué pasa después', 'tocá el ?');
      if (L.colorBy === 'gas' && d.gT) h += `<p class="note legend">${GAS_BANDS.map(b => `<i style="background:${b[2]}"></i>${b[1]}`).join(' ')}</p>`;
      else h += `<p class="note legend"><i style="background:${FATE[0]}"></i>queda ligado <i style="background:${FATE[1]}"></i>escapa <i style="background:${FATE[2]}"></i>tragado — color según dónde termina cada partícula.</p>`;
    }
    $('#labInfo').innerHTML = h;
    $('#labSizes').innerHTML = sizes();
    drawCurve();
  }

  // Curva de luz: brillo (× Eddington) contra días desde el paso, en escala log-log, con la ley t^-5/3 de referencia.
  function drawCurve() {
    const box = $('#labCurveBox'), d = L.data;
    const ok = d && d.gT && d.tPeri != null && d.stats.some(st => st.L > 0);
    box.hidden = !ok; if (!ok) return;
    const cvc = $('#labCurve'), c = cvc.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2);
    const W = cvc.clientWidth, H = cvc.clientHeight;
    if (cvc.width !== Math.round(W * dpr)) { cvc.width = Math.round(W * dpr); cvc.height = Math.round(H * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
    const day = S.mass * MSUN_S / 86400, pts = [];
    d.stats.forEach((st, k) => { const t = (st.t - d.tPeri) * day; if (t > 0 && st.Ledd > 0) pts.push([t, st.Ledd, k]); });
    if (pts.length < 3) { box.hidden = true; return; }
    const sm = pts.map((p, i) => { let s0 = 0, n = 0; for (let j = Math.max(0, i - 3); j <= Math.min(pts.length - 1, i + 3); j++) { s0 += pts[j][1]; n++; } return [p[0], s0 / n, p[2]]; });
    const lx = sm.map(p => Math.log10(p[0])), ly = sm.map(p => Math.log10(p[1]));
    const x0 = Math.min(...lx), x1 = Math.max(...lx), y1 = Math.max(...ly) + 0.3, y0 = Math.max(Math.min(...ly), y1 - 4);
    const px = (v) => 34 + (v - x0) / (x1 - x0 || 1) * (W - 44), py = (v) => H - 20 - (Math.max(v, y0) - y0) / (y1 - y0) * (H - 30);
    c.strokeStyle = 'rgba(255,255,255,.15)'; c.lineWidth = 1; c.beginPath(); c.moveTo(34, 8); c.lineTo(34, H - 20); c.lineTo(W - 8, H - 20); c.stroke();
    // referencia t^-5/3 desde el pico
    const ip = ly.indexOf(Math.max(...ly));
    c.setLineDash([4, 4]); c.strokeStyle = 'rgba(111,183,255,.7)'; c.beginPath();
    c.moveTo(px(lx[ip]), py(ly[ip])); c.lineTo(px(x1), py(ly[ip] - 5 / 3 * (x1 - lx[ip]))); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#f2b35b'; c.lineWidth = 1.6; c.beginPath();
    sm.forEach((p, i) => { const X = px(lx[i]), Y = py(ly[i]); if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }); c.stroke();
    const cur = sm.findIndex(p => p[2] >= L.frame);
    if (cur >= 0) { c.fillStyle = '#fff'; c.beginPath(); c.arc(px(lx[cur]), py(ly[cur]), 3, 0, 2 * Math.PI); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '10px system-ui';
    c.fillText(fmt(Math.pow(10, x0), 0) + ' d', 34, H - 6); c.textAlign = 'right'; c.fillText(fmt(Math.pow(10, x1), 0) + ' días', W - 8, H - 6);
    c.textAlign = 'left'; c.fillText('×' + fmt(Math.pow(10, y1), 1), 2, 14); c.fillText('×' + fmt(Math.pow(10, y0), y0 < -1 ? 3 : 1), 2, H - 22);
    c.fillStyle = 'rgba(111,183,255,.9)'; c.textAlign = 'right'; c.fillText('ley t^-5/3', W - 8, 14); c.textAlign = 'left';
  }

  // ---------- Reproducción ----------
  function syncPlay() { $('#labPlay').textContent = L.playing ? '❚❚' : '▶'; }
  let last = 0;
  function loop(now) {
    if (!window.LAB_OPEN) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0; last = now;
    if (L.data && L.playing) {
      L.acc += dt * 30 * L.speed;
      const step = Math.floor(L.acc); L.acc -= step;
      if (step) {
        L.frame = Math.min(L.data.n - 1, L.frame + step);
        if (L.frame >= L.data.n - 1) { L.playing = false; syncPlay(); }
        $('#labTime').value = L.frame; info();
      }
    }
    draw();
    requestAnimationFrame(loop);
  }
  function open() {
    window.LAB_OPEN = true; $('#lab').hidden = false;
    if (!L.dist) fitView();
    info(); requestAnimationFrame(loop);
  }
  function close() { window.LAB_OPEN = false; $('#lab').hidden = true; markDirty(); }

  // ---------- Controles ----------
  function setKind(k) {
    L.kind = k; const B = BODY[k];
    const m = $('#labMass'); m.min = B.mMin; m.max = B.mMax; m.value = 0; L.mass = 1;
    L.rho = B.rho; $('#labRho').value = Math.log10(B.rho);
    document.querySelectorAll('#labKinds button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    labels(); info();
  }
  function labels() {
    $('#labMassV').textContent = fmt(L.mass, L.mass < 1 ? 2 : 1) + ' ' + BODY[L.kind].uName;
    $('#labRhoV').textContent = fmt(L.rho, 2) + ' g/cm³';
    $('#labBetaV').textContent = fmt(L.beta, 2);
    $('#labInclV').textContent = L.incl + '°';
  }
  document.querySelectorAll('#labKinds button').forEach(b => b.addEventListener('click', () => setKind(b.dataset.k)));
  $('#labMass').addEventListener('input', (e) => { L.mass = Math.pow(10, +e.target.value); if (L.kind === 'star') { L.rho = starRho(L.mass); $('#labRho').value = Math.log10(L.rho); } labels(); info(); });
  $('#labRho').addEventListener('input', (e) => { L.rho = Math.pow(10, +e.target.value); labels(); info(); });
  $('#labBeta').addEventListener('input', (e) => { L.beta = Math.pow(10, +e.target.value); labels(); info(); });
  $('#labIncl').addEventListener('input', (e) => { L.incl = +e.target.value; labels(); });
  $('#labCalc').addEventListener('click', compute);
  $('#labN').value = String(L.N);
  $('#labN').addEventListener('change', (e) => { L.N = +e.target.value; });
  $('#labPlay').addEventListener('click', () => { if (!L.data) { compute(); return; } if (L.frame >= L.data.n - 1) L.frame = 0; L.playing = !L.playing; syncPlay(); });
  $('#labTime').addEventListener('input', (e) => { L.frame = +e.target.value; L.playing = false; syncPlay(); info(); });
  $('#labSpeed').addEventListener('change', (e) => { L.speed = +e.target.value; });
  document.querySelectorAll('#labView button').forEach(b => b.addEventListener('click', () => { L.view = b.dataset.v; document.querySelectorAll('#labView button').forEach(x => x.classList.toggle('on', x === b)); fitView(); }));
  document.querySelectorAll('#labCenter button').forEach(b => b.addEventListener('click', () => { L.center = b.dataset.c; document.querySelectorAll('#labCenter button').forEach(x => x.classList.toggle('on', x === b)); L.bodyZoom = 1; L.diskDist = 0; fitView(); }));
  $('#labColor').addEventListener('change', (e) => { L.colorBy = e.target.value; info(); });
  $('#labGas').addEventListener('change', (e) => { L.gas = e.target.checked; });
  $('#labOpen').addEventListener('click', open);
  $('#labBack').addEventListener('click', close);
  document.querySelectorAll('#labBH [data-mass]').forEach(b => b.addEventListener('click', () => { applyPreset(b); L.dist = 0; fitView(); info(); }));
  $('#labGrip').addEventListener('click', () => $('#labPanel').classList.toggle('closed'));
  // gestos: arrastrar gira, pellizco/rueda acerca
  const ptr = new Map(); let pinch = 0;
  cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 2) { const v = [...ptr.values()]; pinch = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); } });
  const up = (e) => { ptr.delete(e.pointerId); pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('pointermove', (e) => {
    if (!ptr.has(e.pointerId)) return;
    const p0 = ptr.get(e.pointerId), dx = e.clientX - p0[0], dy = e.clientY - p0[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]);
    if (ptr.size === 2) { const v = [...ptr.values()], d = Math.hypot(v[0][0] - v[1][0], v[0][1] - v[1][1]); if (pinch) zoomBy(pinch / d); pinch = d; return; }
    L.yaw -= dx * 0.006; if (L.view === '3d') L.pitch = Math.max(-1.5, Math.min(1.5, L.pitch + dy * 0.006));
  });
  function zoomBy(f) { if (L.center === 'disk') { L.diskDist = (L.diskDist || 30) * f; return; } if (L.center === 'body' && L.data) L.bodyZoom = Math.max(0.05, Math.min(50, L.bodyZoom * f)); else { L.dist *= f; L.auto = false; } }
  $('#labFit').addEventListener('click', () => { L.bodyZoom = 1; L.diskDist = 0; fitView(); });
  cv.addEventListener('wheel', (e) => { e.preventDefault(); zoomBy(Math.exp(e.deltaY * 0.0012)); }, { passive: false });

  Object.assign(EXPL, {
    gasModel: ['El gas (modelo ilustrativo)', 'Cuando los restos ligados vuelven, en la realidad el chorro se cruza consigo mismo y el gas choca, se calienta y pierde energía hasta quedar en órbitas circulares: así se forma un disco, que por fricción interna (viscosidad) va cayendo hacia el agujero y brilla. Acá eso se imita con reglas simples: al volver, cada pedazo frena su movimiento hacia adentro y afuera (conservando el giro) hasta quedar en órbita circular; después baja en espiral en unas 50 vueltas y cae al cruzar la última órbita estable. La energía que pierde en el camino es el brillo. Reproduce la secuencia y los órdenes de magnitud, no la hidrodinámica real.'],
    estadosGas: ['Estados del gas', 'El color indica la temperatura y, con ella, en qué estado está la materia: debajo de ~1.500 K es sólido (roca, polvo); hasta ~5.000 K, gas de átomos neutros; hasta ~20.000 K el hidrógeno se ioniza (pierde su electrón); más caliente es plasma que brilla sobre todo en ultravioleta, y arriba de ~1 millón de K emite rayos X, invisibles al ojo (se dibuja violeta). Las temperaturas del disco salen del mismo modelo de disco delgado de la vista principal, con la tasa de caída del momento.'],
    brillo: ['Brillo del evento', 'Energía que libera el gas por unidad de tiempo, en erg/s y comparada con el límite de Eddington del agujero (cuando la presión de la luz iguala a la gravedad). Los eventos reales de disrupción de marea llegan a brillar como una galaxia entera durante semanas o meses.'],
    curvaLuz: ['Curva de luz', 'Cómo cambia el brillo con el tiempo desde que el cuerpo pasó por el pericentro (escala logarítmica en los dos ejes). La línea punteada es la ley clásica: la caída de restos disminuye como t^(-5/3), y los eventos observados se parecen bastante. Con pocos cientos de partículas la curva tiene ruido.'],
    labLab: ['El laboratorio', 'El encuentro se calcula completo antes de mostrarlo y después se reproduce como un video. Cada partícula sigue la geometría exacta de Kerr, se atrae con las demás y se empujan al tocarse (como un montón de grava que se sostiene por su peso). Es una vista de posiciones a escala, sin la lente gravitacional: el agujero se dibuja como una esfera negra del tamaño del horizonte. No es una simulación de fluidos de investigación: muestra bien cuándo y cómo se rompe el cuerpo y hacia dónde va cada pedazo, no el detalle del gas.'],
    rtidal: ['Radio de marea', 'Distancia a la que la diferencia de atracción del agujero entre un lado y otro del cuerpo supera la gravedad que lo mantiene unido: r_t ≈ R·(M/m)^(1/3). Depende de la densidad del cuerpo, no de su tamaño. Crece más lento que el horizonte cuando aumenta la masa del agujero: por eso los agujeros gigantes se tragan las estrellas enteras.'],
    beta: ['Penetración β', 'Cuánto se mete el cuerpo dentro del radio de marea: β = r_t / r_p (r_p es la distancia mínima de su órbita). Con β < 1 pasa por fuera y sobrevive deformado; cerca de 1 pierde parte de su masa; con β grande se despedaza por completo.'],
    tamano: ['Radio del cuerpo', 'Sale de la masa y la densidad que elegiste. Para estrellas, al cambiar la masa se ajusta una densidad típica de secuencia principal (podés cambiarla).'],
    estadoMarea: ['Estado del cuerpo', 'Intacto: lejos del radio de marea. Resistiendo: cerca, pero su gravedad todavía lo mantiene. Estirándose: la marea gana y se alarga. Despedazado: ya es un chorro de restos. Tragado: casi todo cruzó el horizonte.'],
    marea2: ['Marea contra gravedad propia', 'Cuántas veces la marea del agujero supera a la gravedad del propio cuerpo en su superficie (aproximación 2·(r_t/r)³). Cuando pasa de ~1, el cuerpo empieza a desarmarse.'],
    distcuerpo: ['Distancia al agujero', 'Coordenada radial del centro de masa de lo que queda del cuerpo.'],
    largo: ['Largo del chorro', 'Dos veces la distancia de la partícula más alejada al centro de masa. Después de la ruptura crece sin parar: cada pedazo sigue su propia órbita.'],
    ligado: ['Ligado, escapa, tragado', 'Al romperse, cada pedazo queda con una energía distinta según de qué lado del cuerpo estaba: el lado cercano al agujero queda ligado (vuelve y lo alimenta, lo que se observa como un destello de meses), y el lado lejano escapa para siempre. Más o menos mitad y mitad: el resultado clásico de los eventos de disrupción de marea.'],
    vuelta: ['Vuelta de los restos ligados', 'Los pedazos más ligados describen órbitas muy alargadas y tardan este tiempo en volver a pasar cerca del agujero (el período de su órbita). En los eventos reales, el destello empieza más o menos cuando vuelven: con estrellas y agujeros como Sgr A* son semanas o meses.'],
    despues: ['Qué pasa después', 'Los restos ligados vuelven y, como la relatividad hace girar la órbita (precesión), el chorro se cruza consigo mismo. En la realidad ahí el gas choca, se calienta y forma un disco que el agujero se traga de a poco durante meses o años: eso es lo que ven los telescopios como destello. Este laboratorio sigue el movimiento de cada pedazo, pero no simula los choques del gas: muestra la vuelta y el cruce del chorro, no la formación del disco ni el tragado gradual.'],
    tiempoMarea: ['Tiempo', 'Tiempo de un reloj muy lejano desde el inicio. La reproducción va en cámara lenta cerca del agujero y rápida lejos.'],
  });
  setKind('star'); labels();
  window.addEventListener('resize', () => { if (window.LAB_OPEN) draw(); });
})();
