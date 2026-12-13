const G = require('../src/geo-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const near = (a, b, tol) => Math.abs(a - b) <= tol;
// valores de la tabla de PREM
const M = G.mass(6371); ok(near(M / 5.974e24, 1, 0.002), `masa total ${M.toExponential(4)} kg (PREM 5,974e24)`);
const I = G.I() / (M * 6.371e6 ** 2); ok(near(I, 0.3308, 0.001), `momento de inercia I/MR² = ${I.toFixed(4)} (PREM 0,3308)`);
ok(near(G.grav(6371), 9.82, 0.03), `gravedad en superficie ${G.grav(6371).toFixed(3)} m/s²`);
ok(near(G.grav(3480), 10.68, 0.03), `gravedad en el borde del núcleo ${G.grav(3480).toFixed(3)} (PREM 10,68)`);
ok(near(G.pres(3480) / 1e9, 135.75, 1.5), `presión en el borde del núcleo ${(G.pres(3480) / 1e9).toFixed(1)} GPa (PREM 135,75)`);
ok(near(G.pres(1221.5) / 1e9, 328.85, 2), `presión en el borde del núcleo interno ${(G.pres(1221.5) / 1e9).toFixed(1)} GPa (PREM 328,85)`);
ok(near(G.pres(0) / 1e9, 363.85, 2.5), `presión en el centro ${(G.pres(0) / 1e9).toFixed(1)} GPa (PREM 363,85)`);
const t = [[3480, true, 'vp', 8.065], [3480, false, 'vp', 13.716], [3480, false, 'vs', 7.265], [1221.5, true, 'vp', 11.028], [1221.5, false, 'vp', 10.356], [0, false, 'vs', 3.668], [5701, true, 'vp', 10.751], [5701, false, 'vp', 10.267], [0, false, 'rho', 13.088], [3480, true, 'rho', 9.903], [3480, false, 'rho', 5.566]];
for (const [r, below, k, v] of t) { const a = G.at(r, below)[k]; ok(near(a, v, 0.01), `${k} en r=${r} (${below ? 'abajo' : 'arriba'}): ${a.toFixed(3)} (PREM ${v})`); }
ok(G.at(2000).vs === 0, 'onda S nula en el núcleo externo líquido');
// zona de sombra de las ondas P: sin llegadas directas entre ~104° y ~140°
const arr = [], inner = []; for (let k = 1; k <= 400; k++) { const a = G.ray(k / 400 * Math.PI / 2 * 0.999, 'P', 6); if (a.end) { const d = a.end * 180 / Math.PI; if (a.minR < 1230) inner.push(d); else arr.push(d); } }
ok(inner.length > 5 && inner.some((d) => d > 110 && d < 140), `rayos que tocan el núcleo interno: ${inner.length}, algunos caen en la sombra (lo que vio Inge Lehmann en 1936)`);
{ const a = G.ray(0.001, 'P', 6); ok(near(a.end * 180 / Math.PI, 180, 1), `rayo casi vertical llega a ${(a.end * 180 / Math.PI).toFixed(2)}° (antípoda)`); }
const core = arr.filter((d) => d >= 140).length; ok(core > 20, `${core} rayos atraviesan el núcleo y llegan a más de 140°`);
const inGap = arr.filter((d) => d > 105 && d < 140).length; ok(arr.length > 300 && inGap === 0, `rayos P: ${arr.length} llegan, ${inGap} caen en la sombra 105°–140°; máximo por el manto ${Math.max(...arr.filter((d) => d < 105)).toFixed(1)}°`);
const S = []; for (let k = 1; k <= 200; k++) { const a = G.ray(k / 200 * Math.PI / 2 * 0.999, 'S', 6); if (a.end) S.push(a.end * 180 / Math.PI); }
ok(Math.max(...S) < 105, `ondas S: no llegan más allá de ${Math.max(...S).toFixed(1)}° (el núcleo líquido las frena)`);
const tu = G.tunnel(); ok(near(2 * tu.half / 60, 38, 1.5), `caída por un túnel al centro y al otro lado: ${(2 * tu.half / 60).toFixed(1)} min; velocidad máxima ${(tu.vmax / 1000).toFixed(2)} km/s`);
ok(G.temp(0) === 288 && near(G.temp(6371), 6100, 1), 'temperatura en extremos');
// tiempos de viaje de la onda P comparados con las tablas de Jeffreys-Bullen/iasp91: ≈ 10 min a 60°, ≈ 20 min a 180°
{ let best = null; for (let k = 1; k <= 600; k++) { const a = G.ray(k / 600 * Math.PI / 2 * 0.999, 'P', 4); if (a.end && a.minR > 3480 && (!best || Math.abs(a.end - Math.PI / 3) < Math.abs(best.end - Math.PI / 3))) best = a; }
  ok(near(best.t, 600, 25), `onda P a ${(best.end * 180 / Math.PI).toFixed(1)}°: ${(best.t / 60).toFixed(2)} min`); }
{ const a = G.ray(0.001, 'P', 4); ok(near(a.t / 60, 20.2, 0.6), `onda P a la antípoda: ${(a.t / 60).toFixed(2)} min`); }
console.log(bad ? bad + ' fallas' : 'Todo OK');
