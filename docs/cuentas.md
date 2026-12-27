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
Secret) y el juego ofrece Google. Falta probar el inicio de sesión con una cuenta real.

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

## Sin probar todavía

- Los límites por minuto.
- En un iPhone: que la galleta sobreviva al borrado de Safari y que el teclado no tape el código.
- En itch.io: crear y recuperar una cuenta. La 1.12 ya está subida (2026-12-25) y, como visitante, el juego carga,
  abre «Guarda tu partida» y el aviso de privacidad; no se creó ninguna cuenta desde ahí.
