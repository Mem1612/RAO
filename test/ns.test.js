const N = require('../src/ns-phys.js');
const ok = (c, m) => { if (!c) { console.log('FALLA', m); process.exitCode = 1; } else console.log('ok', m); };
const d = N.derived(1.4, 'media');
console.log(d);
ok(Math.abs(d.R - 12.2) < 0.05, 'radio 1,4 M☉ intermedia ≈ 12,2 km');
ok(Math.abs(d.rs - 4.134) < 0.01, 'radio de Schwarzschild 1,4 M☉ = 4,13 km');
ok(d.vis > 0.7 && d.vis < 0.85, 'se ve más del 70 % de la superficie desde lejos');
ok(d.g > 1e12 && d.g < 3e12, 'gravedad superficial ~10¹² m/s²');
const I = d.I; ok(I > 1e45 && I < 2e45, 'momento de inercia ~1,3×10⁴⁵ g cm² (' + I.toExponential(2) + ')');
// Cangrejo: B = 3,8e12 G, P0 = 19 ms, edad 970 años → P ≈ 33 ms y Ṗ ≈ 4×10⁻¹³
const s = N.spin(0.019, 3.8e12, 970); console.log(s);
ok(Math.abs(s.P - 0.0337) < 0.003, 'período del Cangrejo hoy ≈ 33,7 ms');
ok(s.Pd > 3e-13 && s.Pd < 5e-13, 'Ṗ del Cangrejo ≈ 4,2×10⁻¹³');
ok(s.Edot > 1e38 && s.Edot < 1e39, 'potencia de frenado del Cangrejo ~5×10³⁸ erg/s');
const f = N.chirpF(100, 1.188); ok(Math.abs(f - 24) < 1, 'GW170817: 24 Hz a 100 s del choque (' + f.toFixed(1) + ')');
const a = N.separation(100, 2.74, 1.188); ok(a > 350 && a < 450, 'GW170817: separación ≈ 400 km a 100 s (' + a.toFixed(0) + ' km)');
ok(N.spin(1, 1e10, 1e9).dead === true, 'púlsar viejo y lento cruza la línea de la muerte');
ok(N.derived(2.4, 'blanda').stable === false && N.derived(2.4, 'rigida').stable === true, 'masa máxima depende del modelo');
