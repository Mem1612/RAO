// Sección "Comparador lado a lado": dos astros a escala real con sus números, usando los datos de Anatomía.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const sci = (x, d = 2) => { if (!isFinite(x) || x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e >= -2 && e < 6) return fmt(x, e < 0 ? 3 : e < 2 ? 2 : 0); const sup = String(e).replace(/-/g, '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]); return `${fmt(x / 10 ** e, d)} × 10${sup}`; };
const G = 6.674e-11;
const CM = { open: false, A: 'tierra', B: 'luna', fps: 60, last: 0 };
const cv = $('#cmpC'), g = cv.getContext('2d');
// masa: del texto de Anatomía si está ("5,97 × 10²⁴ kg"), si no de la densidad media y el radio
function massOf(b) { if (typeof b.M === 'string') { const m = b.M.replace(/\s/g, '').match(/^([\d,]+)×10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)kg/); if (m) { const e = m[2].replace(/⁻/g, '-').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)); return parseFloat(m[1].replace(',', '.')) * Math.pow(10, +e); } }
  if (typeof b.typ === 'string') { const t = b.typ.replace('≈', ''), u = t.match(/^([\d,]+)\s*mas(?:a|as)\s+(solar(?:es)?|terrestres?|de Júpiter)/); if (u) return parseFloat(u[1].replace(',', '.')) * (u[2].startsWith('solar') ? 1.989e30 : u[2].startsWith('terrestre') ? 5.972e24 : 1.898e27); }
  return b.rho ? 4 / 3 * Math.PI * Math.pow(b.R * 1e3, 3) * b.rho * 1000 : NaN; }
const bodies = () => (window.ANATOMY_UI ? window.ANATOMY_UI._bodies : []).filter((b) => !b.bh && b.R > 0 && (b.rho || typeof b.M === 'string'));
const find = (id) => bodies().find((b) => b.id === id);
function props(b) { const M = massOf(b), R = b.R * 1e3; return { M, R, rho: M / (4 / 3 * Math.PI * R ** 3) / 1000, g: G * M / R / R, v: Math.sqrt(2 * G * M / R) }; }
const col = (b) => `rgb(${(b.look || [0.6, 0.6, 0.6]).map((c) => Math.round(c * 255))})`;

function draw() {
  const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#05060b'; g.fillRect(0, 0, W, H);
  const A = find(CM.A), B = find(CM.B); if (!A || !B) return;
  const wide = innerWidth >= 860, top = (wide ? 60 : 104) * dpr, pn = $('#cmpPanel').getBoundingClientRect(), bot = wide ? H - 20 * dpr : Math.min(H - 20 * dpr, pn.top * dpr - 12 * dpr), aw = wide ? W - 384 * dpr : W;
  const big = A.R >= B.R ? A : B, small = big === A ? B : A, hgt = bot - top - 40 * dpr, Rb = Math.min(hgt / 2, aw * 0.3), k = Rb / big.R, rs = small.R * k;
  const cyB = top + 20 * dpr + hgt / 2, cxB = aw * 0.38, cxS = cxB + Rb + Math.max(rs, 2 * dpr) + 30 * dpr;
  sphere(cxB, cyB, Rb, big, dpr); label(big, cxB, cyB + Rb + 14 * dpr, dpr);
  if (rs >= 1.5 * dpr) { sphere(cxS, cyB + Rb - rs, rs, small, dpr); label(small, cxS, cyB + Rb + 14 * dpr, dpr); }
  else { // demasiado chico para verlo: un punto y una lupa
    g.fillStyle = col(small); g.beginPath(); g.arc(cxS, cyB + Rb - 1.5 * dpr, 1.5 * dpr, 0, 7); g.fill();
    const L = 42 * dpr, lx = Math.min(aw - L - 14 * dpr, cxS + 40 * dpr), ly = top + 30 * dpr + L; g.strokeStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(cxS, cyB + Rb - 3 * dpr); g.lineTo(lx, ly + L); g.stroke();
    g.fillStyle = 'rgba(12,14,22,.9)'; g.beginPath(); g.arc(lx, ly, L + 6 * dpr, 0, 7); g.fill(); g.stroke(); sphere(lx, ly, L * 0.8, small, dpr);
    g.fillStyle = 'rgba(230,232,240,.8)'; g.font = `${10 * dpr}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(`${small.n}, agrandado ×${sci(L * 0.8 / Math.max(rs, 1e-9), 1)}`, lx, ly + L + 10 * dpr); }
  g.fillStyle = 'rgba(230,232,240,.6)'; g.font = `${11 * dpr}px system-ui`; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('A escala real (los dos apoyados en la misma línea)', 14 * dpr, top);
}
function sphere(x, y, r, b, dpr) { const c = b.look || [0.6, 0.6, 0.6], gr = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.05, x, y, r);
  gr.addColorStop(0, `rgb(${c.map((v) => Math.min(255, Math.round(v * 255 + 50)))})`); gr.addColorStop(1, `rgb(${c.map((v) => Math.round(v * 255 * 0.45))})`); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (b.surf === 'star' || b.surf === 'ns') { g.save(); g.globalCompositeOperation = 'lighter'; const gl = g.createRadialGradient(x, y, r * 0.9, x, y, r * 1.5); gl.addColorStop(0, `rgba(${c.map((v) => Math.round(v * 255))},.35)`); gl.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gl; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.restore(); } }
function label(b, x, y, dpr) { g.fillStyle = '#e9ecf5'; g.font = `600 ${12 * dpr}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(b.n, x, y); }

function loop(now) { if (!CM.open) return; const dt = Math.min(0.1, (now - (CM.last || now)) / 1000); CM.last = now; if (dt > 0) CM.fps = CM.fps * 0.9 + 0.1 / Math.max(dt, 1e-3);
  try { draw(); } catch (e) { console.error(e); } requestAnimationFrame(loop); }
const opts = (sel) => { let h = '', grp = ''; for (const b of bodies()) { if (b.g !== grp) { if (grp) h += '</optgroup>'; grp = b.g; h += `<optgroup label="${grp}">`; } h += `<option value="${b.id}"${b.id === sel ? ' selected' : ''}>${b.n}</option>`; } return h + '</optgroup>'; };
const PRE = [['Tierra y Luna', 'tierra', 'luna'], ['Tierra y Júpiter', 'jupiter', 'tierra'], ['Sol y Júpiter', 'sol', 'jupiter'], ['Enana blanca y Tierra', 'enana_blanca', 'tierra'], ['Estrella de neutrones y Luna', 'luna', 'estrella_neutrones'], ['Gigante roja y Sol', 'gigante_roja', 'sol']];
function panel() {
  const h = `<p>Elegí dos astros y comparalos a escala real, con sus números lado a lado.</p>
    <div class="chips" id="cmpPre">${PRE.map(([n, a, b], i) => `<button data-p="${i}">${n}</button>`).join('')}</div>
    <div class="ctl"><label>Astro A</label><select id="cmpA">${opts(CM.A)}</select></div>
    <div class="ctl"><label>Astro B</label><select id="cmpB">${opts(CM.B)}</select></div>
    <div class="chips"><button data-a="swap">⇄ Intercambiar</button><button data-a="anaA">Ver A por dentro</button><button data-a="anaB">Ver B por dentro</button></div>
    <table class="kn cmpT"><thead><tr><th></th><th id="cmpHA"></th><th id="cmpHB"></th></tr></thead><tbody id="cmpRows"></tbody></table>
    <h4>Comparación</h4><div id="cmpCmp"></div>
    <p class="note" id="cmpRel"></p><p class="note">Masas de los datos de Anatomía (o de su masa típica, para los tipos de estrella); si un astro no la trae, sale de su radio y su densidad media. La gravedad y la velocidad de escape son las de la superficie (para las estrellas, la de la fotosfera).</p>`;
  const el = $('#cmpBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y; live();
}
function live() {
  const A = find(CM.A), B = find(CM.B); if (!A || !B) return; const a = props(A), b = props(B);
  $('#cmpHA').textContent = A.n; $('#cmpHB').textContent = B.n;
  const R = [['Radio', (p) => sci(p.R / 1e3, 3) + ' km'], ['Masa', (p) => sci(p.M, 3) + ' kg'], ['Densidad media', (p) => sci(p.rho, 2) + ' g/cm³'], ['Gravedad en la superficie', (p) => sci(p.g, 2) + ' m/s²'], ['Tu peso (70 kg en la Tierra)', (p) => sci(70 * p.g / 9.81, 2) + ' kg'], ['Velocidad de escape', (p) => sci(p.v / 1e3, 2) + ' km/s']];
  $('#cmpRows').innerHTML = R.map(([n, f]) => `<tr><td>${n}</td><td>${f(a)}</td><td>${f(b)}</td></tr>`).join('');
  const big = a.R >= b.R, BI = big ? A : B, SM = big ? B : A, pb = big ? a : b, ps = big ? b : a, vr = Math.pow(pb.R / ps.R, 3);
  $('#cmpCmp').innerHTML = `<div class="row"><span>${BI.n} es más grande en radio</span><b>${sci(pb.R / ps.R, 2)} veces</b></div>
    <div class="row"><span>Cuántos ${SM.n} entran en ${BI.n}</span><b>${sci(vr, 2)}</b></div>
    <div class="row"><span>${a.M >= b.M ? A.n : B.n} tiene más masa</span><b>${sci(Math.max(a.M, b.M) / Math.min(a.M, b.M), 2)} veces</b></div>
    <div class="row"><span>${a.g >= b.g ? A.n : B.n} tiene más gravedad</span><b>${sci(Math.max(a.g, b.g) / Math.min(a.g, b.g), 2)} veces</b></div>`;
  const fast = [a, b].some((p) => p.v > 3e7); $('#cmpRel').textContent = fast ? 'Ojo: una velocidad de escape de más de un décimo de la luz se calcula acá con Newton; la relatividad general la corrige (para una estrella de neutrones, un 20 % o más) y en la sección de Neutrones está con la fórmula completa.' : '';
}
$('#cmpBody').addEventListener('change', (e) => { if (e.target.id === 'cmpA') CM.A = e.target.value; else if (e.target.id === 'cmpB') CM.B = e.target.value; else return; live(); });
$('#cmpBody').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.p !== undefined) { const p = PRE[+b.dataset.p]; CM.A = p[1]; CM.B = p[2]; panel(); return; }
  if (b.dataset.a === 'swap') { [CM.A, CM.B] = [CM.B, CM.A]; panel(); return; }
  if (b.dataset.a === 'anaA' || b.dataset.a === 'anaB') { const id = b.dataset.a === 'anaA' ? CM.A : CM.B; window.RAO.go('ana'); const U = window.ANATOMY_UI; U._setBody(U._bodies.findIndex((x) => x.id === id)); } });
$('#cmpGrip').addEventListener('click', () => $('#cmpPanel').classList.toggle('closed'));
function open() { CM.open = true; window.CMP_OPEN = true; $('#cmp').hidden = false; if (innerWidth < 860) $('#cmpPanel').classList.remove('closed'); panel(); CM.last = 0; requestAnimationFrame(loop); }
function close() { CM.open = false; window.CMP_OPEN = false; $('#cmp').hidden = true; if (window.__sim) window.__sim.markDirty(); }
window.CMP_UI = { open, close, metrics: () => { const A = find(CM.A), B = find(CM.B); return [['A', A ? A.n : '—'], ['B', B ? B.n : '—'], ['Cuadros/s', Math.round(CM.fps)]]; }, set: (o) => { Object.assign(CM, o); if (CM.open) panel(); }, _CM: CM, _massOf: massOf, _props: props, _find: find };
})();
