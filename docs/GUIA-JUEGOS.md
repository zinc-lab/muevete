# Guía para crear juegos en Muévete

Esta guía es la referencia común para diseñar y programar juegos. Se actualiza cada vez que el motor gana una función nueva, para que ningún juego empiece de cero.

- **Para quién es:** juegos para niñas y niños delante de una TV, con el móvil como cámara a 1–2 m.
- **Cómo se juega:** con el cuerpo. No hay mandos ni pantalla táctil durante la partida.
- **Dónde está el código común:** `core/`. Cada juego es un solo archivo en `juegos/`.

## 1. Reglas de diseño

1. **Todo se maneja con el cuerpo.** Para elegir, la mano se mantiene sobre un botón hasta que se llena.
2. **Debe funcionar de cintura para arriba.** No hay que depender de ver pies o rodillas. Si se usan, hay que tener una alternativa con los brazos, como hace Cohete.
3. **Nada de gestos finos.** A 2 m la cámara no distingue dedos ni puños. Se usan manos, brazos, cabeza y tronco.
4. **Partidas cortas:** 30–60 s (`ROUND_S`), con cuenta atrás al empezar y pantalla de resultado al acabar.
5. **Siempre se puede salir:** el botón «II Pausa» lo pone el motor solo, así que no hay que tapar la zona de arriba en el centro.
6. **Las dos manos valen igual,** salvo que el juego pida una concreta.
7. **Avisar si no se ve al jugador:** llamar a `noBodyWarning()` en cada fotograma.
8. **Textos cortos, grandes y en español sencillo:** se leen desde el sofá.

## 2. Puntos del cuerpo

`body` es una lista de 33 puntos `{x, y, v}`, o `null` si no se ve a nadie.

- `x` e `y` van de 0 a 1 sobre la pantalla, ya ajustados al alcance del jugador (ver «Calibración»). 0,0 es arriba a la izquierda.
- `v` (de 0 a 1) indica cuánto se fía la cámara de ese punto.
- La imagen va en espejo: la mano izquierda del jugador sale a la izquierda de la pantalla.

| Constante | Punto | Uso típico |
| --- | --- | --- |
| `NOSE` (0) | Nariz | Altura de la cabeza, agacharse |
| `LSH`, `RSH` (11, 12) | Hombros | Centro del cuerpo, tamaño del jugador |
| `LEL`, `REL` (13, 14) | Codos | Brazos doblados |
| `LWR`, `RWR` (15, 16) | Muñecas (manos) | Tocar cosas, botones |
| `LHIP`, `RHIP` (23, 24) | Caderas | Inclinarse (si se ven) |
| `LKN`, `RKN` (25, 26) | Rodillas | Correr en el sitio (si se ven) |
| `LANK`, `RANK` (27, 28) | Tobillos | Saltar (si se ven) |

Ayudas:

- `vis(i)`: el punto `i` se ve con confianza.
- `handVis(i)`: lo mismo con una exigencia mayor, que descarta manos escondidas.
- `handsList()`: las manos visibles, como lista de puntos.
- `rawBody`: los puntos sin el ajuste de alcance. Casi nunca hace falta.
- Si la cámara pierde a la jugadora menos de 0,4 s (`TOLERANCIA_PERDIDA_MS`), `body` mantiene la última postura en vez de pasar a `null`.
- Todos los puntos llegan ya suavizados contra temblores (filtro «One Euro» en `core/motor.js`, con nivel elegible en Ajustes).

**Medida útil:** el ancho de hombros, `Math.abs(body[RSH].x - body[LSH].x)`, sirve como «regla» para que los umbrales se adapten al tamaño de cada persona. No hay que usar números fijos de pantalla para detectar posturas.

## 3. Acciones (movimientos)

Los movimientos los detecta `core/acciones.js` y significan lo mismo en todos los juegos. Se ajustan a cada jugadora: se miden en «anchos de hombros» desde su postura de pie, que se toma en la pantalla «Colócate». Un juego solo tiene que leer `ACC`, que se actualiza en cada fotograma.

| Acción | Cómo se lee en el código | Cómo se detecta |
| --- | --- | --- |
| Agacharse | `ACC.agachado`, `ACC.evento("agacharse")` | La cabeza baja 0,7 anchos de hombros respecto a estar de pie |
| Saltar | `ACC.enElAire`, `ACC.evento("salto")` | Los hombros suben 0,3 anchos de hombros respecto a estar de pie |
| Inclinarse | `ACC.inclinacion` (-1, 0, 1) | La cabeza se aparta 0,45 anchos de hombros del centro de los hombros |
| Moverse de lado | `ACC.carril` (0, 1, 2) | Tercio de la pantalla donde están los hombros (Esquiva usa además la posición exacta con margen) |
| Brazos arriba | `ACC.brazosArriba` | Las dos manos por encima de la nariz |
| Correr en el sitio | `ACC.evento("paso")`, `ACC.pasos`, `ACC.ritmo` | Rodillas que suben por turnos; si no se ven, manos que suben y bajan por turnos |
| Tocar con la mano | `handsList()` | La mano entra en el radio de un objeto (cada juego decide el radio) |
| Posturas | `POSES` en `juegos/estatuas.js` | Brazos arriba, en cruz, una mano arriba o manos abajo |

- `ACC.evento(...)` vale `true` solo en el fotograma en que empieza el movimiento. Sirve para sumar puntos una sola vez.
- Los umbrales están juntos en `UMBRAL`, al principio de `core/acciones.js`. Si una acción cuesta demasiado o salta sola, se ajusta ahí y cambia en todos los juegos.
- Agacharse y saltar llevan **histéresis** (para dejar de estar agachada hay que subir más de lo que bastó para agacharse) y **confirmación**: el gesto tiene que verse en `UMBRAL.fotogramas` fotogramas seguidos. Así un temblor no cuenta como salto.
- El detector de movimientos (`ACC`) usa los puntos **sin suavizar** (`crudo`): el suavizado frena los gestos rápidos como correr o bracear. El suavizado solo se usa para dibujar a Muvi y para el cursor.
- Si se crea una acción nueva, va en `core/acciones.js` y en esta tabla, no dentro de un juego.

## 4. Funciones del motor

**Escenas y partidas**

- `withCountdown(nombre, comoSeJuega, run, fondo)`: muestra la cuenta atrás y luego llama a `run(t0)`, que devuelve `{ draw(now) }`.
- `resultScreen(nombre, puntos, funcionDelJuego)`: pantalla final con Otra vez y Menú. Guarda el récord.
- `scene = ...`: cambia de pantalla. La pausa la añade el motor (`play`).
- `JUEGOS.push({ label, sub, color, make })`: hace que el juego aparezca en el menú.

**Dibujo** (posiciones y tamaños en fracciones de pantalla, de 0 a 1)

- `drawBg(tipo, now)`: fondo ilustrado. Tipos: `"menu"`, `"stars"`, `"dodge"`, `"poses"`, `"rocket"`.
- `drawSkeleton(colorResaltado, opacidad)`: dibuja a Muvi copiando al jugador.
- `text(texto, x, y, tamaño, color, alineación)`: texto con sombra que siempre cabe en pantalla.
- `hud(puntos, segundosRestantes, extra)`: marcador arriba.
- `holdButtons(botones, now)` y `BTN(x, y, texto, alElegir, color, ancho, alto)`: botones que se pulsan con la mano.
- `ctx`, `W`, `H`: el lienzo y su tamaño en píxeles, para dibujar cosas propias.

**Utilidades:** `rand(a, b)`, `clamp(v, a, b)`, `ROUND_S`.

## 5. Crear un juego nuevo, paso a paso

1. Copia `juegos/_plantilla.js` con un nombre nuevo, por ejemplo `juegos/globos.js`.
2. Cambia el nombre de la función y los textos.
3. Añade en `index.html` la línea `<script src="juegos/globos.js"></script>`, antes de `core/inicio.js`.
4. Pruébalo en el ordenador con «Modo prueba»: el ratón es la cabeza y la mano derecha, A/D levantan un brazo, S pone los brazos en cruz, C agacha, J salta y pulsar espacio varias veces es correr.
5. Pruébalo en el móvil con la cámara, a 1,5 m, con alguien de otra altura.
6. Si has creado una acción nueva, apúntala en la tabla de la sección 3.

## 6. Jugadoras y calibración

Al empezar (y con «Cambiar jugadora») primero se mide a quien está delante, y después dice quién es en «¿Quién juega?» (`core/perfiles.js`, `empezarSesion()`). La medida nueva se guarda en esa jugadora. Cada perfil guarda su color de Muvi, sus récords y su última calibración. La pantalla «Colócate» mide la postura de pie y el alcance de los brazos (`CAL`). Desde entonces `body` está ajustado para que con los brazos estirados se llegue a los bordes de la pantalla. Un juego no tiene que hacer nada: basta con usar `body` y `handsList()`.

## Ventanita de encuadre

En la esquina de abajo a la derecha sale siempre una ventanita con la silueta de la jugadora tal cual la ve la cámara (`core/encuadre.js`). El borde va en verde si está bien colocada y en amarillo si no. Si el problema dura más de 1,5 s, sale un consejo al lado («Da un paso hacia atrás», «Acércate un poco»…). Durante un juego la ventanita es más pequeña, va abajo a la **izquierda** y solo enseña las partes del cuerpo que ese juego usa: ponlas en `puntos` al añadirlo a `JUEGOS` (`cabeza`, `hombros`, `brazos`, `manos`, `piernas`, `tronco`). Si una pantalla no la quiere, añade `sinEncuadre: true` al objeto que devuelve (la calibración lo hace porque ya da sus propios consejos). No pongas botones ni objetos importantes en esas esquinas.

## Instrucción de arriba

Cada juego dice arriba en el centro, con pocas palabras, qué movimiento toca **ahora**: `instruccion("¡Agáchate!", color)` en cada fotograma. Que sea corta (2-4 palabras), con verbo y en el momento justo (por ejemplo, cuando el obstáculo ya se acerca).

## Sombra de ejemplo en la cuenta atrás

Durante el 3-2-1, un Muvi blanco y transparente hace el movimiento del juego con una sola palabra encima (`core/demo.js`), para que las niñas lo entiendan sin leer. Al añadir el juego a `JUEGOS` pon `demo:` con uno de los de `DEMOS` (`manos`, `agacharse`, `posturas`, `correr`) o crea uno nuevo allí: una lista de pasos `{ palabra, pose(f) }`.

## Cuando no te ve bien

Si la postura no es creíble (cabeza por debajo de los hombros, hombros cruzados, tamaño imposible...) o los puntos salen de la imagen, se trata como si no te viera (`posturaFiable()` en `core/motor.js`): `body` pasa a `null` y Muvi desaparece. Si en un juego no te ve más de 1,5 s, el juego se pausa solo. Los juegos deben comprobar `body` antes de usarlo y no castigar a la jugadora cuando es `null`.
