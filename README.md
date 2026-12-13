# RAO — Research and Observe

**Probalo acá: https://mem1612.github.io/RAO/** (desde el celular, en Chrome: menú ⋮ → *Instalar app* para tenerlo como aplicación y usarlo sin internet).

Un laboratorio de física en una sola página web: agujeros negros, ondas gravitacionales, la vida de las estrellas, el tiempo relativo, la gravedad entre astros, el sistema solar de hoy y el interior de la Tierra, calculados con las leyes reales y explicados paso a paso. Anda en el celular y en la PC, sin instalar nada (y se puede instalar como app, PWA).

## Secciones
- **Agujero negro**: Kerr con trazado de rayos exacto en la placa de video (WebGL2), disco de acreción, lente gravitacional, vista tipo EHT, observador lejano; cámaras para orbitar, volar y caer.
- **De dónde viene la luz**, **Laboratorio de marea** (espaguetificación con gas), órbitas exactas y proceso de Penrose.
- **Sandbox de gravedad**: N cuerpos con corrección relativista, choques (Leinhardt y Stewart), mareas y 16 situaciones.
- **Sistema solar real**: posiciones de JPL de 1800 a 2050.
- **Viaje al centro de la Tierra**: modelo PREM, ondas sísmicas y zona de sombra, túnel a través del planeta.
- **Fusión de dos agujeros negros**: espiral, unión y campaneo; casos reales (GW150914, GW190521…), sonido del chirrido.
- **Vida de las estrellas**: diagrama HR por masa, cúmulos y finales.
- **Gemelos y relojes**: paradoja de los gemelos, GPS, relojes junto a un agujero.
- **Agujero con carga eléctrica**: Kerr-Newman, horizontes, ergosfera y sombra.
- **Sonda con láser**: lo que se ve cuando algo cae a un agujero negro.
- **Anatomía** (46 astros por dentro), **Estrellas de neutrones** (de la supergigante a cada final), **Comparador** lado a lado.
- **Recorridos guiados** y **Acerca de**, con todas las ecuaciones y fuentes.

## Cómo está hecho
- `src/` — física (`*-phys.js`, `physics.js`, `ephem.js`; se pueden probar en Node) e interfaz de cada sección.
- `build.py` — junta todo en `dist/index.html` (una sola página, sin dependencias salvo KaTeX para las fórmulas).
- `build_pwa.py` — arma la versión instalable en `pwa/` (manifest, íconos, service worker, KaTeX local).
- `test/` — pruebas de física en Node (`node test/*.test.js`) y de interfaz con Playwright (`test/combos.py`, `test/hit_all.py`).

## Publicar la PWA
`python3 build.py && python3 build_pwa.py` y subir el contenido de `pwa/` a cualquier hosting con HTTPS (GitHub Pages, Netlify, Cloudflare Pages). Desde el navegador del celular: menú → "Instalar app" o "Agregar a la pantalla principal".

Hecho por Lucas Villega con Claude.
