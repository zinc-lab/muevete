# Muévete

Juegos con el cuerpo usando la cámara del móvil o del ordenador. La detección de pose usa MediaPipe Pose Landmarker en el navegador; el vídeo no sale del dispositivo.

Juegos: Estrellas, Esquiva, Estatuas y Cohete. En el menú se elige levantando la mano y manteniéndola sobre un juego.

## Cómo está organizado

- `index.html`: la página (menú, ajustes y la lista de archivos que carga).
- `core/`: lo común a todos los juegos: `motor.js` (cámara y detección del cuerpo), `avatar.js` (Muvi), `fondos.js`, `interfaz.js` (botones, menú, pausa, resultados) e `inicio.js` (arranque).
- `juegos/`: un archivo por juego. Cada uno termina con `JUEGOS.push({...})` para aparecer en el menú.

Para añadir un juego: crear `juegos/nuevo.js` y añadir su línea `<script>` en `index.html`, antes de `core/inicio.js`.
