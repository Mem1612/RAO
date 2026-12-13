// Posiciones aproximadas de los planetas (JPL, "Approximate Positions of the Planets", tabla 1800-2050:
// elementos keplerianos en J2000 y su cambio por siglo) y de la Luna (teoría lunar simplificada).
(function (root) {
'use strict';
const D = Math.PI / 180;
// nombre: [a, e, I, L, ϖ, Ω] y tasas por siglo juliano
const EL = {
  Mercurio: [[0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593], [0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081]],
  Venus: [[0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255], [0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418]],
  Tierra: [[1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0], [0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0]],
  Marte: [[1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891], [0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343]],
  'Júpiter': [[5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909], [-0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106]],
  Saturno: [[9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448], [-0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794]],
  Urano: [[19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503], [-0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589]],
  Neptuno: [[30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574], [0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664]],
  // Plutón: de la versión anterior de la misma tabla (antes de 2013), menos precisa
  'Plutón': [[39.48211675, 0.24882730, 17.14001206, 238.92903833, 224.06891629, 110.30393684], [-0.00031596, 0.00005170, 0.00004818, 145.20780515, -0.04062942, -0.01183482]],
};
const jd = (date) => date.getTime() / 86400000 + 2440587.5;
function kepler(M, e) { let E = M + e * Math.sin(M); for (let k = 0; k < 20; k++) { const dE = (M - (E - e * Math.sin(E))) / (1 - e * Math.cos(E)); E += dE; if (Math.abs(dE) < 1e-12) break; } return E; }
// heliocéntrica eclíptica J2000 (UA): [X, Y, Z]
function helio(name, JD) {
  const T = (JD - 2451545.0) / 36525, [e0, r] = EL[name], el = e0.map((v, i) => v + r[i] * T);
  const [a, e, I, L, wb, Om] = el, w = (wb - Om) * D, M = ((L - wb) % 360) * D;
  const E = kepler(M, e), xp = a * (Math.cos(E) - e), yp = a * Math.sqrt(1 - e * e) * Math.sin(E);
  const cw = Math.cos(w), sw = Math.sin(w), cO = Math.cos(Om * D), sO = Math.sin(Om * D), cI = Math.cos(I * D), sI = Math.sin(I * D);
  return [(cw * cO - sw * sO * cI) * xp + (-sw * cO - cw * sO * cI) * yp, (cw * sO + sw * cO * cI) * xp + (-sw * sO + cw * cO * cI) * yp, (sw * sI) * xp + (cw * sI) * yp];
}
// Luna geocéntrica (eclíptica de la fecha, aproximación de un término por elemento; error ~0,3° y ~3000 km)
function moonGeo(JD) {
  const d = JD - 2451545.0, Lm = (218.316 + 13.176396 * d) * D, Mm = (134.963 + 13.064993 * d) * D, F = (93.272 + 13.229350 * d) * D;
  const lam = Lm + 6.289 * D * Math.sin(Mm), bet = 5.128 * D * Math.sin(F), dist = (385001 - 20905 * Math.cos(Mm)) / 149597870.7;
  return [dist * Math.cos(bet) * Math.cos(lam), dist * Math.cos(bet) * Math.sin(lam), dist * Math.sin(bet)];
}
// posiciones de todo para una fecha; la Tierra se separa del baricentro Tierra-Luna
function all(JD) {
  const out = {}; for (const n of Object.keys(EL)) out[n] = helio(n, JD);
  const mg = moonGeo(JD), emb = out.Tierra, k = 1 / 82.30056;
  out.Tierra = [emb[0] - mg[0] * k / (1 + k), emb[1] - mg[1] * k / (1 + k), emb[2] - mg[2] * k / (1 + k)];
  out.Luna = [out.Tierra[0] + mg[0], out.Tierra[1] + mg[1], out.Tierra[2] + mg[2]];
  return out;
}
const lon = (p) => ((Math.atan2(p[1], p[0]) / D) % 360 + 360) % 360;
const api = { EL, jd, helio, moonGeo, all, lon, D };
if (typeof module !== 'undefined') module.exports = api; else root.Ephem = api;
})(typeof window !== 'undefined' ? window : globalThis);
