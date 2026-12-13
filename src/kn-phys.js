// Agujero de Kerr-Newman (con giro a y carga Q), unidades G = c = M = 1 (y 4πε₀ = 1 para la carga).
(function (root) {
'use strict';
const ok = (a, Q) => a * a + Q * Q <= 1;
const rPlus = (a, Q) => 1 + Math.sqrt(Math.max(0, 1 - a * a - Q * Q)), rMinus = (a, Q) => 1 - Math.sqrt(Math.max(0, 1 - a * a - Q * Q));
const ergo = (a, Q, th) => 1 + Math.sqrt(Math.max(0, 1 - Q * Q - a * a * Math.cos(th) ** 2));
// Constantes de las órbitas de fotones esféricas (de R(r) = 0 y R'(r) = 0 con E = 1): ξ = L/E, η = Carter/E²
function photon(r, a, Q) { const D = r * r - 2 * r + a * a + Q * Q, p = 2 * r * D / (r - 1), xi = (r * r + a * a - p) / a, K = 2 * r * p / (r - 1); return { xi, eta: K - (xi - a) ** 2 }; }
// Contorno de la sombra visto desde lejos con inclinación i (0 = desde el polo): puntos [α, β] en unidades de M
function shadow(a, Q, inc) {
  inc = Math.max(1e-3, Math.min(Math.PI / 2, inc));
  if (a < 1e-3) { const rp = (3 + Math.sqrt(9 - 8 * Q * Q)) / 2, b = rp * rp / Math.sqrt(rp * rp - 2 * rp + Q * Q), pts = []; for (let k = 0; k <= 240; k++) { const t = 2 * Math.PI * k / 240; pts.push([b * Math.cos(t), b * Math.sin(t)]); } return pts; }
  const s = Math.sin(inc), c = Math.cos(inc), ro = photonOrbits(a, Q);
  if (inc < 0.12 || ro.length < 2) { // casi desde el polo: un círculo de radio √(η + a²) en la órbita con ξ = 0
    let lo2 = ro[0] || 1.5, hi2 = ro[1] || 4.5; for (let j = 0; j < 80; j++) { const m = (lo2 + hi2) / 2; if (photon(lo2, a, Q).xi * photon(m, a, Q).xi <= 0) hi2 = m; else lo2 = m; }
    const ph = photon((lo2 + hi2) / 2, a, Q), R = Math.sqrt(ph.eta + a * a), pts = []; for (let k = 0; k <= 240; k++) { const t = 2 * Math.PI * k / 240; pts.push([R * Math.cos(t), R * Math.sin(t)]); } return pts; }
  const up = [], lo = [], n = 3000;
  for (let k = 0; k <= n; k++) { const r = ro[0] + (ro[1] - ro[0]) * (1 - Math.cos(Math.PI * k / n)) / 2; if (Math.abs(r - 1) < 1e-9) continue; const { xi, eta } = photon(r, a, Q); // solo la región de órbitas de luz, con más puntos en los bordes
    const b2 = eta + a * a * c * c - xi * xi * (c * c) / (s * s); if (b2 < 0) continue; const al = -xi / s, be = Math.sqrt(b2); up.push([al, be]); lo.push([al, -be]); }
  up.sort((p, q) => p[0] - q[0]); lo.sort((p, q) => q[0] - p[0]); return up.concat(lo);
}
// órbitas circulares de luz en el ecuador (η = 0): la que gira a favor y la que va en contra
function photonOrbits(a, Q) { if (a < 1e-3) return [(3 + Math.sqrt(9 - 8 * Q * Q)) / 2]; const f = (r) => photon(r, Math.max(a, 1e-6), Q).eta, roots = []; let r = rPlus(a, Q) + 1e-6, prev = f(r);
  for (let k = 1; k <= 20000; k++) { const r2 = rPlus(a, Q) + 1e-6 + (5 - rPlus(a, Q)) * k / 20000, v = f(r2); if (prev * v < 0 && Math.abs(r2 - 1) > 1e-3) { let lo = r, hi = r2; for (let j = 0; j < 60; j++) { const m = (lo + hi) / 2; if (f(lo) * f(m) <= 0) hi = m; else lo = m; } roots.push((lo + hi) / 2); } r = r2; prev = v; }
  return roots; }
// temperatura de Hawking: T = κ/2π con κ = (r₊ − r₋)/(2(r₊² + a²)); para M = 1 M☉ y κ = 1/4 da 6,17 × 10⁻⁸ K
function hawkingK(a, Q, Msun) { const rp = rPlus(a, Q), rm = rMinus(a, Q), k = (rp - rm) / (2 * (rp * rp + a * a)); return 6.17e-8 * (k / 0.25) / Msun; }
// carga máxima en coulombs para una masa M (en masas solares): Q = M·√(4πε₀G)
const qMaxC = (Msun) => Msun * 1.98847e30 * Math.sqrt(4 * Math.PI * 8.8541878128e-12 * 6.674e-11);
const api = { ok, rPlus, rMinus, ergo, photon, shadow, photonOrbits, hawkingK, qMaxC };
if (typeof module !== 'undefined') module.exports = api; else root.KNPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
