# Menú del gran estadio: plan de construcción

> Se ejecuta en esta misma sesión, tarea por tarea (superpowers:executing-plans).

**Goal:** cambiar el menú de una sola área por la calle del gran estadio.
**Architecture:** la calle (casillas, estaciones, carteles) son datos; el movimiento son reglas puras; el dibujo solo las muestra. `Game.ts` decide qué abre cada estación, como hoy.
**Tech Stack:** TypeScript, Three.js, Vitest, Playwright.
**Spec:** `docs/superpowers/specs/2026-12-29-menu-gran-estadio-design.md` (aprobado por Marco el 2026-12-29).

## Global Constraints

- Ningún viaje automático pasa de 1.6 s. Botones de área de 40 px o más en celular.
- Los identificadores de estación (`solo`, `dos`, …) no cambian. Textos en español e inglés.
- «Reducir movimiento» deja quietos público, reflectores, grúa y robots de adorno.
- Sin herramientas nuevas y sin publicar. `propuestas/` no entra en el juego.

## Review Focus

- Soltar la tecla fuera de la ventana: el robot no se queda rodando.
- Abrir un panel con una tecla apretada: el robot se detiene.
- Tocar un botón de área y luego Enter: entra a la opción, no repite el botón.
- Salir del menú: luz, sombras y niebla del ring quedan como antes.
- Dedo que arrastra y suelta sobre un letrero: no entra por accidente.

## Tasks

- [x] **1. Calle y movimiento.** `src/data/street.ts`: `StationId`, `AreaId`, `STATIONS`, `AREAS`, `SIGNS`, `CELLS`, `areaAt(x)`. `src/rules/street.ts`: `pathTo(from, to)`, `drive(pos, dx, dz, step)`, `rollSpeed(cells)`. Prueba `tests/rules/street.test.ts`: todo destino es alcanzable desde todos, nada cruza casillas bloqueadas, no se sale de la calle, ningún viaje pasa de 1.6 s. Sustituye a `island.test.ts` (la prueba del control se conserva).
- [x] **2. Dibujo.** `stationProps.ts` y `land.ts` salen de `islandView.ts`; `streetPieces.ts`, `streetAreas.ts` y `bigStadium.ts` salen de la maqueta; `streetView.ts` reemplaza a `islandView.ts`. Se borran `islandView.ts` y `stadium.ts`. Público a la mitad en calidad media; sin reflectores en baja.
- [x] **3. Pantalla.** `IslandScreen` con dirección sostenida, fila de áreas y tarjeta sin opción. `Game.ts`: arrastrar, tocar, cámara, luz y niebla. Nombres nuevos en los dos idiomas.
- [x] **4. Tutorial.** Orden de la calle y aro que rodea cada opción.
- [x] **5. Revisión.** `tests/e2e/menu.spec.ts` (8 opciones, 8 carteles, 5 áreas, volver al mismo lugar), pruebas existentes, fotos en computadora y celular, y tiempo de arranque.
- [x] **6. Documentos.** `como-jugar.md`, `codigo.md`, `ARQUITECTURA.md`.
