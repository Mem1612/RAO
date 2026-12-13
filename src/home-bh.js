// La "O" de RAO: un agujero negro de Schwarzschild trazado rayo por rayo en un canvas chico.
// Cada píxel sigue un rayo de luz con la ecuación exacta de Schwarzschild escrita como fuerza
// con M = 1 la fuerza es x'' = −3·h²·x/r⁵ (h = |x × v|, unidades G = c = M = 1). Así se ve la lente (estrellas corridas, anillo de fotones) y un disco chico.
(function () {
'use strict';
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float; uniform vec2 uR; uniform float uT; out vec4 o;
float hash(vec3 p){ p = fract(p * 0.3183099 + .1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
vec3 sky(vec3 d){ // estrellas puntuales en una grilla sobre la esfera, y una banda tenue
  vec3 c = vec3(0.0); float s = 60.0; vec3 q = d * s, i = floor(q), f = fract(q) - 0.5;
  float h = hash(i); if (h > 0.965) { float r = length(f); c += vec3(1.0, 0.92, 0.82) * smoothstep(0.18, 0.0, r) * (h - 0.965) * 40.0; }
  return c;
}
vec3 bb(float t){ t = clamp(t, 0.0, 1.0); return mix(vec3(0.9, 0.25, 0.04), vec3(1.0, 0.86, 0.6), t * t); } // de naranja profundo a amarillo pálido // color aproximado de cuerpo negro (t: caliente 0..1)
void main(){
  vec2 uv = (gl_FragCoord.xy - 0.5 * uR) / (0.5 * uR.y);
  float inc = 1.40; // inclinado: la luz del disco de atrás se dobla por arriba y por abajo y dibuja la O
  vec3 cam = vec3(0.0, sin(1.5708 - inc) * 26.0, -cos(1.5708 - inc) * 26.0);
  vec3 fw = normalize(-cam), rt = normalize(cross(vec3(0.0, 1.0, 0.0), fw)), up = cross(fw, rt);
  vec3 v = normalize(fw + (uv.x * rt + uv.y * up) * 0.42), x = cam;
  float h2 = dot(cross(x, v), cross(x, v));
  vec3 col = vec3(0.0); float tr = 1.0; float py = x.y; float hole = 0.0;
  for (int k = 0; k < 260; k++) {
    float r = length(x); if (r < 2.02) { hole = tr; tr = 0.0; break; }
    if (r > 40.0 && dot(x, v) > 0.0) break;
    float dt = clamp(0.08 * r, 0.04, 1.2);
    vec3 a = -3.0 * h2 * x / pow(r, 5.0); // con M = 1: el radio de Schwarzschild es 2
    v += a * dt; x += v * dt;
    if (py * x.y < 0.0) { // cruzó el plano del disco
      vec3 c = x - v * dt * (x.y / (x.y - py)); float rc = length(c.xz);
      if (rc > 6.0 && rc < 9.5) {
        float T = pow(6.0 / rc, 0.75) * pow(max(1.0 - sqrt(6.0 / rc), 0.0), 0.25) * 2.6;
        vec3 vel = normalize(vec3(-c.z, 0.0, c.x)) * sqrt(1.0 / max(rc - 3.0, 0.5));   // velocidad orbital
        float g = sqrt(1.0 - 3.0 / rc) / (1.0 - dot(vel, -normalize(v)));                // corrimiento Doppler y gravitatorio
        float ang = atan(c.z, c.x) - uT * pow(rc, -1.5) * 6.0;
        float stripes = 0.65 + 0.35 * sin(ang * 3.0 + rc * 2.2) * sin(rc * 5.0 - ang);
        float I = T * pow(g, 4.0) * stripes * smoothstep(9.5, 7.8, rc);
        col += tr * bb(T * g * 0.55) * I * 1.3; tr *= 0.3;
      }
    }
    py = x.y;
  }
  if (tr > 0.0) col += tr * sky(normalize(v));
  col = 1.0 - exp(-col * 1.4);
  float edge = smoothstep(1.0, 0.8, length(uv)); // borde suave para que se funda con la página
  float lum = max(col.r, max(col.g, col.b));
  o = vec4(pow(col, vec3(0.8)), edge * clamp(max(hole, lum * 2.5), 0.0, 1.0)); // la sombra es negra y opaca; el cielo, transparente
}`;
function make(cv) {
  const gl = cv.getContext('webgl2', { premultipliedAlpha: false, alpha: true, antialias: false });
  if (!gl) return null;
  const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(p, 0, 'p'); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(p, 'uR'), uT = gl.getUniformLocation(p, 'uT');
  return (t) => { const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr); if (!w || !h) return;
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(p); gl.uniform2f(uR, w, h); gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3); };
}
// respaldo sin WebGL2: un anillo dibujado
function flat(cv) { const g = cv.getContext('2d'); return () => { const dpr = Math.min(devicePixelRatio || 1, 2), w = Math.round(cv.clientWidth * dpr); cv.width = cv.height = w; const c = w / 2;
  const gr = g.createRadialGradient(c, c, w * 0.18, c, c, w * 0.48); gr.addColorStop(0, '#000'); gr.addColorStop(0.42, '#000'); gr.addColorStop(0.5, '#ffd9a0'); gr.addColorStop(0.65, 'rgba(255,140,50,.5)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, w); }; }
let draw = null, on = false, t0 = 0, failed = false;
function start() { const cv = document.getElementById('homeO'); if (!cv) return;
  if (!draw) { try { draw = make(cv); } catch (e) { console.warn('O de RAO sin WebGL2:', e.message); draw = null; failed = true; } if (!draw) draw = flat(cv); }
  on = true; t0 = performance.now(); const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  let last = 0; const loop = (now) => { if (!on) return; if (now - last > 40) { last = now; draw((now - t0) / 1000); } if (!still) requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
function stop() { on = false; }
window.HOME_BH = { start, stop, get failed() { return failed; } };
})();
