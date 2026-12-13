// Interfaz común: menú de secciones con vista previa, botón ☰ y cabina de métricas en vivo.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const svg = (b) => `<svg viewBox="0 0 120 80" aria-hidden="true">${b}</svg>`;
const SECTIONS = [
  { id: 'bh', t: 'Agujero negro', d: 'Un agujero negro con giro calculado en tiempo real con relatividad general. Orbitalo, volá alrededor o caé a través del horizonte.',
    learn: ['Por qué la luz se curva y forma un anillo', 'Por qué un lado del disco brilla más', 'Qué ve alguien lejos cuando caés', 'Cómo lo ve un telescopio como el EHT'],
    p: svg('<defs><radialGradient id="g1"><stop offset=".55" stop-color="#000"/><stop offset=".62" stop-color="#ffcf7a"/><stop offset=".8" stop-color="#ff7a2a" stop-opacity=".5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="120" height="80" fill="#05060a"/><ellipse cx="60" cy="42" rx="52" ry="9" fill="#ff8a3a" opacity=".55"/><circle cx="60" cy="40" r="26" fill="url(#g1)"/><circle cx="60" cy="40" r="15" fill="#000"/><path d="M14 42 Q60 58 106 42" stroke="#ffd08a" stroke-width="2" fill="none"/>') },
  { id: 'ray', t: 'De dónde viene la luz', d: 'Tocá cualquier punto de la imagen del agujero negro y ves el camino exacto que hizo ese rayo de luz hasta tu ojo.',
    learn: ['Imágenes múltiples de una misma estrella', 'Luz que da vueltas antes de escapar', 'Por qué la sombra es más grande que el horizonte'],
    p: svg('<rect width="120" height="80" fill="#05060a"/><circle cx="60" cy="40" r="11" fill="#000" stroke="#ffb08a"/><path d="M8 20 C50 22 78 26 74 44 C70 60 44 56 46 40 C48 30 80 30 112 58" stroke="#6fb7ff" stroke-width="2" fill="none"/><circle cx="8" cy="20" r="3" fill="#fff"/>') },
  { id: 'sb', t: 'Sandbox de gravedad', d: 'Armá y rompé sistemas solares: soles, planetas, lunas y agujeros negros con física real. Órbitas, choques que fusionan o despedazan, astros expulsados y la malla del espacio hundiéndose bajo cada masa.',
    learn: ['Por qué las órbitas son estables o se rompen', 'Qué pasa en un choque según su energía', 'Zonas de influencia, mareas y relatividad', 'Incluye las órbitas exactas, Penrose y la forma exacta del espacio'],
    p: svg('<rect width="120" height="80" fill="#1b1f28"/><g fill="none" stroke="#6b7d96" stroke-width=".8"><path d="M0 30 Q60 70 120 30"/><path d="M0 42 Q60 76 120 42"/><path d="M0 54 Q60 80 120 54"/><path d="M20 20 Q60 78 100 20"/><path d="M40 18 Q60 78 80 18"/></g><circle cx="60" cy="52" r="7" fill="#ffd27a"/><circle cx="92" cy="34" r="3" fill="#6ea0f0"/><circle cx="28" cy="38" r="2.5" fill="#d0704a"/><path d="M92 34 L104 26" stroke="#f2b35b" stroke-width="1.5"/>') },
  { id: 'solar', t: 'Sistema solar real', d: 'Los planetas y la Luna en sus posiciones reales para cualquier fecha entre 1800 y 2050, con sus órbitas. Tocá uno para saber dónde está, entrar a su interior o pasarlo al sandbox para alterarlo.',
    learn: ['Dónde está cada planeta hoy', 'Qué es una oposición y por qué Marte se ve mejor algunos años', 'Cuánto tarda la luz de cada planeta'],
    p: svg('<rect width="120" height="80" fill="#0c0e14"/><g fill="none" stroke="#5d6f8a" stroke-width=".8"><ellipse cx="60" cy="40" rx="14" ry="8"/><ellipse cx="60" cy="40" rx="26" ry="15"/><ellipse cx="60" cy="40" rx="42" ry="24"/><ellipse cx="60" cy="40" rx="56" ry="33"/></g><circle cx="60" cy="40" r="4" fill="#ffd27a"/><circle cx="73" cy="38" r="1.8" fill="#6ea0f0"/><circle cx="40" cy="51" r="1.6" fill="#d0704a"/><circle cx="99" cy="30" r="3" fill="#d9b98a"/>') },
  { id: 'geo', t: 'Viaje al centro de la Tierra', d: 'Bajá capa por capa hasta el centro con los datos reales del interior: presión, temperatura, densidad, gravedad y velocidad de las ondas. Mirá cómo viajan las ondas de un sismo y caé por un túnel que atraviesa el planeta.',
    learn: ['Por qué sabemos que el núcleo externo es líquido', 'Por qué la gravedad sube antes de bajar', 'Cuánto tardarías en atravesar la Tierra cayendo'],
    p: svg('<rect width="120" height="80" fill="#07080c"/><circle cx="60" cy="44" r="34" fill="#b6441f"/><circle cx="60" cy="44" r="18.6" fill="#e86a1c"/><circle cx="60" cy="44" r="6.5" fill="#ffd36a"/><circle cx="60" cy="44" r="34" fill="none" stroke="#7b6a5a" stroke-width="1.5"/><line x1="60" y1="10" x2="60" y2="30" stroke="#fff" stroke-dasharray="2 2"/><circle cx="60" cy="30" r="2.5" fill="#f2b35b"/>') },
  { id: 'orb', t: 'Órbitas exactas y Penrose', hide: true, d: '', learn: [], p: '' },
  { id: 'fun', t: 'Forma exacta del espacio', hide: true, d: '', learn: [], p: '' },
  { id: 'lab', t: 'Laboratorio de marea', d: 'Un planeta o una estrella pasa cerca del agujero: se estira, se rompe y su gas forma un disco que brilla. Calculado partícula por partícula.',
    learn: ['Espaguetización y radio de marea', 'Qué parte cae, qué escapa y qué queda en órbita', 'Por qué el destello decae como t^-5/3'],
    p: svg('<rect width="120" height="80" fill="#05060a"/><circle cx="34" cy="44" r="7" fill="#000" stroke="#ffb08a"/><path d="M42 40 C62 28 84 22 112 14" stroke="#ff9a5a" stroke-width="6" stroke-linecap="round" opacity=".55"/><path d="M42 40 C62 28 84 22 112 14" stroke="#ffd08a" stroke-width="2" fill="none"/><ellipse cx="34" cy="44" rx="16" ry="5" fill="none" stroke="#ff7a3a" opacity=".6"/>') },
  { id: 'ana', t: 'Anatomía', d: 'El interior de 45 astros cortados como una fruta: planetas, lunas con océanos ocultos, estrellas, estrellas muertas, exoplanetas y el interior de un agujero negro.',
    learn: ['De qué está hecha cada capa y por qué está ahí', 'Cómo se sabe lo que hay adentro sin entrar', 'Qué está confirmado y qué se discute'],
    p: svg('<rect width="120" height="80" fill="#05060a"/><circle cx="60" cy="40" r="30" fill="#7c6a57"/><path d="M60 40 L60 10 A30 30 0 0 1 90 40 Z" fill="#05060a"/><path d="M60 40 L60 10 A30 30 0 0 1 90 40 Z" fill="none"/><g><path d="M60 40 L60 11 A29 29 0 0 1 89 40 Z" fill="#b5582f"/><path d="M60 40 L60 23 A17 17 0 0 1 77 40 Z" fill="#e98a3a"/><path d="M60 40 L60 34 A6 6 0 0 1 66 40 Z" fill="#c8ccd4"/></g>') },
  { id: 'ns', t: 'Estrellas de neutrones', d: 'Toda su vida en 3D: la supergigante que colapsa, la supernova, el púlsar y cuatro finales posibles. Y pararte en su superficie con la luz curvada.',
    learn: ['Por qué gira tan rápido y se frena', 'Púlsares que se escuchan, saltos de giro y magnetares', 'El choque de GW170817: ondas gravitacionales y oro', 'Cuándo colapsa en un agujero negro'],
    p: svg('<rect width="120" height="80" fill="#05060a"/><path d="M60 40 L20 6 M60 40 L100 74" stroke="#9fb4ff" stroke-width="3" opacity=".6"/><circle cx="60" cy="40" r="9" fill="#cfdcff"/>') },
  { id: 'about', t: 'Acerca de', d: 'Cómo funciona y qué explica cada sección, desde lo básico: diccionario de álgebra, física de base, ecuaciones paso a paso y fuentes con enlaces.',
    learn: ['Qué es exacto, qué está medido y qué es modelo', 'Cada ecuación explicada símbolo por símbolo', 'Lecturas gratuitas para seguir'],
    p: svg('<rect width="120" height="80" fill="#05060a"/><text x="60" y="36" text-anchor="middle" font-family="serif" font-size="17" fill="#f2b35b" font-style="italic">ds² = g dx dx</text><text x="60" y="58" text-anchor="middle" font-family="serif" font-size="12" fill="#9a978f">r± = M ± √(M² − a²)</text>') },
];
const NAME = Object.fromEntries(SECTIONS.map((s) => [s.id, s.t]));
// calidad global: auto ajusta la resolución según la fluidez medida; el resto la fija
const Q = { level: (() => { try { return localStorage.getItem('raoQ') || 'auto'; } catch (e) { return 'auto'; } })(), dyn: 1 };
window.RAOQ = {
  get level() { return Q.level; },
  scale() { return Q.level === 'auto' ? Q.dyn : { baja: 0.6, media: 0.85, alta: 1, ultra: 1.3 }[Q.level]; },
  detail() { return Q.level === 'auto' ? (Q.dyn > 0.85 ? 4 : 3) : { baja: 2, media: 3, alta: 4, ultra: 5 }[Q.level]; },
  report(fps) { if (Q.level !== 'auto') return; const now = performance.now(); if (now - (Q.t || 0) < 1000) return; Q.t = now;
    if (fps < 42) Q.dyn = Math.max(0.5, Q.dyn * 0.88); else if (fps > 56) Q.dyn = Math.min(1, Q.dyn * 1.06); },
};
function setQ(v) { Q.level = v; Q.dyn = 1; try { localStorage.setItem('raoQ', v); } catch (e) { /* sin almacenamiento */ }
  const qs = document.getElementById('quality'); if (qs) { const m = v === 'auto' ? (matchMedia('(pointer: coarse)').matches ? 'media' : 'alta') : v; if (qs.value !== m) { qs.value = m; qs.dispatchEvent(new Event('change')); } } }
const R = { cur: null, fps: 60, last: 0, cockOpen: innerWidth >= 1180 };

function closeAll() {
  if (window.LAB_OPEN) $('#labBack').click();
  if (window.ORB_OPEN) $('#orbBack').click();
  if (window.FUNNEL_OPEN) $('#funBack').click();
  if (window.ANA_OPEN) window.ANATOMY_UI.close();
  if (window.NS_OPEN) window.NS_UI.close();
  if (window.ABOUT_OPEN) window.ABOUT_UI.close();
  if (window.SB_OPEN || window.SOLAR_OPEN) window.SB_UI.close();
  if (window.GEO_OPEN) window.GEO_UI.close();
  const ray = $('#toolRay'); if (ray && ray.classList.contains('on')) ray.click();
}
function go(id, keepMenu) {
  const s = SECTIONS.find((x) => x.id === id); if (!s || s.soon) return;
  closeAll(); const ex = document.querySelector('#ex'); if (ex) ex.hidden = true; // la explicación abierta era de la sección anterior
  if (id === 'lab') $('#labOpen').click();
  else if (id === 'orb') $('#toolOrb').click();
  else if (id === 'fun') $('#toolFunnel').click();
  else if (id === 'ana') window.ANATOMY_UI.open();
  else if (id === 'ns') window.NS_UI.open();
  else if (id === 'about') window.ABOUT_UI.open();
  else if (id === 'sb') window.SB_UI.open();
  else if (id === 'solar') window.SB_UI.openSolar();
  else if (id === 'geo') window.GEO_UI.open();
  else if (id === 'ray') { const r = $('#toolRay'); if (!r.classList.contains('on')) r.click(); }
  R.cur = id; document.body.dataset.sec = id; if (id !== 'about') { try { localStorage.setItem('raoLast', id); } catch (e) { /* sin almacenamiento */ } }
  if (HM.on) home(false);
  $('#secName').textContent = s.t;
  try { history.replaceState(null, '', '#' + id); } catch (e) { /* sin historial en este contexto */ }
  if (!keepMenu) menu(false);
  cockpit();
}
function menu(show) {
  $('#menu').hidden = !show;
  if (show) { $('#menuClose').hidden = !R.cur; for (const c of document.querySelectorAll('#menuGrid [data-go]')) c.classList.toggle('cur', c.dataset.go === R.cur); }
}
function buildMenu() {
  $('#menuGrid').innerHTML = SECTIONS.filter((s) => !s.hide).map((s) => `<button class="card${s.soon ? ' soon' : ''}" data-go="${s.id}"${s.soon ? ' aria-disabled="true"' : ''}>
    <div class="prev">${s.p}</div><div class="txt"><b>${s.t}${s.soon ? ' <em>próximamente</em>' : ''}</b><p>${s.d}</p><ul>${s.learn.map((l) => `<li>${l}</li>`).join('')}</ul></div></button>`).join('');
}
// métricas por sección; cada valor se lee del estado vivo de esa sección
function rOfCam(a) { const sim = window.__sim; if (!sim) return null; const c = sim.camera(); if (!c) return null; const [x, y, z] = c.pos; const R2 = x * x + y * y + z * z, d = R2 - a * a; return Math.sqrt((d + Math.sqrt(d * d + 4 * a * a * z * z)) / 2); }
function metrics() {
  const fps = ['Cuadros/s', Math.round(R.fps)], ql = ['Calidad', Q.level === 'auto' ? 'automática (' + Math.round(Q.dyn * 100) + ' %)' : Q.level];
  const sim = window.__sim, S = sim && sim.S;
  if (R.cur === 'ana' && window.ANATOMY_UI) return window.ANATOMY_UI.metrics();
  if (R.cur === 'ns' && window.NS_UI) return window.NS_UI.metrics();
  if (R.cur === 'about' && window.ABOUT_UI) return window.ABOUT_UI.metrics();
  if (R.cur === 'sb' && window.SB_UI) return window.SB_UI.metrics();
  if (R.cur === 'solar' && window.SB_UI) return window.SB_UI.solarMetrics();
  if (R.cur === 'geo' && window.GEO_UI) return window.GEO_UI.metrics();
  if ((R.cur === 'bh' || R.cur === 'ray') && S) {
    const r = rOfCam(S.a), rp = 1 + Math.sqrt(1 - S.a * S.a);
    const m = S.mass >= 1e6 ? (S.mass / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' millones' : S.mass.toLocaleString('es-AR');
    return [['Masa', m + ' M☉'], ['Giro a', S.a.toFixed(3)], ['Modo', { orbit: 'Orbitar', fly: 'Volar', fall: 'Caer' }[S.mode]],
      ['Tu distancia', r == null ? '—' : (r < rp ? 'dentro del horizonte' : r.toFixed(r < 10 ? 2 : 1) + ' M')], fps];
  }
  if (R.cur === 'lab') { const t = $('#labTime'); return [['Cuadro', t ? `${(+t.value) + 1} / ${(+t.max) + 1}` : '—'], ['Cálculo', $('#labProg') && !$('#labProg').hidden ? 'en curso' : 'listo'], fps]; }
  if (R.cur === 'orb') return [['Partículas', document.querySelectorAll('#orbList .prow').length], ['Cayeron', [...document.querySelectorAll('#orbList .prow .hot')].length], ['Giro a', S ? S.a.toFixed(3) : '—'], fps];
  if (R.cur === 'fun') return [['Giro a', S ? S.a.toFixed(3) : '—'], fps];
  return [fps];
}
function cockpit() {
  const m = metrics(), chip = $('#cockChip');
  chip.innerHTML = `<span>${m[0][0]}</span><b>${m[0][1]}</b>`;
  $('#cockCard').hidden = !R.cockOpen;
  if (R.cockOpen) $('#cockCard').innerHTML = `<h5>Cabina · ${NAME[R.cur] || ''}</h5>` + m.concat([['Calidad', Q.level === 'auto' ? 'automática · ' + Math.round(Q.dyn * 100) + ' %' : Q.level]]).map(([k, v]) => `<div class="crow"><span>${k}</span><b>${v}</b></div>`).join('');
  chip.setAttribute('aria-expanded', R.cockOpen ? 'true' : 'false');
  document.body.classList.toggle('cock', R.cockOpen);
  const wide = innerWidth >= 860, edge = wide ? Math.ceil(chip.getBoundingClientRect().right) - 2 : 0;
  if (edge !== R.edge) { R.edge = edge; document.documentElement.style.setProperty('--shellW', wide ? edge + 'px' : '0px'); }
}
function tick(now) { if (R.last) { const dt = (now - R.last) / 1000; if (dt > 0) R.fps = R.fps * 0.92 + 0.08 / dt; } R.last = now; requestAnimationFrame(tick); }
requestAnimationFrame(tick);
setInterval(() => { if (!document.hidden && R.cur) cockpit(); }, 400);

buildMenu();
$('#menuQ').value = Q.level; $('#menuQ').addEventListener('change', (e) => setQ(e.target.value)); if (Q.level !== 'auto') setQ(Q.level);
$('#menuBtn').addEventListener('click', () => menu(true));
$('#menuClose').addEventListener('click', () => menu(false));
$('#menuAbout').addEventListener('click', () => go('about'));
$('#menuGrid').addEventListener('click', (e) => { const c = e.target.closest('[data-go]'); if (!c) return; const s = SECTIONS.find((x) => x.id === c.dataset.go); if (s.soon) { const t = $('#toast'); t.textContent = 'La sección de estrellas de neutrones es la próxima etapa: todavía no está.'; t.hidden = false; setTimeout(() => (t.hidden = true), 2600); return; } go(s.id); });
$('#cockChip').addEventListener('click', () => { R.cockOpen = !R.cockOpen; cockpit(); });
// los botones viejos de las secciones también actualizan la interfaz común
for (const [btn, id] of [['#labOpen', 'lab'], ['#toolOrb', 'orb'], ['#toolFunnel', 'fun']]) $(btn).addEventListener('click', () => { if (R.cur !== id) { R.cur = id; document.body.dataset.sec = id; $('#secName').textContent = NAME[id]; cockpit(); } });
for (const btn of ['#labBack', '#orbBack', '#funBack']) $(btn).addEventListener('click', () => { if (R.cur !== 'bh') { R.cur = 'bh'; document.body.dataset.sec = 'bh'; $('#secName').textContent = NAME.bh; cockpit(); } });

// ─── Página de inicio ─────────────────────────────────────────────────────────
const HM = { on: false, t0: 0, stars: null };
function home(show) {
  $('#home').hidden = !show; HM.on = show; window.HOME_OPEN = show;
  if (!show) return;
  let last = null; try { last = localStorage.getItem('raoLast'); } catch (e) { /* sin almacenamiento */ }
  const b = $('#homeLast'), s = last && SECTIONS.find((x) => x.id === last && !x.soon);
  b.hidden = !s; if (s) { b.textContent = 'Seguir en ' + s.t; b.dataset.go = s.id; }
  HM.t0 = performance.now(); requestAnimationFrame(homeDraw);
}
function homeDraw(now) {
  if (!HM.on) return; const c = $('#homeC'), g = c.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; HM.stars = null; }
  if (!HM.stars) { HM.stars = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 260; i++) HM.stars.push([rnd() * W, rnd() * H, rnd() * 1.4 + .3, rnd() * 6.28]); }
  const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, t = still ? 0 : (now - HM.t0) / 1000;
  g.fillStyle = '#030409'; g.fillRect(0, 0, W, H);
  // agujero negro de fondo: centro corrido a la derecha en la PC y arriba en el celu
  const wide = innerWidth >= 860, cx = wide ? W * 0.72 : W * 0.5, cy = wide ? H * 0.5 : Math.min(H * 0.17, 150 * dpr), R = wide ? Math.min(W, H) * 0.13 : Math.min(W * 0.13, 52 * dpr);
  for (const st of HM.stars) { const dx = st[0] - cx, dy = st[1] - cy, d = Math.hypot(dx, dy) || 1, k = 1 + (R * R * 1.6) / (d * d); // las estrellas cercanas se ven corridas hacia afuera (lente)
    const x = cx + dx * k, y = cy + dy * k, a = 0.35 + 0.35 * Math.sin(st[3] + t * 0.8); g.fillStyle = `rgba(220,228,255,${a})`; g.fillRect(x, y, st[2] * dpr, st[2] * dpr); }
  const disk = (back) => { g.save(); g.translate(cx, cy); g.scale(1, 0.28); g.rotate(back ? 0 : 0);
    for (let i = 0; i < 3; i++) { const r = R * (1.7 + i * 0.55), gr = g.createRadialGradient(0, 0, r * 0.7, 0, 0, r * 1.15); gr.addColorStop(0, 'rgba(255,190,110,0)'); gr.addColorStop(0.5, `rgba(255,${170 - i * 30},${90 - i * 20},${(back ? 0.55 : 0.75) - i * 0.14})`); gr.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = gr; g.beginPath(); if (back) g.arc(0, 0, r * 1.15, Math.PI, 2 * Math.PI); else g.arc(0, 0, r * 1.15, 0, Math.PI); g.lineTo(0, 0); g.fill(); }
    g.restore(); };
  disk(true);
  // anillo de fotones y la luz del disco de atrás doblada por encima
  const ring = g.createRadialGradient(cx, cy, R * 0.95, cx, cy, R * 1.45); ring.addColorStop(0, 'rgba(255,220,160,.95)'); ring.addColorStop(0.25, 'rgba(255,170,80,.55)'); ring.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, R * 1.45, 0, 7); g.fill();
  g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill();
  disk(false);
  // un poco de brillo que gira en el disco (efecto Doppler: el lado que viene hacia nosotros brilla más)
  g.save(); g.translate(cx, cy); g.scale(1, 0.28); const ph = t * 0.6; for (let i = 0; i < 18; i++) { const a = ph + i * 0.35, r = R * (1.7 + (i % 3) * 0.5), x = Math.cos(a) * r, y = Math.sin(a) * r; if (y < 0) continue; const boost = 0.25 + 0.45 * Math.max(0, -Math.cos(a)); g.fillStyle = `rgba(255,230,180,${boost})`; g.beginPath(); g.arc(x, y, 2.2 * dpr / 0.28 * 0.3, 0, 7); g.fill(); } g.restore();
  if (!still) requestAnimationFrame(homeDraw);
}
$('#homeGo').addEventListener('click', () => { home(false); menu(true); });
$('#homeLast').addEventListener('click', (e) => { home(false); go(e.currentTarget.dataset.go); });
$('#homeAbout').addEventListener('click', () => { home(false); go('about'); });
$('#menuHome').addEventListener('click', () => { menu(false); home(true); });
addEventListener('resize', () => { if (HM.on && window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(homeDraw); });

const start = (location.hash || '').slice(1);
if (NAME[start] && !SECTIONS.find((s) => s.id === start).soon) go(start); else { R.cur = 'bh'; document.body.dataset.sec = 'bh'; $('#secName').textContent = NAME.bh; cockpit(); if (start === 'menu') menu(true); else home(true); }
window.RAO = { go, menu, home, sections: SECTIONS, metrics };
})();
