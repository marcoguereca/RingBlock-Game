# Cuentas opcionales y récords (fase 3)

Estado: **aprobado** el 2026-12-25. Entregas 1 y 2 publicadas; la 3 (récords) está construida en la rama `version-1.14`, sin publicar.

## Para qué

- Que quien juega **no pierda su partida** al borrar los datos, cambiar de teléfono o dejar de entrar.
- Una tabla diaria de récords del reto, para que den ganas de volver.

## Lo que sí y lo que no

Sí:
- Jugar sin cuenta sigue igual que hoy.
- Guardar la partida con Google, con GitHub o con un código de respaldo.
- Tabla de récords del reto del día, con apodo y el robot usado, comprobada por el servidor.
- Gratis en Cloudflare.

No (por ahora):
- Entrar con correo (pide dominio propio), Facebook u otros.
- Chat, amigos, perfiles, foto o nombre real.
- Impedir que alguien con conocimientos se regale piezas en su propio aparato.
- Detectar a un programa que juegue solo.

## Formas que se consideraron

| Forma | A favor | En contra |
|---|---|---|
| **Copia de la partida (elegida)** | El juego sigue como hoy y funciona sin conexión | Alguien podría regalarse piezas |
| El servidor manda en cada pelea | Mucho más difícil hacer trampa | Mucho más trabajo y habría que jugar conectado |
| Servicio externo (Firebase y similares) | El inicio de sesión viene hecho | Otra empresa, otra cuenta y sus condiciones |

## Pantallas (maqueta aprobada el 2026-12-25)

1. Botón con un muñeco de bloques arriba, junto al «?».
2. **Guarda tu partida** (sin cuenta): «Continuar con Google», «Continuar con GitHub», «Crear código de respaldo» y «Ya tengo un código».
3. **Tu partida** (con cuenta): apodo, estado de la copia, código, cerrar sesión y borrar la cuenta.
4. Botón **Récords** en el reto del día: podio de tres, los siguientes dos y tu lugar, cada uno con su robot.

Fondo azul marino y tarjetas naranja, azul, morada y verde; sin blanco puro en los paneles. El botón de Google sigue su guía de marca (fondo blanco, «G» de cuatro colores, letra Roboto). La letra va incluida en el juego, para no pedirla a Google en cada visita. Todo en español e inglés.

La maqueta está solo en la computadora de desarrollo (`.superpowers/inspiracion/maqueta-cuentas.*`).

## La cuenta

- **Sin datos personales.** De Google se pide solo `openid`; de GitHub, ningún permiso extra. Del proveedor se guarda únicamente una huella de su número de usuario: ni nombre, ni correo, ni foto.
- **Apodo:** el servidor lo arma con dos palabras de una lista y un número. Se puede pedir otro. Se muestra en el idioma de quien lo ve.
- **Código de respaldo:** con la forma `ROCA-7KQ2-AZUL-9MTX`, sin letras que se confundan. Toda cuenta puede tener uno. El servidor guarda solo su huella, así que no puede volver a enseñarlo: queda visible en el aparato donde se creó, y en otro se puede crear uno nuevo, que anula el anterior. Hay un límite de intentos por minuto.
- **Sin recuperación posible** si se pierde el código y no se unió Google ni GitHub. La pantalla lo dice claramente.
- **Unir formas de entrar:** desde «Tu partida» se puede agregar Google o GitHub a la misma cuenta. Sin unirlas, entrar con uno y con otro crea dos cuentas distintas.
- **Seguir dentro:** en la página principal, el servidor deja una galleta que el juego no puede leer. Según [WebKit](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/), el borrado de Safari a los 7 días alcanza a lo que guardan las páginas con su código, así que esta debería sobrevivir y devolver la partida sola. Hay que probarlo en un iPhone.
- **Cerrar sesión** no borra nada del aparato. **Borrar mi cuenta** quita del servidor la cuenta, la copia y los récords; la partida del aparato se queda.

## La copia de la partida

Se copia: torneo, victorias, piezas, pinturas, armados, combinaciones, skins, racha, protectores y avance semanal. No se copian las opciones (volumen, calidad, idioma), que son de cada aparato.

Cuándo: al abrir el juego se baja; después de ganar o cambiar algo se sube; sin conexión se sube más tarde. «Tu partida» muestra cuándo fue la última copia.

Cómo se juntan (lo hace el servidor, con el mismo código de limpieza que usa el juego):

- **Caso normal** (el aparato tenía la última copia): vale lo que manda el aparato, así que borrar una combinación la borra de verdad.
- **Dos aparatos que se separaron**, o un aparato con avance que se conecta por primera vez:
  - Torneo, victorias y piezas de skins: lo mayor de los dos, sin repetir.
  - Avance semanal: el de la semana más reciente; si es la misma, lo mayor.
  - Racha y protectores: los de la partida cuyo último día cumplido sea más reciente. Los días cumplidos se juntan y en un mismo día vale el mejor tiempo.
  - Armados y pinturas: los del aparato que cambió algo más recientemente.
  - Combinaciones: se juntan las de los dos, hasta 12, primero las más recientes. Puede reaparecer una que se había borrado; es preferible a perder una.
- **En todos los casos, lo ganado nunca baja.**
- **Otra cuenta en el mismo aparato** (un teléfono compartido): no se mezclan. Se carga la partida de la cuenta que entra; la anterior queda en su cuenta. Si tenía cambios sin subir, el juego la aparta en el aparato y la sube cuando vuelva esa cuenta.

El servidor limita el tamaño de la copia y cuántas veces por minuto se puede subir, crear cuentas o probar códigos. Para eso cuenta por un rato la dirección de internet, sin guardarla.

Como resguardo ante un error nuestro, Cloudflare permite devolver la base de datos a [cualquier momento de los últimos 7 días](https://developers.cloudflare.com/d1/reference/time-travel/). Las cuentas no se borran solas por falta de uso.

## Récords

- Al ganar el reto con cuenta, el juego manda el día, el robot y **los botones que se pulsaron en cada paso**.
- El servidor repite la pelea. Solo entra si de verdad se ganó, y el tiempo lo calcula él.
- Una fila por cuenta y por día, con el mejor tiempo. Con tiempos iguales, va primero quien llegó antes.
- Entra cualquier robot; se guarda cuál para dibujarlo. Se comprueba que sus piezas existan, no que se hayan ganado.
- La tabla cambia cada día. El día es el del reloj del aparato; el servidor acepta el de ayer, hoy o mañana según su hora, por las zonas horarias. Las tablas viejas se borran a los 7 días.
- Sin cuenta, el juego guarda la mejor repetición de hoy y la manda si se crea la cuenta ese mismo día.
- Si las reglas del juego cambiaron, una versión vieja no entra y se pide actualizar. Una prueba fallará si las reglas cambian sin subir ese número.
- La repetición usa un Durable Object, porque algunos retos tardan más de lo que permite un Worker gratis (medido: 3.6 ms de mediana y 18 ms el peor, contra 10 ms).

## Dónde funciona cada forma de entrar

| Dónde se juega | Google y GitHub | Código | Récords |
|---|---|---|---|
| Página principal (Cloudflare) | Sí | Sí | Sí |
| itch.io y página de pruebas | No; se ofrece abrir la página principal | Sí | Sí |
| Navegador dentro de Instagram o TikTok | Google suele rechazarlo; se pide abrir en el navegador | Sí | Sí |

Cada dirección guarda su propia partida en el aparato. Para pasarla de itch.io a la página principal: crear código en una y escribirlo en la otra.

## Privacidad y niños

- Página de aviso de privacidad en los dos idiomas: qué se guarda, para qué y cómo borrarlo. Al borrar, los respaldos de la base desaparecen a los 7 días.
- No hay texto libre en ninguna parte de las cuentas ni de la tabla.
- El código de respaldo no pide ningún dato, así que sirve para cualquier edad. Google y GitHub ponen sus propias edades mínimas.
- Esto no es asesoría legal.

## Lo que hace el dueño del juego

Todo gratis, y guiado paso a paso cuando toque:

1. Crear un correo del estudio para que Google lo muestre como soporte.
2. Crear en Google Cloud la aplicación de inicio de sesión.
3. Crear en GitHub la organización `gema-studio` y ahí la aplicación, para que no salga un nombre personal.
4. Escribir las dos claves secretas directamente en Cloudflare. No van en el repositorio ni se pegan en el chat.

## Entregas

Cada una se prueba y se publica aparte, con permiso.

1. **1.12:** código de respaldo, copia de la partida, pantallas y aviso de privacidad. Ya cumple lo principal sin configurar nada fuera; los botones de Google y GitHub aparecen en la siguiente.
2. **1.13:** Google y GitHub.
3. **1.14:** récords. Empieza probando en línea la repetición en un Durable Object.

## Riesgos por confirmar

- **Google:** sus [reglas](https://developers.google.com/identity/protocols/oauth2/policies) piden, para aplicaciones publicadas, una página y un aviso de privacidad en un dominio propio verificado. No sabemos si aceptará la dirección `workers.dev`. Si no, Google esperaría hasta tener dominio y GitHub y el código seguirían igual.
- **Durable Objects en el plan gratis:** solo se comprueba al publicarlos. Si no alcanzara, se limitaría la tabla a los retos que caben en un Worker.
- **Instagram y TikTok:** el video lleva gente desde ahí; conviene probar esos navegadores.

## Cómo se prueba

- Pruebas automáticas de: juntar partidas, códigos, límites de intentos, repetición de récords (ganada, perdida, alterada, versión vieja) y que desde fuera no se pueda leer la partida de otra cuenta.
- En la computadora de desarrollo, el servidor simulado usa un proveedor de mentira para probar el inicio de sesión.
- En el navegador: celular acostado y computadora, español e inglés.

## Decisiones que tomé y puedes cambiar

- La tabla cambia cada día y las viejas se borran a los 7 días.
- Un robot del taller aparece tal como se armó.
- Cómo se juntan dos partidas (sección «La copia»).
- El código se enseña solo en el aparato donde se creó.
- Botones para agregar Google o GitHub en «Tu partida» (no salen en la maqueta).
- Las opciones del juego no se copian.
- Las tres entregas y su orden.
