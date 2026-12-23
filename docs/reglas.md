# Reglas

El ring es una cuadrícula de casillas. Los robots **ruedan** de una casilla a la de al lado. El
juego avanza a **30 pasos por segundo**: las reglas siempre dan el mismo resultado con las mismas
órdenes. Todos los números viven en `src/data/` y son provisionales.

## Empujar

- **Choque:** si ruedas hacia la casilla del rival, lo empujas **1 casilla** y tú te quedas.
- **Embestida:** mantén el botón para cargar (te quedas quieto) y suéltalo: sales disparado y
  empujas **2 o 3 casillas**, según cuánto cargaste. Sale hacia donde mira tu robot.
- **Esquivar** es la única defensa: si la embestida no encuentra a nadie, el que embistió sigue
  de largo y puede caerse solo.
- Si los dos ruedan a la misma casilla, rebotan. Si los dos caen a la vez, el asalto se repite.

## Sobrecalentamiento (solo Arcade)

- Cada embestida sube el calor un 45 %; tres seguidas llegan al máximo.
- Baja solo: de máximo a frío en 8 segundos. Cada asalto empieza en frío.
- Al empujón se le suma hasta un 60 % según el calor del que lo recibe.

## Battle Royale

- 3 o 4 robots en un ring de 11×11; en cada asalto se sortea por qué lado sale cada quien.
- Gana el asalto el último en el ring. Si los que quedan caen a la vez, se repite.

## Partida

- Mejor de 3 asaltos de **45 segundos**.
- Cada robot sale al azar en su mitad del ring, lejos de la orilla, y los dos se miran.

| | Arcade | Clásico |
|---|---|---|
| Salir rodando por la orilla | Te tambaleas 0.5 s: regresa o caes | Caes directo |
| Inicio | Inmediato | Cuenta de 5 s |
| Ring que se encoge | Desde los 30 s, una capa cada 3 s | No |
| Se acaba el tiempo | Muerte súbita: el ring sigue encogiéndose | Se repite el asalto |
| Embestida | Normal | Carga más lenta y llega 1 casilla más lejos |
| Peligros del lugar | Sí (tallos, lava...) | No: solo cambia el paisaje |

## Lugares y peligros (desde la versión 1.1)

Cada rival del torneo pelea en su lugar. En **Arcade** el lugar trae su peligro, que **siempre
avisa antes de pegar**; en **Clásico** solo cambia el paisaje. Números en `src/data/environments.ts`.

| Lugar | Peligro (Arcade) | Cómo funciona |
|---|---|---|
| Mar con torii | Ninguno | El ring clásico |
| Bosque de bambú | Cosas que caen | Desde los 4 s, cada 4 s: sombra con borde amarillo en una fila de 3 casillas y un tallo dorado que se tambalea en la punta. A los 1.5 s cae: al robot que siga ahí **lo lanza a una esquina** y queda aturdido (no se mueve ni carga), y los tallos **se quedan 5 s como bloques sólidos** (no se pasa encima, el empujón te deja contra ellos y la embestida se estrella). Si estaba tambaleándose en la orilla, se cae. |
| Azotea de la torre roja | Empujón | Desde los 4 s, cada 5 s: flechas blancas en el ring muestran hacia dónde va a soplar y la orilla de ese lado se marca en amarillo. A los 1.7 s la **ráfaga mueve una casilla** a cada robot; si eso lo saca del ring, se cae. El que embiste no se mueve. |
| Monte nevado | Resbalar | Desde los 3 s, cada 5 s: una mancha de 3×2 casillas se pone azul (escarcha). A los 1.5 s se vuelve **hielo** por 6 s: si llegas rodando o empujado, **te sigues de largo** hasta salir del hielo. Resbalar fuera del ring tira sin tambaleo. |
| Trajinera en los canales | Ninguno | El ring clásico |
| Mercado | Cosas que caen | Como el bambú, pero con cajas de fruta |
| Desierto con nopales | Empujón | Como la azotea, con flechas de arena y un remolino; sopla cada 4.5 s |
| Azotea con lluvia | Resbalar | Como el monte nevado, con lámina mojada; una cada 4.5 s |
| Pirámide en la selva | Casillas que desaparecen | Desde los 4 s, cada 4 s: **4** losas tiemblan 1.3 s y se hunden 4 s |
| Volcán | Casillas que desaparecen | Desde los 5 s, cada 5 s: 3 casillas de adentro (nunca la orilla) se ponen rojas. A los 1.5 s se vuelven **lava**: quien esté encima se cae. Vuelven a los 4 s. Rodar hacia la lava tambalea, igual que en la orilla. |

La mitad de las veces el peligro apunta cerca de un robot. La computadora ve los avisos y se
quita; los rivales cuidadosos casi siempre, los distraídos no tanto.

En **1 y 2 jugadores** el lugar sale al azar entre los que ya abriste: el mar siempre, más el lugar
de cada rival que hayas vencido en el torneo.

## Robots

Sus números **se calculan a partir de sus piezas** (`src/data/robots.ts`, `src/rules/stats.ts`):

| Robot | Piezas | Cómo juega |
|---|---|---|
| **Brick** | Chasis pesado | Lento, pero casi no lo mueven |
| **Speedy** | Chasis ligero + motores potentes | Rapidísimo, pero sale volando fácil |
| **Titan** | Cuchilla central grande | Su embestida empuja más lejos, pero carga lento |

Las pinturas solo cambian el color, nunca los números.

## Piezas (desde la versión 1.3)

Cada pieza de rival tiene algo bueno y algo malo. Las llantas deciden el **agarre**:

- **Alto:** no resbalas en hielo ni lluvia, el viento no te mueve y los empujones te mueven menos.
- **Medio** (Brick, Speedy y Titan): como siempre.
- **Bajo:** los empujones te mandan más lejos.

Algunas llantas además no resbalan, o dejan que el viento te mueva el doble.

## Cuchillas laterales (opcionales, desde la versión 1.1)

Se ponen o quitan en el taller, robot por robot (las de Brick, Speedy y Titan se abren al vencer a
Ryu), o al elegir robot en una pelea; en 2 jugadores las dos tarjetas las tienen libres. En Arcade y
en Clásico:

- **Bajan** al empezar a cargar y **suben** al terminar la embestida (o si sueltas antes de tiempo,
  o si te empujan).
- Abajo, el robot ocupa **3 casillas de ancho**: la embestida pega en las 3 columnas, rodar contra
  una cuchilla te empuja a ti y dos embestidas de frente chocan aunque vayan en columnas vecinas.
- Cargar tarda **35 % más** (con las de Ryu, 25 %; con las de Colibrí o Quetzal, 20 %).
- **Riesgo:** si una cuchilla abajo queda fuera del ring (o sobre un hueco), pierdes. Sin tambaleo.
- Las traen **Ryu, Colibrí, Quetzal y la computadora en Difícil**. Todos se quitan de tus 3 columnas,
  y los que las usan no cargan si una quedaría fuera del ring.
- **Robot mejorado** (Axolotl, Coyote y Jaguar, sin cuchillas): pesa y empuja un 5 % más y carga en
  un 15 % menos de tiempo.
