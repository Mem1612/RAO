// Vida de una estrella según su masa (composición solar, sin rotación). Trayectorias esquemáticas en el diagrama HR:
// los puntos de partida, las duraciones y los finales siguen modelos publicados (Ginebra, Schaller et al. 1992;
// Hurley et al. 2000; relación masa inicial-final de Cummings et al. 2018), con números aproximados.
(function (root) {
'use strict';
const TSUN = 5772;
const lerp = (a, b, f) => a + (b - a) * f;
// interpolación en logaritmos sobre una tabla [[M, ...valores]]
function tab(T, M, k) { const lm = Math.log10(M); if (M <= T[0][0]) return T[0][k]; for (let i = 1; i < T.length; i++) if (M <= T[i][0]) { const a = T[i - 1], b = T[i], f = (lm - Math.log10(a[0])) / (Math.log10(b[0]) - Math.log10(a[0])); return Math.pow(10, lerp(Math.log10(a[k]), Math.log10(b[k]), f)); } return T[T.length - 1][k]; }
// [masa, vida en la secuencia principal (millones de años), L al nacer (L☉), Teff al nacer (K)]
const ZAMS = [[0.5, 1e5, 0.04, 3800], [0.8, 2.5e4, 0.25, 4900], [1, 1.0e4, 0.70, 5600], [1.5, 2.7e3, 4.5, 7000], [2, 1.16e3, 15, 9000], [3, 3.5e2, 80, 12500], [5, 1.0e2, 550, 17000], [9, 2.6e1, 3500, 24000], [12, 1.4e1, 9000, 28000], [15, 1.1e1, 1.8e4, 31000], [20, 8.0, 4.0e4, 34500], [25, 6.5, 7.5e4, 38000], [40, 4.3, 2.2e5, 43000], [60, 3.5, 4.5e5, 46000], [100, 3.0, 1.1e6, 50000]];
const tMS = (M) => tab(ZAMS, M, 1) * 1e6, L0 = (M) => tab(ZAMS, M, 2), T0 = (M) => tab(ZAMS, M, 3);
// enana blanca: masa final (Cummings et al. 2018) y radio (relación de Nauenberg)
function wdMass(M) { return M < 0.85 ? 0.08 * 0.85 + 0.489 : M < 2.85 ? 0.08 * M + 0.489 : M < 3.6 ? 0.187 * M + 0.184 : Math.min(1.35, 0.107 * M + 0.471); }
function wdRadius(m) { const MCH = 1.44, x = Math.pow(MCH / m, 2 / 3) - Math.pow(m / MCH, 2 / 3); return 0.0112 * Math.sqrt(Math.max(x, 1e-4)); }
function fate(M) { return M < 8 ? { kind: 'enana blanca', m: wdMass(M) } : M < 20 ? { kind: 'estrella de neutrones', m: 1.4 } : M < 40 ? { kind: 'agujero negro', m: Math.min(M * 0.3, 15) } : { kind: 'agujero negro', m: Math.min(M * 0.25, 25), direct: true }; }
const teffOf = (L, R) => TSUN * Math.pow(L, 0.25) / Math.sqrt(R), radiusOf = (L, T) => Math.sqrt(L) / Math.pow(T / TSUN, 2);

// Trayectoria: lista de nodos {t (años), L, T, ph}; entre nodos se interpola en logaritmos
function track(M) {
  const t1 = tMS(M), La = L0(M), Ta = T0(M), low = M < 1.1, P = [];
  const LT = La * (low ? 2.6 : 2.2), TT = Ta * (low ? 1 : 0.8);
  for (let i = 0; i <= 20; i++) { const f = i / 20, g = Math.pow(f, 1.15); // secuencia principal: quema hidrógeno en el centro
    const T = low ? Ta * (1 + 0.035 * Math.sin(Math.PI * f)) * (1 - 0.02 * f) : Ta * Math.pow(TT / Ta, Math.pow(f, 1.4));
    P.push({ t: f * t1, L: La * Math.pow(LT / La, g), T, ph: 'ms' }); }
  let t = t1;
  if (M < 8) {
    const deg = M < 2, Ltip = deg ? 2500 : 60 * Math.pow(M, 2.5), Tbase = deg ? 4900 : 5000 - 60 * M, sg = deg ? 0.07 : 0.012, rg = deg ? 0.06 : 0.01;
    t += sg * t1; P.push({ t, L: LT * 1.3, T: Tbase, ph: 'sub' });                    // subgigante: el centro se queda sin hidrógeno
    t += rg * t1; P.push({ t, L: Ltip, T: deg ? 3200 : 4000, ph: 'rgb' });            // gigante roja
    const Lhb = deg ? 50 : Ltip * 0.6, The = deg ? 4900 : Math.min(9000, 4500 + 700 * M), he = deg ? 0.012 : 0.1;
    t += deg ? 1e5 : 0.005 * t1; P.push({ t, L: Lhb, T: The, ph: 'he' });             // se enciende el helio (en M < 2: destello de helio)
    t += he * t1; P.push({ t, L: Lhb * 1.3, T: deg ? 4700 : 4600, ph: 'he' });
    const Lagb = deg ? 5000 : Math.min(6e4, Ltip * 5); t += (deg ? 0.004 : 0.01) * t1; P.push({ t, L: Lagb, T: 3000, ph: 'agb' }); // rama asintótica
    t += 1e4; P.push({ t, L: Lagb * 0.9, T: 30000, ph: 'pn' }); t += 2e4; P.push({ t, L: Lagb * 0.7, T: 110000, ph: 'pn' }); // nebulosa planetaria
    const m = wdMass(M), R = wdRadius(m);
    for (const tc of [1e5, 1e6, 1e7, 1e8, 1e9, 3e9, 1e10, 2e10]) { // enfriamiento de la enana blanca (ley de Mestel): t ≈ 8,8 Myr·(M/0,6)^(5/7)·L^(−5/7)
      const L = Math.pow(tc / (8.8e6 * Math.pow(m / 0.6, 5 / 7)), -1.4); P.push({ t: t + tc, L, T: teffOf(L, R), ph: 'wd' }); }
  } else {
    const ws = M >= 40; // las muy masivas pierden su envoltura y quedan como Wolf-Rayet, calientes
    t += 0.01 * t1; P.push({ t, L: LT * 1.15, T: ws ? 60000 : 3600, ph: ws ? 'wr' : 'rsg' }); // cruce a supergigante
    t += 0.1 * t1; P.push({ t, L: LT * 1.35, T: ws ? 120000 : 3500, ph: ws ? 'wr' : 'rsg' }); // quema helio y más pesados
    t += 1; P.push({ t, L: LT * 1.35, T: ws ? 120000 : 3500, ph: 'sn' });
  }
  return P;
}
const PH = { ms: 'Secuencia principal', sub: 'Subgigante', rgb: 'Gigante roja', he: 'Quema helio', agb: 'Rama asintótica de gigantes', pn: 'Nebulosa planetaria', wd: 'Enana blanca', rsg: 'Supergigante roja', wr: 'Estrella Wolf-Rayet', sn: 'Colapso del núcleo', rem: 'Resto' };
// estado a una edad t (años)
function at(M, t, P) {
  P = P || track(M); if (t <= 0) t = 0;
  for (let i = 1; i < P.length; i++) if (t <= P[i].t) { const a = P[i - 1], b = P[i], f = (t - a.t) / Math.max(b.t - a.t, 1e-9), wdph = b.ph === 'wd' && a.ph === 'wd';
    const fl = wdph ? Math.log(t / a.t) / Math.log(b.t / a.t) : f; // el enfriamiento va en escala logarítmica de tiempo
    const L = Math.pow(10, lerp(Math.log10(a.L), Math.log10(b.L), fl)), T = Math.pow(10, lerp(Math.log10(a.T), Math.log10(b.T), fl));
    const ph = b.ph === 'sn' ? a.ph : (a.ph === b.ph ? b.ph : (f < 0.02 ? a.ph : b.ph));
    return { t, L, T, R: ph === 'wd' ? wdRadius(wdMass(M)) : radiusOf(L, T), ph, alive: true }; }
  const last = P[P.length - 1], F = fate(M);
  if (M < 8) return { t, L: last.L, T: last.T, R: wdRadius(F.m), ph: 'wd', alive: true };
  return { t, L: 0, T: 0, R: 0, ph: 'rem', alive: false, fate: F };
}
// color de un cuerpo negro a esa temperatura (aproximación de Tanner Helland), sRGB 0..255
function bbColor(T) { const t = T / 100; let r, g, b;
  r = t <= 66 ? 255 : 329.7 * Math.pow(t - 60, -0.1332); g = t <= 66 ? 99.47 * Math.log(t) - 161.1 : 288.1 * Math.pow(t - 60, -0.0755); b = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305.0;
  const c = (x) => Math.max(0, Math.min(255, Math.round(x))); return [c(r), c(g), c(b)]; }
// estrellas reales para ubicar en el diagrama (valores aproximados)
const STARS = [['Sol', 1, 5772], ['Sirio A', 25.4, 9940], ['Sirio B', 0.056, 25000], ['Vega', 40, 9600], ['Próxima Centauri', 0.0017, 3042], ['Betelgeuse', 1.0e5, 3600], ['Rigel', 1.2e5, 12100], ['Aldebarán', 440, 3900], ['Arturo', 170, 4290], ['Espiga', 2.0e4, 25300]];
const api = { tMS, L0, T0, track, at, fate, wdMass, wdRadius, teffOf, radiusOf, bbColor, PH, STARS, TSUN };
if (typeof module !== 'undefined') module.exports = api; else root.StarPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
