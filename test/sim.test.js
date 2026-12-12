const P = require('../src/physics.js');
const T = require('../src/sim.js');
let fails = 0;
const check = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i !== undefined ? '  -> ' + i : '')); if (!c) fails++; };

// 1. Condición inicial: E=1 y pericentro pedido (Kerr, inclinada)
{
  const c = T.initialCoM(0.6, 9, 0.4, 60);
  check('E = 1', Math.abs(-c.pt - 1) < 1e-6, (-c.pt).toFixed(8));
  check('pericentro = 9 M', Math.abs(c.peri - 9) < 0.02, c.peri.toFixed(4));
  // integrar la geodésica y medir el radio mínimo real
  let st = [...c.pos, ...c.p], rmin = 1e9;
  for (let i = 0; i < 20000; i++) { const r = P.geom(st[0], st[1], st[2], 0.6).r; rmin = Math.min(rmin, r); if (i > 100 && r > 60) break; st = P.rk4(st, c.pt, 0.6, 0.02 * r).st; }
  check('geodésica pasa a 9 M', Math.abs(rmin - 9) < 0.05, rmin.toFixed(4));
}
// 2. Cuerpo aislado estable (espacio plano) durante ~5 tiempos dinámicos
{
  const off = T.relax(T.makeBody(400));
  const N = off.length, pos = new Float64Array(3 * N), vel = new Float64Array(3 * N), f = new Float64Array(3 * N), alive = new Uint8Array(N).fill(1);
  off.forEach((p, i) => pos.set(p, 3 * i));
  const bp = T.bodyParams(N), G = [1, 0, 0, 0, 1, 0, 0, 0, 1];
  const ext = () => { let m = 0; for (let i = 0; i < N; i++) m = Math.max(m, Math.hypot(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2])); return m; };
  const dt = 1 / 60;
  for (let s = 0; s < 300; s++) { T.internalForces(pos, vel, alive, N, G, 1 / N, 1, bp, f); for (let i = 0; i < 3 * N; i++) { vel[i] += f[i] * dt; pos[i] += vel[i] * dt; } }
  const e = ext();
  check('cuerpo aislado conserva su tamaño (0.85–1.2)', e > 0.85 && e < 1.2, e.toFixed(3));
}
// 3 y 4. Sol en Sgr A* (a=0): β=0.5 sobrevive, β=3 se rompe, ~mitad ligada
function run(beta, N = 300) {
  const q = 1.989e30 / (4.3e6 * 1.989e30), R = 6.957e8 / (4.3e6 * 1476.6);
  const rt = R * Math.pow(q, -1 / 3);
  const s = new T.TidalSim({ a: 0, q, R, N, rp: rt / beta, incl: 0 });
  const r0 = s.comR();
  let passed = false, t0 = Date.now();
  while (Date.now() - t0 < 60000) {
    s.advance(Math.max(0.5, 0.01 * Math.pow(s.comR(), 1.5)), 4);
    const r = s.comR();
    if (r < rt / beta * 1.5) passed = true;
    if (passed && r > Math.min(r0, 6 * rt / beta)) break;
  }
  return { s, ext: s.local().extent / R, st: s.stats(), rt };
}
{
  const A = run(0.5);
  check('β=0.5: sobrevive (extensión < 3R)', A.ext < 3, A.ext.toFixed(2) + ' R');
  const B = run(3);
  check('β=3: se rompe (extensión > 20R)', B.ext > 20, B.ext.toFixed(1) + ' R');
  check('β=3: entre 30% y 70% queda ligado', B.st.bound > 0.3 && B.st.bound < 0.7, `ligado ${(B.st.bound * 100).toFixed(0)}% libre ${(B.st.unbound * 100).toFixed(0)}% tragado ${(B.st.dead * 100).toFixed(0)}%`);
  console.log('r_t =', B.rt.toFixed(2), 'M');
}
// 5. Nube de densidad: ejes ortonormales, el centro del cuerpo denso, los bordes vacíos
{
  const q = 1 / 4.3e6, R = 6.957e8 / (4.3e6 * 1476.6);
  const s = new T.TidalSim({ a: 0, q, R, N: 300, rp: 30, incl: 0 });
  const V = s.volume(20000), [nx, ny, nz] = V.dims;
  let ortho = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ortho = Math.max(ortho, Math.abs(V.axes[i].reduce((t, v, k) => t + v * V.axes[j][k], 0) - (i === j ? 1 : 0)));
  check('ejes PCA ortonormales', ortho < 1e-9, ortho.toExponential(1));
  const at = (i, j, k) => V.data[4 * ((k * ny + j) * nx + i)];
  const mid = at(nx >> 1, ny >> 1, nz >> 1), corner = at(0, 0, 0);
  check('centro denso (>0.5) y esquina vacía (<0.05)', mid > 0.5 && corner < 0.05, `centro ${mid.toFixed(2)} esquina ${corner.toFixed(3)} dims ${V.dims}`);
  check('caja abarca el cuerpo (semiejes ≈ R)', V.half.every(h => h > 0.9 * R && h < 2.5 * R), V.half.map(h => (h / R).toFixed(2)).join(','));
}
// 6. Precálculo completo: termina, pasa por el pericentro y vuelve a alejarse; destinos coherentes
{
  const q = 1 / 4.3e6, R = 6.957e8 / (4.3e6 * 1476.6), rt = R * Math.pow(q, -1 / 3);
  const s = new T.TidalSim({ a: 0.6, q, R, N: 300, rp: rt / 2, incl: 0.4 });
  const t0 = Date.now(), res = s.precompute(1400);
  const rs = res.stats.map(x => x.r), rmin = Math.min(...rs);
  check('precálculo termina en < 1400 cuadros', res.frames.length < 1400, res.frames.length + ' cuadros, ' + (Date.now() - t0) + ' ms');
  check('pasa cerca del pericentro pedido', Math.abs(rmin - rt / 2) < 0.25 * rt / 2, `rmin ${rmin.toFixed(2)} vs ${(rt / 2).toFixed(2)}`);
  const nb = res.fate.filter(f => f === 0).length / 300;
  check('destinos: parte ligada y parte libre', nb > 0.2 && nb < 0.8, `ligado ${(nb * 100).toFixed(0)}%`);
}
// 7. M87*: el radio de marea queda dentro del horizonte → se lo traga entero (y termina rápido)
{
  const M = 6.5e9, m = 5.972e24, Rm = Math.cbrt(3 * m / (4 * Math.PI * 5510)), R = Rm / (M * 1476.6), q = m / (M * 1.989e30);
  const rt = R * Math.pow(q, -1 / 3), rp = Math.max(rt / 2, P.horizons(0.6).rp * 1.05);
  const t0 = Date.now(), s = new T.TidalSim({ a: 0.6, q, R, N: 200, rp, incl: 0.4, phi0: 2.6 }), res = s.precompute(900);
  const last = res.stats[res.stats.length - 1];
  check('M87* + planeta: tragado entero', last.dead > 0.99 && res.frames.length < 900, `tragado ${(last.dead * 100).toFixed(0)}%, ${res.frames.length} cuadros, ${Date.now() - t0} ms`);
}
// 8. Sobrevive entero: β=0.3 → destino «entero», sin reparto ligado/escapa
{
  const q = 1 / 4.3e6, R = 6.957e8 / (4.3e6 * 1476.6), rt = R * Math.pow(q, -1 / 3);
  const res = new T.TidalSim({ a: 0, q, R, N: 200, rp: rt / 0.3, incl: 0.4, phi0: 2.6 }).precompute(900);
  check('β=0.3: marcado como intacto', res.intact === true && res.fate.every(f => f === 3), `intact=${res.intact}`);
}
// 9. Después de romperse sigue hasta que vuelven los restos ligados (y algunos pasan de nuevo cerca)
{
  const q = 1 / 4.3e6, R = 6.957e8 / (4.3e6 * 1476.6), rt = R * Math.pow(q, -1 / 3);
  const s = new T.TidalSim({ a: 0.6, q, R, N: 250, rp: rt / 2, incl: 0.4, phi0: 2.6 });
  const res = s.precompute(1400);
  const last = res.stats[res.stats.length - 1];
  check('sigue hasta 1,3× el tiempo de vuelta', res.tFb > 0 && last.t - res.tPeri > 1.29 * res.tFb && !res.cut, `vuelta ${res.tFb.toFixed(0)} M, duró ${(last.t - res.tPeri).toFixed(0)} M, ${res.frames.length} cuadros`);
  // algún resto ligado volvió a pasar cerca del agujero en el último tramo
  const N = s.N, fr = res.frames, nb = [];
  let near = 0;
  for (let k = Math.floor(fr.length * 0.6); k < fr.length; k++) for (let i = 0; i < N; i++) { const x = fr[k][3 * i]; if (isFinite(x) && Math.hypot(x, fr[k][3 * i + 1], fr[k][3 * i + 2]) < 3 * rt) { near++; break; } }
  check('restos ligados vuelven cerca del agujero', near > 0, near + ' cuadros con restos a < 3 r_t');
}
console.log(fails ? `\n${fails} FALLAS` : '\nTodo OK');
process.exit(fails ? 1 : 0);
