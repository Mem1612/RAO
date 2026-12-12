# Simulador de agujero negro (etapa 1) — Plan de implementación

**Goal:** página única que traza rayos en Kerr (WebGL2) con disco, estrellas, tres modos de cámara y panel de datos.
**Architecture:** `src/physics.js` (física compartida, testeable en Node) + `src/shader.glsl` (misma física en GPU) + `src/app.js` (UI, cámara, render bajo demanda por tiles) → `build.py` arma `dist/index.html`.
**Spec:** docs/2026-12-12-simulador-agujero-negro-design.md
**Ejecución:** nativa en esta sesión (el usuario aprobó el diseño; no se usan subagentes).

## Global constraints
- Unidades geométricas G=c=M=1 en el cálculo; masa en M☉ solo para unidades físicas.
- Giro a/M ∈ [0, 0.998]. Kerr-Schild cartesiano, eje de giro = z, disco en z=0.
- Sin dependencias externas. Render solo cuando algo cambia (ahorra batería).

## Review focus
1. a=0 exacto (divisiones por a o raíces degeneradas).
2. Cámara muy cerca del horizonte en modo flotante (debe frenar en 1.05·r+).
3. Caída con giro: detener en el horizonte interior r− (o r≈0 si a=0).
4. Pérdida de contexto WebGL / frame demasiado largo en celular → render por tiles.
5. Pantallas chicas y rotación de pantalla.

### Task 1: física en JS + tests Node
Funciones: `kerrR(x,y,z,a)`, `deriv(state,a)` (Hamiltoniano, ecuaciones de Hamilton analíticas), `rk4`, `zamo(pos,a)`, `tetrad(u,pos,a,fwd,up)`, `iscoR(a,pro)`, `photonR(a,pro)`, `diskTempProfile(a,mdot,Msun)`.
Tests: conservación H; umbral de sombra √27 (a=0) y b críticos pro/retro para a=0.9; ISCO a=0→6, a=1→1/9; α(r=10,a=0)=0.894; caída radial desde r=10 llega a r≈0 en τ≈35.12; Tmax disco 10 M☉ ṁ=0.1 entre 3e6 y 1.5e7 K.

### Task 2: shader GLSL equivalente + render headless
Test: Chrome headless con SwiftShader renderiza a=0 y a=0.9 sin errores; captura visual revisada (sombra, anillo de fotones, disco asimétrico, imagen secundaria del disco).

### Task 3: app (UI, cámaras, panel, explicaciones, render por tiles)
Test: capturas en viewport celular (412×915) y PC (1366×768); modos orbitar/vuelo/caída cambian la imagen; sin errores de consola.

### Task 4: publicar como artefacto
