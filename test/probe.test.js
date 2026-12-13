const P = require('../src/probe-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const near = (a, b, t) => Math.abs(a - b) <= t;
ok(near(P.rOfRstar(P.rstar(2.0001)), 2.0001, 1e-9) && near(P.rOfRstar(P.rstar(50)), 50, 1e-9), 'coordenada tortuga invertible');
// soltada desde el infinito (E = 1): τ desde r hasta 0 = (2/3)·r^(3/2)/√2 → entre r=20 y el horizonte: (2/3)/√2·(20^1.5 − 2^1.5)
{ const F = P.fall(20, 1), want = (2 / 3) / Math.SQRT2 * (Math.pow(20, 1.5) - Math.pow(2, 1.5)), wantS = (2 / 3) / Math.SQRT2 * Math.pow(20, 1.5);
  ok(near(F.tauH, want, 0.01), `tiempo propio hasta el horizonte: ${F.tauH.toFixed(4)} (exacto ${want.toFixed(4)})`); ok(near(F.tauS, wantS, 0.02), `hasta la singularidad: ${F.tauS.toFixed(4)} (exacto ${wantS.toFixed(4)})`);
  // corrimiento al rojo para un observador en el infinito: 1 + z = 1/(1 − √(2/r))
  for (const r of [10, 4, 2.5]) { let lo = 0, hi = F.tauH; for (let k = 0; k < 80; k++) { const m = (lo + hi) / 2; if (P.stateAtTau(F, m).r > r) lo = m; else hi = m; } const z = P.redshift(F, lo, 1e7), w = 1 / (1 - Math.sqrt(2 / r)); ok(near(z / w, 1, 0.01), `1+z en r = ${r}: ${z.toFixed(4)} (exacto ${w.toFixed(4)})`); }
  // a la larga los pulsos se separan exponencialmente: d ln(1+z)/dt_llegada → 1/(4M)
  const pick = (tau) => { const s = P.stateAtTau(F, tau); return [P.arrival(s.t, s.r, 30), Math.log(P.redshift(F, tau, 30))]; };
  const A = pick(F.tauH * (1 - 3e-4)), B = pick(F.tauH * (1 - 3e-5)); ok(near((B[1] - A[1]) / (B[0] - A[0]), 0.25, 0.02), `ritmo de enrojecimiento final: ${((B[1] - A[1]) / (B[0] - A[0])).toFixed(4)} por M (1/4M = 0,25)`); }
// soltada en reposo: tiempo propio hasta la singularidad = π·(R0/2)^(3/2) (medio período de una órbita "radial")
{ const F = P.fall(10, Math.sqrt(1 - 2 / 10)), want = Math.PI * Math.pow(10 / 2, 1.5); ok(near(F.tauS, want, 0.05), `desde el reposo en 10M hasta la singularidad: ${F.tauS.toFixed(3)} (exacto π·5^1,5 = ${want.toFixed(3)})`); }
{ const F = P.fall(20, 1); let mono = true, prev = -1; for (let k = 1; k < 200; k++) { const s = P.stateAtTau(F, F.tauH * k / 200), a = P.arrival(s.t, s.r, 30); if (a <= prev) mono = false; prev = a; } ok(mono, 'los pulsos llegan en el orden en que salieron'); ok(!isFinite(P.stateAtTau(F, F.tauH * 1.01).t), 'después del horizonte no llega nada'); }
ok(P.wlColor(532)[1] > 200 && P.wlColor(700)[0] > 150 && P.wlColor(700)[1] < 40, 'colores: 532 nm verde, 700 nm rojo');
console.log(bad ? bad + ' fallas' : 'Todo OK');
