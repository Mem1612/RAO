// Recorridos guiados: secuencias de pasos que abren secciones, preparan una situación y explican qué mirar.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const go = (id) => window.RAO.go(id);
const clickSel = (sel) => { const e = document.querySelector(sel); if (e) e.click(); };
const TOURS = [
  { id: 'estrellas', t: 'De una estrella a un agujero negro', d: 'La vida y la muerte de las estrellas, y lo que dejan.', steps: [
    { s: 'vida', run: () => window.STL_UI.set({ mode: 'estrella', M: 1, u: 0.2, play: false }), t: 'El Sol, hoy', x: 'Esta es la vida del Sol en el diagrama HR. Está en la secuencia principal: fusiona hidrógeno en su centro. Le quedan unos 5000 millones de años así.' },
    { s: 'vida', run: () => window.STL_UI.set({ mode: 'estrella', M: 1, u: 0.62, play: true }), t: 'Gigante roja', x: 'Al quedarse sin hidrógeno en el centro, el Sol se hinchará cientos de veces y se enfriará por fuera: una gigante roja. Mirá en el panel cómo crece el radio.' },
    { s: 'vida', run: () => window.STL_UI.set({ mode: 'estrella', M: 1, u: 0.97, play: false }), t: 'Enana blanca', x: 'Al final queda su núcleo desnudo: una enana blanca del tamaño de la Tierra, que se enfría durante miles de millones de años.' },
    { s: 'vida', run: () => window.STL_UI.set({ mode: 'estrella', M: 18, u: 0.5, play: true }), t: 'Una estrella pesada', x: 'Con 18 veces la masa del Sol la vida es mil veces más corta. Se vuelve una supergigante roja, como Betelgeuse, y su núcleo termina en hierro.' },
    { s: 'ns', run: () => clickSel('#nsPhases [data-p="4"]'), t: 'Estrella de neutrones', x: 'El núcleo de hierro colapsa en menos de un segundo y queda una estrella de neutrones: más masa que el Sol en 20 km, girando decenas de veces por segundo.' },
    { s: 'vida', run: () => window.STL_UI.set({ mode: 'estrella', M: 45, u: 1, play: false }), t: 'Más pesada todavía', x: 'Si la estrella es muy masiva, ni los neutrones aguantan: el núcleo se hunde en un agujero negro.' },
    { s: 'bh', run: () => {}, t: 'Un agujero negro', x: 'Esto es un agujero negro girando, con su disco de gas, calculado rayo por rayo con la relatividad general. Arrastrá para mirarlo desde otro lado.' },
    { s: 'bbh', run: () => window.BBH_UI.preset('gw150914', { ph: 0.3, play: true }), t: 'Cuando dos se juntan', x: 'Si dos agujeros negros quedan en órbita, se acercan perdiendo energía en ondas gravitacionales hasta fundirse. Así fue GW150914, la primera onda detectada.' },
  ] },
  { id: 'invisible', t: 'Cómo sabemos lo que no se puede ver', d: 'El interior de la Tierra, agujeros negros y ondas: medidos sin ir.', steps: [
    { s: 'geo', run: () => window.GEO_UI.set({ mode: 'sismo', qT: 0, play: true }), t: 'Escuchar a la Tierra', x: 'Nadie bajó más de 12 km. Pero las ondas de los sismos atraviesan todo el planeta. Mirá cómo se doblan al cambiar de capa.' },
    { s: 'geo', run: () => window.GEO_UI.set({ mode: 'sismo', qT: 1100, play: false }), t: 'La sombra', x: 'Las ondas S (azules) no cruzan el núcleo: no pueden viajar por un líquido. Así se supo, en 1926, que el núcleo externo es de hierro fundido.' },
    { s: 'geo', run: () => window.GEO_UI.set({ mode: 'bajar', depth: 5300, play: false }), t: 'El centro', x: 'Con muchas ondas medidas se armó el modelo PREM: densidad, presión y gravedad capa por capa. En el centro la presión es de 3,6 millones de atmósferas.' },
    { s: 'bbh', run: () => window.BBH_UI.preset('gw150914', { ph: 0.6, play: true }), t: 'Escuchar al espacio', x: 'Las ondas gravitacionales estiran el espacio una parte en 10²¹. LIGO lo mide con láseres en brazos de 4 km. De la forma del chirrido salen las masas.' },
    { s: 'carga', run: () => window.KN_UI.set({ a: 0.9, Q: 0, u: 1, play: false }), t: 'La sombra de un agujero', x: 'Un agujero negro no se ve, pero su sombra sí: el borde lo dibuja la luz que da vueltas a su alrededor. Su tamaño dice la masa y su forma, el giro.' },
    { s: 'sonda', run: () => window.PRB_UI.set({ view: 'nave', u: 0, play: true }), t: 'El borde de lo visible', x: 'Una sonda que cae manda pulsos de luz. Llegan cada vez más rojos y espaciados: desde afuera nunca se la ve cruzar el horizonte.' },
  ] },
  { id: 'gravedad', t: 'La gravedad en seis pasos', d: 'De las órbitas de Kepler a los choques de planetas.', steps: [
    { s: 'sb', run: () => window.SB_UI._load('interior'), t: 'Órbitas', x: 'Cada planeta sigue una elipse alrededor del Sol, más rápido cuanto más cerca. Es la ley de gravedad de Newton, calculada paso a paso para todos a la vez.' },
    { s: 'sb', run: () => window.SB_UI._load('troyanos'), t: 'Puntos de equilibrio', x: 'Delante y detrás de Júpiter hay zonas donde la gravedad del Sol y la de Júpiter se compensan con el giro: ahí se juntan los asteroides troyanos.' },
    { s: 'sb', run: () => window.SB_UI._load('ocho'), t: 'Tres cuerpos', x: 'Con tres cuerpos casi nunca hay órbitas que se repitan. Esta es una excepción famosa: tres masas iguales persiguiéndose en forma de ocho.' },
    { s: 'sb', run: () => window.SB_UI._load('theia'), t: 'Un choque', x: 'Así se cree que se formó la Luna: un cuerpo del tamaño de Marte chocó contra la Tierra joven y los restos quedaron en órbita.' },
    { s: 'sb', run: () => window.SB_UI._load('agujero_pasa'), t: 'Un intruso', x: 'Un agujero negro pasa cerca de un sistema planetario y lo desarma: algunos planetas salen disparados y otros cambian de órbita.' },
    { s: 'relojes', run: () => window.CLK_UI.set({ tab: 'gps', alt: 20200, u: 0, play: true }), t: 'La gravedad frena el tiempo', x: 'Einstein mostró que la gravedad también cambia el ritmo de los relojes. Tu GPS lo corrige todos los días: sin eso fallaría por 11 km por día.' },
  ] },
  { id: 'tiempo', t: 'El tiempo es relativo', d: 'Gemelos, GPS y relojes al borde de un agujero.', steps: [
    { s: 'relojes', run: () => window.CLK_UI.set({ tab: 'gemelos', D: 4.24, mode: 'const', b: 0.8, u: 0, play: true }), t: 'Los gemelos', x: 'Un gemelo viaja a Próxima Centauri al 80 % de la luz y vuelve. En la Tierra pasan 10,6 años; en la nave, 6,4. Al reencontrarse, uno es 4 años más joven.' },
    { s: 'relojes', run: () => window.CLK_UI.set({ tab: 'gemelos', D: 26000, mode: 'acc', g: 1, u: 0, play: true }), t: 'Viajar lejos', x: 'Acelerando como la gravedad de la Tierra (1 g), en unos 20 años de la nave se llega al centro de la galaxia. Al volver, en la Tierra habrán pasado 52 000 años.' },
    { s: 'relojes', run: () => window.CLK_UI.set({ tab: 'gps', alt: 20200, u: 0.3, play: true }), t: 'En tu bolsillo', x: 'Los satélites GPS sienten menos gravedad (sus relojes adelantan) y se mueven rápido (atrasan). Gana la gravedad: +38 microsegundos por día.' },
    { s: 'relojes', run: () => window.CLK_UI.set({ tab: 'agujero', a: 0, r: 6.003, u: 0, play: true }), t: 'Junto a un agujero negro', x: 'En la órbita más cercana posible a un agujero sin giro, un reloj marcha al 71 % de uno lejano. Con giro el efecto es mucho mayor.' },
    { s: 'sonda', run: () => window.PRB_UI.set({ view: 'sonda', u: 0, play: true }), t: 'Para el que cae', x: 'Para la sonda que cae, su reloj marcha normal y cruza el horizonte en milisegundos (con 10 masas solares).' },
    { s: 'sonda', run: () => window.PRB_UI.set({ view: 'nave', u: 0, play: true }), t: 'Para el que mira', x: 'Para la nave que la mira, en cambio, la sonda se va frenando, se pone roja y se apaga sin cruzar nunca. Los dos tienen razón: el tiempo depende de dónde estás.' },
  ] },
];
const TR = { tour: null, k: 0 };
function show() {
  const T = TR.tour, st = T.steps[TR.k], el = $('#tour');
  el.hidden = false; el.classList.remove('min'); window.TOUR_ON = true;
  $('#tourT').textContent = st.t; $('#tourX').textContent = st.x; $('#tourN').textContent = `${T.t} · ${TR.k + 1} de ${T.steps.length}`;
  $('#tourPrev').disabled = TR.k === 0; $('#tourNext').textContent = TR.k === T.steps.length - 1 ? 'Terminar' : 'Siguiente →';
}
function runStep() { const st = TR.tour.steps[TR.k]; try { go(st.s); st.run(); } catch (e) { console.error('Paso del recorrido:', e); } show(); }
function start(id) { TR.tour = TOURS.find((t) => t.id === id); TR.k = 0; $('#tourList').hidden = true; if (window.RAO.home) window.RAO.home(false); window.RAO.menu(false); runStep(); }
function stop() { TR.tour = null; $('#tour').hidden = true; window.TOUR_ON = false; }
$('#tourNext').addEventListener('click', () => { if (TR.k >= TR.tour.steps.length - 1) { stop(); window.RAO.menu(true); return; } TR.k++; runStep(); });
$('#tourPrev').addEventListener('click', () => { if (TR.k > 0) { TR.k--; runStep(); } });
$('#tourClose').addEventListener('click', stop);
$('#tourMin').addEventListener('click', () => $('#tour').classList.toggle('min'));
function list() { $('#tourListIn').innerHTML = TOURS.map((t) => `<button data-tour="${t.id}"><b>${t.t}</b><small>${t.d} · ${t.steps.length} pasos</small></button>`).join(''); $('#tourList').hidden = false; }
$('#tourListIn').addEventListener('click', (e) => { const b = e.target.closest('[data-tour]'); if (b) start(b.dataset.tour); });
$('#tourListClose').addEventListener('click', () => { $('#tourList').hidden = true; });
// en el inicio y en el menú
const hq = $('#homeTours'); if (hq) { hq.innerHTML = TOURS.map((t) => `<button data-tour="${t.id}"><b>${t.t}</b><small>${t.d}</small><span>${t.steps.length} pasos →</span></button>`).join(''); hq.addEventListener('click', (e) => { const b = e.target.closest('[data-tour]'); if (b) start(b.dataset.tour); }); }
const mb = $('#menuTours'); if (mb) mb.addEventListener('click', list);
window.TOURS = { list: TOURS, start, stop, state: TR };
})();
