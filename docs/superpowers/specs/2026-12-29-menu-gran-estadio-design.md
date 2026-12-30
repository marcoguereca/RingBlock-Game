# Menú nuevo: el gran estadio (versión 1.16)

**Estado:** propuesta del 2026-12-29. Falta que Marco la apruebe. Nada de esto está en el juego todavía.

## Para qué

A Marco no le encantaba el acomodo del menú: todo en una sola área, sin que se note a dónde ir. Vio 17
maquetas y eligió la **14, «Dentro del gran estadio»**: una sola calle con áreas temáticas, dentro de un
torneo de mini-sumo lleno de gente.

**Lo que decidió Marco**

- Una sola calle, con áreas y **carteles** que digan qué hay hacia cada lado.
- Los modos dejan de llamarse «1 jugador» y «2 jugadores».
- Estatua dorada de un mini-sumo y, al final de la calle, el **Yokozuna**: Titan dorado con tres
  cuchillas. El letrero solo dice «Yokozuna».
- Sin mar, sin pista de seguidores de línea en la calle y sin fondos repetidos ni vacíos.

**No incluye:** opciones nuevas, cambios en las peleas, en el progreso, en los premios ni en la entrada
animada del juego.

**Sería un fracaso si:** cuesta más llegar a pelear que hoy, alguien no encuentra una opción que ya
usaba, o el menú va lento en un celular normal.

## Cómo queda

De izquierda a derecha. Todas las opciones de hoy siguen, con el mismo contenido adentro.

| Área | Opciones | Qué se ve |
|---|---|---|
| Taller | Configuración, Taller | Estatua del mini-sumo, grúa, mesa con un seguidor de línea |
| Estadio | Modo solitario, Battle Royale, Torneo | Ring de sumo, banderas y pantalla gigante |
| Online | Modo online | Globo, antenas y dos robots frente a frente |
| Festival | Tienda, Reto del día | Puesto de la tienda, referee con su llama y tambor |
| Yokozuna | Ninguna: es para verla | La estatua dorada en su pedestal |

Al fondo: tribunas por secciones, pantallas gigantes, banderines distintos, reflectores, jueces, cámara
con grúa y túnel de robots. Al frente, la barrera con anuncios de marcas inventadas.

### Nombres

| Hoy | Nuevo | En inglés |
|---|---|---|
| 1 jugador | Modo solitario | Solo mode |
| 2 jugadores | Modo online | Online mode |

- La tarjeta de Modo online dice «Pelea por internet o en el mismo teclado»; en celular, solo «Pelea por
  internet».
- «Tienda», «Configuración», «Taller», «Reto del día», «Torneo» y «Battle Royale» no cambian. La maqueta
  decía «Ajustes» y «Retos de la semana» solo de ejemplo.
- Pelear entre dos en la misma computadora **no se pierde**: sigue dentro de Modo online, con el nombre
  «Dos en este teclado» y la nota «Sin internet». En celular no sale, igual que hoy.

### Moverse

- **Manejar libremente** con flechas o WASD; en celular, arrastrando el dedo.
- **Tocar una opción** lleva al robot y entra al llegar, como hoy.
- **Tocar un cartel** lleva al área que anuncia.
- **Botones de áreas** en una fila arriba, al centro: Taller, Estadio, Online, Festival y Yokozuna. El
  del área actual se ve amarillo. También funcionan con teclado (Tab y Enter); con
  un botón elegido, Enter pulsa el botón y no entra a la opción.
- **Enter** entra a la opción donde está el robot. Entre opciones, la tarjeta dice cómo moverse y no
  muestra «Entrar».
- Ningún viaje automático tarda más de **1.6 segundos**: si es lejos, el robot rueda más rápido.
- Al abrir el juego, el robot empieza en **Torneo**, como hoy. Al volver de una opción, se queda donde
  estaba.

### Lo que hay sobre la escena

```
 [logo]        Taller  ESTADIO  Online  Festival  Yokozuna     [cuenta] [ayuda] [controles]
 Arcade|Clásico
 [llama 0]
                              (la calle)

                 [ TORNEO   Siguiente: Koi, rival 1 de 5     Entrar ]
```

En la maqueta los botones de áreas estaban a la izquierda. Se mueven arriba porque en el juego ahí van
Arcade/Clásico y la racha. En celular miden al menos 40 px de alto y no tapan nada de lo anterior.

### Lo que se conserva

- La llama feliz o triste del referee, los focos de la tienda y su letrero «¡Listo!».
- Tu robot armado en el taller, con su pintura.
- «Reducir movimiento»: público, reflectores, grúa y robots de adorno quietos.
- Español e inglés, también en carteles, pantallas y anuncios.
- El aviso de girar el celular.

## Tutorial

Sigue igual, con el orden de la calle: Taller, Modo solitario, Battle Royale, Modo online, Tienda y Reto
del día. La cámara acompaña a cada opción y el aro la rodea completa. Sus textos usan los nombres nuevos.

## Formas que se consideraron

| Forma | A favor | En contra |
|---|---|---|
| **Pasar la calle al menú del juego (elegida)** | Conserva lo que ya funciona adentro; un solo programa | Hay que ajustar tutorial y pruebas |
| Meter la maqueta tal cual | Rápido | Dos motores a la vez y nada conectado; más pesado |
| Solo redecorar el menú actual | Poco trabajo | Sigue el acomodo que a Marco no le gustó |

## Cómo se construye

- `src/data/street.ts` (nuevo): casillas, áreas, opciones y carteles. Sin dibujo, para probarlo solo.
- `src/rules/street.ts` (nuevo): por dónde se puede rodar y el camino más corto a una casilla.
- `src/render/streetView.ts` y `src/render/bigStadium.ts` (nuevos): la calle y el estadio, a partir de
  `propuestas/`. Reemplazan a `islandView.ts` y `stadium.ts`. Los objetos de las opciones se reutilizan.
- `src/ui/islandScreen.ts`: movimiento sostenido, fila de áreas y tarjeta sin opción.
- `src/game/Game.ts`: cámara que sigue al robot en computadora y celular; la luz y la niebla del estadio
  se quitan al salir del menú.
- Los identificadores internos (`solo`, `dos`, …) no cambian, así que el progreso guardado no se toca.
- `propuestas/` no se publica: construir el juego no la incluye.

## Rendimiento

- 60 cuadros por segundo en la computadora de Marco y al menos 30 en su celular.
- Calidad media: la mitad del público. Calidad baja: además, sin sombras ni reflectores.
- Abrir el juego no debe tardar más de medio segundo extra que hoy.
- Si el celular no llega a 30, primero se quita público, luego reflectores y al final objetos del fondo.

## Cómo se comprueba

- **Reglas:** todas las opciones, áreas y destinos de carteles son alcanzables; ningún camino cruza una
  casilla bloqueada; no se puede salir de la calle; ningún viaje pasa de 1.6 segundos.
- **Navegador:** entrar a las 8 opciones con teclado, clic y toque; los 8 carteles; los botones de área;
  volver y quedar en el mismo lugar; tutorial completo; los dos idiomas; reducir movimiento.
- **Vista:** fotos de las 5 áreas en computadora y celular, sin letreros tapados ni textos cortados.
- **A mano:** Marco lo juega en su computadora y su celular por wifi antes de publicar.

## Orden

1. Calle, movimiento y pruebas de reglas.
2. Estadio y objetos en el juego.
3. Pantalla, nombres nuevos y tutorial.
4. Revisión en computadora y celular.
5. Marco lo prueba. Publicar pide permiso aparte.

Después siguen los pendientes de la 1.16: ayuda, privacidad, número de versión y unirla con la 1.15.1.
