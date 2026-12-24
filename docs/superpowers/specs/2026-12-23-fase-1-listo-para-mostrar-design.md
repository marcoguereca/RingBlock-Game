# Fase 1: listo para mostrar (versión 1.5) — diseño

2026-12-23. **Aprobado por Marco el 2026-12-23.** Sale de la entrevista y del orden de fases de `docs/plan-en-linea.md`.

## Para qué

Que el juego se pueda enseñar a cualquiera: con su nombre definitivo, en español o inglés y en la
dirección donde se va a quedar. Se hace antes que los retos para que sus textos se escriban una sola
vez en dos idiomas y la mudanza ocurra cuando casi nadie tiene avance guardado.

## Qué entra, en este orden

### 1. Nombre nuevo

- Claude propone 5 nombres que sirvan en español e inglés y suenen a minisumo, después de buscar juegos,
  apps y marcas parecidas (búsqueda informativa, no asesoría legal). Marco elige uno.
- Cambia en: título y portada del juego, aviso de «gira tu celular», nombre al instalarlo en el celular
  (`manifest.webmanifest` e `index.html`), `como-funciona.html`, `README.md` y documentos vigentes.
- **No cambia:** el nombre del repositorio ni las claves del guardado (`ringblock.progress`,
  `ringblock.settings`), que nadie ve. La historia en `CHANGELOG.md` y `ARQUITECTURA.md` §9 se queda.

### 2. Español e inglés

- La primera vez, el juego usa el idioma del aparato: español si empieza con `es`, inglés si no.
- En Configuración: **Idioma / Language** con Automático, Español y English. Se guarda con las demás
  opciones; los guardados anteriores quedan en Automático.
- Se traduce todo lo que ve un jugador: menús, avisos de pelea, nombres de lugares y de piezas, torneo,
  taller, premios y controles. No se traducen los nombres de los rivales ni el panel de admin.
- Los textos viven en un solo archivo, con los dos idiomas, y las reglas (`src/rules/`) siguen sin
  textos para jugadores. Si falta uno en algún idioma, la compilación falla.

### 3. Cerrar los atajos de prueba

`?pruebas=1` y `?admin=1` solo funcionan al programar o desde la red de la casa (`localhost` o una
dirección local como `192.168.x.x`). Hoy `?admin=1` se bloquea solo en `github.io`, así que **en la
dirección nueva quedaría abierto**: se cambia a «solo direcciones locales», con su prueba.

### 4. Mudanza a Cloudflare Workers

- Marco crea la cuenta gratis y autoriza a Cloudflare a leer **solo este repositorio**. El nombre de
  cuenta aparece en la dirección (`juego.nombre.workers.dev`): conviene un apodo de estudio y no su
  nombre real.
- Cloudflare publica solo cuando cambia `main`, con `npm run build` (pruebas, tipos y compilación). Si
  algo falla, queda la versión anterior. No se guardan claves en el repositorio. Las ramas de trabajo
  no se publican.
- Primero se publica en la dirección nueva y Marco la prueba en su celular. **Después, con su permiso**,
  la dirección vieja deja de mostrar el juego y muestra «Nos mudamos / We moved» con un botón a la nueva.
- El avance guardado no pasa a la dirección nueva.

## Qué no entra

Retos, itch.io, cuentas, récords, dominio propio, traducir `como-funciona.html` y los documentos, y
cambios a las reglas, robots o lugares.

## Listo cuando

- En el celular acostado se juega en inglés: torneo, taller, premio, Battle Royale y configuración, sin
  textos en español ni cortados. Lo mismo en español.
- La dirección nueva abre, suena y conserva el avance al recargar.
- `?pruebas=1` y `?admin=1` no hacen nada en la dirección nueva.
- La dirección vieja muestra el aviso y lleva a la nueva.
- `npm run build` pasa.

## Caminos considerados

| Decisión | Opciones | Elegido y por qué |
|---|---|---|
| Orden | Preparar antes · retos antes · todo junto | **Preparar antes** (Marco): textos escritos una vez y mudanza sin jugadores |
| Publicación | Cloudflare Workers · Cloudflare Pages (dirección más corta) · Netlify (créditos que se acaban) | **Workers**: es lo que Cloudflare recomienda para proyectos nuevos |
| Idiomas | Archivo propio · biblioteca de traducción | **Archivo propio**: son dos idiomas y no hay que instalar nada |

## Decisiones tomadas por Claude (cambiables)

- Idioma automático según el aparato.
- El cambio de idioma se hace desde el menú, no en plena pelea (puede recargar la página).
- `como-funciona.html` se queda en español por ahora.
- La dirección vieja se vuelve una página de aviso, no un aviso encima del juego.

## Por confirmar antes de mudar

- Que las condiciones gratuitas de Cloudflare permitan uso comercial.
- Los límites gratuitos de sus publicaciones automáticas
  ([integración con GitHub](https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/)).

## Notas para construirlo

- Hay textos repartidos en unos 30 archivos; los que más, `index.html`, `src/game/Game.ts`,
  `src/data/environments.ts`, `src/ui/hud.ts`, `workshopScreen.ts`, `src/data/tournament.ts`,
  `tournamentScreen.ts` y `partText.ts`. Algunos se dibujan en lienzo (`render/label.ts`,
  `render/robotView.ts`). El inglés es más corto o más largo: revisar cada pantalla a 667×320.
- `tests/rules/roster.test.ts` compara textos; revisar las pruebas que dependan del idioma.
- Cloudflare: `wrangler.jsonc` con `assets.directory = "./dist"`; publicar con `npx wrangler deploy`
  desde Workers Builds (no se instala nada en la computadora).
- `.github/workflows/publicar.yml` sigue probando cada rama; al final publica en GitHub Pages solo la
  página de aviso.
