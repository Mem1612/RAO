// Datos de la sección Anatomía. Radios de capa como fracción del radio del astro (0..1).
// st: s sólido, l líquido, g gas/fluido, p plasma, m mezcla/papilla, d materia degenerada.
// u: true → límite o capa incierta (modelos que compiten).
(function (root) {
'use strict';
const C = {
  feS: '#c8ccd4', feL: '#e98a3a', feSL: '#d9a066', mantD: '#8f3a22', mant: '#b5582f', mantU: '#c4703f', crust: '#7c6a57', basalt: '#4f4944',
  rockH: '#6e5b47', mud: '#5d5240', water: '#2e6db1', brine: '#3f7f9e', ice: '#dcecf4', iceHP: '#9cc4db', slush: '#7fb3c9', clath: '#b9c9cf',
  hMet: '#7d8ba3', hMol: '#e3c495', hMolS: '#e8d5a4', ionic: '#3aa3b6', iceGiantEnv: '#8fd3dc', neptEnv: '#4f7fd8',
  core: '#fff6c2', rad: '#ffd36b', conv: '#ff9a3c', photo: '#ffb347', pasta: '#c5a3ff', nCore: '#6f86ff', nIn: '#9fb4ff', crustN: '#d7dce6',
  co: '#e8f0ff', he: '#bfe3ff', h: '#ffffff', dust: '#3c3530', porous: '#6a5e52', metal: '#a9a59c',
};
const B = [];
const add = (o) => B.push(o);

// ─── Estrella ───────────────────────────────────────────────────────────────
add({ id: 'sol', atm: [1,.65,.25,.1], n: 'Sol', g: 'Estrella', R: 695700, M: '1,989 × 10³⁰ kg', rho: 1.41, moi: 0.07, surf: 'star', look: [1, .72, .3],
  how: 'Heliosismología: la superficie del Sol vibra con millones de modos de sonido, y las frecuencias dicen a qué velocidad viaja el sonido a cada profundidad (SOHO, SDO, red GONG). Los neutrinos que llegan directo desde el núcleo (Borexino detectó los del ciclo CNO) confirman la temperatura central.',
  key: 'El factor de momento de inercia 0,07 es bajísimo: la masa está muy concentrada en el centro. La mitad de la masa del Sol está dentro de una cuarta parte de su radio.',
  L: [
    { r: .25, n: 'Núcleo', st: 'p', c: C.core, comp: 'Plasma de hidrógeno y helio', T: '≈15,7 millones K', rho: 'hasta ≈150 g/cm³', why: 'Solo acá la temperatura y la presión alcanzan para fusionar hidrógeno en helio. Toda la energía del Sol nace en esta esfera; afuera de ella la fusión prácticamente se apaga.' },
    { r: .70, n: 'Zona radiativa', st: 'p', c: C.rad, comp: 'Plasma muy denso', T: '7 a 2 millones K', rho: '20 a 0,2 g/cm³', why: 'La energía avanza como luz que se absorbe y se reemite una y otra vez: un camino tan errático que tarda decenas a cientos de miles de años en cruzarla. El plasma acá es lo bastante transparente para que la radiación alcance y no haga falta convección.' },
    { r: .713, n: 'Tacoclina', st: 'p', c: '#ffc060', comp: 'Capa de corte', T: '≈2 millones K', rho: '≈0,2 g/cm³', why: 'Donde la zona radiativa, que gira como un cuerpo rígido, se encuentra con la convectiva, que gira distinto según la latitud. Ese corte estira el campo magnético y se cree que alimenta el ciclo solar de 11 años.' },
    { r: 1, n: 'Zona convectiva', st: 'p', c: C.conv, comp: 'Plasma que hierve', T: '2 millones K a 5772 K', rho: '0,2 a 10⁻⁷ g/cm³', why: 'Más afuera el plasma se enfría, se vuelve opaco y la luz ya no puede llevar la energía: el gas caliente sube, se enfría y baja, como agua hirviendo. Los gránulos que se ven en la superficie son las tapas de esas celdas.' },
  ], src: ['Christensen-Dalsgaard et al. 1996 (modelo S)', 'Borexino 2020, neutrinos CNO'] });

// ─── Rocosos ────────────────────────────────────────────────────────────────
add({ id: 'mercurio', n: 'Mercurio', g: 'Planetas rocosos', R: 2440, M: '3,30 × 10²³ kg', rho: 5.43, moi: 0.346, surf: 'rock', look: [.55, .53, .5],
  how: 'MESSENGER midió su campo de gravedad, sus mareas y el bamboleo de su giro (libración). Con eso se separa qué parte del planeta gira "suelta" sobre un núcleo líquido.',
  key: 'El núcleo metálico ocupa el 83 % del radio: es el planeta más "de hierro" del sistema solar. Probablemente un gran impacto le arrancó buena parte de la roca original.',
  L: [
    { r: .41, n: 'Núcleo interno sólido', st: 's', c: C.feS, u: true, comp: 'Hierro y níquel', T: '≈2000 K o más', rho: '≈8 g/cm³', why: 'El planeta se enfría desde adentro hacia afuera del núcleo: el hierro cristaliza primero en el centro porque ahí la presión sube el punto de fusión. Su tamaño exacto todavía es incierto (entre 30 y 70 % del núcleo).' },
    { r: .828, n: 'Núcleo externo líquido', st: 'l', c: C.feL, comp: 'Hierro con azufre y silicio', T: '≈1900 a 2300 K', rho: '≈7 g/cm³', why: 'Los elementos livianos bajan el punto de fusión del hierro y lo mantienen líquido. Su movimiento genera el campo magnético débil que midió MESSENGER.' },
    { r: .986, n: 'Manto', st: 's', c: C.mant, comp: 'Silicatos pobres en hierro', T: '≈700 a 1900 K', rho: '≈3,3 g/cm³', why: 'Una capa delgada de roca: apenas unos 400 km sobre un núcleo gigante.' },
    { r: 1, n: 'Corteza', st: 's', c: C.basalt, comp: 'Lavas antiguas', T: '100 a 700 K en la superficie', rho: '≈2,9 g/cm³', why: 'Unos 35 km de roca solidificada. Mercurio se encogió al enfriarse su núcleo, y la corteza quedó arrugada con escarpas de cientos de kilómetros.' },
  ], src: ['Hauck et al. 2013', 'Genova et al. 2019, GRL'] });

add({ id: 'venus', atm: [1,.88,.55,.08], n: 'Venus', g: 'Planetas rocosos', R: 6052, M: '4,87 × 10²⁴ kg', rho: 5.24, moi: 0.337, surf: 'cloud', look: [.9, .82, .6],
  how: 'Venus casi no fue medida por dentro. En 2021, años de ecos de radar desde la Tierra permitieron medir la precesión de su eje y de ahí el momento de inercia (0,337 ± 0,024).',
  key: 'Es del tamaño de la Tierra pero no tiene campo magnético propio: su núcleo, si es líquido, no está convectando. Sin placas tectónicas, el calor sale más despacio.',
  L: [
    { r: .58, n: 'Núcleo', st: 'l', c: C.feSL, u: true, comp: 'Hierro y níquel', T: '≈4000 a 5000 K (estimado)', rho: '≈10 a 12 g/cm³', why: 'De la densidad y del momento de inercia sale un núcleo de unos 3500 ± 500 km de radio. No se sabe si tiene parte sólida.' },
    { r: .995, n: 'Manto', st: 's', c: C.mant, comp: 'Silicatos', T: '≈1000 a 4000 K', rho: '3,3 a 5,5 g/cm³', why: 'Por la semejanza con la Tierra se espera un manto parecido, pero sin una tapa que se recicle en placas: el calor se acumula y sale en episodios volcánicos.' },
    { r: 1, n: 'Corteza', st: 's', c: C.basalt, comp: 'Basalto', T: '≈735 K en la superficie', rho: '≈2,9 g/cm³', why: 'Unos 10 a 30 km. La superficie es joven (unos cientos de millones de años): la renovó un vulcanismo masivo.' },
  ], src: ['Margot et al. 2021, Nature Astronomy', 'Shah et al. 2022, ApJ'] });

add({ id: 'tierra', atm: [.35,.6,1,.05], n: 'Tierra', g: 'Planetas rocosos', R: 6371, M: '5,97 × 10²⁴ kg', rho: 5.51, moi: 0.3307, surf: 'earth', look: [.25, .45, .75],
  how: 'Sismología: millones de terremotos registrados. Las ondas S no atraviesan líquidos, y su "sombra" reveló el núcleo líquido; Inge Lehmann descubrió en 1936 el núcleo interno sólido por ondas que rebotaban en él.',
  key: 'El núcleo interno crece unos milímetros por año a medida que el planeta se enfría. Ese cristalizar suelta calor y elementos livianos que agitan el núcleo externo y mantienen el campo magnético.',
  L: [
    { r: .1917, n: 'Núcleo interno', st: 's', c: C.feS, comp: 'Hierro y níquel', T: '≈5200 a 5700 K', rho: '≈13 g/cm³', why: 'Está tan caliente como la superficie del Sol, pero la presión (3,6 millones de atmósferas) lo obliga a ser sólido.' },
    { r: .546, n: 'Núcleo externo', st: 'l', c: C.feL, comp: 'Hierro, níquel y elementos livianos', T: '≈4000 a 5200 K', rho: '≈10 a 12 g/cm³', why: 'Un océano de metal líquido de 2260 km de espesor. Su convección y la rotación generan el campo magnético que nos protege del viento solar.' },
    { r: .895, n: 'Manto inferior', st: 's', c: C.mantD, comp: 'Bridgmanita y ferropericlasa', T: '≈1900 a 4000 K', rho: '4,4 a 5,6 g/cm³', why: 'Es sólido, pero a escala de millones de años fluye como un caramelo: esa convección lenta mueve las placas.' },
    { r: .9945, n: 'Manto superior', st: 's', c: C.mant, comp: 'Olivino y piroxenos', T: '≈500 a 1900 K', rho: '3,3 a 4 g/cm³', why: 'A 660 km de profundidad los minerales cambian de estructura por la presión; ese cambio marca el límite con el manto inferior.' },
    { r: 1, n: 'Corteza', st: 's', c: C.crust, comp: 'Granito (continentes) y basalto (océanos)', T: '≈290 K en la superficie', rho: '2,7 a 3 g/cm³', why: 'Muy fina: de 5 a 10 km bajo los océanos y de 30 a 70 km bajo los continentes. Es la espuma liviana que flotó al diferenciarse el planeta.' },
  ], src: ['Dziewonski & Anderson 1981 (PREM)', 'Lehmann 1936'] });

add({ id: 'luna', n: 'Luna', g: 'Planetas rocosos', R: 1737.4, M: '7,35 × 10²² kg', rho: 3.34, moi: 0.3929, surf: 'moon', look: [.62, .62, .6],
  how: 'Sismómetros de las misiones Apolo, gravedad de GRAIL y espejos dejados en la superficie que se usan para medir la distancia con láser al milímetro. La forma en que la Luna se deforma con las mareas revela un interior blando.',
  key: 'El momento de inercia (0,393) está cerca del de una esfera uniforme (0,4): la Luna tiene un núcleo diminuto, solo un 1 a 2 % de su masa.',
  L: [
    { r: .149, n: 'Núcleo interno sólido', st: 's', c: C.feS, comp: 'Hierro', T: '≈1600 a 1700 K', rho: '≈7,8 g/cm³', why: 'Un análisis de 2023 que combinó todos los datos encontró un núcleo sólido de 258 ± 40 km con densidad de hierro.' },
    { r: .19, n: 'Núcleo externo líquido', st: 'l', c: C.feL, u: true, comp: 'Hierro con azufre', T: '≈1700 K', rho: '≈5 a 7 g/cm³', why: 'Detectado por cómo se frena la rotación lunar: un núcleo líquido disipa energía. Hace miles de millones de años generó un campo magnético que quedó grabado en rocas lunares.' },
    { r: .276, n: 'Capa parcialmente fundida', st: 'm', c: '#a24a2c', u: true, comp: 'Roca con un poco de material fundido, rica en ilmenita', T: '≈1600 K', rho: '≈3,4 g/cm³', why: 'Las ondas sísmicas se frenan acá. Se explica por un "vuelco" del manto: material denso formado al cristalizar el océano de magma primitivo se hundió hasta el fondo.' },
    { r: .977, n: 'Manto', st: 's', c: C.mant, comp: 'Olivino y piroxeno', T: '≈300 a 1600 K', rho: '≈3,3 g/cm³', why: 'Se formó al cristalizar un océano de magma que cubrió toda la Luna recién nacida.' },
    { r: 1, n: 'Corteza', st: 's', c: '#8a8780', comp: 'Anortosita (roca clara)', T: '100 a 390 K en la superficie', rho: '≈2,6 g/cm³', why: 'Unos 34 a 43 km. Es el mineral liviano que flotó en aquel océano de magma, como espuma: por eso las tierras altas son claras.' },
  ], src: ['Weber et al. 2011, Science', 'Briaud et al. 2023, Nature'] });

add({ id: 'marte', atm: [.95,.65,.45,.025], n: 'Marte', g: 'Planetas rocosos', R: 3389.5, M: '6,42 × 10²³ kg', rho: 3.93, moi: 0.3634, surf: 'mars', look: [.75, .38, .22],
  how: 'El sismómetro de InSight registró más de 1300 martemotos entre 2018 y 2022. Ondas que rebotan en el núcleo y otras que lo atraviesan dieron su tamaño; en 2025 aparecieron señales de un núcleo interno sólido.',
  key: 'El núcleo es grande y liviano para ser hierro: tiene mucho azufre, oxígeno, carbono e hidrógeno. Hoy no genera campo magnético; lo tuvo hace unos 4000 millones de años.',
  L: [
    { r: .181, n: 'Núcleo interno sólido', st: 's', c: C.feS, u: true, comp: 'Hierro y níquel con elementos livianos', T: '≈2000 K o más', rho: '≈7 g/cm³ o más', why: 'Detectado en 2025 (radio de 613 ± 67 km) por ondas que llegan antes de lo esperado y otras que rebotan en su borde. Sorprendió: tanto elemento liviano debería mantenerlo líquido.' },
    { r: .49, n: 'Núcleo externo líquido', st: 'l', c: C.feL, u: true, comp: 'Hierro con mucho azufre y otros elementos livianos', T: '≈2000 a 2400 K', rho: '≈6 g/cm³', why: 'Medido por ondas reflejadas en su superficie. Al principio se estimó en 1830 km; luego se vio que parte de eso era la capa de abajo.' },
    { r: .534, n: 'Capa de silicato fundido', st: 'l', c: '#d0603a', u: true, comp: 'Roca fundida', T: '≈2000 K', rho: '≈4 g/cm³', why: 'Una capa de unos 150 km de magma sobre el núcleo, propuesta en 2023. Explica por qué el núcleo parecía más grande y menos denso.' },
    { r: .987, n: 'Manto', st: 's', c: C.mant, comp: 'Olivino rico en hierro', T: '≈300 a 2000 K', rho: '3,4 a 4 g/cm³', why: 'Más rico en hierro que el terrestre, por eso Marte es rojo cuando ese hierro se oxida en la superficie.' },
    { r: 1, n: 'Corteza', st: 's', c: '#8c4a2e', comp: 'Basalto', T: '≈210 K promedio', rho: '≈2,6 a 3 g/cm³', why: 'Entre 24 y 72 km según el lugar: mucho más gruesa en el hemisferio sur que en el norte, una asimetría que todavía no tiene explicación definitiva.' },
  ], src: ['Stähler et al. 2021, Science', 'Khan et al. 2023 y Samuel et al. 2023, Nature', 'Bi et al. 2025, Nature'] });

// ─── Gigantes ───────────────────────────────────────────────────────────────
add({ id: 'jupiter', atm: [.95,.85,.65,.03], n: 'Júpiter', g: 'Gigantes', R: 69911, M: '1,90 × 10²⁷ kg', rho: 1.33, moi: 0.254, surf: 'bands', look: [.85, .7, .52], obl: 0.065,
  how: 'Juno mide su campo de gravedad con precisión inédita siguiendo pequeños cambios de velocidad de la sonda. Los coeficientes de gravedad (J2, J4, J6…) dicen cómo está repartida la masa con la profundidad.',
  key: 'Juno sorprendió: el núcleo no es una bola compacta de roca sino un núcleo "diluido" mezclado con hidrógeno, que se extiende hasta cerca de la mitad del radio.',
  L: [
    { r: .55, n: 'Núcleo diluido', st: 'm', c: '#8c7d6b', u: true, comp: 'Roca y hielos disueltos en hidrógeno metálico', T: '≈20 000 K en el centro', rho: '≈4 a 25 g/cm³', why: 'Los elementos pesados no forman una bola: están mezclados de forma gradual. Los modelos lo extienden hasta entre el 30 y el 63 % del radio; una mezcla así se estabiliza sola y frena la convección.' },
    { r: .83, n: 'Hidrógeno metálico', st: 'l', c: C.hMet, comp: 'Hidrógeno líquido que conduce electricidad', T: '≈10 000 K', rho: '1 a 4 g/cm³', why: 'Con más de un millón de atmósferas los átomos de hidrógeno se aprietan tanto que sueltan sus electrones: se vuelve un metal líquido. Su movimiento genera el campo magnético más fuerte de los planetas.' },
    { r: .86, n: 'Lluvia de helio', st: 'l', c: '#a9a6a0', u: true, comp: 'Gotas de helio que caen en el hidrógeno', T: '≈6000 K', rho: '≈1 g/cm³', why: 'A cierta presión el helio deja de mezclarse con el hidrógeno y cae en gotas, como el aceite en el agua. Eso explica por qué falta helio en la atmósfera.' },
    { r: 1, n: 'Hidrógeno molecular', st: 'g', c: C.hMol, comp: 'Hidrógeno y helio, cada vez más denso', T: '≈165 K en la cima de las nubes', rho: '10⁻⁴ a 1 g/cm³', why: 'No hay superficie: el gas se vuelve fluido de a poco al bajar. Arriba están las bandas de nubes de amoníaco, movidas por vientos de cientos de km/h.' },
  ], src: ['Wahl et al. 2017, GRL', 'Militzer et al. 2022, PSJ'] });

add({ id: 'saturno', ring: [1.24, 2.27, 0.9], atm: [.95,.88,.7,.03], n: 'Saturno', g: 'Gigantes', R: 58232, M: '5,68 × 10²⁶ kg', rho: 0.687, moi: 0.21, surf: 'bands', look: [.9, .8, .6], obl: 0.098,
  how: 'Los anillos funcionan como un sismógrafo gigante: oscilaciones dentro del planeta dejan ondas en el anillo C que Cassini midió. Con eso se "escuchó" el núcleo.',
  key: 'Es menos denso que el agua. El núcleo difuso abarca el 60 % del radio y está estratificado: capas estables que no se mezclan entre sí.',
  L: [
    { r: .6, n: 'Núcleo difuso', st: 'm', c: '#8a7a64', comp: 'Hielo y roca (≈17 masas terrestres) mezclados con hidrógeno', T: '≈10 000 K', rho: '≈2 a 10 g/cm³', why: 'La sismología de anillos mostró que la proporción de material pesado crece suave hacia el centro. Una mezcla así es estable: es como un fango con capas.' },
    { r: .66, n: 'Hidrógeno metálico y lluvia de helio', st: 'l', c: C.hMet, u: true, comp: 'Hidrógeno metálico con helio que precipita', T: '≈6000 K', rho: '≈1 g/cm³', why: 'Saturno es más frío que Júpiter, así que el helio se separa más: al caer libera energía, y por eso Saturno emite más calor del que debería.' },
    { r: 1, n: 'Hidrógeno molecular', st: 'g', c: C.hMolS, comp: 'Hidrógeno y helio', T: '≈134 K en la cima de las nubes', rho: '10⁻⁴ a 0,5 g/cm³', why: 'Muy liviano y girando rápido (10,7 h): es el planeta más achatado.' },
  ], src: ['Mankovich & Fuller 2021, Nature Astronomy', 'Iess et al. 2019, Science'] });

add({ id: 'urano', ring: [1.64, 2.0, 0.12], atm: [.55,.85,.95,.04], n: 'Urano', g: 'Gigantes', R: 25362, M: '8,68 × 10²⁵ kg', rho: 1.27, moi: 0.22, surf: 'flat', look: [.62, .85, .88], obl: 0.023,
  how: 'Solo lo visitó Voyager 2 en 1986. Lo que se sabe sale de su gravedad, su forma y su campo magnético raro, así que los modelos permiten interiores muy distintos.',
  key: 'Se lo llama "gigante de hielo", pero modelos recientes admiten desde mucho agua hasta mucha roca: su composición real todavía está en discusión.',
  L: [
    { r: .22, n: 'Núcleo rocoso', st: 's', c: '#6a5a4a', u: true, comp: 'Roca y metal', T: '≈5000 K', rho: '≈9 g/cm³', why: 'Pequeño comparado con el planeta. Algunos modelos no tienen un borde neto sino una mezcla gradual.' },
    { r: .76, n: 'Manto de "hielos"', st: 'l', c: C.ionic, comp: 'Agua, amoníaco y metano calientes y a presión', T: '2000 a 5000 K', rho: '≈1 a 4 g/cm³', why: 'No es hielo sólido: es un fluido caliente donde el agua se disocia en iones (agua iónica, y quizá superiónica). Conduce electricidad y genera un campo magnético torcido y descentrado.' },
    { r: 1, n: 'Envoltura de hidrógeno', st: 'g', c: C.iceGiantEnv, comp: 'Hidrógeno, helio y metano', T: '≈76 K en la cima', rho: '10⁻⁴ a 0,5 g/cm³', why: 'El metano absorbe el rojo: por eso se ve celeste.' },
  ], src: ['Helled et al. 2010; Nettelmann et al. 2013', 'Morf & Helled 2025, A&A'] });

add({ id: 'neptuno', atm: [.4,.6,1,.04], n: 'Neptuno', g: 'Gigantes', R: 24622, M: '1,02 × 10²⁶ kg', rho: 1.64, moi: 0.23, surf: 'flat', look: [.3, .45, .9], obl: 0.017,
  how: 'Igual que Urano: solo datos de Voyager 2 (1989), gravedad y campo magnético.',
  key: 'Más denso que Urano y con mucho más calor interno: emite 2,6 veces la energía que recibe del Sol, Urano casi nada. Nadie sabe bien por qué difieren.',
  L: [
    { r: .25, n: 'Núcleo rocoso', st: 's', c: '#6a5a4a', u: true, comp: 'Roca y metal', T: '≈5000 a 7000 K', rho: '≈9 g/cm³', why: 'Modelos de 2025 sugieren que Neptuno puede ser más rocoso que Urano.' },
    { r: .8, n: 'Manto de "hielos"', st: 'l', c: '#3d8fc0', comp: 'Agua, amoníaco y metano iónicos', T: '2000 a 5000 K', rho: '≈1 a 4 g/cm³', why: 'Un fluido conductor. Se ha propuesto que la presión rompe el metano y forma "lluvia de diamantes" que se hunde.' },
    { r: 1, n: 'Envoltura de hidrógeno', st: 'g', c: C.neptEnv, comp: 'Hidrógeno, helio y metano', T: '≈72 K en la cima', rho: '10⁻⁴ a 0,5 g/cm³', why: 'Tiene los vientos más rápidos medidos en un planeta: hasta unos 2000 km/h.' },
  ], src: ['Nettelmann et al. 2013', 'Morf & Helled 2025, A&A'] });

// ─── Lunas de Júpiter ───────────────────────────────────────────────────────
add({ id: 'io', n: 'Ío', g: 'Lunas de Júpiter', R: 1821.6, M: '8,93 × 10²² kg', rho: 3.53, moi: 0.378, surf: 'io', look: [.9, .8, .35],
  how: 'Galileo y Juno midieron su gravedad. En 2024 Juno midió cuánto se deforma Ío con las mareas de Júpiter: si tuviera un océano de magma bajo la corteza se estiraría mucho más.',
  key: 'Es el cuerpo con más volcanes del sistema solar, calentado por las mareas de Júpiter. Pero no tiene un océano de magma: el magma sube y erupciona antes de acumularse.',
  L: [
    { r: .48, n: 'Núcleo', st: 'l', c: C.feSL, u: true, comp: 'Hierro y sulfuro de hierro', T: '≈1800 K', rho: '≈5 a 8 g/cm³', why: 'Entre 650 y 950 km de radio, según si es hierro puro o sulfuro. No genera campo magnético propio.' },
    { r: .975, n: 'Manto', st: 's', c: '#c06a30', comp: 'Silicatos, mayormente sólidos', T: '≈1500 a 1800 K', rho: '≈3,3 g/cm³', why: 'La fricción de las mareas lo calienta y lo funde parcialmente, pero la medición de 2024 indica que es mayormente sólido.' },
    { r: 1, n: 'Corteza', st: 's', c: '#d8b84a', comp: 'Silicatos y azufre', T: '≈110 K salvo en los volcanes', rho: '≈3 g/cm³', why: 'De 20 a 50 km. Se renueva todo el tiempo con lava: no se ven cráteres de impacto.' },
  ], src: ['Anderson et al. 2001, JGR', 'Park et al. 2025, Nature'] });

add({ id: 'europa', n: 'Europa', g: 'Lunas de Júpiter', R: 1560.8, M: '4,80 × 10²² kg', rho: 3.01, moi: 0.346, surf: 'ice', look: [.88, .83, .72],
  how: 'Gravedad de Galileo (momento de inercia) y sobre todo su magnetómetro: Europa responde al campo cambiante de Júpiter como un conductor, y lo más simple que lo explica es un océano salado global.',
  key: 'Tiene más agua líquida que todos los océanos de la Tierra juntos, en contacto con roca: uno de los mejores lugares para buscar vida.',
  L: [
    { r: .38, n: 'Núcleo metálico', st: 's', c: C.feS, u: true, comp: 'Hierro y sulfuro de hierro', T: '≈1500 K (estimado)', rho: '≈5 a 8 g/cm³', why: 'Su tamaño no está medido: los modelos dan entre el 12 y el 43 % del radio. No genera campo magnético.' },
    { r: .91, n: 'Manto rocoso', st: 's', c: C.mant, comp: 'Silicatos', T: '≈300 a 1500 K', rho: '≈3,3 g/cm³', why: 'El fondo del océano: si hay actividad volcánica o fuentes hidrotermales acá, el océano recibe química y energía.' },
    { r: .987, n: 'Océano', st: 'l', c: C.water, comp: 'Agua salada', T: '≈270 K', rho: '≈1,05 g/cm³', why: 'La capa de agua (océano + hielo) mide entre 80 y 170 km. Se mantiene líquida por el calor de las mareas y el de la roca.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, u: true, comp: 'Hielo de agua con sales', T: '≈100 K en la superficie', rho: '≈0,92 g/cm³', why: 'Su espesor es una de las grandes preguntas: estimaciones de unos pocos km a más de 25 km. Europa Clipper la va a medir con radar.' },
  ], src: ['Anderson et al. 1998, Science', 'Roberts et al. 2023, Space Sci. Rev.'] });

add({ id: 'ganimedes', n: 'Ganímedes', g: 'Lunas de Júpiter', R: 2634.1, M: '1,48 × 10²³ kg', rho: 1.94, moi: 0.3105, surf: 'ice2', look: [.6, .56, .5],
  how: 'Gravedad de Galileo, su propio campo magnético, y las auroras observadas con Hubble: el océano salado amortigua el bamboleo de las auroras.',
  key: 'Es la luna más grande y la única con campo magnético propio, generado en un núcleo de hierro líquido. Su momento de inercia (0,31) es el más bajo de todos los cuerpos sólidos: está muy diferenciada.',
  L: [
    { r: .27, n: 'Núcleo de hierro', st: 'l', c: C.feL, u: true, comp: 'Hierro y sulfuro de hierro', T: '≈1500 a 2000 K', rho: '≈5 a 8 g/cm³', why: 'Entre 600 y 1150 km de radio según cuánto azufre tenga. Al menos una parte está líquida y convecta: genera el campo magnético.' },
    { r: .6, n: 'Manto rocoso', st: 's', c: C.mant, comp: 'Silicatos', T: '≈300 a 1500 K', rho: '≈3,3 g/cm³', why: 'Roca que se separó del hielo cuando Ganímedes se calentó de joven.' },
    { r: .905, n: 'Hielo de alta presión', st: 's', c: C.iceHP, comp: 'Hielo V y VI', T: '≈250 a 300 K', rho: '≈1,3 g/cm³', why: 'Con tanta presión el hielo es más denso que el agua y se hunde: separa al océano de la roca, a diferencia de Europa.' },
    { r: .943, n: 'Océano', st: 'l', c: C.water, comp: 'Agua salada', T: '≈260 a 270 K', rho: '≈1,1 g/cm³', why: 'Unos 100 km de espesor, a unos 150 km de profundidad. Tiene más agua que la Tierra.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo I', T: '≈110 K en la superficie', rho: '≈0,93 g/cm³', why: 'Mezcla de terrenos oscuros antiguos y bandas claras más jóvenes con surcos tectónicos.' },
  ], src: ['Anderson et al. 1996, Nature', 'Saur et al. 2015, JGR'] });

add({ id: 'calisto', n: 'Calisto', g: 'Lunas de Júpiter', R: 2410.3, M: '1,08 × 10²³ kg', rho: 1.83, moi: 0.3549, surf: 'ice3', look: [.45, .4, .35],
  how: 'Gravedad de Galileo. El océano se deduce del magnetómetro; un reanálisis de 2025 lo respalda, aunque se debate.',
  key: 'Su momento de inercia (0,355) dice que roca y hielo están solo parcialmente separados: se habría formado lento y frío, sin fundirse del todo.',
  L: [
    { r: .6, n: 'Interior rocoso con hielo', st: 'm', c: '#6a5a4a', u: true, comp: 'Más roca hacia el centro', T: '≈300 a 1000 K', rho: '≈2,5 a 3,5 g/cm³', why: 'No hay un núcleo neto: la proporción de roca crece de a poco con la profundidad.' },
    { r: .875, n: 'Manto de hielo y roca', st: 'm', c: C.rockH, comp: 'Mezcla de hielo y roca', T: '≈250 a 300 K', rho: '≈1,8 a 2,5 g/cm³', why: 'Material que nunca terminó de separarse.' },
    { r: .938, n: 'Océano', st: 'l', c: C.water, u: true, comp: 'Agua salada', T: '≈260 K', rho: '≈1,05 g/cm³', why: 'Profundidad y espesor no están medidos. Juice y Europa Clipper pueden confirmarlo.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: '#b8b0a2', comp: 'Hielo con polvo oscuro', T: '≈120 K', rho: '≈0,95 g/cm³', why: 'La superficie más craterizada del sistema solar: casi no tuvo actividad interna que la renovara.' },
  ], src: ['Anderson et al. 2001, Icarus', 'Cochrane et al. 2025'] });

// ─── Lunas de Saturno ───────────────────────────────────────────────────────
add({ id: 'titan', atm: [1,.62,.25,.14], n: 'Titán', g: 'Lunas de Saturno', R: 2574.7, M: '1,35 × 10²³ kg', rho: 1.88, moi: 0.3414, surf: 'haze', look: [.85, .6, .25],
  how: 'Cassini midió su gravedad y cuánto se deforma con las mareas de Saturno (número de Love). Durante años eso se leyó como un océano; un reanálisis de diciembre de 2025 dice que la energía que disipa es incompatible con un océano global.',
  key: 'Debate abierto: el modelo clásico tiene un océano a 50 a 100 km bajo el hielo; el nuevo propone una capa de hielo blando ("aguanieve") de cientos de km, con bolsones de agua.',
  L: [
    { r: .767, n: 'Núcleo de roca hidratada', st: 's', c: C.rockH, comp: 'Silicatos con agua en su estructura', T: '≈500 a 1000 K', rho: '≈2,5 g/cm³', why: 'Titán está solo parcialmente diferenciado (momento de inercia 0,34): la roca no llegó a secarse ni a soltar un núcleo de hierro.' },
    { r: .92, n: 'Hielo de alta presión blando u océano', st: 'm', c: C.slush, u: true, comp: 'Hielo de alta presión con agua entre cristales', T: '≈250 a 270 K', rho: '≈1,2 g/cm³', why: 'Según Petricca et al. 2025, una capa espesa que fluye y disipa mucha energía de marea. En el modelo anterior, buena parte de esto era un océano líquido.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo con metano y orgánicos', T: '≈94 K en la superficie', rho: '≈0,93 g/cm³', why: 'Encima hay lagos de metano y una atmósfera más densa que la terrestre.' },
  ], src: ['Iess et al. 2012, Science', 'Petricca et al. 2025, Nature'] });

add({ id: 'encelado', n: 'Encélado', g: 'Lunas de Saturno', R: 252.1, M: '1,08 × 10²⁰ kg', rho: 1.61, moi: 0.331, surf: 'ice', look: [.95, .97, 1],
  how: 'Cassini atravesó sus géiseres y midió su gravedad y su libración: la corteza se bambolea más de lo que podría si estuviera pegada al núcleo, así que flota sobre un océano global.',
  key: 'Lanza el océano al espacio: los chorros del polo sur traen sal, sílice y orgánicos, señales de agua caliente en contacto con roca.',
  L: [
    { r: .754, n: 'Núcleo rocoso poroso', st: 's', c: C.rockH, comp: 'Roca porosa empapada en agua', T: '≈300 a 450 K', rho: '≈2,4 g/cm³', why: 'Unos 190 km de radio. Las mareas lo calientan al flexionarlo: el agua que circula por sus poros produce fuentes hidrotermales.' },
    { r: .912, n: 'Océano', st: 'l', c: C.water, comp: 'Agua salada alcalina', T: '≈273 K', rho: '≈1,03 g/cm³', why: 'Unos 30 a 40 km de profundidad en promedio, más en el polo sur.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo de agua casi puro', T: '≈75 K (más caliente en las grietas)', rho: '≈0,92 g/cm³', why: 'Unos 20 a 25 km en promedio, pero menos de 5 km en el polo sur, donde salen los chorros por las "rayas de tigre".' },
  ], src: ['Thomas et al. 2016, Icarus', 'Čadek et al. 2016, GRL'] });

add({ id: 'mimas', n: 'Mimas', g: 'Lunas de Saturno', R: 198.2, M: '3,75 × 10¹⁹ kg', rho: 1.15, surf: 'moon', look: [.75, .75, .74],
  how: 'Cassini midió su bamboleo y la deriva de su órbita. En 2024 se mostró que ningún núcleo rígido explica ambas cosas a la vez: hace falta un océano.',
  key: 'Llena de cráteres, parecía muerta. Pero tendría un océano muy joven, de entre 2 y 25 millones de años: todavía no llegó a marcar la superficie.',
  L: [
    { r: .45, n: 'Núcleo rocoso', st: 's', c: C.rockH, u: true, comp: 'Roca', T: '≈200 K', rho: '≈2 a 3 g/cm³', why: 'Tamaño mal acotado (entre 80 y 180 km según los modelos).' },
    { r: .87, n: 'Océano joven', st: 'l', c: C.water, u: true, comp: 'Agua', T: '≈273 K', rho: '≈1 g/cm³', why: 'Se habría formado recién, cuando su órbita se volvió más excéntrica y las mareas aumentaron.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo', T: '≈64 K', rho: '≈0,92 g/cm³', why: 'Entre 20 y 30 km. El gran cráter Herschel le da su aspecto de "Estrella de la Muerte".' },
  ], src: ['Lainey et al. 2024, Nature'] });

add({ id: 'dione', n: 'Dione', g: 'Lunas de Saturno', R: 561.4, M: '1,10 × 10²¹ kg', rho: 1.48, surf: 'ice2', look: [.85, .85, .83],
  how: 'Cassini midió su gravedad en tres pasadas cercanas. Cómo compensa la topografía sugiere una corteza que flota sobre un océano.',
  key: 'Sería un Encélado más grande y tranquilo: océano sobre un núcleo de roca, pero bajo una corteza mucho más gruesa.',
  L: [
    { r: .77, n: 'Núcleo rocoso', st: 's', c: C.rockH, comp: 'Roca hidratada', T: '≈250 a 350 K', rho: '≈2 a 3 g/cm³', why: 'Entre 340 y 450 km de radio.' },
    { r: .82, n: 'Océano', st: 'l', c: C.water, u: true, comp: 'Agua salada', T: '≈270 K', rho: '≈1,05 g/cm³', why: 'Decenas de km, unos 100 km por debajo de la superficie (Beuthe et al. 2016). Otros análisis dan océanos más delgados.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo', T: '≈87 K', rho: '≈0,93 g/cm³', why: 'Con grandes acantilados de hielo de origen tectónico.' },
  ], src: ['Beuthe et al. 2016, GRL', 'Zannoni et al. 2020, Icarus'] });

add({ id: 'rea', n: 'Rea', g: 'Lunas de Saturno', R: 763.5, M: '2,31 × 10²¹ kg', rho: 1.24, surf: 'moon', look: [.78, .77, .75],
  how: 'Una sola pasada útil de Cassini para la gravedad, así que el grado de diferenciación es incierto.',
  key: 'Probablemente nunca se fundió del todo: roca y hielo están poco separados.',
  L: [
    { r: .65, n: 'Interior de roca y hielo', st: 'm', c: C.rockH, u: true, comp: 'Mezcla con más roca hacia el centro', T: '≈200 a 300 K', rho: '≈1,3 a 2 g/cm³', why: 'Los modelos permiten desde un núcleo neto hasta una mezcla casi uniforme.' },
    { r: 1, n: 'Manto y corteza de hielo', st: 's', c: C.ice, comp: 'Hielo de agua', T: '≈76 K en la superficie', rho: '≈0,93 g/cm³', why: 'Su densidad baja dice que más de la mitad es hielo.' },
  ], src: ['Anderson & Schubert 2007; Tortora et al. 2016'] });

add({ id: 'tetis', n: 'Tetis', g: 'Lunas de Saturno', R: 531, M: '6,17 × 10²⁰ kg', rho: 0.985, surf: 'ice', look: [.9, .9, .9],
  how: 'Cassini no pasó lo bastante cerca para medir su gravedad en detalle: lo que se sabe sale de su densidad.',
  key: 'Densidad 0,98: es casi puro hielo de agua, uno de los cuerpos más livianos de su tamaño.',
  L: [
    { r: .3, n: 'Núcleo rocoso pequeño', st: 's', c: C.rockH, u: true, comp: 'Roca', T: '≈150 K', rho: '≈2,5 g/cm³', why: 'Si existe, es pequeño: a lo sumo unos pocos % de la masa es roca.' },
    { r: 1, n: 'Hielo', st: 's', c: C.ice, comp: 'Hielo de agua', T: '≈86 K', rho: '≈0,93 g/cm³', why: 'El cañón Ithaca Chasma, de 2000 km, podría ser una grieta formada cuando el interior se congeló y se expandió.' },
  ], src: ['Thomas 2010, Icarus'] });

add({ id: 'japeto', n: 'Jápeto', g: 'Lunas de Saturno', R: 734.4, M: '1,81 × 10²¹ kg', rho: 1.09, surf: 'iapetus', look: [.8, .78, .74], obl: 0.04,
  how: 'Densidad y forma medidas por Cassini.',
  key: 'Está "congelado" con la forma achatada de cuando giraba rápido (cada 16 horas) y tiene un cordón montañoso justo en el ecuador.',
  L: [
    { r: .4, n: 'Núcleo rocoso', st: 's', c: C.rockH, u: true, comp: 'Roca', T: '≈200 K', rho: '≈2,5 g/cm³', why: 'Poco diferenciado según su densidad: la roca sería poca.' },
    { r: 1, n: 'Manto de hielo', st: 's', c: C.ice, comp: 'Hielo', T: '≈100 K', rho: '≈0,93 g/cm³', why: 'Se enfrió y endureció antes de terminar de frenar su giro, por eso conserva la forma vieja.' },
  ], src: ['Castillo-Rogez et al. 2007, Icarus'] });

// ─── Lunas de Urano ─────────────────────────────────────────────────────────
const uranMoon = (id, n, R, rho, core, hyd, ocean, why, key) => add({ id, n, g: 'Lunas de Urano', R, rho, surf: 'ice3', look: [.6, .58, .56],
  how: 'Solo hay datos de Voyager 2 (1986): tamaño, densidad y superficie. El interior sale de modelos térmicos (Castillo-Rogez et al. 2023).', key,
  L: [
    { r: core, n: 'Núcleo de roca seca', st: 's', c: C.mant, comp: 'Silicatos', T: '≈300 a 600 K', rho: '≈3 g/cm³', why: 'Roca que perdió su agua al calentarse por radiactividad.' },
    { r: hyd, n: 'Roca hidratada', st: 's', c: C.rockH, comp: 'Silicatos con agua', T: '≈273 K', rho: '≈2,4 g/cm³', why: 'Roca que reaccionó con el agua del océano primitivo.' },
    ...(ocean ? [{ r: ocean, n: 'Océano residual', st: 'l', c: C.brine, u: true, comp: 'Salmuera con amoníaco', T: '≈250 a 270 K', rho: '≈1,1 g/cm³', why }] : []),
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.clath, comp: 'Hielo con clatratos', T: '≈60 a 80 K', rho: '≈0,95 g/cm³', why: 'Los clatratos (hielo que atrapa gases) aíslan del frío y ayudan a que el interior no se congele del todo.' },
  ], src: ['Castillo-Rogez et al. 2023, JGR Planets'] });
uranMoon('titania', 'Titania', 788.9, 1.66, .5, .62, .67, 'Menos de 50 km de espesor si existe. Las mareas de Urano indicarían que hoy tiene un océano.', 'La luna más grande de Urano: la mejor candidata a conservar un océano.');
uranMoon('oberon', 'Oberón', 761.4, 1.56, .48, .6, .65, 'Menos de 50 km si existe.', 'Llena de cráteres antiguos, pero su tamaño le permitiría retener calor.');
uranMoon('ariel', 'Ariel', 578.9, 1.59, .5, .62, .66, 'Menos de 30 km si existe.', 'Su superficie es joven y con señales de criovolcanismo.');
uranMoon('umbriel', 'Umbriel', 584.7, 1.46, .46, .58, .62, 'Menos de 30 km si existe.', 'La más oscura de las grandes lunas de Urano.');
uranMoon('miranda', 'Miranda', 235.8, 1.2, .4, .55, 0, '', 'Demasiado pequeña: cualquier océano ya se congeló, aunque su superficie "remendada" muestra que alguna vez estuvo activa.');

// ─── Neptuno ────────────────────────────────────────────────────────────────
add({ id: 'triton', atm: [.6,.7,1,.015], n: 'Tritón', g: 'Lunas de Neptuno', R: 1353.4, M: '2,14 × 10²² kg', rho: 2.06, surf: 'triton', look: [.85, .78, .75],
  how: 'Voyager 2 (1989): tamaño, densidad y géiseres de nitrógeno. El interior sale de modelos.',
  key: 'Gira al revés que Neptuno: es un objeto del cinturón de Kuiper capturado. Las mareas de la captura lo habrían fundido por dentro.',
  L: [
    { r: .823, n: 'Núcleo de roca y metal', st: 's', c: C.mant, comp: 'Silicatos con algo de hierro', T: '≈300 a 800 K', rho: '≈3 g/cm³', why: 'Su densidad (2,06) implica que entre 55 y 70 % de su masa es roca.' },
    { r: .916, n: 'Océano', st: 'l', c: C.water, u: true, comp: 'Agua con sales o amoníaco', T: '≈266 K', rho: '≈1,05 g/cm³', why: 'Unos 100 km según modelos; lo sostendrían la radiactividad y las mareas por la inclinación de su eje.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo de agua cubierto de nitrógeno helado', T: '≈38 K en la superficie', rho: '≈0,93 g/cm³', why: 'Una de las superficies más frías medidas; con plumas de nitrógeno de 8 km de altura.' },
  ], src: ['McKinnon & Kirk 2014', 'Nimmo & Spencer 2015, Icarus'] });

// ─── Enanos y asteroides ────────────────────────────────────────────────────
add({ id: 'pluton', atm: [.6,.7,1,.02], n: 'Plutón', g: 'Planetas enanos y asteroides', R: 1188.3, M: '1,30 × 10²² kg', rho: 1.85, surf: 'pluto', look: [.85, .72, .6],
  how: 'New Horizons (2015). La pista clave es Sputnik Planitia: la cuenca está justo enfrente de Caronte, alineada como lo estaría una zona más pesada, y la mejor explicación es un océano que subió bajo la corteza adelgazada.',
  key: 'Fallas de extensión en la superficie indican que Plutón se expandió: lo que pasa cuando un océano se congela despacio.',
  L: [
    { r: .766, n: 'Núcleo rocoso', st: 's', c: C.rockH, comp: 'Roca, quizá hidratada', T: '≈300 a 500 K', rho: '≈2,5 a 3 g/cm³', why: 'Unos 850 a 910 km de radio. Su radiactividad es lo que mantiene tibio el interior.' },
    { r: .85, n: 'Océano', st: 'l', c: C.water, u: true, comp: 'Agua con amoníaco', T: '≈260 K', rho: '≈1,1 g/cm³', why: 'Probable pero no confirmado; podría estar parcialmente congelado.' },
    { r: 1, n: 'Corteza de hielo', st: 's', c: C.ice, comp: 'Hielo de agua; capa de clatratos en la base', T: '≈40 K en la superficie', rho: '≈0,95 g/cm³', why: 'Por fuera, nitrógeno, metano y monóxido de carbono helados forman glaciares que fluyen.' },
  ], src: ['Nimmo et al. 2016, Nature', 'Kamata et al. 2019, Nat. Geosci.'] });

add({ id: 'caronte', n: 'Caronte', g: 'Planetas enanos y asteroides', R: 606, M: '1,59 × 10²¹ kg', rho: 1.7, surf: 'charon', look: [.6, .58, .56],
  how: 'New Horizons. Un gran sistema de cañones sugiere que se expandió al congelarse un océano antiguo.',
  key: 'Es tan grande respecto de Plutón que los dos orbitan un punto en el espacio entre ellos.',
  L: [
    { r: .66, n: 'Núcleo rocoso', st: 's', c: C.rockH, comp: 'Roca', T: '≈200 a 300 K', rho: '≈2,5 g/cm³', why: 'Más de la mitad de su masa.' },
    { r: 1, n: 'Manto de hielo', st: 's', c: C.ice, comp: 'Hielo (un antiguo océano congelado)', T: '≈53 K', rho: '≈0,95 g/cm³', why: 'Demasiado pequeño para conservar el océano: se congeló hace mucho y al expandirse rompió la superficie.' },
  ], src: ['Bierson et al. 2018, Icarus'] });

add({ id: 'eris', n: 'Eris', g: 'Planetas enanos y asteroides', R: 1163, M: '1,65 × 10²² kg', rho: 2.43, surf: 'ice', look: [.95, .95, .95],
  how: 'Desde la Tierra: Eris y su luna Disnomia se miran siempre la misma cara. Para frenar el giro de Eris así, con una luna tan pequeña, Eris tiene que deformarse y disipar mucho: eso exige un interior diferenciado y caliente.',
  key: 'Es casi del tamaño de Plutón pero más denso, más rocoso, y su hielo estaría convectando como un queso blando.',
  L: [
    { r: .8, n: 'Núcleo rocoso', st: 's', c: C.rockH, comp: 'Roca', T: '≈300 a 600 K', rho: '≈3 g/cm³', why: 'Más del 80 % de la masa sería roca, por su densidad.' },
    { r: .86, n: 'Océano', st: 'l', c: C.water, u: true, comp: 'Agua', T: '≈260 K', rho: '≈1 g/cm³', why: 'Un modelo térmico de 2025 lo prefiere para explicar la disipación; no está confirmado.' },
    { r: 1, n: 'Hielo que convecta', st: 's', c: C.ice, comp: 'Hielo de agua; metano helado en la superficie', T: '≈30 a 56 K en la superficie', rho: '≈0,95 g/cm³', why: 'El calor de la roca lo hace circular despacio, a diferencia de la capa rígida de Plutón.' },
  ], src: ['Nimmo & Brown 2023, Science Advances', 'Akiba & Nimmo 2025'] });

add({ id: 'haumea', n: 'Haumea', g: 'Planetas enanos y asteroides', R: 798, M: '4,0 × 10²¹ kg', rho: 2.0, surf: 'ice', look: [.95, .95, .95], axes: [1.37, 1.09, .7],
  how: 'Ocultaciones de estrellas (2017) dieron su forma y su anillo. Su forma alargada en equilibrio con el giro dice cuán denso es.',
  key: 'Gira cada 3,9 horas: tan rápido que se estiró como una pelota de rugby (2300 × 1700 × 1000 km aprox.).',
  L: [
    { r: .88, n: 'Núcleo rocoso', st: 's', c: C.rockH, comp: 'Roca hidratada', T: '≈100 a 200 K', rho: '≈2,7 g/cm³', why: 'Casi todo es roca: habría perdido mucho hielo en un choque antiguo que también creó su familia de fragmentos.' },
    { r: 1, n: 'Capa de hielo', st: 's', c: C.ice, comp: 'Hielo de agua cristalino', T: '≈50 K', rho: '≈0,93 g/cm³', why: 'Delgada, unas decenas de km.' },
  ], src: ['Ortiz et al. 2017, Nature', 'Dunham et al. 2019'] });

add({ id: 'ceres', n: 'Ceres', g: 'Planetas enanos y asteroides', R: 469.7, M: '9,39 × 10²⁰ kg', rho: 2.16, moi: 0.37, surf: 'ceres', look: [.45, .44, .42],
  how: 'Dawn orbitó Ceres entre 2015 y 2018, midió su gravedad y bajó a 35 km del cráter Occator, donde vio depósitos de sal salidos de un reservorio de salmuera.',
  key: 'Momento de inercia 0,37: parcialmente diferenciado. Es un "mundo océano relicto": tuvo un océano que hoy sobrevive como barro y salmuera.',
  L: [
    { r: .7, n: 'Manto de roca hidratada', st: 's', c: C.mud, comp: 'Arcillas y silicatos con agua', T: '≈200 a 300 K', rho: '≈2,4 g/cm³', why: 'Dawn no ve más allá de unos 100 km: el centro podría ser más denso, pero no se sabe.' },
    { r: .915, n: 'Zona con salmuera', st: 'm', c: C.brine, u: true, comp: 'Roca con bolsones de agua muy salada', T: '≈245 K', rho: '≈2 g/cm³', why: 'Restos del océano: la sal baja tanto el punto de congelación que el agua sigue líquida.' },
    { r: 1, n: 'Corteza', st: 's', c: '#4a4844', comp: 'Hielo, sales, clatratos y minerales hidratados', T: '≈168 K', rho: '≈1,3 a 1,8 g/cm³', why: 'Unos 40 km. Más dura que el hielo puro, por eso los cráteres no se aplanan.' },
  ], src: ['Park et al. 2016, Nature', 'Raymond et al. 2020, Nature Astronomy'] });

add({ id: 'vesta', n: 'Vesta', g: 'Planetas enanos y asteroides', R: 262.7, M: '2,59 × 10²⁰ kg', rho: 3.46, surf: 'rock', look: [.6, .57, .52], axes: [1.09, 1.09, .85],
  how: 'Dawn (2011-2012) midió su gravedad. Además tenemos pedazos: los meteoritos HED caídos en la Tierra vienen de Vesta.',
  key: 'Un protoplaneta que se fundió del todo y se separó en núcleo, manto y corteza como la Tierra, pero quedó a medio camino de ser planeta.',
  L: [
    { r: .42, n: 'Núcleo de hierro', st: 's', c: C.feS, comp: 'Hierro y níquel', T: '≈300 K', rho: '≈7,4 g/cm³', why: 'Unos 110 km de radio: el hierro se hundió cuando el aluminio-26 radiactivo fundió el asteroide joven.' },
    { r: .9, n: 'Manto', st: 's', c: '#7d7a3e', comp: 'Olivino y piroxeno (diogenitas)', T: '≈200 a 300 K', rho: '≈3,2 g/cm³', why: 'El gran impacto que formó la cuenca Rheasilvia casi lo dejó expuesto en el polo sur.' },
    { r: 1, n: 'Corteza basáltica', st: 's', c: C.basalt, comp: 'Basalto (eucritas)', T: '≈85 a 270 K', rho: '≈2,9 g/cm³', why: 'Lava que salió del interior fundido hace 4500 millones de años.' },
  ], src: ['Russell et al. 2012, Science', 'Ermakov et al. 2014'] });

add({ id: 'psique', n: 'Psique', g: 'Planetas enanos y asteroides', R: 111, rho: 3.8, surf: 'metal', look: [.55, .55, .55], axes: [1.2, 1, .8],
  how: 'Desde la Tierra: radar y espectros dicen que la superficie es metálica, pero su densidad (3,4 a 4,1 g/cm³) es la mitad de la del hierro. La sonda Psyche llega en 2029.',
  key: 'Se pensaba que era el núcleo desnudo de un protoplaneta. La densidad dice que es una mezcla: de 30 a 60 % de metal en volumen.',
  L: [
    { r: .95, n: 'Mezcla de metal y roca', st: 's', c: '#8a8780', u: true, comp: 'Hierro-níquel y silicato pobre en hierro', T: '≈150 K', rho: '≈3,4 a 4,1 g/cm³', why: 'Hipótesis principal. Otra: un núcleo metálico muy poroso; otra: roca con metal que subió por "ferrovolcanismo".' },
    { r: 1, n: 'Regolito metálico', st: 's', c: C.metal, comp: 'Polvo y fragmentos ricos en metal', T: '≈150 K', rho: '≈4 g/cm³', why: 'Lo que vemos con radar es muy reflectante, como el metal.' },
  ], src: ['Elkins-Tanton et al. 2020, JGR Planets'] });

// ─── Pequeños ───────────────────────────────────────────────────────────────
add({ id: 'cometa', n: 'Núcleo de cometa (67P)', g: 'Cuerpos pequeños', R: 2.0, rho: 0.53, surf: 'comet', look: [.25, .23, .22], axes: [1.2, .9, .8], bumpy: .25,
  how: 'Rosetta orbitó el cometa 67P/Churiumov-Guerasimenko y su radar CONSERT lo atravesó entre la sonda y el módulo Philae.',
  key: 'Densidad 0,53: flotaría en el agua. Tres cuartas partes de su volumen es vacío.',
  L: [
    { r: .97, n: 'Interior poroso', st: 'm', c: C.porous, comp: 'Polvo y hielo mezclados, 70-75 % vacío', T: '≈30 a 100 K', rho: '≈0,5 g/cm³', why: 'Pequeños granos se juntaron suavemente al formarse y la gravedad es tan débil que nunca los compactó. El radar no vio grandes huecos: la porosidad es fina y uniforme.' },
    { r: 1, n: 'Manto de polvo', st: 's', c: C.dust, comp: 'Polvo oscuro con orgánicos', T: '≈200 a 350 K de día', rho: '≈1 g/cm³', why: 'Cuando el hielo de la superficie se evapora deja atrás el polvo: una costra negra como el carbón.' },
  ], src: ['Kofman et al. 2015, Science', 'Pätzold et al. 2016, Nature'] });

add({ id: 'bennu', n: 'Asteroide montón de escombros (Bennu)', g: 'Cuerpos pequeños', R: 0.245, rho: 1.19, surf: 'rubble', look: [.3, .29, .28], axes: [1.05, 1.05, .9], bumpy: .15,
  how: 'OSIRIS-REx midió su gravedad siguiendo la sonda y las piedritas que Bennu lanza al espacio. Al tomar la muestra, el brazo se hundió como en una pileta de pelotas.',
  key: 'No es una roca: son escombros de un choque antiguo que se volvieron a juntar por su propia gravedad, con mucho espacio vacío entre ellos.',
  L: [
    { r: .4, n: 'Centro menos denso', st: 'm', c: '#4a4540', u: true, comp: 'Escombros más sueltos', T: '≈250 K', rho: '<1,2 g/cm³', why: 'La gravedad medida pide menos masa en el centro: rastro de cuando Bennu giraba más rápido y tendía a desarmarse por dentro.' },
    { r: .95, n: 'Escombros', st: 'm', c: C.porous, comp: 'Rocas de todos los tamaños', T: '≈250 a 350 K', rho: '≈1,2 a 1,35 g/cm³', why: 'Bloques de hasta ~145 m. Las propias rocas también son porosas.' },
    { r: 1, n: 'Superficie suelta', st: 'm', c: '#2b2826', comp: 'Rocas y grava sin cohesión', T: '≈200 a 390 K', rho: '≈1 g/cm³', why: 'Con una gravedad cien mil veces menor que la terrestre, casi nada mantiene unido el material.' },
  ], src: ['Scheeres et al. 2020, Science Advances', 'Tricarico et al. 2021, Icarus'] });

add({ id: 'lunitas', n: 'Lunas pequeñas e irregulares', g: 'Cuerpos pequeños', R: 11, rho: 1.86, surf: 'rubble', look: [.4, .36, .32], axes: [1.2, .95, .8], bumpy: .3, group: true,
  how: 'De la mayoría solo se conoce tamaño y, a veces, densidad (por cómo perturban naves o anillos). El ejemplo que se ve es Fobos (Marte), de 22 km de largo.',
  key: 'Por debajo de unos 200 a 400 km de radio, la gravedad no alcanza para vencer la rigidez del material: no se redondean y nunca se fundieron, así que no se separaron en capas.',
  L: [
    { r: .95, n: 'Roca fracturada y porosa', st: 'm', c: C.porous, comp: 'Roca carbonácea fracturada', T: '≈230 K (Fobos)', rho: '≈1,9 g/cm³', why: 'Fobos tiene densidad 1,86 aunque sus rocas serían de 2,5 a 3: hay un 25 a 35 % de vacío. Lo mismo vale para Deimos, Amaltea (densidad ≈0,85), Hiperión (≈0,54, una esponja) y la mayoría de las 300 lunitas del sistema solar.' },
    { r: 1, n: 'Regolito', st: 'm', c: '#2f2b28', comp: 'Polvo y bloques', T: '≈230 K', rho: '≈1,5 g/cm³', why: 'Metros de polvo generado por impactos.' },
  ], src: ['Pätzold et al. 2014, Icarus', 'Thomas et al. 2007, Nature (Hiperión)'] });

// ─── Estrellas muertas y otras estrellas ────────────────────────────────────
add({ id: 'enana_roja', atm: [1,.4,.15,.1], n: 'Enana roja', g: 'Otras estrellas', R: 210000, rho: 15, surf: 'star', look: [1, .35, .15], typ: '0,3 masas solares',
  how: 'Modelos de estructura estelar contrastados con estrellas en binarias (masa y radio medidos) y con su luz.',
  key: 'Por debajo de unas 0,35 masas solares la estrella es convectiva entera: mezcla todo su hidrógeno y puede vivir billones de años.',
  L: [
    { r: .3, n: 'Núcleo (fusión lenta)', st: 'p', c: '#ffd080', comp: 'Plasma de hidrógeno y helio', T: '≈7 a 9 millones K', rho: '≈50 a 100 g/cm³', why: 'Fusiona hidrógeno muy despacio. El helio producido no se queda acá: la convección lo reparte.' },
    { r: 1, n: 'Envoltura convectiva', st: 'p', c: '#ff6a2a', comp: 'Plasma opaco', T: 'hasta ≈3300 K en la superficie', rho: 'decreciente', why: 'El plasma frío es tan opaco que la luz no puede llevar la energía: toda la estrella hierve. Por eso tiene manchas y fulguraciones violentas.' },
  ], src: ['Chabrier & Baraffe 1997, A&A'] });

add({ id: 'gigante_roja', atm: [1,.5,.2,.12], n: 'Gigante roja', g: 'Otras estrellas', R: 70e6, rho: 1e-6, surf: 'star', look: [1, .45, .2], typ: '1 masa solar, ≈100 radios solares', visible: true,
  how: 'Asterosismología (Kepler, TESS): las oscilaciones mixtas revelan el núcleo denso y si ya quema helio.',
  key: 'Lo que será el Sol: un núcleo de apenas unas veces el tamaño de la Tierra, con hasta medio Sol de masa,, dentro de una envoltura que llegaría a la órbita de la Tierra.',
  L: [
    { r: .0003, n: 'Núcleo de helio degenerado', st: 'd', c: '#f4f6ff', comp: 'Helio; electrones degenerados', T: '≈100 millones K al encender helio', rho: '≈10⁵ a 10⁶ g/cm³', why: 'Sin fusión que lo sostenga, se contrae hasta que lo frena la presión de los electrones (el mismo efecto cuántico de las enanas blancas). Al llegar a 100 millones K enciende el helio de golpe: el "flash de helio".' },
    { r: .0006, n: 'Capa que quema hidrógeno', st: 'p', c: '#fff0a0', comp: 'Plasma en fusión', T: '≈30 millones K', rho: '≈10 a 100 g/cm³', why: 'La fusión siguió alrededor del núcleo, y es más intensa que antes: la estrella brilla cientos de veces más que el Sol.' },
    { r: .01, n: 'Zona radiativa', st: 'p', c: '#ffc070', comp: 'Plasma', T: 'millones K', rho: 'muy variable', why: 'Una capa fina donde la energía viaja como luz.' },
    { r: 1, n: 'Envoltura convectiva', st: 'p', c: '#ff7a3a', comp: 'Plasma tenue, casi vacío', T: '≈4000 K en la superficie', rho: '≈10⁻⁸ g/cm³', why: 'Ese exceso de energía infla la envoltura a cientos de veces el radio del Sol. Es tan tenue que es casi un vacío de laboratorio.' },
  ], src: ['Bedding et al. 2011, Nature (Kepler)'] });

add({ id: 'supergigante', atm: [1,.55,.25,.12], n: 'Supergigante antes de explotar', g: 'Otras estrellas', R: 560e6, rho: 1e-8, surf: 'star', look: [1, .5, .25], typ: '≈20 masas solares, ≈800 radios solares', visible: true,
  how: 'Modelos de evolución estelar; las señales de neutrinos de la supernova 1987A y estrellas como Betelgeuse los ponen a prueba.',
  key: 'Estructura de "cebolla": cada capa más adentro fusiona elementos más pesados, cada vez más rápido. El silicio se consume en un solo día.',
  L: [
    { r: .000003, n: 'Núcleo de hierro', st: 'd', c: '#d8dde6', comp: 'Hierro y níquel; electrones degenerados', T: '≈5 a 10 mil millones K', rho: '≈10⁹ g/cm³', why: 'Fusionar hierro no libera energía: lo consume. Cuando pasa de ≈1,4 masas solares colapsa en menos de un segundo y nace una estrella de neutrones o un agujero negro.' },
    { r: .000008, n: 'Capa de silicio', st: 'p', c: '#b7a8ff', comp: 'Silicio y azufre', T: '≈3 mil millones K', rho: '≈10⁷ g/cm³', why: 'Produce el hierro del núcleo.' },
    { r: .00002, n: 'Capa de oxígeno', st: 'p', c: '#7fd0ff', comp: 'Oxígeno', T: '≈2 mil millones K', rho: '≈10⁶ g/cm³', why: 'Dura meses.' },
    { r: .00004, n: 'Capa de neón', st: 'p', c: '#a0ffb0', comp: 'Neón y magnesio', T: '≈1,5 mil millones K', rho: '≈10⁶ g/cm³', why: 'Dura un año aproximadamente.' },
    { r: .0001, n: 'Capa de carbono', st: 'p', c: '#ffe080', comp: 'Carbono', T: '≈800 millones K', rho: '≈10⁵ g/cm³', why: 'Dura siglos.' },
    { r: .001, n: 'Capa de helio', st: 'p', c: '#ffc070', comp: 'Helio', T: '≈200 millones K', rho: '≈10³ g/cm³', why: 'Dura cientos de miles de años.' },
    { r: 1, n: 'Envoltura de hidrógeno', st: 'p', c: '#ff7030', comp: 'Hidrógeno convectivo, muy tenue', T: '≈3500 K en la superficie', rho: '≈10⁻⁹ g/cm³', why: 'La envoltura es enorme: si estuviera en el lugar del Sol llegaría más allá de Marte.' },
  ], src: ['Woosley, Heger & Weaver 2002, Rev. Mod. Phys.'] });

add({ id: 'enana_blanca', atm: [.8,.88,1,.06], n: 'Enana blanca', g: 'Estrellas muertas', R: 7000, rho: 1e6, surf: 'wd', look: [.85, .9, 1], typ: '0,6 masas solares, tamaño de la Tierra', visible: true,
  how: 'Las enanas blancas pulsantes vibran y la asterosismología mide sus capas. Gaia mostró una acumulación en el diagrama color-brillo: la energía que liberan al cristalizarse.',
  key: 'Media masa solar en el tamaño de la Tierra: una cucharadita pesaría toneladas. No fusiona nada: solo se enfría durante miles de millones de años.',
  L: [
    { r: .98, n: 'Núcleo de carbono y oxígeno', st: 'd', c: C.co, comp: 'Carbono y oxígeno; electrones degenerados', T: '≈10 millones K (se enfría)', rho: '≈10⁶ g/cm³', why: 'Lo sostiene la presión de degeneración: los electrones no pueden ocupar el mismo estado cuántico y se resisten a apretarse más. Al enfriarse se cristaliza desde el centro: un "diamante" de carbono y oxígeno.' },
    { r: .995, n: 'Capa de helio', st: 'p', c: C.he, comp: 'Helio', T: 'millones K', rho: '≈10³ a 10⁵ g/cm³', why: 'Alrededor del 1 % de la masa. La gravedad enorme separa los elementos: los pesados se hunden, los livianos flotan.' },
    { r: 1, n: 'Capa de hidrógeno', st: 'p', c: C.h, comp: 'Hidrógeno', T: '≈5000 a 100 000 K en la superficie', rho: 'muy bajo', why: 'Una piel de apenas el 0,01 % de la masa, que es todo lo que se ve en el espectro.' },
  ], src: ['Tremblay et al. 2019, Nature (Gaia)', 'Althaus et al. 2010, A&A Rev.'] });

add({ id: 'estrella_neutrones', atm: [.6,.75,1,.08], n: 'Estrella de neutrones', g: 'Estrellas muertas', R: 12, rho: 5e14, surf: 'ns', look: [.7, .8, 1], typ: '1,4 masas solares, ≈12 km', visible: true,
  how: 'NICER mide cómo la gravedad dobla la luz de las manchas calientes de púlsares: eso da masa y radio (≈12 km para 1,4 masas solares). Las ondas gravitacionales de la fusión GW170817 midieron cuánto se deforman.',
  key: 'Más masa que el Sol en una esfera del tamaño de una ciudad. Lo que hay en el centro es una de las grandes preguntas abiertas de la física.',
  L: [
    { r: .45, n: 'Núcleo interno', st: 'd', c: C.nCore, u: true, comp: '¿Hiperones? ¿Quarks libres?', T: '≈10⁹ K', rho: '>5 × 10¹⁴ g/cm³ (2 a 8 veces un núcleo atómico)', why: 'Densidades que no se alcanzan en ningún laboratorio. Podrían aparecer partículas exóticas o materia de quarks.' },
    { r: .905, n: 'Núcleo externo', st: 'd', c: C.nIn, comp: 'Neutrones superfluidos, protones superconductores, electrones y muones', T: '≈10⁸ a 10⁹ K', rho: '2 × 10¹⁴ a 5 × 10¹⁴ g/cm³', why: 'La gravedad aplastó electrones contra protones y los convirtió en neutrones. Los neutrones fluyen sin fricción: los saltos repentinos de giro de los púlsares serían este superfluido liberando giro.' },
    { r: .917, n: 'Pasta nuclear', st: 'd', c: C.pasta, comp: 'Núcleos deformados en "ñoquis, espaguetis y lasañas"', T: '≈10⁸ K', rho: '≈10¹⁴ g/cm³', why: 'La atracción nuclear y la repulsión eléctrica compiten y los núcleos se estiran en tubos y láminas. Sería el material más resistente del universo.' },
    { r: .975, n: 'Corteza interna', st: 'd', c: '#c7cfe6', comp: 'Red de núcleos bañada en neutrones libres', T: '≈10⁸ K', rho: '4 × 10¹¹ a 10¹⁴ g/cm³', why: 'Pasada cierta densidad los neutrones "gotean" fuera de los núcleos y forman un mar alrededor.' },
    { r: 1, n: 'Corteza externa', st: 's', c: C.crustN, comp: 'Cristal de núcleos de hierro y más pesados + electrones', T: '≈10⁶ K en la superficie', rho: '10⁴ a 4 × 10¹¹ g/cm³', why: 'Un sólido cristalino unos centenares de metros de espesor. Encima, una atmósfera de centímetros donde se forma la luz que vemos.' },
  ], src: ['Riley et al. 2019 y Miller et al. 2019, ApJL (NICER)', 'Chamel & Haensel 2008, Living Rev.'] });

// ─── Exoplanetas tipo ───────────────────────────────────────────────────────
add({ id: 'supertierra', n: 'Supertierra', g: 'Exoplanetas tipo', R: 9600, rho: 7.6, surf: 'rock2', look: [.55, .45, .38], typ: '≈5 masas terrestres, 1,5 radios terrestres',
  how: 'Se miden masa (por el bamboleo de la estrella) y radio (por el tránsito). El interior sale de comparar con mezclas de hierro y roca a esas presiones, medidas en laboratorio con láseres.',
  key: 'La presión central llega a decenas de millones de atmósferas: la roca adopta formas que en la Tierra casi no existen.',
  L: [
    { r: .55, n: 'Núcleo de hierro', st: 'l', c: C.feL, u: true, comp: 'Hierro y níquel', T: '≈7000 a 10 000 K', rho: '≈15 a 20 g/cm³', why: 'Si la composición es como la terrestre, un tercio de la masa.' },
    { r: .985, n: 'Manto', st: 's', c: C.mantD, comp: 'Bridgmanita y posperovskita', T: '≈2000 a 7000 K', rho: '5 a 9 g/cm³', why: 'Más presión → minerales más compactos. Se discute si eso favorece o frena la tectónica de placas.' },
    { r: 1, n: 'Corteza', st: 's', c: C.crust, comp: 'Roca', T: 'depende de la estrella', rho: '≈3 g/cm³', why: 'Con gravedad 2 veces la terrestre, las montañas serían más bajas.' },
  ], src: ['Valencia et al. 2006, Icarus', 'Zeng et al. 2019, PNAS'] });

add({ id: 'jupiter_caliente', atm: [1,.5,.25,.06], n: 'Júpiter caliente', g: 'Exoplanetas tipo', R: 95000, rho: 0.5, surf: 'hotj', look: [.6, .2, .1], typ: '≈1 masa de Júpiter a 0,05 UA de su estrella', visible: true,
  how: 'Tránsitos, velocidad radial y espectros de su atmósfera (JWST). El radio inflado es medible y es el gran misterio.',
  key: 'Muchos son más grandes de lo que deberían: algo deposita calor en su interior (corrientes eléctricas en la atmósfera ionizada, mareas). Por fuera tiene un lado de día de más de 1500 K.',
  L: [
    { r: .1, n: 'Núcleo de elementos pesados', st: 'm', c: '#7a6a58', u: true, comp: 'Roca y hielos, quizá disueltos', T: '>20 000 K', rho: '?', why: 'Su tamaño es desconocido; se infiere de la densidad media.' },
    { r: .75, n: 'Hidrógeno metálico', st: 'l', c: C.hMet, comp: 'Hidrógeno conductor', T: '≈10 000 K', rho: '≈1 g/cm³', why: 'Como en Júpiter, pero más caliente e inflado.' },
    { r: .93, n: 'Envoltura convectiva', st: 'g', c: '#c08060', comp: 'Hidrógeno y helio', T: 'miles de K', rho: '≈0,1 g/cm³', why: 'El calor interno sale por convección.' },
    { r: 1, n: 'Capa radiativa irradiada', st: 'g', c: '#ff7040', comp: 'Hidrógeno, helio, vapor de agua, metales', T: '≈1000 a 2500 K', rho: 'muy bajo', why: 'La luz de la estrella calienta tanto la parte de arriba que la convección se frena: una capa radiativa gruesa que atrapa el calor del interior.' },
  ], src: ['Fortney & Nettelmann 2010; Thorngren & Fortney 2018'] });

add({ id: 'mundo_oceano', atm: [.5,.7,1,.06], n: 'Mundo océano', g: 'Exoplanetas tipo', R: 9500, rho: 4, surf: 'ocean', look: [.15, .35, .7], typ: '≈4 masas terrestres, 50 % agua',
  how: 'Planetas con densidad entre la roca y el gas, como los de TRAPPIST-1 o Kepler-138d, podrían ser así. Los modelos usan el diagrama de fases del agua medido en laboratorio.',
  key: 'Un océano de cientos de km sin costas, apoyado en un fondo de hielo caliente: el hielo VII, que solo existe a altísima presión.',
  L: [
    { r: .55, n: 'Núcleo de roca y hierro', st: 's', c: C.mant, comp: 'Silicatos y hierro', T: '≈3000 a 5000 K', rho: '≈8 g/cm³', why: 'La mitad de la masa.' },
    { r: .9, n: 'Hielo VII', st: 's', c: C.iceHP, comp: 'Hielo de alta presión', T: '≈500 a 1000 K', rho: '≈1,6 g/cm³', why: 'Hielo sólido aunque está caliente, por la presión. Aisla al océano de la roca, lo que limitaría la química útil para la vida.' },
    { r: .985, n: 'Océano profundo', st: 'l', c: C.water, comp: 'Agua', T: '≈300 a 500 K', rho: '≈1,1 g/cm³', why: 'Cientos de km de profundidad.' },
    { r: 1, n: 'Atmósfera de vapor', st: 'g', c: '#bcd6ec', comp: 'Vapor de agua y gases', T: 'depende de la estrella', rho: 'baja', why: 'Si está cerca de su estrella puede ser una atmósfera de vapor caliente en vez de un océano.' },
  ], src: ['Sotin et al. 2007, Icarus', 'Piaulet et al. 2023, Nature Astronomy'] });

// ─── Agujero negro ──────────────────────────────────────────────────────────
add({ id: 'agujero', n: 'Interior de un agujero negro (Kerr)', g: 'Agujero negro', R: 0, surf: 'bh', bh: true,
  how: 'Es una solución exacta de las ecuaciones de Einstein (Kerr, 1963). Desde afuera se comprueba: la sombra de M87* y Sgr A*, y las ondas gravitacionales de fusiones. Del interior no puede salir ninguna señal: lo de adentro es teoría pura.',
  key: 'Un agujero con giro tiene dos horizontes, una ergosfera afuera donde nada puede quedarse quieto, y una singularidad en forma de anillo, no un punto.',
  L: [], src: ['Kerr 1963, PRL', 'Visser 2007, "The Kerr spacetime: a brief introduction"'] });

root.ANATOMY = B;
})(typeof window !== 'undefined' ? window : globalThis);
