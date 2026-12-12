const P = require('../src/physics.js');
let fails = 0;
const check = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i !== undefined ? '  -> ' + i : '')); if (!c) fails++; };
function fall(a, r0) {
  const pos = [Math.sqrt(r0 * r0 + a * a), 0, 0], z = P.zamo(pos, a), p = P.lowerVec(z.u, pos, a);
  let st = [...pos, p[1], p[2], p[3]], tau = 0, t = 0; const hist = [[0, 0, r0]];
  const { rp } = P.horizons(a); let tauCross = null;
  while (true) {
    const r = P.geom(st[0], st[1], st[2], a).r; if (r < 0.3 * rp) break;
    if (tauCross === null && r < rp) tauCross = tau;
    const h = Math.min(0.01 * Math.max(r, 0.05) + 0.0005, 0.3), R = P.rk4(st, p[0], a, h);
    st = R.st; tau += h; t += R.dt; hist.push([tau, t, P.geom(st[0], st[1], st[2], a).r]);
  }
  return { hist, tauCross, alpha0: z.alpha };
}
// 1. h(r) sin giro = 2 ln(r/2-1)
check('h(r) sin giro', Math.abs(P.hKS(10, 0) - 2 * Math.log(4)) < 1e-12);
// 2. Caída radial sin giro: el reloj visto se congela antes del cruce, y g cae como e^(-t/4M)
{
  const F = fall(0, 10), V = P.farView(F.hist, 0, 200, F.alpha0);
  const tNowCross = F.hist.find(h => h[0] >= F.tauCross)[1];
  const T0 = tNowCross + 200 + 2 * P.hKS(200, 0); // la luz tarda ~ lo que mide el camino hasta el observador
  const samples = []; for (let T = T0; T < T0 + 60; T += 2) samples.push([T, V.seen(T)]);
  const last = samples[samples.length - 1][1];
  check('el observador nunca ve el cruce: τ visto < τ del cruce', last.tau < F.tauCross && last.tau > F.tauCross - 0.5, `τ visto ${last.tau.toFixed(4)} vs cruce ${F.tauCross.toFixed(4)}`);
  // pendiente de ln g contra tiempo del observador (debe ser -1/4M = -0.25)
  const pts = samples.slice(10).filter(s => s[1].g > 0).map(s => [s[0], Math.log(s[1].g)]);
  const n = pts.length, mx = pts.reduce((a, p) => a + p[0], 0) / n, my = pts.reduce((a, p) => a + p[1], 0) / n;
  const sl = pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
  check('la luz se apaga como e^(-t/4M)', Math.abs(sl + 0.25) < 0.02, `pendiente ${sl.toFixed(4)} (esperado -0,25)`);
  const early = V.seen(F.hist[0][1]);
  check('al soltarla todavía se la ve quieta (antes de que llegue la luz)', early.before === true);
}
console.log(fails ? `\n${fails} FALLAS` : '\nTodo OK');
process.exit(fails ? 1 : 0);
