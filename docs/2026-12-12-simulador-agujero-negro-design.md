# Simulador de agujero negro — Etapa 1 (diseño aprobado 2026-12-12)

## Intención
Lucas quiere ver con sus ojos lo que lee de relatividad general (lee The Science of Interstellar). Simulador realista, navegable en celular (Ulefone Armor 30T Pro, Dimensity 7300X) y PC (GTX 1650 Ti), liviano.
Etapas futuras (no ahora): espaguetificación de un planeta de masa configurable; sección de aprendizaje de estrellas de neutrones.

## Objetivos
- Trazado de rayos nulos en métrica de Kerr exacta (integración del Hamiltoniano en coordenadas Kerr-Schild cartesianas, penetran el horizonte).
- Parámetros: masa (M☉), giro a/M 0–0,998, disco on/off, tasa de acreción/temperatura, Doppler+corrimiento on/off, temperatura visual exagerada (marcada como tal).
- Cámara: orbitar (drag/pinch), vuelo libre (joystick táctil / WASD), caída libre geodésica real cruzando el horizonte.
- Observador: modos orbitar/vuelo = observador ZAMO (no puede quedarse quieto dentro de la ergosfera; se avisa). Caída = observador en geodésica temporal desde reposo.
- Panel de datos en vivo con "?" explicativo: r+, r-, ergosfera ecuatorial, órbitas de fotones pro/retro, ISCO pro/retro, dilatación temporal de la cámara, velocidad local, tiempo propio en caída.
- Disco delgado Novikov-Thorne desde ISCO, color de cuerpo negro, factor g (Doppler+gravitacional), intensidad ∝ g⁴.
- Fondo de estrellas procedural con colores de temperatura + banda galáctica; blueshift/aberración del observador.
- Calidad adaptativa: baja resolución en movimiento, refina al soltar.
- UI en español, una sola página HTML, sin dependencias.

## No objetivos
- Disco grueso/turbulento GRMHD, jets, ondas gravitatorias.
- Foto real del cielo (procedural).

## Anti-objetivos
- Efectos "de película" presentados como reales.
- Que no ande en el celular.

## Enfoques
- A (elegido): WebGL2 fragment shader, una página. Única opción que da Kerr exacto + cámara dentro del horizonte.
- B: tablas de deflexión precalculadas — descartado, no soporta giro ni interior.
- C: WebGPU — descartado, soporte desigual en Android, no suma.

## Queda al constructor
Paso de integración, límites de pasos, estética de UI, textos explicativos.
