// Física de Kerr en coordenadas Kerr-Schild cartesianas (G = c = M = 1).
// Eje de giro = z. Mismas fórmulas que el shader (shader.glsl) para poder testear en Node.
(function (root) {
  'use strict';

  // Geometría local: r de Boyer-Lindquist, f, vector nulo l_i y gradiente de r.
  function geom(x, y, z, a) {
    const a2 = a * a, R2 = x * x + y * y + z * z, w = R2 - a2;
    let r2 = 0.5 * (w + Math.sqrt(w * w + 4 * a2 * z * z));
    if (r2 < 1e-12) r2 = 1e-12;
    const r = Math.sqrt(r2), s = r2 + a2;
    const Q = r2 * r2 + a2 * z * z;
    const f = 2 * r2 * r / Q;
    const lx = (r * x + a * y) / s, ly = (r * y - a * x) / s, lz = z / r;
    const D = r2 + a2 * z * z / r2;
    const drx = x * r / D, dry = y * r / D, drz = z * s / (r * D);
    return { r, r2, s, Q, f, lx, ly, lz, drx, dry, drz };
  }

  // Ecuaciones de Hamilton para H = ½ g^{μν} p_μ p_ν (p_t = pt constante).
  // st = [x,y,z,px,py,pz]. Devuelve derivadas y dt/dλ.
  function deriv(st, pt, a) {
    const [x, y, z, px, py, pz] = st;
    const G = geom(x, y, z, a);
    const { r, r2, s, Q, f, lx, ly, lz } = G;
    const L = -pt + lx * px + ly * py + lz * pz;
    const dlx_dr = (x * s - (r * x + a * y) * 2 * r) / (s * s);
    const dly_dr = (y * s - (r * y - a * x) * 2 * r) / (s * s);
    const dlz_dr = -z / r2;
    const Lr = px * dlx_dr + py * dly_dr + pz * dlz_dr;
    const Lx = Lr * G.drx + (px * r - py * a) / s;
    const Ly = Lr * G.dry + (px * a + py * r) / s;
    const Lz = Lr * G.drz + pz / r;
    const fr = (6 * r2 * Q - 8 * r2 * r2 * r2) / (Q * Q);
    const fx = fr * G.drx, fy = fr * G.dry;
    const fz = fr * G.drz - 4 * r2 * r * a * a * z / (Q * Q);
    const hL2 = 0.5 * L * L, fL = f * L;
    return {
      d: [px - fL * lx, py - fL * ly, pz - fL * lz,
          fx * hL2 + fL * Lx, fy * hL2 + fL * Ly, fz * hL2 + fL * Lz],
      dt: -pt + fL, r
    };
  }

  function hamiltonian(st, pt, a) {
    const G = geom(st[0], st[1], st[2], a);
    const L = -pt + G.lx * st[3] + G.ly * st[4] + G.lz * st[5];
    return 0.5 * (-pt * pt + st[3] * st[3] + st[4] * st[4] + st[5] * st[5] - G.f * L * L);
  }

  function rk4(st, pt, a, h) {
    const add = (s, d, k) => s.map((v, i) => v + d[i] * k);
    const k1 = deriv(st, pt, a), k2 = deriv(add(st, k1.d, h / 2), pt, a);
    const k3 = deriv(add(st, k2.d, h / 2), pt, a), k4 = deriv(add(st, k3.d, h), pt, a);
    const out = st.map((v, i) => v + h / 6 * (k1.d[i] + 2 * k2.d[i] + 2 * k3.d[i] + k4.d[i]));
    return { st: out, dt: h / 6 * (k1.dt + 2 * k2.dt + 2 * k3.dt + k4.dt) };
  }

  // Paso adaptativo (idéntico al shader).
  function stepSize(r, rH, quality) {
    const k = (0.045 + 0.30 * smooth(12, 80, r)) / quality;
    let h = k * r;
    if (rH > 0) h = Math.min(h, Math.max(0.35 * Math.abs(r - rH) + 0.02, 0.02));
    return Math.max(h, 0.004);
  }
  function smooth(e0, e1, x) { const t = Math.min(Math.max((x - e0) / (e1 - e0), 0), 1); return t * t * (3 - 2 * t); }

  // ---- Vectores 4D (contravariantes) y métrica ----
  function lowerVec(v, pos, a) { // v = [t,x,y,z] -> covariante
    const G = geom(pos[0], pos[1], pos[2], a);
    const lv = v[0] + G.lx * v[1] + G.ly * v[2] + G.lz * v[3];
    return [-v[0] + G.f * lv, v[1] + G.f * G.lx * lv, v[2] + G.f * G.ly * lv, v[3] + G.f * G.lz * lv];
  }
  function dot4(u, v, pos, a) {
    const vl = lowerVec(v, pos, a);
    return u[0] * vl[0] + u[1] * vl[1] + u[2] * vl[2] + u[3] * vl[3];
  }
  function raise(p, pos, a) { // covariante -> contravariante
    const G = geom(pos[0], pos[1], pos[2], a);
    const L = -p[0] + G.lx * p[1] + G.ly * p[2] + G.lz * p[3];
    return [-p[0] + G.f * L, p[1] - G.f * G.lx * L, p[2] - G.f * G.ly * L, p[3] - G.f * G.lz * L];
  }

  function horizons(a) { const q = Math.sqrt(Math.max(1 - a * a, 0)); return { rp: 1 + q, rm: 1 - q }; }

  // Observador de momento angular cero (ZAMO): u_μ = -α ∇_μ t_BL. Solo fuera de r+.
  function zamo(pos, a) {
    const G = geom(pos[0], pos[1], pos[2], a);
    const Delta = G.r2 - 2 * G.r + a * a;
    if (Delta <= 0) return null;
    const c = -2 * G.r / Delta;
    const n = [1, c * G.drx, c * G.dry, c * G.drz];
    const nu = raise(n, pos, a);
    const N = n[0] * nu[0] + n[1] * nu[1] + n[2] * nu[2] + n[3] * nu[3];
    if (N >= 0) return null;
    const alpha = 1 / Math.sqrt(-N);
    return { u: nu.map(v => -alpha * v), alpha };
  }

  // Tétrada ortonormal: u y tres direcciones espaciales (adelante, derecha, arriba).
  function tetrad(u, pos, a, fwd, right, up) {
    const out = [];
    for (const d of [fwd, right, up]) {
      let v = [0, d[0], d[1], d[2]];
      const pu = dot4(v, u, pos, a);
      v = v.map((c, i) => c + pu * u[i]);
      for (const e of out) { const pe = dot4(v, e, pos, a); v = v.map((c, i) => c - pe * e[i]); }
      const n = Math.sqrt(dot4(v, v, pos, a));
      out.push(v.map(c => c / n));
    }
    return { u, eF: out[0], eR: out[1], eU: out[2] };
  }

  // Momento covariante inicial del rayo (trazado hacia atrás) para dirección local d=(dr,du,df).
  function initRay(T, pos, a, d) {
    const k = [0, 1, 2, 3].map(i => -T.u[i] + d[0] * T.eR[i] + d[1] * T.eU[i] + d[2] * T.eF[i]);
    return lowerVec(k, pos, a);
  }

  // Traza un rayo. Devuelve {fate:'hole'|'sky'|'disk'|'lost', ...}
  function traceRay(pos, p, a, opt = {}) {
    const { rp, rm } = horizons(a);
    const camR = geom(pos[0], pos[1], pos[2], a).r;
    const inside = camR < rp;
    const rEsc = Math.max(500, camR * 1.5), quality = opt.quality || 1;
    const diskIn = opt.diskIn ?? iscoR(a, true), diskOut = opt.diskOut ?? 0;
    let st = [pos[0], pos[1], pos[2], p[1], p[2], p[3]];
    const pt = p[0];
    // Un rayo que baja de la órbita de luz más interna ya no puede volver: queda capturado.
    // (Trazado hacia atrás en coordenadas entrantes, esos rayos vendrían del horizonte pasado.)
    const rCap = Math.max(photonR(a, true) * 0.995, rp * 1.001);
    let rPrev = camR, checked = false;
    const path = opt.path ? [st.slice(0, 3)] : null;
    let sweep = 0;
    const fin = (o) => { if (path) { o.path = path; o.sweep = sweep; o.rMin = path.reduce((m, q) => Math.min(m, geom(q[0], q[1], q[2], a).r), Infinity); } return o; };
    for (let i = 0; i < (opt.maxSteps || 4000); i++) {
      const r = geom(st[0], st[1], st[2], a).r;
      if (!checked && r < 4 && r < rPrev && r > rp) {
        checked = true;
        if (plunges(st, pt, a, r, rp)) return fin({ fate: 'hole', steps: i });
      }
      if (r < rCap && r < rPrev && (!inside || r > rp)) return fin({ fate: 'hole', steps: i });
      if (!inside && r < rp * 1.001) return fin({ fate: 'hole', steps: i });
      if (inside && r < rm + 0.002) return fin({ fate: 'hole', steps: i });
      if (r > rEsc || (r > 2000 && r > rPrev)) return fin({ fate: 'sky', st, pt, steps: i });
      rPrev = r;
      const d0 = deriv(st, pt, a).d, v = Math.hypot(d0[0], d0[1], d0[2]);
      const h = stepSize(r, rp, quality) / Math.max(1, v);
      const nx = rk4(st, pt, a, h).st;
      if (diskOut > 0 && st[2] * nx[2] < 0) {
        const t = st[2] / (st[2] - nx[2]);
        const cx = st[0] + t * (nx[0] - st[0]), cy = st[1] + t * (nx[1] - st[1]);
        const rc = Math.sqrt(Math.max(cx * cx + cy * cy - a * a, 0));
        if (rc >= diskIn && rc <= diskOut) {
          const pc = st.slice(3).map((v, j) => v + t * (nx[3 + j] - v));
          if (path) path.push([cx, cy, 0]);
          return fin({ fate: 'disk', r: rc, g: diskRedshift(cx, cy, pc, pt, a), steps: i });
        }
      }
      if (path) {
        const n0 = Math.hypot(st[0], st[1], st[2]), n1 = Math.hypot(nx[0], nx[1], nx[2]);
        sweep += Math.acos(Math.max(-1, Math.min(1, (st[0] * nx[0] + st[1] * nx[1] + st[2] * nx[2]) / (n0 * n1))));
        path.push(nx.slice(0, 3));
      }
      st = nx;
    }
    return fin({ fate: 'lost' });
  }

  // ¿El rayo, bajando desde r, llega al horizonte sin punto de retorno?
  // Usa las constantes E, L, Q (Carter) y revisa que R(r') > 0 en (r+, r).
  function plunges(st, pt, a, r, rp) {
    const [x, y, z, px, py, pz] = st;
    const E = -pt, L = x * py - y * px;
    const c = z / r, s2 = Math.max(1 - c * c, 1e-9), sn = Math.sqrt(s2);
    const pth = (c / sn) * (x * px + y * py) - r * sn * pz;
    const Q = pth * pth + c * c * (-a * a * E * E + L * L / s2);
    for (let k = 1; k <= 16; k++) {
      const q = rp + (r - rp) * k / 16;
      const A = (q * q + a * a) * E - a * L, Dl = q * q - 2 * q + a * a;
      if (A * A - Dl * (Q + (L - a * E) ** 2) <= 0) return false;
    }
    return true;
  }

  // Factor g = ν_obs/ν_emit para el disco (órbitas circulares prógradas de Kepler).
  function diskRedshift(x, y, p, pt, a) {
    const G = geom(x, y, 0, a);
    const r = G.r, Om = 1 / (Math.pow(r, 1.5) + a);
    const lphi = -y * G.lx + x * G.ly;
    const gtt = -1 + G.f, gtp = G.f * lphi, gpp = x * x + y * y + G.f * lphi * lphi;
    const ut = 1 / Math.sqrt(-(gtt + 2 * Om * gtp + Om * Om * gpp));
    const pu = ut * (pt + Om * (-y * p[0] + x * p[1]));
    return 1 / pu;
  }

  // ---- Radios característicos (ecuatoriales, M=1) ----
  function iscoR(a, prograde) {
    const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a));
    const z2 = Math.sqrt(3 * a * a + z1 * z1);
    return 3 + z2 + (prograde ? -1 : 1) * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2));
  }
  function photonR(a, prograde) { return 2 * (1 + Math.cos(2 / 3 * Math.acos(prograde ? -a : a))); }
  function criticalB(a, prograde) {
    return prograde ? -a + 6 * Math.cos(Math.acos(-a) / 3) : a + 6 * Math.cos(Math.acos(a) / 3);
  }
  function circE(r, a) { const s = Math.sqrt(r); return (r * s - 2 * s + a) / (Math.pow(r, 0.75) * Math.sqrt(r * s - 3 * s + 2 * a)); }
  function circL(r, a) { const s = Math.sqrt(r); return (r * r - 2 * a * s + a * a) / (Math.pow(r, 0.75) * Math.sqrt(r * s - 3 * s + 2 * a)); }
  function circOm(r, a) { return 1 / (Math.pow(r, 1.5) + a); }

  // Perfil de temperatura Novikov-Thorne / Page-Thorne (integración numérica).
  // Devuelve {rIn, rOut, Tmax (K), table: T(r)/Tmax en n puntos uniformes en r, eta}.
  const CGS = { G: 6.674e-8, c: 2.998e10, Msun: 1.989e33, sigma: 5.670e-5 };
  function diskProfile(a, mdotEdd, Msun, rOut, n = 64) {
    const rIn = iscoR(a, true);
    const eta = 1 - circE(rIn, a);
    const Ledd = 1.26e38 * Msun;
    const Mdot = mdotEdd * Ledd / (eta * CGS.c * CGS.c);
    const M = Msun * CGS.Msun;
    const scale = Mdot * Math.pow(CGS.c, 6) / (CGS.G * CGS.G * M * M);
    const F = (r) => { // F̃ con Ṁ=M=1
      const N = 400, dr = (r - rIn) / N;
      let I = 0;
      const integrand = (q) => {
        const e = 1e-4 * q;
        const Lr = (circL(q + e, a) - circL(q - e, a)) / (2 * e);
        return (circE(q, a) - circOm(q, a) * circL(q, a)) * Lr;
      };
      for (let i = 0; i < N; i++) { const q = rIn + (i + 0.5) * dr; I += integrand(q) * dr; }
      const e = 1e-4 * r;
      const Omr = (circOm(r + e, a) - circOm(r - e, a)) / (2 * e);
      const EOL = circE(r, a) - circOm(r, a) * circL(r, a);
      return (1 / (4 * Math.PI * r)) * (-Omr / (EOL * EOL)) * I;
    };
    const temps = [];
    let Tmax = 0, rPeak = rIn;
    for (let i = 0; i < n; i++) {
      const r = rIn + (rOut - rIn) * i / (n - 1);
      const T = i === 0 ? 0 : Math.pow(Math.max(F(r), 0) * scale / CGS.sigma, 0.25);
      temps.push(T);
      if (T > Tmax) { Tmax = T; rPeak = r; }
    }
    return { rIn, rOut, Tmax, rPeak, eta, table: temps.map(T => T / Tmax) };
  }

  // ---- Embudo: rodaja ecuatorial (t de Boyer-Lindquist = constante) metida en espacio plano ----
  // r = r+ + u²  (evita la singularidad integrable en el horizonte). Devuelve muestras {r, R, z, ok}.
  function embedding(a, rMax, n = 400) {
    const { rp, rm } = horizons(a), dl = rp - rm;
    const Rc = (r) => Math.sqrt(r * r + a * a + 2 * a * a / r);
    const dRdr = (r) => (r - a * a / (r * r)) / Rc(r);
    const integrand = (u) => { // dz/du
      const r = rp + u * u, v = r * r / (u * u + dl) - u * u * dRdr(r) ** 2;
      return { v, d: v > 0 ? 2 * Math.sqrt(v) : 0 };
    };
    const uMax = Math.sqrt(rMax - rp), out = [];
    let z = 0, prev = integrand(1e-9).d;
    out.push({ r: rp, R: Rc(rp), z: 0, ok: true });
    for (let k = 1; k <= n; k++) {
      const u0 = uMax * (k - 1) / n, u1 = uMax * k / n, mid = integrand(0.5 * (u0 + u1)), e = integrand(u1);
      z += (u1 - u0) * (prev + 4 * mid.d + e.d) / 6; prev = e.d;
      const r = rp + u1 * u1;
      out.push({ r, R: Rc(r), z, ok: e.v > 0 && mid.v > 0 });
    }
    return out;
  }
  // Distancia medida con regla, en el ecuador, entre r1 < r2 (fuera del horizonte).
  function properDist(a, r1, r2, n = 2000) {
    const { rp, rm } = horizons(a), dl = rp - rm;
    const f = (u) => { const r = rp + u * u; return 2 * r / Math.sqrt(u * u + dl); };
    const u1 = Math.sqrt(Math.max(r1 - rp, 0)), u2 = Math.sqrt(r2 - rp), h = (u2 - u1) / n;
    let s = f(u1) + f(u2);
    for (let k = 1; k < n; k++) s += (k % 2 ? 4 : 2) * f(u1 + k * h);
    return s * h / 3;
  }

  // Radio del pericentro de una geodésica temporal (∞ si no hay; 0 si cae).
  function pericenter(pos, p, pt, a, rStart) {
    const [x, y, z] = pos, [px, py, pz] = p;
    const r = geom(x, y, z, a).r;
    const E = -pt, L = x * py - y * px;
    const c = z / r, s2 = Math.max(1 - c * c, 1e-12), sn = Math.sqrt(s2);
    const pth = (c / sn) * (x * px + y * py) - r * sn * pz;
    const Q = pth * pth + c * c * (a * a * (1 - E * E) + L * L / s2);
    const R = (q) => { const A = E * (q * q + a * a) - a * L; return A * A - (q * q - 2 * q + a * a) * (q * q + (L - a * E) ** 2 + Q); };
    const rp = horizons(a).rp;
    // Barrido fino (logarítmico) desde rStart hacia el horizonte buscando la primera raíz de R.
    const n = 3000, lr0 = Math.log(rStart), lr1 = Math.log(rp * 1.0001);
    let prevQ = rStart, minV = Infinity, minI = -1;
    const qs = (i) => Math.exp(lr0 + (lr1 - lr0) * i / n);
    const root = (hiQ, loQ) => { let lo = loQ, hi = hiQ; for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (R(m) < 0) lo = m; else hi = m; } return hi; };
    for (let i = 1; i <= n; i++) {
      const q = qs(i), v = R(q);
      if (v < 0) return root(prevQ, q);
      if (v < minV) { minV = v; minI = i; }
      prevQ = q;
    }
    // Zona prohibida más angosta que el barrido: afinar el mínimo de R (sección áurea).
    let A = qs(Math.max(minI - 1, 0)), B = qs(Math.min(minI + 1, n));
    const g = 0.6180339887;
    for (let i = 0; i < 80; i++) { const c = B - g * (B - A), d = A + g * (B - A); if (R(c) < R(d)) B = d; else A = c; }
    const qm = 0.5 * (A + B);
    if (R(qm) < 0) return root(qs(Math.max(minI - 1, 0)), qm);
    return 0;
  }

  // Estado inicial del centro de masa: E=1 (parabólica), pericentro rpTarget, inclinación incl (rad).
  function initialCoM(a, rpTarget, incl, r0, phi0 = 0) {
    const pos = [r0 * Math.cos(phi0), r0 * Math.sin(phi0), 0];
    const z = zamo(pos, a);
    const rhat = [Math.cos(phi0), Math.sin(phi0), 0];
    const that = [-Math.sin(phi0) * Math.cos(incl), Math.cos(phi0) * Math.cos(incl), Math.sin(incl)];
    const T = tetrad(z.u, pos, a, rhat, that, [0, 0, 1]);
    const build = (v, al) => {
      const g = 1 / Math.sqrt(1 - v * v);
      const u = [0, 1, 2, 3].map(i => g * (z.u[i] + v * (-Math.cos(al) * T.eF[i] + Math.sin(al) * T.eR[i])));
      return lowerVec(u, pos, a);
    };
    const solveV = (al) => { let lo = 0, hi = 0.999; for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (-build(m, al)[0] < 1) lo = m; else hi = m; } return 0.5 * (lo + hi); };
    const peri = (al) => { const p = build(solveV(al), al); return pericenter(pos, [p[1], p[2], p[3]], p[0], a, r0 * 0.999); };
    let lo = 0, hi = Math.PI / 2;
    for (let i = 0; i < 50; i++) { const m = 0.5 * (lo + hi); if (peri(m) < rpTarget) lo = m; else hi = m; }
    let al = 0.5 * (lo + hi);
    // Si el pericentro pedido está dentro de la zona de captura, no existe esa órbita: el cuerpo cae.
    if (peri(al) > 1.1 * rpTarget) al = lo * 0.9;
    const p = build(solveV(al), al);
    return { pos, p: [p[1], p[2], p[3]], pt: p[0], peri: peri(al) };
  }


  // ---------------- Órbitas de partículas (etapa 3) ----------------
  // Velocidad de la órbita circular ecuatorial medida por el observador ZAMO (Bardeen et al. 1972).
  function vCirc(r, a) { // a con signo: >0 a favor del giro
    const D = r * r - 2 * r + a * a; if (D <= 0) return NaN;
    return (r * r - 2 * a * Math.sqrt(r) + a * a) / (Math.sqrt(D) * (Math.pow(r, 1.5) + a));
  }
  // Lanza desde (r0,0,0) con velocidad k·v_circ, ángulo psi (rad, + hacia afuera), plano inclinado incl, sentido dir (+1/-1).
  function launch(a, r0, k, psi, incl, dir) {
    const pos = [Math.sqrt(r0 * r0 + a * a), 0, 0], z = zamo(pos, a);   // en el ecuador, r de BL = sqrt(x² - a²)
    const that = [0, dir * Math.cos(incl), dir * Math.sin(incl)];
    // primero la dirección tangencial (∂φ puro, ortogonal al ZAMO), después la radial
    const T0 = tetrad(z.u, pos, a, that, [1, 0, 0], [0, 0, 1]), T = { u: T0.u, eR: T0.eF, eF: T0.eR };
    let v = k * vCirc(r0, dir * a * Math.cos(incl));
    if (!isFinite(v)) v = 0;
    v = Math.min(v, 0.995);
    const g = 1 / Math.sqrt(1 - v * v);
    const u = [0, 1, 2, 3].map(i => g * (z.u[i] + v * (Math.cos(psi) * T.eR[i] + Math.sin(psi) * T.eF[i])));
    const p = lowerVec(u, pos, a);
    return { st: [...pos, p[1], p[2], p[3]], pt: p[0], v };
  }
  // Paso de una partícula en tiempo coordenado (RK4), con paso propio.
  function orbitStep(st, pt, a, dt) {
    let rem = dt, guard = 0;
    const D = (s) => { const d = deriv(s, pt, a); return d.d.map(v => v / d.dt); };
    const add = (s, d, k) => s.map((v, j) => v + d[j] * k);
    while (rem > 1e-12 && guard++ < 5000) {
      const r = geom(st[0], st[1], st[2], a).r;
      const h = Math.min(rem, Math.max(0.004, Math.min(0.02 * Math.pow(r, 1.5), 0.04 * r)));
      const k1 = D(st), k2 = D(add(st, k1, h / 2)), k3 = D(add(st, k2, h / 2)), k4 = D(add(st, k3, h));
      for (let j = 0; j < 6; j++) st[j] += h / 6 * (k1[j] + 2 * k2[j] + 2 * k3[j] + k4[j]);
      rem -= h;
      if (geom(st[0], st[1], st[2], a).r < horizons(a).rp * 1.002) return 'hole';
    }
    return 'ok';
  }
  // Ajusta la velocidad (bisección) para que el pericentro quede justo al borde de la captura → zoom-whirl.
  function zoomWhirlK(a, r0, incl, dir) {
    const peri = (k) => { const L = launch(a, r0, k, 0, incl, dir); return pericenter(L.st.slice(0, 3), L.st.slice(3), L.pt, a, r0 * 0.999); };
    let lo = 0.05, hi = 1; // lo cae, hi orbita
    if (peri(hi) === 0) return null;
    for (let i = 0; i < 60; i++) { const m = 0.5 * (lo + hi); if (peri(m) === 0) lo = m; else hi = m; }
    return hi * (1 + 2e-6);
  }

  // ---------------- Proceso de Penrose ----------------
  // Partícula de masa 1 llega desde lejos (E=1) con pericentro rt dentro de la ergosfera; en su punto de retorno se parte:
  // un fotón sale hacia atrás (contra el giro) con energía negativa y cae; el resto (masa m2) escapa con más energía.
  function penrose(a, frac = 0.8) {
    const rmb = 2 - a + 2 * Math.sqrt(1 - a);
    if (rmb >= 1.98) return { ok: false, reason: 'giro', aMin: 2 * Math.SQRT2 - 2 };
    const rt = rmb + 0.45 * (2 - rmb);
    const c = initialCoM(a, rt, 0, 40, 0);
    let st = [...c.pos, ...c.p], prevR = Infinity, path0 = [st.slice(0, 3)];
    for (let i = 0; i < 200000; i++) {
      const r = geom(st[0], st[1], st[2], a).r;
      if (r > prevR) break;
      prevR = r;
      const h = Math.max(0.0005, Math.min(0.01 * r, 0.5));
      st = rk4(st, c.pt, a, h).st;
      if (i % 4 === 0) path0.push(st.slice(0, 3));
    }
    const pos = st.slice(0, 3), p0 = [c.pt, st[3], st[4], st[5]];
    const z = zamo(pos, a);
    const rh = pos.map(v => v / Math.hypot(...pos)), ph = [-rh[1], rh[0], 0];
    const T = tetrad(z.u, pos, a, rh, ph, [0, 0, 1]);
    const kh = [0, 1, 2, 3].map(i => z.u[i] - T.eR[i]);       // fotón hacia -φ (contra el giro)
    const kl = lowerVec(kh, pos, a);
    const p0k = p0[0] * kh[0] + p0[1] * kh[1] + p0[2] * kh[2] + p0[3] * kh[3];   // p0·k (<0)
    const eps = frac / (-2 * p0k);
    const p1 = kl.map(v => eps * v);
    const p2 = p0.map((v, i) => v - p1[i]);
    const m2sq = -2 * hamiltonian([...pos, p2[1], p2[2], p2[3]], p2[0], a);
    const E = (p) => -p[0], L = (p) => pos[0] * p[2] - pos[1] * p[1];
    const ergoIn = geom(...pos, a).f > 1;
    // seguir a los dos pedazos
    const follow = (p, maxR) => {
      let s = [...pos, p[1], p[2], p[3]], pts = [s.slice(0, 3)], fate = 'lost';
      for (let i = 0; i < 200000; i++) {
        const r = geom(s[0], s[1], s[2], a).r;
        if (r < horizons(a).rp * 1.002) { fate = 'hole'; break; }
        if (r > maxR) { fate = 'out'; break; }
        const h = Math.max(0.0005, Math.min(0.01 * r, 0.5));
        s = rk4(s, p[0], a, h).st;
        if (i % 4 === 0) pts.push(s.slice(0, 3));
      }
      pts.push(s.slice(0, 3));
      return { pts, fate };
    };
    const f1 = follow(p1, 60), f2 = follow(p2, 40);
    return { ok: true, a, rt, split: pos, rSplit: geom(...pos, a).r, ergoIn, E0: E(p0), L0: L(p0), E1: E(p1), L1: L(p1), E2: E(p2), L2: L(p2), m2: Math.sqrt(Math.max(m2sq, 0)),
      path0, path1: f1.pts, fate1: f1.fate, path2: f2.pts, fate2: f2.fate, eps };
  }

  // ---------------- Lo que ve alguien lejos (etapa 4) ----------------
  // h(r) = ∫ 2r/Δ dr  (t_KS = t_BL + h),  r* = r + h  (coordenada tortuga). Para a=0: h = 2 ln(r/2 - 1).
  function hKS(r, a) {
    const { rp, rm } = horizons(a), d = rp - rm;
    if (d < 1e-9) return 0;
    return (2 * rp / d) * Math.log(Math.abs(r / rp - 1)) - (rm > 1e-9 ? (2 * rm / d) * Math.log(Math.abs(r / rm - 1)) : 0);
  }
  // Historia de la sonda: [[tau, tKS, r], ...]. Observador lejano quieto en rObs, sobre la línea radial.
  // Devuelve, para cada instante del observador (tiempo propio desde que la suelta), qué tau de la sonda ve y con qué g.
  // Exacto sin giro (rayos radiales); con giro usa los rayos radiales principales (aproximado).
  function farView(hist, a, rObs, alpha0) {
    const hO = hKS(rObs, a), aObs = Math.sqrt(Math.max(1 - 2 / rObs, 1e-9)), rpH = horizons(a).rp;
    // solo la luz emitida fuera del horizonte puede llegar al observador
    const cut = hist.findIndex(h => h[2] <= rpH * 1.0000001);
    hist = cut > 1 ? hist.slice(0, cut) : hist;
    const X = hist.map(([tau, t, r]) => t - r - 2 * hKS(r, a));       // "fase de llegada" de cada emisión
    const Xnow = (tNow) => tNow - rObs - 2 * hO;
    const seen = (tNow) => {                                          // tau visto cuando la sonda está en tNow
      const x = Xnow(tNow);
      if (x <= X[0]) return { tau: hist[0][0] + alpha0 * (x - X[0]), g: alpha0 / aObs, before: true };
      let lo = 0, hi = X.length - 1;
      if (x >= X[hi]) {   // cola cerca del horizonte: se apaga como e^(-κ t), κ = gravedad superficial
        const kap = (rpH - horizons(a).rm) / (4 * rpH), L = hist[hi], Lp = hist[Math.max(hi - 1, 0)];
        const v = (Lp[2] - L[2]) / Math.max(L[0] - Lp[0], 1e-12);
        const tc = L[0] + Math.max(L[2] - rpH, 0) / Math.max(v, 1e-9);
        const tau = tc - (tc - L[0]) * Math.exp(-kap * (x - X[hi]));
        return { tau, g: kap * (tc - tau) / aObs, tail: true };
      }
      while (hi - lo > 1) { const m = (lo + hi) >> 1; if (X[m] <= x) lo = m; else hi = m; }
      const f = (x - X[lo]) / (X[hi] - X[lo]);
      const tau = hist[lo][0] + f * (hist[hi][0] - hist[lo][0]);
      const g = (hist[hi][0] - hist[lo][0]) / (X[hi] - X[lo]) / aObs;   // dτ_emisión / dτ_observador
      return { tau, g };
    };
    return { seen, X, aObs };
  }

  const api = { hKS, farView, pericenter, initialCoM, vCirc, launch, orbitStep, zoomWhirlK, penrose, embedding, properDist, geom, deriv, hamiltonian, rk4, stepSize, lowerVec, raise, dot4, horizons, zamo, tetrad,
    initRay, traceRay, plunges, diskRedshift, iscoR, photonR, criticalB, circE, circL, circOm, diskProfile, CGS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KerrPhys = api;
})(this);
