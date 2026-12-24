# Reto del día (versión 1.6) — plan

> **For agentic workers:** se ejecuta con superpowers:executing-plans, en esta sesión, con TDD.

**Meta:** un reto diario, igual para todos, con tiempo, racha, piezas y un dato de minisumo.
**Diseño:** `docs/superpowers/specs/2026-12-24-retos-del-dia-design.md`.
**Base:** reglas puras en `src/rules` (sin página ni reloj; azar con semilla), 30 pasos por segundo.

## Reglas que valen en todas las tareas
- Español e inglés (`src/i18n`); la prueba de textos no deja español fuera de ahí.
- Primero celular acostado (667×320). Sin nombre del autor en lo publicado.
- Sin unir a `main` sin permiso de Marco.

## Review Focus
1. Cambio de día con el reto abierto: el resultado cuenta para el día en que empezó.
2. Guardado dañado o viejo: se empieza la racha de cero sin romper el juego.
3. Pieza regalada y luego ganar en el torneo: no se duplica ni se pierde una pieza.
4. Revancha o salir a la mitad: no queda la regla del reto puesta en otras peleas.
5. Celular acostado: panel y resultado caben sin tapar botones.

## Tareas
1. **Páginas separadas** (hecho, b24cda4).
2. **Reto del día** — `src/rules/challenge.ts`, `tests/rules/challenge.test.ts`.
   `challengeFor(day)`, `createRun(challenge, stats)`, `stepRun(run, intents)`; `createBout` acepta
   `winsNeeded`. Prueba: misma fecha → mismo reto; fin de semana → México; «sin embestir» pierde al
   embestir; «tres embestidas» ignora la cuarta; **un bot con el robot inicial gana cada combinación**.
3. **Marca, racha y piezas** — `src/save/daily.ts`, `gifts` en `src/save/progress.ts`,
   `tests/rules/daily.test.ts`. Racha: mismo día, día saltado, cambio de mes; pieza cada 3 días,
   primero de rivales vencidos; con todas, ninguna.
4. **Pantallas** — `src/ui/challengePanel.ts`, `index.html`, `src/styles.css`, `src/game/Game.ts`,
   textos. Botón en el estadio, panel previo (regla, rival, lugar, mejor tiempo, racha, elegir robot),
   pelea de un asalto con cuenta de 3 s, resultado y compartir. Atajo `startChallenge(day)`.
5. **Datos de minisumo** — `src/i18n/facts.ts`, comprobados contra reglamentos publicados.
6. **Probar y revisar** — navegador y celular acostado en los dos idiomas, `npm run build`,
   revisión de la rama por un segundo agente, versión 1.6.0 y notas.
