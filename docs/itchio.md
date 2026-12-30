# Subir Mini Rumble a itch.io

La cuenta se crea con un apodo de estudio, sin nombre real (se ve en la dirección: `apodo.itch.io`).

**Publicada el 2026-12-24:** <https://gema-studio.itch.io/mini-rumble>. Para actualizarla, subir el zip nuevo
en la misma página y marcarlo para jugar en el navegador.

## El archivo

`artifacts/itchio/mini-rumble-itch-1.16.0.zip`, armado y probado el 2026-12-30, **falta subirlo** (en itch sigue la 1.14.0,
del 2026-12-29). El zip no va en el repositorio. Los anteriores quedan ocultos en itch. Para otra versión: `npm run build:itch` y
comprimir el contenido de `dist/` con `index.html` en la raíz del zip.

`build:itch` es como `npm run build`, pero además lee las claves de las métricas del archivo `.env.itch`
([cómo crearlo](metricas.md#2-poner-las-claves)). Sin ese archivo el zip funciona igual, pero no mide.

## Pasos

1. Crear la cuenta en <https://itch.io/register>.
2. Menú de la cuenta → **Upload new project**.
3. Llenar la página con la tabla de abajo.
4. En **Uploads**, subir el zip y marcar **This file will be played in the browser**.
5. Guardar como **Draft**, abrir la vista previa y probar en computadora y celular.
6. Si todo va bien, cambiar **Visibility** a **Public**.

| Campo | Qué poner |
|---|---|
| Title | Mini Rumble |
| Project URL | `mini-rumble` |
| Short description | Block mini-sumo: push your rival out of the ring. |
| Kind of project | HTML |
| Pricing | No payments (recibir donativos pide datos de cobro) |
| Embed options | Embed in page, 960 × 600 |
| Mobile friendly | Sí, orientación Landscape |
| Fullscreen button | Sí |
| Genre | Fighting |
| Tags | sumo, robots, voxel, multiplayer, local-multiplayer, 3d |
| AI generation disclosure | Sí: Code, Graphics, Sound y Text (el juego se hizo con ayuda de IA) |
| Community | Disabled (sin comentarios, por los niños) |
| Cover image | 630 × 500: `artifacts/itchio/portada.png` (un robot saca a otro del ring), ya subida al borrador |

## Descripción de la página

> **Block mini-sumo.** Roll, ram and push your rival out of the ring. Fight another person online or invite a friend
> with a link, no account needed. Tournament, daily challenge, battle royale for up to 4 robots and 2 players on the same
> keyboard. Free, in English and Spanish.
>
> **Mini-sumo de bloques.** Rueda, embiste y saca al rival del ring. Pelea en línea contra otra persona o invita a un
> amigo con un enlace, sin cuenta. Torneo, reto del día, battle royale de hasta 4 robots y 2 jugadores en el mismo
> teclado. Gratis, en español e inglés.

## Cómo se porta dentro de itch.io

- El juego va en un marco de otra dirección. Todo lo que carga usa rutas relativas.
- **Modo online** usa las salas de Cloudflare: quien juega en itch.io pelea contra cualquiera. El enlace para invitar
  abre la página principal.
- **Compartir** siempre manda la dirección de Cloudflare (`src/ui/share.ts`).
- El marco no deja usar el portapapeles moderno; en computadora se copia con la forma anterior.
- El avance es aparte: quien juega en itch.io empieza de cero.
