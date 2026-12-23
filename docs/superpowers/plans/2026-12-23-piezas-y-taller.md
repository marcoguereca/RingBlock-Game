# Piezas y taller (1.3) — plan de implementación

**Objetivo:** que las piezas de los diez rivales se ganen y se puedan montar en Brick, Speedy y Titan.
**Diseño:** `docs/superpowers/specs/2026-12-23-piezas-y-taller-design.md`
**Ejecución:** en esta sesión, tarea por tarea, con pruebas antes del código y revisión propia al final.

## Decisiones
- Un robot es un `Build`: de qué robot sale cada casilla (carcasa, motores, llantas, cuchilla, laterales).
  Un rival es un `Build` completo de sí mismo, así que no hay dos caminos de dibujo ni de reglas.
- Las características salen de las piezas (`rules/stats.ts`); las de Brick, Speedy y Titan no cambian.
- `beaten` sigue siendo la escalera; `wins[rival]` cuenta victorias y de ahí salen las piezas.
- Los rivales sin laterales desde Ryu conservan «robot mejorado» (pedido anterior de Marco).

## Tareas
1. **Catálogo y reglas** — `src/data/parts.ts` (`Build`, `CATALOG`, `DROPS`, `stockBuild`, `buildParts`),
   `rules/types.ts`, `rules/stats.ts`, `rules/match.ts` (empuje, hielo y viento según el agarre).
   Pruebas: `tests/rules/parts.test.ts`.
2. **Premios y guardado** — `save/progress.ts` (`wins`, `builds`, `owns`, `setPart`, `resetBuild`,
   `recordWin` devuelve la pieza; guardados viejos) y `data/tournament.ts` (`rivalKnobs`).
   Pruebas: `tests/rules/progress.test.ts`, `tests/rules/parts.test.ts`.
3. **Dibujo y juego** — `render/models` (`buildLook`), vistas, `Game.ts`, elegir robot, torneo.
4. **Taller** — `render/workshopView.ts`, `ui/workshopScreen.ts`, `index.html`, `styles.css`.
5. **Dificultad y navegador** — partidas simuladas y prueba en computadora y celular acostado.
6. **Documentos, compilar, guardar y subir** a `version-1.3` (sin publicar).

## Qué revisar al final
- Un guardado de la 1.2 (con y sin cuchillas puestas) abre sin errores y recibe sus primeras piezas.
- Una pieza no ganada nunca queda equipada, aunque se edite el guardado.
- Ganar una revancha no avanza la escalera ni repite premios cuando ya no quedan.
- En 2 jugadores, el jugador 2 usa las piezas del robot que elija.
- Clásico sigue sin peligros.
