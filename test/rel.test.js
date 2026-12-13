const R = require('../src/rel-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const near = (a, b, t) => Math.abs(a - b) <= t;
{ const t = R.tripConst(4.24, 0.8); ok(near(t.earth, 10.6, 0.01) && near(t.ship, 6.36, 0.01), `Próxima a 0,8c: Tierra ${t.earth.toFixed(2)} años, nave ${t.ship.toFixed(2)}`); }
{ const t = R.tripAccel(26000, 1); ok(near(t.ship / 2, 19.8, 0.3), `al centro galáctico (26 000 a.l.) a 1 g, ida: ${(t.ship / 2).toFixed(1)} años a bordo (≈20)`); ok(t.earth > 52000 && t.earth < 52010, `en la Tierra pasan ${Math.round(t.earth)} años`); }
{ const t = R.tripAccel(0.001, 1); ok(near(t.earth, t.ship, 1e-3 * t.ship), 'distancias cortas: casi sin diferencia (menos de 0,1 %)'); }
{ const w = R.worldline(10, { mode: 'acc', g: 1 }), e = w[w.length - 1], t = R.tripAccel(10, 1); ok(near(e[0], t.earth, 1e-6) && near(e[1], 0, 1e-6) && near(e[2], t.ship, 1e-9), 'la línea de universo vuelve a la Tierra con los tiempos correctos'); let ok2 = true; for (let i = 1; i < w.length; i++) { const dt = w[i][0] - w[i - 1][0], dx = Math.abs(w[i][1] - w[i - 1][1]); if (dx > dt + 1e-9) ok2 = false; } ok(ok2, 'nunca supera la velocidad de la luz'); }
{ const g = R.gps(20200); ok(near(g.grav, 45.7, 0.3) && near(g.vel, -7.2, 0.15) && near(g.net, 38.5, 0.4), `GPS: gravedad +${g.grav.toFixed(1)}, velocidad ${g.vel.toFixed(1)}, neto +${g.net.toFixed(1)} µs/día (≈ +45,7 −7,2 = +38,5)`); ok(near(g.err, 11.5, 0.3), `error de posición sin corregir: ${g.err.toFixed(1)} km por día`); }
{ let lo = 100, hi = 10000; for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (R.gps(m).net < 0) lo = m; else hi = m; } ok(near(lo, 3186, 30), `altura donde los dos efectos se cancelan: ${Math.round(lo)} km (≈3190, la mitad del radio terrestre)`); }
{ const i = R.gps(400); ok(i.net < 0, `en la estación espacial (400 km) el reloj atrasa ${(-i.net).toFixed(1)} µs/día: gana la velocidad`); }
ok(near(R.isco(0), 6, 1e-9) && near(R.isco(1 - 1e-9), 1, 0.01), 'última órbita estable: 6M sin giro, M con giro máximo');
ok(near(R.orbitRate(6, 0), Math.sqrt(0.5), 1e-12), `reloj en la última órbita de Schwarzschild: ${R.orbitRate(6, 0).toFixed(4)} (√½)`);
{ const a = 0.999, r = R.isco(a); ok(R.orbitRate(r, a) < 0.25, `con giro 0,999 en la última órbita el reloj marcha a ${R.orbitRate(r, a).toFixed(3)}`); }
ok(near(R.staticRate(2.0000001, 0), 0, 0.001) && near(R.staticRate(1e9, 0), 1, 1e-8), 'reloj quieto: se detiene en el horizonte, normal lejos');
console.log(bad ? bad + ' fallas' : 'Todo OK');
