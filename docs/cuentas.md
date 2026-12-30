# Cuentas y copia de la partida (desde la 1.12)

## Cómo funciona

- Quien juega sin cuenta no cambia en nada.
- El muñeco de arriba abre «Guarda tu partida»: crea un código de respaldo o recupera con uno.
- Con cuenta, el juego sube una copia cuando algo cambia (revisa cada 4 segundos y al salir de la página) y
  trae la copia al abrirlo o al volver a él.
- En la página principal la sesión va en una galleta que el juego no puede leer. En itch.io y en la página
  de pruebas se guarda un pase en el navegador.

## Qué hay que hacer al publicar

Nada en Cloudflare: usa la misma base `mini-rumble`, las tablas `cuentas` y `sesiones` se crean solas y los
límites vienen en `wrangler.jsonc`.

## Entrar con Google y GitHub (1.13)

Cada botón aparece solo cuando su aplicación está configurada, así que publicar antes no rompe nada.

**Estado (2026-12-27):** GitHub está listo: la aplicación «Mini Rumble» está en la organización `GEMA-Studio` y
`GITHUB_ID`, `GITHUB_SECRETO` y `CLAVE_HUELLAS` ya están en Cloudflare como Secret. La 1.13 se publicó con GitHub.
En Google Cloud (proyecto «Mini Rumble», `mini-rumble-519007`) la aplicación está publicada, sin logo y con el
dominio `gema-studio.workers.dev`. El cliente web y sus dos claves ya están puestos (las cinco claves como
Secret) y el juego ofrece Google. Probado con una cuenta real el 2026-12-27.

Las claves se escriben en Cloudflare: **Workers & Pages > mini-rumble > Settings > Variables and Secrets**,
todas como tipo **Secret** (así las publicaciones no las borran). No van en el repositorio ni en el chat.

| Nombre | De dónde sale |
|---|---|
| `GITHUB_ID`, `GITHUB_SECRETO` | La aplicación OAuth creada en la organización `gema-studio` de GitHub |
| `GOOGLE_ID`, `GOOGLE_SECRETO` | El cliente web creado en Google Cloud con el correo del estudio |
| `CLAVE_HUELLAS` | Un texto largo al azar. No cambiarlo: habría que volver a unir las cuentas |

Direcciones de vuelta que piden al crear las aplicaciones:

- GitHub: `https://mini-rumble.gema-studio.workers.dev/api/cuenta/github/vuelta`
- Google: `https://mini-rumble.gema-studio.workers.dev/api/cuenta/google/vuelta`

## Récords del reto del día (1.14)

- El botón **Récords** sale en el reto del día. La tabla la ve cualquiera; para aparecer hace falta cuenta.
- Al ganar, el juego manda lo que se apretó; el servidor repite la pelea y calcula el tiempo. Las jugadas
  no se guardan.
- Quien juega sin cuenta conserva su mejor jugada de hoy y se manda si crea la cuenta ese mismo día.
- La repetición corre en un Durable Object (`Repetidor`, declarado en `wrangler.jsonc`). No hay que crear
  nada a mano en Cloudflare y la tabla `records` se crea sola.
- **Al publicar la 1.14 ya no se podrá volver a una versión anterior con el botón de Cloudflare**, porque se
  agrega un Durable Object. Si algo sale mal, se corrige publicando otra versión.
- Si se cambia algo de las reglas de la pelea, hay que subir `RULES_VERSION` en `src/rules/replay.ts`; una
  prueba avisa. Quien tenga el juego viejo verá «Actualiza el juego».

## Ver las cuentas

En Cloudflare: **Storage & Databases > D1 SQL Database > mini-rumble > Explore Data**. No hay nombres ni
correos, y los códigos no se pueden leer. Ahí también se puede borrar o cambiar, así que solo mira.
Si algo sale mal, la base se puede devolver a cualquier momento de los últimos 7 días (Time Travel).

## Si alguien pide ayuda

- **Perdió su código y no tiene la sesión abierta en ningún aparato:** no hay forma de recuperar la cuenta.
  Si todavía ve su partida en algún aparato, puede crear una cuenta nueva ahí y se guarda lo que ve.
- **Quiere borrar sus datos:** «Tu partida» > «Borrar mi cuenta».

## Probado al publicar (2026-12-25)

En la página publicada, con una cuenta de prueba que se borró al terminar: crear, guardar en la base, la
galleta (`HttpOnly`, `Secure`), recuperar con el código en otro aparato y volver sola tras borrar lo guardado.

## Probado con GitHub de verdad (2026-12-27)

En la página publicada (1.13.0): entrar con «Continuar con GitHub», volver al juego, ver «Entras con: GitHub» y que
la copia se guarde sola.

## Publicada la 1.14 (2026-12-29)

Cloudflare publicó el Durable Object sin errores. En la página publicada se comprobó que la tabla se lee sin
cuenta, que sin cuenta no se puede mandar nada y que la pantalla sale bien. Con una cuenta de prueba, que se
borró al terminar: una pelea ganada entró a la tabla con el mismo tiempo que calculó el juego (5.4 s) y al
borrar la cuenta desapareció de la tabla.

## Sin probar todavía

- Una pelea jugada a mano de principio a fin en la página publicada (se mandó una calculada en la computadora).
- Mandar una marca desde itch.io (el 2026-12-29 se subió la 1.14.0 y la tabla se ve desde ahí).
- Los límites por minuto.
- En un iPhone: que la galleta sobreviva al borrado de Safari y que el teclado no tape el código.

## Probado en itch.io (2026-12-27)

Con la 1.13.1: crear el código de respaldo y recuperar la partida con él.
