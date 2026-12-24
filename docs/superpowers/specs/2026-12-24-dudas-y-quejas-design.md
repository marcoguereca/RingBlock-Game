# Diseño: dudas y quejas (versión 1.11)

Fecha: 2026-12-24 · Estado: por aprobar

## Para qué

Que quien juega pueda resolver una duda o avisar de algo que no le gusta, y que el autor del juego se entere.
Sin chat entre jugadores ni datos personales, porque pueden entrar niños.

## Qué entra

1. Un botón en el estadio.
2. Una pantalla con preguntas frecuentes y un mensaje privado.
3. Un lugar donde guardar los mensajes.
4. Una página aparte, protegida y de solo lectura, para leerlos.

## Qué no entra

- Contestar mensajes, chat entre jugadores, adjuntar fotos, pedir nombre o correo.
- Avisos al teléfono o al correo cuando llega un mensaje: se revisa la página.
- Borrar o marcar mensajes desde la página.

## Cómo se consideró hacerlo

| Para recibir mensajes | A favor | En contra |
|---|---|---|
| Formulario externo | Nada que programar | Sale del juego; otra cuenta y otra política de datos |
| Solo preguntas frecuentes | No guarda nada | No llegan quejas |
| **Mensaje propio (elegido)** | No sale del juego | Necesita servidor y base de datos |

| Para leerlos | A favor | En contra |
|---|---|---|
| Panel de Cloudflare | No se expone nada nuevo: es lo más seguro | Tabla simple, incómoda |
| Página con contraseña propia | Sin tarjeta | La seguridad depende de nuestro código |
| **Página con Cloudflare Access (elegido)** | Cloudflare maneja el acceso y solo deja pasar un correo | Al activarlo pide datos de pago, aunque el plan gratis no cobra |

## El botón

- Como el de controles: 56 × 44, mismo fondo, esquinas y sombra; globo de mensaje oscuro con un «?» blanco.
- En computadora queda a la izquierda del de controles; en celular ocupa la esquina.
- Solo se ve en el menú del estadio (decisión mía). No sale en la bienvenida ni en las peleas.

## La pantalla

Maqueta: `.superpowers/inspiracion/maqueta-dudas.html`, vista 2 (la vista 3 se descartó).

- Izquierda, **Preguntas frecuentes**, una abierta a la vez:
  - ¿Cómo embisto? (el texto cambia en celular y computadora)
  - ¿Cómo consigo piezas?
  - ¿Se guarda mi avance?
  - No se oye nada
- Derecha, **Mándanos un mensaje**: «Duda» o «Queja», texto de 1 a 300 letras con contador, y «Enviar».
- Aviso bajo el texto: «No escribas tu nombre, teléfono ni correo. Solo lo lee quien hace el juego. Se guarda
  6 meses.»
- Al enviar: «Enviando», y luego «Mensaje enviado. Gracias.» Si falla: «No se pudo enviar. Revisa tu conexión.»,
  sin borrar lo escrito. Si va muy seguido: «Espera un momento.»
- Español e inglés. Se cierra con «Volver» o `Esc`.
- Mientras se escribe, el teclado es del texto: ni el robot, ni `Enter` para entrar, ni `M` para las reglas.

## Lo que se guarda

Fecha y hora (las pone el servidor), tipo, texto, idioma, versión del juego y si es celular o computadora
(estas tres para entender una queja; decisión mía). **No se guarda** nombre, correo ni dirección IP, ni un
identificador del aparato. Cloudflare sí ve la IP al recibir la visita, como en cualquier página; el límite por persona
la usa en ese momento, sin guardarla.

- Lo que parezca correo o teléfono se cambia por «[quitado]» antes de guardar (decisión mía).
- Los mensajes de más de 6 meses se borran solos, con una limpieza diaria (decisión mía).

## Cómo funciona

- **Base de datos:** Cloudflare D1, una tabla `mensajes`.
- **Mandar:** el Worker `mini-rumble`, que hoy solo sirve archivos, atiende además `POST /api/mensajes`. Solo
  agrega: no tiene forma de leer ni de borrar lo que otros mandaron. El juego usa la dirección completa de
  Cloudflare, así funciona también desde itch.io y la página de pruebas.
- **Contra abusos:** se rechaza lo vacío, lo de más de 300 letras o de tipo desconocido; hay un tope de 200
  mensajes al día en total y, si el plan gratis lo permite, un límite por persona con el limitador de Cloudflare.
  Un bromista podría llenar el tope de un día; ese día no entrarían más.
- **Leer:** un segundo Worker, `mini-rumble-buzon`, con su propia dirección. Muestra los últimos 200, el más
  nuevo arriba. No tiene botones ni formularios: solo consulta.

## Seguridad de la página para leer

1. **Cloudflare Access** delante de toda la página, con una sola regla: el correo del autor.
2. La página vuelve a comprobar el pase de Access en cada visita. Si falta, está mal o no está configurado, no
   muestra nada.
3. Solo lectura: entrar no permite cambiar ni borrar.
4. Lo que escribió la gente se muestra como texto, nunca como código.
5. Sin direcciones de vista previa para este Worker, y sin que aparezca en buscadores.
6. La cuenta de Cloudflare con verificación en dos pasos: quien entre a la cuenta, entra a todo.

Ninguna protección es infalible; con esto, para leer los mensajes haría falta entrar a la cuenta de Cloudflare o
al correo autorizado.

## Lo que hace el autor (no lo puedo hacer yo)

Con pasos escritos, cuando toque:

1. Activar Zero Trust en Cloudflare, plan gratis, y registrar la tarjeta.
2. Activar la verificación en dos pasos.
3. Crear la base de datos D1.
4. Crear el Worker `mini-rumble-buzon` conectado al repositorio y activar Access.

El correo autorizado se escribe solo en Cloudflare: no va en el repositorio.

## Orden para publicar

La base de datos se crea **antes** de unir a `main`: si la configuración apunta a una base que no existe,
Cloudflare no puede publicar el juego.

## Cómo se prueba

- Pruebas automáticas: qué mensajes se aceptan, lo que se quita, el tope diario, que el texto se muestre sin
  ejecutar nada y que la página de lectura no muestre nada sin el pase.
- En la computadora, el servidor y una base de prueba local.
- En el navegador: celular acostado y computadora, español e inglés.
- En un teléfono real: que el teclado no tape el texto ni saque de pantalla completa.
- Ya publicado: mandar un mensaje, verlo en la página, y abrir la página sin sesión para ver que no deja.

## Queda a criterio de quien lo construya

Nombres de archivos, el diseño sencillo de la página para leer y cómo se comprueba el pase de Access.
