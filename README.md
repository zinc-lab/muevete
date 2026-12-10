# Muévete

Juegos con el cuerpo usando la cámara del móvil o del ordenador. La detección de pose usa MediaPipe Pose Landmarker en el navegador; el vídeo no sale del dispositivo.

Juegos: Estrellas, Esquiva, Estatuas y Cohete. En el menú se elige levantando la mano y manteniéndola sobre un juego.

## Cómo está organizado

- `index.html`: la página (menú, ajustes y la lista de archivos que carga).
- `core/`: lo común a todos los juegos: `motor.js` (cámara y detección del cuerpo), `avatar.js` (Muvi), `fondos.js`, `interfaz.js` (botones, menú, pausa, resultados), `calibrar.js` (pantalla Colócate), `perfiles.js` (jugadoras), `acciones.js` (movimientos) e `inicio.js` (arranque).
- `juegos/`: un archivo por juego. Cada uno termina con `JUEGOS.push({...})` para aparecer en el menú.

Para añadir un juego, sigue [docs/GUIA-JUEGOS.md](docs/GUIA-JUEGOS.md) y parte de `juegos/_plantilla.js`. Para colaborar, mira [CONTRIBUTING.md](CONTRIBUTING.md).

Jugar: https://zinc-lab.github.io/muevete/

## Licencia

Copyright (C) 2026 zinc-lab. Publicado bajo la licencia [GNU AGPL v3 o posterior](LICENSE): cualquiera puede usarlo, modificarlo y compartirlo, pero cualquier versión modificada, también si se publica como web, debe seguir siendo abierta y bajo esta misma licencia.
