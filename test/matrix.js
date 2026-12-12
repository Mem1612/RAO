// Recorre combinaciones y mide cuánto tarda el precálculo (N reducido). Uso: node test/matrix.js [limiteMs]
const T = require('../src/sim.js'), P = require('../src/physics.js');
const BODY = { rock: [5.972e24, 5.51], gas: [1.898e27, 1.33], star: [1.989e30, 1.41] };
const lim = +process.argv[2] || 20000;
let worst = 0, fails = 0;
for (const M of [10, 4.3e6, 1e8, 6.5e9]) for (const a of [0, 0.998]) for (const k of ['rock', 'gas', 'star']) for (const beta of [0.32, 2, 10]) {
  const [m, rho] = BODY[k], Rm = Math.cbrt(3 * m / (4 * Math.PI * rho * 1000));
  const R = Rm / (M * 1476.6), q = m / (M * 1.989e30), rt = R * Math.pow(q, -1 / 3);
  const rp = Math.max(rt / beta, P.horizons(a).rp * 1.05);
  const t0 = Date.now();
  let res, err = '';
  try { const s = new T.TidalSim({ a, q, R, N: +process.argv[3] || 150, rp, incl: 0.4, phi0: 2.6, gas: true, Msun: M, mBodyG: m * 1000, coldT: 4000 }); res = s.precompute(1400, null, lim); } catch (e) { err = e.message; }
  const ms = Date.now() - t0; worst = Math.max(worst, ms);
  const bad = err || !res || res.cut || ms > lim;
  if (bad) fails++;
  if (bad || ms > (+process.argv[4] || 2000)) console.log(`${bad ? 'FALLA' : 'lento'} M=${M} a=${a} ${k} β=${beta}: ${ms} ms ${res ? res.frames.length + ' cuadros' + (res.cut ? ' CORTADO' : '') : ''} ${err}`);
}
console.log(`peor: ${worst} ms, fallas: ${fails}`);
process.exit(fails ? 1 : 0);
