// Interior de la Tierra según PREM (Dziewonski y Anderson 1981, versión isótropa):
// densidad y velocidades sísmicas como polinomios en x = r/6371 por capa.
// Gravedad y presión se integran a partir de la densidad (equilibrio hidrostático).
// La temperatura NO está en PREM: es un perfil aproximado armado con valores publicados.
(function (root) {
'use strict';
const RE = 6371, G = 6.674e-11;
// [r_abajo, r_arriba, nombre, ρ (g/cm³), Vp (km/s), Vs (km/s), estado]
const L = [
  [0, 1221.5, 'Núcleo interno', [13.0885, 0, -8.8381], [11.2622, 0, -6.3640], [3.6678, 0, -4.4475], 'sólido'],
  [1221.5, 3480, 'Núcleo externo', [12.5815, -1.2638, -3.6426, -5.5281], [11.0487, -4.0362, 4.8023, -13.5732], [0], 'líquido'],
  [3480, 3630, 'Capa D″', [7.9565, -6.4761, 5.5283, -3.0807], [15.3891, -5.3181, 5.5242, -2.5514], [6.9254, 1.4672, -2.0834, 0.9783], 'sólido'],
  [3630, 5600, 'Manto inferior', [7.9565, -6.4761, 5.5283, -3.0807], [24.9520, -40.4673, 51.4832, -26.6419], [11.1671, -13.7818, 17.4575, -9.2777], 'sólido'],
  [5600, 5701, 'Manto inferior (base de la zona de transición)', [7.9565, -6.4761, 5.5283, -3.0807], [29.2766, -23.6027, 5.5242, -2.5514], [22.3459, -17.2473, -2.0834, 0.9783], 'sólido'],
  [5701, 5771, 'Zona de transición', [5.3197, -1.4836], [19.0957, -9.8672], [9.9839, -4.9324], 'sólido'],
  [5771, 5971, 'Zona de transición', [11.2494, -8.0298], [39.7027, -32.6166], [22.3512, -18.5856], 'sólido'],
  [5971, 6151, 'Manto superior', [7.1089, -3.8045], [20.3926, -12.2569], [8.9496, -4.4597], 'sólido'],
  [6151, 6346.6, 'Manto superior (astenosfera y litosfera)', [2.6910, 0.6924], [4.1875, 3.9382], [2.1519, 2.3481], 'sólido'],
  [6346.6, 6356, 'Corteza inferior', [2.900], [6.800], [3.900], 'sólido'],
  [6356, 6368, 'Corteza superior', [2.600], [5.800], [3.200], 'sólido'],
  [6368, 6371, 'Océano', [1.020], [1.450], [0], 'líquido'],
];
const poly = (c, x) => { let s = 0; for (let i = c.length - 1; i >= 0; i--) s = s * x + c[i]; return s; };
// below: en un salto, tomar la capa de abajo (r justo por debajo de la frontera)
function layerAt(r, below) { for (let i = 0; i < L.length; i++) { const l = L[i]; if (r < l[1] || (r === l[1] && below) || i === L.length - 1) return i; } return L.length - 1; }
function at(r, below) { const i = layerAt(r, below), l = L[i], x = r / RE; return { i, name: l[2], rho: poly(l[3], x), vp: poly(l[4], x), vs: poly(l[5], x), state: l[6] }; }

// tabla integrada: masa encerrada, gravedad y presión cada 1 km (de afuera hacia adentro para la presión)
const N = 6371 * 2, dr = RE / N, TM = new Float64Array(N + 1), TG = new Float64Array(N + 1), TP = new Float64Array(N + 1);
let I = 0;
(function build() {
  let M = 0;
  for (let k = 0; k < N; k++) { // Simpson por tramo, en metros y kg/m³
    const r0 = k * dr, r1 = r0 + dr, rm = r0 + dr / 2, f = (r) => 4 * Math.PI * (r * 1e3) ** 2 * at(r, r === r1 ? true : false).rho * 1000;
    const dM = (f(r0 + 1e-9) + 4 * f(rm) + f(r1 - 1e-9)) / 6 * dr * 1e3; M += dM; TM[k + 1] = M;
    const fi = (r) => (8 / 3) * Math.PI * (r * 1e3) ** 4 * at(r).rho * 1000; I += (fi(r0 + 1e-9) + 4 * fi(rm) + fi(r1 - 1e-9)) / 6 * dr * 1e3;
  }
  for (let k = 1; k <= N; k++) TG[k] = G * TM[k] / (k * dr * 1e3) ** 2;
  TP[N] = 0; for (let k = N; k > 0; k--) { const g0 = TG[k], g1 = TG[k - 1], rm = (k - 0.5) * dr; TP[k - 1] = TP[k] + at(rm).rho * 1000 * (g0 + g1) / 2 * dr * 1e3; }
})();
const lerp = (T, r) => { const u = Math.max(0, Math.min(N, r / dr)), k = Math.min(N - 1, Math.floor(u)), f = u - k; return T[k] + (T[k + 1] - T[k]) * f; };
const mass = (r) => lerp(TM, r), grav = (r) => lerp(TG, r), pres = (r) => lerp(TP, r); // kg, m/s², Pa

// Temperatura aproximada (K) por profundidad: nodos de geotermas publicadas; error de cientos de grados en lo profundo
const TT = [[0, 288], [35, 800], [100, 1600], [410, 1800], [660, 1900], [2700, 2600], [2891, 4000], [5150, 6000], [6371, 6100]];
function temp(depth) { for (let i = 1; i < TT.length; i++) if (depth <= TT[i][0]) { const a = TT[i - 1], b = TT[i]; return a[1] + (b[1] - a[1]) * (depth - a[0]) / (b[0] - a[0]); } return TT[TT.length - 1][1]; }

function sample(depth) { const r = RE - depth, a = at(r); return Object.assign(a, { r, depth, g: grav(r), P: pres(r), T: temp(depth), M: mass(r) }); }

// Rayos sísmicos: en un medio con capas esféricas se conserva p = r·sen(i)/v (Snell). Se avanza por el camino.
// Devuelve la lista de puntos [r, θ] y el ángulo de llegada a la superficie (o null si no vuelve).
function ray(takeoff, wave, ds = 4) {
  const vel = (r, below) => { const a = at(r, below); return wave === 'S' ? a.vs : a.vp; };
  let t = 0, r = RE - 10, th = 0, v = vel(r), p = r * Math.sin(takeoff) / v, down = true; const pts = [[r, th, 0]]; let last = 0;
  for (let k = 0; k < 60000; k++) {
    const v1 = vel(r), s = Math.min(1, p * v1 / r);
    if (v1 <= 0) return { pts, end: null, stop: r }; // la onda S no entra al líquido
    const h = Math.max(0.005, Math.min(ds, r * 0.03) * Math.max(0.08, Math.sqrt(1 - s * s))); // pasos más finos cerca del centro, donde el ángulo cambia rápido
    let rn = r + (down ? -1 : 1) * Math.sqrt(1 - s * s) * h; th += s * h / r; t += h / v1;
    if (down) { const vn = vel(Math.max(rn, 0.1)); if (vn > 0 && p * vn / Math.max(rn, 0.1) >= 1) { down = false; rn = r; } else if (vn <= 0) { pts.push([rn, th, t]); return { pts, end: null, stop: rn }; } }
    r = rn; if (k - last > 4 || r < 200) { pts.push([r, th, t]); last = k; }
    if (!down && r >= RE - 10) { pts.push([r, th, t]); return { pts, end: th, t, minR: Math.min(...pts.map((q) => q[0])) }; }
  }
  return { pts, end: null };
}

// Túnel a través de la Tierra: se suelta en reposo en la superficie y cae por el centro (sin rozamiento)
function tunnel() { let x = RE * 1e3 - 1, v = 0, t = 0; const h = 0.5;
  while (x > 0) { const a = grav(x / 1e3); v += a * h; x -= v * h; t += h; }
  return { half: t, vmax: v }; }

const api = { RE, G, L, at, layerAt, sample, mass, grav, pres, temp, ray, tunnel, TT, I: () => I };
if (typeof module !== 'undefined') module.exports = api; else root.GeoPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
