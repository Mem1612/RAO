// Sección "Acerca de": cómo funciona y qué explica cada parte de RAO, desde lo básico, con ecuaciones y fuentes.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
// ecuación en bloque y en línea: TeX para KaTeX y texto simple de respaldo
const E = (tex, txt) => `<div class="eq" data-tex="${tex.replace(/"/g, '&quot;')}">${txt}</div>`;
const m = (tex, txt) => `<span class="im" data-tex="${tex.replace(/"/g, '&quot;')}">${txt}</span>`;
const L = (url, t) => `<a href="${url}" target="_blank" rel="noopener">${t}</a>`;
const box = (t, h) => `<div class="abox"><b>${t}</b>${h}</div>`;

const S = [];
S.push({ id: 'inicio', t: 'Cómo leer esto', h: `
<p>RAO (<i>Research and Observe</i>) es un laboratorio de física para mirar y tocar: cada imagen sale de ecuaciones de la física, resueltas en tu dispositivo mientras lo usás. Este apartado explica <b>qué muestra cada sección</b>, <b>cómo está calculada</b> y <b>por qué las cosas son así</b>, empezando desde cero.</p>
<p>Está ordenado de lo básico a lo específico:</p>
<ol><li><b>Diccionario de álgebra y notación</b>: los símbolos y herramientas matemáticas que aparecen después.</li>
<li><b>Física de base</b>: gravedad, relatividad, luz y calor.</li>
<li><b>Una parte por sección</b> del simulador: qué ves, cómo funciona por dentro y sus ecuaciones.</li>
<li><b>Cómo está hecho el programa</b> y cómo se verifica.</li>
<li><b>Fuentes</b> con enlaces y lecturas gratuitas y legales para seguir.</li></ol>
${box('Una advertencia honesta', '<p>Hay tres tipos de cosas acá. <b>Exactas</b>: la luz alrededor del agujero negro sigue la ecuación de Einstein sin atajos. <b>Medidas</b>: los interiores de la Tierra, la Luna o Marte vienen de datos de sismómetros y sondas. <b>Modelos o ilustraciones</b>: el gas del laboratorio de marea, los colores de las texturas o el interior de las lunas de Urano. Cada sección dice cuál es cuál.</p>')}` });

S.push({ id: 'algebra', t: 'Diccionario de álgebra y notación', h: `
<h3>Variables, constantes y unidades</h3>
<p>Una <b>variable</b> es una letra que representa un número que puede cambiar (${m('r', 'r')}: una distancia, ${m('t', 't')}: un tiempo). Una <b>constante</b> no cambia: ${m('c', 'c')} es la velocidad de la luz (299 792 458 m/s), ${m('G', 'G')} es la constante de gravitación (6,674 × 10⁻¹¹ N·m²/kg²). ${m('M_\\odot', 'M☉')} es la masa del Sol (1,989 × 10³⁰ kg).</p>
<h3>Notación científica</h3>
<p>${m('3\\times10^{8}', '3 × 10⁸')} es 3 seguido de 8 ceros. ${m('10^{-3}', '10⁻³')} es 1/1000. Sirve para números enormes o diminutos: la densidad de una estrella de neutrones, ${m('5\\times10^{14}', '5 × 10¹⁴')} g/cm³.</p>
<h3>Potencias y raíces</h3>
<p>${m('x^2 = x\\cdot x', 'x² = x·x')}. ${m('\\sqrt{x}', '√x')} es el número que al cuadrado da x. Un exponente fraccionario es una raíz: ${m('x^{1/3}', 'x^(1/3)')} es la raíz cúbica, ${m('x^{3/2} = x\\sqrt{x}', 'x^(3/2) = x·√x')}. Aparecen en la ley de Kepler: el período de una órbita crece como ${m('r^{3/2}', 'r^(3/2)')}.</p>
<h3>Exponencial y logaritmo</h3>
<p>${m('e^{x}', 'eˣ')} (con e ≈ 2,718) crece o decrece "a ritmo proporcional a sí mismo": la luz de alguien que cae a un agujero negro se apaga como ${m('e^{-\\kappa t}', 'e^(−κt)')}. El logaritmo es la operación inversa: ${m('\\log_{10} 1000 = 3', 'log₁₀ 1000 = 3')}. Muchos deslizadores de RAO son <b>logarítmicos</b>: cada tramo igual multiplica el valor por lo mismo, porque las masas de agujeros negros van de 10 a 10¹⁰ soles.</p>
<h3>Funciones y trigonometría</h3>
<p>Una función asigna a cada entrada una salida: ${m('f(r)', 'f(r)')}. ${m('\\sin', 'sen')} y ${m('\\cos', 'cos')} dan las coordenadas de un punto en un círculo de radio 1 según el ángulo. Los ángulos se miden en <b>radianes</b>: una vuelta completa son ${m('2\\pi', '2π')} ≈ 6,283.</p>
<h3>Vectores y producto punto</h3>
<p>Un <b>vector</b> es una flecha con dirección y tamaño, escrito como lista de componentes: ${m('\\vec v = (v_x, v_y, v_z)', 'v = (vx, vy, vz)')}. Su largo es ${m('|\\vec v| = \\sqrt{v_x^2+v_y^2+v_z^2}', '|v| = √(vx² + vy² + vz²)')}. El <b>producto punto</b> ${m('\\vec a\\cdot\\vec b = a_xb_x + a_yb_y + a_zb_z', 'a·b = ax·bx + ay·by + az·bz')} mide cuánto apuntan en la misma dirección.</p>
<h3>Matrices</h3>
<p>Una tabla de números que transforma vectores: rotar la cámara es multiplicar cada dirección por una matriz de rotación.</p>
<h3>Derivada: el ritmo de cambio</h3>
<p>${m('\\frac{dx}{dt}', 'dx/dt')} es cuánto cambia x por cada pedacito de t: la velocidad es la derivada de la posición. Una <b>ecuación diferencial</b> da ese ritmo en vez del resultado: "la aceleración es tal fuerza dividida por la masa". Resolverla es reconstruir el camino paso a paso.</p>
<h3>Integral: la suma de pedacitos</h3>
<p>${m('\\int_a^b f(r)\\,dr', '∫ f(r) dr')} suma ${m('f', 'f')} por cada pedacito ${m('dr', 'dr')} entre a y b. Ejemplo: la distancia real dentro del espacio curvo es la integral del largo de cada tramo.</p>
<h3>Integración numérica (Runge-Kutta 4)</h3>
<p>La computadora no resuelve las ecuaciones "de un saque": avanza en pasos chicos ${m('h', 'h')}. El método de Runge-Kutta de orden 4 (RK4) prueba la pendiente cuatro veces dentro de cada paso y las promedia:</p>
${E('k_1=f(y),\\;k_2=f\\!\\left(y+\\tfrac h2k_1\\right),\\;k_3=f\\!\\left(y+\\tfrac h2k_2\\right),\\;k_4=f(y+hk_3),\\quad y_{n+1}=y_n+\\tfrac h6(k_1+2k_2+2k_3+k_4)', 'k1 = f(y); k2 = f(y + h/2·k1); k3 = f(y + h/2·k2); k4 = f(y + h·k3); y(siguiente) = y + h/6·(k1 + 2k2 + 2k3 + k4)')}
<p>El error baja como ${m('h^4', 'h⁴')}: con pasos la mitad de chicos, el error es 16 veces menor. RAO además achica el paso cerca del agujero negro (paso adaptativo).</p>
<h3>Índices y la convención de Einstein</h3>
<p>En relatividad las coordenadas se numeran: ${m('x^0=t,\\;x^1=x,\\;x^2=y,\\;x^3=z', 'x⁰ = t, x¹ = x, x² = y, x³ = z')}. Un índice repetido arriba y abajo significa "sumar sobre los cuatro valores": ${m('g_{\\mu\\nu}dx^{\\mu}dx^{\\nu}', 'g_μν dx^μ dx^ν')} son 16 términos sumados. Los índices de arriba y de abajo se convierten usando la métrica.</p>
<h3>Unidades geométricas (G = c = 1)</h3>
<p>En relatividad se elige medir distancias y tiempos con la misma regla, usando la masa del agujero como unidad. <b>1 M</b> de distancia es ${m('GM/c^2', 'GM/c²')} = 1,477 km por cada masa solar; <b>1 M</b> de tiempo es ${m('GM/c^3', 'GM/c³')} = 4,93 microsegundos por masa solar. Así un agujero de cualquier masa tiene "la misma forma", y basta escalar.</p>
<h3>Temperatura y cuerpo negro</h3>
<p>Se mide en <b>kelvin</b> (K): 0 K es el cero absoluto, 273 K es el agua congelándose. Todo cuerpo caliente brilla con un color que depende solo de su temperatura (radiación de cuerpo negro): rojo a 3000 K, blanco a 6000 K, azul a más de 10 000 K.</p>` });

S.push({ id: 'base', t: 'Física de base', h: `
<h3>Gravedad de Newton</h3>
${E('F=\\frac{G\\,M\\,m}{r^2}', 'F = G·M·m / r²')}
<p>La fuerza entre dos masas cae con el cuadrado de la distancia. De ahí sale la velocidad de una órbita circular, ${m('v=\\sqrt{GM/r}', 'v = √(GM/r)')}, y la de escape, ${m('v_{esc}=\\sqrt{2GM/r}', 'v_esc = √(2GM/r)')}. Si esa velocidad de escape llega a ${m('c', 'c')}, ni la luz sale: eso pasa en el <b>radio de Schwarzschild</b>, ${m('r_s=2GM/c^2', 'r_s = 2GM/c²')}.</p>
<h3>Relatividad especial</h3>
<p>Nada viaja más rápido que la luz, y el tiempo de algo que se mueve corre más lento: ${m('\\gamma = 1/\\sqrt{1-v^2/c^2}', 'γ = 1/√(1 − v²/c²)')} veces más lento.</p>
<h3>Relatividad general: la gravedad es geometría</h3>
<p>Einstein (1915) mostró que la masa curva el espacio-tiempo y que los cuerpos libres siguen los caminos "más rectos posibles" (<b>geodésicas</b>) en esa geometría curva. La geometría se describe con la <b>métrica</b>, que dice cuánto mide un pedacito de camino:</p>
${E('ds^2 = g_{\\mu\\nu}\\,dx^{\\mu}dx^{\\nu}', 'ds² = g_μν dx^μ dx^ν')}
<p>En el espacio vacío y plano, ${m('ds^2=-c^2dt^2+dx^2+dy^2+dz^2', 'ds² = −c²dt² + dx² + dy² + dz²')}. Alrededor de una masa sin giro (Schwarzschild, 1916):</p>
${E('ds^2 = -\\Big(1-\\frac{2M}{r}\\Big)dt^2 + \\frac{dr^2}{1-2M/r} + r^2\\,(d\\theta^2+\\sin^2\\theta\\,d\\phi^2)', 'ds² = −(1 − 2M/r) dt² + dr²/(1 − 2M/r) + r² (dθ² + sen²θ dφ²)')}
<p>El factor ${m('1-2M/r', '(1 − 2M/r)')} frente a ${m('dt^2', 'dt²')} es la dilatación gravitacional del tiempo: un reloj cerca de la masa marcha más lento. En ${m('r=2M', 'r = 2M')} se anula: es el horizonte.</p>
<h3>Cómo se mueve la luz y la materia</h3>
<p>RAO usa la forma <b>hamiltoniana</b>: cada rayo o partícula tiene posición ${m('x^{\\mu}', 'x^μ')} y momento ${m('p_{\\mu}', 'p_μ')}, y avanza según</p>
${E('H=\\tfrac12 g^{\\mu\\nu}p_{\\mu}p_{\\nu},\\qquad \\frac{dx^{\\mu}}{d\\lambda}=\\frac{\\partial H}{\\partial p_{\\mu}},\\qquad \\frac{dp_{\\mu}}{d\\lambda}=-\\frac{\\partial H}{\\partial x^{\\mu}}', 'H = ½ g^μν p_μ p_ν;  dx^μ/dλ = ∂H/∂p_μ;  dp_μ/dλ = −∂H/∂x^μ')}
<p>Para la luz ${m('H=0', 'H = 0')}; para una partícula con masa ${m('H=-\\tfrac12', 'H = −½')}. Si la métrica no depende del tiempo, ${m('p_t', 'p_t')} no cambia: es la <b>energía</b> (−E). Si no depende del ángulo alrededor del eje, ${m('p_\\phi', 'p_φ')} es el <b>momento angular</b> L.</p>
<h3>Luz y calor</h3>
<p>Ley de Planck: la intensidad de un cuerpo negro a temperatura T y frecuencia ν es</p>
${E('B_\\nu(T)=\\frac{2h\\nu^3}{c^2}\\,\\frac{1}{e^{h\\nu/kT}-1}', 'B_ν(T) = (2hν³/c²) · 1/(e^(hν/kT) − 1)')}
<p>La potencia total por superficie es ${m('\\sigma T^4', 'σT⁴')} (Stefan-Boltzmann), y el pico de color está en ${m('\\lambda_{max}=2898\\,\\mu\\text{m·K}/T', 'λ_max = 2898 µm·K / T')} (Wien).</p>
<h3>Corrimientos de color</h3>
<p>La luz cambia de frecuencia por dos razones: el movimiento de la fuente (Doppler) y trepar un pozo de gravedad (corrimiento gravitacional). Ambas se juntan en un único número, el <b>factor g</b>:</p>
${E('g=\\frac{\\nu_{obs}}{\\nu_{em}}=\\frac{(p_\\mu u^\\mu)_{obs}}{(p_\\mu u^\\mu)_{em}}', 'g = ν_obs/ν_em = (p·u)_obs / (p·u)_em')}
<p>donde ${m('u^\\mu', 'u^μ')} es la "velocidad en el espacio-tiempo" de quien emite y de quien mira. Un cuerpo negro de temperatura T visto con corrimiento g se ve como un cuerpo negro de temperatura ${m('gT', 'g·T')}, y su brillo se multiplica por ${m('g^4', 'g⁴')} (o ${m('g^3', 'g³')} por unidad de frecuencia).</p>` });

S.push({ id: 'bh', t: 'Agujero negro', h: `
<h3>Qué ves</h3>
<p>Un agujero negro con giro, el disco de gas que lo rodea y el cielo estrellado de fondo deformado por la gravedad. Podés orbitarlo, volar libremente o caer hasta cruzar el horizonte. El panel muestra tus números en vivo: tu distancia, cuánto más lento corre tu reloj, la marea sobre tu cuerpo.</p>
<h3>Cómo funciona por dentro</h3>
<p>Para cada píxel de la pantalla se lanza un rayo de luz <b>hacia atrás</b> desde tu ojo y se sigue su camino curvo resolviendo las ecuaciones de Hamilton con RK4. El rayo termina de tres formas: cae al horizonte (negro), toca el disco (se calcula su color) o se escapa al cielo (se busca qué estrella hay en esa dirección). Esto corre en la placa de video del dispositivo, un programa pequeño (<i>shader</i>) por píxel.</p>
<h3>La métrica de Kerr</h3>
<p>Un agujero real gira. Roy Kerr encontró en 1963 la solución exacta. Con el parámetro de giro ${m('a=J/(Mc)', 'a = J/(Mc)')} entre 0 y M, RAO la escribe en coordenadas cartesianas de Kerr-Schild, que no tienen problemas en el horizonte:</p>
${E('g_{\\mu\\nu}=\\eta_{\\mu\\nu}+f\\,l_\\mu l_\\nu,\\qquad f=\\frac{2Mr^3}{r^4+a^2z^2},\\qquad l_\\mu=\\Big(1,\\frac{rx+ay}{r^2+a^2},\\frac{ry-ax}{r^2+a^2},\\frac{z}{r}\\Big)', 'g_μν = η_μν + f·l_μ·l_ν;  f = 2Mr³/(r⁴ + a²z²);  l = (1, (rx + ay)/(r² + a²), (ry − ax)/(r² + a²), z/r)')}
<p>donde r no es la distancia común sino la solución de ${m('r^4-(x^2+y^2+z^2-a^2)r^2-a^2z^2=0', 'r⁴ − (x² + y² + z² − a²)r² − a²z² = 0')}.</p>
<h3>Los radios importantes</h3>
${E('r_\\pm = M\\pm\\sqrt{M^2-a^2}', 'r± = M ± √(M² − a²)')}
<p><b>Horizonte externo</b> ${m('r_+', 'r₊')}: la frontera de no retorno. <b>Horizonte interno</b> ${m('r_-', 'r₋')}. <b>Ergosfera</b>: ${m('r_E(\\theta)=M+\\sqrt{M^2-a^2\\cos^2\\theta}', 'r_E(θ) = M + √(M² − a²cos²θ)')}, donde nada puede quedarse quieto. <b>Órbita de la luz</b>, donde los fotones pueden dar vueltas:</p>
${E('r_{ph}=2M\\Big\\{1+\\cos\\Big[\\tfrac23\\arccos\\Big(\\mp\\frac aM\\Big)\\Big]\\Big\\}', 'r_ph = 2M·{1 + cos[⅔·arccos(∓a/M)]}')}
<p><b>Última órbita estable (ISCO)</b>, el borde interno del disco (Bardeen, Press y Teukolsky 1972):</p>
${E('Z_1=1+\\sqrt[3]{1-a^2}\\big(\\sqrt[3]{1+a}+\\sqrt[3]{1-a}\\big),\\; Z_2=\\sqrt{3a^2+Z_1^2},\\; r_{isco}=M\\Big(3+Z_2\\mp\\sqrt{(3-Z_1)(3+Z_1+2Z_2)}\\Big)', 'Z1 = 1 + ∛(1 − a²)·(∛(1 + a) + ∛(1 − a));  Z2 = √(3a² + Z1²);  r_isco = M·(3 + Z2 ∓ √((3 − Z1)(3 + Z1 + 2Z2)))')}
<p>El signo de arriba es para órbitas a favor del giro; el de abajo, en contra. Con a = 0 da 6M; con giro máximo a favor, casi 1M.</p>
<h3>La sombra</h3>
<p>La zona negra no es el horizonte: es el conjunto de direcciones cuyos rayos, seguidos hacia atrás, caen. Mide unas 2,6 veces el radio del horizonte (≈5,2 M de radio sin giro), porque la luz que pasa cerca de la órbita de los fotones termina cayendo. Para saber rápido si un rayo ya no tiene salida, RAO usa las cantidades que se conservan (energía E, momento angular L y la constante de Carter Q): si el "potencial radial" ${m('R(r)', 'R(r)')} es positivo todo el camino hasta el horizonte, el rayo cae.</p>
<h3>El disco de acreción</h3>
<p>Gas que gira y se va acercando. Cada anillo pierde energía por fricción y brilla. El flujo de calor por superficie, en el límite newtoniano, es</p>
${E('F(r)=\\frac{3GM\\dot M}{8\\pi r^3}\\Big(1-\\sqrt{\\frac{r_{in}}{r}}\\Big)', 'F(r) = (3GMṀ / 8πr³)·(1 − √(r_in/r))')}
<p>y RAO usa la versión relativista completa (Novikov-Thorne y Page-Thorne), integrada numéricamente. La temperatura de cada anillo sale de ${m('\\sigma T^4=F', 'σT⁴ = F')}. El lado que viene hacia vos se ve más brillante y azul (factor g mayor que 1) y el que se aleja, más rojo y tenue. ${m('\\dot M', 'Ṁ')} es el ritmo de caída de masa, expresado como fracción del límite de Eddington (cuando la presión de la luz frena la caída).</p>
<h3>Observadores y cámara</h3>
<p>Para "ver" hace falta decir quién mira. En órbita, la cámara es un observador que gira con el espacio arrastrado (ZAMO), que se mueve con velocidad angular ${m('\\Omega=-g_{t\\phi}/g_{\\phi\\phi}', 'Ω = −g_tφ/g_φφ')}. Su sistema de ejes (tétrada) se construye con Gram-Schmidt usando la métrica, así las direcciones de la pantalla son direcciones físicas medidas por esa persona. Al caer, la cámara sigue una geodésica con masa, y su reloj propio ${m('\\tau', 'τ')} es el que avanza en pantalla.</p>
<h3>Lo que ve alguien lejos</h3>
<p>Mientras caés, alguien lejos recibe tu luz con retraso y corrida al rojo. RAO calcula cuándo llega cada destello sumando el tiempo de viaje con la coordenada "tortuga":</p>
${E('h(r)=\\frac{2r_+}{r_+-r_-}\\ln\\Big|\\frac r{r_+}-1\\Big|-\\frac{2r_-}{r_+-r_-}\\ln\\Big|\\frac r{r_-}-1\\Big|', 'h(r) = 2r₊/(r₊ − r₋)·ln|r/r₊ − 1| − 2r₋/(r₊ − r₋)·ln|r/r₋ − 1|')}
<p>Cerca del horizonte la imagen se congela y se apaga exponencialmente, con el ritmo fijado por la <b>gravedad superficial</b> ${m('\\kappa=(r_+-r_-)/(2(r_+^2+a^2))', 'κ = (r₊ − r₋) / (2(r₊² + a²))')}: tu luz se debilita como ${m('e^{-\\kappa t}', 'e^(−κt)')}. Por eso nunca te ve cruzar.</p>
<h3>Vista tipo EHT</h3>
<p>El Event Horizon Telescope combina radiotelescopios de toda la Tierra. Su resolución es aproximadamente ${m('\\theta\\approx\\lambda/D', 'θ ≈ λ/D')}: con ${m('\\lambda', 'λ')} = 1,3 mm y D ≈ 12 700 km da ≈21 microsegundos de arco, la mitad del anillo de M87* (≈42). RAO calcula la emisión de un gas delgado que rodea al agujero, sumando a lo largo de cada rayo ${m('I=\\int g^3 j\\,dl', 'I = ∫ g³·j dl')}, y después la desenfoca con un haz del tamaño de esa resolución.</p>
${box('Qué es exacto y qué no', '<p>Exacto: los caminos de la luz, los horizontes, los corrimientos y el reloj. Modelo: el disco es delgado e ideal (Novikov-Thorne), el gas de la vista EHT es una forma simple elegida para parecerse a los modelos publicados, y la turbulencia es decorativa.</p>')}` });

S.push({ id: 'ray', t: 'De dónde viene la luz', h: `
<p><b>Qué ves:</b> tocás un punto de la imagen y aparece el camino real que hizo ese rayo, visto desde arriba, con su destino (cielo, disco u horizonte), cuántas vueltas dio alrededor del agujero y lo más cerca que pasó.</p>
<p><b>Cómo funciona:</b> el mismo cálculo del shader, pero hecho en JavaScript para ese único rayo y guardando cada punto. Las imágenes múltiples de una estrella son rayos que dieron media vuelta, una vuelta, una y media… alrededor de la órbita de los fotones: cada vuelta extra produce una copia más fina y cercana al borde de la sombra (el "anillo de fotones").</p>` });

S.push({ id: 'fun', t: 'Embudo del espacio', h: `
<p><b>Qué ves:</b> la forma de una rebanada del espacio (el plano del ecuador a tiempo fijo) dibujada como si fuera una superficie en 3D. Es la imagen clásica del "embudo", pero calculada con exactitud.</p>
<p><b>Cómo funciona:</b> se busca una superficie de revolución cuyas distancias coincidan con las de la métrica. Para Schwarzschild sale la parábola de Flamm, ${m('z(r)=\\sqrt{8M(r-2M)}', 'z(r) = √(8M(r − 2M))')}. Para Kerr, con ${m('\\Delta=r^2-2Mr+a^2', 'Δ = r² − 2Mr + a²')} y el radio de circunferencia ${m('R^2=r^2+a^2+2Ma^2/r', 'R² = r² + a² + 2Ma²/r')}:</p>
${E('\\frac{dz}{dr}=\\sqrt{\\frac{r^2}{\\Delta}-\\Big(\\frac{dR}{dr}\\Big)^2}', 'dz/dr = √(r²/Δ − (dR/dr)²)')}
<p>La <b>distancia real</b> entre dos radios es ${m('\\int\\sqrt{g_{rr}}\\,dr', '∫ √g_rr dr')}: siempre es mayor que la resta de los radios. Ese "camino más largo que lo que dice la regla" es la curvatura del espacio.</p>
${box('Ojo con la analogía', '<p>El embudo muestra solo el espacio, no el tiempo, y la dirección "hacia abajo" no existe en la realidad: es un truco para dibujar distancias.</p>')}` });

S.push({ id: 'orb', t: 'Órbitas y Penrose', h: `
<h3>Órbitas</h3>
<p><b>Qué ves:</b> partículas lanzadas alrededor del agujero. A diferencia de Newton, las órbitas no se cierran: el punto más cercano avanza (precesión), a veces dan varias vueltas cerca antes de alejarse (remolino o <i>zoom-whirl</i>) y por debajo de la última órbita estable caen.</p>
<p><b>Cómo funciona:</b> cada partícula sigue una geodésica con masa (${m('H=-\\tfrac12', 'H = −½')}), integrada con RK4. Se conservan la energía E, el momento angular L y la constante de Carter Q (que mide cuánto sale del plano). La velocidad de lanzamiento se mide en unidades de la velocidad circular local, calculada por un observador ZAMO. Para órbitas circulares (BPT 1972):</p>
${E('E=\\frac{r^{3/2}-2Mr^{1/2}\\pm aM^{1/2}}{r^{3/4}\\sqrt{r^{3/2}-3Mr^{1/2}\\pm 2aM^{1/2}}}', 'E = (r^(3/2) − 2M·r^(1/2) ± a·M^(1/2)) / (r^(3/4)·√(r^(3/2) − 3M·r^(1/2) ± 2a·M^(1/2)))')}
<h3>Proceso de Penrose</h3>
<p>Dentro de la ergosfera existen trayectorias con <b>energía negativa</b> vistas desde lejos. Si una partícula se parte en dos ahí y un pedazo cae con energía negativa, el otro sale con más energía de la que tenía la original: ${m('E_{sale}=E_{entra}-E_{cae}>E_{entra}', 'E_sale = E_entra − E_cae > E_entra')}. La energía extra sale del giro del agujero, que se frena. RAO busca una separación concreta que funcione, y te muestra cada energía.</p>` });

S.push({ id: 'lab', t: 'Laboratorio de marea', h: `
<p><b>Qué ves:</b> un planeta o una estrella que pasa cerca de un agujero negro, se estira (espaguetización), se rompe y, si activás el gas, forma un disco que brilla y una curva de luz.</p>
<h3>La marea</h3>
<p>La gravedad tira más fuerte del lado cercano que del lejano. La diferencia sobre un cuerpo de tamaño d a distancia r es aproximadamente ${m('\\Delta a\\approx 2GMd/r^3', 'Δa ≈ 2GM·d/r³')}. El cuerpo se rompe cuando esa diferencia supera su propia gravedad, en el <b>radio de marea</b>:</p>
${E('r_t\\approx R_*\\Big(\\frac{M_{BH}}{M_*}\\Big)^{1/3}', 'r_t ≈ R*·(M_BH/M*)^(1/3)')}
<p>Como ${m('r_t', 'r_t')} crece más lento que el horizonte (proporcional a M), para agujeros de más de ≈10⁸ masas solares una estrella como el Sol cruza el horizonte entera: no hay espaguetización visible (límite de Hills).</p>
<h3>Cómo funciona</h3>
<p>El cuerpo se divide en cientos de partículas. Cada una sigue su geodésica de Kerr, y además se atraen entre sí (autogravedad newtoniana) y se empujan con resortes cuando se tocan, medidos en el sistema del cuerpo. Mientras la marea es débil, el cuerpo se mueve rígido (más rápido de calcular); cuando importa, cada partícula avanza con su propio paso. Todo se precalcula en un hilo aparte (<i>Web Worker</i>) y después se reproduce.</p>
<h3>Gas y curva de luz</h3>
<p>Un modelo ilustrativo: los chorros que vuelven chocan (se frena la velocidad radial conservando el momento angular), la energía perdida se vuelve luz, y cuando la órbita es casi circular el gas pasa al disco. La materia que vuelve lo hace a un ritmo ${m('\\dot M\\propto t^{-5/3}', 'Ṁ ∝ t^(−5/3)')} (Rees 1988; Phinney 1989), porque las energías quedan repartidas casi en partes iguales y el tiempo de regreso crece como ${m('E^{-3/2}', 'E^(−3/2)')}.</p>
${box('Qué es exacto y qué no', '<p>Las órbitas de cada pedazo son exactas en Kerr. La autogravedad es newtoniana, la elasticidad es una aproximación y la química del gas es solo un modelo por temperatura.</p>')}` });

S.push({ id: 'ana', t: 'Anatomía', h: `
<p><b>Qué ves:</b> 46 astros cortados en cuña con sus capas internas: planetas, lunas, estrellas, estrellas muertas, exoplanetas tipo, cuerpos pequeños y el interior de un agujero negro.</p>
<h3>¿Cómo se sabe qué hay adentro sin entrar?</h3>
<p><b>1. Densidad media.</b> ${m('\\bar\\rho=M\\big/\\tfrac43\\pi R^3', 'ρ = M / (4/3·πR³)')}. La masa se mide por cómo el astro atrae a sondas o lunas; el volumen, por su tamaño. El agua da 1 g/cm³, la roca unos 3, el hierro casi 8.</p>
<p><b>2. Momento de inercia.</b> Dice cuán concentrada está la masa: ${m('C/(MR^2)', 'C/(M·R²)')} vale 0,4 para una esfera uniforme y menos si hay un núcleo denso. Para un núcleo de radio relativo x y densidad ${m('\\rho_c', 'ρc')} dentro de un manto de densidad ${m('\\rho_m', 'ρm')}:</p>
${E('\\frac{C}{MR^2}=0{,}4\\,\\frac{\\rho_c x^5+\\rho_m(1-x^5)}{\\rho_c x^3+\\rho_m(1-x^3)}', 'C/(MR²) = 0,4·(ρc·x⁵ + ρm·(1 − x⁵)) / (ρc·x³ + ρm·(1 − x³))')}
<p>Con dos datos (densidad media y momento de inercia) se despejan el tamaño y la densidad del núcleo. Se mide por cómo precesiona el eje o por el achatamiento que produce el giro.</p>
<p><b>3. Sismología.</b> Las ondas P (compresión) cruzan sólidos y líquidos; las ondas S (corte) solo sólidos. La "sombra" de ondas S reveló el núcleo líquido de la Tierra; InSight hizo lo mismo en Marte. En el Sol, las ondas de sonido atrapadas (heliosismología) dan la velocidad del sonido a cada profundidad.</p>
<p><b>4. Mareas y libración.</b> Cuánto se deforma un astro con las mareas (número de Love ${m('k_2', 'k₂')}) o cuánto se bambolea su corteza delata capas líquidas: así se encontraron los océanos de Encélado y Mimas.</p>
<p><b>5. Inducción magnética.</b> Un océano salado conduce electricidad y responde al campo cambiante del planeta: así se detectó el de Europa.</p>
<p><b>6. Equilibrio hidrostático.</b> Cada capa sostiene el peso de las de arriba: ${m('dP/dr=-\\rho\\,g', 'dP/dr = −ρ·g')}. Eso da presiones y, con lo que se sabe de los materiales en laboratorio, qué fase tienen (sólido, líquido, metálico).</p>
<h3>Cómo está dibujado</h3>
<p>Un shader traza un rayo por píxel contra una esfera (o elipsoide, para astros achatados o alargados) a la que se le quitó una cuña. En la cara del corte, el radio de cada punto dice en qué capa está, y cada estado (sólido, líquido, gas, plasma, materia degenerada) tiene su textura. "Capas visibles" agranda las capas finas para poder tocarlas, deformando las proporciones. El interior del agujero negro es un corte exacto en coordenadas de Kerr-Schild calculado píxel por píxel.</p>` });

S.push({ id: 'ns', t: 'Estrellas de neutrones', h: `
<p><b>Qué ves:</b> la vida entera de una estrella de neutrones en seis fases, cuatro finales posibles y la vista parado en su superficie.</p>
<h3>Cuánto mide: la ecuación de Tolman-Oppenheimer-Volkoff</h3>
<p>El equilibrio de una estrella relativista es una versión de ${m('dP/dr=-\\rho g', 'dP/dr = −ρg')} corregida por la relatividad:</p>
${E('\\frac{dP}{dr}=-\\frac{G\\big(\\rho+P/c^2\\big)\\big(m+4\\pi r^3P/c^2\\big)}{r^2\\big(1-2Gm/(rc^2)\\big)}', 'dP/dr = −G·(ρ + P/c²)·(m + 4πr³P/c²) / (r²·(1 − 2Gm/(rc²)))')}
<p>Para resolverla hace falta saber cómo responde la presión a la densidad: la <b>ecuación de estado</b>, que a estas densidades nadie conoce. Cada modelo da una curva masa-radio y una masa máxima. RAO usa tres curvas típicas (blanda, intermedia, rígida) que aproximan familias publicadas; las observaciones (púlsares de más de 2 masas solares, radios de NICER) descartan las más blandas.</p>
<h3>Frenado de un púlsar</h3>
<p>Un imán que gira irradia energía. Para un dipolo, la relación entre período P, su ritmo de cambio ${m('\\dot P', 'Ṗ')} y el campo B en el ecuador es</p>
${E('B\\approx3{,}2\\times10^{19}\\sqrt{P\\dot P}\\;\\text{G}\\quad\\Rightarrow\\quad P(t)=\\sqrt{P_0^2+2\\,(B/3{,}2\\times10^{19})^2\\,t}', 'B ≈ 3,2 × 10¹⁹·√(P·Ṗ) G  ⇒  P(t) = √(P₀² + 2·(B / 3,2 × 10¹⁹)²·t)')}
<p>La <b>edad característica</b> es ${m('\\tau_c=P/(2\\dot P)', 'τc = P/(2Ṗ)')}, la energía que pierde ${m('\\dot E=4\\pi^2I\\dot P/P^3', 'Ė = 4π²·I·Ṗ/P³')} (I es el momento de inercia) y el <b>cilindro de luz</b> ${m('R_{lc}=cP/2\\pi', 'R_lc = cP/2π')}. Con B = 3,8 × 10¹² G y un período inicial de 19 ms, a los 970 años sale el Cangrejo: 33,7 ms y Ṗ ≈ 4,2 × 10⁻¹³ (los tests de RAO lo verifican).</p>
<h3>Ver más de media estrella</h3>
<p>La luz que sale tangente a la superficie se curva hacia la estrella. Beloborodov (2002) dio una fórmula muy precisa entre el ángulo de salida ${m('\\alpha', 'α')} y la posición ${m('\\psi', 'ψ')} en la estrella:</p>
${E('1-\\cos\\alpha=(1-\\cos\\psi)\\Big(1-\\frac{r_s}{R}\\Big)', '1 − cos α = (1 − cos ψ)·(1 − r_s/R)')}
<p>Con ${m('r_s/R\\approx0{,}34', 'r_s/R ≈ 0,34')} se ve ≈77 % de la superficie. En la vista de superficie, RAO integra cada rayo con la ecuación de órbita de la luz en Schwarzschild (ecuación de Binet, con ${m('u=1/r', 'u = 1/r')}):</p>
${E('\\frac{d^2u}{d\\phi^2}+u=\\frac{3GM}{c^2}\\,u^2', 'd²u/dφ² + u = (3GM/c²)·u²')}
<h3>Ondas gravitacionales del choque</h3>
<p>Dos estrellas en órbita pierden energía en ondas gravitacionales y se acercan. La frecuencia de la onda a ${m('\\tau', 'τ')} segundos del choque depende solo de la <b>masa de chirp</b> ${m('\\mathcal M=(m_1m_2)^{3/5}/(m_1+m_2)^{1/5}', 'Mc = (m1·m2)^(3/5) / (m1 + m2)^(1/5)')}:</p>
${E('f(\\tau)=\\frac1\\pi\\Big(\\frac{5}{256\\,\\tau}\\Big)^{3/8}\\Big(\\frac{G\\mathcal M}{c^3}\\Big)^{-5/8}', 'f(τ) = (1/π)·(5 / (256·τ))^(3/8)·(G·Mc/c³)^(−5/8)')}
<p>Para GW170817 (${m('\\mathcal M', 'Mc')} = 1,188 M☉) da 24 Hz a 100 s del choque, como midieron LIGO y Virgo. La separación sale de Kepler: ${m('a^3=GM_{tot}/\\omega^2', 'a³ = G·M_total/ω²')} con la frecuencia orbital igual a la mitad de la de la onda.</p>
<h3>Lo que es modelo</h3>
<p>Las fases de colapso y supernova son ilustraciones con tiempos y escalas reales; la curva de enfriamiento es una aproximación de los modelos estándar; los saltos de giro usan el tamaño típico de Vela.</p>` });

S.push({ id: 'sb', t: 'Sandbox de gravedad', h: `
<p><b>Qué ves:</b> astros que se mueven por su gravedad mutua sobre una malla que se hunde bajo cada masa. Podés cargar situaciones (sistema solar, estrellas que pasan, choques, troyanos, la figura ocho, S2 junto a Sgr A*) o armar la tuya agregando soles, planetas, lunas y agujeros negros.</p>
<h3>La gravedad entre todos</h3>
<p>Cada astro atrae a todos los demás con la ley de Newton; la aceleración de i es la suma sobre los demás:</p>
${E('\\vec a_i=\\sum_{j\\ne i}\\frac{G\\,m_j\\,(\\vec r_j-\\vec r_i)}{|\\vec r_j-\\vec r_i|^3}', 'a_i = Σ G·m_j·(r_j − r_i) / |r_j − r_i|³')}
<p>Se usan unidades astronómicas, años y masas solares, en las que ${m('G=4\\pi^2', 'G = 4π²')}: así la Tierra da una vuelta en 1 año a 1 UA del Sol.</p>
<h3>El método: salto de rana con paso adaptativo</h3>
<p>Medio empujón de velocidad, un paso de posición, otro medio empujón ("kick-drift-kick"). Conserva muy bien la energía en órbitas largas: los tests de RAO miden un error de 2 × 10⁻¹⁰ en un año del sistema solar. El paso se achica cuando dos astros se acercan: es una fracción del tiempo de caída libre ${m('\\sqrt{r^3/G(m_1+m_2)}', '√(r³/G(m1 + m2))')} y del tiempo que tardan en cruzarse.</p>
<h3>La corrección de Einstein</h3>
<p>Cerca de un agujero negro o de una estrella muy compacta se suma el primer término post-newtoniano para un cuerpo liviano en el campo de uno pesado:</p>
${E('\\vec a_{1PN}=\\frac{GM}{c^2r^3}\\Big[\\Big(\\frac{4GM}{r}-v^2\\Big)\\vec r+4(\\vec r\\cdot\\vec v)\\,\\vec v\\Big]', 'a_1PN = GM/(c²r³)·[(4GM/r − v²)·r + 4(r·v)·v]')}
<p>Hace girar la elipse ${m('\\Delta\\phi=6\\pi GM/(c^2a(1-e^2))', 'Δφ = 6πGM / (c²·a·(1 − e²))')} por vuelta. Para S2 da ≈12′, lo que midió GRAVITY en 2020; el test de RAO obtiene 11,8′. Lo que cruza ${m('2GM/c^2', '2GM/c²')} se suma al agujero.</p>
<h3>La malla</h3>
<p>Muestra el pozo de cada masa: la profundidad sigue la forma ${m('1/\\sqrt{d^2+s^2}', '1/√(d² + s²)')} del potencial, pero comprimida como ${m('(m/m_{max})^{0{,}3}', '(m/m_max)^0,3')} para que se vean a la vez el pozo del Sol y el de un planeta (a escala real, el de la Tierra sería unas 300 000 veces menos profundo). Es una ilustración, no la geometría exacta: esa está en "Forma exacta del espacio".</p>
<h3>Zonas de influencia y mareas</h3>
<p><b>Esfera de Hill:</b> ${m('r_H\\approx a(1-e)\\sqrt[3]{m/3M}', 'r_H ≈ a(1 − e)·∛(m/3M)')}, la región donde manda la gravedad del astro (círculos celestes). <b>Radio de marea:</b> ${m('r_t\\approx R\\sqrt[3]{M/m}', 'r_t ≈ R·∛(M/m)')} (con un factor de forma 1,5): más cerca, el astro se despedaza en una cadena de trozos (círculo naranja).</p>
<h3>Choques</h3>
<p>Se compara la energía por kilo del choque ${m('Q_R=\\tfrac12\\mu v^2/M_{tot}', 'Q_R = ½·μ·v² / M_tot')} con el umbral que dispersa la mitad de la masa, ${m('Q^*_{RD}=c^*\\tfrac45\\pi\\rho_1 G R_{C1}^2', 'Q*_RD = c*·(4/5)·π·ρ1·G·R_C1²')} (Leinhardt y Stewart 2012; ρ1 = 1 g/cm³ y ${m('R_{C1}', 'R_C1')} es el radio de toda la masa a esa densidad). El resto mayor mide ${m('M_{lr}/M_{tot}=1-Q_R/2Q^*_{RD}', 'M_lr/M_tot = 1 − Q_R/(2Q*_RD)')} y lo demás sale en fragmentos a la velocidad de escape, conservando el momento. Si el choque es más lento que el escape mutuo, se fusionan.</p>
${box('Qué es exacto y qué no', '<p>Exacto dentro de Newton: las órbitas y la conservación de energía y momento. Aproximado: la relatividad (solo su primer término), los choques (ley de escala, sin ángulo de impacto ni giro de los cuerpos) y la marea (los trozos parten de la aproximación de "energía congelada").</p>')}
<p>Las órbitas exactas alrededor de un agujero que gira, el proceso de Penrose y la forma exacta del espacio siguen disponibles en la pestaña Física del sandbox.</p>` });

S.push({ id: 'solar', t: 'Sistema solar real', h: `
<p><b>Qué ves:</b> el Sol, los ocho planetas, la Luna y Plutón donde realmente están en la fecha elegida (de 1800 a 2050), con sus órbitas. El tiempo corre a la velocidad que elijas.</p>
<h3>Seis números por planeta</h3>
<p>Una órbita queda fija con seis <b>elementos orbitales</b>: el tamaño (semieje mayor ${m('a', 'a')}), lo estirada que es (excentricidad ${m('e', 'e')}), su inclinación ${m('I', 'I')}, la orientación del plano (nodo ${m('\\Omega', 'Ω')}), dónde queda el punto más cercano al Sol (perihelio ${m('\\varpi', 'ϖ')}) y dónde está el planeta en una fecha (longitud media ${m('L', 'L')}). JPL publica estos seis valores para el año 2000 y cuánto cambian por siglo, ajustados para que el error sea de minutos de arco entre 1800 y 2050.</p>
<h3>Dónde está el planeta en la órbita: la ecuación de Kepler</h3>
<p>Con la anomalía media ${m('M=L-\\varpi', 'M = L − ϖ')} (un ángulo que avanza parejo en el tiempo) se busca la anomalía excéntrica ${m('E', 'E')} que cumple</p>
${E('M=E-e\\sin E', 'M = E − e·sen E')}
<p>No tiene solución con fórmulas; se resuelve probando y corrigiendo (método de Newton, ${m('E\\leftarrow E-\\frac{E-e\\sin E-M}{1-e\\cos E}', 'E ← E − (E − e·sen E − M)/(1 − e·cos E)')}). Después la posición en el plano de la órbita es ${m('x=a(\\cos E-e)', 'x = a(cos E − e)')}, ${m('y=a\\sqrt{1-e^2}\\sin E', 'y = a·√(1 − e²)·sen E')}, y tres giros (perihelio, inclinación, nodo) la llevan al plano de la órbita terrestre.</p>
<h3>La Tierra y la Luna</h3>
<p>Los elementos de JPL son del <b>baricentro Tierra-Luna</b>. La Luna se calcula con los términos más grandes de su movimiento (error de unos 0,3° y 3000 km), y la Tierra se corre del baricentro 1/82,3 de esa distancia, porque la Luna tiene 1/81,3 de su masa.</p>
<h3>Por qué Marte se ve mejor algunos años</h3>
<p>En una <b>oposición</b> la Tierra pasa entre el Sol y el planeta: los tres quedan en línea y el planeta está más cerca y se ve toda la noche. La órbita de Marte es bastante excéntrica (${m('e\\approx 0{,}093', 'e ≈ 0,093')}), así que una oposición cerca de su perihelio (como la de 2003) lo deja a 56 millones de km y una lejana a casi 100 millones.</p>
<h3>La escala</h3>
<p>Neptuno está 78 veces más lejos que Mercurio. Con la escala <b>comprimida</b> cada distancia al Sol se dibuja como ${m('4\\sqrt r', '4·√r')} para que todo entre, conservando las direcciones; la <b>real</b> respeta las proporciones. Los tamaños siempre están agrandados (a escala real, la Tierra sería un punto 23&nbsp;000 veces más chico que su distancia al Sol).</p>
${box('Qué es exacto y qué no', '<p>Las posiciones de los planetas tienen errores de minutos de arco entre 1800 y 2050 (fuera de ese rango crecen). Plutón usa la versión anterior de la tabla de JPL y es menos preciso. "Llevar al sandbox" pasa las posiciones y velocidades de esa fecha al simulador de gravedad, que desde ahí las mueve con Newton y la corrección relativista.</p>')}` });

S.push({ id: 'geo', t: 'Viaje al centro de la Tierra', h: `
<p><b>Qué ves:</b> un corte de la Tierra a escala. Bajás hasta el centro viendo en cada profundidad la densidad, la presión, la temperatura, la gravedad y la velocidad de las ondas de los sismos. También podés soltar un sismo y caer por un túnel que atraviesa el planeta.</p>
<h3>De dónde salen los datos: PREM</h3>
<p>Nadie bajó más de 12 km. Todo lo de abajo se deduce de las <b>ondas sísmicas</b>: cuánto tardan en llegar a miles de sismógrafos, y cómo "suena" la Tierra entera cuando vibra después de un gran terremoto. Dziewonski y Anderson juntaron millones de esas medidas y en 1981 publicaron el <b>PREM</b> (modelo de referencia preliminar de la Tierra): en cada capa, la densidad y las velocidades son polinomios en ${m('x=r/6371\\,\\text{km}', 'x = r / 6371 km')}, por ejemplo en el núcleo interno</p>
${E('\\rho(x)=13{,}0885-8{,}8381\\,x^2\\ \\text{g/cm}^3', 'ρ(x) = 13,0885 − 8,8381·x² g/cm³')}
<p>El modelo se ajustó para que den bien la masa de la Tierra y su momento de inercia. Las pruebas automáticas lo confirman: al sumar todas las capas da 5,973 × 10²⁴ kg y un momento de inercia de 0,3308 MR², los valores medidos.</p>
<h3>Gravedad: solo cuenta lo de abajo</h3>
<p>Una cáscara esférica no atrae hacia ningún lado a quien está adentro (las partes de un lado y del otro se compensan; Newton lo demostró). Así que a una distancia ${m('r', 'r')} del centro solo importa la masa ${m('M(r)', 'M(r)')} que queda más adentro:</p>
${E('g(r)=\\frac{G\\,M(r)}{r^2},\\qquad M(r)=\\int_0^r 4\\pi s^2\\rho(s)\\,ds', 'g(r) = G·M(r)/r², con M(r) = suma de 4π·s²·ρ(s)·ds desde 0 hasta r')}
<p>Como el núcleo es el doble de denso que el manto, al bajar perdés poca masa encima de la que importa y te acercás al centro: la gravedad <b>sube</b> hasta 10,7 m/s² en el borde del núcleo y después cae a cero.</p>
<h3>Presión: el peso de todo lo de arriba</h3>
<p>Cada capa sostiene a las de encima (equilibrio hidrostático):</p>
${E('\\frac{dP}{dr}=-\\rho(r)\\,g(r)', 'dP/dr = −ρ(r)·g(r)')}
<p>Se integra desde la superficie (presión cero) hacia el centro. Da 136 GPa en el borde del núcleo y 364 GPa en el centro, como la tabla de PREM.</p>
<h3>Temperatura: lo menos seguro</h3>
<p>PREM no la incluye. El perfil usado une valores publicados: unos 1600 °C en la base de las placas, saltos en los bordes donde el calor tiene que cruzar capas que no se mezclan, unos 4000 K arriba del núcleo, y en el borde del núcleo interno la temperatura a la que se funde el hierro a 330 GPa, medida en laboratorio en 6230 ± 500 K. Puede errar en cientos de grados.</p>
<h3>Las ondas de un sismo</h3>
<p>Las ondas cambian de velocidad con la profundidad y se doblan como la luz al entrar al agua (ley de Snell). En una Tierra de capas esféricas, cada rayo conserva un número, el <b>parámetro del rayo</b>:</p>
${E('p=\\frac{r\\,\\sin i}{v(r)}=\\text{constante}', 'p = r·sen(i)/v(r) = constante')}
<p>donde ${m('i', 'i')} es el ángulo con la vertical. El programa avanza cada rayo de a pasos cortos con esa regla y suma el tiempo ${m('ds/v', 'ds/v')}. Cuando ${m('p\\,v/r', 'p·v/r')} llega a 1 el rayo queda horizontal y empieza a subir. Las pruebas comparan con las tablas de tiempos de viaje: unos 10 minutos para llegar a 60° y unos 20 hasta el otro lado.</p>
<p>Las ondas <b>S</b> sacuden de costado y necesitan un material que resista ese tipo de deformación: un sólido. En el núcleo externo su velocidad es cero, así que se frenan ahí. Por eso del otro lado del planeta no llega ninguna: así se supo que el núcleo externo es líquido.</p>
<h3>El túnel</h3>
<p>Se integra ${m('\\ddot x=-g(|x|)', 'aceleración = −g(|x|)')} con la gravedad de cada profundidad. Con densidad pareja la gravedad adentro sería ${m('g=g_0\\,r/R', 'g = g₀·r/R')}, un resorte perfecto, y el viaje duraría ${m('\\pi\\sqrt{R^3/GM}', 'π·√(R³/GM)')} ≈ 42 min. Con la densidad real, 38 min.</p>
${box('Qué es exacto y qué no', '<p>La densidad, las velocidades, la gravedad y la presión son las del modelo PREM: un promedio de toda la Tierra (debajo de un continente o de un océano cambian un poco). La temperatura es aproximada. Los rayos sísmicos no incluyen reflexiones, conversiones entre ondas P y S ni la difracción en el borde del núcleo.</p>')}` });

S.push({ id: 'bbh', t: 'Fusión de dos agujeros negros', h: `
<p><b>Qué ves:</b> dos agujeros negros que giran uno alrededor del otro, se acercan, se funden y el agujero nuevo vibra hasta calmarse. La tela muestra las ondas gravitacionales saliendo a la velocidad de la luz; abajo, la onda que llegaría a la Tierra.</p>
<h3>Por qué se acercan</h3>
<p>Una masa que gira cambia el espacio a su alrededor de una forma que se propaga: una <b>onda gravitacional</b>. Esas ondas se llevan energía, y al perderla la órbita se achica. La potencia que se va la da la fórmula del cuadrupolo de Einstein:</p>
${E('L=\\frac{32}{5}\\frac{c^5}{G}\\left(\\frac{\\pi G\\mathcal M f}{c^3}\\right)^{10/3}', 'L = (32/5)·(c⁵/G)·(π·G·M_c·f/c³)^(10/3)')}
<p>donde ${m('f', 'f')} es la frecuencia de la onda (el doble de las vueltas por segundo) y ${m('\\mathcal M=(m_1m_2)^{3/5}/(m_1+m_2)^{1/5}', 'M_c = (m₁m₂)^(3/5)/(m₁+m₂)^(1/5)')} la <b>masa de chirrido</b>.</p>
<h3>El chirrido</h3>
<p>Con esa pérdida de energía y la ley de Kepler sale cuánto falta para el choque cuando la onda tiene frecuencia ${m('f', 'f')}:</p>
${E('\\tau=\\frac{5}{256}\\,(\\pi f)^{-8/3}\\left(\\frac{G\\mathcal M}{c^3}\\right)^{-5/3}', 'τ = (5/256)·(πf)^(−8/3)·(G·M_c/c³)^(−5/3)')}
<p>Al revés: a medida que ${m('\\tau', 'τ')} se achica, ${m('f', 'f')} y la amplitud suben cada vez más rápido. Eso es el "chirrido", y su forma dice directamente la masa de chirrido. La amplitud con la orientación más favorable es ${m('h=\\frac{4}{D}\\left(\\frac{G\\mathcal M}{c^2}\\right)^{5/3}\\left(\\frac{\\pi f}{c}\\right)^{2/3}', 'h = (4/D)·(G·M_c/c²)^(5/3)·(π·f/c)^(2/3)')}.</p>
<h3>La unión</h3>
<p>Cerca de la última órbita estable (unas 6 GM/c² de separación) la aproximación deja de valer: lo que pasa ahí solo lo resuelve la relatividad numérica, con supercomputadoras. El programa usa sus <b>resultados resumidos en fórmulas</b>: el giro final para agujeros sin giro inicial,</p>
${E('a_f=\\nu\\,(2\\sqrt3-3{,}5171\\,\\nu+2{,}5763\\,\\nu^2),\\qquad \\nu=\\frac{m_1m_2}{(m_1+m_2)^2}', 'a_f = ν·(2√3 − 3,5171·ν + 2,5763·ν²), con ν = m₁m₂/(m₁+m₂)²')}
<p>(0,686 para masas iguales) y la energía radiada (cerca del 4,8 % de la masa para masas iguales). La forma de la onda en la unión es una interpolación suave entre la espiral y el campaneo: <b>aproximada</b>, no sale de una simulación.</p>
<h3>El campaneo</h3>
<p>El agujero nuevo, deformado, vibra en sus <b>modos cuasinormales</b> y se calma. El principal tiene una frecuencia y un tiempo de apagado que dependen solo de su masa y su giro (por eso medirlos es "pesar" el agujero):</p>
${E('h(t)=h_0\\,e^{-t/\\tau}\\cos(2\\pi f_{qnm}t),\\qquad \\tau=\\frac{Q}{\\pi f_{qnm}}', 'h(t) = h₀·e^(−t/τ)·cos(2π·f·t), con τ = Q/(π·f)')}
<p>con ${m('f_{qnm}', 'f')} y ${m('Q', 'Q')} de los ajustes de Berti, Cardoso y Will a los cálculos de Kerr. Para GW150914 da unos 250 Hz y 4 ms, como se midió.</p>
<h3>El universo que se expande</h3>
<p>Las ondas viajan cientos de millones de años y el universo se estira mientras tanto: llegan ${m('1+z', '1+z')} veces más lentas y graves. El corrimiento ${m('z', 'z')} sale de la distancia con el modelo cosmológico estándar (Planck 2018), y todo lo que se ve "en el detector" está corregido por ese factor.</p>
${box('Qué es exacto y qué no', '<p>La espiral usa la aproximación de primer orden, buena lejos de la unión. La masa y el giro finales tienen errores de alrededor del 1 % frente a la relatividad numérica para agujeros sin giro. La unión está interpolada. Los agujeros reales pueden girar e inclinar la órbita, y eso cambia un poco todo.</p>')}` });

S.push({ id: 'vida', t: 'Vida de las estrellas', h: `
<p><b>Qué ves:</b> el diagrama de Hertzsprung-Russell, el "mapa" de las estrellas: a la derecha las frías, a la izquierda las calientes; arriba las brillantes, abajo las tenues. Cada estrella se mueve por él a lo largo de su vida, y el camino depende casi solo de con cuánta masa nació.</p>
<h3>Brillo, temperatura y tamaño</h3>
<p>Una estrella irradia como un cuerpo negro: cada metro cuadrado de superficie emite ${m('\\sigma T^4', 'σT⁴')}. Toda la estrella:</p>
${E('L=4\\pi R^2\\sigma T^4', 'L = 4π·R²·σ·T⁴')}
<p>Por eso, a la misma temperatura, una estrella más brillante tiene que ser más grande. Las líneas punteadas del diagrama son estrellas del mismo radio.</p>
<h3>Por qué las grandes viven menos</h3>
<p>Tienen más combustible, pero su centro está mucho más caliente y apretado y lo queman muchísimo más rápido: la luminosidad crece aproximadamente como ${m('M^{3{,}5}', 'M^3,5')}, así que la vida va más o menos como ${m('M/L\\propto M^{-2{,}5}', 'M/L ∝ M^(−2,5)')}. El programa usa las duraciones de modelos completos en vez de esa regla: 10 000 millones de años para el Sol, 11 millones para 15 masas solares, 6,5 millones para 25.</p>
<h3>Los finales</h3>
<p>Hasta unas 8 masas solares la estrella se hincha como gigante roja, expulsa su envoltura (nebulosa planetaria) y deja una <b>enana blanca</b>, sostenida por la presión de los electrones. Su masa sale de la relación medida entre masa inicial y final (Cummings et al. 2018) y su radio de la relación de Nauenberg, ${m('R\\approx 0{,}0112\\,R_\\odot\\sqrt{(M_{Ch}/M)^{2/3}-(M/M_{Ch})^{2/3}}', 'R ≈ 0,0112 R☉ · √((M_Ch/M)^(2/3) − (M/M_Ch)^(2/3))')}, con el límite de Chandrasekhar ${m('M_{Ch}\\approx1{,}44\\,M_\\odot', 'M_Ch ≈ 1,44 M☉')}. Se enfría siguiendo la ley de Mestel: su brillo cae como ${m('t^{-7/5}', 't^(−7/5)')}. Más pesadas, explotan como supernova y dejan una estrella de neutrones o un agujero negro.</p>
<h3>Cúmulos: un reloj</h3>
<p>En un cúmulo todas nacieron juntas. Las que ya dejaron la secuencia principal son las más pesadas; la masa del "punto de desvío" da la edad. Es una de las formas en que se sabe que la galaxia tiene más de 12 000 millones de años.</p>
${box('Qué es exacto y qué no', '<p>Las trayectorias son esquemáticas: unen puntos con valores parecidos a los de modelos completos (inicio, duraciones, gigantes, finales), pero no resuelven la estructura de la estrella. Los límites entre finales (8, 20, 40 masas solares) son aproximados y cambian con la composición, el giro y si la estrella tiene compañera.</p>')}` });

S.push({ id: 'relojes', t: 'Gemelos y relojes', h: `
<p><b>Qué ves:</b> tres experimentos donde dos relojes idénticos terminan marcando tiempos distintos, con números reales.</p>
<h3>Velocidad: la paradoja de los gemelos</h3>
<p>Un reloj que se mueve a velocidad ${m('v', 'v')} respecto de vos marcha más lento por el factor de Lorentz:</p>
${E('\\gamma=\\frac{1}{\\sqrt{1-v^2/c^2}},\\qquad \\Delta\\tau=\\frac{\\Delta t}{\\gamma}', 'γ = 1/√(1 − v²/c²), Δτ = Δt/γ')}
<p>Para ir a Próxima Centauri (4,24 años luz) a 0,8c y volver, en la Tierra pasan 10,6 años y en la nave 6,36. Con aceleración propia constante ${m('a', 'a')} (la que se siente, como el peso), cada tramo de distancia ${m('d', 'd')} acelerando dura a bordo ${m('\\tau=\\frac{c}{a}\\,\\mathrm{arccosh}\\!\\left(1+\\frac{a d}{c^2}\\right)', 'τ = (c/a)·arccosh(1 + a·d/c²)')}: con 1 g se llega al centro de la galaxia, a 26 000 años luz, en unos 20 años de la nave.</p>
<p>No es simétrico porque solo el viajero cambia de sistema de referencia al dar la vuelta. En el diagrama espacio-tiempo, entre dos sucesos (la partida y el reencuentro) el camino recto (el de la Tierra) es el que acumula <b>más</b> tiempo propio: al revés que las distancias en un plano.</p>
<h3>Gravedad y velocidad: el GPS</h3>
<p>Más arriba en el pozo de gravedad el tiempo pasa más rápido; moverse lo hace pasar más lento. Por día, para un reloj en órbita circular a radio ${m('r', 'r')}:</p>
${E('\\frac{\\Delta\\tau}{\\tau}\\approx\\frac{GM}{c^2}\\left(\\frac1{R_\\oplus}-\\frac1r\\right)-\\frac{v^2}{2c^2},\\qquad v^2=\\frac{GM}{r}', 'Δτ/τ ≈ (GM/c²)·(1/R_Tierra − 1/r) − v²/(2c²), con v² = GM/r')}
<p>A la altura del GPS da +45,7 − 7,2 = +38,5 microsegundos por día. Como la posición se calcula con el tiempo que tarda la señal, sin corregir el error crecería unos 11 km por día. Los relojes de los satélites se ajustan antes del lanzamiento para compensarlo.</p>
<h3>Cerca de un agujero negro</h3>
<p>Un reloj quieto a distancia ${m('r', 'r')} marcha ${m('\\sqrt{1-2GM/rc^2}', '√(1 − 2GM/rc²)')} veces el de lejos. En órbita circular en el ecuador de un agujero con giro ${m('a', 'a')} (fórmula de Bardeen, Press y Teukolsky), en unidades ${m('G=c=M=1', 'G = c = M = 1')}:</p>
${E('\\frac{d\\tau}{dt}=\\frac{\\sqrt{1-3/r+2a\\,r^{-3/2}}}{1+a\\,r^{-3/2}}', 'dτ/dt = √(1 − 3/r + 2a·r^(−3/2)) / (1 + a·r^(−3/2))')}
${box('Qué es exacto y qué no', '<p>Las fórmulas son las exactas de la relatividad especial y general. En el GPS se ignoran efectos menores (el giro de la Tierra, la forma achatada, la órbita apenas elíptica), que suman décimas de microsegundo por día.</p>')}` });

S.push({ id: 'carga', t: 'Agujero con carga eléctrica', h: `
<p><b>Qué ves:</b> a la izquierda, un corte del agujero por su eje de giro con sus superficies; a la derecha, la forma de su sombra vista desde lejos, comparada con la de un agujero sin giro ni carga.</p>
<h3>Tres números alcanzan</h3>
<p>El "teorema de no pelo" dice que un agujero negro en equilibrio queda determinado por su masa ${m('M', 'M')}, su giro ${m('a=J/Mc', 'a = J/(Mc)')} y su carga ${m('Q', 'Q')}. La solución general, de Newman y colaboradores (1965), usa la función</p>
${E('\\Delta=r^2-2Mr+a^2+Q^2', 'Δ = r² − 2Mr + a² + Q²')}
<p>(unidades ${m('G=c=4\\pi\\varepsilon_0=1', 'G = c = 4πε₀ = 1')}). Los horizontes están donde ${m('\\Delta=0', 'Δ = 0')}:</p>
${E('r_\\pm=M\\pm\\sqrt{M^2-a^2-Q^2}', 'r± = M ± √(M² − a² − Q²)')}
<p>Si ${m('a^2+Q^2>M^2', 'a² + Q² > M²')} no habría horizonte y la singularidad quedaría a la vista ("singularidad desnuda"); la conjetura de censura cósmica de Penrose dice que la naturaleza no lo permite. La ergosfera llega hasta ${m('r_E=M+\\sqrt{M^2-Q^2-a^2\\cos^2\\theta}', 'r_E = M + √(M² − Q² − a²cos²θ)')}.</p>
<h3>La sombra</h3>
<p>El borde de la sombra lo dibujan las órbitas esféricas de la luz. Para cada radio ${m('r', 'r')} de esas órbitas, imponer que la luz ni caiga ni escape (${m('R(r)=0', 'R(r) = 0')} y ${m('R\'(r)=0', 'R′(r) = 0')}) da sus dos constantes:</p>
${E('\\xi=\\frac{r^2+a^2}{a}-\\frac{2r\\Delta}{a(r-M)},\\qquad \\eta=\\frac{4r^2\\Delta}{(r-M)^2}-(\\xi-a)^2', 'ξ = (r² + a²)/a − 2rΔ/(a(r − M)), η = 4r²Δ/(r − M)² − (ξ − a)²')}
<p>y el observador lejano con inclinación ${m('i', 'i')} las ve en ${m('\\alpha=-\\xi/\\sin i', 'α = −ξ/sen i')}, ${m('\\beta=\\pm\\sqrt{\\eta+a^2\\cos^2 i-\\xi^2\\cot^2 i}', 'β = ±√(η + a²cos²i − ξ²cot²i)')}. Sin giro ni carga es un círculo de radio ${m('\\sqrt{27}\\,M', '√27 M')}; con carga máxima, de radio ${m('4M', '4M')}; con giro, se corre y se aplana de un lado.</p>
${box('Qué es exacto y qué no', '<p>Los horizontes, la ergosfera y la sombra son exactos para la solución de Kerr-Newman. El corte usa coordenadas de Kerr-Schild (por eso el horizonte se ve achatado); otra elección de coordenadas lo dibujaría distinto, aunque es la misma superficie.</p>')}` });

S.push({ id: 'sonda', t: 'Sonda con láser', h: `
<p><b>Qué ves:</b> una nave quieta suelta una sonda hacia un agujero negro. La sonda manda un pulso de láser verde (532 nm) a intervalos fijos de su reloj. Abajo, la tira muestra cuándo y de qué color llega cada pulso a la nave, o cuándo lo manda la sonda.</p>
<h3>La caída, según la sonda</h3>
<p>Soltada en reposo a una distancia ${m('R', 'R')}, su movimiento tiene una solución exacta en forma de cicloide (unidades ${m('G=c=M=1', 'G = c = M = 1')}):</p>
${E('r=\\tfrac R2(1+\\cos\\eta),\\qquad \\tau=\\sqrt{R^3/8}\\,(\\eta+\\sin\\eta)', 'r = (R/2)(1 + cos η), τ = √(R³/8)·(η + sen η)')}
<p>Llega al horizonte (${m('r=2M', 'r = 2M')}) y a la singularidad (${m('\\eta=\\pi', 'η = π')}) en un tiempo finito de su propio reloj. En el horizonte no nota nada especial.</p>
<h3>Los pulsos, según la nave</h3>
<p>Un pulso emitido en el tiempo ${m('t_e', 't_e')} desde ${m('r_e', 'r_e')} viaja hacia afuera siguiendo ${m('r^*-t=\\text{cte}', 'r* − t = constante')}, con la coordenada "tortuga"</p>
${E('r^*=r+2M\\ln\\!\\left(\\frac{r}{2M}-1\\right)', 'r* = r + 2M·ln(r/2M − 1)')}
<p>que se va a ${m('-\\infty', '−∞')} en el horizonte: los pulsos emitidos cada vez más cerca tardan cada vez más en salir, sin límite. Para una caída desde muy lejos, el estiramiento de cada pulso visto desde muy lejos es exactamente ${m('1+z=1/(1-\\sqrt{2M/r})', '1 + z = 1/(1 − √(2M/r))')}, y al final crece como ${m('e^{t/4M}', 'e^(t/4M)')}: cada ${m('4GM/c^3', '4GM/c³')} de tiempo de la nave, la luz llega ${m('e', 'e')} veces más estirada. Para 10 masas solares eso es 0,2 milisegundos: la imagen se apaga casi al instante.</p>
${box('Qué es exacto y qué no', '<p>La caída, los tiempos de llegada y el corrimiento son los exactos de Schwarzschild (sin giro). Se dibuja todo sobre una línea y la posición de los pulsos en vuelo usa las coordenadas de Schwarzschild. Un agujero con giro cambiaría los números, no la idea.</p>')}` });

S.push({ id: 'comparar', t: 'Comparador lado a lado', h: `
<p><b>Qué ves:</b> dos astros dibujados a la misma escala, apoyados en la misma línea, y sus números en una tabla. Si uno es tan chico que no se vería, aparece en una lupa con el aumento indicado.</p>
<h3>Las cuentas</h3>
<p>Con la masa ${m('M', 'M')} y el radio ${m('R', 'R')} de cada astro (de los datos de Anatomía):</p>
${E('\\bar\\rho=\\frac{M}{\\tfrac43\\pi R^3},\\qquad g=\\frac{GM}{R^2},\\qquad v_{esc}=\\sqrt{\\frac{2GM}{R}}', 'ρ = M/((4/3)πR³), g = GM/R², v_esc = √(2GM/R)')}
<p>Tu peso es lo que marcaría una balanza: ${m('70\\,\\text{kg}\\times g/9{,}81', '70 kg × g/9,81')}. Cuántos de uno entran en el otro es el cociente de volúmenes, ${m('(R_1/R_2)^3', '(R₁/R₂)³')}, sin contar los huecos que quedarían entre esferas.</p>
${box('Qué es exacto y qué no', '<p>Los radios son medios (los planetas que giran rápido son achatados). Para los tipos de estrella (enana roja, gigante, enana blanca, estrella de neutrones) se usan valores típicos. La velocidad de escape es la de Newton: para una estrella de neutrones la relatividad general la cambia bastante.</p>')}` });

S.push({ id: 'shell', t: 'Interfaz, cabina y menú', h: `
<p><b>Recorridos guiados:</b> desde el inicio o el botón "Recorridos" del menú, una tarjeta te lleva paso a paso por varias secciones: abre cada una, prepara la situación (una masa, una fecha, un caso real) y explica qué mirar. Podés achicarla, volver atrás o salir cuando quieras.</p>
<p>El botón ☰ abre el menú de secciones desde cualquier lugar. Al lado, la <b>cabina</b> muestra siempre un dato en vivo; al tocarla se despliegan los demás de esa sección y los cuadros por segundo. Cada "?" abre la explicación de ese número.</p>` });

S.push({ id: 'tecnica', t: 'Cómo está hecho el programa', h: `
<p><b>WebGL2 y shaders.</b> Las imágenes se calculan en la placa de video con pequeños programas que corren una vez por píxel, en paralelo. Por eso un celular puede trazar cientos de miles de rayos curvos por cuadro.</p>
<p><b>Render a demanda.</b> El agujero negro se dibuja a baja resolución mientras movés la cámara y se refina por bloques cuando te quedás quieto: fluido al moverse y nítido al mirar.</p>
<p><b>Hilos aparte.</b> Lo pesado (el laboratorio de marea) se calcula en un <i>Web Worker</i>, sin congelar la pantalla, con límite de tiempo y botón para cancelar.</p>
<p><b>Verificación.</b> Cada parte de la física tiene pruebas automáticas contra valores conocidos: el radio del horizonte y de la sombra, la parábola de Flamm, la última órbita estable, el período actual del Cangrejo, la frecuencia de GW170817, entre otros. La interfaz se prueba con toques reales simulados en tamaños de celular y de computadora.</p>` });

S.push({ id: 'fuentes', t: 'Fuentes y lecturas', h: `
<h3>Para aprender desde cero (gratis y legal)</h3>
<ul class="src2">
<li>${L('https://www.eftaylor.com/exploringblackholes/', 'Taylor, Wheeler y Bertschinger, <i>Exploring Black Holes</i> (2.ª ed.)')} — relatividad general con álgebra de secundario, publicada gratis por sus autores.</li>
<li>${L('https://arxiv.org/abs/gr-qc/9712019', 'Sean Carroll, apuntes de relatividad general (arXiv)')} — el siguiente paso, con tensores.</li>
<li>${L('https://arxiv.org/abs/0706.0622', 'Matt Visser, "The Kerr spacetime: a brief introduction"')} — todo sobre la métrica de Kerr.</li>
</ul>
<h3>Agujeros con giro y carga</h3>
<ul class="src2">
<li>${L('https://doi.org/10.1063/1.1704351', 'Newman et al. 1965, la métrica de un agujero con giro y carga')}.</li>
<li>${L('https://doi.org/10.1088/0264-9381/17/1/309', 'de Vries 2000, la sombra de un agujero de Kerr-Newman')}.</li>
</ul>
<h3>Relojes y relatividad</h3>
<ul class="src2">
<li>${L('https://doi.org/10.12942/lrr-2003-1', 'Ashby 2003, "Relativity in the Global Positioning System"')} — los +38 µs por día del GPS.</li>
<li>${L('https://doi.org/10.1086/151796', 'Bardeen, Press y Teukolsky 1972, órbitas alrededor de un agujero de Kerr')}.</li>
</ul>
<h3>Estrellas</h3>
<ul class="src2">
<li>${L('https://ui.adsabs.harvard.edu/abs/1992A%26AS...96..269S', 'Schaller et al. 1992, modelos de evolución de Ginebra')} — duraciones de cada etapa.</li>
<li>${L('https://arxiv.org/abs/astro-ph/0001295', 'Hurley, Pols y Tout 2000, fórmulas de evolución estelar')}.</li>
<li>${L('https://arxiv.org/abs/1809.01673', 'Cummings et al. 2018, relación masa inicial-final de las enanas blancas')}.</li>
</ul>
<h3>Ondas gravitacionales</h3>
<ul class="src2">
<li>${L('https://arxiv.org/abs/1602.03837', 'Abbott et al. 2016, "Observation of Gravitational Waves from a Binary Black Hole Merger"')} — GW150914.</li>
<li>${L('https://arxiv.org/abs/2009.01075', 'Abbott et al. 2020, GW190521')} — la fusión de 150 masas solares.</li>
<li>${L('https://arxiv.org/abs/0712.3541', 'Rezzolla et al. 2008, giro final')} y ${L('https://arxiv.org/abs/1206.3803', 'Barausse, Morozova y Rezzolla 2012, energía radiada')}.</li>
<li>${L('https://arxiv.org/abs/gr-qc/0512160', 'Berti, Cardoso y Will 2006, modos cuasinormales')} — el campaneo.</li>
</ul>
<h3>Interior de la Tierra</h3>
<ul class="src2">
<li>${L('https://doi.org/10.1016/0031-9201(81)90046-7', 'Dziewonski y Anderson 1981, "Preliminary reference Earth model"')} — el modelo PREM.</li>
<li>${L('https://ds.iris.edu/ds/products/emc-prem/', 'IRIS, PREM calculado capa por capa')} — la tabla para consultar.</li>
<li>${L('https://doi.org/10.1126/science.1233514', 'Anzellini et al. 2013, fusión del hierro en el borde del núcleo interno')} — 6230 ± 500 K.</li>
</ul>
<h3>Sistema solar</h3>
<ul class="src2">
<li>${L('https://ssd.jpl.nasa.gov/planets/approx_pos.html', 'JPL, "Approximate Positions of the Planets"')} — los elementos orbitales y sus cambios por siglo que usa la sección.</li>
<li>${L('https://astro.if.ufrgs.br/trigesf/position.html', 'Paul Schlyter, "How to compute planetary positions"')} — el cálculo paso a paso, incluida la Luna.</li>
</ul>
<h3>Agujero negro, órbitas y discos</h3>
<ul class="src2">
<li>${L('https://doi.org/10.1103/PhysRevLett.11.237', 'Kerr 1963, Physical Review Letters')} — la solución con giro.</li>
<li>${L('https://doi.org/10.1086/151796', 'Bardeen, Press y Teukolsky 1972, ApJ')} — órbitas circulares, ISCO, observadores ZAMO.</li>
<li>${L('https://doi.org/10.1086/152990', 'Page y Thorne 1974, ApJ')} — brillo del disco relativista.</li>
<li>${L('https://ui.adsabs.harvard.edu/abs/1979A%26A....75..228L', 'Luminet 1979, A&A')} — primera imagen calculada de un agujero con disco.</li>
<li>${L('https://doi.org/10.1038/physci229177a0', 'Penrose y Floyd 1971, Nature')} — sacar energía del giro.</li>
<li>${L('https://doi.org/10.3847/2041-8213/ab0ec7', 'Event Horizon Telescope 2019, ApJL')} — la imagen de M87*.</li>
<li>${L('https://doi.org/10.1038/333523a0', 'Rees 1988, Nature')} — destrucción de estrellas por marea.</li>
<li>${L('https://arxiv.org/abs/2004.07187', 'GRAVITY 2020, A&A')} — precesión de la órbita de S2.</li>
<li>${L('https://arxiv.org/abs/1106.6084', 'Leinhardt y Stewart 2012, ApJ')} — resultados de choques entre cuerpos dominados por la gravedad.</li>
</ul>
<h3>Anatomía</h3>
<ul class="src2">
<li>${L('https://doi.org/10.1016/0031-9201(81)90046-7', 'Dziewonski y Anderson 1981 (PREM)')} — modelo de referencia de la Tierra.</li>
<li>${L('https://doi.org/10.1038/s41586-023-05935-7', 'Briaud et al. 2023, Nature')} — núcleo sólido de la Luna.</li>
<li>${L('https://doi.org/10.1038/s41586-025-09361-9', 'Bi et al. 2025, Nature')} — núcleo interno sólido de Marte.</li>
<li>${L('https://doi.org/10.1029/2018GL081135', 'Genova et al. 2019, GRL')} — núcleo de Mercurio.</li>
<li>${L('https://arxiv.org/abs/2103.01504', 'Margot et al. 2021')} — momento de inercia de Venus.</li>
<li>${L('https://doi.org/10.3847/PSJ/ac7ec8', 'Militzer et al. 2022, PSJ')} — núcleo diluido de Júpiter.</li>
<li>${L('https://arxiv.org/abs/2104.13385', 'Mankovich y Fuller 2021')} — núcleo difuso de Saturno por sus anillos.</li>
<li>${L('https://doi.org/10.1038/s41586-024-08442-5', 'Park et al. 2025, Nature')} — Ío sin océano de magma.</li>
<li>${L('https://escholarship.org/uc/item/3r5327vw', 'Petricca et al. 2025, Nature')} — Titán sin océano global.</li>
<li>${L('https://ui.adsabs.harvard.edu/abs/2016GeoRL..43.5653C', 'Čadek et al. 2016, GRL')} — océano y corteza de Encélado.</li>
<li>${L('https://eos.org/articles/thats-no-moon-its-an-ocean-world', 'Eos 2024 sobre Lainey et al.')} — océano joven de Mimas.</li>
<li>${L('https://arxiv.org/abs/1908.07284', 'Zannoni et al. 2020')} — interior de Dione.</li>
<li>${L('https://pmc.ncbi.nlm.nih.gov/articles/PMC10078161', 'Castillo-Rogez et al. 2023')} — lunas de Urano.</li>
<li>${L('https://doi.org/10.1126/sciadv.adi9201', 'Nimmo y Brown 2023, Science Advances')} — interior de Eris.</li>
<li>${L('https://ui.adsabs.harvard.edu/abs/2016Natur.537..515P/abstract', 'Park et al. 2016, Nature')} — Ceres.</li>
<li>${L('https://pmc.ncbi.nlm.nih.gov/articles/PMC7375145', 'Elkins-Tanton et al. 2020')} — Psique.</li>
<li>${L('https://pmc.ncbi.nlm.nih.gov/articles/PMC7544499', 'Scheeres et al. 2020, Science Advances')} — Bennu.</li>
<li>${L('https://doi.org/10.1126/science.272.5266.1286', 'Christensen-Dalsgaard et al. 1996, Science')} — interior del Sol por heliosismología.</li>
</ul>
<h3>Estrellas de neutrones</h3>
<ul class="src2">
<li>${L('https://arxiv.org/abs/1805.00837', 'Un paseo corto por la física de las estrellas de neutrones (arXiv)')} — capas, corteza y núcleo.</li>
<li>${L('https://arxiv.org/abs/2401.14930', 'Mediciones de estrellas de neutrones en la era multimensajero (arXiv)')} — NICER, masas y radios.</li>
<li>${L('https://arxiv.org/abs/2207.05124', 'Romani et al. 2022')} — PSR J0952−0607, 2,35 M☉.</li>
<li>${L('https://doi.org/10.1086/339511', 'Beloborodov 2002, ApJL')} — curvatura de la luz cerca de la estrella.</li>
<li>${L('https://doi.org/10.1086/431543', 'Lattimer y Schutz 2005, ApJ')} — momento de inercia.</li>
<li>${L('https://arxiv.org/abs/1710.05832', 'LIGO y Virgo 2017, GW170817')} — el choque de dos estrellas de neutrones.</li>
<li>${L('https://ui.adsabs.harvard.edu/abs/2017Natur.551...80K', 'Kasen et al. 2017, Nature')} — la kilonova y sus elementos.</li>
<li>${L('https://arxiv.org/abs/1710.05875', 'Côté et al. 2018')} — cuánto oro y europio fabricó.</li>
<li>${L('https://arxiv.org/abs/astro-ph/0503030', 'Palmer et al. 2005, Nature')} — la ráfaga gigante de SGR 1806−20.</li>
<li>${L('https://www.aanda.org/articles/aa/abs/2021/03/aa39044-20/aa39044-20.html', 'Espinoza et al. 2021, A&A')} — saltos de giro del púlsar de Vela.</li>
</ul>
<p class="note">Los enlaces llevan al artículo o a su resumen. Muchos se pueden leer completos y gratis en arXiv.</p>` });

// ─── Interfaz ─────────────────────────────────────────────────────────────
let built = false;
function build() {
  $('#aboutToc').innerHTML = S.map((s, i) => `<button data-a="${s.id}">${i ? i + '. ' : ''}${s.t}</button>`).join('');
  $('#aboutBody').innerHTML = S.map((s, i) => `<section id="ab-${s.id}"><h2>${i ? i + '. ' : ''}${s.t}</h2>${s.h}</section>`).join('');
  built = true; renderMath();
}
let katexTry = false;
function renderMath() {
  if (window.katex) {
    for (const el of document.querySelectorAll('#aboutBody [data-tex]')) { if (el.dataset.done) continue; try { window.katex.render(el.dataset.tex, el, { displayMode: el.classList.contains('eq'), throwOnError: false, output: 'html' }); el.dataset.done = 1; } catch (e) { /* queda el texto simple */ } }
    return;
  }
  if (katexTry) return; katexTry = true;
  const base = window.RAO_KATEX_BASE || 'https://cdnjs.cloudflare.com/ajax/libs/KaTeX/0.16.9/';
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = base + 'katex.min.css'; document.head.appendChild(l);
  const s = document.createElement('script'); s.src = base + 'katex.min.js'; s.onload = renderMath; s.onerror = () => { const n = document.createElement('p'); n.className = 'note offnote'; n.textContent = 'Sin conexión para dibujar las fórmulas: se muestran como texto simple.'; $('#aboutBody').prepend(n); }; document.head.appendChild(s);
}
function open(target) {
  if (!built) build();
  window.ABOUT_OPEN = true; $('#about').hidden = false;
  if (target) { const el = $('#ab-' + target); if (el) el.scrollIntoView(); }
}
function close() { window.ABOUT_OPEN = false; $('#about').hidden = true; if (window.__sim) window.__sim.markDirty(); }
$('#aboutToc').addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (!b) return; $('#ab-' + b.dataset.a).scrollIntoView({ behavior: 'smooth' }); if (innerWidth < 860) $('#aboutToc').classList.remove('open'); });
$('#aboutTocBtn').addEventListener('click', () => $('#aboutToc').classList.toggle('open'));
window.ABOUT_UI = { open, close, sections: S, metrics: () => { const st = $('#aboutBody').scrollTop, secs = [...document.querySelectorAll('#aboutBody section')]; let cur = secs[0]; for (const s of secs) if (s.offsetTop - 80 <= st) cur = s; return [['Leyendo', cur ? cur.querySelector('h2').textContent : '—'], ['Fórmulas', window.katex ? 'dibujadas' : 'texto simple']]; } };
})();
