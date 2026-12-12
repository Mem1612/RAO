// Simulación de marea: N partículas en caída libre en Kerr (Kerr-Schild, M=1)
// + autogravedad newtoniana y presión simple medidas en el marco del cuerpo.
// Corre en un Web Worker (o en Node para tests). Necesita KerrPhys (physics.js).
(function (root) {
  'use strict';
  const P = root.KerrPhys || (typeof require !== 'undefined' ? require('./physics.js') : null);

  function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

  // Esfera de radio 1 con N partículas (red cúbica con jitter), relajada en espacio plano.
  function makeBody(N, seed = 7) {
    const R = rng(seed), pts = [];
    const n = Math.ceil(Math.cbrt(N * 6 / Math.PI)) + 2;
    const cand = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
      const x = (i + 0.5) / n * 2 - 1 + (R() - 0.5) * 0.3 / n, y = (j + 0.5) / n * 2 - 1 + (R() - 0.5) * 0.3 / n, z = (k + 0.5) / n * 2 - 1 + (R() - 0.5) * 0.3 / n;
      const d = x * x + y * y + z * z; if (d < 1) cand.push([d, x, y, z]);
    }
    cand.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < Math.min(N, cand.length); i++) pts.push(cand[i].slice(1));
    const rmax = Math.sqrt(pts.reduce((m, p) => Math.max(m, p[0] ** 2 + p[1] ** 2 + p[2] ** 2), 0));
    return pts.map(p => p.map(v => v / rmax));
  }

  // Parámetros del cuerpo (unidades: R=1, m=1, G=1) para fuerzas internas.
  function bodyParams(N) {
    const d0 = Math.cbrt(4 * Math.PI / 3 / N);
    return { d0, rho: 0.55 * d0, eps: 0.5 * d0, K: 80, damp: 1.2 };
  }

  // Fuerzas internas. pos/vel: Float64Array 3N (en unidades de longitud L); G: métrica espacial 3x3 (fila mayor);
  // mu = masa por partícula (unidades geométricas), Lb = radio del cuerpo (para escalar contacto).
  function internalForces(pos, vel, alive, N, G, mu, Lb, bp, out) {
    out.fill(0);
    const rho2 = 2 * bp.rho * Lb, eps2 = (bp.eps * Lb) ** 2;
    const Kc = bp.K * (mu * N) / (Lb * Lb * Lb), Cd = bp.damp * Math.sqrt(Kc);
    const g00 = G[0], g01 = G[1], g02 = G[2], g11 = G[4], g12 = G[5], g22 = G[8];
    for (let i = 0; i < N; i++) {
      if (!alive[i]) continue;
      const xi = pos[3 * i], yi = pos[3 * i + 1], zi = pos[3 * i + 2];
      let fx = 0, fy = 0, fz = 0;
      for (let j = i + 1; j < N; j++) {
        if (!alive[j]) continue;
        const dx = pos[3 * j] - xi, dy = pos[3 * j + 1] - yi, dz = pos[3 * j + 2] - zi;
        const gx = g00 * dx + g01 * dy + g02 * dz, gy = g01 * dx + g11 * dy + g12 * dz, gz = g02 * dx + g12 * dy + g22 * dz;
        const d2 = dx * gx + dy * gy + dz * gz;
        const inv = 1 / Math.sqrt(d2 + eps2), s = mu * inv * inv * inv;
        let ax = s * gx, ay = s * gy, az = s * gz;
        if (d2 < rho2 * rho2) {
          const d = Math.sqrt(d2) + 1e-30, ov = rho2 - d;
          const dvx = vel[3 * j] - vel[3 * i], dvy = vel[3 * j + 1] - vel[3 * i + 1], dvz = vel[3 * j + 2] - vel[3 * i + 2];
          const vn = (dvx * dx + dvy * dy + dvz * dz) / d;
          const k = (-Kc * ov + Cd * vn) / d;
          ax += k * gx; ay += k * gy; az += k * gz;
        }
        fx += ax; fy += ay; fz += az;
        out[3 * j] -= ax; out[3 * j + 1] -= ay; out[3 * j + 2] -= az;
      }
      out[3 * i] += fx; out[3 * i + 1] += fy; out[3 * i + 2] += fz;
    }
  }

  // Relaja el cuerpo aislado (espacio plano) para que arranque en equilibrio.
  function relax(off, steps = 300) {
    const N = off.length, pos = new Float64Array(3 * N), vel = new Float64Array(3 * N), f = new Float64Array(3 * N);
    const alive = new Uint8Array(N).fill(1), bp = bodyParams(N), G = [1, 0, 0, 0, 1, 0, 0, 0, 1], mu = 1 / N;
    off.forEach((p, i) => { pos[3 * i] = p[0]; pos[3 * i + 1] = p[1]; pos[3 * i + 2] = p[2]; });
    const dt = 0.02;
    for (let s = 0; s < steps; s++) {
      internalForces(pos, vel, alive, N, G, mu, 1, bp, f);
      for (let i = 0; i < 3 * N; i++) { vel[i] = (vel[i] + f[i] * dt) * 0.97; pos[i] += vel[i] * dt; }
    }
    let cx = 0, cy = 0, cz = 0; for (let i = 0; i < N; i++) { cx += pos[3 * i]; cy += pos[3 * i + 1]; cz += pos[3 * i + 2]; }
    cx /= N; cy /= N; cz /= N;
    const out = []; let rmax = 0;
    for (let i = 0; i < N; i++) { const p = [pos[3 * i] - cx, pos[3 * i + 1] - cy, pos[3 * i + 2] - cz]; out.push(p); rmax = Math.max(rmax, Math.hypot(...p)); }
    return out.map(p => p.map(v => v / rmax));
  }

  // p_t sobre la capa de masa (H = -1/2) dado p espacial, elegido cerca del anterior.
  function massShellPt(x, y, z, px, py, pz, a, old) {
    const G = P.geom(x, y, z, a), L0 = G.lx * px + G.ly * py + G.lz * pz, f = G.f;
    const A = 1 + f, B = -2 * f * L0, C = -(px * px + py * py + pz * pz - f * L0 * L0 + 1);
    const D = Math.sqrt(Math.max(B * B - 4 * A * C, 0));
    const r1 = (-B + D) / (2 * A), r2 = (-B - D) / (2 * A);
    return Math.abs(r1 - old) < Math.abs(r2 - old) ? r1 : r2;
  }

  const pericenter = P.pericenter, initialCoM = P.initialCoM;

  // Ejes principales de una matriz 3x3 simétrica (Jacobi). Devuelve filas unitarias.
  function jacobiAxes(A0) {
    const A = A0.map(r => r.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let it = 0; it < 30; it++) {
      let p = 0, q = 1;
      if (Math.abs(A[0][2]) > Math.abs(A[p][q])) { p = 0; q = 2; }
      if (Math.abs(A[1][2]) > Math.abs(A[p][q])) { p = 1; q = 2; }
      if (Math.abs(A[p][q]) < 1e-30) break;
      const th = 0.5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(th), s = Math.sin(th);
      for (let k = 0; k < 3; k++) { const akp = A[k][p], akq = A[k][q]; A[k][p] = c * akp - s * akq; A[k][q] = s * akp + c * akq; }
      for (let k = 0; k < 3; k++) { const apk = A[p][k], aqk = A[q][k]; A[p][k] = c * apk - s * aqk; A[q][k] = s * apk + c * aqk; }
      for (let k = 0; k < 3; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
    }
    return [0, 1, 2].map(j => [V[0][j], V[1][j], V[2][j]]);
  }

  class TidalSim {
    // o: { a, q (m_cuerpo/M), R (radio del cuerpo en M), N, rp, incl, seed }
    constructor(o) {
      Object.assign(this, o);
      const { a, q, R, rp } = o;
      this.rt = R * Math.pow(q, -1 / 3);
      this.tdyn = Math.sqrt(R * R * R / q);
      const r0 = Math.max(4 * rp, 3 * this.rt, 60);
      this.com0 = initialCoM(a, rp, o.incl || 0, r0, o.phi0 || 0);
      const off = relax(makeBody(o.N, o.seed || 7));
      const N = this.N = off.length;
      this.x = new Float64Array(3 * N); this.p = new Float64Array(3 * N); this.pt = new Float64Array(N);
      this.alive = new Uint8Array(N).fill(1); this.f = new Float64Array(3 * N); this.v = new Float64Array(3 * N);
      this.bp = bodyParams(N); this.mu = q / N;
      // Colocar en el marco local del centro de masa (vectores espaciales de su tétrada)
      const c = this.com0, u = P.raise([c.pt, ...c.p], c.pos, a);
      const T = P.tetrad(u, c.pos, a, [1, 0, 0], [0, 1, 0], [0, 0, 1]);
      for (let i = 0; i < N; i++) {
        for (let k = 0; k < 3; k++) this.x[3 * i + k] = c.pos[k] + R * (off[i][0] * T.eF[k + 1] + off[i][1] * T.eR[k + 1] + off[i][2] * T.eU[k + 1]);
        for (let k = 0; k < 3; k++) this.p[3 * i + k] = c.p[k];
        this.pt[i] = massShellPt(this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], c.p[0], c.p[1], c.p[2], a, c.pt);
      }
      this.t = 0; this.rpH = P.horizons(a).rp;
      // Modos: 'rigid' (lejos del radio de marea: se mueve como bloque, solo se integra el centro),
      // 'full' (partículas + autogravedad), 'free' (ya despedazado: cada pedazo en su órbita).
      this.rOn = this.rt * Math.cbrt(100); // marea/autogravedad = 2 %
      this.offX = new Float64Array(3 * N);
      for (let i = 0; i < 3 * N; i++) this.offX[i] = this.x[i] - c.pos[i % 3];
      this.cm = { st: [...c.pos, ...c.p], pt: c.pt };
      this.minR = Infinity; this.passed = false;
      this.mode = 'rigid';
      if (this.cmR() <= this.rOn) this.activate();
    }
    cmR() { return P.geom(this.cm.st[0], this.cm.st[1], this.cm.st[2], this.a).r; }
    geoDt(r) { r = Math.max(r, 1.5); return r < 50 ? Math.min(0.03 * Math.pow(r, 1.5), 0.08 * r) : 0.03 * Math.pow(r, 1.5); }
    placeRigid() {
      const c = this.cm.st, a = this.a;
      for (let i = 0; i < this.N; i++) {
        if (!this.alive[i]) continue;
        for (let k = 0; k < 3; k++) { this.x[3 * i + k] = c[k] + this.offX[3 * i + k]; this.p[3 * i + k] = c[3 + k]; }
        this.pt[i] = massShellPt(this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], c[3], c[4], c[5], a, this.cm.pt);
      }
    }
    activate() { this.placeRigid(); this.mode = 'full'; this.computeForces(); }
    cmStep(h) {
      const pt = this.cm.pt, a = this.a, st = this.cm.st;
      const D = (s) => { const d = P.deriv(s, pt, a); return d.d.map(v => v / d.dt); };
      const add = (s, d, k) => s.map((v, j) => v + d[j] * k);
      const k1 = D(st), k2 = D(add(st, k1, h / 2)), k3 = D(add(st, k2, h / 2)), k4 = D(add(st, k3, h));
      for (let j = 0; j < 6; j++) st[j] += h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
    }
    // Cambia de modo según la etapa del encuentro.
    checkMode() {
      const c = this.com(); if (!c) return;
      const r = P.geom(c.pos[0], c.pos[1], c.pos[2], this.a).r;
      if (r < this.minR) this.minR = r; else if (r > this.minR * 1.02) this.passed = true;
      if (this.mode !== 'full' || !this.passed) return;
      let ext = 0;
      for (let i = 0; i < this.N; i++) if (this.alive[i]) ext = Math.max(ext, Math.hypot(this.x[3 * i] - c.pos[0], this.x[3 * i + 1] - c.pos[1], this.x[3 * i + 2] - c.pos[2]));
      if (ext > 10 * this.R) { this.mode = 'free'; this.f.fill(0); return; }
      if (r > 1.2 * this.rOn && ext < 1.5 * this.R) { // sobrevivió: vuelve a moverse como bloque
        this.cm = { st: [...c.pos, ...c.p], pt: massShellPt(c.pos[0], c.pos[1], c.pos[2], c.p[0], c.p[1], c.p[2], this.a, c.pt) };
        for (let i = 0; i < 3 * this.N; i++) this.offX[i] = this.x[i] - c.pos[i % 3];
        this.mode = 'rigid';
      }
    }
    com() {
      let n = 0, cx = 0, cy = 0, cz = 0, px = 0, py = 0, pz = 0, pt = 0;
      for (let i = 0; i < this.N; i++) if (this.alive[i]) { n++; cx += this.x[3 * i]; cy += this.x[3 * i + 1]; cz += this.x[3 * i + 2]; px += this.p[3 * i]; py += this.p[3 * i + 1]; pz += this.p[3 * i + 2]; pt += this.pt[i]; }
      if (!n) return null;
      return { pos: [cx / n, cy / n, cz / n], p: [px / n, py / n, pz / n], pt: pt / n, n };
    }
    // métrica espacial del marco del cuerpo: g_ij + u_i u_j, evaluada en el centro de masa
    frameMetric(c) {
      const G = P.geom(c.pos[0], c.pos[1], c.pos[2], this.a), l = [G.lx, G.ly, G.lz], u = c.p;
      const M = new Array(9);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) M[3 * i + j] = (i === j ? 1 : 0) + G.f * l[i] * l[j] + u[i] * u[j];
      return M;
    }
    computeForces() {
      if (this.mode !== 'full') { this.f.fill(0); return; }
      const c = this.com(); if (!c) { this.f.fill(0); return; }
      this.G = this.frameMetric(c);
      for (let i = 0; i < this.N; i++) { // velocidad coordenada aproximada para el amortiguamiento
        if (!this.alive[i]) continue;
        const d = P.deriv([this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]], this.pt[i], this.a);
        for (let k = 0; k < 3; k++) this.v[3 * i + k] = d.d[k] / d.dt;
      }
      internalForces(this.x, this.v, this.alive, this.N, this.G, this.mu, this.R, this.bp, this.f);
    }
    comR() { if (this.mode === 'rigid') return this.cmR(); const c = this.com(); return c ? P.geom(c.pos[0], c.pos[1], c.pos[2], this.a).r : 0; }
    maxDt() {
      const geo = this.geoDt(this.comR());
      return this.mode === 'full' ? Math.min(geo, this.tdyn / 60) : geo;
    }
    // ---------- Gas (modelo ilustrativo) ----------
    // Estados: 0 chorro frío, 1 chocando (pierde energía radial), 2 disco (órbita circular que se achica), muerto = tragado.
    gasInit() {
      if (this.gs) return;
      const N = this.N;
      this.gs = new Uint8Array(N); this.out = new Uint8Array(N); this.Tg = new Float32Array(N).fill(this.coldT || 4000);
      this.dk = new Float64Array(8 * N); this.dka = new Float64Array(N);
      this.Ediss = 0; this.tStat = this.t; this.nShock = 0; this.mdot = 0;
      this.rpRef = Math.max(this.com0.peri || this.rp, 2);
      this.T1 = this.Msun ? P.diskProfile(this.a, 1, this.Msun, 30, 24).Tmax : 1e6;
    }
    tDisk(r, rin) {
      if (r <= rin) return 0;
      const rs = 49 * rin / 36, gmax = Math.pow(rs, -3) / 7;
      const g = Math.pow(r, -3) * (1 - Math.sqrt(rin / r));
      return this.T1 * Math.pow(Math.max(g, 0) / gmax, 0.25) * Math.pow(Math.max(Math.min(this.mdot, 1), 0.02), 0.25);
    }
    // velocidad coordenada (dx/dt) → momento covariante; devuelve null si no es físico
    velToP(x, v) {
      const G = P.geom(x[0], x[1], x[2], this.a), lv = 1 + G.lx * v[0] + G.ly * v[1] + G.lz * v[2];
      const nn = -(-1 + v[0] * v[0] + v[1] * v[1] + v[2] * v[2] + G.f * lv * lv);
      if (!(nn > 1e-12)) return null;
      const ut = 1 / Math.sqrt(nn);
      return P.lowerVec([ut, ut * v[0], ut * v[1], ut * v[2]], x, this.a);
    }
    toDisk(i, x, v) {
      const r = Math.hypot(x[0], x[1], x[2]);
      let n = [x[1] * v[2] - x[2] * v[1], x[2] * v[0] - x[0] * v[2], x[0] * v[1] - x[1] * v[0]];
      const nn = Math.hypot(...n); n = n.map(c => c / nn);
      const e1 = x.map(c => c / r), e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
      this.dk.set([r, 0, ...e1, ...e2], 8 * i); this.dka[i] = this.a * n[2];
      this.gs[i] = 2;
    }
    diskAdvance(i, dt) {
      const k = 8 * i, d = this.dk, ae = this.dka[i];
      let r = d[k];
      const rin = P.iscoR(Math.abs(ae), ae >= 0), K = 300 * 2 * Math.PI;  // t_visc = 300 órbitas
      const E0 = P.circE(r, ae);
      const r15 = Math.pow(r, 1.5) - 1.5 * dt / K;
      const rn = r15 > 0 ? Math.pow(r15, 2 / 3) : 0;
      const rm = 0.5 * (r + Math.max(rn, rin));
      d[k + 1] += dt / (Math.pow(rm, 1.5) + ae);
      if (rn <= rin) { this.Ediss += E0 - P.circE(rin, ae); this.alive[i] = 0; return; }
      this.Ediss += E0 - P.circE(rn, ae); d[k] = rn;
      const c = Math.cos(d[k + 1]), s = Math.sin(d[k + 1]);
      for (let j = 0; j < 3; j++) this.x[3 * i + j] = rn * (c * d[k + 2 + j] + s * d[k + 5 + j]);
      this.pt[i] = -P.circE(rn, ae);
      this.Tg[i] = this.tDisk(rn, rin);
    }
    // Ya despedazado: cada pedazo sigue su geodésica con su propio paso (los que pasan cerca, pasos chicos).
    advanceFree(dt) {
      const a = this.a, gas = this.gas && this.tPeriS != null;
      if (gas) this.gasInit();
      for (let i = 0; i < this.N; i++) {
        if (!this.alive[i]) continue;
        if (gas && this.gs[i] === 2) { this.diskAdvance(i, dt); continue; }
        let rem = dt, guard = 0, pt = this.pt[i];
        const D = (s) => { const d = P.deriv(s, pt, a); return d.d.map(v => v / d.dt); };
        const add = (s, d, k) => s.map((v, j) => v + d[j] * k);
        const st = [this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]];
        while (rem > 1e-12 && guard++ < 4000) {
          const r = P.geom(st[0], st[1], st[2], a).r;
          if (r < this.rpH * 1.01 || !isFinite(r)) { this.alive[i] = 0; break; }
          const h = Math.min(this.geoDt(r), rem);
          const k1 = D(st), k2 = D(add(st, k1, h / 2)), k3 = D(add(st, k2, h / 2)), k4 = D(add(st, k3, h));
          for (let j = 0; j < 6; j++) st[j] += h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
          rem -= h;
          if (!gas || -pt >= 1) continue;                     // solo el gas ligado vuelve y choca
          const rr = P.geom(st[0], st[1], st[2], a).r;
          if (this.gs[i] === 0) {
            if (rr > 4 * this.rpRef) this.out[i] = 1;
            if (this.out[i] && rr < 2 * this.rpRef) { this.gs[i] = 1; this.nShock++; }
          }
          if (this.gs[i] === 1) {
            // choque: se frena el movimiento radial (se conserva el momento angular) → la órbita se circulariza
            const x = st.slice(0, 3), v = D(st).slice(0, 3), rh = x.map(c => c / rr);
            const vr = v[0] * rh[0] + v[1] * rh[1] + v[2] * rh[2];
            const k = 1 - Math.exp(-h / (0.25 * 2 * Math.PI * Math.pow(rr, 1.5)));
            const vn = v.map((c, j) => c - vr * k * rh[j]);
            const pn = this.velToP(x, vn);
            if (pn) {
              this.Ediss += (-pt) - (-pn[0]);
              pt = pn[0]; st[3] = pn[1]; st[4] = pn[2]; st[5] = pn[3];
            }
            const rin = P.iscoR(a, true);
            this.Tg[i] = 2e4 + 0.3 * this.tDisk(Math.max(rr, 1.4 * rin), rin);
            // ¿ya es casi circular? (excentricidad newtoniana)
            const v2 = vn[0] ** 2 + vn[1] ** 2 + vn[2] ** 2, L = Math.hypot(x[1] * vn[2] - x[2] * vn[1], x[2] * vn[0] - x[0] * vn[2], x[0] * vn[1] - x[1] * vn[0]);
            const eps = v2 / 2 - 1 / rr, ecc = Math.sqrt(Math.max(1 + 2 * eps * L * L, 0));
            if (ecc < 0.1) { for (let j = 0; j < 3; j++) this.x[3 * i + j] = st[j]; this.pt[i] = pt; this.toDisk(i, x, vn); rem = 0; break; }
          }
        }
        if (this.gs && this.gs[i] === 2) continue;
        this.pt[i] = pt;
        for (let k = 0; k < 3; k++) { this.x[3 * i + k] = st[k]; this.p[3 * i + k] = st[3 + k]; }
        if (P.geom(st[0], st[1], st[2], a).r < this.rpH * 1.01) this.alive[i] = 0;
      }
      if (gas) { // tasa de caída (en unidades de Eddington, suavizada) para la temperatura del disco
        const Msec = this.Msun * 4.9255e-6, mg = (this.mBodyG || 0) / this.N;
        const rate = this.nShock * mg / Math.max(dt * Msec, 1e-30);
        const edd = 1.26e38 * this.Msun / (0.1 * 8.988e20);
        this.mdot = 0.7 * this.mdot + 0.3 * rate / edd; this.nShock = 0;
      }
    }
    // Tiempo hasta que vuelven los restos más ligados (≈ período de la órbita del 2 % más ligado).
    fallbackTime() {
      const as = [];
      for (let i = 0; i < this.N; i++) if (this.alive[i] && -this.pt[i] < 1) as.push(1 / (2 * (1 + this.pt[i])));
      if (!as.length) return null;
      as.sort((x, y) => x - y);
      const A = as[Math.floor(0.02 * as.length)];
      return 2 * Math.PI * Math.pow(A, 1.5);
    }
    // Avanza en tiempo coordenado; patada-deriva-patada con geodésica exacta (RK4 en t).
    advance(dtTotal, maxSub = 8) {
      if (this.mode === 'free') { this.advanceFree(dtTotal); this.t += dtTotal; return dtTotal; }
      let done = 0, sub = 0;
      while (done < dtTotal && sub < maxSub) {
        if (this.mode === 'rigid') {
          const r = this.cmR();
          if (r < this.rpH * 1.01) { this.alive.fill(0); break; }   // tragado entero
          if (r <= this.rOn) { this.activate(); continue; }
          const h = Math.min(this.geoDt(r), dtTotal - done);
          this.cmStep(h); done += h; sub += 0.02;
          continue;
        }
        const h = Math.min(this.maxDt(), dtTotal - done);
        this.substep(h); done += h; sub++;
        this.checkMode();
      }
      if (this.mode === 'rigid') this.placeRigid();
      this.t += done; return done;
    }
    substep(h) {
      const a = this.a, N = this.N;
      const kick = (hh) => {
        for (let i = 0; i < N; i++) {
          if (!this.alive[i]) continue;
          const tdot = P.deriv([this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]], this.pt[i], a).dt;
          for (let k = 0; k < 3; k++) this.p[3 * i + k] += hh * this.f[3 * i + k] / tdot;
          this.pt[i] = massShellPt(this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2], a, this.pt[i]);
        }
      };
      const free = this.mode !== 'full';
      if (!free) kick(h / 2);
      for (let i = 0; i < N; i++) {
        if (!this.alive[i]) continue;
        const st = [this.x[3 * i], this.x[3 * i + 1], this.x[3 * i + 2], this.p[3 * i], this.p[3 * i + 1], this.p[3 * i + 2]], pt = this.pt[i];
        const D = (s) => { const d = P.deriv(s, pt, a); return d.d.map(v => v / d.dt); };
        const add = (s, d, k) => s.map((v, j) => v + d[j] * k);
        const k1 = D(st), k2 = D(add(st, k1, h / 2)), k3 = D(add(st, k2, h / 2)), k4 = D(add(st, k3, h));
        for (let j = 0; j < 6; j++) st[j] += h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
        for (let k = 0; k < 3; k++) { this.x[3 * i + k] = st[k]; this.p[3 * i + k] = st[3 + k]; }
        if (P.geom(st[0], st[1], st[2], a).r < this.rpH * 1.01 || !isFinite(st[0])) this.alive[i] = 0;
      }
      this.computeForces();
      if (!free) kick(h / 2);
    }
    // Agrupa partículas vivas por energía en K tramos (el chorro se ordena por energía).
    bins(K) {
      const idx = [];
      for (let i = 0; i < this.N; i++) if (this.alive[i]) idx.push(i);
      const out = new Float32Array(K * 8);
      if (!idx.length) return { data: out, n: 0, center: [0, 0, 0], radius: 0 };
      idx.sort((i, j) => this.pt[j] - this.pt[i]);
      const per = idx.length / K, C = [], U = [];
      for (let k = 0; k < K; k++) {
        const a0 = Math.floor(k * per), a1 = Math.max(a0 + 1, Math.floor((k + 1) * per));
        let cx = 0, cy = 0, cz = 0, px = 0, py = 0, pz = 0, pt = 0, n = 0;
        for (let m = a0; m < Math.min(a1, idx.length); m++) { const i = idx[m]; cx += this.x[3 * i]; cy += this.x[3 * i + 1]; cz += this.x[3 * i + 2]; px += this.p[3 * i]; py += this.p[3 * i + 1]; pz += this.p[3 * i + 2]; pt += this.pt[i]; n++; }
        if (!n) { C.push(C[C.length - 1] || [0, 0, 0]); U.push(U[U.length - 1] || [1, 0, 0, 0]); continue; }
        const pos = [cx / n, cy / n, cz / n];
        C.push(pos);
        U.push(P.raise([pt / n, px / n, py / n, pz / n], pos, this.a));
      }
      let cen = [0, 0, 0];
      for (let k = 0; k < K; k++) {
        const prev = C[Math.max(k - 1, 0)], next = C[Math.min(k + 1, K - 1)];
        let tg = [next[0] - prev[0], next[1] - prev[1], next[2] - prev[2]]; const tn = Math.hypot(...tg) || 1; tg = tg.map(v => v / tn);
        const a0 = Math.floor(k * per), a1 = Math.max(a0 + 1, Math.floor((k + 1) * per));
        let s2 = 0, n = 0;
        for (let m = a0; m < Math.min(a1, idx.length); m++) {
          const i = idx[m], d = [this.x[3 * i] - C[k][0], this.x[3 * i + 1] - C[k][1], this.x[3 * i + 2] - C[k][2]];
          const along = d[0] * tg[0] + d[1] * tg[1] + d[2] * tg[2];
          s2 += d[0] * d[0] + d[1] * d[1] + d[2] * d[2] - along * along; n++;
        }
        const rad = Math.max(Math.sqrt(2 * s2 / Math.max(n, 1)), this.R * this.bp.d0 * 0.5);
        out.set([C[k][0], C[k][1], C[k][2], rad, U[k][0], U[k][1], U[k][2], U[k][3]], k * 8);
        cen = cen.map((v, j) => v + C[k][j] / K);
      }
      let rad = 0;
      for (let k = 0; k < K; k++) rad = Math.max(rad, Math.hypot(C[k][0] - cen[0], C[k][1] - cen[1], C[k][2] - cen[2]) + out[k * 8 + 3]);
      return { data: out, n: K, center: cen, radius: rad };
    }

    // Nube de densidad 3D (caja orientada por PCA) para la vista con lente.
    // Devuelve rgba = (densidad, dx/dt, dy/dt, dz/dt) por vóxel.
    volume(budget = 40000, minSig = 0) {
      const idx = []; for (let i = 0; i < this.N; i++) if (this.alive[i]) idx.push(i);
      if (idx.length < 2) return null;
      let cx = 0, cy = 0, cz = 0;
      for (const i of idx) { cx += this.x[3 * i]; cy += this.x[3 * i + 1]; cz += this.x[3 * i + 2]; }
      cx /= idx.length; cy /= idx.length; cz /= idx.length;
      const C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      for (const i of idx) { const d = [this.x[3 * i] - cx, this.x[3 * i + 1] - cy, this.x[3 * i + 2] - cz]; for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) C[a][b] += d[a] * d[b]; }
      const ax = jacobiAxes(C);
      const sig = Math.max(0.6 * this.bp.d0 * this.R, minSig);
      // caja: percentil 97 por eje (unas pocas partículas despedidas no deben agrandarla)
      const pr = [[], [], []];
      for (const i of idx) { const d = [this.x[3 * i] - cx, this.x[3 * i + 1] - cy, this.x[3 * i + 2] - cz]; for (let a = 0; a < 3; a++) pr[a].push(Math.abs(d[0] * ax[a][0] + d[1] * ax[a][1] + d[2] * ax[a][2])); }
      const ext = pr.map(v => { v.sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(0.97 * v.length))]; });
      // tamaño de vóxel: que el núcleo de cada partícula ocupe a lo sumo ~2,5 vóxeles
      const H = ext.map(e => e + 2.5 * sig);
      let c = Math.cbrt(budget / (8 * H[0] * H[1] * H[2]));
      c = Math.min(c, 2.5 / sig);
      const dims = H.map(h => Math.max(4, Math.min(160, Math.round(2 * h * c))));
      const vox = H.map((h, a) => 2 * h / dims[a]);
      const sg = vox.map(v => Math.max(v, sig));
      const nx = dims[0], ny = dims[1], nz = dims[2];
      const rho = new Float32Array(nx * ny * nz), vel = new Float32Array(nx * ny * nz * 3);
      const rr = sg.map((g, a) => Math.min(5, Math.ceil(2 * g / vox[a])));
      for (const i of idx) {
        const d = [this.x[3 * i] - cx, this.x[3 * i + 1] - cy, this.x[3 * i + 2] - cz];
        const q = [0, 1, 2].map(a => (d[0] * ax[a][0] + d[1] * ax[a][1] + d[2] * ax[a][2] + H[a]) / vox[a] - 0.5);
        if (q[0] < -1 || q[1] < -1 || q[2] < -1 || q[0] > nx || q[1] > ny || q[2] > nz) continue;
        const i0 = Math.round(q[0]), j0 = Math.round(q[1]), k0 = Math.round(q[2]);
        for (let k = Math.max(0, k0 - rr[2]); k <= Math.min(nz - 1, k0 + rr[2]); k++) {
          const wz = Math.exp(-0.5 * ((k - q[2]) * vox[2] / sg[2]) ** 2);
          for (let j = Math.max(0, j0 - rr[1]); j <= Math.min(ny - 1, j0 + rr[1]); j++) {
            const wy = wz * Math.exp(-0.5 * ((j - q[1]) * vox[1] / sg[1]) ** 2);
            for (let ii = Math.max(0, i0 - rr[0]); ii <= Math.min(nx - 1, i0 + rr[0]); ii++) {
              const w = wy * Math.exp(-0.5 * ((ii - q[0]) * vox[0] / sg[0]) ** 2);
              const o = (k * ny + j) * nx + ii;
              rho[o] += w; vel[3 * o] += w * this.v[3 * i]; vel[3 * o + 1] += w * this.v[3 * i + 1]; vel[3 * o + 2] += w * this.v[3 * i + 2];
            }
          }
        }
      }
      const out = new Float32Array(nx * ny * nz * 4);
      for (let o = 0; o < nx * ny * nz; o++) {
        const w = rho[o]; out[4 * o] = w;
        if (w > 1e-6) { out[4 * o + 1] = vel[3 * o] / w; out[4 * o + 2] = vel[3 * o + 1] / w; out[4 * o + 3] = vel[3 * o + 2] / w; }
      }
      return { data: out, dims, center: [cx, cy, cz], axes: ax, half: H };
    }
    // Calcula el encuentro completo y guarda cuadros (posiciones float32, NaN = tragada).
    // Ritmo: cada cuadro avanza 0.004·r^1.5 (cámara lenta cerca del agujero). onProg(frac) opcional.
    precompute(maxFrames = 1400, onProg, timeLimit = 40000) {
      const N = this.N, frames = [], stats = [], com = [], gst = [], t0 = Date.now();
      let cut = false;
      const r0 = this.comR(), rp = this.com0.peri || this.rp;
      let passed = false, minR = Infinity, tMin = 0, tPeri = null, tFb = null;
      for (let f = 0; f < maxFrames; f++) {
        const pos = new Float32Array(3 * N);
        for (let i = 0; i < N; i++) {
          if (this.alive[i]) { pos[3 * i] = this.x[3 * i]; pos[3 * i + 1] = this.x[3 * i + 1]; pos[3 * i + 2] = this.x[3 * i + 2]; }
          else pos[3 * i] = pos[3 * i + 1] = pos[3 * i + 2] = NaN;
        }
        frames.push(pos);
        const st = this.stats(), L = this.local();
        st.extent = L.extent; st.mode = this.mode; stats.push(st); com.push(st.com ? st.com.slice() : [NaN, NaN, NaN]);
        if (!st.com) break;
        if (st.r < minR) { minR = st.r; tMin = st.t; } else if (!passed && st.r > minR * 1.02) { passed = true; tPeri = tMin; this.tPeriS = tPeri; }
        if (this.gs) { const g = new Uint8Array(N), T = new Uint16Array(N); for (let i = 0; i < N; i++) { g[i] = this.gs[i]; T[i] = Math.round(Math.log10(Math.max(this.Tg[i], 1)) * 1000); } gst.push([f, g, T]); }
        const broken = this.mode === 'free';
        if (passed && !broken && st.r > Math.max(0.6 * r0, 3 * Math.max(rp, 2))) break;       // sobrevivió y se aleja
        if (broken && tFb === null) tFb = this.fallbackTime() || 30 * Math.pow(Math.max(rp, 2), 1.5);
        if (broken && st.t - tPeri > (this.gas ? 5 : 1.3) * tFb) break;                    // ya volvieron los restos ligados (y con gas: disco y destello)
        if (onProg) onProg(f, passed, broken && tFb ? Math.log(1 + (st.t - tPeri)) / Math.log(1 + (this.gas ? 5 : 1.3) * tFb) : null);
        if (Date.now() - t0 > timeLimit) { cut = true; break; }
        const r = Math.max(st.r, 2);
        let dt = 0.01 * Math.pow(r, 1.5);
        if (broken) { // tiempo que se acelera; más despacio cuando vuelven los restos y se forma el disco
          const late = this.gas && tFb && st.t - tPeri > 0.7 * tFb;
          dt = Math.max(0.01 * Math.pow(Math.max(rp, 2), 1.5), (late ? 0.008 : 0.025) * (st.t - tPeri));
        }
        this.advance(dt, 400);
      }
      this.tPeri = tPeri; this.tFb = tFb;
      // 0 ligado, 1 escapa, 2 tragado, 3 sigue entero (para un cuerpo intacto, ligado/escapa no aplica)
      const fate = new Uint8Array(N), last = stats[stats.length - 1];
      const intact = last && last.com && last.extent < 2 * this.R;
      for (let i = 0; i < N; i++) fate[i] = !this.alive[i] ? 2 : intact ? 3 : (-this.pt[i] < 1 ? 0 : 1);
      return { frames, stats, com, fate, cut, intact, tPeri, tFb, gst };
    }
    // Posiciones en el marco local del cuerpo (ejes: hacia afuera del agujero, dirección de movimiento, normal).
    local() {
      const c = this.com(), N = this.N, out = new Float32Array(3 * N);
      if (!c) return { data: out, extent: 0 };
      const G = this.G || this.frameMetric(c);
      const ip = (u, v) => { let s = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += u[i] * G[3 * i + j] * v[j]; return s; };
      const norm = (v) => { const n = Math.sqrt(ip(v, v)); return v.map(x => x / n); };
      const e1 = norm(c.pos.slice());
      let vdir = (() => { const d = P.deriv([...c.pos, ...c.p], c.pt, this.a); return d.d.slice(0, 3); })();
      const pr = ip(vdir, e1); vdir = vdir.map((v, i) => v - pr * e1[i]);
      const e2 = norm(vdir);
      let e3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
      const q1 = ip(e3, e1), q2 = ip(e3, e2); e3 = norm(e3.map((v, i) => v - q1 * e1[i] - q2 * e2[i]));
      let ext = 0;
      for (let i = 0; i < N; i++) {
        if (!this.alive[i]) { out[3 * i] = NaN; continue; }
        const d = [this.x[3 * i] - c.pos[0], this.x[3 * i + 1] - c.pos[1], this.x[3 * i + 2] - c.pos[2]];
        out[3 * i] = ip(d, e1); out[3 * i + 1] = ip(d, e2); out[3 * i + 2] = ip(d, e3);
        ext = Math.max(ext, Math.hypot(out[3 * i], out[3 * i + 1], out[3 * i + 2]));
      }
      return { data: out, extent: ext };
    }
    stats() {
      let dead = 0, bound = 0, unb = 0;
      for (let i = 0; i < this.N; i++) { if (!this.alive[i]) dead++; else if (-this.pt[i] < 1) bound++; else unb++; }
      const c = this.com();
      const out = { t: this.t, r: c ? P.geom(c.pos[0], c.pos[1], c.pos[2], this.a).r : 0, dead: dead / this.N, bound: bound / this.N, unbound: unb / this.N, com: c ? c.pos : null };
      if (this.gs) {
        let sh = 0, dk = 0, tmax = 0;
        for (let i = 0; i < this.N; i++) if (this.alive[i]) { if (this.gs[i] === 1) sh++; else if (this.gs[i] === 2) dk++; if (this.gs[i]) tmax = Math.max(tmax, this.Tg[i]); }
        const dtS = this.t - this.tStat, Msec = this.Msun * 4.9255e-6;
        out.L = dtS > 0 ? this.Ediss * ((this.mBodyG || 0) / this.N) * 8.988e20 / (dtS * Msec) : 0;
        out.Ledd = out.L / (1.26e38 * this.Msun); out.shock = sh / this.N; out.disk = dk / this.N; out.Tmax = tmax; out.mdot = this.mdot;
        this.Ediss = 0; this.tStat = this.t;
      }
      return out;
    }
  }

  const api = { jacobiAxes, makeBody, relax, bodyParams, internalForces, massShellPt, pericenter, initialCoM, TidalSim };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TidalLib = api;

  // Protocolo del worker: { cmd:'precompute', o, maxFrames } → progreso y resultado final
  if (typeof self !== 'undefined' && typeof window === 'undefined' && typeof module === 'undefined') {
    self.onmessage = (e) => {
      const m = e.data;
      if (m.cmd !== 'precompute') return;
      try {
        const sim = new TidalSim(m.o);
        let lastP = 0;
        const res = sim.precompute(m.maxFrames || 1400, (f, passed, late) => { const n = Date.now(); if (n - lastP > 150) { lastP = n; self.postMessage({ type: 'prog', f, r: sim.comR(), passed, late, mode: sim.mode }); } }, m.timeLimit || 40000);
        const n = res.frames.length, N = sim.N, flat = new Float32Array(n * 3 * N);
        res.frames.forEach((fr, i) => flat.set(fr, i * 3 * N));
        const gState = new Uint8Array(n * N), gT = new Uint16Array(n * N), gFrom = res.gst.length ? res.gst[0][0] : n;
        for (const [f, g, T] of res.gst) { gState.set(g, f * N); gT.set(T, f * N); }
        self.postMessage({ type: 'done', gState, gT, gFrom, cut: res.cut, intact: res.intact, tPeri: res.tPeri, tFb: res.tFb, n, N, pos: flat, stats: res.stats, com: res.com, fate: res.fate, rt: sim.rt, peri: sim.com0.peri, R: sim.R, tdyn: sim.tdyn }, [flat.buffer, res.fate.buffer, gState.buffer, gT.buffer]);
      } catch (err) { self.postMessage({ type: 'error', msg: String(err && err.message || err) }); }
    };
  }
})(typeof self !== 'undefined' ? self : this);
