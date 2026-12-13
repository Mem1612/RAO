// Fusión de dos agujeros negros sin giro: espiral (fórmulas de Einstein a primer orden), unión aproximada
// y "campaneo" del agujero final (modo cuasinormal l=m=2 de Kerr). Resultado final con ajustes a relatividad numérica.
(function (root) {
'use strict';
const G = 6.674e-11, C = 299792458, MSUN = 1.98847e30, MPC = 3.0857e22, TSUN = G * MSUN / C ** 3; // TSUN ≈ 4,925 µs
const C5G = C ** 5 / G; // 3,63 × 10⁵² W
// Cosmología plana ΛCDM (Planck 2018): distancia de luminosidad ↔ corrimiento al rojo
const H0 = 67.7, OM = 0.31, DH = C / 1000 / H0; // Mpc
function dL(z) { const n = 200; let s = 0; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * z; s += 1 / Math.sqrt(OM * (1 + x) ** 3 + 1 - OM); } return (1 + z) * DH * s * z / n; }
function zOf(D) { let a = 0, b = 20; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (dL(m) < D) a = m; else b = m; } return (a + b) / 2; }

// Estado final (agujeros sin giro): giro de Rezzolla et al. 2008 / Barausse y Rezzolla 2009; energía de Barausse, Morozova y Rezzolla 2012
function remnant(m1, m2) {
  const M = m1 + m2, nu = m1 * m2 / M ** 2;
  const af = nu * (2 * Math.sqrt(3) - 3.5171 * nu + 2.5763 * nu * nu);
  const Eisco = Math.sqrt(8 / 9), p0 = 0.04827; // energía por unidad de masa en la última órbita estable de Schwarzschild
  const erad = (1 - Eisco) * nu + 4 * nu * nu * (4 * p0 + Eisco - 1);
  return { M, nu, af, erad, Mf: M * (1 - erad), Erad: M * erad };
}
// Modo fundamental l=m=2 de Kerr (ajuste de Berti, Cardoso y Will 2006): ω·M y factor de calidad Q
function qnm(a) { const w = 1.5251 - 1.1568 * Math.pow(1 - a, 0.1292), Q = 0.7 + 1.4187 * Math.pow(1 - a, -0.499); return { w, Q }; }

// Sistema completo, con masas "de la fuente" (las que tiene) y "en el detector" (las que medimos: (1+z) veces más)
function system(m1, m2, Dmpc) {
  const z = zOf(Dmpc), k = 1 + z, R = remnant(m1, m2), M = m1 + m2, Mc = Math.pow(m1 * m2, 0.6) / Math.pow(M, 0.2);
  const TM = M * TSUN * k, TMc = Mc * TSUN * k, TMf = R.Mf * TSUN * k; // en segundos, en el detector
  const q = qnm(R.af), fq = q.w / (2 * Math.PI * TMf), tq = q.Q / (Math.PI * fq);
  const fisco = 1 / (Math.pow(6, 1.5) * Math.PI * TM); // frecuencia de la onda (el doble de la orbital) en la última órbita estable
  const D = Dmpc * MPC;
  const S = { m1, m2, M, Mc, z, D, Dmpc, TM, TMc, TMf, fq, tq, fisco, rem: R, a: R.af, Q: q.Q };
  // tiempo hasta el choque y fase (aproximación de primer orden, "newtoniana" con emisión de ondas)
  S.tauOf = (f) => 5 / 256 * Math.pow(Math.PI * f, -8 / 3) * Math.pow(TMc, -5 / 3);
  S.fOf = (tau) => Math.pow(5 / (256 * tau), 3 / 8) * Math.pow(TMc, -5 / 8) / Math.PI;
  S.hOf = (f) => 4 * C / D * Math.pow(TMc, 5 / 3) * Math.pow(Math.PI * f, 2 / 3); // amplitud con la orientación ideal
  S.cycles = (f1, f2) => (Math.pow(f1, -5 / 3) - Math.pow(f2, -5 / 3)) / (32 * Math.pow(Math.PI, 8 / 3) * Math.pow(TMc, 5 / 3)); // ciclos de onda entre f1 y f2
  S.L = (f) => 32 / 5 * C5G * Math.pow(Math.PI * Mc * TSUN * f * k, 10 / 3); // potencia emitida (fórmula del cuadrupolo); f en el detector
  S.sepM = (f) => Math.pow(Math.PI * f * TM, -2 / 3); // separación en unidades de GM/c²
  // Onda completa: espiral hasta fm, unión de dur Δ interpolando frecuencia y amplitud, campaneo después del pico (t = 0)
  const fm = fisco, Dt = 14 * TM, hm = S.hOf(fm), hp = 1.45 * hm, taum = S.tauOf(fm);
  S.fm = fm; S.Dt = Dt; S.hPeak = hp; S.tm = -Dt; S.tc = -Dt + taum;
  S.freq = (t) => t <= -Dt ? S.fOf(S.tc - t) : t <= 0 ? fm + (fq - fm) * Math.pow((t + Dt) / Dt, 2) : fq;
  S.amp = (t) => { if (t <= -Dt) return S.hOf(S.fOf(S.tc - t)); if (t <= 0) { const u = (t + Dt) / Dt, s = u * u * (3 - 2 * u); return hm + (hp - hm) * s; } return hp * Math.exp(-t / tq); };
  // fase de la onda: analítica en la espiral, integrada numéricamente después
  const phiIns = (tau) => -2 * Math.pow(tau / (5 * TMc), 5 / 8);
  const n = 400, PH = new Float64Array(n + 1); PH[0] = phiIns(taum);
  for (let i = 1; i <= n; i++) { const t0 = -Dt + Dt * (i - 1) / n, t1 = -Dt + Dt * i / n; PH[i] = PH[i - 1] + Math.PI * (S.freq(t0) + S.freq(t1)) * (t1 - t0); }
  const phM = PH[n];
  S.phase = (t) => { if (t <= -Dt) return phiIns(S.tc - t) - phiIns(taum) + PH[0]; if (t <= 0) { const u = (t + Dt) / Dt * n, i = Math.min(n - 1, Math.floor(u)); return PH[i] + (PH[i + 1] - PH[i]) * (u - i); } return phM + 2 * Math.PI * fq * t; };
  S.h = (t) => S.amp(t) * Math.cos(S.phase(t));
  return S;
}
const api = { G, C, MSUN, MPC, TSUN, C5G, dL, zOf, remnant, qnm, system };
if (typeof module !== 'undefined') module.exports = api; else root.BBHPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
