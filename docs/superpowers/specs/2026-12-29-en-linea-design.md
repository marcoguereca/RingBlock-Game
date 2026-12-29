# Peleas en línea y minijuegos de la espera (versión 1.16)

**Estado:** aprobado por Marco el 2026-12-29. Se construye después de la 1.15 (tutorial).

## Para qué

Entrar, esperar en una sala a que llegue otra persona y pelear contra ella. Le da al celular su primera
forma de jugar contra alguien real (hoy «2 jugadores» pide un teclado).

**Lo que pidió Marco**

- Un modo en línea: esperas en una sala y, cuando alguien se conecta, juegas contra esa persona.
- La espera no es otra pelea, sino una experiencia distinta: **dos minijuegos**, «Pinta el piso» y después «El
  piso se cae». Los dos existen solo en la espera; la pelea en línea sigue siendo sumo. (Reemplaza a
  «Aguanta en el ring», que se eligió primero, con peligros que cambiaban y bloques que regresaban.)
- Decidido antes (`docs/plan-en-linea.md`): sigue gratis, en Cloudflare; sin chat, sin apodos escritos a
  mano y sin pedir datos para jugar.

**Propuesto por Claude, sin objeción de Marco:** que viva en «2 jugadores», duelos de 2 personas, invitar
por enlace, solo Arcade, sin premios ni récords, 10 segundos para volver.

**No incluye:** Battle Royale en línea, Clásico, tabla de posiciones, premios, chat, lista de amigos,
avisos con el juego cerrado ni los minijuegos como estación propia o contra otra persona.

**Sería un fracaso si:** el robot se siente lento al apretar, alguien se queda atorado en una pantalla, o
los dos ven resultados distintos.

## Formas que se consideraron

| Forma | A favor | En contra |
|---|---|---|
| **El servidor lleva la pelea y el celular adelanta tu robot (elegida)** | Nadie puede inventar golpes, se siente rápido y usa las mismas reglas | El adelanto a veces se corrige y puede verse un saltito |
| El servidor lleva la pelea, sin adelanto | Lo más sencillo | Cada movimiento espera la ida y vuelta por internet |
| Los dos celulares conectados entre sí | Casi no usa servidor | Un desconocido puede ver tu dirección de internet; además, el servidor debe decidir (`CLAUDE.md`) |

Se hace con Durable Objects, no con Colyseus: decisión del 2026-12-24, para que siga gratis.

## Primero, una prueba corta

Antes de construir pantallas: una pelea fea entre dos celulares, uno con wifi y otro con datos, con el
adelanto encendido y apagado. Marco dice si se siente bien. El código de la prueba se tira.

La prueba también debe confirmar que una sala de Cloudflare mantiene 30 pasos por segundo y cuánto gasta
una pelea. Hay que subirla a un Worker aparte (`mini-rumble-pruebas`): **eso es publicar y se pide permiso
en ese momento**, igual que instalar cualquier herramienta. Si no se siente bien, se para y se decide de nuevo.

**Medido en Cloudflare el 2026-12-29** (`mini-rumble-pruebas`, código en la rama `prueba-en-linea`): dos salas
aguantaron 5 minutos a 30 pasos por segundo, sin cortes ni pasos perdidos, con y sin el mensaje `aqui` de
cada segundo. La clase funciona sin `extends DurableObject`. Ninguna diferencia entre los dos juegos. Con 55
a 60 ms de ida y vuelta, el robot responde en 17 ms con adelanto y 85 ms sin él. Faltan los celulares de
Marco y el gasto real por pelea.

## Lo que ve quien juega

**Pedido por Marco (2026-12-29):** todo lo en línea, también los minijuegos de la espera, lleva la estética del
juego: los mismos robots y ring en 3D de bloques, los mismos colores, paneles y letra, y los mismos controles
(palanca y botón en el celular, teclas en la computadora). Los cuadros planos de la prueba de velocidad no
pasan al juego.

### Entrar

La estación «2 jugadores» abre un panel:

```
            2 JUGADORES
  [ Buscar rival ]   [ Invitar a un amigo ]
  [ En este teclado ]        (solo en computadora)
```

Después se elige robot y pintura en la pantalla de siempre, con una sola tarjeta. En línea se juega en
Arcade aunque el estadio esté en Clásico, y el panel lo dice.

### Esperar

Caes directo en «Pinta el piso». Después sigue «El piso se cae», y se van turnando hasta que llegue alguien:

```
  Buscando rival…                      [ Salir ]

   Pinta el piso            El piso se cae
   Tú 24   CPU 18   0:12    14.2 s   Mejor: 31.6 s
        (ring)                   (ring)
```

- Al terminar cada uno se ve el resultado 2 segundos y empieza el otro.
- Al llegar alguien se congela, se guarda la marca si fue la mejor, sale «¡Rival encontrado!» con su
  robot y su apodo, cuenta 3, 2, 1 y empieza la pelea.
- **Invitar:** arriba dice «Esperando a tu amigo…» con el botón **Compartir enlace**, que usa el menú de
  compartir del celular o copia el enlace.
- Sin conexión, o si se acabó el límite del día: «No se pudo conectar. Intenta más tarde», con
  **Reintentar** y **Salir**. Los minijuegos siguen.

### Pelear

- Al mejor de 3 asaltos, con las reglas Arcade de hoy. El lugar lo sortea el servidor entre los 10.
- Sobre cada robot va su apodo. Con cuenta se usa el de la cuenta; sin cuenta, uno de la lista que se
  guarda en el aparato.
- El botón de pausa no detiene la pelea: ofrece **Seguir** y **Rendirse**.
- **Conexión perdida:** la pelea se detiene y dice «Esperando a tu rival… 10». Cada quien tiene 10
  segundos en total por pelea. Si se acaban, gana el otro. Si se van los dos, se cierra la sala.
- A los 5 minutos de pelea, si nadie ha ganado, termina en empate.

### Al terminar

**Revancha**, **Buscar otro** y **Menú**. La revancha empieza cuando los dos la piden; si el otro se va o
pasan 15 segundos, dice «Tu rival se fue». «Buscar otro» usa el mismo robot. En línea no se gana ni se
pierde nada del avance.

### Abrir un enlace de invitación

- El enlace siempre lleva a la página principal, aunque quien invita juegue en itch.io.
- Lleva directo a elegir robot. Si nunca ha jugado, no sale el tutorial: ve los controles al empezar, y el
  tutorial queda para la siguiente vez que entre sin enlace.
- Si el enlace ya no sirve o la sala está llena, lo dice y ofrece **Buscar rival**.
- Compartir suele sacar del juego al celular: la sala espera hasta 10 minutos a que vuelva quien invitó, y
  el juego se reconecta solo.

## Los minijuegos

Corren completos en el aparato, con el robot que elegiste, en el ring de 9 × 9. No van a los récords. Los
números son provisionales y se ajustan jugando.

### Pinta el piso

- 30 segundos contra un robot de la computadora, que va por los bloques que no son suyos.
- El bloque que pisas toma el color de tu robot. Si era del otro, se lo quitas.
- Se puede empujar y embestir. Quien se cae vuelve a su salida en 2 segundos y conserva lo pintado.
- Gana quien tenga más bloques. Tu mejor marca es cuántos tenías al final.
- El robot de la computadora lleva un color que se distinga del tuyo.

### El piso se cae

- Estás solo, al centro. Varios bloques parpadean un segundo y **se caen para siempre**.
- Cada vez caen más seguido. Termina cuando te caes; cuentan los segundos que aguantaste.
- Cuando quedan 9 bloques o menos, caes a un ring nuevo y completo, más rápido. Así siempre se puede
  mejorar la marca.
- El piso que queda siempre es una sola pieza, y siempre hay un bloque a salvo junto a ti: si pierdes, no es
  por mala suerte.
- Un primer intento debe durar de 15 a 25 segundos.

Cada minijuego guarda una mejor marca para todos los robots. Viaja con la copia de la cuenta (gana la mayor).

## Con qué robot se pelea

**Decidido por Marco (2026-12-29): cada quien usa su robot como lo armó en el taller.** Así el taller y las
piezas ganadas sirven para algo, y toda pieza de rival tiene algo bueno y algo malo. Se descartó que todos
usen Brick, Speedy o Titan de fábrica.

Esto cambia la decisión 11 de `ARQUITECTURA.md` («nadie tiene ventaja en línea por haber jugado más»), que
es anterior al taller: hay que actualizarla ahí. El servidor revisa que las piezas existan, no que se hayan
ganado, igual que en los récords.

## Cómo funciona por dentro

### Servidor (el mismo Worker, dos Durable Objects nuevos)

- **`Espera`**: una fila. Cuando hay dos personas, sortea un código de sala y se lo manda a las dos.
- **`Sala`**: una pelea. Admite a dos, revisa versión, robot, pintura y apodo, sortea lugar y semilla, y
  corre `stepBout` 30 veces por segundo. Las invitaciones entran directo aquí, sin pasar por `Espera`.
- La lógica va en clases sin nada de Cloudflare (mensajes de entrada, mensajes de salida y un reloj que se
  pasa de fuera), para probarla sin red. Los Durable Objects solo la conectan.
- Mientras se espera, las conexiones usan la hibernación de Cloudflare, que no gasta tiempo. El reloj de 30
  pasos solo existe durante la pelea.
- No se guarda nada de la pelea. La sala se borra al terminar. Una invitación guarda el robot y el apodo de
  quien invita, para esperarlo si sale del juego, y se borra a los 10 minutos.
- Si alguien de la pareja no llega a la sala en 5 segundos, el otro vuelve al principio de la fila.

### Mensajes

- **Del juego:** entrar (versión, robot, pintura, apodo y, si regresa, su pase), lo que aprieta cuando
  cambia, rendirse y revancha. Nunca manda posiciones ni golpes.
- **Del servidor:** inicio (lugar, semilla, robots, apodos, tu lado y tu pase para volver), las órdenes de
  los dos en cada paso, pausa y resultado.
- Las reglas dan el mismo resultado con las mismas órdenes, así que bastan las órdenes, en letras como las
  de `encodeInputs`. Quien se reconecta recibe la semilla y todas las órdenes, y repite la pelea al instante.
- El servidor manda una huella del estado cada segundo. Si no coincide, el juego pide las órdenes y repite
  la pelea. El resultado siempre es el del servidor.
- Una dirección apretada y soltada entre dos pasos no se pierde: queda pendiente para el siguiente.

### El adelanto

El juego guarda la pelea confirmada. Para dibujar, copia `MatchState`, que son datos simples, y avanza los
pasos que faltan con tus órdenes y la última conocida del rival. Los peligros, la orilla, las caídas y los
sonidos de golpes salen solo de lo confirmado. No se copia `BoutState`: su azar es una función y no se
puede copiar.

El adelanto avanza con un reloj propio y parejo, corregido poco a poco, y cada orden dice en qué paso va
(el servidor la guarda para ese paso; si llega tarde, entra en el siguiente). La prueba del 2026-12-29 mostró
que, si el adelanto depende de cuándo llega cada mensaje, el robot da saltitos.

### Versiones

Si `RULES_VERSION` o la versión de los mensajes no coincide, dice «Hay una versión nueva del juego.
Recarga la página». En itch.io lo en línea dejará de servir cuando cambien las reglas, hasta subir ahí el
zip nuevo. `RULES_VERSION` no cambia con esta versión.

### Abuso y límites

- Limitador nuevo por dirección para abrir conexiones. Se cierra la conexión con más de 60 mensajes por
  segundo o con un mensaje demasiado largo.
- Los códigos de sala y los pases los sortea el servidor y no se pueden adivinar.
- El [plan gratis](https://developers.cloudflare.com/durable-objects/platform/pricing/) da 13,000 GB-s y
  100,000 peticiones al día. Cálculo: unas 500 peleas de 3 minutos; la prueba lo confirma.
- **Ese límite lo comparten los récords.** Si lo en línea lo agota, los récords tampoco se comprueban hasta
  el día siguiente. El juego ya reintenta mandar las jugadas que no entraron.

### Partes del juego

| Parte | Archivo |
|---|---|
| Reglas de los minijuegos | `src/rules/paintFloor.ts` y `src/rules/fallingFloor.ts`, sobre `createMatch` y `step`, sin cambiar `match.ts` |
| Mensajes que comparten juego y servidor | `src/net/protocol.ts` |
| Conexión, reconexión y adelanto | `src/net/online.ts` |
| Pantallas | `src/ui/onlinePanel.ts` |
| Fila y salas | `server/espera.ts`, `server/sala.ts`, `server/juego.ts`, `wrangler.jsonc` |

`Game.ts` ya pasa de 2,000 líneas: ahí solo va la conexión con estas partes.

## Textos, ayuda y privacidad

- Español e inglés, sin emojis; los iconos nuevos, en bloques.
- La ayuda y `docs/como-jugar.md` explican el modo y qué pasa si se corta.
- La privacidad dice que al jugar en línea se mandan apodo, robot y lo que se aprieta, que el rival ve el
  apodo y el robot, que la pelea no se guarda y que una invitación se borra a los 10 minutos.

## Cómo se comprueba

- **Minijuegos:** misma semilla y mismas órdenes, mismo resultado; en «El piso se cae» siempre hay a dónde ir.
- **Sala, sin red:** pelea completa, rendirse, perder y recuperar la conexión, irse los dos, revancha,
  empate a los 5 minutos, mensajes mal hechos, tercera persona y versión vieja.
- **Mismo resultado:** con retraso y mensajes agrupados, los dos juegos llegan al estado del servidor.
- **Navegador:** dos páginas pelean entre sí, también con conexión lenta.
- **A mano:** dos celulares reales con redes distintas, uno de ellos iPhone, y compartir por WhatsApp.
- Las pruebas que ya existen, incluida la huella de las reglas, siguen pasando.

## Queda a criterio de quien construye

Medidas y colores del panel, animación de «¡Rival encontrado!», formato exacto de los mensajes, cuántos
pasos se adelantan como máximo y el valor del limitador.
