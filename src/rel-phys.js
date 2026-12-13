// Relojes que marchan distinto: relatividad especial (velocidad) y general (gravedad).
(function (root) {
'use strict';
const C = 299792458, G = 6.674e-11, YR = 365.25 * 86400, LY = C * YR, GE = 9.80665, ME = 5.972e24, RE = 6.371e6, MSUN = 1.98847e30;
const gamma = (b) => 1 / Math.sqrt(1 - b * b);
// Viaje de ida y vuelta a una distancia D (años luz)
// 1) a velocidad constante v (fracción de c), con giros instantáneos
function tripConst(Dly, b) { const t = 2 * Dly / b; return { earth: t, ship: t / gamma(b), vmax: b }; }
// 2) con aceleración propia constante a (en g): acelera la mitad del camino de ida, frena, y lo mismo a la vuelta
function tripAccel(Dly, ag) { const a = ag * GE, ca = C / a / YR, c2a = C * C / a / LY; // c/a en años, c²/a en años luz
  const tq = ca * Math.acosh(1 + Dly / 2 / c2a); // tiempo propio de un cuarto del viaje
  const tE = ca * Math.sinh(tq / ca); return { earth: 4 * tE, ship: 4 * tq, vmax: Math.tanh(tq / ca) }; }
// Línea de universo para dibujar: posición x (años luz) y tiempo propio τ en función del tiempo terrestre t (años)
function worldline(Dly, opt) {
  const pts = [];
  if (opt.mode === 'const') { const T = 2 * Dly / opt.b, g = gamma(opt.b); for (let i = 0; i <= 200; i++) { const t = T * i / 200, x = t <= T / 2 ? opt.b * t : Dly - opt.b * (t - T / 2); pts.push([t, x, t / g]); } return pts; }
  const a = opt.g * GE, ca = C / a / YR, c2a = C * C / a / LY, R = tripAccel(Dly, opt.g), tq = R.ship / 4, tE = R.earth / 4;
  for (let i = 0; i <= 400; i++) { const tau = R.ship * i / 400, k = Math.floor(Math.min(3.999, tau / tq)), s = tau - k * tq; let t, x;
    const xa = (u) => c2a * (Math.cosh(u / ca) - 1), ta = (u) => ca * Math.sinh(u / ca);
    if (k === 0) { t = ta(s); x = xa(s); } else if (k === 1) { t = 2 * tE - ta(tq - s); x = Dly - xa(tq - s); } else if (k === 2) { t = 2 * tE + ta(s); x = Dly - xa(s); } else { t = 4 * tE - ta(tq - s); x = xa(tq - s); }
    pts.push([t, x, tau]); }
  return pts;
}
// Reloj en órbita alrededor de la Tierra comparado con uno en el suelo (por día): gravedad (+) y velocidad (−)
function gps(altKm) { const r = RE + altKm * 1e3, v2 = G * ME / r;
  const grav = G * ME / (C * C) * (1 / RE - 1 / r) * 86400, vel = -0.5 * v2 / (C * C) * 86400, ground = -0.5 * Math.pow(2 * Math.PI * RE / 86164, 2) / (C * C) * 86400 * 0; // el giro de la Tierra se ignora (≈0,1 µs/día)
  return { grav: grav * 1e6, vel: vel * 1e6, net: (grav + vel) * 1e6, v: Math.sqrt(v2), err: (grav + vel) * C / 1000 }; } // µs/día y km/día de error
// Cerca de una masa (Kerr en el ecuador, unidades G = c = M = 1): reloj quieto y reloj en órbita circular
function staticRate(r, a) { return Math.sqrt(Math.max(0, 1 - 2 / r)); } // en el ecuador de Kerr el reloj quieto marcha como en Schwarzschild: √(1 − 2M/r)
function orbitRate(r, a) { const x = 1 - 3 / r + 2 * a / Math.pow(r, 1.5); return x > 0 ? Math.sqrt(x) / (1 + a / Math.pow(r, 1.5)) : 0; }
function isco(a) { const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a)), z2 = Math.sqrt(3 * a * a + z1 * z1); return 3 + z2 - Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)); }
function horizon(a) { return 1 + Math.sqrt(1 - a * a); }
const api = { C, G, YR, LY, GE, ME, RE, MSUN, gamma, tripConst, tripAccel, worldline, gps, staticRate, orbitRate, isco, horizon };
if (typeof module !== 'undefined') module.exports = api; else root.RelPhys = api;
})(typeof window !== 'undefined' ? window : globalThis);
