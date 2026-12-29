# Métricas: cuántos juegan y dónde se van

Desde la versión 1.15.1 (**sin publicar**) el juego puede mandar datos de uso a
[GameAnalytics](https://docs.gameanalytics.com/), un servicio para juegos, en su plan gratis. Con eso ves:

1. Cuántas personas juegan y de dónde llegan (cada video, itch.io, enlaces compartidos).
2. Dónde se van: al abrir, en el tutorial o en las primeras peleas.
3. Si vuelven al día siguiente y a los 7 días, y cuánto rato juegan.
4. Qué modos usan y qué rival los frena.

No se manda apodo, cuenta, código de respaldo, mensajes ni nombres de combinaciones.

## Antes de publicar

En este orden:

1. **Soporte de GameAnalytics contesta** cómo tratan los juegos que pueden usar niños (mensaje abajo). Sin
   una respuesta clara, se decide de nuevo si se publica.
2. **Sale primero la 1.15** (el tutorial). Antes del juego va su servidor de cuentas.
3. Después sale la **1.15.1**.

Si el juego empieza a ganar dinero, o se anuncia como juego para niños, **primero** se revisan las reglas de
privacidad infantil. Podrían obligar a publicar datos de quien lo opera. El detalle está en el
[diseño](superpowers/specs/2026-12-29-metricas-design.md). Esto no es una opinión legal.

### Mensaje para el soporte

Mándalo **desde el correo del estudio** a `support@gameanalytics.com`, con copia a
`privacy@gameanalytics.com`, que es su correo de privacidad. Pregunta tres cosas: dónde está el ajuste para
juegos con niños, cuánto guardan la dirección de internet y cómo borrar los datos de una persona. Va en
inglés, tal cual:

> Hello, I am integrating the JavaScript SDK (5.1.0) in a free browser game with no ads. Children may play it. (1) Your Terms (10.4) and Privacy Notice (section 11) mention configuration options for games directed to children. Where is that setting, and what does it change? (2) Your API docs say IP addresses are not stored, but the Privacy Notice says truncated IPs are kept up to 30 days. Which one applies to the JavaScript SDK? (3) How can I delete the data of one player on request? Thank you.

Sus [preguntas frecuentes de privacidad](https://www.gameanalytics.com/trust/privacy-faq), revisadas el
2026-12-29, ya responden una parte. Dicen que un juego dirigido a niños debe apagar el identificador de
publicidad y **avisarles** a `privacy@gameanalytics.com` con el número del juego. Dicen también que la
dirección completa nunca se guarda y la recortada se borra a los pocos días. No mandes ese aviso de juego
infantil sin decidirlo antes: es declarar que el juego es para niños.

## Ponerlo a funcionar

### 1. Crear la cuenta y el juego

Esto lo haces tú, porque incluye aceptar sus condiciones y poner una contraseña.

1. Regístrate en <https://go.gameanalytics.com/signup> con el correo del estudio.
2. Crea la organización y el estudio con el nombre del estudio, sin tu nombre real.
3. Crea el juego «Mini Rumble» para **web** (puede aparecer como HTML5).
4. En los ajustes del juego están sus dos claves: **game key** (32 letras y números) y **secret key** (40).

El juego manda dos datos extra por persona, que ellos llaman *custom dimensions*: la 01 es el origen
(`tiktok`, `instagram`, `youtube`, `facebook`, `compartir`, `itch`, `buscador`, `directo`, `otro`) y la 02 es
dónde juega (`web`, `instalada`, `itch`). La guía de otro de sus programas (Unity) pide además escribir esos
valores en los ajustes del juego, pestaña *Setup*. No se pudo confirmar si hace falta para la web:
escríbelos si ves ese apartado.

### 2. Poner las claves

**Las claves nunca van en el repositorio ni se pegan en un chat.** Aun así, quedan visibles dentro del juego
publicado: pasa con cualquier juego de navegador. No dan acceso a tu tablero, pero alguien podría copiarlas
y mandarte datos falsos.

Van con estos nombres: `VITE_GA_KEY` (la game key) y `VITE_GA_SECRET` (la secret key).

**Para la página (Cloudflare):**

1. **Workers & Pages** y elige `mini-rumble`.
2. **Settings → Build → Build variables and secrets**. Son las variables de **compilación** (las que se usan
   al armar el juego). No sirven las de *Variables and Secrets* sueltas, que son de ejecución.
3. Agrega las dos y guarda. Cuentan a partir de la siguiente compilación
   ([guía de Cloudflare](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)).

**Para itch.io:** en la carpeta del proyecto desde la que se arma el zip, crea un archivo llamado
`.env.itch` (sin `.txt` al final) con dos líneas, poniendo tus claves después del signo igual:

```
VITE_GA_KEY=
VITE_GA_SECRET=
```

Ese archivo no se sube al repositorio. El zip se arma como dice [itchio.md](itchio.md).

**Sin claves no se mide.** Tampoco se mide al programar en tu computadora (`npm run dev`) ni en la página de
pruebas de GitHub.

### 3. Comprobar que quedó

Abre el juego publicado y entra a **Configuración**. Si aparece la casilla **«Mandar datos de uso»**, las
claves están puestas. Si no aparece, revisa las claves (o tu navegador pide no ser seguido, o estás en
Europa). Luego mira en GameAnalytics que llegue tu visita.

## Cómo no contarte

Apaga **«Mandar datos de uso»** en Configuración **en cada navegador** que uses: computadora, celular, la
versión instalada y la de itch.io. Cada uno guarda su propia casilla.

- Al apagarla deja de mandar en ese momento. Lo que ya se mandó no se borra.
- La primera vez que abres cada uno, esa visita alcanza a contarse.
- Si borras los datos del navegador o usas una ventana privada, vuelve a salir encendida.
- Si vuelves a encenderla, cuentas como persona nueva desde la siguiente visita.

## Un enlace por video

Agrega `?de=` al final de la dirección, con la red y el número del video:

| Red | Ejemplo |
|---|---|
| TikTok | `https://mini-rumble.gema-studio.workers.dev/?de=tiktok-3` |
| Instagram | `https://mini-rumble.gema-studio.workers.dev/?de=instagram-3` |
| YouTube | `https://mini-rumble.gema-studio.workers.dev/?de=youtube-3` |
| Facebook | `https://mini-rumble.gema-studio.workers.dev/?de=facebook-3` |

Reglas: solo `tiktok`, `instagram`, `youtube`, `facebook` o `compartir`, **en minúsculas**; el número es
opcional, de 1 a 3 cifras, unido con un guion. Cualquier otra cosa cuenta como `otro`.

Con `?de=tiktok-3`, el origen queda en `tiktok` y además se manda `llegada:tiktok-3`. El origen es el de
**la primera vez** que la persona llegó; `llegada:` se manda cada vez que se abre un enlace así.

`compartir` lo pone solo el botón Compartir del juego. Sin `?de=`, el origen se adivina por la página
anterior (una red, itch.io, un buscador) o queda en `directo`. Muchas aplicaciones no dicen de dónde
vienes, así que usa siempre el enlace con `?de=`.

## Qué se manda

GameAnalytics ya cuenta solo: personas por día, nuevas, regreso, visitas, duración, país y aparato. El juego
agrega estos avisos (los llaman **eventos**):

| Qué te dice | Nombre | Cuándo |
|---|---|---|
| Cuántos segundos tarda en abrir | `carga` | Al abrir |
| Con qué video llegaron | `llegada:tiktok-3` | Al abrir un enlace con `?de=` |
| Dónde se atoran en el tutorial | `tutorial:empieza`, `tutorial:paso:<lección>`, `tutorial:termina`, `tutorial:salta` | Durante el tutorial |
| Qué se juega fuera del torneo y los retos | `pelea:empieza:<modo>` | Al empezar. Modos: `solo`, `royale`, `dos` |
| Si ganan o pierden contra la computadora | `pelea:termina:<solo o royale>:<gana o pierde>` | Al terminar |
| Partidas entre dos personas terminadas | `pelea:termina:dos:fin` | Al terminar (incluye Battle Royale de 2) |
| Qué rival del torneo frena | `torneo:<rival>` | Empieza, gana o pierde |
| Uso de los retos | `reto` (del día) y `semanal` | Empieza, gana o pierde |
| Si se quedan | `hito:pelea1`, `hito:pelea3` | Al terminar la 1.ª y la 3.ª pelea en ese navegador, sin contar el tutorial |
| Si lo recomiendan | `compartir` | Al compartir o copiar un reto (cerrar el menú no cuenta) |
| Si algo se rompe | error | Solo el tipo de fallo; máximo 5 por visita |

Los de `torneo`, `reto` y `semanal` aparecen como **eventos de avance** (*progression*) y el fallo como evento
de error; los demás, como eventos propios (*design*). Una pelea que se abandona deja un «empieza» sin final.

## El tablero y el embudo

Los nombres de botones salen de su documentación; la pantalla puede haber cambiado.

**Tablero** (tus números en una sola pantalla,
[guía](https://docs.gameanalytics.com/products-and-features/analytics-iq/dashboards/overview/)):

1. En **Dashboards**, pica **Create** y ponle «Mini Rumble».
2. Con **+ Widget** agrega cada gráfica; pica **Done** y luego **Save**.
3. Pon: personas y personas nuevas por día, regreso al día 1 y 7, tiempo de juego, personas por origen
   (custom dimension 01), peleas por modo y errores.

**Embudo** (cuántos pasan de un paso al siguiente,
[guía](https://docs.gameanalytics.com/products-and-features/analytics-iq/funnels/)):

1. En **Funnels**, pica **Create** y elige el tipo **Standard**.
2. Con **Steps** agrega, en este orden: `carga` (abre), `tutorial:termina`, `hito:pelea1`, `hito:pelea3`.
3. Pica **Process** para verlo y **Save** para guardarlo.

Este embudo no exige que los pasos pasen en orden. Quien salta el tutorial, o ya lo había pasado antes, no
aparece en el segundo paso aunque siga jugando.

## Cómo leer los números

- **Cuenta personas, no avisos.** Repetir una lección manda otra vez `tutorial:paso:…`, y recargar una página
  con `?de=` manda otra vez `llegada:…`. En **Explore** (su pantalla para preguntar cosas) elige **Unique
  Users** ([guía](https://docs.gameanalytics.com/products-and-features/analytics-iq/explore/)).
- **El origen no cruza con tus eventos.** Sirve para separar personas, regreso y tiempo de juego, pero
  GameAnalytics [no deja filtrar los eventos propios por él](https://docs.gameanalytics.com/event-tracking-and-integrations/sdks-and-collection-api/api/event-types/).
  Así que no verás, por ejemplo, el tutorial solo de quienes llegaron de TikTok.
- Con menos de unas 100 personas nuevas, los porcentajes brincan mucho. No saques conclusiones.
- Metas para compararte, de [CrazyGames](https://docs.crazygames.com/resources/basic-launch-metrics/): que
  vuelva al día siguiente del 10 al 15 % y que se juegue más de 10 minutos.

## Lo que los números no dicen bien

- **Faltan personas:** las de Europa y Reino Unido (según la hora del aparato), las que piden en su
  navegador no ser seguidas, las que apagan la casilla, las que bloquean GameAnalytics y los navegadores que
  no dejan guardar.
- Dos personas en el mismo aparato cuentan como una; una persona en dos aparatos, como dos.
- «Instalada» puede incluir a quien usa pantalla completa con F11 en la computadora.
- `carga` mide hasta que el juego arranca, sin contar el dibujo del primer cuadro: se siente un poco más.
- Si alguien pide borrar sus datos, se escribe a `privacy@gameanalytics.com` con el nombre del juego, lo que
  pide y su identificador. Ese identificador es el número guardado en su navegador; si ya apagó la casilla,
  se borró de ahí.

## Una vez al mes: apunta los números

GameAnalytics [quita detalle a tus eventos a los 3 meses](https://www.gameanalytics.com/trust/privacy-faq).
No cuentes con verlos después: cada mes copia el resumen en `artifacts/metricas.csv` (una hoja de cálculo
sencilla). **Ese archivo no se sube al repositorio: solo existe en esta computadora**, así que guarda una
copia en otro lado.

Primera línea del archivo, y una línea nueva por mes:

```
mes,personas,nuevas,regreso_dia1,regreso_dia7,minutos_de_juego,origen_principal,abren,terminan_tutorial,pelea1,pelea3,llegadas_por_enlace,comparten,errores,notas
```

En `abren`, `terminan_tutorial`, `pelea1`, `pelea3` y `comparten` van **personas**. En `notas`, lo que hiciste
ese mes (por ejemplo, qué videos subiste).

## Para quien mantiene el código

`npm run test:metricas` prueba las métricas en el navegador con claves falsas y sin salida a internet.
