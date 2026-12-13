const P = require('../src/grav-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const mk = (id) => { const w = new P.World(); const o = P.PRESETS.find((p) => p.id === id).make(w); return [w, o]; };
// 1. Sistema solar: energía conservada y período de la Tierra
{ const [w] = mk('completo'); const E0 = w.energy(); const E = w.B.find((b) => b.name === 'Tierra'); const x0 = E.x, z0 = E.z;
  let t = 0; while (t < 1) t += w.advance(Math.min(0.01, 1 - t), 5000);
  const dE = Math.abs((w.energy() - E0) / E0); ok(dE < 1e-6, `energía del sistema solar en 1 año: error relativo ${dE.toExponential(1)}`);
  const sep = Math.hypot(E.x - x0, E.z - z0); ok(sep < 0.03, `la Tierra vuelve a su lugar en 1 año (diferencia ${sep.toFixed(4)} UA)`);
  const o = w.orbit(E); ok(Math.abs(o.T - 1) < 0.01, `período orbital de la Tierra ${o.T.toFixed(4)} años`); }
// 2. Precesión de S2: ≈12 minutos de arco por vuelta
{ const w = new P.World(); w.add({ name: 'Sgr A*', type: 'agujero', m: 4.3e6 }); const S = w.add(Object.assign({ name: 'S2', type: 'estrella', m: 0 + 1e-6 }, P.fromElements(4.3e6, 0, 1031, 0.884, 0, 0, 0, 180)));
  const peri = () => { const rx = S.x, rz = S.z, vx = S.vx, vz = S.vz, mu = P.G * 4.3e6, r = Math.hypot(rx, rz), rv = rx * vx + rz * vz, v2 = vx * vx + vz * vz; const ex = (v2 - mu / r) * rx / mu - rv * vx / mu, ez = (v2 - mu / r) * rz / mu - rv * vz / mu; return Math.atan2(ez, ex); };
  const T = Math.sqrt(1031 ** 3 / 4.3e6); const a0 = peri(); let t = 0; while (t < T) t += w.advance(Math.min(0.05, T - t), 20000);
  let d = (peri() - a0) * 180 / Math.PI * 60; d = ((d + 10800) % 21600) - 10800; ok(Math.abs(d - 12.4) < 1.2, `precesión de S2 en una vuelta: ${d.toFixed(1)}′ (GR predice 12,4′, GRAVITY midió ≈12′)`); }
// 3. Figura ocho: vuelve a empezar después de un período
{ const [w] = mk('ocho'); const b = w.B[0], x0 = b.x, z0 = b.z, T = 6.32591398 / Math.sqrt(P.G); let t = 0; while (t < T) t += w.advance(Math.min(0.002, T - t), 20000);
  ok(Math.hypot(b.x - x0, b.z - z0) < 0.01, `figura ocho cerrada tras un período (${Math.hypot(b.x - x0, b.z - z0).toFixed(4)} UA)`); }
// 4. Choques: momento conservado, fusión lenta y fragmentación rápida
for (const [id, want] of [['fusion', 'fusión'], ['rotura', 'fragmentos'], ['theia', 'fragmentos']]) { const [w] = mk(id); const p0 = w.momentum(), n0 = w.B.length;
  let t = 0; for (let k = 0; k < 4000 && w.B.length === n0; k++) t += w.advance(1e-6, 50);
  const p1 = w.momentum(), dp = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]) / Math.hypot(...p0);
  const ev = w.events.map((e) => e.text).join(' | ');
  ok(want === 'fusión' ? w.B.length === n0 - 1 : w.B.length > n0, `${id}: ${w.B.length - n0 >= 0 ? '+' : ''}${w.B.length - n0} cuerpos · ${ev.slice(0, 120)}`);
  ok(dp < 1e-9, `${id}: momento conservado en el choque (${dp.toExponential(1)})`); }
// 5. Marea: la estrella se despedaza antes del horizonte
{ const [w] = mk('marea'); let t = 0; for (let k = 0; k < 4000 && !w.events.length; k++) t += w.advance(0.001, 2000);
  ok(w.events.some((e) => e.kind === 'tide'), 'la estrella se despedaza por marea: ' + (w.events[0] || {}).text); }
// 6. Horizonte: algo que cae directo desaparece y la masa se suma
{ const w = new P.World(); const H = w.add({ type: 'agujero', m: 10 }); w.add({ type: 'neutrones', m: 1e-6, x: 0.001, vx: 0 }); let t = 0; for (let k = 0; k < 2000 && w.B.length > 1; k++) t += w.advance(1e-6, 500);
  ok(w.B.length === 1 && Math.abs(H.m - 10.000001) < 1e-9, 'lo que cruza el horizonte suma su masa al agujero'); }
// 7. Todos los presets arrancan y avanzan sin números inválidos
for (const p of P.PRESETS) { const w = new P.World(); const o = p.make(w); for (let k = 0; k < 30; k++) w.advance(o.rate / 60, 400);
  ok(w.B.every((b) => isFinite(b.x + b.vx + b.m)), `preset ${p.id}: ${w.B.length} cuerpos, ${w.substeps} pasos en el último cuadro`); }
console.log(bad ? `${bad} fallas` : 'Todo OK');
