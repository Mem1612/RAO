const P = require('../src/physics.js');
let fails = 0;
const check = (n, c, i) => { console.log((c ? 'PASS ' : 'FAIL ') + n + (i !== undefined ? '  -> ' + i : '')); if (!c) fails++; };
const rOf = (st, a) => P.geom(st[0], st[1], st[2], a).r;
function run(a, L, T, every = 0.5) {
  const st = L.st.slice(), pts = []; let t = 0, fate = 'ok';
  while (t < T) { fate = P.orbitStep(st, L.pt, a, every); t += every; pts.push([t, ...st.slice(0, 3)]); if (fate === 'hole') break; }
  return { pts, fate };
}
// 1-2. Órbitas circulares se mantienen
for (const [a, r] of [[0, 10], [0.9, 8], [0.9, -0]]) {
  if (r === 0) continue;
  const R = run(a, P.launch(a, r, 1, 0, 0, 1), 3 * 2 * Math.PI * Math.pow(r, 1.5));
  const dev = Math.max(...R.pts.map(p => Math.abs(P.geom(p[1], p[2], p[3], a).r - r)));
  check(`circular a=${a} r=${r} se mantiene`, dev < 2e-3, dev.toExponential(2));
}
{ // en contra del giro: circular retrógrada a r=12, a=0.9
  const a = 0.9, R = run(a, P.launch(a, 12, 1, 0, 0, -1), 2 * 2 * Math.PI * Math.pow(12, 1.5));
  const dev = Math.max(...R.pts.map(p => Math.abs(P.geom(p[1], p[2], p[3], a).r - 12)));
  check('circular en contra del giro se mantiene', dev < 3e-3, dev.toExponential(2));
}
// 3. Precesión del periastro (a=0): comparada con 6π/p (primer orden)
{
  const a = 0, R = run(a, P.launch(a, 30, 1.08, 0, 0, 1), 6 * 2 * Math.PI * Math.pow(45, 1.5), 0.25);
  const rs = R.pts.map(p => Math.hypot(p[1], p[2], p[3]));
  const peri = [], apo = [];
  for (let i = 1; i < rs.length - 1; i++) { if (rs[i] < rs[i - 1] && rs[i] <= rs[i + 1]) peri.push(i); if (rs[i] > rs[i - 1] && rs[i] >= rs[i + 1]) apo.push(i); }
  const ang = (i) => Math.atan2(R.pts[i][2], R.pts[i][1]);
  let adv = 0, n = 0, prev = null, cum = 0;
  // ángulo acumulado sin saltos
  let tot = 0, last = Math.atan2(R.pts[0][2], R.pts[0][1]); const acc = [0];
  for (let i = 1; i < R.pts.length; i++) { let d = Math.atan2(R.pts[i][2], R.pts[i][1]) - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; tot += d; acc.push(tot); last = Math.atan2(R.pts[i][2], R.pts[i][1]); }
  const advs = []; for (let k = 1; k < peri.length; k++) advs.push(acc[peri[k]] - acc[peri[k - 1]] - 2 * Math.PI);
  const rp = rs[peri[0]], ra = rs[apo[0]], pSL = 2 * rp * ra / (rp + ra), pred = 6 * Math.PI / pSL;
  const meas = advs.reduce((s, v) => s + v, 0) / advs.length;
  check('avance del periastro ≈ 6π/p (±25 %)', advs.length >= 2 && Math.abs(meas / pred - 1) < 0.25, `medido ${(meas * 180 / Math.PI).toFixed(2)}°/vuelta, 1er orden ${(pred * 180 / Math.PI).toFixed(2)}°, p=${pSL.toFixed(1)}`);
}
// 4. Zoom-whirl: varias vueltas cerca del pericentro
{
  const a = 0.6, k = P.zoomWhirlK(a, 40, 0, 1);
  const R = run(a, P.launch(a, 40, k, 0, 0, 1), 4000, 0.25);
  const rs = R.pts.map(p => P.geom(p[1], p[2], p[3], a).r), rmin = Math.min(...rs);
  let tot = 0, last = Math.atan2(R.pts[0][2], R.pts[0][1]), whirl = 0;
  for (let i = 1; i < R.pts.length; i++) { let d = Math.atan2(R.pts[i][2], R.pts[i][1]) - last; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; last += d; if (rs[i] < 1.3 * rmin) whirl += Math.abs(d); }
  check('zoom-whirl: más de 1 vuelta completa pegado al agujero', R.fate === 'ok' && whirl > 2 * Math.PI, `k=${k.toFixed(5)}, r mín ${rmin.toFixed(2)}, giró ${(whirl * 180 / Math.PI).toFixed(0)}° cerca`);
}
// 5. Penrose
{
  const R = P.penrose(0.998);
  check('Penrose: se parte dentro de la ergosfera', R.ok && R.ergoIn, `r = ${R.rSplit.toFixed(3)}`);
  check('Penrose: el fotón tiene energía negativa y cae', R.E1 < 0 && R.fate1 === 'hole', `E1 = ${R.E1.toFixed(4)}, ${R.fate1}`);
  check('Penrose: el otro pedazo escapa con más energía', R.E2 > R.E0 && R.fate2 === 'out' && R.m2 > 0, `E0=${R.E0.toFixed(4)} E2=${R.E2.toFixed(4)} (+${((R.E2 / R.E0 - 1) * 100).toFixed(1)} %), m2=${R.m2.toFixed(3)}`);
  check('Penrose: energía conservada E0 = E1 + E2', Math.abs(R.E0 - R.E1 - R.E2) < 1e-12);
  check('Penrose: el agujero pierde giro (L1 < 0)', R.L1 < 0, `L1 = ${R.L1.toFixed(4)}`);
  const R2 = P.penrose(0.6);
  check('Penrose con giro 0,6: avisa que hace falta más giro', !R2.ok && R2.reason === 'giro', `mínimo ${R2.aMin?.toFixed(3)}`);
}
console.log(fails ? `\n${fails} FALLAS` : '\nTodo OK');
process.exit(fails ? 1 : 0);
