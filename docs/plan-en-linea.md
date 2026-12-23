# RingBlock en línea: plan y entrevista

Borrador del 2026-12-23. **Nada de esto está aprobado ni construido.** Precios y condiciones salen de
una búsqueda rápida; hay que confirmarlos antes de pagar o registrarse.

## Dónde estamos

- La versión 1.4.1 está publicada en <https://marcoguereca.github.io/RingBlock-Game/>. Cualquiera con el
  enlace puede jugar.
- Todo corre en el navegador de cada persona: no hay servidor, ni cuentas, ni récords compartidos.
- El avance se guarda en el navegador y está atado a la dirección.

## La idea

**Una liga de robótica de bloques.** El estadio es el centro y cada estación es una disciplina: hoy
sumo y Battle Royale; después seguidor de línea, laberinto y retos. El taller sirve para todas: armas
tu robot y las piezas cambian cómo se porta en cada una. Así el juego crece sumando estaciones, sin
rehacer lo que ya hay.

## 1. Ponerlo donde lo encuentren (no necesita servidor)

| Lugar | Qué es | Cuesta | Ojo con |
|---|---|---|---|
| Dominio propio (`.com`) | Tu dirección, apuntando a lo ya publicado | Unos 10–11 USD al año | Al cambiar de dirección **se pierde el avance guardado** |
| [itch.io](https://itch.io/docs/creators/html5) | Página de juegos independientes; subes un `.zip` | Gratis | En juegos de navegador solo permite donativos |
| [CrazyGames](https://docs.crazygames.com/requirements/intro/) | Portal con mucho público | Gratis | Primero prueba de 7–21 días sin ganancias; después pide integrar su código y reparte anuncios |
| [Poki](https://sdk.poki.com/deals) | Portal grande, con revisión | Gratis | Prefiere exclusividad en la web: chocaría con tu dominio |

GitHub Pages (donde está hoy) [no es para negocios](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits):
donativos sí; si algún día vendes o el sitio vive de anuncios, hay que mudarlo.

**Nombre:** existe un juego de rompecabezas llamado *RingBlocks* en
[Playgama](https://playgama.com/game/ringblocks). Es de otro género, pero conviene revisar el nombre
con calma antes de comprar un dominio.

## 2. Que sea en línea, en tres escalones

| Escalón | Qué gana el jugador | Qué hace falta | Cuesta |
|---|---|---|---|
| **A. Retos** | Reto del día igual para todos, compartir su marca, correr contra su «fantasma» | Solo código: las reglas ya dan siempre el mismo resultado con las mismas órdenes | 0 |
| **B. Récords** | Tabla de posiciones con apodo | Una base de datos pequeña (por ejemplo [Supabase gratis](https://supabase.com/docs/guides/platform/free-project-pausing), que se pausa tras una semana sin uso) | 0 para empezar |
| **C. Peleas en vivo** (etapa 15) | Jugar contra otras personas | Un servidor que decida las jugadas (Colyseus) | 0 en [Render gratis](https://render.com/docs/free) (se duerme tras 15 min y tarda ~1 min en despertar) o desde 15 USD al mes en [Colyseus Cloud](https://colyseus.io/pricing) |

## 3. Retos y modos nuevos

- **Reto del día:** «gana sin embestir», «saca a tres en 30 segundos», «usa solo estas piezas».
- **Seguidor de línea:** pista con línea y cronómetro. Dos maneras:
  - *Tú manejas* el robot sin salirte de la línea. Se entiende al instante.
  - *Tú lo preparas* (recomendada): eliges sensores, motores y llantas, ajustas cuánto corrige y el
    robot corre solo, como en una competencia real. Es distinta a otros juegos y usa el taller.
  - Necesita movimiento libre y no por casillas: es un minijuego nuevo que comparte robots y taller.
- **Laberinto:** el robot busca la salida; después se compite por la ruta más corta.
- **Carrera de obstáculos** y **supervivencia** (oleadas en el ring).

## 4. Orden propuesto

| Fase | Qué incluye | Listo cuando |
|---|---|---|
| 0. Preparar | Decidir dirección, código para llevarte tu avance, quitar el atajo `?pruebas=1` de lo publicado, probar en teléfonos | Se puede cambiar de dirección sin perder nada |
| 1. Salir | itch.io y, si quieres, dominio | Hay una página que compartir |
| 2. Retos | Reto del día y compartir marca | Alguien regresa al día siguiente |
| 3. Seguidor de línea | Estación nueva con 3 pistas | Se gana una pista ajustando el robot |
| 4. Récords | Tabla en línea que verifica las jugadas | No se puede inventar una marca |
| 5. En vivo | Etapa 15 | Dos teléfonos pelean entre sí |
| 6. Portales | CrazyGames o Poki, con lo que pidan | El juego pasa su revisión |

## 5. Lo que necesitaría de ti

- **Cuentas que creas tú** (yo no manejo tus contraseñas ni pagos): itch.io al salir; el registrador
  del dominio y su pago si quieres dirección propia; más adelante la base de datos o el servidor.
- **Pruebas en aparatos reales:** tu iPhone y, si puedes, un Android.
- **Alguien más que juegue**, para saber qué no se entiende.
- **Tus respuestas** a la entrevista.

Las portadas y capturas las puedo sacar del propio juego.

## 6. Entrevista

La hacemos de una pregunta en una. Aquí están todas, por si quieres adelantarte.

1. ¿Para qué quieres el juego sobre todo? Diversión y portafolio · que lo juegue mucha gente · ganar
   algo de dinero · enseñar robótica.
2. ¿Quién lo va a jugar? Niños · estudiantes de robótica · cualquiera en su celular.
3. ¿Qué quieres primero? Retos · seguidor de línea · pelear en línea.
4. En el seguidor de línea, ¿manejas el robot o lo preparas?
5. ¿Cuánto quieres gastar? Nada · el dominio al año · además un servidor mensual.
6. ¿Celular, computadora o los dos por igual?
7. ¿Solo español o también inglés? (Para portales probablemente pidan inglés; por confirmar.)
8. ¿Se queda el nombre RingBlock?
9. Para los récords, ¿basta un apodo o quieres cuentas?
10. ¿Lo vas a enseñar en tus videos?
11. ¿Cada cuánto quieres sacar algo nuevo?
