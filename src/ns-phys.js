// Física de estrellas de neutrones (CGS). Sirve en el navegador y en node para los tests.
(function (root) {
'use strict';
const G = 6.674e-8, c = 2.998e10, Msun = 1.989e33, yr = 3.156e7, km = 1e5;
// Tres familias típicas de ecuaciones de estado (aproximación de curvas masa-radio publicadas).
const EOS = {
  blanda: { name: 'Blanda', R14: 11.3, Mmax: 2.05, note: 'Materia fácil de comprimir: estrellas chicas. Casi descartada: no llega a las 2,08 masas solares medidas en PSR J0740+6620.' },
  media: { name: 'Intermedia', R14: 12.2, Mmax: 2.25, note: 'La que mejor encaja con NICER, GW170817 y los púlsares más pesados.' },
  rigida: { name: 'Rígida', R14: 13.3, Mmax: 2.5, note: 'Materia difícil de comprimir: estrellas grandes. Las ondas de GW170817 mostraron que las estrellas se deformaron poco, lo que favorece modelos no tan rígidos.' },
};
function radius(M, model) { // km; casi constante, se achica cerca de la masa máxima
  const e = EOS[model], x = Math.min(1, Math.max(0, (M - 1.4) / (e.Mmax - 1.4)));
  return e.R14 * (1 + 0.02 * (1.4 - Math.min(M, 1.4)) / 0.4 - 0.12 * Math.pow(x, 3));
}
function derived(M, model) {
  const R = radius(M, model), rs = 2 * G * M * Msun / c / c / km, u = rs / R;
  const Rcm = R * km, Mg = M * Msun;
  const g = G * Mg / (Rcm * Rcm) / Math.sqrt(1 - u) / 100;           // m/s², medida en la superficie
  const vesc = Math.sqrt(u);                                         // en unidades de c
  const z = 1 / Math.sqrt(1 - u) - 1;
  const cpsi = 1 - 1 / (1 - u);                                      // Beloborodov 2002: ángulo máximo visible
  const vis = u < 0.5 ? (1 - Math.max(-1, cpsi)) / 2 : 1;
  const beta = M / R * 1.4766;                                       // GM/(Rc²)
  const I = 0.237 * Mg * Rcm * Rcm * (1 + 4.2 * beta + 90 * Math.pow(beta, 4)); // Lattimer & Schutz 2005
  const rho = Mg / (4 / 3 * Math.PI * Rcm ** 3);
  return { M, R, rs, u, g, vesc, z, vis, I, rho, Mmax: EOS[model].Mmax, stable: M <= EOS[model].Mmax };
}
// Frenado por dipolo magnético: P·Ṗ = (B / 3,2×10¹⁹ G)² s
const K = (B) => (B / 3.2e19) ** 2;
function spin(P0, B, tyr) {
  const t = tyr * yr, P = Math.sqrt(P0 * P0 + 2 * K(B) * t), Pd = K(B) / P;
  return { P, Pd, tauc: P / (2 * Pd) / yr, Edot: 4 * Math.PI * Math.PI * 1e45 * Pd / P ** 3, Rlc: c * P / (2 * Math.PI) / km, dead: B / (P * P) < 1.7e11 };
}
// Temperatura superficial típica (enfriamiento estándar, curva aproximada): K
function Tsurf(tyr) {
  if (tyr < 1e-6) return 1e11;
  if (tyr < 1) return Math.max(3e6, 3e6 * Math.pow(1 / tyr, 0.25));  // corteza todavía caliente
  if (tyr < 1e5) return 3e6 * Math.pow(tyr, -0.1) * (tyr > 10 ? 1 : 1);
  return 3e6 * Math.pow(1e5, -0.1) * Math.pow(tyr / 1e5, -0.6);
}
// Chirp de ondas gravitacionales (cuadrupolar, newtoniano): f a τ segundos del choque
const TMSUN = G * Msun / c ** 3;
function chirpF(tau, Mc) { return Math.pow(5 / (256 * Math.max(tau, 1e-4)), 3 / 8) * Math.pow(TMSUN * Mc, -5 / 8) / Math.PI; }
function chirpPhase(tau, Mc) { return -2 * Math.pow(Math.max(tau, 0) / (5 * TMSUN * Mc), 5 / 8); }
function separation(tau, Mtot, Mc) { // km, de la tercera ley de Kepler con la frecuencia orbital = f/2
  const f = chirpF(tau, Mc), w = Math.PI * f;
  return Math.cbrt(G * Mtot * Msun / (w * w)) / km;
}
const api = { G, c, Msun, yr, km, EOS, radius, derived, spin, Tsurf, chirpF, chirpPhase, separation, TMSUN };
if (typeof module !== 'undefined') module.exports = api; else root.NSPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
