# Dudas y quejas: lo que se hace en Cloudflare

Todo se hace en [dash.cloudflare.com](https://dash.cloudflare.com). Los nombres de los botones pueden
cambiar un poco. No escribas contraseñas, datos de tarjeta ni tu correo en este repositorio.

## Antes de publicar

1. **Verificación en dos pasos.** Arriba a la derecha, My Profile > Authentication. Agrega la
   aplicación del celular o una llave de seguridad y guarda los códigos de respaldo.
2. **Zero Trust (plan gratis).** En el menú, Zero Trust. Elige un nombre de equipo (sin tu nombre; por
   ejemplo, el apodo del estudio) y el plan Free. Pide una tarjeta aunque no cobra.
3. **Base de datos.** Storage & Databases > D1 SQL Database > Create. Nombre: `mini-rumble`. Copia el
   **Database ID** y pásamelo: no es una contraseña.

## Al publicar (lo hago yo, con tu permiso)

Con el ID agrego esto a `wrangler.jsonc` y a `server/buzon.wrangler.jsonc`, y uno la versión a `main`:

```jsonc
"d1_databases": [{ "binding": "DB", "database_name": "mini-rumble", "database_id": "EL-ID" }]
```

Si la publicación falla por `ratelimits`, se quita ese bloque: queda el tope de 200 al día.

## Después de publicar: la página para leer

4. Workers & Pages > Create > importar el repositorio del juego. Nombre del Worker:
   `mini-rumble-buzon` (igual, letra por letra).
   - Rama de producción: `main`.
   - Build command: vacío.
   - Deploy command: `npx wrangler deploy -c server/buzon.wrangler.jsonc`
5. En ese Worker: Settings > Domains & Routes > en workers.dev, **Enable Cloudflare Access**. Luego
   **Manage Cloudflare Access** y deja una sola regla de permiso: **tu correo**. La ventana muestra el
   **AUD** de la aplicación.
6. En ese mismo Worker: Settings > Variables and Secrets > Add, los tres de tipo **Secret**:

   | Nombre | Valor |
   |---|---|
   | `TEAM_DOMAIN` | `https://TU-EQUIPO.cloudflareaccess.com` (sin `/` al final) |
   | `POLICY_AUD` | el AUD del paso 5 |
   | `CORREO` | tu correo, el mismo de la regla |

7. **Comprobar.** Manda un mensaje desde el juego publicado, abre la dirección del buzón e inicia
   sesión. Después ábrela en una ventana privada: debe pedir inicio de sesión y no mostrar nada.

Mientras falte cualquiera de los tres secretos, la página dice «Sin permiso».

## Al programar

Con `npm run dev` los mensajes se quedan en tu computadora y se ven en `/buzon`; se borran al cerrar.
Con `npm run celular` el juego es como el publicado: **sus mensajes sí llegan a la base real**.
