const S = require('../src/star-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const near = (a, b, t) => Math.abs(a - b) <= t;
const sun = S.at(1, 4.6e9); ok(near(sun.L, 1, 0.08) && near(sun.T, 5772, 120) && near(sun.R, 1, 0.08), `Sol hoy: L ${sun.L.toFixed(3)}, T ${Math.round(sun.T)} K, R ${sun.R.toFixed(3)}`);
const z = S.at(1, 0); ok(near(z.L, 0.7, 0.05), `Sol al nacer: L ${z.L.toFixed(2)} (≈0,7: el Sol joven brillaba un 30 % menos)`);
ok(near(S.tMS(15) / 1e6, 11, 1) && near(S.tMS(25) / 1e6, 6.5, 0.6), `vida en la secuencia principal: 15 M☉ ${(S.tMS(15) / 1e6).toFixed(1)} Ma, 25 M☉ ${(S.tMS(25) / 1e6).toFixed(1)} Ma (modelos: 11 y 6,5)`);
let rmax = 0, P = S.track(1); for (let t = 1e10; t < 1.25e10; t += 1e6) { const s = S.at(1, t, P); if (s.ph === 'rgb' || s.ph === 'agb') rmax = Math.max(rmax, s.R); } ok(rmax > 100 && rmax < 300, `radio máximo del Sol de gigante: ${Math.round(rmax)} R☉ (≈ la órbita de Venus o de la Tierra)`);
ok(near(S.wdMass(1), 0.57, 0.03), `el Sol termina como enana blanca de ${S.wdMass(1).toFixed(2)} M☉ (≈0,55-0,6)`);
ok(near(S.wdRadius(0.6) * 696000, 8800, 1500), `radio de una enana blanca de 0,6 M☉: ${Math.round(S.wdRadius(0.6) * 696000)} km (≈ la Tierra)`);
{ const w = S.at(1, 2.2e10); ok(w.ph === 'wd' && w.L < 1e-3, `enana blanca vieja: L ${w.L.toExponential(1)} L☉, T ${Math.round(w.T)} K`); }
ok(S.fate(15).kind === 'estrella de neutrones' && S.fate(30).kind === 'agujero negro' && S.fate(3).kind === 'enana blanca', 'destinos: 3 → enana blanca, 15 → neutrones, 30 → agujero negro');
{ const b = S.at(18, S.tMS(18) * 1.08); ok(b.ph === 'rsg' && b.R > 400, `18 M☉ de supergigante roja: R ${Math.round(b.R)} R☉ (Betelgeuse ≈ 700-1000)`); }
{ const e = S.at(18, S.tMS(18) * 1.2); ok(!e.alive && e.fate.kind === 'estrella de neutrones', '18 M☉ explota y deja una estrella de neutrones'); }
// coherencia: L y T finitos y positivos en toda la vida, para masas de 0,5 a 100
let fin = true; for (const M of [0.5, 0.8, 1, 1.3, 2, 2.9, 4, 7.9, 8.1, 15, 30, 45, 100]) { const P = S.track(M); for (let i = 1; i < P.length; i++) if (!(P[i].t > P[i - 1].t)) fin = false; const end = P[P.length - 1].t; for (let k = 0; k <= 400; k++) { const s = S.at(M, end * k / 400, P); if (s.alive && !(s.L > 0 && s.T > 0 && isFinite(s.R))) fin = false; } }
ok(fin, 'trayectorias crecientes en el tiempo y valores válidos para todas las masas');
ok(S.bbColor(3000)[2] < S.bbColor(10000)[2] && S.bbColor(5772)[0] === 255, 'colores: las frías rojizas, las calientes azuladas');
console.log(bad ? bad + ' fallas' : 'Todo OK');
