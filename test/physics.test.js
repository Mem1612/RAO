const P = require('../src/physics.js');
let fails = 0;
function check(name, cond, info) { console.log((cond ? 'PASS ' : 'FAIL ') + name + (info !== undefined ? '  -> ' + info : '')); if (!cond) fails++; }

// Rayo lejano moviéndose en +x con parámetro de impacto y=b (plano ecuatorial)
function farRay(b, a, X = -5000) {
  const pos = [X, b, 0];
  const G = P.geom(...pos, a);
  // k=(kt,1,0,0) nulo: -kt^2 + 1 + f(kt+lx)^2 = 0
  const f = G.f, lx = G.lx;
  const A = f - 1, B = 2 * f * lx, C = 1 + f * lx * lx;
  const kt = (-B - Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  const p = P.lowerVec([kt, 1, 0, 0], pos, a);
  return { pos, p };
}
function captured(b, a) { const { pos, p } = farRay(b, a); return P.traceRay(pos, p, a, { quality: 3, maxSteps: 20000 }).fate === 'hole'; }

// 1. Conservación del Hamiltoniano
{
  const a = 0.9, { pos, p } = farRay(7.5, a, -40);
  let st = [...pos, p[1], p[2], p[3]];
  const H0 = P.hamiltonian(st, p[0], a);
  let maxH = 0;
  for (let i = 0; i < 600; i++) { const r = P.geom(st[0], st[1], st[2], a).r; st = P.rk4(st, p[0], a, P.stepSize(r, 1.43, 1)).st; maxH = Math.max(maxH, Math.abs(P.hamiltonian(st, p[0], a))); if (r > 300 || r < 1.5) break; }
  check('H conservado (|H| < 1e-4, converge con h^4)', maxH < 1e-4, `H0=${H0.toExponential(2)} max=${maxH.toExponential(2)}`);
}
// 2. Sombra de Schwarzschild: b_c = sqrt(27)
check('a=0: b=5.15 capturado', captured(5.15, 0));
check('a=0: b=5.25 escapa', !captured(5.25, 0));
// 3. Kerr a=0.9: lado prógrado (y<0) y retrógrado (y>0)
{
  const a = 0.9, bp = P.criticalB(a, true), br = P.criticalB(a, false);
  check(`a=0.9 prógrado capturado justo dentro (b_c=${bp.toFixed(3)})`, captured(-(bp - 0.06), a));
  check('a=0.9 prógrado escapa justo fuera', !captured(-(bp + 0.06), a));
  check(`a=0.9 retrógrado capturado justo dentro (b_c=${br.toFixed(3)})`, captured(br - 0.06, a));
  check('a=0.9 retrógrado escapa justo fuera', !captured(br + 0.06, a));
}
// 4. ISCO y órbitas de fotones
check('ISCO a=0 = 6', Math.abs(P.iscoR(0, true) - 6) < 1e-9);
check('ISCO a=1 pro = 1', Math.abs(P.iscoR(1, true) - 1) < 1e-6);
check('ISCO a=1 retro = 9', Math.abs(P.iscoR(1, false) - 9) < 1e-6);
check('fotones a=0 = 3', Math.abs(P.photonR(0, true) - 3) < 1e-9);
// 5. ZAMO
{
  const z = P.zamo([10, 0, 0], 0);
  check('α(r=10,a=0)=0.8944', Math.abs(z.alpha - Math.sqrt(0.8)) < 1e-9, z.alpha);
  const z2 = P.zamo([3, 1, 2], 0.95);
  check('u·u = -1 (Kerr)', Math.abs(P.dot4(z2.u, z2.u, [3, 1, 2], 0.95) + 1) < 1e-9);
  check('ZAMO no existe dentro de r+', P.zamo([1.5, 0, 0], 0) === null);
}
// 6. Tétrada ortonormal y rayo nulo
{
  const a = 0.7, pos = [4, 2, 3], z = P.zamo(pos, a);
  const T = P.tetrad(z.u, pos, a, [-0.6, -0.3, -0.45], [0.3, -0.6, 0], [0, 0, 1]);
  const e = [T.u, T.eF, T.eR, T.eU], want = [-1, 1, 1, 1];
  let err = 0;
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) err = Math.max(err, Math.abs(P.dot4(e[i], e[j], pos, a) - (i === j ? want[i] : 0)));
  check('tétrada ortonormal', err < 1e-9, err.toExponential(2));
  const p = P.initRay(T, pos, a, [0.3, 0.2, Math.sqrt(1 - 0.13)]);
  check('rayo inicial nulo', Math.abs(P.hamiltonian([...pos, p[1], p[2], p[3]], p[0], a)) < 1e-9);
}
// 7. Caída radial desde el reposo en r=10 (a=0): τ = π/2·sqrt(r0³/2) = 35.124
{
  const pos = [10, 0, 0], a = 0, u = P.zamo(pos, a).u, p = P.lowerVec(u, pos, a);
  let st = [...pos, p[1], p[2], p[3]], tau = 0;
  while (true) {
    const r = P.geom(st[0], st[1], st[2], a).r;
    if (r < 0.01) break;
    const h = Math.min(0.01, 0.002 * r);
    st = P.rk4(st, p[0], a, h).st; tau += h;
  }
  check('caída radial τ≈35.124', Math.abs(tau - Math.PI / 2 * Math.sqrt(500)) < 0.05, tau.toFixed(3));
}
// 8. Disco: Tmax para 10 M☉, ṁ=0.1, a=0
{
  const d = P.diskProfile(0, 0.1, 10, 30);
  check('Tmax 10M☉ ṁ=0.1 en [3e6,1.5e7] K', d.Tmax > 3e6 && d.Tmax < 1.5e7, `${d.Tmax.toExponential(2)} K, pico r=${d.rPeak.toFixed(1)}, η=${d.eta.toFixed(4)}`);
  check('η(a=0)=0.0572', Math.abs(d.eta - 0.05719) < 1e-4);
}
// 9. Disco visto casi de canto desde una cámara real (rayos hacia atrás):
//    el gas en y>0 se mueve hacia la cámara (-x) → g>1; en y<0 se aleja → g<1
{
  const a = 0.9, pos = [-60, 0, 4], z = P.zamo(pos, a);
  const fw = [1, 0, -4 / 60], n = Math.hypot(...fw);
  const T = P.tetrad(z.u, pos, a, fw.map(v => v / n), [0, -1, 0], [0, 0, 1]);
  const shoot = (sx) => P.traceRay(pos, P.initRay(T, pos, a, [sx, 0, Math.sqrt(1 - sx * sx)]), a, { diskOut: 25, quality: 2 });
  const A = shoot(-0.16), B = shoot(0.16); // derecha = -y, así que sx<0 apunta a y>0
  check('Doppler: lado que se acerca g>1, el otro g<1', A.fate === 'disk' && B.fate === 'disk' && A.g > 1 && B.g < 1, `g(y>0)=${A.g?.toFixed(3)} g(y<0)=${B.g?.toFixed(3)}`);
}
// 10. Cámara muy lejos (150.000 M): los rayos deben terminar con un presupuesto de pasos acotado
{
  const a = 0.6, pos = [-150000, 0, 20000], z = P.zamo(pos, a);
  const fw = pos.map(v => -v), n = Math.hypot(...fw);
  const T = P.tetrad(z.u, pos, a, fw.map(v => v / n), [0, -1, 0], [0, 0, 1]);
  const out = P.traceRay(pos, P.initRay(T, pos, a, [0.3, 0.2, Math.sqrt(1 - 0.13)]), a, { maxSteps: 250 });
  const at = P.traceRay(pos, P.initRay(T, pos, a, [0, 0, 1]), a, { maxSteps: 250 });
  check('cámara lejana: rayo de costado llega al cielo en <250 pasos', out.fate === 'sky', out.fate + ' ' + out.steps);
  check('cámara lejana: rayo al centro cae al agujero en <250 pasos', at.fate === 'hole', at.fate + ' ' + at.steps);
}
// 11. Embudo: sin giro es el paraboloide de Flamm, z = sqrt(8(r-2))
{
  const E = P.embedding(0, 30, 600);
  const at = (r) => { for (let k = 1; k < E.length; k++) if (E[k].r >= r) { const t = (r - E[k - 1].r) / (E[k].r - E[k - 1].r); return E[k - 1].z + t * (E[k].z - E[k - 1].z); } };
  check('Flamm: z(10) = 8', Math.abs(at(10) - 8) < 0.01, at(10).toFixed(4));
  check('Flamm: z(26) = sqrt(192)', Math.abs(at(26) - Math.sqrt(192)) < 0.01, at(26).toFixed(4));
  for (const a of [0.6, 0.9, 0.998]) { const Ek = P.embedding(a, 30, 600), bad = Ek.filter(e => !e.ok); check(`a=${a}: rodaja ecuatorial dibujable entera`, bad.length === 0, bad.length ? `no dibujable entre r=${bad[0].r.toFixed(3)} y ${bad[bad.length - 1].r.toFixed(3)}` : 'toda'); }
  // Distancia con regla de r=2 a r=10 sin giro: [sqrt(r(r-2)) + 2 ln(sqrt r + sqrt(r-2))] = 11.83
  const d = P.properDist(0, 2, 10), ex = Math.sqrt(80) + 2 * Math.log(Math.sqrt(10) + Math.sqrt(8)) - 2 * Math.log(Math.sqrt(2));
  check('distancia con regla 2→10 M = 11,83 M', Math.abs(d - ex) < 1e-4, d.toFixed(5) + ' vs ' + ex.toFixed(5));
}
// 12. Camino de un rayo: el que pasa lejos gira ~180°, el de la imagen secundaria > 180°
{
  const a = 0, pos = [-40, 0, 0.0001], z = P.zamo(pos, a), T = P.tetrad(z.u, pos, a, [1, 0, 0], [0, -1, 0], [0, 0, 1]);
  const ray = (sx) => P.traceRay(pos, P.initRay(T, pos, a, [sx, 0, Math.sqrt(1 - sx * sx)]), a, { path: true, quality: 2 });
  const far = ray(0.6), near = ray(0.135);
  check('rayo lejano: ~180° alrededor del agujero', far.fate === 'sky' && Math.abs(far.sweep * 180 / Math.PI - 180) < 40, (far.sweep * 180 / Math.PI).toFixed(1) + '°');
  check('rayo cerca de la sombra: da más de media vuelta extra', near.fate === 'sky' && near.sweep * 180 / Math.PI > 300, (near.sweep * 180 / Math.PI).toFixed(1) + '°, r mín ' + near.rMin.toFixed(2));
}
console.log(fails ? `\n${fails} FALLAS` : '\nTodo OK');
process.exit(fails ? 1 : 0);
