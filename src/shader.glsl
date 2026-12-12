#version 300 es
precision highp float;
precision highp int;
// Trazado de rayos nulos en Kerr (Kerr-Schild cartesiano, G=c=M=1). Misma física que physics.js.
uniform vec2 uRes;
uniform vec2 uCenter;   // centro óptico en coordenadas de pantalla (-1..1)
uniform float uA;
uniform float uRp, uRm, uRph;
uniform int uInside;
uniform float uQuality;
uniform int uMaxSteps;
uniform vec3 uPos;
uniform vec4 uUl, uERl, uEUl, uEFl;   // tétrada bajada (t,x,y,z)
uniform float uTanHalf;
uniform float uDiskOn, uDiskIn, uDiskOut, uDoppler, uTurb;
uniform float uTime;   // tiempo (M) para el disco que gira
uniform int uEHT;      // vista tipo EHT: gas caliente y transparente que emite en radio
uniform float uEHTgain;
uniform float uDiskT[64];
uniform float uTemit;      // temperatura de emisión que escala la tabla (K)
uniform float uTref;       // temperatura de referencia para normalizar brillo
uniform float uDiskBright, uExposure, uStarBright, uMilky;
uniform float uPixAng;     // tamaño angular de un píxel (rad)
uniform mat3 uSkyRot;
out vec4 outColor;

float gPt;

void deriv(vec3 x, vec3 p, out vec3 dx, out vec3 dp) {
  float a = uA, a2 = a * a;
  float w = dot(x, x) - a2;
  float r2 = max(0.5 * (w + sqrt(w * w + 4.0 * a2 * x.z * x.z)), 1e-8);
  float r = sqrt(r2), s = r2 + a2, is = 1.0 / s;
  float Q = r2 * r2 + a2 * x.z * x.z, iQ = 1.0 / Q;
  float f = 2.0 * r2 * r * iQ;
  vec3 l = vec3((r * x.x + a * x.y) * is, (r * x.y - a * x.x) * is, x.z / r);
  float D = r2 + a2 * x.z * x.z / r2;
  vec3 dr = vec3(x.x * r / D, x.y * r / D, x.z * s / (r * D));
  float L = -gPt + dot(l, p);
  float Lr = (p.x * (x.x * s - (r * x.x + a * x.y) * 2.0 * r) + p.y * (x.y * s - (r * x.y - a * x.x) * 2.0 * r)) * is * is - p.z * x.z / r2;
  vec3 Lg = Lr * dr + vec3((p.x * r - p.y * a) * is, (p.x * a + p.y * r) * is, p.z / r);
  float fr = (6.0 * r2 * Q - 8.0 * r2 * r2 * r2) * iQ * iQ;
  vec3 fg = fr * dr;
  fg.z -= 4.0 * r2 * r * a2 * x.z * iQ * iQ;
  float fL = f * L;
  dx = p - fL * l;
  dp = fg * (0.5 * L * L) + fL * Lg;
}

float rOf(vec3 x) {
  float a2 = uA * uA, w = dot(x, x) - a2;
  return sqrt(max(0.5 * (w + sqrt(w * w + 4.0 * a2 * x.z * x.z)), 1e-8));
}

void geomL(vec3 x, out float f, out vec3 l, out float r) {
  float a = uA, a2 = a * a;
  r = rOf(x);
  float r2 = r * r, s = r2 + a2;
  f = 2.0 * r2 * r / (r2 * r2 + a2 * x.z * x.z);
  l = vec3((r * x.x + a * x.y) / s, (r * x.y - a * x.x) / s, x.z / r);
}

// ¿Baja hasta el horizonte sin punto de retorno? (constantes E, L, Q de Carter)
bool plunges(vec3 x, vec3 p, float r) {
  float a = uA, E = -gPt, L = x.x * p.y - x.y * p.x;
  float c = x.z / r, s2 = max(1.0 - c * c, 1e-9), sn = sqrt(s2);
  float pth = (c / sn) * (x.x * p.x + x.y * p.y) - r * sn * p.z;
  float Q = pth * pth + c * c * (-a * a * E * E + L * L / s2);
  float B = Q + (L - a * E) * (L - a * E);
  for (int k = 1; k <= 16; k++) {
    float q = uRp + (r - uRp) * float(k) / 16.0;
    float A = (q * q + a * a) * E - a * L;
    if (A * A - (q * q - 2.0 * q + a * a) * B <= 0.0) return false;
  }
  return true;
}

// ---------- Color de cuerpo negro (3 bandas) ----------
vec3 bb(float T) {
  vec3 lam = vec3(0.611, 0.549, 0.464);
  vec3 x = 14388.0 / (lam * max(T, 1.0));
  vec3 e = mix(exp(min(x, 80.0)) - 1.0, x + 0.5 * x * x, step(x, vec3(0.01)));
  vec3 B = 1.0 / (lam * lam * lam * lam * lam * e);
  return B / vec3(0.3229, 0.3628, 0.3987);
}
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }

// ---------- Ruido ----------
vec3 hash3(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float n000 = hash3(i).x, n100 = hash3(i + vec3(1, 0, 0)).x, n010 = hash3(i + vec3(0, 1, 0)).x, n110 = hash3(i + vec3(1, 1, 0)).x;
  float n001 = hash3(i + vec3(0, 0, 1)).x, n101 = hash3(i + vec3(1, 0, 1)).x, n011 = hash3(i + vec3(0, 1, 1)).x, n111 = hash3(i + vec3(1, 1, 1)).x;
  return mix(mix(mix(n000, n100, f.x), mix(n010, n110, f.x), f.y), mix(mix(n001, n101, f.x), mix(n011, n111, f.x), f.y), f.z);
}
float fbm(vec3 p) { return 0.5 * vnoise(p) + 0.25 * vnoise(p * 2.03) + 0.125 * vnoise(p * 4.01) + 0.0625 * vnoise(p * 8.05); }

// ---------- Cielo ----------
vec3 faceDir(float face, vec2 uv) {
  if (face < 0.5) return normalize(vec3(1.0, uv));
  if (face < 1.5) return normalize(vec3(-1.0, uv));
  if (face < 2.5) return normalize(vec3(uv.x, 1.0, uv.y));
  if (face < 3.5) return normalize(vec3(uv.x, -1.0, uv.y));
  if (face < 4.5) return normalize(vec3(uv, 1.0));
  return normalize(vec3(uv, -1.0));
}
vec3 starLayer(vec3 d, float face, vec2 uv, float N, float prob, float bright, float g) {
  vec2 cell = floor((uv * 0.5 + 0.5) * N);
  vec3 h = hash3(vec3(cell, face * 17.0 + N));
  if (h.x > prob) return vec3(0.0);
  vec2 suv = (cell + 0.25 + 0.5 * h.yz) / N * 2.0 - 1.0;
  vec3 sd = faceDir(face, suv);
  float ang = length(d - sd);
  float sig = max(uPixAng * 0.75, 0.0006);
  vec3 h2 = hash3(vec3(cell * 1.37, face + N * 3.1));
  float T = 2600.0 + 26000.0 * pow(h2.x, 3.0);
  float m = bright * (0.08 + 6.0 * pow(h2.y, 10.0)) * (0.0006 * 0.0006) / (sig * sig);
  float Tg = T * g;
  return m * exp(-(ang * ang) / (sig * sig)) * bb(Tg) / lum(bb(T));
}
vec3 sky(vec3 dir, float g) {
  vec3 d = uSkyRot * normalize(dir);
  vec3 ad = abs(d); vec2 uv; float face;
  if (ad.x >= ad.y && ad.x >= ad.z) { uv = d.yz / ad.x; face = d.x > 0.0 ? 0.0 : 1.0; }
  else if (ad.y >= ad.z) { uv = d.xz / ad.y; face = d.y > 0.0 ? 2.0 : 3.0; }
  else { uv = d.xy / ad.z; face = d.z > 0.0 ? 4.0 : 5.0; }
  vec3 c = vec3(0.0);
  c += starLayer(d, face, uv, 60.0, 0.55, 1.0, g);
  c += starLayer(d, face, uv, 150.0, 0.45, 0.35, g);
  c += starLayer(d, face, uv, 380.0, 0.40, 0.12, g);
  // Banda galáctica (plano z del cielo rotado)
  float lat = d.z;
  float band = exp(-lat * lat / 0.018);
  float n = fbm(d * 5.0);
  float dust = smoothstep(0.45, 0.75, fbm(d * 9.0 + 3.1)) * exp(-lat * lat / 0.004);
  float mw = band * (0.35 + 0.9 * n * n) * (1.0 - 0.75 * dust) + 0.04 * exp(-lat * lat / 0.15);
  c += uMilky * 0.05 * mw * bb(4800.0 * g) / lum(bb(4800.0));
  return c * uStarBright;
}

// ---------- Disco ----------
float diskTemp(float rc) {
  float u = clamp((rc - uDiskIn) / (uDiskOut - uDiskIn), 0.0, 1.0) * 63.0;
  int i = int(floor(u));
  int j = min(i + 1, 63);
  return mix(uDiskT[i], uDiskT[j], fract(u));
}

vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }

void main() {
  vec2 ndc = (gl_FragCoord.xy / uRes) * 2.0 - 1.0 - uCenter;
  float asp = uRes.x / uRes.y;
  vec2 sc = asp >= 1.0 ? vec2(ndc.x * asp, ndc.y) : vec2(ndc.x, ndc.y / asp);
  vec3 dl = normalize(vec3(sc * uTanHalf, 1.0));
  vec4 p4 = -uUl + dl.x * uERl + dl.y * uEUl + dl.z * uEFl;
  gPt = p4.x;
  float Iradio = 0.0;
  vec3 X = uPos, P = p4.yzw;
  float camR = rOf(uPos);
  float rEsc = max(500.0, camR * 1.5);
  float rOut = 2000.0;
  vec3 col = vec3(0.0);
  float rCap = max(uRph * 0.995, uRp * 1.001);
  float rPrev = camR;
  bool checked = false;
  // Fotones de energía negativa (solo posibles dentro de la ergosfera) no llegan del infinito
  // ni de un disco que esté fuera de la ergosfera: vendrían de lo que cayó antes (negro).
  int maxS = uMaxSteps;
  if (gPt < 0.0 && (uDiskOn < 0.5 || uDiskIn > 2.0)) maxS = 0;
  for (int i = 0; i < 900; i++) {
    if (i >= maxS) break;
    float r = rOf(X);
    if (!checked && r < 4.0 && r < rPrev && r > uRp) { checked = true; if (plunges(X, P, r)) break; }
    if (r < rCap && r < rPrev && (uInside == 0 || r > uRp)) break;
    if (uInside == 0 && r < uRp * 1.001) break;
    if (uInside == 1 && r < uRm + 0.002) break;
    if (r > rEsc || (r > rOut && r > rPrev)) {
      float g = uDoppler > 0.5 ? 1.0 / gPt : 1.0;
      if (uEHT == 0) col = sky(P, g);
      break;
    }
    rPrev = r;
    float k = (0.045 + 0.30 * smoothstep(12.0, 80.0, r)) / uQuality;
    float h = k * r;
    h = min(h, max(0.35 * abs(r - uRp) + 0.02, 0.02));
    h = max(h, 0.004);
    vec3 k1x, k1p, k2x, k2p, k3x, k3p, k4x, k4p;
    deriv(X, P, k1x, k1p);
    h /= max(1.0, length(k1x));
    deriv(X + 0.5 * h * k1x, P + 0.5 * h * k1p, k2x, k2p);
    deriv(X + 0.5 * h * k2x, P + 0.5 * h * k2p, k3x, k3p);
    deriv(X + h * k3x, P + h * k3p, k4x, k4p);
    vec3 NX = X + h / 6.0 * (k1x + 2.0 * k2x + 2.0 * k3x + k4x);
    vec3 NP = P + h / 6.0 * (k1p + 2.0 * k2p + 2.0 * k3p + k4p);
    if (uEHT == 1) {
      // gas grueso y transparente alrededor del ecuador, girando (Kepler); emisión con g³
      vec3 Mm = 0.5 * (X + NX);
      float rm = rOf(Mm);
      if (rm > uRp * 1.02 && rm < 30.0) {
        float ct = Mm.z / rm;
        float j = pow(rm, -3.0) * exp(-rm / 6.0) * exp(-ct * ct / (2.0 * 0.25 * 0.25)) * smoothstep(uRp, uRp * 1.4, rm);
        float fm; vec3 lm; float rr2;
        geomL(Mm, fm, lm, rr2);
        float Om = 1.0 / (pow(max(rm, uDiskIn), 1.5) + uA);
        float lphi = -Mm.y * lm.x + Mm.x * lm.y;
        float gtt = -1.0 + fm, gtp = fm * lphi, gpp = dot(Mm.xy, Mm.xy) + fm * lphi * lphi;
        float nn = -(gtt + 2.0 * Om * gtp + Om * Om * gpp);
        if (nn > 1e-6) {
          vec3 Pm = 0.5 * (P + NP);
          float g = 1.0 / ((gPt + Om * (-Mm.y * Pm.x + Mm.x * Pm.y)) / sqrt(nn));
          if (uDoppler < 0.5) g = 1.0;
          if (g > 0.0) Iradio += j * g * g * g * length(NX - X);
        }
      }
    }
    if (uDiskOn > 0.5 && X.z * NX.z < 0.0) {
      float t = X.z / (X.z - NX.z);
      vec3 C = mix(X, NX, t);
      float rc = sqrt(max(dot(C.xy, C.xy) - uA * uA, 0.0));
      if (rc >= uDiskIn && rc <= uDiskOut) {
        vec3 Pc = mix(P, NP, t);
        float f; vec3 l; float rr;
        geomL(vec3(C.xy, 0.0), f, l, rr);
        float Om = 1.0 / (pow(rc, 1.5) + uA);
        float lphi = -C.y * l.x + C.x * l.y;
        float gtt = -1.0 + f, gtp = f * lphi, gpp = dot(C.xy, C.xy) + f * lphi * lphi;
        float ut = 1.0 / sqrt(max(-(gtt + 2.0 * Om * gtp + Om * Om * gpp), 1e-9));
        float g = 1.0 / (ut * (gPt + Om * (-C.y * Pc.x + C.x * Pc.y)));
        if (uDoppler < 0.5) g = 1.0;
        float Te = diskTemp(rc) * uTemit;
        float phi = atan(C.y, C.x);
        float tb = 1.0;
        if (uTurb > 0.5) {
          float sw = phi - Om * uTime + 2.2 * log(rc);
          tb = 0.72 + 0.56 * fbm(vec3(cos(sw) * 2.5, sin(sw) * 2.5, log(rc) * 7.0));
        }
        // borde exterior suave
        float edge = 1.0 - smoothstep(uDiskOut * 0.85, uDiskOut, rc);
        col = uDiskBright * tb * edge * bb(Te * g) / lum(bb(uTref));
        break;
      }
    }
    X = NX; P = NP;
  }
  if (uEHT == 1) { outColor = vec4(vec3(pow(clamp(Iradio * uEHTgain, 0.0, 1.0), 1.0 / 2.2)), 1.0); return; }
  col *= uExposure;
  col = aces(col);
  col = pow(col, vec3(1.0 / 2.2));
  outColor = vec4(col, 1.0);
}
