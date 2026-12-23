# Juego de robots de pelea

Juego para navegador hecho con Three.js, TypeScript y Vite. Estética de bloques (voxel), cámara
inclinada y robots que ruedan de casilla en casilla, inspirado en los juegos tipo Crossy Road, pero con
robots que pelean. Nombres originales; los robots se inspiran en los mini-sumos de Marco (ver ARQUITECTURA.md §2.9).

Responder en español.

## Qué skill usar

Las de esta lista están en `.claude/skills/`. Leer su SKILL.md antes de empezar la tarea.

| Tarea | Skill |
|---|---|
| Crear el juego o hacer un cambio grande | `threejs-game-director` |
| Movimiento, golpes, cámara, físicas, niveles | `threejs-gameplay-systems` |
| Robots, arena, materiales, luces | `threejs-aaa-graphics-builder` |
| Menús, barras de vida, controles táctiles | `threejs-game-ui-designer` |
| Errores, pantalla negra, lentitud | `threejs-debug-profiler` |
| Revisar antes de publicar | `threejs-qa-release` |
| Salas y peleas entre jugadores | `colyseus-multiplayer` |
| Probar en navegador, incluso con dos jugadores | `webapp-testing` |

## Reglas del proyecto

- Cargar solo las skills que la tarea necesita.
- Hacer los modelos con código. No usar generadores externos ni claves de API sin permiso.
- El estilo de bloques es intencional: no cambiarlo por realismo aunque una skill lo sugiera.
- Primero una pelea jugable; después más robots, arenas y efectos.
- En multijugador, el servidor decide posiciones, golpes y vida. El cliente solo envía intenciones.
- Consultar la documentación de la versión instalada de Colyseus antes de copiar ejemplos de la skill.
- GitHub Pages solo sirve la parte estática. El servidor multijugador va en otro servicio.
- Nunca subir claves ni contraseñas al repositorio.
