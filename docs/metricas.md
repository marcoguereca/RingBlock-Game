# Métricas: cuántos juegan y dónde se van

Desde la versión 1.16 (**publicada sin claves, así que todavía no mide**) el juego puede mandar datos de uso a
[GameAnalytics](https://docs.gameanalytics.com/), un servicio para juegos, en su plan gratis. Con eso ves:

1. Cuántas personas juegan y de dónde llegan (cada video, itch.io, enlaces compartidos).
2. Dónde se van: al abrir, en el tutorial o en las primeras peleas.
3. Si vuelven al día siguiente y a los 7 días, y cuánto rato juegan.
4. Qué modos usan y qué rival los frena.

No se manda apodo, cuenta, código de respaldo, mensajes ni nombres de combinaciones.

## Antes de publicar

### Lo de los niños

GameAnalytics pide que se configure como **juego para niños** no solo el que va dirigido a ellos, sino también
el que **es probable que jueguen** ([preguntas frecuentes](https://www.gameanalytics.com/trust/privacy-faq), 3.5;
[reglas para desarrolladores](https://www.gameanalytics.com/trust/developer-policy), sección 4). Mini Rumble
parece ser ese caso, porque pueden jugarlo niños.

| Lo que piden | Cómo está el juego |
|---|---|
| Avisarles a `privacy@gameanalytics.com` con el número del juego (*game ID*) antes de publicar | Falta: es el mensaje de abajo |
| Apagar el identificador de publicidad antes de que arranque | El programa para web que usamos (5.1.0) no lo tiene: responde vacío y no hay ajuste que apagar |
| No ponerle a un niño un número de usuario propio que lo identifique | El juego no pone ninguno: usa el número al azar del programa |

**Declararlo es decisión tuya y hay que tomarla antes de publicar la 1.16.** Sus preguntas frecuentes
mencionan otra salida: preguntar la edad al entrar, de forma neutral. El juego no lo tiene; habría que
construirlo.

Fuera de GameAnalytics, declararlo (o que sea probable que jueguen niños) puede traer obligaciones de las
leyes de privacidad infantil. Esto no es una opinión legal.

### En este orden

1. [Crea la cuenta y el juego](#1-crear-la-cuenta-y-el-juego). De ahí sale el número del juego.
2. Decide si el juego se declara para niños.
3. **Si decides que sí:** manda el mensaje de abajo y espera la respuesta. Sin una respuesta clara, se decide
   de nuevo si se publica.
4. **Si decides que no:** no mandes el mensaje ni publiques el juego midiendo como está ahora. Hay que decidir
   de nuevo entre dos caminos:
   - Publicarlo **sin las claves**: el juego sale igual, pero no mide nada.
   - Construir antes una **pregunta de edad** al entrar.
5. Con eso resuelto, quita de `public/privacidad.html` el párrafo «Todavía no está encendido» (en los dos idiomas),
   pon las claves y vuelve a publicar.

Si el juego empieza a ganar dinero, o se anuncia como juego para niños, **primero** se revisan otra vez las
reglas de privacidad infantil. Podrían obligar a publicar datos de quien lo opera. El detalle está en el
[diseño](superpowers/specs/2026-12-29-metricas-design.md).

### Mensaje para GameAnalytics

**Mándalo solo si decidiste que sí**, porque declara que el juego se trate como infantil. Va desde el correo del
estudio a `privacy@gameanalytics.com`. Antes de enviarlo, cambia `[number]` por el número del juego.

> Subject: Child-directed game notice, Mini Rumble
>
> Hello,
>
> Mini Rumble is a free browser game with no ads, using your JavaScript SDK 5.1.0.
> Children are likely to play it, so we want it to be treated as child-directed.
>
> Game name: Mini Rumble
> Game ID: [number]
>
> (a) Please confirm that it is configured this way. Does this remove any dashboard, funnel or retention report on the free plan?
> (b) Is any other step needed for the JavaScript SDK? As far as we can see, it has no advertising identifier setting.
> (c) The random user ID is stored only in the player's browser. How do we delete a player's data if they cannot give it to us?
> (d) Are truncated IP addresses kept for about five days, as your FAQ says, or up to thirty, as your Privacy Notice says?
>
> Thank you.

Qué dice, línea por línea:

- Asunto: aviso de juego para niños, Mini Rumble.
- Hola.
- Mini Rumble es un juego de navegador gratis y sin anuncios, con su programa para JavaScript 5.1.0.
- Es probable que lo jueguen niños, así que queremos que se trate como juego para niños.
- Nombre del juego y número del juego.
- (a) Confirmen que quedó configurado así. ¿Se pierde algún tablero, embudo o informe de regreso del plan gratis?
- (b) ¿Hace falta otro paso para el programa de JavaScript? Según vemos, no tiene ajuste de identificador de publicidad.
- (c) El número al azar solo está en el navegador de quien juega. ¿Cómo borramos sus datos si no nos lo puede dar?
- (d) La dirección de internet recortada, ¿se guarda unos cinco días (preguntas frecuentes) o hasta treinta (aviso de privacidad)?
- Gracias.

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

Solo funciona con la 1.16 ya publicada. Abre el juego y entra a **Configuración**: si aparece la casilla
**«Mandar datos de uso»**, las claves tienen el largo correcto, pero eso no asegura que sean las buenas. **La
prueba de verdad es ver tu visita en GameAnalytics.**

Si la casilla no aparece, puede ser que falten las claves o estén mal copiadas, que el navegador pida no ser
seguido o no deje guardar, o que el aparato tenga zona horaria de Europa o UTC (sin lugar).

## Cómo no contarte

Apaga **«Mandar datos de uso»** en Configuración **en cada navegador** que uses: computadora, celular, la
versión instalada y la de itch.io. Cada uno guarda su propia casilla.

- Al apagarla deja de mandar en ese momento, en todas las pestañas del juego que tengas abiertas en ese
  navegador. Lo que ya se mandó no se borra.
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

`compartir` lo ponen solos el botón Compartir del reto y el enlace para invitar a pelear. Sin `?de=`, el origen se adivina por la página
anterior (una red, itch.io, un buscador). Si es otra página, queda en `otro`; si no hay ninguna, en
`directo`. Muchas aplicaciones no dicen de dónde
vienes, así que usa siempre el enlace con `?de=`.

## Qué se manda

GameAnalytics ya cuenta solo: personas por día, nuevas, regreso, visitas, duración, país y aparato. El juego
agrega estos avisos (los llaman **eventos**):

| Qué te dice | Nombre | Cuándo |
|---|---|---|
| Cuántos segundos tarda en abrir | `carga` | Al abrir |
| Con qué video llegaron | `llegada:tiktok-3` | Al abrir un enlace con `?de=` |
| Dónde se atoran en el tutorial | `tutorial:empieza`, `tutorial:paso:<lección>`, `tutorial:termina`, `tutorial:salta` | Durante el tutorial |
| Qué se juega fuera del torneo y los retos | `pelea:empieza:<modo>` | Al empezar. Modos: `solo`, `royale`, `dos` (mismo teclado), `enlinea` |
| Si ganan o pierden contra la computadora | `pelea:termina:<solo o royale>:<gana o pierde>` | Al terminar |
| Partidas entre dos personas terminadas | `pelea:termina:<dos o royale>:fin` | Al terminar. Un Battle Royale de 2 personas cuenta como `royale` |
| Si ganan o pierden en línea | `pelea:termina:enlinea:<gana, pierde o empate>` | Al terminar. Lo manda cada jugador, así que una pelea cuenta dos veces |
| Cuántos entran a buscar y cuántos encuentran | `espera:<buscar, invitar o entrar>` | Al entrar a la sala de espera. Compáralo con `pelea:empieza:enlinea` |
| Qué rival del torneo frena | `torneo:<rival>` | Empieza, gana o pierde |
| Uso de los retos | `reto` (del día) y `semanal` | Empieza, gana o pierde |
| Si se quedan | `hito:pelea1`, `hito:pelea3` | Al terminar la 1.ª y la 3.ª pelea en ese navegador, sin contar el tutorial |
| Si lo recomiendan | `compartir` | Al compartir o copiar un reto (cerrar el menú no cuenta) |
| Si invitan a pelear | `invitacion` | Al mandar o copiar el enlace de la sala. No lleva el código |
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
- **Las visitas salen altas.** Cada vez que alguien cambia de aplicación y regresa al juego, empieza otra
  visita. Por eso una visita dura menos de lo que la persona jugó de verdad: mira el **tiempo de juego por
  persona al día**, no lo que dura cada visita.
- **El día del estreno todos parecen nuevos.** Quien ya jugaba antes de la 1.16 cuenta como persona nueva la
  primera vez que la abre, y su siguiente pelea manda `hito:pelea1` aunque lleve cientos. No compares ese
  día, ni los primeros, con los demás.
- Con menos de unas 100 personas nuevas, los porcentajes brincan mucho. No saques conclusiones.
- Metas para compararte, de [CrazyGames](https://docs.crazygames.com/resources/basic-launch-metrics/): que
  vuelva al día siguiente del 10 al 15 % y que se juegue más de 10 minutos.

## Lo que los números no dicen bien

- **Faltan personas:** las de Europa y Reino Unido (según la hora del aparato), las que piden en su
  navegador no ser seguidas, las que apagan la casilla, las que bloquean GameAnalytics y los navegadores que
  no dejan guardar.
- Dos personas en el mismo aparato cuentan como una; una persona en dos aparatos, como dos.
- El juego abierto en dos pestañas a la vez puede contar doble: dos visitas y el doble de tiempo.
- «Instalada» puede incluir a quien usa pantalla completa con F11 en la computadora.
- `carga` mide hasta que el juego arranca, sin contar el dibujo del primer cuadro: se siente un poco más.
- Borrar los datos de una persona: piden escribir a `privacy@gameanalytics.com` con el nombre del juego, lo
  que se pide y su identificador (el número al azar de su navegador). **El juego no enseña ese número**, y al
  apagar la casilla se borra. La pregunta (c) del mensaje es para resolverlo.

## Una vez al mes: apunta los números

GameAnalytics [quita detalle a tus eventos a los 3 meses](https://www.gameanalytics.com/trust/privacy-faq).
No cuentes con verlos después: cada mes copia el resumen en `artifacts/metricas.csv` (una hoja de cálculo
sencilla). **Ese archivo no se sube al repositorio: solo existe en esta computadora**, así que guarda una
copia en otro lado.

Primera línea del archivo, y una línea nueva por mes:

```
mes,personas,nuevas,regreso_dia1,regreso_dia7,minutos_de_juego,origen_principal,abren,terminan_tutorial,pelea1,pelea3,llegadas_por_enlace,comparten,errores,notas
```

En `abren`, `terminan_tutorial`, `pelea1`, `pelea3`, `llegadas_por_enlace`, `comparten` y `errores` van
**personas**. En `notas`, lo que hiciste
ese mes (por ejemplo, qué videos subiste).

## Para quien mantiene el código

`npm run test:metricas` prueba las métricas en el navegador con claves falsas y sin salida a internet.
