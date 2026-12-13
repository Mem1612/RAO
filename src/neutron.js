// Sección Estrellas de neutrones: de la supergigante a cada final posible, en 3D, y parado en la superficie.
(function () {
'use strict';
const $ = (s) => document.querySelector(s);
const N = window.NSPhys;
const fmt = (x, d = 0) => x.toLocaleString('es-AR', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const sci = (x, d = 1) => { if (!isFinite(x)) return '—'; if (x === 0) return '0'; const e = Math.floor(Math.log10(Math.abs(x))); if (e >= -2 && e < 5) return fmt(x, Math.max(0, d + 1 - Math.max(e, 0))); return fmt(x / 10 ** e, d) + ' × 10' + String(e).replace(/-/, '⁻').replace(/\d/g, (k) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[k]); };
const tfmt = (y) => { const s = y * N.yr; if (s < 1) return fmt(s * 1000, 0) + ' ms'; if (s < 120) return fmt(s, 1) + ' s'; if (s < 7200) return fmt(s / 60, 0) + ' min'; if (s < 172800) return fmt(s / 3600, 0) + ' h'; if (y < 2) return fmt(s / 86400, 0) + ' días'; if (y < 1e6) return fmt(y, 0) + ' años'; if (y < 1e9) return fmt(y / 1e6, 1) + ' millones de años'; return fmt(y / 1e9, 1) + ' mil millones de años'; };

// ─── Fases ────────────────────────────────────────────────────────────────
// t es un parámetro 0..1 de la línea de tiempo de la fase; cada fase traduce t a su tiempo real.
const PH = [
  { id: 'gig', n: 'Supergigante', span: [1e7, 1 / 365], dir: -1, unit: 'antes del colapso',
    text: (t) => { const y = PH[0].years(t); const sh = y > 1e6 ? 'hidrógeno en el núcleo' : y > 1e3 ? 'helio' : y > 1 ? 'carbono' : y > 0.5 ? 'neón y oxígeno' : 'silicio → hierro';
      return `Faltan ${tfmt(y)} para el colapso. Está fusionando <b>${sh}</b>. Cada combustible nuevo rinde menos energía y dura muchísimo menos: el hidrógeno dura millones de años, el silicio un día.`; },
    why: 'Solo las estrellas de más de unas 8 masas solares llegan a fusionar hasta hierro. El hierro es el núcleo atómico más estable: fusionarlo no da energía, la consume. Cuando el núcleo de hierro supera ≈1,4 masas solares, nada lo sostiene.' },
  { id: 'col', n: 'Colapso', span: [0, 0.5], unit: 's', lin: true,
    text: (t) => { const s = t * 0.5; return s < 0.25 ? `Hace ${fmt(s * 1000)} ms empezó la caída. El núcleo de hierro, del tamaño de la Tierra, cae sobre sí mismo a casi un cuarto de la velocidad de la luz. Los electrones se meten en los protones y los vuelven neutrones, soltando neutrinos.` : `Rebote: la materia llegó a la densidad de un núcleo atómico (2,7 × 10¹⁴ g/cm³) y se volvió casi incompresible. La caída rebota y lanza una onda de choque hacia afuera.`; },
    why: 'La caída dura décimas de segundo porque el tiempo de caída libre depende solo de la densidad: a 10⁹ g/cm³ es del orden de 0,1 s. Se liberan ≈3 × 10⁵³ erg, y el 99 % se va en neutrinos: en 1987, detectores en Japón, EE. UU. y Rusia atraparon unos 24 de la supernova 1987A.' },
  { id: 'sn', n: 'Supernova', span: [1 / 365 / 24, 1000], unit: 'después del colapso',
    text: (t) => { const y = PH[2].years(t), rkm = 1e4 * y * N.yr; return `Pasaron ${tfmt(y)}. La envoltura sale despedida a ≈10 000 km/s y ya mide ${sci(rkm)} km. ${y < 0.05 ? 'Todavía está a oscuras por dentro: la luz tarda en salir.' : y < 1 ? 'Brilla tanto como una galaxia entera durante semanas.' : 'Queda un remanente de gas en expansión, como la Nebulosa del Cangrejo (de la supernova del año 1054).'}`; },
    why: 'La onda de choque se frena en las capas que caen; los neutrinos que salen del centro la recalientan y la empujan. Los elementos del medio de la tabla periódica que tenía la estrella quedan esparcidos: de ahí viene buena parte del oxígeno, el calcio y el hierro de tu cuerpo.' },
  { id: 'nac', n: 'Recién nacida', span: [0, 60], unit: 's', lin: true,
    text: (t) => { const s = t * 60, R = NS.d.R * (1 + 3 * Math.exp(-s / 6)), T = 1e11 * Math.exp(-s / 20) + 1e10; return `A ${fmt(s, 1)} s mide ≈${fmt(R)} km y está a ${sci(T)} K. Se encoge mientras los neutrinos le sacan el calor desde adentro.`; },
    why: 'Recién formada es una "proto-estrella de neutrones": caliente, inflada y rica en electrones. Los neutrinos tardan unos segundos en salir porque hasta ellos chocan con materia tan densa. Al enfriarse se contrae hasta su radio final y termina de volverse neutrones.' },
  { id: 'pul', n: 'Púlsar', span: [1, 1e7], unit: 'de edad',
    text: (t) => { const y = PH[4].years(t), s = N.spin(NS.P0, NS.B, y); return `Tiene ${tfmt(y)}. Gira cada ${pfmt(s.P)} y se frena ${sci(s.Pd)} segundos por segundo. Sus haces barren el espacio como un faro.${s.dead ? ' <b>Ya cruzó la "línea de la muerte": dejó de emitir en radio.</b>' : ''}`; },
    why: 'Conservó el giro de la estrella gigante al encogerse (como una patinadora que cierra los brazos) y su campo magnético se concentró billones de veces. Un imán que gira irradia energía: eso la frena. Los haces salen de los polos magnéticos; si uno apunta a la Tierra en cada vuelta, vemos un pulso.' },
  { id: 'fin', n: 'Final', span: [0, 1], unit: '' },
];
const ENDS = {
  enfriar: { n: 'Enfriarse sola', span: [1e5, 1e10],
    text: (t) => { const y = years(ENDS.enfriar.span, t), s = N.spin(NS.P0, NS.B, y); return `Tiene ${tfmt(y)}. Gira cada ${pfmt(s.P)}, su superficie está a ${sci(N.Tsurf(y))} K ${s.dead ? 'y ya no emite en radio' : 'y todavía emite en radio'}.`; },
    why: 'Sin nada que la alimente, se apaga de a poco: primero la enfrían los neutrinos del interior, después de unos 100 000 años la luz de su superficie. No puede apagarse del todo ni colapsar: la presión de los neutrones la sostiene para siempre.' },
  magnetar: { n: 'Magnetar', span: [1, 1e5],
    text: (t) => { const y = years(ENDS.magnetar.span, t), s = N.spin(NS.P0, 1e15, y); return `Tiene ${tfmt(y)}. Con un campo de 10¹⁵ G se frenó a un giro cada ${pfmt(s.P)}. ${y > 100 && y < 3e4 ? 'Cada tanto la corteza se rompe y suelta una ráfaga de rayos gamma.' : ''}`; },
    why: 'Si nace girando muy rápido, el movimiento del plasma puede amplificar el campo hasta 10¹⁴ a 10¹⁵ G. El campo es tan fuerte que tensiona la corteza hasta romperla: "estrellamotos". El 27 de diciembre de 2004, SGR 1806−20 soltó en 0,2 s una energía de ≈2 × 10⁴⁶ erg y por un momento fue más brillante que la Luna llena en rayos gamma.' },
  choque: { n: 'Choque con otra', span: [-100, 1.2e6], lin: false,
    text: (t) => mergerText(t), why: 'Dos estrellas de neutrones en órbita pierden energía emitiendo ondas gravitacionales y se acercan en espiral. Al chocar, parte de la materia sale despedida rica en neutrones: los núcleos atrapan neutrones tan rápido (proceso r) que forman los elementos más pesados, como oro, platino y uranio. Su radiactividad hace brillar la "kilonova".' },
  tragar: { n: 'Tragar materia', span: [0, 1e9],
    text: (t) => accText(t), why: 'Si tiene una estrella compañera cercana, le roba gas que forma un disco. El gas que cae trae momento angular y la acelera hasta girar cientos de veces por segundo (un "púlsar de milisegundos" reciclado). También suma masa: si supera la masa máxima que la materia de neutrones puede sostener, colapsa en un agujero negro.' },
};
const pfmt = (P) => P < 1 ? fmt(P * 1000, P < 0.01 ? 2 : 1) + ' ms' : fmt(P, 2) + ' s';
function years(span, t) { return span[0] <= 0 ? span[0] + (span[1] - span[0]) * t : Math.exp(Math.log(span[0]) + (Math.log(span[1]) - Math.log(span[0])) * t); }
PH.forEach((p) => { p.years = (t) => p.dir === -1 ? Math.exp(Math.log(p.span[0]) + (Math.log(p.span[1]) - Math.log(p.span[0])) * t) : p.lin ? (p.span[0] + (p.span[1] - p.span[0]) * t) / (p.unit === 's' ? N.yr : 1) : years(p.span, t); });

// ─── Estado ───────────────────────────────────────────────────────────────
const NS = { open: false, ph: 4, end: 'enfriar', t: 0.3, play: true, speed: 1, M: 1.4, eos: 'media', B: 1e12, P0: 0.02, surf: false, h: 1000,
  yaw: 0.6, pitch: 0.35, dist: 4, fps: 0, last: 0, glitches: [], sound: false, d: null, flash: 0 };
NS.d = N.derived(NS.M, NS.eos);
function mergerTau(t) { // t 0..0,45: espiral (−100 s → 0); 0,45..1: después (0 → 14 días, log)
  if (t < 0.45) { const u = t / 0.45; return -100 * Math.pow(1 - u, 1.6); }
  const u = (t - 0.45) / 0.55; return Math.exp(Math.log(1e-3) + (Math.log(1.2e6) - Math.log(1e-3)) * u);
}
function mergerText(t) {
  const tau = mergerTau(t), Mc = mc();
  if (tau < 0) { const f = N.chirpF(-tau, Mc), a = N.separation(-tau, 2 * NS.M, Mc); return `Faltan ${fmt(-tau, 1)} s. Separación ≈${fmt(a)} km; la onda gravitacional vibra a ${fmt(f)} Hz y sube (el "chirp"). Giran ${fmt(f / 2, 1)} vueltas por segundo.`; }
  const Mrem = 2 * NS.M - 0.04, mm = NS.d.Mmax;
  const fate = Mrem > 1.2 * mm ? 'colapsa casi enseguida en un agujero negro' : Mrem > mm ? 'queda una estrella de neutrones "hipermasiva" sostenida por su giro, que colapsa en un agujero negro en menos de un segundo o minutos' : 'queda una estrella de neutrones estable y muy pesada';
  if (tau < 2) return `${fmt(tau, 2)} s después del choque: ${fate} (${fmt(Mrem, 2)} M☉ contra un máximo de ${fmt(mm, 2)} M☉ en este modelo). ${tau > 1.7 ? 'A los 1,7 s, en GW170817 llegó un destello de rayos gamma.' : ''}`;
  return `${tfmt(tau / N.yr)} después: la nube de ≈0,03-0,05 M☉ expulsada se expande a 10-30 % de la velocidad de la luz y brilla por radiactividad: primero azul (elementos livianos), después roja e infrarroja (lantánidos, que atrapan la luz).`;
}
function accYears(t) { return years(ENDS.tragar.span[0] ? ENDS.tragar.span : [1e3, 1e9], t); }
function accState(t) { const y = Math.exp(Math.log(1e3) + (Math.log(1e9) - Math.log(1e3)) * t), Mdot = 1e-9; const M = NS.M + Mdot * y, P = Math.max(0.0014, 0.5 / (1 + y / 2e5)); return { y, M, P, bh: M > NS.d.Mmax }; }
function accText(t) { const s = accState(t); return s.bh ? `A los ${tfmt(s.y)} ya sumó ${fmt(s.M - NS.M, 2)} M☉ y pasó la masa máxima (${fmt(NS.d.Mmax, 2)} M☉): <b>colapsó en un agujero negro</b>.` : `Tiene la compañera hace ${tfmt(s.y)}: ya sumó ${fmt(s.M - NS.M, 3)} M☉ y gira cada ${pfmt(s.P)}.`; }
const mc = () => Math.pow(NS.M * NS.M, 3 / 5) / Math.pow(2 * NS.M, 1 / 5);
const phase = () => PH[NS.ph];
const ending = () => ENDS[NS.end];

// ─── WebGL ────────────────────────────────────────────────────────────────
const cv = $('#nsC'), ov = $('#nsO');
let gl, prog, U = {}, vao;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;
const FS = `#version 300 es
precision highp float;
uniform vec2 uRes, uOff; uniform mat3 uCam; uniform float uDist, uTime;
uniform int uMode, uScene; uniform float uT, uR, uTemp, uSpin, uIncl, uBeam, uShell, uSep, uFlash, uCut, uBH, uH, uU, uDisk, uComp, uNeb, uTide;
uniform float uSR[8]; uniform vec3 uSC[8]; uniform int uSN;
out vec4 o;
float h3(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n3(p); p*=2.03; a*=.5; } return s; }
vec3 bb(float T){ T = clamp(T, 1000., 40000.); float t = T/100.; vec3 c;
  c.r = t<=66. ? 1. : clamp(1.293*pow(t-60.,-.1332),0.,1.);
  c.g = t<=66. ? clamp(.39*log(t)-.6318,0.,1.) : clamp(1.13*pow(t-60.,-.0755),0.,1.);
  c.b = t>=66. ? 1. : (t<=19. ? 0. : clamp(.5432*log(t-10.)-1.196,0.,1.)); return c; }
vec3 stars(vec3 d){ vec3 q = d*180.; float s = pow(h3(floor(q)), 60.)*1.6; return vec3(.02,.025,.04) + vec3(s)*vec3(1.,.95,.9); }
bool sph(vec3 ro, vec3 rd, vec3 c, float r, out float t0, out float t1){ vec3 oc = ro-c; float b = dot(oc,rd), cc = dot(oc,oc)-r*r, D = b*b-cc; if (D<0.) return false; float s = sqrt(D); t0 = -b-s; t1 = -b+s; return t1>0.; }
// haz cónico a lo largo de un eje: brillo por distancia angular
float beam(vec3 ro, vec3 rd, vec3 ax){ float acc = 0.; for (int i=0;i<24;i++){ float t = float(i)*0.35+0.2; vec3 p = ro+rd*t; float r = length(p); if (r<uR) continue; float ca = abs(dot(normalize(p), ax)); acc += smoothstep(.93,.995,ca)*exp(-r*.25)*.35; } return acc; }
vec3 starCol(vec3 p, vec3 n, float T, float spin){ float c = cos(spin), s = sin(spin); vec3 q = vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z);
  vec3 col = bb(T)*(0.85+0.3*fbm(q*7./uR)); return col; }
vec3 cutShell(vec3 p, float r){ int li = uSN-1; for (int i=0;i<8;i++){ if (i>=uSN) break; if (r<=uSR[i]) { li=i; break; } } vec3 c = uSC[li]*(0.85+0.25*fbm(p*9.)); for (int i=0;i<8;i++){ if (i>=uSN-1) break; c = mix(c, vec3(.05), (1.-smoothstep(0., fwidth(r)*1.4, abs(r-uSR[i])))*.8); } return c; }

// vista parado en la superficie (Schwarzschild): integra cada rayo hacia atrás en su plano
vec3 surface(vec2 q){
  vec3 d = normalize(vec3(q.x*.9, q.y*.9+0.15, -1.)); d = uCam*d;    // y = vertical local
  float r0 = 1. + uH;                    // en radios de la estrella
  float rs = uU;                         // rs/R
  float cb = d.y, sb = sqrt(max(1.-cb*cb,1e-6));
  // u = 1/r, du/dphi inicial: du/dphi = -cot(beta)/r0
  float u = 1./r0, du = -sqrt(max(1.-rs/r0,0.))*(cb/sb)/r0, phi = 0.; float h = 0.02;
  bool hit = false; bool esc = false;
  for (int i=0;i<500;i++){
    // d²u/dφ² = -u + 1,5 rs u² (en unidades de R)
    float a1 = -u + 1.5*rs*u*u;
    float k1u = du, k1d = a1;
    float u2 = u+.5*h*k1u, d2 = du+.5*h*k1d; float a2 = -u2+1.5*rs*u2*u2;
    float u3 = u+.5*h*d2, d3 = du+.5*h*a2; float a3 = -u3+1.5*rs*u3*u3;
    float u4 = u+h*d3, d4 = du+h*a3; float a4 = -u4+1.5*rs*u4*u4;
    u += h*(k1u+2.*d2+2.*d3+d4)/6.; du += h*(k1d+2.*a2+2.*a3+a4)/6.; phi += h;
    if (u >= 1.) { hit = true; break; }
    if (u <= 0.002) { esc = true; break; }
    h = clamp(0.03*(1.-u)+0.004, 0.004, 0.06);
  }
  vec3 hd = normalize(vec3(d.x, 0., d.z)+1e-5);
  if (hit) {
    // punto del suelo: ángulo phi desde los pies, en la dirección horizontal hd
    vec3 up = vec3(0.,1.,0.); vec3 gp = cos(phi)*up + sin(phi)*hd;
    vec3 col = vec3(.55,.6,.7)*(0.6+0.5*fbm(gp*40.));
    float gx = fract(phi*180./3.14159/10.); float grid = 1.-smoothstep(0.,.025,min(gx,1.-gx));
    col = mix(col, vec3(.95,.8,.5), grid*.7);
    float cap = smoothstep(.97,.995, dot(gp, normalize(vec3(0.,cos(.6),sin(.6)))));
    col += bb(uTemp*3.)*cap*1.5;
    col *= bb(uTemp)*1.2;
    float fade = exp(-phi*.15); col *= .45+.55*fade;
    return col;
  }
  return stars(d) + vec3(.03,.035,.06)*pow(max(d.y,0.),.5);
}

void main(){
  vec2 fc = gl_FragCoord.xy - uOff; vec2 q = (2.*fc - uRes)/min(uRes.x,uRes.y);
  if (uMode==1){ o = vec4(surface(q),1.); return; }
  vec3 ro = uCam*vec3(0.,0.,uDist), rd = uCam*normalize(vec3(q*.6,-1.));
  vec3 col = stars(rd);
  float t0, t1, tb = 1e9; vec3 acc = vec3(0.);
  // nube / cáscara de supernova o kilonova
  if (uShell > 0.) { float a0, a1; if (sph(ro, rd, vec3(0.), uShell, a0, a1)) { float th = 0.; for (int i=0;i<18;i++){ float t = mix(max(a0,0.), a1, (float(i)+.5)/18.); vec3 p = ro+rd*t; float r = length(p)/uShell; float shell = uScene==2 ? exp(-pow((r-.9)/.08,2.)) : exp(-r*r*3.);
      float fb = fbm(p/uShell*5.+uTime*.015); float fil = pow(1.-abs(fb*2.-1.), 5.); th += shell*(.15+1.6*fil)*(a1-a0)/18.; }
      vec3 sc = uScene==2 ? mix(mix(vec3(1.,.45,.25), vec3(.5,.85,.6), fbm(rd*7.)), vec3(.45,.65,1.), fbm(rd*3.+4.)) : mix(vec3(1.,.25,.1), vec3(.4,.6,1.), clamp(uFlash,0.,1.));
      acc += sc*th*(uScene==2 ? 1.2/uShell : 2./uShell); } }
  // disco de acreción y compañera
  if (uDisk > 0.) { float tp = -ro.y/rd.y; if (tp>0.) { vec3 p = ro+rd*tp; float r = length(p.xz); if (r>uR*1.3 && r<uDisk) { float k = pow(uR*1.3/r, .75); acc += bb(9000.+18000.*k)*k*1.4*(0.7+.5*fbm(vec3(p.xz*3., uTime*.3))); tb = tp; } } }
  if (uComp > 0.) { vec3 cc = vec3(uComp*3.2, 0., 0.); if (sph(ro, rd, cc, uComp, t0, t1) && t0<tb) { vec3 p = ro+rd*t0, n = normalize(p-cc); col = bb(5200.)*(0.55+0.45*max(dot(n, normalize(-cc)),0.)+0.2*fbm(p*3.)); tb = t0; }
    for (int i=0;i<20;i++){ float f = float(i)/19.; vec3 s = mix(cc-vec3(uComp,0.,0.), vec3(uR*2.,0.,uR*1.5), f); vec3 w = s-ro; float tt = dot(w,rd); if (tt<0.||tt>tb) continue; float dd = length(w-rd*tt); acc += bb(7000.)*exp(-dd*dd/(0.012+0.04*f))*.08; } }
  // dos estrellas en espiral
  if (uScene==3 && uSep > 0.) { vec3 axd = vec3(cos(uSpin),0.,sin(uSpin)); float st = 1.+uTide; for (int k=0;k<2;k++){ float sg = k==0 ? 1. : -1.; vec3 c = sg*.5*uSep*axd;
      vec3 o2 = ro-c; vec3 roE = o2 + axd*dot(o2,axd)*(1./st-1.), rdE = rd + axd*dot(rd,axd)*(1./st-1.); float aa = dot(rdE,rdE), bb2 = dot(roE,rdE), cc2 = dot(roE,roE)-uR*uR, DD = bb2*bb2-aa*cc2;
      if (DD>0.) { t0 = (-bb2-sqrt(DD))/aa; } else { t0 = -1.; }
      if (t0>0. && t0<tb) { vec3 p = ro+rd*t0; vec3 n = normalize(roE+rdE*t0); col = bb(uTemp)*(0.7+0.4*fbm(p*6.))*(0.6+0.4*n.y*.5+.4); tb = t0; } } }
  // estrella central
  else if (uR > 0.) {
    if (uBH > 0.) { if (sph(ro, rd, vec3(0.), uR, t0, t1)) { col = vec3(0.); tb = t0; } float b = length(cross(ro, rd)); acc += vec3(1.,.6,.3)*exp(-pow((b-uR*1.5)/(uR*.12),2.))*.8; }
    else if (sph(ro, rd, vec3(0.), uR, t0, t1)) {
      vec3 p = ro+rd*t0;
      bool cut = uCut > .5 && p.x > 0. && p.z > 0.;
      if (!cut) { vec3 n = normalize(p); col = starCol(p, n, uTemp, uSpin)*(0.55+0.45*max(dot(n,-rd),0.)); tb = t0;
        // casquetes polares magnéticos calientes
        vec3 ax = vec3(sin(uIncl)*cos(uSpin), cos(uIncl), sin(uIncl)*sin(uSpin)); float cp = abs(dot(n, ax)); col += bb(uTemp*2.5)*smoothstep(.96,.99,cp)*uBeam; }
      else { float tx = rd.x<0. ? -ro.x/rd.x : 1e9, tz = rd.z<0. ? -ro.z/rd.z : 1e9, te = min(tx,tz);
        if (te < t1) { vec3 pc = ro+rd*te; col = cutShell(pc/uR, length(pc)/uR)*(tx<tz ? .95 : .8); tb = te; }
        else col = stars(rd); }
      col += bb(uTemp)*uFlash;
    }
    if (uBeam > 0.) { vec3 ax = vec3(sin(uIncl)*cos(uSpin), cos(uIncl), sin(uIncl)*sin(uSpin)); acc += vec3(.55,.75,1.)*beam(ro, rd, ax)*uBeam; }
  }
  if (uNeb > 0.) { float n0, n1; if (sph(ro, rd, vec3(0.), 2.6, n0, n1)) { float acn = 0.; for (int i=0;i<20;i++){ float t = mix(max(n0,0.), min(n1,tb), (float(i)+.5)/20.); vec3 p = ro+rd*t;
      float tor = length(vec2(length(p.xz)-1.5, p.y)); float jet = exp(-length(p.xz)*length(p.xz)*18.)*step(.6, abs(p.y))*exp(-abs(p.y)*.6);
      acn += (exp(-tor*tor*9.)*(0.5+fbm(p*3.+uTime*.05)) + jet*1.5)*(min(n1,tb)-max(n0,0.))/20.; }
    acc += vec3(.55,.7,1.)*acn*.35*uNeb; } }
  // brillo cerca del centro (neutrinos, fusión)
  float bclose = length(cross(ro, rd)); acc += vec3(.6,.8,1.)*uFlash*exp(-bclose*bclose*.8)*.6;
  o = vec4(col + acc, 1.);
}`;
function initGL() {
  gl = cv.getContext('webgl2', { antialias: false }); if (!gl) return false;
  const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
  prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  for (const n of ['uRes', 'uOff', 'uCam', 'uDist', 'uTime', 'uMode', 'uScene', 'uT', 'uR', 'uTemp', 'uSpin', 'uIncl', 'uBeam', 'uShell', 'uSep', 'uFlash', 'uCut', 'uBH', 'uH', 'uU', 'uDisk', 'uComp', 'uNeb', 'uTide', 'uSR', 'uSC', 'uSN']) U[n] = gl.getUniformLocation(prog, n);
  vao = gl.createVertexArray(); gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  return true;
}
function camM() { const cy = Math.cos(NS.yaw), sy = Math.sin(NS.yaw), cp = Math.cos(NS.pitch), sp = Math.sin(NS.pitch);
  const Ry = [cy, 0, sy, 0, 1, 0, -sy, 0, cy], Rx = [1, 0, 0, 0, cp, -sp, 0, sp, cp]; const r = [];
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += Ry[i * 3 + k] * Rx[k * 3 + j]; r.push(s); } return r; }
const SG = [[.0002, '#d8dde6'], [.0006, '#b7a8ff'], [.0015, '#7fd0ff'], [.003, '#a0ffb0'], [.008, '#ffe080'], [.05, '#ffc070'], [1, '#ff7030']];
const hex = (h) => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
// capas de la supergigante con grosor visible (no a escala)
const SGV = (() => { const t = SG.map((x, i) => Math.max(x[0] - (i ? SG[i - 1][0] : 0), 0)); const t2 = t.map((x) => Math.min(Math.max(x, 0.07), 0.45)); const s = t2.reduce((a, b) => a + b, 0); let a = 0; return t2.map((x) => (a += x / s)); })();
function scene(now) {
  const time = (now - NS.t0) / 1000, ph = phase(), t = NS.t, o = {
    uScene: 0, uR: 1, uTemp: 6000, uSpin: 0, uIncl: 0.5, uBeam: 0, uShell: 0, uSep: 0, uFlash: 0, uCut: 0, uBH: 0, uDisk: 0, uComp: 0, sn: 0, lab: '' };
  if (NS.surf) return o;
  if (ph.id === 'gig') { const y = ph.years(t); o.uR = 1.3; o.uTemp = 3500; o.uCut = 1; o.sn = 7; o.burn = y; o.lab = 'Capas agrandadas: el núcleo de hierro mide ≈1/100 000 del radio de la estrella'; }
  else if (ph.id === 'col') { const s = t * 0.5; o.uR = 1.3; o.uCut = 1; o.sn = 7; o.uTemp = 3500; o.core = s < 0.25 ? 1 - 0.9 * (s / 0.25) ** 2 : 0.1; o.uFlash = s > 0.24 ? Math.exp(-(s - 0.25) * 12) * 1.5 : 0; o.lab = s < 0.25 ? 'El núcleo cae: zoom al centro de la estrella' : 'Rebote y estallido de neutrinos'; }
  else if (ph.id === 'sn') { const y = ph.years(t); o.uScene = 2; o.uR = 0.05; o.uTemp = 30000; o.uShell = 0.4 + 2.2 * Math.min(1, t * 1.1); o.uFlash = Math.max(0, 1 - t * 3) * 0.6; o.lab = 'Escala: el borde de la nube está a ' + sci(1e4 * y * N.yr) + ' km'; }
  else if (ph.id === 'nac') { const s = t * 60; o.uR = 0.6 * (1 + 3 * Math.exp(-s / 6)) / 4 + 0.45; o.uTemp = 26000; o.uFlash = Math.exp(-s / 8) * 0.9; o.lab = 'Radio real: ' + fmt(NS.d.R * (1 + 3 * Math.exp(-s / 6))) + ' km'; }
  else if (ph.id === 'pul') { const y = ph.years(t), sp = N.spin(NS.P0, NS.B, y); o.uR = 0.5; o.uTemp = N.Tsurf(y); o.uBeam = sp.dead ? 0 : 1; o.uSpin = visSpin(sp.P, time); o.P = sp.P; o.uFlash = NS.flash * 0.5; o.uNeb = sp.dead ? 0 : Math.max(0, 1 - Math.log10(y) / 5.5); o.lab = `Gira cada ${pfmt(sp.P)} (mostrado más lento)${o.uNeb > .2 ? ' · nebulosa de viento como la del Cangrejo' : ''}`; }
  else if (ph.id === 'fin') {
    const e = NS.end;
    if (e === 'enfriar') { const y = years(ENDS.enfriar.span, t), sp = N.spin(NS.P0, NS.B, y); o.uR = 0.5; o.uTemp = N.Tsurf(y); o.uBeam = sp.dead ? 0 : 0.6; o.uSpin = visSpin(sp.P, time); o.P = sp.P; o.lab = 'Superficie a ' + sci(N.Tsurf(y)) + ' K'; }
    if (e === 'magnetar') { const y = years(ENDS.magnetar.span, t), sp = N.spin(NS.P0, 1e15, y); o.uR = 0.5; o.uTemp = 22000; o.uBeam = 0.5; o.uSpin = visSpin(sp.P, time); o.P = sp.P; o.mag = 1; o.uFlash = NS.flash; o.lab = 'Campo de 10¹⁵ G: las líneas de campo son el protagonista'; }
    if (e === 'choque') { const tau = mergerTau(t);
      if (tau < 0) { const a = N.separation(-tau, 2 * NS.M, mc()), f = N.chirpF(-tau, mc()); o.uScene = 3; o.uR = 0.22; o.uSep = Math.max(0.46, Math.min(3, a / 150)); o.uTide = Math.min(0.45, 0.9 * Math.pow(0.44 / o.uSep, 3)); o.uTemp = 12000; o.uSpin = NS.mergPhase; NS.mergF = f; o.lab = `Separación real ${fmt(a)} km · orbitan ${fmt(f / 2, 1)} veces por segundo`; }
      else { const Mrem = 2 * NS.M - 0.04, bh = Mrem > NS.d.Mmax && tau > 0.5; o.uR = 0.3; o.uBH = bh ? 1 : 0; o.uTemp = 25000; o.uShell = Math.min(3, 0.3 + Math.log10(1 + tau) * 0.55); o.uFlash = tau < 2 ? Math.exp(-tau * 2) * 2 : Math.max(0, 1 - Math.log10(tau) / 6.1); o.lab = bh ? 'Restos: agujero negro rodeado por la nube de la kilonova' : 'Restos: estrella de neutrones y nube de la kilonova'; } }
    if (e === 'tragar') { const s = accState(t); o.uR = 0.3; o.uDisk = 1.6; o.uComp = 0.9; o.uTemp = 15000; o.uBH = s.bh ? 1 : 0; o.uBeam = s.bh ? 0 : 0.5; o.uSpin = visSpin(s.P, time); o.P = s.P; o.lab = s.bh ? 'Colapsó: ahora es un agujero negro que sigue tragando' : `Masa ${fmt(s.M, 3)} M☉ · gira cada ${pfmt(s.P)}`; }
  }
  return o;
}
function visSpin(P, time) { const vis = Math.min(2 * Math.PI * 1.2, 2 * Math.PI / Math.max(P, 0.05) * 0.25); return time * vis; }
function off() { const dpr = cv.clientWidth ? cv.width / cv.clientWidth : 1; if (innerWidth >= 860) return [-(372 * dpr) / 2, 0]; const pn = $('#nsPanel'); const ph = pn.classList.contains('closed') ? 120 : Math.min(pn.offsetHeight, innerHeight * 0.5); return [0, ph * dpr / 2 * 0.9]; }
let S0 = null;
function draw(now) {
  const dpr = Math.min(devicePixelRatio || 1, innerWidth < 860 ? 1.25 : 1.5) * (window.RAOQ ? window.RAOQ.scale() : 1), W = Math.round(cv.clientWidth * dpr * (NS.surf ? 0.75 : 1)), H = Math.round(cv.clientHeight * dpr * (NS.surf ? 0.75 : 1));
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const o = scene(now); S0 = o;
  gl.viewport(0, 0, W, H); gl.useProgram(prog); gl.bindVertexArray(vao);
  const of = off(); gl.uniform2f(U.uRes, W, H); gl.uniform2f(U.uOff, of[0] * (NS.surf ? 0.75 : 1), of[1] * (NS.surf ? 0.75 : 1));
  gl.uniformMatrix3fv(U.uCam, true, new Float32Array(camM()));
  gl.uniform1f(U.uDist, NS.dist); gl.uniform1f(U.uTime, (now - NS.t0) / 1000);
  gl.uniform1i(U.uMode, NS.surf ? 1 : 0); gl.uniform1i(U.uScene, o.uScene);
  for (const k of ['uR', 'uTemp', 'uSpin', 'uIncl', 'uBeam', 'uShell', 'uSep', 'uFlash', 'uCut', 'uBH', 'uDisk', 'uComp', 'uNeb', 'uTide']) gl.uniform1f(U[k], o[k] || 0);
  gl.uniform1f(U.uT, NS.t); gl.uniform1f(U.uH, NS.h / 1000 / NS.d.R); gl.uniform1f(U.uU, NS.d.u);
  if (NS.surf) gl.uniform1f(U.uTemp, N.Tsurf(1e4));
  const rr = new Float32Array(8), cc = new Float32Array(24); let n = 0;
  if (o.sn) { for (let i = 0; i < 7; i++) { let r = SGV[i]; if (o.core !== undefined && i === 0) r = SGV[0] * o.core; rr[i] = r; cc.set(hex(SG[i][1]), i * 3); } n = 7;
    if (o.burn !== undefined) { const y = o.burn, act = y > 1e6 ? 6 : y > 1e3 ? 5 : y > 1 ? 4 : y > 0.5 ? 2 : 1; cc.set(hex(SG[act][1]).map((v) => Math.min(1, v * 1.35 + .1)), act * 3); } }
  gl.uniform1fv(U.uSR, rr); gl.uniform3fv(U.uSC, cc); gl.uniform1i(U.uSN, n);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  overlay(o);
}
// líneas de campo de un dipolo (r = L sen²θ), proyectadas con la misma cámara
function overlay(o) {
  const w = ov.clientWidth, h = ov.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2);
  if (ov.width !== Math.round(w * dpr)) { ov.width = Math.round(w * dpr); ov.height = Math.round(h * dpr); }
  const g = ov.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
  const of = off(), dp = cv.clientWidth ? cv.width / cv.clientWidth : 1;
  if (!NS.surf && (o.uBeam > 0 || o.mag)) {
    const M = camM(), Mt = [M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]];
    const mn = Math.min(w, h), cx = w / 2 + of[0] / dp / (NS.surf ? .75 : 1), cy = h / 2 - of[1] / dp;
    const proj = (p) => { const ro = [M[2] * NS.dist, M[5] * NS.dist, M[8] * NS.dist]; const v = [p[0] - ro[0], p[1] - ro[1], p[2] - ro[2]];
      const x = Mt[0] * v[0] + Mt[1] * v[1] + Mt[2] * v[2], y = Mt[3] * v[0] + Mt[4] * v[1] + Mt[5] * v[2], z = Mt[6] * v[0] + Mt[7] * v[1] + Mt[8] * v[2];
      if (z > -0.05) return null; return [cx + (x / -z) / 0.6 * mn / 2, cy - (y / -z) / 0.6 * mn / 2]; };
    const inc = o.uIncl, sp = o.uSpin, ax = [Math.sin(inc) * Math.cos(sp), Math.cos(inc), Math.sin(inc) * Math.sin(sp)];
    let e1 = [-ax[1], ax[0], 0]; const l1 = Math.hypot(...e1) || 1; e1 = e1.map((v) => v / l1); const e2 = [ax[1] * e1[2] - ax[2] * e1[1], ax[2] * e1[0] - ax[0] * e1[2], ax[0] * e1[1] - ax[1] * e1[0]];
    g.lineWidth = 1.2; const R = o.uR;
    for (const L of o.mag ? [1.6, 2.4, 3.6, 5.5] : [1.8, 3, 5]) for (let k = 0; k < 6; k++) { const az = k / 6 * Math.PI * 2;
      g.strokeStyle = o.mag ? `rgba(255,150,90,${0.55 - L * 0.05})` : `rgba(140,190,255,${0.45 - L * 0.05})`; g.beginPath(); let first = true;
      for (let i = 0; i <= 60; i++) { const th = 0.02 + (Math.PI - 0.04) * i / 60, r = R * L * Math.sin(th) ** 2; if (r < R) { first = true; continue; }
        const dx = Math.cos(az) * Math.sin(th), dz = Math.sin(az) * Math.sin(th), dy = Math.cos(th);
        const p = [r * (dx * e1[0] + dz * e2[0] + dy * ax[0]), r * (dx * e1[1] + dz * e2[1] + dy * ax[1]), r * (dx * e1[2] + dz * e2[2] + dy * ax[2])];
        const s = proj(p); if (!s) { first = true; continue; } first ? g.moveTo(s[0], s[1]) : g.lineTo(s[0], s[1]); first = false; }
      g.stroke(); }
  }
  g.font = '12px system-ui, sans-serif'; g.fillStyle = 'rgba(232,230,225,.75)'; g.textAlign = 'left';
  const y0 = innerWidth >= 860 ? h - 72 : Math.max(120, h - (($('#nsPanel').classList.contains('closed') ? 120 : $('#nsPanel').offsetHeight)) - 70);
  if (o.lab) g.fillText(o.lab, 12, y0);
  if (NS.surf) { g.fillText(`Parado a ${NS.h < 1000 ? fmt(NS.h) + ' m' : fmt(NS.h / 1000, 1) + ' km'} sobre la superficie · la luz curvada levanta el horizonte`, 12, y0); }
}

// ─── Panel ────────────────────────────────────────────────────────────────
const row = (k, l, v) => `<div class="row"><span>${l}</span><b>${v}</b>${k ? `<button class="q" data-q="${k}">?</button>` : ''}</div>`;
function panel() {
  const d = NS.d = N.derived(NS.M, NS.eos), ph = phase(), fin = ph.id === 'fin', e = ending();
  const txt = fin ? e.text(NS.t) : ph.text(NS.t), why = fin ? e.why : ph.why;
  let h = `<div class="nsNow"><h3>${fin ? 'Final: ' + e.n : ph.n}</h3><p id="nsTxt">${txt}</p><p class="note"><b>Por qué.</b> ${why}</p></div>`;
  h += `<h4>La estrella</h4>`;
  h += `<div class="ctl"><label>Masa <span id="nsMv">${fmt(NS.M, 2)} M☉</span><button class="q" data-q="nsMasa">?</button></label><input id="nsM" type="range" min="1.1" max="2.6" step="0.01" value="${NS.M}"></div>`;
  h += `<div class="ctl"><label>Modelo de materia del interior <button class="q" data-q="nsEos">?</button></label><div class="chips" id="nsEos">${Object.entries(N.EOS).map(([k, v]) => `<button data-e="${k}" class="${k === NS.eos ? 'on' : ''}">${v.name}</button>`).join('')}</div><p class="note">${N.EOS[NS.eos].note}</p></div>`;
  h += `<div class="ctl"><label>Campo magnético <span id="nsBv">${sci(NS.B)} G</span><button class="q" data-q="nsB">?</button></label><input id="nsB" type="range" min="8" max="15.5" step="0.05" value="${Math.log10(NS.B)}"></div>`;
  h += `<div class="ctl"><label>Período al nacer <span id="nsPv">${pfmt(NS.P0)}</span><button class="q" data-q="nsP0">?</button></label><input id="nsP" type="range" min="-3" max="0" step="0.01" value="${Math.log10(NS.P0)}"></div>`;
  h += `<div id="nsLive">${live()}</div>`;
  if (ph.id === 'pul' || (fin && NS.end === 'enfriar')) h += `<div class="chips"><button id="nsGlitch">Provocar un salto de giro</button><button id="nsSnd">${NS.sound ? 'Apagar sonido' : 'Escuchar los pulsos'}</button></div><div id="nsGl">${glitchHTML()}</div><h4>Púlsares reales para escuchar</h4><div class="chips" id="nsReal">${REAL.map((r, i) => `<button data-r="${i}">${r[0]}</button>`).join('')}</div><p class="note">Al tocar uno se oyen sus pulsos al ritmo real.</p>`;
  if (fin && NS.end === 'magnetar') h += `<div class="chips"><button id="nsFlare">Disparar una ráfaga gigante</button></div><p class="note">La de SGR 1806−20 (2004) liberó ≈2 × 10⁴⁶ erg en 0,2 s: lo que el Sol emite en unos 150 000 años.</p>`;
  if (fin && NS.end === 'choque') h += mergerHTML();
  if (fin && NS.end === 'tragar') { h += `<p class="note">Ritmo de robo supuesto: 10⁻⁹ M☉ por año, típico de binarias de rayos X de baja masa. El récord real de giro en el disco de la galaxia es PSR J0952−0607, 709 vueltas por segundo.</p>`; }
  h += `<h4>Ver también</h4><div class="chips"><button id="nsAna">Su anatomía por dentro</button><button id="nsSurf2">${NS.surf ? 'Volver a la vista 3D' : 'Pararme en la superficie'}</button></div>`;
  if (NS.surf) h += `<div class="ctl"><label>Altura sobre la superficie <span id="nsHv">${NS.h < 1000 ? fmt(NS.h) + ' m' : fmt(NS.h / 1000, 1) + ' km'}</span></label><input id="nsH" type="range" min="0" max="5" step="0.01" value="${Math.log10(NS.h)}"></div><p class="note">La gravedad dobla la luz hacia la estrella: el suelo lejano se ve "levantado", como si estuvieras en el fondo de un cuenco, y alcanzás a ver mucho más allá del horizonte geométrico. Las líneas doradas marcan cada 10° alrededor de la estrella. A 1 m de altura, la marea entre tus pies y tu cabeza sería de ≈${sci(2 * N.G * NS.M * N.Msun / (d.R * N.km) ** 3 * 100 / 100 * 1.8)} m/s²: te despedazaría.</p>`;
  h += `<h4>Fuentes</h4><ul class="src"><li>Lattimer & Prakash 2016, Phys. Rep. (estructura)</li><li>Romani et al. 2022 (PSR J0952−0607, 2,35 M☉)</li><li>Abbott et al. 2017 (GW170817)</li><li>Palmer et al. 2005, Nature (SGR 1806−20)</li><li>Espinoza et al. 2021 (saltos de Vela)</li><li>Beloborodov 2002 (curvatura de la luz)</li></ul>`;
  const el = $('#nsBody'), y = el.scrollTop; el.innerHTML = h; el.scrollTop = y;
  for (const b of document.querySelectorAll('#nsPhases [data-p]')) b.classList.toggle('on', +b.dataset.p === NS.ph);
  $('#nsEnd').hidden = !fin; for (const b of document.querySelectorAll('#nsEnd [data-end]')) b.classList.toggle('on', b.dataset.end === NS.end);
  $('#nsSurf').classList.toggle('on', NS.surf);
}
function live() {
  const d = NS.d = N.derived(NS.M, NS.eos), ph = phase(), fin = ph.id === 'fin';
  let h = d.stable ? '' : `<p class="warn">Con ${fmt(NS.M, 2)} M☉ este modelo supera su masa máxima (${fmt(d.Mmax, 2)} M☉): esta estrella no puede existir, colapsaría en un agujero negro.</p>`;
  h += `<h4>Números de la estrella</h4>` + row('nsR', 'Radio', fmt(d.R, 1) + ' km') + row('nsRs', 'Radio de Schwarzschild', fmt(d.rs, 2) + ' km') + row('nsRho', 'Densidad media', sci(d.rho) + ' g/cm³')
    + row('nsG', 'Gravedad en la superficie', sci(d.g) + ' m/s² (' + sci(d.g / 9.81) + ' g)') + row('nsV', 'Velocidad de escape', fmt(d.vesc * 100) + ' % de la luz')
    + row('nsZ', 'Corrimiento al rojo de su luz', 'z = ' + fmt(d.z, 3)) + row('nsVis', 'Superficie visible desde lejos', fmt(d.vis * 100) + ' %') + row('nsPeso', 'Tu peso ahí (70 kg)', sci(70 * d.g / 9.81 / 1000) + ' toneladas');
  if (ph.id === 'pul' || (fin && NS.end === 'enfriar')) { const y = fin ? years(ENDS.enfriar.span, NS.t) : ph.years(NS.t), s = N.spin(NS.P0, NS.B, y);
    h += `<h4>Giro y frenado</h4>` + row('nsPer', 'Período', pfmt(s.P)) + row('nsPd', 'Frenado Ṗ', sci(s.Pd) + ' s/s') + row('nsTau', 'Edad que "aparenta"', tfmt(s.tauc)) + row('nsEdot', 'Energía que pierde', sci(s.Edot) + ' erg/s') + row('nsRlc', 'Cilindro de luz', sci(s.Rlc) + ' km') + row('nsT', 'Temperatura de superficie', sci(N.Tsurf(y)) + ' K') + row('nsDead', 'Emite en radio', s.dead ? 'no (cruzó la línea de la muerte)' : 'sí'); }
  if (fin && NS.end === 'tragar') { const s = accState(NS.t); h += `<h4>La compañera</h4>` + row('', 'Masa ahora', fmt(s.M, 3) + ' M☉') + row('', 'Masa máxima del modelo', fmt(d.Mmax, 2) + ' M☉') + row('', 'Período', pfmt(s.P)); }
  return h;
}
function refresh() {
  const ph = phase(), fin = ph.id === 'fin', t = $('#nsTxt'); if (t) t.innerHTML = fin ? ending().text(NS.t) : ph.text(NS.t);
  const L = $('#nsLive'); if (L) L.innerHTML = live();
  const set = (id, v) => { const e = $(id); if (e) e.textContent = v; };
  set('#nsMv', fmt(NS.M, 2) + ' M☉'); set('#nsBv', sci(NS.B) + ' G'); set('#nsPv', pfmt(NS.P0)); set('#nsHv', NS.h < 1000 ? fmt(NS.h) + ' m' : fmt(NS.h / 1000, 1) + ' km');
}
const REAL = [['B0329+54 (0,71 s)', 0.7145], ['Vela (89 ms)', 0.0893], ['Cangrejo (33,7 ms)', 0.0337], ['J0437−4715 (5,76 ms)', 0.005757], ['B1937+21 (1,56 ms)', 0.001558], ['J1748−2446ad (1,40 ms)', 0.001396]];
function glitchHTML() { if (!NS.glitches.length) return '<p class="note">Vela salta cada ≈3 años: su frecuencia sube de golpe ≈1 parte en un millón (unos 20 µHz) y se recupera en parte durante semanas.</p>';
  return NS.glitches.slice(-4).map((g) => `<p class="note">Salto: la frecuencia subió ${sci(g.dnu)} Hz (Δν/ν = ${sci(g.rel)}). El superfluido de la corteza interna, que giraba más rápido "anclado", se soltó y le pasó giro a la corteza.</p>`).join(''); }
function mergerHTML() {
  const tau = mergerTau(NS.t);
  let h = `<h4>La onda gravitacional</h4><canvas id="nsChirp" height="120"></canvas><p class="note">Forma de onda calculada con la fórmula del "chirp" para dos estrellas de ${fmt(NS.M, 2)} M☉ (masa de chirp ${fmt(mc(), 3)} M☉). En GW170817 fue 1,188 M☉: estuvo ≈100 s en la banda de los detectores desde 24 Hz, y 1,7 s después del choque llegó un destello de rayos gamma.</p><div class="chips"><button id="nsChirpSnd">Escuchar los últimos 8 s</button></div>`;
  h += `<h4>Qué se fabrica en la kilonova</h4><table class="kn"><tr><th>Grupo</th><th>Ejemplos</th><th>Color</th></tr>
    <tr><td>Primer pico (A≈80)</td><td>selenio, bromo, kriptón</td><td>azul</td></tr>
    <tr><td>Segundo pico (A≈130)</td><td>telurio, yodo, xenón</td><td>azul</td></tr>
    <tr><td>Lantánidos (A≈140-176)</td><td>neodimio, europio, gadolinio</td><td>rojo</td></tr>
    <tr><td>Tercer pico (A≈195)</td><td>osmio, iridio, platino, oro</td><td>rojo</td></tr>
    <tr><td>Actínidos</td><td>torio, uranio</td><td>rojo</td></tr></table>
    <p class="note">En GW170817 se vieron dos componentes, una de elementos livianos (A < 140) y otra de pesados (A > 140). Se estima que fabricó entre 3 y 13 masas terrestres de oro y 1 a 5 de europio. Los lantánidos absorben mucho la luz: por eso la parte pesada se ve roja e infrarroja.</p>`;
  return h;
}
function drawChirp() {
  const c = $('#nsChirp'); if (!c) return; const w = c.clientWidth, h = 120, dpr = Math.min(devicePixelRatio || 1, 2); c.width = w * dpr; c.height = h * dpr; const g = c.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = 'rgba(255,255,255,.03)'; g.fillRect(0, 0, w, h); const Mcv = mc(), T = 0.25; g.strokeStyle = '#8fd0ff'; g.beginPath();
  for (let i = 0; i <= w; i++) { const tau = T * (1 - i / w) + 1e-4, ph = N.chirpPhase(tau, Mcv), f = N.chirpF(tau, Mcv), amp = Math.pow(f / 400, 2 / 3); const y = h / 2 - Math.cos(ph) * amp * h * 0.35; i ? g.lineTo(i, y) : g.moveTo(i, y); } g.stroke();
  const tau = mergerTau(NS.t); if (tau < 0 && -tau < T) { const x = w * (1 - (-tau) / T); g.strokeStyle = '#f2b35b'; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  g.fillStyle = '#9a978f'; g.font = '11px system-ui'; g.fillText('últimos 0,25 s antes del choque →', 6, 14);
}

// ─── Sonido ───────────────────────────────────────────────────────────────
let AC = null, clickT = 0, sndP = 0.0337;
function ac() { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; }
function click(t) { const a = ac(), b = a.createBuffer(1, 256, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < 256; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / 30); const s = a.createBufferSource(); s.buffer = b; const gn = a.createGain(); gn.gain.value = 0.35; s.connect(gn).connect(a.destination); s.start(t); }
function soundTick() { if (!NS.sound || !AC) return; const a = AC, P = Math.max(sndP, 0.0012); if (clickT < a.currentTime) clickT = a.currentTime + 0.02; while (clickT < a.currentTime + 0.15) { click(clickT); clickT += P; } }
function chirpSound() { const a = ac(), dur = 8, sr = a.sampleRate, n = Math.floor(dur * sr), b = a.createBuffer(1, n, sr), d = b.getChannelData(0), Mcv = mc();
  for (let i = 0; i < n; i++) { const tau = dur - i / sr + 1e-3, f = N.chirpF(tau, Mcv); d[i] = Math.cos(N.chirpPhase(tau, Mcv)) * Math.min(1, Math.pow(f / 300, 2 / 3)) * 0.4 * (f < 2000 ? 1 : 0); }
  const s = a.createBufferSource(); s.buffer = b; s.connect(a.destination); s.start(); }

// ─── Interacción ──────────────────────────────────────────────────────────
const host = $('#ns'); const pts = new Map(); let drag = null, pinch = null;
host.addEventListener('pointerdown', (e) => { if (e.target !== cv && e.target !== ov) return; pts.set(e.pointerId, e); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), dist: NS.dist }; drag = null; } else drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; });
host.addEventListener('pointermove', (e) => { if (pts.has(e.pointerId)) pts.set(e.pointerId, e);
  if (pinch && pts.size === 2) { const [a, b] = [...pts.values()]; NS.dist = Math.min(12, Math.max(1.5, pinch.dist * pinch.d / Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)))); return; }
  if (!drag || drag.id !== e.pointerId) return; NS.yaw -= (e.clientX - drag.x) * 0.008; NS.pitch = Math.max(-1.4, Math.min(1.4, NS.pitch + (e.clientY - drag.y) * 0.008 * (NS.surf ? -1 : 1))); drag.x = e.clientX; drag.y = e.clientY; });
const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (drag && drag.id === e.pointerId) drag = null; };
host.addEventListener('pointerup', up); host.addEventListener('pointercancel', up);
host.addEventListener('wheel', (e) => { if (e.target !== cv && e.target !== ov) return; e.preventDefault(); NS.dist = Math.min(12, Math.max(1.5, NS.dist * Math.exp(e.deltaY * 0.001))); }, { passive: false });
$('#nsPhases').addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (!b) return; NS.ph = +b.dataset.p; NS.t = 0; NS.play = true; syncPlay(); panel(); });
$('#nsEnd').addEventListener('click', (e) => { const b = e.target.closest('[data-end]'); if (!b) return; NS.end = b.dataset.end; NS.t = 0; NS.play = true; syncPlay(); panel(); });
$('#nsPlay').addEventListener('click', () => { NS.play = !NS.play; if (NS.play && NS.t >= 1) NS.t = 0; syncPlay(); });
$('#nsTime').addEventListener('input', (e) => { NS.t = +e.target.value / 1000; NS.play = false; syncPlay(); refresh(); });
$('#nsSpeed').addEventListener('change', (e) => { NS.speed = +e.target.value; });
$('#nsSurf').addEventListener('click', () => toggleSurf());
$('#nsGrip').addEventListener('click', () => $('#nsPanel').classList.toggle('closed'));
function toggleSurf() { NS.surf = !NS.surf; if (NS.surf) { NS.pitch = -0.3; NS.yaw = 0; } else { NS.pitch = 0.35; } panel(); }
function syncPlay() { $('#nsPlay').textContent = NS.play ? '❚❚' : '▶'; }
$('#nsBody').addEventListener('input', (e) => {
  const id = e.target.id;
  if (id === 'nsM') NS.M = +e.target.value; else if (id === 'nsB') NS.B = 10 ** +e.target.value; else if (id === 'nsP') NS.P0 = 10 ** +e.target.value; else if (id === 'nsH') NS.h = 10 ** +e.target.value; else return;
  NS.d = N.derived(NS.M, NS.eos); refresh();
});
$('#nsBody').addEventListener('click', (e) => {
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.e) { NS.eos = t.dataset.e; NS.d = N.derived(NS.M, NS.eos); panel(); }
  else if (t.id === 'nsGlitch') { const y = phase().id === 'pul' ? phase().years(NS.t) : years(ENDS.enfriar.span, NS.t), s = N.spin(NS.P0, NS.B, y), nu = 1 / s.P, rel = 1.4e-6; NS.glitches.push({ dnu: nu * rel, rel }); NS.flash = 0.6; $('#nsGl').innerHTML = glitchHTML(); }
  else if (t.id === 'nsSnd') { NS.sound = !NS.sound; NS.fixedP = 0; if (NS.sound) { ac(); sndP = S0 && S0.P ? S0.P : 0.0337; } t.textContent = NS.sound ? 'Apagar sonido' : 'Escuchar los pulsos'; }
  else if (t.dataset.r) { ac(); NS.sound = true; NS.fixedP = REAL[+t.dataset.r][1]; sndP = NS.fixedP; const b = $('#nsSnd'); if (b) b.textContent = 'Apagar sonido'; }
  else if (t.id === 'nsFlare') { NS.flash = 2.5; }
  else if (t.id === 'nsChirpSnd') { chirpSound(); }
  else if (t.id === 'nsAna') { if (window.RAO) { window.RAO.go('ana'); const B = window.ANATOMY_UI; B._setBody(B._bodies.findIndex((b) => b.id === 'estrella_neutrones')); } }
  else if (t.id === 'nsSurf2') toggleSurf();
});
let pT = 0; function panelSoon() { clearTimeout(pT); pT = setTimeout(panel, 150); }

function loop(now) {
  if (!NS.open) return;
  const dt = Math.min(0.1, (now - (NS.last || now)) / 1000); NS.last = now; if (dt > 0) NS.fps = NS.fps * 0.9 + 0.1 / Math.max(dt, 1e-3); if (window.RAOQ) window.RAOQ.report(NS.fps);
  if (NS.play) { const dur = phase().id === 'fin' && NS.end === 'choque' ? 40 : 25; NS.t = Math.min(1, NS.t + dt * NS.speed / dur); if (NS.t >= 1) { NS.play = false; syncPlay(); } $('#nsTime').value = Math.round(NS.t * 1000); }
  if (phase().id === 'fin' && NS.end === 'choque') { const tau = mergerTau(NS.t); if (tau < 0) { const f = N.chirpF(-tau, mc()); NS.mergPhase = (NS.mergPhase || 0) + dt * Math.min(2 * Math.PI * 3, Math.PI * f * 0.08 + 0.6); } }
  NS.flash *= Math.exp(-dt * 2.5);
  if (NS.sound) sndP = NS.fixedP || (S0 && S0.P) || sndP;
  soundTick();
  $('#nsTimeL').textContent = timeLabel();
  if (innerWidth < 860) { const pn = $('#nsPanel'), bb = pn.classList.contains('closed') ? 128 : Math.min(pn.offsetHeight, innerHeight * 0.55) + 8; const bar = $('#nsBar'); if (bar._b !== bb) { bar._b = bb; bar.style.bottom = `calc(${bb}px + env(safe-area-inset-bottom))`; } }
  else if ($('#nsBar').style.bottom) $('#nsBar').style.bottom = '';
  if ((NS._pt = (NS._pt || 0) + dt) > 0.5) { NS._pt = 0; if (NS.play) refresh(); drawChirp(); }
  try { draw(now); } catch (err) { console.error(err); }
  requestAnimationFrame(loop);
}
function timeLabel() { const ph = phase(); if (ph.id === 'fin') { if (NS.end === 'choque') { const tau = mergerTau(NS.t); return tau < 0 ? `${fmt(tau, 1)} s` : `+${tfmt(tau / N.yr)}`; } if (NS.end === 'tragar') return tfmt(accState(NS.t).y); return tfmt(years(ending().span, NS.t)); }
  const y = ph.years(NS.t); return ph.id === 'gig' ? '−' + tfmt(y) : ph.id === 'col' || ph.id === 'nac' ? fmt(y * N.yr, 2) + ' s' : tfmt(y); }
function open() {
  if (!gl && !initGL()) { $('#nsBody').innerHTML = '<p class="warn">Este navegador no tiene WebGL2.</p>'; }
  NS.open = true; window.NS_OPEN = true; $('#ns').hidden = false; NS.t0 = NS.t0 || performance.now(); if (innerWidth < 860) $('#nsPanel').classList.add('closed');
  panel(); syncPlay(); NS.last = 0; requestAnimationFrame(loop);
}
function close() { NS.open = false; window.NS_OPEN = false; NS.sound = false; $('#ns').hidden = true; if (window.__sim) window.__sim.markDirty(); }

Object.assign(window.EXPL || {}, {
  nsMasa: ['Masa', 'Las medidas van de ≈1,17 a ≈2,35 masas solares. La más pesada bien medida es PSR J0952−0607 (2,35 ± 0,17). Más masa no la hace más grande: la hace un poco más chica, porque la gravedad aprieta más.'],
  nsEos: ['Modelo de materia (ecuación de estado)', 'Nadie sabe cómo se comporta la materia a varias veces la densidad de un núcleo atómico: no se puede reproducir en un laboratorio. Cada modelo da otra relación entre masa y radio y otra masa máxima. Las estrellas reales sirven de experimento: NICER mide radios de ≈12 a 13 km y los púlsares de más de 2 masas solares descartan los modelos más blandos.'],
  nsB: ['Campo magnético', 'Un púlsar típico tiene 10¹² G (el de la Tierra es ≈0,5 G). Los púlsares de milisegundos reciclados, 10⁸ a 10⁹ G. Los magnetares, 10¹⁴ a 10¹⁵ G. Se mide a partir de cuánto se frena el giro: B ≈ 3,2 × 10¹⁹ √(P·Ṗ) gauss.'],
  nsP0: ['Período al nacer', 'Cuánto tarda en dar una vuelta recién formada. Se estima de púlsares jóvenes con edad conocida, como el Cangrejo (nacido en 1054, hoy 33,7 ms): habría nacido con ≈19 ms.'],
  nsR: ['Radio', 'Sale del modelo de materia elegido. NICER midió ≈12 a 13 km observando cómo la gravedad dobla la luz de manchas calientes que giran.'],
  nsRs: ['Radio de Schwarzschild', 'El tamaño que tendría si toda su masa se apretara en un agujero negro: 2GM/c². La estrella mide solo unas 3 veces eso: es el objeto más compacto que no es un agujero negro.'],
  nsRho: ['Densidad media', 'Masa sobre volumen. Unos 5 × 10¹⁴ g/cm³: una cucharadita pesaría como una montaña (cientos de millones de toneladas).'],
  nsG: ['Gravedad en la superficie', 'Unas 10¹¹ veces la terrestre. Incluye la corrección de la relatividad (el factor 1/√(1−rs/R)) que la aumenta ≈25 %.'],
  nsV: ['Velocidad de escape', 'Para irse hay que salir a más de la mitad de la velocidad de la luz.'],
  nsZ: ['Corrimiento al rojo', 'La luz que sale pierde energía al trepar el pozo de gravedad. Un z de 0,3 significa que llega con longitudes de onda 30 % más largas, y que un reloj en la superficie marcha ≈23 % más lento que uno lejos.'],
  nsVis: ['Superficie visible', 'La gravedad curva la luz tanto que desde lejos se ve más de la mitad de la estrella: también parte de la cara de atrás. Fórmula de Beloborodov (2002).'],
  nsPeso: ['Tu peso', 'Lo que marcaría una balanza: tu masa por esa gravedad, expresado como el peso que tendría en la Tierra esa cantidad de toneladas.'],
  nsPer: ['Período', 'Tiempo de una vuelta. Crece con la edad: P(t) = √(P₀² + 2·K·t), con K fijado por el campo magnético (frenado de un dipolo que gira).'],
  nsPd: ['Ṗ (frenado)', 'Cuánto se alarga el período por cada segundo. Del Cangrejo: 4,2 × 10⁻¹³ s/s. Junto con P da el campo y la edad.'],
  nsTau: ['Edad característica', 'P/(2Ṗ): la edad que tendría si hubiera nacido girando muchísimo más rápido. Para púlsares jóvenes sobreestima la edad real.'],
  nsEdot: ['Energía que pierde', '4π²IṖ/P³: el giro que pierde por segundo. El Cangrejo pierde ≈5 × 10³⁸ erg/s, más de 100 000 veces lo que brilla el Sol, y eso ilumina toda su nebulosa.'],
  nsRlc: ['Cilindro de luz', 'Distancia a la que algo que gira junto con la estrella iría a la velocidad de la luz: cP/2π. Ahí se abren las líneas de campo y se escapa el viento del púlsar.'],
  nsT: ['Temperatura de superficie', 'Curva típica de enfriamiento estándar, aproximada: unos millones de grados durante los primeros 100 000 años, después cae rápido. Varía según la masa y la composición. El color de la estrella en pantalla es el de un cuerpo negro a esa temperatura: casi siempre blanco azulado, porque brilla sobre todo en rayos X; solo se vería roja después de miles de millones de años.'],
  nsDead: ['Línea de la muerte', 'Cuando el campo es débil o el giro muy lento (B/P² < 1,7 × 10¹¹ G/s²), el voltaje en los polos ya no alcanza para crear pares electrón-positrón y la emisión de radio se apaga.'],
});
window.NS_UI = { open, close, metrics: () => { const ph = phase(); return [['Fase', ph.id === 'fin' ? ending().n : ph.n], ['Tiempo', timeLabel()], ['Masa', fmt(NS.M, 2) + ' M☉'], ['Radio', fmt(NS.d.R, 1) + ' km'], ['Cuadros/s', Math.round(NS.fps)]]; }, _NS: NS, _panel: panel };
})();
