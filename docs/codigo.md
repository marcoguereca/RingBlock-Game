# Cómo está hecho el código

Versión en dibujo: [como-funciona.html](https://marcoguereca.github.io/RingBlock-Game/como-funciona.html)
(el archivo está en `public/como-funciona.html`).

## La idea principal

**Las reglas están separadas del dibujo.** Las reglas solo saben de casillas, robots, empujes y
tiempo; no conocen Three.js ni la página. El dibujo solo **mira** el estado y lo pinta bonito.

```
Teclado / Táctil / Computadora ──► INTENCIONES ──► REGLAS ──► ESTADO + EVENTOS ──► Dibujo, Sonido, Pantalla
```

Una **intención** es lo que un jugador *quiere* hacer en este paso: "rodar a la izquierda",
"cargar", "soltar". No importa si viene del teclado, del dedo o de la computadora. En el futuro
también podrá venir de internet: el servidor correrá **las mismas reglas** y decidirá.

## Un paso del juego (30 veces por segundo)

1. `game/Game.ts` pide una intención por robot: `input/` para personas, `ai/brain.ts` para la computadora.
2. `rules/bout.ts` avanza el asalto con esas intenciones y devuelve el estado nuevo y una lista
   de **eventos** ("empujón", "caída", "fin de asalto"...).
3. Con los eventos, `audio/sfx.ts` suena y `render/effects.ts` lanza chispas o salpicaduras.
4. En cada cuadro de pantalla, `render/` dibuja el estado (suavizando entre pasos) y `ui/hud.ts`
   actualiza reloj, marcador y barras.

## Las partes

| Carpeta | Qué hace | Regla de oro |
|---|---|---|
| `src/rules/` | Casillas, rodar, empujes, embestidas, caídas, asaltos | Sin Three.js, sin página, sin reloj, sin azar sin semilla (hay pruebas que lo vigilan) |
| `src/data/` | Robots y piezas, ring, modos, tiempos, rivales, pinturas, niveles de la computadora | Solo números y mapas |
| `src/ai/` | Cerebro de la computadora: lee el estado y entrega intenciones | No hace trampa: usa las mismas intenciones que un jugador |
| `src/input/` | Teclado, palanca y botón táctiles → intenciones | No toca el estado |
| `src/render/` | Escena, mar, ring, robots de bloques (`models/`), pinturas, efectos, cámara, calle del menú (`streetView.ts`, `streetAreas.ts`, `bigStadium.ts`; sus datos están en `src/data/street.ts` y su movimiento en `src/rules/street.ts`), mapas de Japón y México del torneo (`tourView.ts`), paisajes de cada lugar (`scenery.ts` y un archivo `...Scenery.ts` por lugar; `boxBatch.ts` junta muchos bloques en un solo dibujo) y el tallo o las cajas que caen, las flechas del viento y el remolino (`hazardView.ts`) | Solo lee el estado |
| `src/audio/` | Efectos de sonido (`sfx.ts`) y música (`music.ts`) hechos con Web Audio | Solo reacciona a eventos |
| `src/ui/` | Pantalla del menú (`islandScreen.ts`) y del torneo, dificultad, elegir robot, taller (`workshopScreen.ts`), HUD, pausa, configuración | Sin reglas del juego |
| `src/save/` | Opciones y progreso del torneo en `localStorage`, con número de versión | Un guardado dañado nunca rompe el juego |
| `src/net/` | Peleas en línea: mensajes, conexión, invitaciones y la pelea que avanza con lo que confirma el servidor | No decide golpes: eso es del servidor |
| `server/` | Cuentas, récords, mensajes y salas en línea (`espera.ts` junta rivales; `sala.ts` y `salaCore.ts` llevan la pelea) | Usa las mismas reglas de `src/rules/` |
| `src/game/` | El director: ciclo de paso fijo, cambia de pantalla y conecta todo | El único que conoce a todos |

## Dónde cambiar cada cosa

| Quiero... | Archivo |
|---|---|
| Que un robot sea más rápido o pesado | `src/data/robots.ts` (sus piezas) |
| Las piezas de los rivales: números, nombres y en qué orden se sueltan | `src/data/parts.ts` |
| El cuarto del taller | `src/render/workshopView.ts` |
| El estadio del menú de inicio | `src/render/bigStadium.ts` (alrededor) y `src/render/streetAreas.ts` (la calle) |
| Battle Royale y calor | `src/ui/royaleMenu.ts`, `RING_GRANDE` en `src/data/arenas.ts`, `HEAT` en `src/data/modes.ts` |
| La palanca del celular | `src/input/stick.ts`, `src/input/touch.ts` |
| El ajuste de ventanas al tamaño de la pantalla | `src/ui/fit.ts` |
| Las imágenes de las piezas y la animación del premio | `src/render/partThumbs.ts`, `src/ui/prizeScreen.ts` |
| Qué robots se pueden elegir en cada pantalla | `src/save/roster.ts` |
| Cambiar tiempos de asalto, tambaleo o encogimiento | `src/data/modes.ts` |
| Cambiar distancias de empuje o tiempos de carga | `src/data/timing.ts` |
| Que la computadora juegue distinto | `src/data/ai.ts` y `src/data/tournament.ts` |
| Una pintura nueva | `src/data/paints.ts` |
| Cambiar la forma de un robot | `src/render/models/` (la versión del juego es la B) |
| La música | `src/data/music.ts` (las notas están escritas como texto) |
| Las cuchillas laterales | Reglas en `src/rules/match.ts`, lentitud de carga en `src/rules/stats.ts`, dibujo en `src/render/models/` (cada robot en su archivo `...Kit.ts`; la bisagra en `parts.ts`) |
| Las letras y los colores de menús y tarjetas | `src/theme.css` (el estilo) y `src/styles.css` (lugar y tamaño); letras en `src/fonts/`, licencias en `public/licencia-letras.txt` |
| El tutorial | Orden y pasos en `src/game/Tutorial.ts`, lecciones en `src/rules/tutorial.ts`, globo en `src/ui/tutorialPanel.ts`, cuándo sale en `src/save/tutorial.ts`; textos `tut.*` en `src/i18n/texts.ts` |
| Cambiar el ring | `src/data/arenas.ts` (es un mapa de texto) |
| Lugares y sus peligros (cada cuánto, cuánto avisa...) | `src/data/environments.ts`; el lugar de cada rival en `src/data/tournament.ts` |

## Pruebas

| Comando | Qué revisa |
|---|---|
| `npm test` | 274 pruebas de reglas, piezas, peligros, computadora, torneo, guardado, modelos y caminos del menú (Vitest, en segundos) |
| `npm run build` | Pruebas + revisión de tipos + compilación en `dist/` |
| `npm run test:e2e` | Robot probador: abre el juego en un navegador y juega (Playwright) |

Al programar, `npm run dev` abre el juego en <http://127.0.0.1:5188> con atajos de prueba en
`window.__THREE_GAME_TEST_HOOKS__`. La versión publicada no los trae: `?pruebas=1` y `?admin=1` solo funcionan en esta computadora o en la red de casa.
