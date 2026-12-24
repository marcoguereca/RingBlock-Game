# Versión 1.6: el reto del día — diseño

Fecha: 2026-12-24. Estado: **por aprobar**. No hay nada construido.

## Para qué

Que la gente tenga un motivo para volver cada día, pueda compartir su marca y aprenda un poco de
minisumo. Sin servidor y sin gastar.

## Lo que decidió Marco

| Tema | Respuesta |
|---|---|
| Cuántos | Uno al día, el mismo para todos |
| Marca que se comparte | El **tiempo**; se puede repetir y cuenta el mejor |
| Robot | **El de cada quien** (el del taller) |
| Premio | Racha de días seguidos y una pieza cada tanto |
| Origen | El juego lo arma solo con la fecha |

## Cómo se ve

1. En el menú del estadio aparece un botón **Reto de hoy**, con la regla y tu mejor tiempo (no es una
   séptima estación).
2. Antes de pelear: la regla, el rival, el lugar y «elige tu robot».
3. La pelea es **un solo asalto** contra la computadora, con reglas Arcade. El reloj corre desde que
   termina la cuenta regresiva. Perder, empatar o romper la regla permite reintentar al momento.
4. Al ganar: tu tiempo, si mejoraste, tu racha, un **dato de minisumo** y el botón **Compartir**.

Todo en español e inglés, primero para celular acostado.

## Tipos de reto (propuesta de Claude)

Todos se cumplen ganando, para que el tiempo siempre se pueda comparar.

| Reto | Regla |
|---|---|
| Relámpago | Gana lo más rápido que puedas |
| Sin embestir | Gana solo empujando; si embistes, se acaba |
| Tres embestidas | Solo tienes tres |
| Entre peligros | Gana en un lugar con peligros del torneo |
| Todos contra todos | Queda al último en un Battle Royale de 3 |

- Entre semana salen rivales de Japón; sábado y domingo, de México.
- Puede salir un rival o un lugar que todavía no abres en el torneo. El reto no te lo abre ni te da
  su pintura.

## Detalles

- **El día** cambia a medianoche según el reloj del aparato. Alguien puede adelantar el reloj y no se
  evita: no hay premios entre personas ni tabla. Los récords verificados son de una fase posterior.
- **Misma pelea para todos:** la fecha fija el tipo, el rival, el lugar y la semilla del azar (el
  número del que salen los peligros y las decisiones de la computadora). El tiempo se mide en pasos
  del juego, así un celular lento no sale perjudicado.
- **Robot propio:** quien tiene más piezas puede tener ventaja. El texto compartido dice si fue con
  «robot inicial» o «robot mejorado». No incluye el nombre que le hayas puesto.
- **Racha:** cuenta los días seguidos en que cumpliste el reto. Si te saltas uno, vuelve a cero.
- **Pieza:** cada 3 días de racha, una pieza de rival que no tengas (primero de los que ya venciste).
  No cambia la dificultad del torneo. Si ya las tienes todas, solo sigue la racha.
- **Compartir:** en celular abre el menú de compartir; en computadora copia el texto. Ejemplo:
  `Mini Rumble · Reto 24/12 · Sin embestir · 18.4 s · racha 3 · robot inicial` más el enlace.
- **Datos:** unos 30 datos cortos de minisumo, comprobados contra reglamentos publicados.
- Se guarda en el navegador: mejor tiempo del día, racha, último día cumplido y piezas ganadas.

## Formas de hacerlo

| Forma | A favor | En contra |
|---|---|---|
| **Se arma solo con la fecha** (elegida) | Nunca se acaba, sin servidor | Retos menos ingeniosos |
| Escritos a mano | Más ingeniosos | Unos 30 al mes |
| Mezcla | Fechas especiales | Más trabajo |

## Probar antes de publicar

- La misma fecha da siempre el mismo reto.
- Un robot que juega solo, con el **robot inicial**, logra ganar **todas** las combinaciones posibles.
  La que no, no entra.
- Racha y piezas: día repetido, día saltado, cambio de mes y todas las piezas ganadas.
- En el navegador y en celular acostado, en los dos idiomas.

## Cómo se publica

- Antes de construir: la página de **GitHub** pasa a publicar la rama `version-1.6` (pruebas) y
  **Cloudflare** sigue publicando solo `main`. Aprobar este diseño incluye ese cambio.
- Marco prueba en GitHub; solo con su permiso se une a `main`.

## Fuera de esta versión

Récords en línea, cuentas, peleas entre personas y seguidor de línea. **itch.io** y el primer video
van después de publicar la 1.6, con la cuenta que cree Marco.
