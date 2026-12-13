const E = require('../src/ephem.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const J = (s) => E.jd(new Date(s + 'T00:00:00Z'));
const dl = (a, b) => { let d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };
// oposición: el planeta y la Tierra tienen la misma longitud heliocéntrica; conjunción inferior de Venus: ídem
for (const [n, date, what] of [['Marte', '2025-01-16', 'oposición de Marte'], ['Júpiter', '2024-12-07', 'oposición de Júpiter'], ['Saturno', '2024-09-08', 'oposición de Saturno'], ['Venus', '2025-03-23', 'conjunción inferior de Venus'], ['Marte', '2020-10-13', 'oposición de Marte 2020']]) {
  const j = J(date), a = E.lon(E.helio(n, j)), t = E.lon(E.helio('Tierra', j)); ok(dl(a, t) < 1.5, `${what} (${date}): diferencia ${dl(a, t).toFixed(2)}°`); }
// equinoccio de marzo 2024 (día 20): la Tierra vista desde el Sol a 180° (el Sol a 0° visto desde la Tierra)
{ const t = E.lon(E.all(J('2024-03-20')).Tierra); ok(dl(t, 180) < 1, `equinoccio de marzo 2024: Tierra a ${t.toFixed(2)}° heliocéntricos`); }
// perihelio de la Tierra a principios de enero: distancia mínima ≈0,9833 UA
{ const p = E.helio('Tierra', J('2025-01-04')), r = Math.hypot(...p); ok(Math.abs(r - 0.9833) < 0.001, `perihelio de la Tierra 2025: ${r.toFixed(4)} UA`); }
// Luna: luna llena 2025-01-13 (Luna opuesta al Sol vista desde la Tierra); distancia entre 356 000 y 407 000 km
{ const j = J('2025-01-13') + 0.95, m = E.moonGeo(j), s = E.helio('Tierra', j); const lm = E.lon(m), ls = (E.lon(s) + 180) % 360;
  ok(dl(lm, ls) > 170, `luna llena del 13/1/2025: Luna a ${dl(lm, ls).toFixed(1)}° del Sol`); const r = Math.hypot(...m) * 149597870.7; ok(r > 356000 && r < 407000, `distancia Tierra-Luna ${Math.round(r)} km`); }
console.log(bad ? bad + ' fallas' : 'Todo OK');
