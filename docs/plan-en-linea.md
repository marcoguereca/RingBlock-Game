# RingBlock en línea: plan

Actualizado el 2026-12-23 con las respuestas de la entrevista. **El orden de las fases y el diseño de la
primera todavía no están aprobados y no hay nada construido.** Precios y condiciones salen de una
búsqueda rápida; hay que confirmarlos antes de pagar o registrarse.

## Dónde estamos

- La versión 1.4.1 está publicada en <https://marcoguereca.github.io/RingBlock-Game/>. Cualquiera con el
  enlace puede jugar.
- Todo corre en el navegador de cada persona: no hay servidor, ni cuentas, ni récords compartidos.
- El avance se guarda en el navegador y está atado al dominio (`marcoguereca.github.io`).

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

**Precauciones por los niños:** sin chat, sin apodos escritos a mano y sin pedir datos para jugar. Las
cuentas guardan datos personales (como el correo): antes de abrirlas hace falta aviso de privacidad y
resolver el permiso de los padres. Los requisitos legales se revisan en esa fase.

## La idea

**Una liga de robótica de bloques.** El estadio es el centro y cada estación es una disciplina: hoy
sumo y Battle Royale; después retos, seguidor de línea y laberinto. El taller sirve para todas: armas
tu robot y las piezas cambian cómo se porta en cada una. Así el juego crece sumando estaciones, sin
rehacer lo que ya hay. Cada parte nueva enseña algo de minisumo en una o dos frases.

## Orden propuesto (por aprobar)

| Fase | Versión | Qué incluye | Listo cuando |
|---|---|---|---|
| 1. Listo para mostrar | 1.5 | Español e inglés, nombre nuevo y quitar el atajo `?pruebas=1` de lo publicado | Se juega completo en los dos idiomas en celular |
| 2. Retos | 1.6 | Reto del día, compartir marca, dato de minisumo, subir a itch.io y primer video | Alguien regresa al día siguiente |
| 3. Seguidor de línea | 1.7 | Estación nueva con 3 pistas | Se gana una pista |
| 4. Cuentas y récords | — | Cuentas opcionales, apodo de lista, tabla que verifica las jugadas y aviso de privacidad | No se puede inventar una marca |
| 5. En vivo | — | Peleas entre personas (etapa 15 de `ARQUITECTURA.md`) | Dos teléfonos pelean entre sí |
| 6. Portales | — | CrazyGames o Poki, con lo que pidan (aquí empieza lo del dinero) | El juego pasa su revisión |

El ritmo es una versión pequeña al mes; una fase grande puede partirse en dos.

El «código para llevarte tu avance» salió de la primera fase: sin dominio nuevo no se cambia de
dirección, y las cuentas servirán después para pasar el avance entre aparatos.

## Dónde publicar

| Lugar | Qué es | Cuesta | Ojo con |
|---|---|---|---|
| GitHub Pages | Donde está hoy | Gratis | [No es para negocios](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits): donativos sí; anuncios o ventas piden mudarse |
| [itch.io](https://itch.io/docs/creators/html5) | Página de juegos independientes; subes un `.zip` | Gratis | En juegos de navegador solo permite donativos. El avance ahí empieza de cero |
| [CrazyGames](https://docs.crazygames.com/requirements/intro/) | Portal con mucho público | Gratis | Primero prueba de 7–21 días sin ganancias; después pide integrar su código y reparte anuncios |
| [Poki](https://sdk.poki.com/deals) | Portal grande, con revisión | Gratis | Prefiere exclusividad en la web |

Un dominio propio (unos 10–11 USD al año) quedó descartado por ahora. Si algún día se compra, se pierde
el avance guardado en el navegador, salvo que ya existan las cuentas.

**Nombre:** existe un rompecabezas llamado *RingBlocks* en
[Playgama](https://playgama.com/game/ringblocks). Se buscará otro. Cambiar el nombre del repositorio
cambia el enlace (el viejo deja de funcionar), pero el avance guardado se conserva porque el dominio
no cambia.

## Lo que hará falta más adelante

| Para | Qué | Cuesta |
|---|---|---|
| Cuentas y récords | Base de datos con inicio de sesión (por ejemplo [Supabase gratis](https://supabase.com/docs/guides/platform/free-project-pausing), que se pausa tras una semana sin uso) | 0 para empezar |
| Peleas en vivo | Servidor que decida las jugadas (Colyseus) | 0 en [Render gratis](https://render.com/docs/free) (se duerme tras 15 min y tarda ~1 min en despertar) o desde 15 USD al mes en [Colyseus Cloud](https://colyseus.io/pricing) |

## Retos y modos nuevos (ideas)

- **Reto del día:** «gana sin embestir», «saca a tres en 30 segundos», «usa solo estas piezas». Igual
  para todos y sin servidor: las reglas dan siempre el mismo resultado con las mismas órdenes.
- **Seguidor de línea:** pista con línea y cronómetro. Necesita movimiento libre y no por casillas: es
  un minijuego nuevo que comparte robots y taller.
- **Laberinto:** el robot busca la salida; después se compite por la ruta más corta.
- **Carrera de obstáculos** y **supervivencia** (oleadas en el ring).

## Lo que necesito de Marco

- **Cuentas que creas tú** (yo no manejo contraseñas ni pagos): itch.io en la fase 2; la base de datos
  en la fase 4.
- **Pruebas en aparatos reales:** tu iPhone y, si puedes, un Android.
- **Alguien más que juegue**, para saber qué no se entiende.
