const K = require('../src/kn-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const near = (a, b, t) => Math.abs(a - b) <= t;
const width = (pts) => { let lo = 1e9, hi = -1e9, blo = 1e9, bhi = -1e9; for (const [x, y] of pts) { lo = Math.min(lo, x); hi = Math.max(hi, x); blo = Math.min(blo, y); bhi = Math.max(bhi, y); } return { lo, hi, w: hi - lo, h: bhi - blo }; };
ok(near(K.rPlus(0, 0), 2, 1e-12) && near(K.rMinus(0, 0), 0, 1e-12), 'Schwarzschild: horizonte en 2M');
ok(near(K.rPlus(1, 0), 1, 1e-12) && near(K.rPlus(0, 1), 1, 1e-12), 'extremos (giro o carga máximos): horizonte en M');
{ const w = width(K.shadow(0, 0, 1.2)); ok(near(w.w / 2, Math.sqrt(27), 1e-3), `sombra de Schwarzschild: radio ${(w.w / 2).toFixed(4)} (√27 = 5,1962)`); }
{ const w = width(K.shadow(0, 1, 1.2)); ok(near(w.w / 2, 4, 1e-3), `sombra con carga máxima: radio ${(w.w / 2).toFixed(4)} (4)`); }
{ const w = width(K.shadow(0.0012, 0, 1.2)), w2 = width(K.shadow(0.0005, 0, 1.2)); ok(near(w.w, w2.w, 0.01) && near(w.h, w2.h, 0.01), 'continuidad al pasar del caso sin giro al de giro chico'); }
{ const w = width(K.shadow(0.9999, 0, Math.PI / 2)); ok(near(w.w, 9, 0.25) && near(Math.min(Math.abs(w.lo), Math.abs(w.hi)), 2, 0.2), `Kerr casi extremo de costado: la sombra va de ${w.lo.toFixed(2)} a ${w.hi.toFixed(2)} (un lado en ≈2, el otro en ≈7)`); }
{ const w = width(K.shadow(0.9, 0, 0.01)), w2 = width(K.shadow(0.9, 0, 0.2)); ok(Math.abs(w.w - w.h) < 0.05 && near(w.h, w2.h, 0.1), `mirado desde el polo, la sombra es redonda (diámetro ${w.w.toFixed(3)}) y empalma con inclinaciones chicas`); }
{ const w = width(K.shadow(0.6, 0.6, 1.0)); ok(w.w > 7 && w.w < 10.4 && w.h > 7, `giro y carga a la vez: ${w.w.toFixed(2)} × ${w.h.toFixed(2)}`); }
{ const r = K.photonOrbits(0, 0); ok(r.length >= 1 && near(r[0], 3, 1e-4), `órbita de la luz sin giro: ${r[0] && r[0].toFixed(4)} (3M)`); }
{ const r = K.photonOrbits(0.999, 0); ok(r.length === 2 && near(r[0], 1.09, 0.06) && near(r[1], 4.0, 0.02), `con giro 0,999: órbitas de la luz a ${r.map((x) => x.toFixed(3)).join(' y ')} (≈1,09 y 4)`); }
ok(near(K.hawkingK(0, 0, 1), 6.17e-8, 1e-10) && K.hawkingK(0.6, 0.8, 1) === 0, 'temperatura de Hawking: 62 nK para 1 M☉; cero en el extremo');
ok(near(K.qMaxC(1) / 1.71e20, 1, 0.01), `carga máxima de 1 M☉: ${K.qMaxC(1).toExponential(2)} C`);
ok(near(K.ergo(0.9, 0, Math.PI / 2), 2, 1e-12) && near(K.ergo(0.9, 0, 0), K.rPlus(0.9, 0), 1e-12), 'ergosfera: 2M en el ecuador, toca el horizonte en los polos');
console.log(bad ? bad + ' fallas' : 'Todo OK');
