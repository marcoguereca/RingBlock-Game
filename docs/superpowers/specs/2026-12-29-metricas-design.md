# Métricas con GameAnalytics (versión 1.15.1)

**Estado:** aprobado por Marco el 2026-12-29. Se construye al terminar la 1.15
(tutorial) y se publica **antes** del primer video y de las peleas en línea.

## Para qué

Que Marco vea en un solo lugar cómo va el juego y con eso decida cómo hacerlo crecer.

**Lo que pidió Marco**

- Un lugar con las estadísticas del juego, como lo hace la industria: cuántos entran, cómo juegan, si vuelven.
- Usar **GameAnalytics en su plan gratis**.

**Preguntas que debe responder**

1. ¿Cuántos juegan y de dónde llegan (cada video, itch.io, enlaces compartidos)?
2. ¿Dónde se van: al cargar, en el tutorial, en la primera pelea?
3. ¿Vuelven al día siguiente y a los 7 días? ¿Cuánto tiempo juegan?
4. ¿Qué modos se usan y qué rival frena a la gente?

**No incluye:** anuncios, Google Ads, pruebas A/B, el plan Pro, un panel propio, estadísticas de peleas en
línea (se suman con ellas) ni mandar cuentas, récords o mensajes a GameAnalytics.

**Sería un fracaso si:** el juego tarda más en abrir, se traba cuando GameAnalytics no responde, se manda
algo que identifique a una persona, o el aviso de privacidad dice algo distinto de lo que pasa.

## Formas que se consideraron

| Forma | A favor | En contra |
|---|---|---|
| **GameAnalytics (elegida por Marco)** | Herramienta de la industria para juegos; gratis y sin tope de jugadores; gráficas listas | Datos en otra empresa, un número por navegador, eventos propios solo 3 meses |
| Panel propio en Cloudflare | Sin identificar a nadie; junta cuentas y mensajes | Hay que construirlo y mantenerlo |
| Google Analytics | El más conocido; se une con Google Ads | Pensado para páginas |

## Lo que se revisó de privacidad

> **Nota del 2026-12-29 (al escribir la guía).** Lo de abajo se queda como se revisó, con estos cambios:
>
> - Sus [preguntas frecuentes](https://www.gameanalytics.com/trust/privacy-faq) (3.5) y sus
>   [reglas para desarrolladores](https://www.gameanalytics.com/trust/developer-policy) (sección 4) piden
>   configurar como infantil el juego que **es probable** que jueguen niños: avisar a
>   `privacy@gameanalytics.com` con el número del juego. Declararlo es decisión de Marco, antes de publicar.
>   El mensaje nuevo está en [la guía](../../metricas.md#mensaje-para-gameanalytics).
> - Paso nuevo antes de publicar: el mensaje se manda solo si la decisión es sí; si es no, no se
>   publica midiendo así (o sale sin claves, o se construye una pregunta de edad).
> - La dirección recortada: las preguntas frecuentes dicen unos 5 días; el aviso de privacidad, hasta 30.
> - A los 3 meses los eventos de avance y propios pierden detalle (no dice que se borren).
> - Los eventos propios no se pueden filtrar por origen
>   ([tipos de eventos](https://docs.gameanalytics.com/event-tracking-and-integrations/sdks-and-collection-api/api/event-types/)).

**Qué guarda.** Leído en el código de su programa (5.1.0) y en su
[aviso de privacidad](https://www.gameanalytics.com/trust/privacy-notice):

- Un número al azar por navegador, que se queda guardado ahí. No es el nombre ni la cuenta.
- Sistema, navegador, modelo de aparato, tipo de conexión, número de visita y hora.
- País, región y ciudad aproximados, sacados de la dirección de internet. Su aviso dice que la dirección
  recortada se guarda hasta 30 días; su documentación técnica dice que no se guarda. No coinciden.
- Los eventos del juego: hasta 12 meses. Los guardan en Estados Unidos.
- Dicen que no venden los datos ni hacen perfiles para anuncios. Sí usan sumas sin identificar para
  comparar juegos y mejorar sus modelos.

**Niños.**

- Sus [condiciones](https://www.gameanalytics.com/terms) dejan en manos de quien hace el juego decidir si
  está dirigido a niños, y dar los avisos y pedir los permisos que hagan falta.
- Mencionan un ajuste para juegos dirigidos a niños, pero **no se encontró** en su documentación.
- En Estados Unidos, la regla para menores de 13 (COPPA) cuenta ese número como dato personal. Permite usarlo
  sin permiso de los padres si solo sirve para que el juego funcione y se analice, **pero pide un aviso**
  ([312.5(c)(7)](https://www.law.cornell.edu/cfr/text/16/312.5)). Ese aviso debe traer
  [nombre, dirección, teléfono y correo](https://www.law.cornell.edu/cfr/text/16/312.4) de quien opera el juego.
- Se aplica a servicios **comerciales** dirigidos a niños. Para decidirlo miran, entre otras cosas, el tema, los
  dibujos y los personajes ([312.2](https://www.law.cornell.edu/cfr/text/16/312.2)). Mini Rumble hoy no cobra
  ni tiene anuncios, pero no está claro de qué lado queda. Esto no es una opinión legal.

**Conclusión:** se puede usar con las medidas de abajo. Queda una condición: si el juego empieza a ganar
dinero o se anuncia para niños, esto se revisa **antes**, porque el aviso podría exigir publicar el nombre
de Marco, y él no quiere. No se revisaron las leyes de cada país (tampoco las de México).

## Lo que cambia para quien juega

- En **Configuración**, una casilla: «Mandar datos de uso» y, en pequeño, «Nos ayuda a mejorar el juego. No
  lleva tu nombre.» Viene marcada. Al quitarla se deja de mandar de inmediato y se borra lo que
  GameAnalytics guardó en ese navegador.
- **En Europa y Reino Unido no se mide** (según la zona horaria del aparato), porque ahí guardar ese número
  suele pedir permiso antes. Tampoco si el navegador pide no ser seguido (`globalPrivacyControl` o
  `doNotTrack`).
- El aviso de privacidad, en los dos idiomas, cambia «no tiene herramientas de seguimiento» por qué se manda,
  a quién, para qué, cuánto dura y cómo apagarlo.
- Nada más: ni ventanas ni preguntas al entrar.

## Qué se mide

GameAnalytics ya da solo: jugadores por día, nuevos, regreso, visitas, duración, país y aparato.

| Evento | Cuándo | Responde |
|---|---|---|
| `carga` (segundos) | Se puede tocar el juego | ¿Tarda en abrir? |
| `tutorial:empieza`, `tutorial:paso:<lección>`, `tutorial:termina`, `tutorial:salta` | Recorrido de la 1.15 | ¿Dónde se atoran? |
| `pelea:empieza:<modo>`, `pelea:termina:<modo>:<gana o pierde>` | Pelea libre, Battle Royale y 2 jugadores | ¿Qué se juega? |
| Avance `torneo:<rival>`, `reto`, `semanal` (empieza, gana, pierde) | Torneo, reto del día y reto semanal | ¿Qué rival frena? |
| `hito:pelea1`, `hito:pelea3` | Al terminar la 1.ª y la 3.ª pelea en ese navegador, sin contar el tutorial | ¿Se quedan? |
| `compartir` | Se compartió o copió un reto | ¿Lo recomiendan? |
| `error` | Fallo del juego: tipo y versión, sin direcciones ni textos de la persona; máximo 5 por visita | ¿Algo se rompió? |

**De dónde llegan.** El enlace lleva `?de=`: `tiktok`, `instagram`, `youtube`, `facebook`, `compartir`. Para
saber cuál video fue, se agrega un número: `?de=tiktok-3` manda el origen `tiktok` y el evento
`llegada:tiktok-3`. Sin enlace se usa la página de la que viene (itch.io, buscador) o `directo`. Se
aceptan solo valores de la lista; lo demás es `otro`. Vale **la primera llegada** y se conserva.

**Nunca se manda:** apodo, cuenta, código de respaldo, nombres de combinaciones, mensajes ni la dirección
completa de la página.

## Lo que ve Marco

En GameAnalytics, un tablero «Mini Rumble»: jugadores y nuevos, regreso al día 1 y 7, tiempo de juego,
origen, modos y errores; y un embudo: **abre > termina tutorial > 1.ª pelea > 3 peleas**.

Metas para compararse, de [CrazyGames](https://docs.crazygames.com/resources/basic-launch-metrics/): 10–15%
de regreso al día siguiente y más de 10 minutos de juego. Con pocos jugadores los porcentajes brincan mucho:
no sacar conclusiones con menos de unos 100 jugadores nuevos.

**Historial:** los eventos propios se borran a los 3 meses. Una vez al mes se apuntan los números del tablero
en `artifacts/metricas.csv` (no se sube al repositorio).

## Cómo se construye (decisiones de Claude)

- Un archivo nuevo, `src/metrics/metrics.ts`, es el único que conoce GameAnalytics. El juego llama a funciones
  como `track('compartir')`. Si algo falla, se ignora y el juego sigue.
- Paquete oficial `gameanalytics`, en versión fija. Pesa unos 24 KB comprimido y se baja **después** de que el
  juego ya se puede usar.
- Reglas puras y probadas aparte: de dónde llega, cuándo se permite medir y nombres de eventos.
- **Claves:** no van en el repositorio. `VITE_GA_KEY` y `VITE_GA_SECRET` se ponen como variables de
  compilación en Cloudflare y en `.env.itch` (se agrega a `.gitignore`) para el zip de itch.io. Aviso: por ser
  un juego de navegador, quedan visibles dentro del juego publicado; así funciona su programa. No dan acceso al
  tablero, pero alguien podría mandar datos falsos.
- **Sin claves no se mide.** Así quedan fuera las pruebas, la página de GitHub y la computadora de Marco al
  programar. Para no contarse en el juego publicado, Marco apaga la casilla en sus aparatos.
- Cloudflare e itch.io van al mismo tablero, separados por lugar.

## Lo que hace cada quien

**Marco:** crear la cuenta de GameAnalytics (con el correo del estudio y sin su nombre en el juego), aceptar
las condiciones, crear el juego «Mini Rumble» para web y poner las dos claves en Cloudflare.

**Claude:** construir, probar, armar el tablero con Marco, actualizar documentos y, con permiso, publicar en
Cloudflare e itch.io.

**Antes de publicar:** preguntar al soporte de GameAnalytics dónde está el ajuste para juegos con niños y si
guardan la dirección de internet. Claude redacta el mensaje; lo manda Marco. Sin respuesta clara, se decide
de nuevo.

## Cómo se comprueba

- Pruebas de reglas: origen, zonas donde no se mide, casilla apagada, valores raros en `?de=`, sin claves.
- En navegador: con GameAnalytics bloqueado el juego funciona igual; al apagar la casilla no sale ninguna
  petición más y se borra lo guardado; lo enviado no lleva nada de la lista «Nunca se manda».
- Una visita real desde Cloudflare y otra desde itch.io aparecen en el tablero con su origen.
- El tiempo hasta poder jugar no cambia.
