# Etapa 16: Battle Royale y sobrecalentamiento (versión 1.4)

**Estado:** en construcción (2026-12-23), sin publicar. Marco pidió que quede listo para jugarse en línea después; que el calor suba al embestir (y no al recibir golpes) es la recomendación de Claude, se puede cambiar. La etapa 15 (en línea) queda para después.

## Para qué
Peleas de todos contra todos, contra varias computadoras, preparadas para que en el futuro cada robot
lo pueda manejar otra persona por internet.

## Battle Royale
- 3 o 4 robots. 1 persona (celular o computadora) o 2 en el mismo teclado; el resto, computadora.
- Gana el asalto el último en el ring; la partida, quien gane 2 asaltos.
- Ring grande de 11×11 con cuatro salidas; quién sale en cuál se sortea en cada asalto.
- La computadora ataca a quien tiene más cerca.
- Cuando ya no queda ninguna persona en el ring, la pelea se ve 3 veces más rápido.
- Entrada: estación nueva en el ring del centro del estadio, que crece un poco.

## Sobrecalentamiento
- Solo en Arcade (en Clásico no), en Battle Royale y en las peleas de 2.
- Cada embestida calienta; el calor baja solo. Tres embestidas seguidas llegan al máximo.
- Caliente, te empujan más lejos (hasta 60 % más). Se ve en una barra y con humo.
- Los asaltos empiezan en frío.

## Para el futuro en línea
Todo lo que decide la pelea vive en `src/rules/` (sin 3D, sin reloj, azar con semilla) y recibe una
intención por robot. Hoy la intención viene del teclado o de `src/ai/`; en línea vendrá de la red.

## Fuera de alcance
Jugar por internet, equipos, más de 4 robots y peligros nuevos.
