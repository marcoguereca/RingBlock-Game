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

## Partida

- Mejor de 3 asaltos de **45 segundos**.
- Cada robot sale al azar en su mitad del ring, lejos de la orilla, y los dos se miran.

| | Arcade | Pro |
|---|---|---|
| Salir rodando por la orilla | Te tambaleas 0.5 s: regresa o caes | Caes directo |
| Inicio | Inmediato | Cuenta de 5 s |
| Ring que se encoge | Desde los 30 s, una capa cada 3 s | No |
| Se acaba el tiempo | Muerte súbita: el ring sigue encogiéndose | Se repite el asalto |
| Embestida | Normal | Carga más lenta y llega 1 casilla más lejos |

## Robots

Sus números **se calculan a partir de sus piezas** (`src/data/robots.ts`, `src/rules/stats.ts`):

| Robot | Piezas | Cómo juega |
|---|---|---|
| **Brick** | Chasis pesado | Lento, pero casi no lo mueven |
| **Speedy** | Chasis ligero + motores potentes | Rapidísimo, pero sale volando fácil |
| **Titan** | Pala grande | Su embestida empuja más lejos, pero carga lento |

Las pinturas solo cambian el color, nunca los números.
