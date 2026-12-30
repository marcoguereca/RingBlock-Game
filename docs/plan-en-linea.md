# Mini Rumble en línea: plan

Actualizado el 2026-12-24. La fase 1 (versión 1.5) ya está publicada. **Orden aprobado: los retos antes
que las peleas en línea.** El diseño de los retos está en conversación y no se ha construido. Precios y condiciones salen de una
búsqueda rápida; hay que confirmarlos antes de pagar o registrarse.

## Dónde estamos

- La versión 1.5.0 está publicada en <https://mini-rumble.gema-studio.workers.dev> (Cloudflare).
  La página de GitHub Pages se queda como **página de pruebas**; hoy las dos publican `main`.
- Desde el 2026-12-24 también está en itch.io: <https://gema-studio.itch.io/mini-rumble> (versión 1.12.0).
- Todo corre en el navegador de cada persona: no hay servidor, ni cuentas, ni récords compartidos.
- El avance se guarda en el navegador y está atado a la dirección: cada página tiene el suyo.

## Lo que Marco decidió (entrevista del 2026-12-23)

| Tema | Respuesta |
|---|---|
| Para qué | Todo, en este orden: **1)** que juegue mucha gente y aprenda un poco de minisumo; **2)** diversión y portafolio; **3)** ganar dinero a la larga |
| Quién juega | Cualquiera, con precauciones por si entran niños |
| Qué primero | Retos del día |
| Seguidor de línea | Manejar o preparar el robot: se decide al llegar a esa parte |
| Gasto | Nada por ahora |
| Aparato | Celular primero |
| Idiomas | Español e inglés desde ahora |
| Nombre | Buscar otro |
| Cuentas | Sí, **opcionales**: se juega sin cuenta; en público se ve un apodo armado con palabras de una lista |
| Videos | Sí, cuando ya haya retos. Dentro del juego no se usa la imagen del canal |
| Ritmo | Una cosa pequeña al mes |

**Peleas en línea (2026-12-24):** la prioridad es que **siga siendo gratis** y que se pueda jugar en
línea. No hace falta usar Colyseus: se prefiere resolverlo en Cloudflare, con salas en
[Durable Objects](https://developers.cloudflare.com/durable-objects/platform/pricing/) y récords en
[D1](https://developers.cloudflare.com/d1/platform/pricing/). El plan gratis tiene límites diarios; al
pasarlos, las salas dejan de responder hasta el día siguiente.

**Precauciones por los niños:** sin chat, sin apodos escritos a mano y sin pedir datos para jugar. Las
cuentas guardan datos personales (como el correo): antes de abrirlas hace falta aviso de privacidad y
resolver el permiso de los padres. Los requisitos legales se revisan en esa fase.

**Fase de cuentas, en diseño (2026-12-24):** se entra con **Google o con una cuenta de correo**; jugar sigue sin cuenta y en
público solo se ve el apodo de lista. Mandar códigos al correo pide un dominio propio
([Cloudflare](https://developers.cloudflare.com/email-service/platform/pricing/) además pide plan de pago;
[Resend](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain) pide dominio verificado): **decidido: Google primero**, y el
correo cuando haya un dominio propio (el juego puede quedarse en su dirección). En Google, pedir solo el identificador (`openid`) y usar un correo de soporte sin nombre, porque
se muestra a la gente.

**Lo más importante para las cuentas (2026-12-24):** que quien juegue **no pierda su partida**. La cuenta debe guardar el avance
completo, no solo récords. También se pidió la opción de entrar con GitHub. Ojo: Safari en iPhone puede borrar lo guardado tras
[7 días de uso sin abrir la página](https://webkit.org/blog/10218/full-third-party-cookie-blocking-and-more/).

**Decidido: Google y código de respaldo** (GitHub y correo después). Medido el 2026-12-24 en la computadora: volver a jugar cada
uno de los 77 retos da el mismo resultado; tarda 3.6 ms de mediana y 18 ms el peor. Un Worker gratis permite
[10 ms](https://developers.cloudflare.com/workers/platform/limits/) de cálculo y un Durable Object
[30 s](https://developers.cloudflare.com/durable-objects/platform/limits/): la comprobación iría en un Durable Object.
**Forma elegida: copia de la partida** (el celular manda y sube una copia; los récords se comprueban en el servidor).
En la tabla de récords entra **cualquier robot** (se acepta que alguien podría regalarse piezas).

Diseño aprobado: `docs/superpowers/specs/2026-12-25-cuentas-y-records-design.md`. La 1.12 (código y copia) se publicó el 2026-12-25. La 1.13 (entrar con GitHub) se publicó el 2026-12-27; Entrar con Google quedó activo y probado ese mismo día (`docs/cuentas.md`).

## La idea

**Una liga de robótica de bloques.** El estadio es el centro y cada estación es una disciplina: hoy
sumo y Battle Royale; después retos, seguidor de línea y laberinto. El taller sirve para todas: armas
tu robot y las piezas cambian cómo se porta en cada una. Así el juego crece sumando estaciones, sin
rehacer lo que ya hay. Cada parte nueva enseña algo de minisumo en una o dos frases.

## Orden de las fases

| Fase | Versión | Qué incluye | Listo cuando |
|---|---|---|---|
| 1. Listo para mostrar | 1.5 | Nombre nuevo, español e inglés, mudanza a Cloudflare y quitar el atajo `?pruebas=1` de lo publicado | Se juega completo en los dos idiomas en celular, desde la dirección nueva |
| 2. Retos | 1.6 | Reto del día, compartir marca, dato de minisumo, subir a itch.io y primer video | Alguien regresa al día siguiente |
| 3. Seguidor de línea | 1.7 | Estación nueva con 3 pistas | Se gana una pista |
| 4. Cuentas y récords | 1.12 a 1.14 | Cuentas opcionales, apodo de lista, tabla que verifica las jugadas y aviso de privacidad | No se puede inventar una marca |
| 5. En vivo | 1.16 (construida, sin publicar) | Peleas entre personas (etapa 15 de `ARQUITECTURA.md`) | Dos teléfonos pelean entre sí |
| 6. Portales | — | CrazyGames o Poki, con lo que pidan (aquí empieza lo del dinero) | El juego pasa su revisión |

**Métricas antes de lo demás (aprobado el 2026-12-29):** la 1.15.1 mide cuántos juegan y dónde se van
([Métricas](metricas.md)). Está construida y **sin publicar**; desde el 2026-12-29 va junto con las peleas en
línea, en la 1.16.

**Por ahora (decidido el 2026-12-24):** se hacen la fase 2 (lo que falta: itch.io y primer video), la 4
(cuentas y récords) y la 5 (en vivo). El seguidor de línea (3) y los portales (6) quedan en espera.

El ritmo es una versión pequeña al mes; una fase grande puede partirse en dos.

La mudanza va en la primera fase porque el avance guardado está atado a la dirección: conviene cambiarla
antes de tener jugadores. No hay «código para llevarte tu avance»: en la dirección nueva se empieza de
cero, y las cuentas servirán después para pasarlo entre aparatos.

## Dónde publicar

| Lugar | Qué es | Cuesta | Ojo con |
|---|---|---|---|
| GitHub Pages | Donde está hoy | Gratis | [No es para negocios](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): donativos sí; anuncios o ventas piden mudarse |
| [Cloudflare Workers](https://developers.cloudflare.com/workers/static-assets/) **(recomendada)** | Tu página propia; publica sola desde GitHub. Dirección `juego.tunombre.workers.dev` | Gratis: servir los archivos del juego no tiene límite | Falta confirmar sus condiciones para uso comercial |
| [Cloudflare Pages](https://developers.cloudflare.com/pages/) | Igual, con dirección más corta (`juego.pages.dev`) | Gratis | Cloudflare ya recomienda Workers para proyectos nuevos |
| [Netlify](https://www.netlify.com/pricing/) | Otra igual (`juego.netlify.app`) | Gratis con 300 créditos al mes | Si se acaban, la página se detiene hasta el mes siguiente |
| [itch.io](https://itch.io/docs/creators/html5) | Página de juegos independientes; subes un `.zip` | Gratis | En juegos de navegador solo permite donativos. El avance ahí empieza de cero |
| [CrazyGames](https://docs.crazygames.com/requirements/intro/) | Portal con mucho público | Gratis | Primero prueba de 7–21 días sin ganancias; después pide integrar su código y reparte anuncios |
| [Poki](https://sdk.poki.com/deals) | Portal grande, con revisión | Gratis | Prefiere exclusividad en la web |

Un dominio propio (unos 10–11 USD al año) quedó descartado por ahora. Si algún día se compra, se pierde
el avance guardado en el navegador, salvo que ya existan las cuentas.

**Nombre:** desde la 1.5 el juego se llama **Mini Rumble**, porque ya existe un rompecabezas
*RingBlocks* en [Playgama](https://playgama.com/game/ringblocks). El repositorio no hace falta renombrarlo: así el enlace viejo puede quedarse con un aviso de
«nos mudamos».

## Lo que hará falta más adelante

| Para | Qué | Cuesta |
|---|---|---|
| Cuentas y récords | Cloudflare D1; el inicio de sesión se diseña en su fase | 0 dentro de los límites diarios |
| Peleas en vivo | Salas en Cloudflare Durable Objects que decidan las jugadas, con las reglas de `src/rules` | 0 dentro de los límites diarios |

- **Aviso de instalación en iPhone:** se quitó del menú (2026-12-24). Cuando el juego esté en línea, se puede mostrar en una
  pantalla de carga: «Compartir → Agregar a inicio» para jugar sin la barra de Safari.

- **Dudas y quejas (publicado en la 1.11.0):** preguntas frecuentes y mensaje privado. Falta crear la página para
  leerlos (`docs/buzon.md`, pasos 4 a 7).

## Retos y modos nuevos (ideas)

- **Reto del día:** «gana sin embestir», «saca a tres en 30 segundos», «usa solo estas piezas». Igual
  para todos y sin servidor: las reglas dan siempre el mismo resultado con las mismas órdenes.
- **Seguidor de línea:** pista con línea y cronómetro. Necesita movimiento libre y no por casillas: es
  un minijuego nuevo que comparte robots y taller.
- **Laberinto:** el robot busca la salida; después se compite por la ruta más corta.
- **Carrera de obstáculos** y **supervivencia** (oleadas en el ring).

## Lo que necesito de Marco

- **Cuentas que creas tú** (yo no manejo contraseñas ni pagos): Cloudflare en la fase 1; itch.io en la
  fase 2; en las fases 4 y 5 se usa la misma cuenta de Cloudflare.
- **Pruebas en aparatos reales:** tu iPhone y, si puedes, un Android.
- **Alguien más que juegue**, para saber qué no se entiende.
