const B = require('../src/bbh-phys.js');
let bad = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FALLA ') + m); if (!c) bad++; };
const near = (a, b, t) => Math.abs(a - b) <= t;
{ const r = B.remnant(1, 1); ok(near(r.af, 0.6865, 0.001), `masas iguales: giro final ${r.af.toFixed(4)} (relatividad numérica 0,686)`); ok(near(r.erad, 0.0484, 0.001), `masas iguales: energía radiada ${(r.erad * 100).toFixed(2)} % (≈4,8 %)`); }
{ const r = B.remnant(1, 1e-4); ok(r.af < 0.001 && r.erad < 1e-5, 'masa muy desigual: casi no gira ni radia'); }
{ const q = B.qnm(0); ok(near(q.w, 0.3737, 0.006) && near(q.Q, 2.10, 0.03), `Schwarzschild: ωM ${q.w.toFixed(4)} (exacto 0,3737), Q ${q.Q.toFixed(3)} (exacto 2,10)`); }
ok(near(B.zOf(410), 0.09, 0.006), `z a 410 Mpc: ${B.zOf(410).toFixed(3)} (GW150914: 0,09)`);
ok(near(B.zOf(5300), 0.82, 0.03), `z a 5,3 Gpc: ${B.zOf(5300).toFixed(3)} (GW190521: 0,82)`);
const S = B.system(36, 29, 410);
ok(near(S.rem.Mf, 62, 1.5), `GW150914 masa final ${S.rem.Mf.toFixed(1)} M☉ (62)`); ok(near(S.rem.Erad, 3.0, 0.5), `energía radiada ${S.rem.Erad.toFixed(2)} M☉ (3,0 ± 0,5)`); ok(near(S.a, 0.67, 0.05), `giro final ${S.a.toFixed(3)} (0,67)`);
ok(near(S.fq, 251, 20), `campaneo: ${S.fq.toFixed(0)} Hz (≈250 Hz)`); ok(near(S.tq * 1000, 4.0, 0.6), `se apaga en τ = ${(S.tq * 1000).toFixed(2)} ms (≈4 ms)`);
ok(near(S.Mc * (1 + S.z), 30.4, 1), `masa de chirrido en el detector ${(S.Mc * (1 + S.z)).toFixed(1)} M☉ (≈30)`);
ok(S.tauOf(35) > 0.1 && S.tauOf(35) < 0.4, `de 35 Hz al choque: ${(S.tauOf(35) * 1000).toFixed(0)} ms (la señal duró ≈0,2 s)`);
ok(S.hPeak > 0.8e-21 && S.hPeak < 3e-21, `amplitud pico (orientación ideal) ${S.hPeak.toExponential(2)} (medida ≈1,0e-21)`);
ok(S.L(S.fm) > 1e48 && S.L(S.fm) < 3.6e49, `potencia al final de la espiral ${S.L(S.fm).toExponential(2)} W: menor que el pico medido en la unión (3,6e49), como debe ser`);
// fórmula del cuadrupolo contra un caso de libro: dos masas solares a 1 UA de distancia... comprobación de unidades con c⁵/G
ok(near(B.C5G / 3.63e52, 1, 0.01), 'c⁵/G = 3,63 × 10⁵² W');
// continuidad de la onda: sin saltos en las uniones
for (const t of [S.tm, 0]) { const a = S.h(t - 1e-7), b = S.h(t + 1e-7); ok(Math.abs(a - b) < 0.05 * S.hPeak, `onda continua en t = ${(t * 1000).toFixed(2)} ms`); }
ok(Math.abs(S.freq(S.tm - 1e-9) - S.freq(S.tm + 1e-9)) < 1, 'frecuencia continua en la unión');
let mono = true; for (let t = S.tm - 0.1; t < 0; t += 1e-4) if (S.freq(t + 1e-4) < S.freq(t)) mono = false; ok(mono, 'la frecuencia sube siempre antes del pico (chirrido)');
const S2 = B.system(85, 66, 5300); ok(near(S2.rem.Mf, 142, 6), `GW190521 masa final ${S2.rem.Mf.toFixed(0)} M☉ (142, con incertidumbre +28/−16)`);
const S3 = B.system(1e6, 1e6, 6700); ok(S3.fq > 1e-3 && S3.fq < 1e-2, `supermasivos: campaneo a ${(S3.fq * 1000).toFixed(2)} mHz (rango de LISA)`);
console.log(bad ? bad + ' fallas' : 'Todo OK');
