// Motor del sandbox de gravedad. Unidades: UA, años, masas solares (G = 4π²).
// Newton entre todos los pares + corrección post-newtoniana (1PN, partícula de prueba en Schwarzschild)
// cerca de agujeros negros, horizonte, choques con la ley de Leinhardt y Stewart (2012) y disrupción por marea.
(function (root) {
'use strict';
const G = 4 * Math.PI * Math.PI, C = 63241.077, AU = 1.495978707e11, MSUN = 1.989e30, YR = 3.15576e7, KMS = 4.74047; // 1 UA/año = 4,74 km/s
const RSUN = 0.00465047, REARTH = 4.2635e-5; // radios en UA
// densidades típicas (g/cm³) por tipo, para calcular el radio a partir de la masa
const TYPES = {
  estrella: { rho: 1.41, color: [1, .82, .45], glow: 1, n: 'Estrella' },
  enana_roja: { rho: 15, color: [1, .45, .25], glow: 1, n: 'Enana roja' },
  enana_blanca: { rho: 1e6, color: [.85, .9, 1], glow: 1, n: 'Enana blanca' },
  neutrones: { rho: 5e14, color: [.65, .78, 1], glow: 1, n: 'Estrella de neutrones' },
  agujero: { rho: 0, color: [0, 0, 0], glow: 0, n: 'Agujero negro' },
  gigante: { rho: 1.3, color: [.86, .72, .52], glow: 0, n: 'Gigante gaseoso' },
  hielo: { rho: 1.5, color: [.55, .8, .9], glow: 0, n: 'Gigante de hielo' },
  rocoso: { rho: 5.5, color: [.45, .6, .85], glow: 0, n: 'Planeta rocoso' },
  luna: { rho: 3.3, color: [.7, .7, .68], glow: 0, n: 'Luna' },
  asteroide: { rho: 2.5, color: [.55, .5, .45], glow: 0, n: 'Asteroide' },
  sonda: { rho: 0.3, color: [.9, .9, .95], glow: 0, n: 'Sonda' },
  fragmento: { rho: 3, color: [.75, .55, .4], glow: 0, n: 'Fragmento' },
};
const isStarLike = (t) => t === 'estrella' || t === 'enana_roja' || t === 'enana_blanca' || t === 'neutrones';
function radiusOf(b) {
  if (b.type === 'agujero') return 2 * G * b.m / (C * C);                 // radio de Schwarzschild
  if (b.type === 'estrella') return RSUN * Math.pow(Math.max(b.m, 0.08), 0.8); // relación masa-radio de la secuencia principal
  if (b.type === 'neutrones') return 12e3 / AU;
  if (b.type === 'enana_blanca') return 0.0126 * RSUN * Math.pow(Math.max(b.m, .2) / .6, -1 / 3);
  const rho = TYPES[b.type] ? TYPES[b.type].rho : 3;                       // R = (3M / 4πρ)^(1/3)
  return Math.cbrt(3 * b.m * MSUN / (4 * Math.PI * rho * 1000)) / AU;
}
let NEXT = 1;
function body(o) { const b = Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, type: 'rocoso', m: 3e-6, name: '' }, o); b.id = NEXT++; b.r = o.r || radiusOf(b); b.color = o.color || TYPES[b.type].color; return b; }

// Elementos orbitales → posición y velocidad relativas (plano de referencia x-z, "arriba" es y)
function fromElements(Mc, m, a, e, incDeg, OmDeg, varpiDeg, LDeg) {
  const d = Math.PI / 180, mu = G * (Mc + m), inc = incDeg * d, Om = OmDeg * d, w = (varpiDeg - OmDeg) * d, M0 = (LDeg - varpiDeg) * d;
  let E = M0; for (let k = 0; k < 30; k++) E -= (E - e * Math.sin(E) - M0) / (1 - e * Math.cos(E));
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = a * (1 - e * Math.cos(E));
  const p = a * (1 - e * e), h = Math.sqrt(mu * p);
  const xo = r * Math.cos(nu), yo = r * Math.sin(nu), vxo = -mu / h * Math.sin(nu), vyo = mu / h * (e + Math.cos(nu));
  const cO = Math.cos(Om), sO = Math.sin(Om), cw = Math.cos(w), sw = Math.sin(w), ci = Math.cos(inc), si = Math.sin(inc);
  const R = (x, y) => [x * (cO * cw - sO * sw * ci) - y * (cO * sw + sO * cw * ci), x * (sO * cw + cO * sw * ci) - y * (sO * sw - cO * cw * ci), x * (sw * si) + y * (cw * si)];
  const P = R(xo, yo), V = R(vxo, vyo);
  // eclíptica (X, Y, Z) → escena (x = X, y = Z, z = −Y) para que el plano de las órbitas quede horizontal
  return { x: P[0], y: P[2], z: -P[1], vx: V[0], vy: V[2], vz: -V[1] };
}
function circular(Mc, rad, ang, incDeg) { return fromElements(Mc, 0, rad, 0, incDeg || 0, 0, 0, ang); }

class World {
  constructor() { this.B = []; this.t = 0; this.events = []; this.maxN = 260; this.gr = true; this.collide = true; this.cstar = 1.9; this.lastDt = 0; this.substeps = 0; this.groups = 0; }
  add(o) { const b = o.id ? o : body(o); this.B.push(b); return b; }
  remove(b) { this.B = this.B.filter((x) => x !== b); }
  log(t, kind) { this.events.push({ t: this.t, text: t, kind }); if (this.events.length > 60) this.events.shift(); }
  // aceleraciones: Newton entre todos + 1PN de cada agujero negro (o cuerpo muy compacto y dominante) sobre los demás
  acc(B) {
    const n = B.length;
    for (const b of B) { b.ax = 0; b.ay = 0; b.az = 0; }
    for (let i = 0; i < n; i++) { const a = B[i];
      for (let j = i + 1; j < n; j++) { const b = B[j];
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(r2), f = G / (r2 * r);
        a.ax += f * b.m * dx; a.ay += f * b.m * dy; a.az += f * b.m * dz; b.ax -= f * a.m * dx; b.ay -= f * a.m * dy; b.az -= f * a.m * dz;
        if (this.gr) { // corrección relativista: el cuerpo liviano siente el campo de Schwarzschild del pesado
          const [S, P, sg] = a.m >= b.m ? [a, b, 1] : [b, a, -1];
          if (S.type === 'agujero' || S.type === 'neutrones' || S.m > 1e3) {
            const rx = -sg * dx, ry = -sg * dy, rz = -sg * dz, vx = P.vx - S.vx, vy = P.vy - S.vy, vz = P.vz - S.vz;
            const v2 = vx * vx + vy * vy + vz * vz, rv = rx * vx + ry * vy + rz * vz, GM = G * S.m, k = GM / (C * C * r2 * r);
            const A = 4 * GM / r - v2, Bv = 4 * rv;   // a_1PN = GM/(c²r³)[(4GM/r − v²) r + 4 (r·v) v]
            P.ax += k * (A * rx + Bv * vx); P.ay += k * (A * ry + Bv * vy); P.az += k * (A * rz + Bv * vz);
          } } } }
  }
  // paso adaptativo: una fracción del tiempo de caída libre y del tiempo de cruce entre los pares más cercanos
  dtMax() {
    const B = this.B, n = B.length; let dt = 1e9;
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = B[i], b = B[j];
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, r2 = dx * dx + dy * dy + dz * dz, r = Math.sqrt(r2);
      const dvx = b.vx - a.vx, dvy = b.vy - a.vy, dvz = b.vz - a.vz, v = Math.sqrt(dvx * dvx + dvy * dvy + dvz * dvz) + 1e-12;
      const tff = Math.sqrt(r2 * r / (G * (a.m + b.m))), tcr = Math.max(r - (a.r + b.r) * 0.5, r * 0.05) / v;
      dt = Math.min(dt, 0.02 * tff, 0.25 * tcr); }
    return dt;
  }
  // avanza "span" años con pasos de salto de rana (kick-drift-kick); devuelve el tiempo realmente avanzado
  advance(span, budget = 600) {
    let done = 0, steps = 0;
    while (done < span && steps < budget && this.B.length) {
      const h = Math.min(this.dtMax(), span - done); if (!(h > 0)) break;
      this.acc(this.B);
      for (const b of this.B) { b.vx += 0.5 * h * b.ax; b.vy += 0.5 * h * b.ay; b.vz += 0.5 * h * b.az; b.x += h * b.vx; b.y += h * b.vy; b.z += h * b.vz; }
      this.acc(this.B);
      for (const b of this.B) { b.vx += 0.5 * h * b.ax; b.vy += 0.5 * h * b.ay; b.vz += 0.5 * h * b.az; }
      this.t += h; done += h; steps++;
      this.interactions();
    }
    this.substeps = steps; this.lastDt = steps ? done / steps : 0;
    return done;
  }
  // choques, horizonte y marea
  interactions() {
    const B = this.B;
    for (let i = 0; i < B.length; i++) for (let j = i + 1; j < B.length; j++) {
      const a = B[i], b = B[j]; if (a.dead || b.dead) continue;
      const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const [Hv, L] = a.m >= b.m ? [a, b] : [b, a];
      // horizonte: lo que cruza 2GM/c² no vuelve
      if (Hv.type === 'agujero' && d < Hv.r + (L.type === 'agujero' ? L.r : 0)) { this.absorb(Hv, L); continue; }
      // disrupción por marea: el lado cercano es atraído más que el lejano; r_t ≈ R·(M/m)^(1/3)
      if (L.type !== 'agujero' && L.type !== 'neutrones' && Hv.m > 20 * L.m && Hv.m > 1e-4 && !L.fragment && !L.group) {
        const rt = 1.5 * L.r * Math.cbrt(Hv.m / L.m);
        if (d < rt && rt > Hv.r * 1.05 && this.B.length < this.maxN - 8) { this.tidal(Hv, L, d); continue; }
      }
      if (this.collide && d < a.r + b.r && Hv.type !== 'agujero') {
        // trozos del mismo choque que todavía se están separando no vuelven a chocar entre sí
        const rv = dx * (b.vx - a.vx) + dy * (b.vy - a.vy) + dz * (b.vz - a.vz);
        if (a.group && a.group === b.group && rv > 0) continue;
        if (a.fragment && b.fragment) { this.merge(a, b, ''); continue; }   // los escombros se reacumulan
        this.collision(a, b, d);
      }
    }
    if (B.some((b) => b.dead)) this.B = B.filter((b) => !b.dead);
  }
  absorb(H, L) {
    const M = H.m + L.m; H.vx = (H.m * H.vx + L.m * L.vx) / M; H.vy = (H.m * H.vy + L.m * L.vy) / M; H.vz = (H.m * H.vz + L.m * L.vz) / M; H.m = M; H.r = radiusOf(H); L.dead = true;
    this.log(`${L.name || TYPES[L.type].n} cruzó el horizonte de ${H.name || 'el agujero negro'}`, 'bh');
  }
  merge(a, b, why) {
    const M = a.m + b.m, big = a.m >= b.m ? a : b, sm = big === a ? b : a;
    big.x = (a.m * a.x + b.m * b.x) / M; big.y = (a.m * a.y + b.m * b.y) / M; big.z = (a.m * a.z + b.m * b.z) / M;
    big.vx = (a.m * a.vx + b.m * b.vx) / M; big.vy = (a.m * a.vy + b.m * b.vy) / M; big.vz = (a.m * a.vz + b.m * b.vz) / M;
    if (!isStarLike(big.type) && big.type !== 'agujero') { const v = big.r ** 3 + sm.r ** 3; big.m = M; big.r = Math.cbrt(v); } else { big.m = M; big.r = radiusOf(big); }
    if (big.type === 'fragmento' && sm.type !== 'fragmento') big.type = sm.type;
    big.fragment = big.fragment && sm.fragment; sm.dead = true;
    if (why) this.log(why, 'merge');
  }
  // Leinhardt y Stewart (2012): energía específica Q_R contra el umbral catastrófico Q*_RD
  collision(a, b, d) {
    const M = a.m + b.m, mu = a.m * b.m / M;
    const dvx = b.vx - a.vx, dvy = b.vy - a.vy, dvz = b.vz - a.vz, v = Math.sqrt(dvx * dvx + dvy * dvy + dvz * dvz);
    const vesc = Math.sqrt(2 * G * M / (a.r + b.r));
    const big = a.m >= b.m ? a : b, nm = (x) => x.name || TYPES[x.type].n;
    if (isStarLike(a.type) || isStarLike(b.type) || v < 1.05 * vesc) { this.merge(a, b, `${nm(a)} y ${nm(b)} se fusionaron (choque a ${fmtV(v)}, escape mutuo ${fmtV(vesc)})`); return; }
    const vSI = v * KMS * 1e3, Mkg = M * MSUN, QR = 0.5 * mu * MSUN * vSI * vSI / Mkg;
    const RC1 = Math.cbrt(3 * Mkg / (4 * Math.PI * 1000)), Qstar = this.cstar * 0.8 * Math.PI * 1000 * 6.674e-11 * RC1 * RC1;
    const q = QR / Qstar, flr = q < 1.8 ? 1 - 0.5 * q : 0.1 / Math.pow(1.8, -1.5) * Math.pow(q, -1.5);
    if (flr > 0.97) { this.merge(a, b, `${nm(a)} absorbió a ${nm(b)}: el choque no alcanzó para romper nada`); return; }
    // el resto se reparte en fragmentos que salen del centro de masa a velocidades cercanas a la de escape
    const cm = { x: (a.m * a.x + b.m * b.x) / M, y: (a.m * a.y + b.m * b.y) / M, z: (a.m * a.z + b.m * b.z) / M, vx: (a.m * a.vx + b.m * b.vx) / M, vy: (a.m * a.vy + b.m * b.vy) / M, vz: (a.m * a.vz + b.m * b.vz) / M };
    const Mlr = Math.max(flr, 0.02) * M, rest = M - Mlr, nf = Math.max(2, Math.min(10, this.maxN - this.B.length, Math.round(4 + 6 * Math.min(1, q / 2))));
    const type = big.type, name = big.name, grp = ++this.groups;
    a.dead = true; b.dead = true;
    const lr = body({ type, name: name ? name + ' (resto)' : '', m: Mlr, x: cm.x, y: cm.y, z: cm.z, vx: cm.vx, vy: cm.vy, vz: cm.vz, color: big.color, group: grp });
    this.B.push(lr);
    let px = 0, py = 0, pz = 0; const frs = [];
    const weights = Array.from({ length: nf }, (_, k) => Math.pow(k + 1, -1.6)), ws = weights.reduce((s, w) => s + w, 0);
    for (let k = 0; k < nf; k++) {
      const mk = rest * weights[k] / ws, th = Math.acos(2 * Math.random() - 1), ph = 2 * Math.PI * Math.random();
      const ux = Math.sin(th) * Math.cos(ph), uy = Math.sin(th) * Math.sin(ph) * 0.35, uz = Math.cos(th);
      const sp = vesc * (0.7 + 0.9 * Math.random()) + 0.25 * v * Math.random(), off = (lr.r + a.r * 0.3) * 1.6;
      const f = body({ type: 'fragmento', m: mk, x: cm.x + ux * off, y: cm.y + uy * off, z: cm.z + uz * off, vx: cm.vx + ux * sp, vy: cm.vy + uy * sp, vz: cm.vz + uz * sp, fragment: true, group: grp });
      px += mk * ux * sp; py += mk * uy * sp; pz += mk * uz * sp; frs.push(f);
    }
    // el resto mayor retrocede para conservar el momento total
    lr.vx -= px / Mlr; lr.vy -= py / Mlr; lr.vz -= pz / Mlr;
    this.B.push(...frs);
    this.log(`Choque a ${fmtV(v)} entre ${nm(a)} y ${nm(b)}: queda un resto del ${Math.round(flr * 100)} % y ${nf} fragmentos (Q/Q* = ${q.toFixed(2)})`, 'frag');
  }
  // marea: el cuerpo se estira a lo largo de la línea al cuerpo pesado; cada trozo conserva la velocidad del centro
  // más la diferencia de energía orbital por estar más cerca o más lejos (aproximación de la "energía congelada")
  tidal(H, L, d) {
    const ux = (L.x - H.x) / d, uy = (L.y - H.y) / d, uz = (L.z - H.z) / d, n = 9, nm = L.name || TYPES[L.type].n;
    const rvx = L.vx - H.vx, rvy = L.vy - H.vy, rvz = L.vz - H.vz, vr = Math.hypot(rvx, rvy, rvz) + 1e-9;
    L.dead = true; const grp = ++this.groups;
    for (let k = 0; k < n; k++) { const s = (k / (n - 1) * 2 - 1) * L.r * 1.2, dv = -G * H.m * s / (d * d) / vr;
      this.B.push(body({ type: isStarLike(L.type) ? 'fragmento' : L.type === 'gigante' || L.type === 'hielo' ? 'fragmento' : L.type, m: L.m / n, x: L.x + ux * s, y: L.y + uy * s, z: L.z + uz * s,
        vx: L.vx + rvx / vr * dv, vy: L.vy + rvy / vr * dv, vz: L.vz + rvz / vr * dv, fragment: true, group: grp, color: L.color, r: L.r / Math.cbrt(n) })); }
    this.log(`La marea de ${H.name || TYPES[H.type].n} despedazó a ${nm}: la parte cercana queda ligada y la lejana puede escapar`, 'tide');
  }
  // cuerpo dominante para un cuerpo dado: el que más lo atrae entre los más pesados que él
  primary(b) { let best = null, f = 0; for (const o of this.B) { if (o === b || o.m <= b.m) continue; const d2 = (o.x - b.x) ** 2 + (o.y - b.y) ** 2 + (o.z - b.z) ** 2, g = o.m / d2; if (g > f) { f = g; best = o; } } return best; }
  orbit(b) {
    const P = this.primary(b); if (!P) return null;
    const rx = b.x - P.x, ry = b.y - P.y, rz = b.z - P.z, vx = b.vx - P.vx, vy = b.vy - P.vy, vz = b.vz - P.vz, mu = G * (P.m + b.m);
    const r = Math.hypot(rx, ry, rz), v2 = vx * vx + vy * vy + vz * vz, E = v2 / 2 - mu / r, a = -mu / (2 * E);
    const hx = ry * vz - rz * vy, hy = rz * vx - rx * vz, hz = rx * vy - ry * vx, h2 = hx * hx + hy * hy + hz * hz, e = Math.sqrt(Math.max(0, 1 + 2 * E * h2 / (mu * mu)));
    const hill = a > 0 ? a * (1 - e) * Math.cbrt(b.m / (3 * P.m)) : null;
    return { P, r, v: Math.sqrt(v2), E, a, e, bound: E < 0, T: E < 0 ? Math.sqrt(a ** 3 / (P.m + b.m)) : null, vesc: Math.sqrt(2 * mu / r), hill, peri: a > 0 ? a * (1 - e) : h2 / mu / (1 + e) };
  }
  energy() { let K = 0, U = 0; const B = this.B; for (let i = 0; i < B.length; i++) { const a = B[i]; K += 0.5 * a.m * (a.vx ** 2 + a.vy ** 2 + a.vz ** 2); for (let j = i + 1; j < B.length; j++) { const b = B[j]; U -= G * a.m * b.m / Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z); } } return K + U; }
  momentum() { let x = 0, y = 0, z = 0; for (const b of this.B) { x += b.m * b.vx; y += b.m * b.vy; z += b.m * b.vz; } return [x, y, z]; }
  // pasa al sistema del centro de masa (para que la escena no se vaya de cuadro)
  recenter() { const M = this.B.reduce((s, b) => s + b.m, 0); if (!M) return; const p = this.momentum(); let cx = 0, cy = 0, cz = 0; for (const b of this.B) { cx += b.m * b.x; cy += b.m * b.y; cz += b.m * b.z; }
    for (const b of this.B) { b.vx -= p[0] / M; b.vy -= p[1] / M; b.vz -= p[2] / M; b.x -= cx / M; b.y -= cy / M; b.z -= cz / M; } }
}
function fmtV(v) { const k = v * KMS; return (k >= 1000 ? Math.round(k).toLocaleString('es-AR') : k.toLocaleString('es-AR', { maximumFractionDigits: 1 })) + ' km/s'; }

// ─── Presets ──────────────────────────────────────────────────────────────
// Planetas: a (UA), e, i (°), Ω (°), ϖ (°), L (°) aproximados para el 1/1/2000 (elementos de JPL); masas en M☉.
const PLANETS = [
  ['Mercurio', 1.660e-7, 0.38710, 0.20563, 7.005, 48.33, 77.46, 252.25, 'rocoso', [.6, .58, .55]],
  ['Venus', 2.448e-6, 0.72333, 0.00677, 3.395, 76.68, 131.60, 181.98, 'rocoso', [.92, .82, .6]],
  ['Tierra', 3.003e-6, 1.00000, 0.01671, 0.000, 0, 102.94, 100.46, 'rocoso', [.3, .55, .95]],
  ['Marte', 3.227e-7, 1.52368, 0.09340, 1.850, 49.56, 336.04, 355.45, 'rocoso', [.85, .45, .28]],
  ['Júpiter', 9.548e-4, 5.20260, 0.04849, 1.303, 100.46, 14.33, 34.40, 'gigante', [.86, .72, .52]],
  ['Saturno', 2.859e-4, 9.55491, 0.05551, 2.489, 113.67, 93.06, 49.94, 'gigante', [.9, .82, .6]],
  ['Urano', 4.366e-5, 19.21845, 0.04630, 0.773, 74.01, 173.01, 313.23, 'hielo', [.6, .85, .9]],
  ['Neptuno', 5.151e-5, 30.11039, 0.00899, 1.770, 131.78, 48.12, 304.88, 'hielo', [.35, .5, .95]],
];
function solar(w, n) { const S = w.add({ type: 'estrella', m: 1, name: 'Sol' });
  for (const p of PLANETS.slice(0, n)) { const st = fromElements(1, p[1], p[2], p[3], p[4], p[5], p[6], p[7]); w.add(Object.assign({ name: p[0], m: p[1], type: p[8], color: p[9] }, st)); }
  if (n >= 3) { const E = w.B.find((b) => b.name === 'Tierra'), st = circular(3.003e-6, 0.002570, 40, 5.1); w.add({ name: 'Luna', type: 'luna', m: 3.694e-8, x: E.x + st.x, y: E.y + st.y, z: E.z + st.z, vx: E.vx + st.vx, vy: E.vy + st.vy, vz: E.vz + st.vz }); }
  return S; }
const PRESETS = [
  { id: 'interior', n: 'Sistema solar interior', g: 'Sistema solar', why: 'El Sol con Mercurio, Venus, la Tierra con la Luna y Marte, en sus posiciones aproximadas del 1 de enero de 2000. Las órbitas son estables durante millones de años: cada planeta está lejos de la zona de influencia de los demás.',
    make: (w) => { solar(w, 4); return { span: 3, scale: 1.7, rate: 0.5 }; } },
  { id: 'completo', n: 'Sistema solar completo', g: 'Sistema solar', why: 'Los ocho planetas. Júpiter tiene más del doble de la masa de todos los demás juntos y domina la dinámica del sistema: su zona de influencia (esfera de Hill) mide ≈0,35 UA.',
    make: (w) => { solar(w, 8); return { span: 70, scale: 32, rate: 8 }; } },
  { id: 'estrella_pasa', n: 'Una estrella pasa cerca', g: 'Perturbaciones', why: 'Una estrella como el Sol atraviesa el sistema a 40 UA, a 20 km/s. Las órbitas exteriores se deforman o se rompen; los planetas interiores, muy ligados al Sol, casi no lo notan. Pasajes así de cercanos son rarísimos: uno cada miles de millones de años.',
    make: (w) => { solar(w, 8); const v = 20 / KMS; w.add({ name: 'Estrella intrusa', type: 'estrella', m: 1, x: -260, y: 4, z: 40, vx: v, vy: 0, vz: 0 }); return { span: 140, scale: 70, rate: 12, recenter: true }; } },
  { id: 'agujero_pasa', n: 'Un agujero negro atraviesa el sistema', g: 'Perturbaciones', why: 'Un agujero negro de 10 masas solares pasa a 4 UA del Sol a 60 km/s. Puede capturar planetas, expulsarlos del sistema o arrastrar al propio Sol. No necesita "tragar" nada para destruir el sistema: basta con su gravedad.',
    make: (w) => { solar(w, 8); const v = 60 / KMS; w.add({ name: 'Agujero negro', type: 'agujero', m: 10, x: -120, y: 0.5, z: 4, vx: v, vy: 0, vz: 0 }); return { span: 25, scale: 40, rate: 2, recenter: true }; } },
  { id: 'theia', n: 'Impacto gigante (Tea)', g: 'Choques', why: 'Un cuerpo del tamaño de Marte choca de costado contra la Tierra primitiva a ≈10 km/s, como en la hipótesis del origen de la Luna. Con la ley de Leinhardt y Stewart se calcula cuánto queda del cuerpo mayor y cuánto sale despedido; parte de los fragmentos queda en órbita.',
    make: (w) => { const s = w.add({ type: 'estrella', m: 1, name: 'Sol' }); const st = circular(1, 1, 0); const E = w.add(Object.assign({ name: 'Tierra primitiva', type: 'rocoso', m: 2.7e-6 }, st));
      const v = 10 / KMS; w.add({ name: 'Tea', type: 'rocoso', m: 3.2e-7, color: [.8, .5, .35], x: E.x + E.r * 18, y: E.y, z: E.z + E.r * 0.9, vx: E.vx - v, vy: E.vy, vz: E.vz }); return { span: 0.002, scale: 0.0012, rate: 0.00012, focus: E.id }; } },
  { id: 'fusion', n: 'Choque lento: fusión', g: 'Choques', why: 'Dos asteroides se tocan a menos que su velocidad de escape mutua: la gravedad los vuelve a juntar en un solo cuerpo. Así crecen los planetesimales.',
    make: (w) => { w.add({ type: 'estrella', m: 1, name: 'Sol' }); const st = circular(1, 2.5, 0); const A = w.add(Object.assign({ name: 'Asteroide A', type: 'asteroide', m: 5e-10 }, st));
      const Bm = 2e-10, rB = radiusOf({ type: 'asteroide', m: Bm }), ve = Math.sqrt(2 * G * (A.m + Bm) / (A.r + rB));
      w.add({ name: 'Asteroide B', type: 'asteroide', m: Bm, color: [.7, .6, .5], x: A.x + A.r * 6, y: A.y, z: A.z + A.r * 0.3, vx: A.vx - 0.5 * ve, vy: A.vy, vz: A.vz }); return { span: 0.05, scale: 0.0004, rate: 0.0006, focus: A.id }; } },
  { id: 'rotura', n: 'Choque rápido: fragmentación', g: 'Choques', why: 'Dos planetesimales de unos 1000 km chocan a 1,6 km/s, tres veces su velocidad de escape mutua: la energía por kilo del choque llega al umbral que dispersa la mitad de la masa. Queda un resto grande y una nube de fragmentos; algunos se vuelven a juntar y otros escapan.',
    make: (w) => { w.add({ type: 'estrella', m: 1, name: 'Sol' }); const st = circular(1, 2.5, 0); const A = w.add(Object.assign({ name: 'Planetesimal A', type: 'asteroide', m: 1e-9 }, st));
      const v = 1.6 / KMS; w.add({ name: 'Planetesimal B', type: 'asteroide', m: 6e-10, color: [.7, .6, .5], x: A.x + A.r * 10, y: A.y, z: A.z + A.r * 0.4, vx: A.vx - v, vy: A.vy, vz: A.vz }); return { span: 0.02, scale: 0.0006, rate: 0.00006, focus: A.id }; } },
  { id: 'troyanos', n: 'Troyanos de Júpiter', g: 'Órbitas especiales', why: 'En los puntos de Lagrange L4 y L5, 60° delante y detrás de Júpiter, la gravedad del Sol, la de Júpiter y el giro se compensan: los asteroides quedan oscilando alrededor de esos puntos. Hay más de 10 000 troyanos conocidos.',
    make: (w) => { w.add({ type: 'estrella', m: 1, name: 'Sol' }); const J = w.add(Object.assign({ name: 'Júpiter', type: 'gigante', m: 9.548e-4 }, circular(1, 5.2026, 0)));
      for (let k = 0; k < 40; k++) { const sgn = k % 2 ? 60 : -60, st = circular(1, 5.2026 * (1 + (Math.random() - .5) * 0.04), sgn + (Math.random() - .5) * 18, (Math.random() - .5) * 8); w.add(Object.assign({ type: 'asteroide', m: 1e-13, name: '', color: [.75, .65, .5] }, st)); }
      return { span: 150, scale: 9, rate: 6, trails: true }; } },
  { id: 'ocho', n: 'Tres cuerpos en figura ocho', g: 'Órbitas especiales', why: 'Una solución exacta del problema de tres cuerpos (Chenciner y Montgomery, 2000): tres estrellas iguales se persiguen por la misma curva en forma de ocho. Es estable, pero un empujoncito la vuelve caótica: probá agregarle un planeta.',
    make: (w) => { const L = 1, k = Math.sqrt(G * 1 / L), x1 = 0.97000436, y1 = -0.24308753, v3x = -0.93240737, v3y = -0.86473146;
      w.add({ name: 'Estrella 1', type: 'estrella', m: 1, x: x1 * L, z: y1 * L, vx: -v3x / 2 * k, vz: -v3y / 2 * k });
      w.add({ name: 'Estrella 2', type: 'estrella', m: 1, x: -x1 * L, z: -y1 * L, vx: -v3x / 2 * k, vz: -v3y / 2 * k, color: [1, .7, .45] });
      w.add({ name: 'Estrella 3', type: 'estrella', m: 1, x: 0, z: 0, vx: v3x * k, vz: v3y * k, color: [.8, .85, 1] }); return { span: 4, scale: 1.6, rate: 0.12, trails: true }; } },
  { id: 'tatooine', n: 'Planeta con dos soles', g: 'Órbitas especiales', why: 'Como Kepler-16: dos estrellas (0,69 y 0,20 masas solares) se orbitan cada 41 días y un planeta del tamaño de Saturno las rodea a 0,7 UA. Más cerca de unas 3 veces la separación de las estrellas, la órbita del planeta sería inestable.',
    make: (w) => { const m1 = 0.69, m2 = 0.20, a = 0.224, v = Math.sqrt(G * (m1 + m2) / a);
      w.add({ name: 'Estrella A', type: 'estrella', m: m1, x: -a * m2 / (m1 + m2), vz: -v * m2 / (m1 + m2) }); w.add({ name: 'Estrella B', type: 'enana_roja', m: m2, x: a * m1 / (m1 + m2), vz: v * m1 / (m1 + m2) });
      w.add(Object.assign({ name: 'Planeta', type: 'gigante', m: 3.2e-4 }, circular(m1 + m2, 0.7048, 30))); return { span: 2, scale: 1, rate: 0.08, trails: true }; } },
  { id: 's2', n: 'Estrellas junto a Sgr A*', g: 'Agujero negro', why: 'El agujero negro del centro de la galaxia (4,3 millones de masas solares) y la estrella S2, que pasa a 120 UA en su punto más cercano a 7700 km/s. Su órbita gira ≈12 minutos de arco por vuelta por la relatividad (precesión de Schwarzschild), como midió GRAVITY en 2020. Acá podés ver la elipse girando.',
    make: (w) => { w.add({ name: 'Sgr A*', type: 'agujero', m: 4.3e6 }); const a = 1031, e = 0.884;
      w.add(Object.assign({ name: 'S2', type: 'estrella', m: 14, color: [.75, .85, 1] }, fromElements(4.3e6, 14, a, e, 0, 0, 0, 180)));
      w.add(Object.assign({ name: 'S29', type: 'estrella', m: 10, color: [1, .85, .6] }, fromElements(4.3e6, 10, 1500, 0.97, 15, 40, 140, 190)));
      return { span: 200, scale: 1400, rate: 6, trails: true, gr: true }; } },
  { id: 'marea', n: 'Una estrella cae a un agujero negro', g: 'Agujero negro', why: 'Una estrella como el Sol se acerca a un agujero de un millón de masas solares. Pasa por dentro del radio de marea (≈0,47 UA) antes que por el horizonte (≈0,02 UA): la gravedad tira más fuerte de su lado cercano que del lejano y la despedaza.',
    make: (w) => { w.add({ name: 'Agujero negro', type: 'agujero', m: 1e6 }); w.add(Object.assign({ name: 'Estrella', type: 'estrella', m: 1 }, fromElements(1e6, 1, 60, 0.996, 0, 0, 0, 160))); return { span: 0.4, scale: 3, rate: 0.004, trails: true }; } },
  { id: 'honda', n: 'Asistencia gravitatoria', g: 'Órbitas especiales', why: 'Una sonda pasa detrás de Júpiter y sale con más velocidad respecto del Sol: le roba un poquito de energía orbital a Júpiter. Así llegaron las Voyager a los planetas exteriores.',
    make: (w) => { w.add({ type: 'estrella', m: 1, name: 'Sol' }); const J = w.add(Object.assign({ name: 'Júpiter', type: 'gigante', m: 9.548e-4 }, circular(1, 5.2026, 90)));
      const v = Math.sqrt(G / 5.2026); w.add({ name: 'Sonda', type: 'sonda', m: 1e-24, x: J.x - 0.35, y: 0, z: J.z - 0.6, vx: J.vx + 0.15 * v, vy: 0, vz: J.vz + 0.55 * v }); return { span: 4, scale: 3, rate: 0.12, trails: true, focus: J.id }; } },
  { id: 'vacio', n: 'Vacío: armalo vos', g: 'Crear', why: 'Una estrella sola. Agregá planetas, lunas, otra estrella o un agujero negro con "Agregar" y mirá qué pasa.',
    make: (w) => { w.add({ type: 'estrella', m: 1, name: 'Sol' }); return { span: 5, scale: 3, rate: 0.3 }; } },
  { id: 'vacio_bh', n: 'Vacío con agujero negro', g: 'Crear', why: 'Un agujero negro de 10 masas solares solo. Agregale planetas o estrellas y fijate dónde se vuelven inestables o se rompen.',
    make: (w) => { w.add({ type: 'agujero', m: 10, name: 'Agujero negro' }); return { span: 5, scale: 3, rate: 0.3 }; } },
];
const api = { G, C, AU, MSUN, YR, KMS, RSUN, REARTH, TYPES, radiusOf, body, fromElements, circular, World, PRESETS, PLANETS, fmtV };
if (typeof module !== 'undefined') module.exports = api; else root.GravPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
