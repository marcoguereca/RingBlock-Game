# Versiones y publicación

Todo vive en **un solo repositorio**. Las versiones se distinguen con **ramas** (líneas de
trabajo) y **etiquetas** (marcas fijas en un momento del código).

## Ramas

| Rama | Qué es |
|---|---|
| `main` | Lo publicado para jugadores. Cloudflare lo compila y lo publica solo. |
| `version-x.y` | El trabajo de la versión siguiente. Va a la página de pruebas (GitHub Pages). |

Así lo publicado sigue en línea, estable, mientras se construye la siguiente versión.

## Cómo sale una versión nueva

1. Se trabaja en una rama `version-x.y`. Cada subida corre las pruebas y va a la página de pruebas.
2. Cuando la versión está lista, se abre un **pull request** (solicitud para unir) de
   `version-x.y` a `main`. GitHub muestra todos los cambios y corre las pruebas otra vez.
3. Al unirla, se publica sola en <https://mini-rumble.gema-studio.workers.dev>.
4. Se marca con una etiqueta (`v1.1.0`) y se crea su página en **Releases** con lo que trae
   (copiado de [CHANGELOG.md](../CHANGELOG.md)).

## Etiquetas y Releases

- `v1.0.0`: la primera versión pública (2026-12-23).
- `v1.1.0`: taller-isla, México, garaje con cuchillas, música y robots por piezas (2026-12-23).
- `v1.2.0`: bienvenida animada, bambú con impacto y rivales con cuchillas o mejorados (2026-12-23).
- `v1.3.0`: piezas ganables, taller, robots guardados y menú de inicio como estadio (2026-12-23).
- `v1.3.1`: sonido en iPhone, joystick y ventanas que se ajustan a la pantalla (2026-12-23).
- `v1.4.0`: Battle Royale y sobrecalentamiento (2026-12-23).
- `v1.4.1`: sonido en iPhone y botón Probar sonido (2026-12-23).
- `v1.5.0`: nombre nuevo (Mini Rumble), español e inglés y arreglos en celular (2026-12-24).
- `v1.6.0`: reto del día, racha con fuego y puesto de snacks (2026-12-24).
- `v1.7.0`: reto semanal con seis skins, tienda del torneo, estadio más grande e iconos de bloques (2026-12-24).
- `v1.8.0`: puesto del referee para el reto del día, tienda más grande en computadora y taller más compacto en celular (2026-12-24).
- `v1.9.0`: puesto del referee sin techo, llama según la racha y festejo al cumplirla (2026-12-24).
- `v1.10.0`: tarjeta al compartir el enlace, nombre nuevo en la bienvenida y arreglos del estadio (2026-12-24).
- `v1.11.0`: dudas y quejas con su página para leerlas, y «Compartir» funciona desde itch.io (2026-12-24).
- `v1.12.0`: guardar la partida en internet con un código de respaldo, y aviso de privacidad (2026-12-25).
- `v1.13.0`: entrar con GitHub para guardar la partida; Google queda preparado (2026-12-27).
- `v1.13.1`: entrar con Google, con su letra Roboto dentro del juego (2026-12-27).
- `v1.14.0`: récords del reto del día (2026-12-29).
- 1.15.0, **sin publicar**: tutorial de la primera partida. El servidor de cuentas se publica antes que el juego.
- 1.15.1, **sin publicar**: métricas con GameAnalytics. Va dentro de la 1.16; con sus claves solo cuando se decida
  lo de los niños y GameAnalytics conteste ([Métricas](metricas.md#antes-de-publicar)).
- 1.16.0, **sin publicar**: modo online, minijuegos de espera y menú del gran estadio. Incluye la 1.15.0 y la 1.15.1.
- En GitHub: pestaña **Releases → Draft a new release**, elegir la etiqueta, pegar las notas
  del CHANGELOG y publicar. GitHub agrega solo un `.zip` con el código de esa versión.

## Publicación automática

`.github/workflows/publicar.yml`: en cada subida a `main`, GitHub instala, corre las pruebas,
revisa los tipos y compila. Si todo pasa, publica `dist/` en GitHub Pages; si algo falla, se
queda la versión anterior. En las otras ramas y en los pull requests solo prueba.

## Cloudflare

El juego también se publica en Cloudflare (Workers), conectado a este repositorio: en cada subida a
`main` corre `npm run build` y sube `dist/` con `npx wrangler deploy` (configuración en
`wrangler.jsonc`, versión de Node en `.node-version`). La dirección es
https://mini-rumble.gema-studio.workers.dev: ni el apodo ni el nombre del Worker llevan el nombre del autor.

Los números de versión siguen la idea de [versionado semántico](https://semver.org/lang/es/):
`1.1.0` agrega cosas sin romper, `1.0.1` solo corrige errores.

## Página de pruebas

Desde la 1.6, GitHub Pages (<https://marcoguereca.github.io/RingBlock-Game/>) publica cada subida a una
rama `version-*`, para probar antes de aprobar. La versión para jugadores es la de Cloudflare y sale de
`main`.
