# RAO — Research and Observe

Simulador web de agujeros negros y astros, liviano (una sola página, sin dependencias) y pensado para celular y PC.

## Qué hay
- **Agujero negro de Kerr** con trazado de rayos exacto en la placa de video (WebGL2): masa, giro, disco de acreción (Novikov-Thorne, Doppler y corrimiento al rojo), estrellas con lente gravitacional, cámaras orbitar / volar / caer (cruza el horizonte).
- **Laboratorio de marea**: espaguetificación de planetas y estrellas (partículas en geodésicas de Kerr + autogravedad), gas que vuelve, choca, forma disco y produce un destello (modelo ilustrativo), curva de luz.
- **De dónde viene la luz**, **disco que gira**, **embudo del espacio**.
- **Órbitas y proceso de Penrose**.

## Estructura
- `src/physics.js` — física de Kerr (Kerr-Schild cartesiano, G=c=M=1), testeable en Node.
- `src/shader.glsl` — la misma física en la GPU.
- `src/sim.js` — simulación de marea (corre en un Web Worker).
- `src/app.js`, `src/lab.js`, `src/extras.js`, `src/orbits.js` — interfaz.
- `build.py` — arma `dist/index.html` (archivo único).
- `test/` — tests de física (`node test/physics.test.js`, `sim.test.js`, `orbits.test.js`, `matrix.js`).
- `docs/` — diseño y plan.

## Construir
```
python3 build.py      # genera dist/index.html
node test/physics.test.js && node test/sim.test.js && node test/orbits.test.js
```
