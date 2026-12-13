// Una sonda cae en línea recta a un agujero de Schwarzschild y manda pulsos de láser a una nave quieta lejos.
// Unidades G = c = M = 1 (horizonte en r = 2). Coordenadas de Schwarzschild: t es el tiempo de un reloj muy lejano.
(function (root) {
'use strict';
const rstar = (r) => r + 2 * Math.log(r / 2 - 1); // coordenada tortuga: la luz saliente cumple r* − t = constante
function rOfRstar(s) { let r = s > 2 ? s : 2 + 2 * Math.exp((s - 2) / 2); for (let k = 0; k < 60; k++) { const f = rstar(r) - s, d = 1 / (1 - 2 / r); const rn = r - f / d; r = rn > 2 ? rn : 2 + (r - 2) / 2; if (Math.abs(f) < 1e-12) break; } return r; }
// Caída radial: E = energía por unidad de masa (1 = soltada desde el infinito; √(1 − 2/R0) = soltada en reposo desde R0)
// Tabla (r, τ, t) desde el inicio hasta cerca del horizonte, más τ hasta el horizonte y hasta la singularidad.
function fall(R0, E) {
  if (E < 1 - 1e-12) return fallRest(R0); // soltada en reposo: hay fórmula exacta en forma de cicloide
  const T = [], v = (r) => Math.sqrt(Math.max(E * E - 1 + 2 / r, 0)); let tau = 0, t = 0;
  T.push([R0, 0, 0]);
  // pasos en r con más detalle cerca del horizonte (en log(r − 2)); se integra dτ/dr y dt/dr con regla del punto medio
  const N = 4000, a = Math.log(R0 - 2), b = Math.log(1e-9);
  let rp = R0; for (let i = 1; i <= N; i++) { const r = 2 + Math.exp(a + (b - a) * i / N), rm = (r + rp) / 2, dr = rp - r, vm = rm >= R0 - 1e-12 ? v(rm) || 1e-9 : v(rm);
    const dtau = dr / Math.max(vm, 1e-12), dt = dtau * E / (1 - 2 / rm); tau += dtau; t += dt; T.push([r, tau, t]); rp = r; }
  // el arranque desde el reposo tiene v = 0: la integral es finita (∝ √(R0 − r)), el punto medio la aproxima bien con N grande
  const tauH = tau; let tauS = tauH; { let r1 = 2; const M2 = 2000; for (let i = 1; i <= M2; i++) { const r = 2 * (1 - i / M2), rm = (r + r1) / 2; tauS += (r1 - r) / Math.max(v(rm), 1e-12); r1 = r; } }
  return { T, tauH, tauS, E, R0 };
}
// r = (R0/2)(1 + cos η), τ = √(R0³/8)·(η + sen η): exacto; t se integra con muchos pasos cerca del horizonte
function fallRest(R0) {
  const E = Math.sqrt(1 - 2 / R0), A = Math.sqrt(R0 * R0 * R0 / 8), rOf = (h) => R0 / 2 * (1 + Math.cos(h)), tauOf = (h) => A * (h + Math.sin(h)), etaH = Math.acos(4 / R0 - 1), T = [[R0, 0, 0]];
  const etas = []; for (let i = 1; i <= 2000; i++) etas.push(etaH * (1 - 1e-3) * i / 2000); for (let i = 1; i <= 2000; i++) etas.push(etaH - etaH * 1e-3 * Math.pow(1e-12 / 1e-3, i / 2000));
  let t = 0, hp = 0; for (const h of etas) { const hm = (h + hp) / 2, r = rOf(hm); t += E / (1 - 2 / r) * A * (1 + Math.cos(hm)) * (h - hp); T.push([rOf(h), tauOf(h), t]); hp = h; }
  return { T, tauH: tauOf(etaH), tauS: tauOf(Math.PI), E, R0 };
}
function stateAtTau(F, tau) { const T = F.T; if (tau <= 0) return { r: T[0][0], t: 0 }; let lo = 0, hi = T.length - 1; if (tau >= T[hi][1]) return { r: 2, t: Infinity };
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m][1] < tau) lo = m; else hi = m; } const f = (tau - T[lo][1]) / (T[hi][1] - T[lo][1]); return { r: T[lo][0] + (T[hi][0] - T[lo][0]) * f, t: T[lo][2] + (T[hi][2] - T[lo][2]) * f }; }
// cuándo llega a la nave (en Robs, quieta) un pulso emitido en (t, r): t_llegada = t + r*(Robs) − r*(r)
const arrival = (te, re, Robs) => te + rstar(Robs) - rstar(re);
// cociente entre el tiempo propio de la nave y el de la sonda para pulsos seguidos (1 + z), por diferencias
function redshift(F, tau, Robs) { const h = Math.max(1e-6, (F.tauH - tau) * 1e-3), a = stateAtTau(F, tau - h), b = stateAtTau(F, tau + h);
  if (!isFinite(b.t)) return Infinity; const dA = arrival(b.t, b.r, Robs) - arrival(a.t, a.r, Robs); return dA * Math.sqrt(1 - 2 / Robs) / (2 * h); }
// color aproximado de una longitud de onda visible (nm), sRGB
function wlColor(nm) { let r = 0, g = 0, b = 0; if (nm < 380) { r = 0.4; b = 1; } else if (nm < 440) { r = (440 - nm) / 60; b = 1; } else if (nm < 490) { g = (nm - 440) / 50; b = 1; } else if (nm < 510) { g = 1; b = (510 - nm) / 20; } else if (nm < 580) { r = (nm - 510) / 70; g = 1; } else if (nm < 645) { r = 1; g = (645 - nm) / 65; } else if (nm <= 780) { r = 1; } else { r = Math.max(0.25, 1 - Math.log10(nm / 780) * 0.5); }
  const k = nm > 700 ? Math.max(0.3, 0.3 + 0.7 * (780 - Math.min(nm, 780)) / 80) : nm < 420 ? 0.3 + 0.7 * (nm - 380) / 40 : 1; return [Math.round(255 * r * k), Math.round(255 * g * k), Math.round(255 * b * k)]; }
const api = { rstar, rOfRstar, fall, stateAtTau, arrival, redshift, wlColor };
if (typeof module !== 'undefined') module.exports = api; else root.ProbePhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
