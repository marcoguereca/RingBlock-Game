# Tutorial de la primera partida (versión 1.15)

## Para qué

Marco le prestó el juego a un primo y vio que hace falta un tutorial: cómo se juega y cuál es el
objetivo. Quien abre el juego por primera vez debe aprender jugando, sin que nadie le explique.

**Lo que pidió Marco**

- Sale la primera vez que se juega y empieza solo, en una pelea contra un robot muy fácil.
- Resalta qué botón apretar y no avanza hasta que se hace lo que pide, aunque tires al rival.
- Regala unas **cuchillas laterales nuevas**, del **color principal del robot** que las lleve.
- Después enseña el taller, los torneos y lo demás del juego. La configuración no hace falta.

**No incluye:** configuración, cuentas, récords, voz ni video.

**Sería un fracaso si:** hay que leer mucho, alguien se queda atorado sin salida, o el jugador pierde
por las cuchillas sin entender por qué.

## Formas que se consideraron

| Forma | A favor | En contra |
|---|---|---|
| **Dentro del juego real, por pasos (elegida)** | Se aprende haciendo y usa las pantallas de verdad | Hay que guiar varias pantallas |
| Video o láminas al inicio | Rápido de hacer | No comprueba que se entendió; Marco pidió practicar |
| Avisos sueltos mientras se juega | No interrumpe | No garantiza que se vea todo |

Para el regalo se descartaron las llantas de Luchador o de Koi, las laterales que ya existen (son
premio de Ryu o del reto semanal) y un tercer tipo de cuchilla (casilla y reglas nuevas).

## Cuándo sale

- Al picar **Jugar**, si nunca se ha visto y no hay avance: ni rivales vencidos, ni retos cumplidos,
  ni piezas de skin, ni robots guardados.
- No sale al volver de entrar con Google o GitHub.
- **Saltar** está siempre a la vista. Lleva al estadio, cuenta como visto y no da el regalo.
- Si se cierra a la mitad, la próxima vez empieza desde el principio.
- **Repetir tutorial** está en el panel de controles, disponible desde el estadio. Quien ya tenía
  avance o lo saltó gana ahí las cuchillas al terminar. Nunca se dan dos veces.

## El recorrido

Se juega con Brick como viene, reglas Arcade, en el mar (sin peligros). Los textos son de una o dos
frases. En computadora se muestran teclas; en celular se resaltan la palanca y el botón.

### 1. Pelea guiada

El juego se congela con la instrucción y el control resaltado. Se descongela al usar ese control.

| Paso | Qué dice | Se cumple cuando |
|---|---|---|
| Objetivo | Saca al rival del ring. Gana quien gane 2 asaltos | Se toca Seguir |
| Rodar | Muévete por el ring | Rueda 3 casillas |
| Embestir | Mantén para cargar y suelta | Sale una embestida |
| Empujar | Embiste al rival | Lo empuja con una embestida |
| Sacar | Sácalo del ring | El rival cae |
| Calor y orilla | Embestir seguido te calienta y te empujan más lejos. Con el tiempo, el ring se encoge | Se toca Seguir |

- En estos pasos el rival no ataca y el ring no se encoge.
- Si alguien cae antes de tiempo, los dos reaparecen y sigue el mismo paso, sin contar derrota.
- Si se suelta la carga muy pronto, dice: «Mantén un poco más».

### 2. Asalto final

Un asalto completo sin ayuda, contra un rival que casi no se mueve ni embiste. Si se pierde o se
empata, se repite.

### 3. Regalo y taller

Sale la pantalla de premio con las cuchillas. En ese momento se guardan: cerrar después no las
pierde. Luego se abre el taller con tres pasos: elegir la casilla **Laterales**, montar las cuchillas y
ver que ahora la carga es más lenta. Una frase dice que ahí se arman robots con las piezas ganadas.

### 4. Práctica con las cuchillas

De vuelta en el ring, con las cuchillas puestas:

1. Mantener para cargar y ver cómo bajan.
2. Empujar al rival con el golpe de 3 casillas de ancho.
3. Aviso de la orilla: con una cuchilla roja a la vista, «Si queda fuera del ring, pierdes». El juego
   coloca al robot en la orilla para mostrarlo; no se pide perder ni cuenta como derrota.

### 5. Estadio

La cámara y el resaltado pasan por cada estación, con una frase y **Seguir**: 1 jugador, 2 jugadores
(solo en computadora), Battle Royale, reto de hoy y tienda del reto semanal. También se señala el
interruptor Arcade / Clásico. El taller no se repite.

### 6. Torneo

Se abre el mapa: se vence a los rivales en orden, cada uno suelta su pintura y piezas, y después de
Japón sigue México. Termina con Koi elegido y **¡Pelear!** listo. El jugador decide si pelea o sale.

## Las cuchillas de estreno

- Nombre provisional: **Estreno** (en inglés, **Starter**).
- Solo existen como laterales. No aparecen como carcasa, motores, llantas ni cuchilla central.
- Funcionan igual que las laterales de Brick, Speedy y Titan: mismo golpe ancho, misma carga más lenta
  y mismo riesgo en la orilla. No dan ventaja nueva.
- Las de Brick, Speedy y Titan se siguen abriendo al vencer a Ryu.
- Se montan en cualquier robot que se pueda armar, también en los guardados.

**Color**

- La hoja lleva el color principal de la **carcasa** del robot y cambia al cambiar de pintura.
- Si la carcasa es de Brick, Speedy o Titan, es el color principal de su pintura. Si es de un rival o
  una skin, es el color principal de esa carcasa, porque la pintura no los cambia.
- El filo es de acero claro para que se distinga en robots negros. En peligro toda la cuchilla se pone
  roja, como las demás, y al pasar vuelve a su color.
- La miniatura del taller se ve del color del robot que se está armando.

## Guardado y publicación

- La partida guarda tres estados: no visto, visto y completado (con cuchillas). Al juntar dos
  partidas gana el más avanzado, así que el regalo no se pierde.
- Las partidas viejas no traen ese dato: sin avance cuentan como no visto; con avance, como visto.
- **El servidor de cuentas se publica antes que el juego.** Uno viejo borraría el dato y las cuchillas.
- El servidor de récords debe aceptar la pieza nueva. Las peleas viejas dan el mismo resultado, así
  que no cambia el número de versión de las reglas.
- Un juego viejo, como el de itch.io, no debería fallar si la tabla trae un robot con las cuchillas
  nuevas: la foto de la tabla no dibuja las laterales (`robotPhoto.ts`). Se confirma al probar.

## Reglas para quien lo construya

- La lista de pasos y cuándo se cumple cada uno va en `src/rules/`, sin dibujo ni página, para probarla
  sola. `Game.ts` solo la conecta; ya es muy grande.
- El tutorial no cuenta para torneo, racha, reto semanal ni récords.
- Mientras está activo, solo responden el control pedido, **Seguir**, **Saltar** y la pausa.
- Todo texto va en español e inglés. Iconos en arte de bloques, sin emojis.
- Respeta «menos movimiento» y no tapa los robots ni los controles en celular acostado.

## Cómo se prueba

- **Automático:** cada paso avanza solo con su acción; las caídas repiten el paso; el asalto final lo
  gana un jugador torpe simulado; cuándo sale el tutorial; el regalo no se duplica; juntar partidas;
  la pieza solo entra como lateral; el color en los tres robots, con pintura, y en rivales y skins.
- **En navegador:** recorrido completo en computadora y en celular acostado, en los dos idiomas;
  Saltar en cada parte; cerrar a la mitad; repetir desde controles.
- Las pruebas de navegador actuales abren el juego sin avance: deben empezar con el tutorial visto.
- **Con una persona:** que alguien que no conozca el juego lo haga sin ayuda. Es la prueba que cuenta.

## Decisiones que tomé y Marco puede cambiar

- Saltar no da las cuchillas; se ganan al repetir el tutorial.
- El nombre «Estreno».
- Se juega con Brick.
- El filo claro de la cuchilla.
- El estadio se enseña antes que el torneo, para terminar listo para pelear.

## Ajustes al construirlo (2026-12-29)

- **Textos:** pedido de Marco: que hasta un niño de 5 años los entienda, sin que suenen infantiles. Frases
  cortas, palabras de todos los días y una sola idea por globo. Vale para cualquier texto nuevo del tutorial.
- **Repetir en celular:** ahí no existe el botón de controles, así que **Repetir tutorial** también está en la
  ayuda (botón «?»).
- **Empieza directo** (pedido de Marco al probarlo): sin globo previo que aceptar. El primer globo dice
  «¡Bienvenido al tutorial!» y enseña a moverse. El objetivo se explica al sacar al rival y al final.
- **El taller por fuera:** antes de entrar, la cámara se acerca al edificio en el estadio y el robot llega rodando.
