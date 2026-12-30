# Mini Rumble — Arquitectura

Juego de robots de sumo para navegador. Estilo de bloques (voxel), cámara inclinada y robots que
ruedan de casilla en casilla. Nombres originales; los robots se inspiran en los mini-sumos reales de Marco.


> **Cómo leer este documento.** Lo marcado como *(provisional)* es un punto de partida que se
> ajusta al probar. Cambiarlo no rompe la arquitectura. Los números van en archivos de datos, no
> dentro del código.

Tecnología fijada por `CLAUDE.md`: **Three.js** (dibujo 3D), **TypeScript** (JavaScript con
revisión de errores) y **Vite** (arma y sirve el juego). Pruebas con **Vitest** (reglas) y
**Playwright** (navegador).

---

## 1. Decisiones y sus motivos

| # | Tema | Decisión | Por qué |
|---|---|---|---|
| 1 | Lo divertido | Mini-sumo con caos de arena: **se gana sacando al rival del ring**. Las medidas son nuestras, no las oficiales. | El movimiento por casillas es ideal para empujar y esquivar. Caerse da risa, no frustra. |
| 2 | Robots por arena | **1 contra 1** en la versión 1. El código no da por hecho que son dos, para llegar a 4 después. | Es lo mínimo que ya divierte y es fácil de equilibrar. Fiel al mini-sumo. |
| 3 | Partida | **Al mejor de 3 asaltos** de 45 s. En Arcade, el ring se encoge desde los 30 s *(provisional)*. | El ring que se encoge evita los empates sin contar puntos. Tres asaltos dan revancha. |
| 4 | Ataque | Rodar hacia el rival lo **empuja 1 casilla**. La **embestida cargada** (mantener y soltar) lo empuja 2 o 3 *(provisional)*. | Empujar es la esencia del sumo. La embestida obliga a decidir: ¿me quedo quieto cargando o no? |
| 5 | Defensa | **Solo esquivar.** Hay 2 controles: mover y embestir. | Es simple. Esquivar una embestida hace que el atacante se pase de largo. |
| 6 | Vida | **No hay vida** (sumo puro). Desde la 1.4, Arcade tiene **sobrecalentamiento**. | Una sola regla clara. El empuje se calcula en un solo lugar y ahí se multiplica por el "calor". |
| 7–8 | Modos | **Arcade** (perdona errores) y **Clásico** (parecido a una pelea real; antes se llamaba "Pro", nombre decidido por Marco el 2026-12-23). Solo cambian las reglas, guardadas en una tabla de ajustes. La física realista queda como idea lejana. | Dos formas de jugar casi sin costo extra. La física realista sería otro juego. |
| 9 | Robots | **3 robots fijos: Brick, Speedy y Titan**, inspirados en los 3 mini-sumos de Marco (similares, no idénticos; ver §2.9). Sus características se **calculan a partir de sus piezas**. El jugador no los modifica, salvo las **cuchillas laterales** en el garaje (1.1). | Variedad sin cientos de combinaciones. "Pesado, entonces lento" siempre es coherente. |
| 10 | Arenas | Ring clásico + 1 o 2 arenas con peligros (versión 1.1). Las arenas se describen como **mapas en archivos de datos**. En Clásico, lo "serio" usa el ring clásico. | Agregar arenas cuesta poco. Los peligros son reglas nuevas y van después. |
| 11 | Progreso | **Torneo de 5 rivales** que desbloquea apariencias (y arenas en la 1.1). Los robots están disponibles desde el inicio. | Da un objetivo al jugar solo. **Cambio en la 1.16 (Marco):** en línea cada quien usa el robot que armó; ninguna pieza es solo ventaja. |
| 12 | Quién juega | Contra la computadora + **2 jugadores en la misma computadora**. En celular, contra la computadora. **Desde la 1.16, también en línea,** en computadora y celular. | Una persona real como rival sin servidor. Todo funciona con "intenciones", así que el modo en línea es otra fuente de intenciones. |
| 13 | Controles | Computadora: J1 `WASD` + `F` y J2 flechas + `L` *(provisional)*. Celular: **cruceta virtual + botón de embestida**. La embestida sale hacia donde mira el robot. | En una pelea la precisión importa. Mover y embestir separados no se confunden. |
| 14 | Computadora | Cada rival del torneo tiene sus "perillas": reacción, agresividad y errores. En partida rápida eliges el rival. | Personalidad en vez de un "nivel 3". Una sola lógica con distintos números. |
| 15–16 | Navegación | **Mapa de islitas**: taller-isla con 5 estaciones (Torneo, Partida rápida, 2 jugadores, Garaje y Opciones) y torneo como cadena de islas con niebla. **La versión 1 usa menú plano.** | Rápido como un menú, con encanto. El mapa es trabajo extra y no debe frenar la pelea. |
| 17 | Estilo | **Juguete brillante con detalles de taller.** Las chispas y el humo también avisan (por ejemplo, de una carga). | Lo primero es que se vea claro dónde está la orilla y dónde está el rival, también en celular. |
| — | Cámara | Inclinada, fija y mostrando todo el ring. Se acerca un poco cuando el ring se encoge *(provisional)*. | Los dos jugadores tienen que ver todo siempre. |
| 18 | Sonido | **Efectos y música hechos con código** (Web Audio). La música: elegida así por Marco el 2026-12-23. | Sin archivos, sin licencias y sin costo. |
| 19 | Código | **Reglas separadas del dibujo.** Corren a pasos fijos, siempre dan el mismo resultado y reciben intenciones. | El servidor del modo en línea reutiliza las mismas reglas. Se prueban sin navegador. |
| 20 | Guardado | **localStorage** (en el navegador), con número de versión. Cuentas, quizá en la etapa en línea. | Son pocos datos y nada delicados. Sin contraseñas que proteger. |
| 21 | Publicación | **GitHub Pages con GitHub Actions.** Las pruebas son el portero: si fallan, no se publica. | Gratis y sin cuentas extra. Nunca sale una versión rota. |
| 22 | Versión 1 | Juego completo **sin lujos** (ver §6). | Publicar antes y escuchar a jugadores reales. |
| 23 | Pruebas | **Tres capas:** reglas (Vitest), robot probador (Playwright) y prueba a mano en celular. | Lo traen preparado las skills. Es barato gracias a la decisión 19. |
| A1 | Movimiento | Los robots **ruedan** a la casilla vecina (arrancan, avanzan y frenan). **Sin saltos.** | Un mini-sumo real rueda. Las reglas por casillas no cambian. |
| A2 | Pantalla de pelea | Abajo, **solo las barras de carga** de J1 y J2. Los controles se ven con un **botón con forma de control** en una esquina. | Pantalla limpia; los controles se consultan cuando hacen falta. |
| A3 | Colores | Cada robot conserva los **colores de su diseño**. Cada jugador se marca con un **aro de luz** bajo el robot y una etiqueta "J1"/"J2": **azul (J1)** y **amarillo (J2)** *(provisional)*. | Respeta los diseños y funciona aunque los dos elijan el mismo robot. El naranja ya lo usan los robots. |
| A4 | Salida | Cada robot aparece en una **casilla al azar de su mitad del ring**, y los dos **se miran** al empezar. | Cada asalto empieza distinto, sin perder la idea de lados opuestos. |
| A5 | Cuchillas laterales | Versión de cada robot **con cuchillas** que bajan solas al cargar la embestida y pegan en 3 casillas de ancho. **Si una cuchilla sale del ring, pierdes.** Llegan en la **1.1, con el garaje**. | Habilidad avanzada con riesgo propio. La 1.0 se queda con el mini-sumo base. |
| 24–25 | Nombres | Juego: **Mini Rumble** (se llamó RingBlock hasta la 1.4.1). Robots: **Brick** (pesado), **Speedy** (rápido) y **Titan** (pala de empuje). | Cortos y funcionan en inglés y en español. Cada nombre dice su ventaja. |

---

## 2. Reglas del juego

Todos los números son *(provisionales)* y viven en `src/data/`.

### 2.1 Ring y casillas
- **Ring clásico:** un círculo de casillas de 9 de diámetro, que se ve escalonado como en pixel art.
- **Ocupación:** cada robot ocupa 1 casilla y mira hacia la última dirección en que se movió.
- **Direcciones:** 4 (arriba, abajo, izquierda, derecha).
- **Inicio:** el ring se divide en dos mitades (izquierda y derecha). Cada robot aparece en una **casilla al azar de su mitad**, sin estar en la orilla blanca y con al menos 3 casillas de separación *(provisional)*. Al empezar, los dos **se miran**: cada uno apunta hacia el rival por el eje donde está más lejos. El azar usa una **semilla**, para que las pruebas se puedan repetir.

### 2.2 Tiempo
- **Pasos:** las reglas avanzan a **30 pasos por segundo**.
- **Duraciones:** todo se mide en pasos, no en segundos del reloj.

### 2.3 Rodar (moverse)
- Rodar a una casilla vecina tarda **unos pasos que dependen de la velocidad del robot**. Mientras rueda, no puede hacer otra cosa. Si mantienes la tecla, sigue rodando de corrido.
- **Casilla libre:** el robot llega a ella.
- **Casilla ocupada por el rival:** el rival es **empujado** en esa dirección (ver 2.5) y el que rueda se queda donde estaba.
- **Casilla fuera del ring (movimiento propio):**
  - **Arcade:** el robot se queda en la orilla **tambaleándose** unos 0.5 s. Si en ese momento lo tocan o vuelve a apretar hacia afuera, se cae. Si se mueve hacia adentro, se salva.
  - **Clásico:** se cae directo.

### 2.4 Embestida
- **Cargar:** mantener apretado el botón. Mientras carga, el robot **no se mueve**. Hay una carga mínima y una carga máxima.
- **Soltar:** el robot sale disparado **hacia donde mira**, hasta K casillas.
- **Si choca con el rival:** lo empuja de 2 a 3 casillas según la fuerza de la pala y lo cargado.
- **Si no choca con nadie:** recorre todo el tramo. Si en el camino sale del ring, **se cae directo, sin tambaleo**, en cualquier modo.

### 2.5 Empuje y caída
- **Cuánto empuja:** un empujón mueve al rival N casillas. N se calcula **en una sola función**, a partir de la fuerza del atacante, el peso del defensor y, en Arcade, el calor del defensor.
- **Caída por empujón:** si un empujón saca al robot del ring, se cae directo en cualquier modo.

### 2.6 Choques al mismo tiempo
- **Los dos saltan a la misma casilla:** rebotan y ninguno se mueve.
- **Los dos embisten de frente:** gana el de mayor fuerza × carga. Si hay empate, los dos retroceden 1 casilla.
- **Los dos se caen en el mismo paso:** el asalto se repite.

### 2.7 Asalto y partida
- **Asalto:** dura 45 s y lo gana quien deja al rival fuera del ring.
- **Partida:** gana quien gane 2 asaltos. Entre asaltos hay una pausa de 2.5 s para ver la caída y el marcador. Cada asalto nuevo vuelve a sortear la salida.
- **Arcade:** desde los 30 s, la orilla del ring parpadea 1 s y se cae, una capa cada 3 s. El robot que esté en una casilla que se cae, se cae con ella.
  Si a los 45 s nadie ha caído, el ring **sigue encogiéndose** ("¡Muerte súbita!") hasta que alguien cae. En Arcade el asalto nunca se repite por tiempo.
- **Clásico:** el ring no se encoge. Si se acaba el tiempo, el asalto se repite (ver dudas abiertas).

### 2.8 Tabla de modos

| Ajuste | Arcade | Clásico |
|---|---|---|
| Salto propio hacia afuera | Tambaleo de aviso | Caída directa |
| Inicio del asalto | Inmediato | Cuenta de 5 s |
| Ring que se encoge | Sí, desde los 30 s | No. Si se acaba el tiempo, se repite |
| Carga de la embestida | Rápida | Más lenta |
| Pasarse de largo al fallar la embestida | Normal | Más lejos |

### 2.9 Robots (las características se calculan a partir de las piezas)

| Robot | Inspirado en | Chasis | Motores | Pala | Resultado |
|---|---|---|---|---|---|
| **Brick** | Diseño 3: caja negra maciza con franjas rojas, frente con engranes, cuña baja de dos puntas | Pesado | Normales | Normal | Lento y difícil de empujar |
| **Speedy** | Diseño 1 "Qro": chasis negro tipo jaula, orilla naranja, ventanas moradas, ruedas grandes atrás | Ligero | Potentes | Normal | Rueda más seguido, pero sale volando fácil |
| **Titan** | Diseño 2: cuerpo gris con frente naranja en ángulo, placa electrónica arriba, cuña ancha | Normal | Normales | Grande | Su embestida empuja más lejos, pero carga más lento |

Los modelos se hacen **con bloques y con código**, a partir de capturas de los ensambles de
SolidWorks de Marco: misma silueta y rasgos, simplificados al estilo de bloques. No se importa el CAD.

Cada pieza aporta números: peso, velocidad, fuerza, tiempo de carga y alcance. Las características
del robot **se calculan** sumando esos números. Cada pieza tiene también su modelo de bloques,
hecho con código.

**Robots por piezas** (acordado con Marco, 2026-12-23). Cada robot se arma con cinco piezas, y a
futuro se podrán intercambiar entre los tres. Todas se montan en los mismos puntos:

| Pieza | Qué decide | Titan en el CAD de Marco |
|---|---|---|
| Cuerpo (carcasa, tapa y base) | Peso | Carcaza, Base, Tapa |
| Motores | Velocidad | CoreMotor y su base |
| Ruedas | Todavía nada (a futuro, p. ej. agarre) | Llanta |
| **Cuchilla central** (antes "pala") | Empuje y tiempo de carga | Cuchilla AISI1015 |
| Cuchillas laterales (opcionales) | Golpe de 3 casillas, carga más lenta | Cuchillas laterales, eslabones y servos |

Los modelos buscan parecerse lo más posible a los originales, en bloques. Las cuchillas laterales
tienen la misma forma que la central: **verticales, como dos torres**, y **bajan a horizontal** al
cargar. Titan no lleva el logo del felino. Orden: primero Speedy como muestra; con su visto bueno,
Titan y Brick.

### 2.9.1 Cuchillas laterales (versión 1.1)
- **Qué son:** pieza opcional de los 3 robots, que se instala o quita en el garaje. El robot base no la trae.
- **Cómo funcionan:** al **cargar la embestida** las cuchillas bajan solas. Con ellas abajo, el robot ocupa **3 casillas de ancho** (su casilla y una a cada lado) y la embestida empuja en esas 3 columnas. Al terminar la embestida, suben.
- **Costo:** con cuchillas, la embestida **carga más lento** *(provisional)*.
- **Riesgo:** si una casilla de las cuchillas queda **fuera del ring** mientras están abajo, el robot **pierde**, aunque el cuerpo siga adentro. Aplica en Arcade y Clásico, sin tambaleo.
- **Aviso visual:** la cuchilla se pone roja cuando está a una casilla de salirse.

### 2.9.2 Ambientes y peligros (versión 1.1)
- **Qué es un ambiente:** un paisaje más, opcionalmente, un peligro. Se describe como datos en `src/data/environments.ts`; cada rival del torneo dice en qué ambiente pelea.
- **Solo en Arcade:** la tabla de modos tiene `hazards` (Arcade sí, Clásico no). En Clásico solo cambia el paisaje.
- **Siempre avisan:** cada peligro muestra un aviso (sombra o brillo) antes de pegar. La mitad de las veces apunta cerca de un robot. Usa el azar con semilla del asalto.
- **Cosas que caen** (bosque de bambú): desde los 4 s, cada 4 s, sombra en una fila de 3 casillas durante 1.5 s; luego el tallo cae y el robot que siga ahí queda **aturdido** 1 s (no se mueve ni carga; lo pueden empujar). Si estaba tambaleándose, se cae.
- **Casillas que desaparecen** (volcán): desde los 5 s, cada 5 s, 3 casillas de adentro (nunca la orilla) brillan 1.5 s y se vuelven lava 4 s; el que esté encima se cae. Rodar hacia la lava tambalea en Arcade, como en la orilla. El ring que se encoge trata la lava como casilla (no la confunde con la orilla); si la orilla llega a una casilla de lava, esa ya no vuelve.
- **Empujón** (azotea, viento): desde los 4 s, cada 5 s, flechas por el ring y la orilla de ese lado marcada durante 1.7 s; la ráfaga mueve una casilla a cada robot en pie (si sale del ring, se cae). El que embiste no se mueve; al que se tambalea solo lo tira si sopla hacia donde se asoma.
- **Resbalar** (monte nevado, hielo): desde los 3 s, cada 5 s, una mancha de 3×2 casillas muestra escarcha 1.5 s y se congela 6 s. Quien llega rodando o empujado al hielo se sigue de largo hasta salir de él; resbalar fuera del ring tira sin tambaleo.
- **La computadora** ve las casillas avisadas, la orilla marcada por el viento y el hielo (`match.danger`) y se quita según su cuidado de la orilla.
- **En 1 y 2 jugadores** el lugar sale al azar entre los desbloqueados: el mar siempre, más el de cada rival vencido.
- Todos los números son *(provisionales)*.

### 2.10 Rivales de la computadora
- **Cómo son:** 5 rivales (en Japón, animales de allá: Koi (pez), Tanuki (mapache), Kitsune (zorro), Saru (mono de las nieves) y Ryu (dragón, jefe); antes se llamaban Rivet, Gasket, Skid, Jolt y Boulder). Cada uno maneja uno de los 3 robots con colores propios.
- **Perillas de cada rival:** retraso de reacción, agresividad (cuánto embiste) y probabilidad de error.
- **Cómo piensa:** la computadora usa las mismas reglas para "imaginar" la siguiente jugada y luego entrega **intenciones**, igual que un jugador.

---

## 3. Partes del código y cómo se conectan

```
  Teclado ─┐
  Táctil  ─┼──► INTENCIONES ──► REGLAS (paso fijo, sin 3D) ──► ESTADO ──► DIBUJO (Three.js)
  Computadora ┘   "mover ←"        rules/                        │          render/
  (futuro) Red ┘  "cargar/soltar"                                ├──► SONIDO   audio/
                                                                 └──► PANTALLA ui/ (HUD, menús)
                  game/ = el director: corre el ciclo, conecta todo y cambia de pantalla
                  save/ = guarda progreso y opciones (localStorage)
                  data/ = robots, piezas, arenas, rivales y modos (solo números y mapas)
```

| Parte | Qué hace | Regla de oro |
|---|---|---|
| `rules/` | Casillas, saltos, empujes, embestidas, caídas, asaltos y partida. Recibe estado + intenciones y entrega el estado nuevo y una lista de **eventos** (por ejemplo "empujón", "caída" o "fin de asalto"). | **No importa Three.js, ni la página, ni el reloj, ni el azar sin semilla.** Así corre igual en el navegador, en las pruebas y en el servidor. |
| `input/` | Convierte teclado o cruceta en intenciones por jugador. | No toca el estado. |
| `ai/` | Rivales de la computadora: lee el estado y entrega intenciones. | Usa `rules/` para simular. Nunca hace trampa leyendo intenciones del rival. |
| `render/` | Escena, modelos de bloques, arena, cámara, rodar, chispas y humo. **Suaviza** el movimiento entre pasos. | Solo **lee** el estado y los eventos. Nunca decide nada. |
| `audio/` | Efectos con Web Audio a partir de los eventos. | Solo reacciona a eventos. |
| `ui/` | Menú plano, elegir robot, HUD (asaltos, reloj, carga), resultado, opciones y cruceta táctil. | No contiene reglas del juego. |
| `save/` | Lee y escribe el progreso con número de versión. Convierte guardados viejos. | Si el guardado está dañado, empieza limpio sin romper el juego. |
| `data/` | Piezas, robots, arenas (mapas), rivales y la tabla de modos. | Solo datos. Cambiarlos no requiere tocar código. |
| `game/` | Ciclo principal: junta intenciones, avanza las reglas a 30 pasos/s y avisa a dibujo, sonido y pantalla. | Es el único que conoce a todos. |

**El modo en línea (futuro):** el servidor (Colyseus) corre **el mismo `rules/`** y es el que
decide. El navegador solo envía intenciones y dibuja lo que el servidor le dice. Por eso la
regla de oro de `rules/` no se rompe nunca.

---

## 4. Carpetas

```
RingBlock/
├─ .claude/skills/          ← skills del zip (sin cambios)
├─ .github/workflows/
│  └─ publicar.yml          ← pruebas + armado + publicación en GitHub Pages
├─ CLAUDE.md
├─ ARQUITECTURA.md
├─ index.html
├─ package.json  tsconfig.json  vite.config.ts  playwright.config.ts
├─ src/
│  ├─ main.ts
│  ├─ game/                 ← director y ciclo de paso fijo
│  ├─ rules/                ← reglas puras (sin 3D)
│  ├─ input/                ← teclado y táctil → intenciones
│  ├─ ai/                   ← rivales de la computadora
│  ├─ render/               ← Three.js: escena, robots, arena, efectos, cámara
│  │  └─ models/            ← modelos de bloques hechos con código, por pieza
│  ├─ audio/                ← efectos con Web Audio
│  ├─ ui/                   ← menús, HUD y cruceta
│  ├─ save/                 ← localStorage con versión
│  ├─ metrics/              ← datos de uso (GameAnalytics)
│  └─ data/                 ← piezas, robots, arenas, rivales y modos
├─ tests/
│  ├─ rules/                ← pruebas de reglas (Vitest)
│  └─ e2e/                  ← robot probador (Playwright)
└─ server/                  ← (futuro) servidor en línea con Colyseus
```

---

## 5. Pruebas

1. **Reglas (Vitest):** se corren en cada cambio. Por ejemplo: "el empujón en la orilla tira al
   rival", "Arcade tambalea y Clásico cae", "el ring se encoge a los 30 s", "Brick se mueve menos que
   Speedy", "si los dos se caen, el asalto se repite".
2. **Robot probador (Playwright):** abre el juego, juega una partida apretando teclas, revisa que
   no haya errores en la consola ni pantalla negra y guarda capturas.
3. **A mano:** al final de cada etapa, una lista corta de qué revisar, incluida la prueba en
   celular cuando aplique.

GitHub Actions corre las capas 1 y 2 antes de publicar.

---

## 6. Qué entra y qué queda fuera

**Versión 1.0 (se publica):**
- **Pelea:** ring clásico y los 3 robots.
- **Modos de reglas:** Arcade y Clásico.
- **Quién juega:** partida rápida contra la computadora y 2 jugadores en la misma computadora.
- **Torneo:** 5 rivales, en menú plano, que desbloquean colores.
- **Guardado:** en el navegador.
- **Sonido:** efectos hechos con código.
- **Dispositivos:** computadora y celular.

**Versión 1.1:**
- Mapa de islitas (taller y torneo).
- 1 o 2 arenas con peligros como desbloqueo del torneo.
- Garaje: apariencias e **instalar o quitar las cuchillas laterales** (§2.9.1).
- Música (con permiso de licencia).

**Más adelante:**
- Modo en línea (Colyseus), con posibles cuentas.
- Sobrecalentamiento.
- Hasta 4 robots por arena.
- Controles de deslizar el dedo.
- Exportar el progreso.

**Fuera (sin plan):**
- Física realista.
- Armar tu propio robot (las cuchillas son la única pieza intercambiable).
- Barra de vida clásica.
- Botón de defensa o anclarse.
- 2 jugadores en un mismo celular.

---

## 7. Dudas abiertas

1. **Repositorio público o privado:** no se decidió. GitHub Pages gratis necesita repositorio público *(provisional: público)*.
2. **Nombres:** "Mini Rumble" ya se revisó (1.5). Falta revisar que "Speedy" no choque con marcas o juegos existentes antes de publicar.
3. **Empates en Clásico:** si el asalto se repite varias veces por tiempo, ¿cuándo se declara empate?
4. **Números de juego:** tamaño del ring, tiempos, empujes y cargas. Se ajustan jugando.
5. ~~**Nombres de modos y rivales**~~ **Resuelta:** modos "Arcade" y "Clásico"; rivales de Japón con nombres de animales japoneses (Koi, Tanuki, Kitsune, Saru y Ryu). "Supervivencia" queda guardado para un posible modo extra (aguantar contra muchos rivales seguidos).
6. **Servidor en línea:** en qué servicio alojarlo y si es de pago. Se decide en su etapa.
7. **Música:** de dónde sale y con qué licencia.
8. **Cámara:** cuánto se acerca cuando el ring se encoge.
9. **Teclas:** confirmar `F` y `L` con pruebas reales en teclado.
10. **Colores de jugador:** confirmar azul (J1) y amarillo (J2).
11. **Salida al azar:** confirmar las condiciones (fuera de la orilla, separación mínima de 3 casillas).
12. **Ruedas del diseño 3:** el ensamble no las trae. Se agregan en el modelo del juego, al estilo de los otros dos.

---

## 8. Plan por etapas

Cada etapa termina en algo **jugable o comprobable**. Las skills están en `.claude/skills/`.

### Versión 1.0

**Etapa 1 — "Primer empujón"**
- **Skills:** `threejs-game-director` (coordina) y `threejs-gameplay-systems`.
- **Qué incluye:**
  - Proyecto con Vite + TypeScript + Three.js.
  - `rules/` con ring clásico, saltos, empuje, embestida, tambaleo de Arcade y caída.
  - Ciclo de paso fijo e intenciones desde el teclado para 2 jugadores locales.
  - Ring y robots dibujados con bloques simples (cubos de colores).
  - Un solo asalto que termina cuando alguien cae, con "R" para reiniciar.
- **Se comprueba con:** pruebas de reglas en Vitest pasando, y dos personas se empujan en el
  mismo teclado hasta que una cae.

**Etapa 2 — "Partida completa"**
- **Skills:** `threejs-gameplay-systems` y `threejs-game-ui-designer`.
- **Qué incluye:**
  - Mejor de 3, reloj de 45 s y ring que se encoge.
  - Tabla de modos Arcade y Clásico, con la cuenta de 5 s.
  - HUD (asaltos, reloj, carga) y pantalla de resultado con revancha.
  - Menú plano mínimo.
- **Se comprueba con:** una partida completa en los dos modos, pruebas de reglas de asaltos y
  modos, y el primer robot probador en Playwright.

**Etapa 3 — "Brick, Speedy y Titan"**
- **Skills:** `threejs-aaa-graphics-builder` y `threejs-gameplay-systems`.
- **Qué incluye:**
  - Piezas y robots en `data/`, con las características calculadas a partir de ellas.
  - Modelos de bloques con código y estilo juguete + taller.
  - Chispas, humo, animación de rodar y cámara.
  - Pantalla para elegir robot.
  - Efectos de sonido con código.
- **Se comprueba con:** las diferencias entre los robots se sienten al jugar, y las pruebas
  confirman que "Brick se mueve menos" y que "Titan empuja más lejos".

**Etapa 4 — "Rival de la computadora"**
- **Skill:** `threejs-gameplay-systems`.
- **Qué incluye:** `ai/` con sus perillas y la partida rápida contra la computadora.
- **Se comprueba con:** se le puede ganar y perder. El robot probador corre partidas de la
  computadora contra sí misma sin errores.

**Etapa 5 — "Celular"**
- **Skills:** `threejs-game-ui-designer` y `threejs-debug-profiler`.
- **Qué incluye:** cruceta y botón táctiles, pantalla que se adapta y revisión de rendimiento.
- **Se comprueba con:** una partida completa en un celular real, y Playwright en vista de
  celular.

**Etapa 6 — "Torneo y guardado"**
- **Skills:** `threejs-gameplay-systems` y `threejs-game-ui-designer`.
- **Qué incluye:** 5 rivales en escalera, colores desbloqueables y guardado con versión.
- **Se comprueba con:** el progreso sobrevive al recargar la página, y hay pruebas de guardado
  (incluido un guardado dañado).

**Etapa 7 — "Publicar 1.0"**
- **Skills:** `threejs-qa-release` y `webapp-testing`.
- **Qué incluye:** revisión final, GitHub Actions y GitHub Pages.
- **Se comprueba con:** el juego abre desde el enlace público en computadora y en celular, y
  las pruebas bloquean una publicación rota.

### Versión 1.1

**Etapa 8 — "Islitas"**
- **Skills:** `threejs-game-ui-designer` y `threejs-aaa-graphics-builder`.
- **Qué incluye:** taller-isla con 5 estaciones y torneo como cadena de islas con niebla.
- **Se comprueba con:** se llega a cualquier estación en 1 o 2 toques.

**Etapa 9 — "Japón I: bambú y volcán"**
- **Skills:** `threejs-gameplay-systems` (peligros) y `threejs-aaa-graphics-builder` (escenarios).
- **Qué incluye:** sistema de ambientes (paisaje + peligro, como datos), peligros "cosas que caen" y "casillas que desaparecen" (solo en Arcade; en Clásico solo paisaje), Tanuki en el bosque de bambú y Ryu en el volcán.
- **Se comprueba con:** pruebas de reglas de cada peligro, peleas en los dos lugares y en Clásico sin peligro.

**Etapa 10 — "Japón II: azotea y monte nevado"**
- **Skills:** `threejs-gameplay-systems` y `threejs-aaa-graphics-builder`.
- **Qué incluye:** peligros "empujón" y "resbalar", Kitsune en la azotea de la torre roja con cerezos y Saru en el monte nevado; ambiente al azar en 1 y 2 jugadores entre los desbloqueados.
- **Se comprueba con:** la fase de Japón completa, un rival en cada lugar.

**Etapa 11 — "México I: trajinera, mercado y desierto"**
- **Skills:** `threejs-gameplay-systems`, `threejs-game-ui-designer` y `threejs-aaa-graphics-builder`.
- **Qué incluye:** torneo por fases (México se abre al vencer a Ryu; elegir fase en las islitas), los tres lugares y Axolotl, Colibrí y Coyote con sus pinturas. El guardado convierte el progreso viejo.
- **Se comprueba con:** pasar de Japón a México; un guardado de la 1.0 sigue funcionando.

**Etapa 12 — "México II: azotea con lluvia y pirámide"**
- **Skills:** `threejs-gameplay-systems` y `threejs-aaa-graphics-builder`.
- **Qué incluye:** los dos últimos lugares y Quetzal y Jaguar (jefe).
- **Se comprueba con:** la fase de México completa.

**Etapa 13 — "Garaje, cuchillas y música"**
- **Skills:** `threejs-game-ui-designer`, `threejs-gameplay-systems` (regla de las cuchillas) y `threejs-aaa-graphics-builder` (modelos con cuchillas).
- **Qué incluye:** garaje de apariencias, instalar o quitar las cuchillas laterales (con sus pruebas de reglas) y música, con permiso de licencia.
- **Se comprueba con:** las apariencias se guardan y la música suena sin cortes.

**Etapa 14 — "Publicar 1.1"**
- **Skills:** `threejs-qa-release` y `webapp-testing`.
- **Qué incluye:** revisión final, pull request de `version-1.1` a `main`, etiqueta `v1.1.0` y su Release.
- **Se comprueba con:** el juego publicado con los dos países, en computadora y celular.

### Más adelante

**Etapa 15 — "En línea"**
- **Skills:** `colyseus-multiplayer` y `webapp-testing`.
- **Qué incluye:** `server/` que corre `rules/` y decide, salas para 2 jugadores y reconexión.
- **Se comprueba con:** dos navegadores pelean en línea, y una prueba que simula conexión lenta.

**Etapa 16 — "Sobrecalentamiento y hasta 4 robots"** (hecha antes que la 15, en la 1.4)
- **Skill:** `threejs-gameplay-systems`.
- **Qué incluye:** el sobrecalentamiento y el Battle Royale de 3 o 4 robots contra la computadora. Diseño en `docs/superpowers/specs/2026-12-23-battle-royale-y-calor-design.md`. Para la etapa 15: las reglas reciben una intención por robot, así que un jugador en red solo cambia de dónde llega.
- **Se comprueba con:** pruebas de reglas y una partida de 4.

---

## 9. Registro de cambios

**Ajustes tras probar la etapa 1** (decididos por Marco):
- **Movimiento:** se cambió de saltos a **rodar** (A1).
- **Pantalla de pelea:** abajo solo las barras de carga, y un botón con forma de control para ver los controles (A2).
- **Diseño de los robots:** se basan en los 3 mini-sumos de Marco. Brick = diseño 3, Speedy = diseño 1 "Qro", Titan = diseño 2 (§2.9).
- **Colores:** originales de cada diseño, con un aro de luz por jugador (A3).
- **Salida:** al azar en la mitad de cada robot, mirándose (A4).
- **Cuchillas laterales:** habilidad automática con la embestida, que hace perder si una cuchilla sale del ring. Llegan en la 1.1, con el garaje (A5).

**Etapa 1 revisada** (2026-12-22), aplicada y probada:
- El juego se movió a `KOBI/RingBlock/`.
- Los robots ruedan, aparecen al azar mirándose y llevan el aro azul o amarillo.
- Hay un modelo base inspirado en el "Qro" para los dos jugadores.
- La pantalla tiene las barras de carga y el botón de controles.
- Brick y Titan con sus diseños llegan en la etapa 3.
- **Aprobada por Marco** (visto bueno) el 2026-12-22. Lo siguiente es la etapa 2.

**Etapa 2 "Partida completa"** (2026-12-22), lista para revisión:
- Mejor de 3 asaltos con reloj de 45 s.
- Arcade: inicio inmediato y orilla que parpadea y cae desde los 30 s.
- Pro: cuenta de 5 s, sin encogerse y el asalto se repite si se acaba el tiempo.
- Menú para elegir modo, marcador de asaltos, avisos y pantalla final con Revancha y Menú.
- **Aprobada por Marco** (visto bueno) el 2026-12-22. Lo siguiente es la etapa 3.

**Ajustes antes de la etapa 3** (2026-12-22, pedidos por Marco):
- **Pausa:** botón junto al de controles, o `Esc` / `P`. Opciones: Continuar, Reiniciar partida, Configuración y Salir al menú.
- **Configuración** (desde el menú o la pausa), guardada en `save/settings.ts` (localStorage, versión 1):
  - Volumen general, efectos y música. Se guardan ya; se escuchan cuando haya sonidos (etapa 3) y música (después).
  - Calidad gráfica alta, media o baja: resolución y sombras.
  - Reducir movimiento: mar quieto y menos parpadeo.
  - Mostrar cuadros por segundo y pantalla completa.
  - No hay "sensibilidad": el juego se mueve por casillas con teclas, así que no aplica. Se revisará con los controles táctiles (etapa 5).
- **Escenario del ring clásico:** mar de bloques al estilo de los grabados japoneses antiguos.
  - Olas añil en franjas con cresta de espuma blanca fría (la orilla del ring es crema, para no confundirlas).
  - Lejanía y franjas de neblina color papel (kasumi), rocas con musgo y un torii rojo detrás del ring.
  - Es la estética de esta arena. Las arenas con peligro de la versión 1.1 tendrán la suya.
- **Aprobados por Marco** (visto bueno) el 2026-12-22.

**Etapa 3 "Brick, Speedy y Titan"** (2026-12-22), lista para revisión:
- **Piezas** en `data/robots.ts`: chasis ligero 0.75 / normal 1 / pesado 1.5, motor normal 1 / potente 1.6, pala normal / grande (fuerza 1.4, carga 12–34 pasos).
  - Brick = chasis pesado; Speedy = chasis ligero + motores potentes; Titan = pala grande.
  - Fórmulas (`rules/stats.ts`): rodar = 5 × peso ÷ motor (entre 3 y 9 pasos); fuerza = pala × (0.5 + 0.5 × peso).
  - Las pruebas confirman: Brick rueda más lento, Speedy sale volando fácil y Titan empuja más lejos y carga más lento.
- **Modelos de bloques** en `render/models/`: Brick (diseño 3, negro con franjas rojas, engranes y cuña de dos puntas, con ruedas agregadas), Speedy (diseño 1 "Qro") y Titan (diseño 2, gris con frente naranja, placa verde y la cuña más ancha). Sin cuchillas. El emblema de Titan es un cuadro dorado genérico.
- **Elegir robot:** después de Jugar. J1 cambia con A/D y confirma con F; J2 con ←/→ y L; Enter empieza ya; Esc vuelve. Cada robot gira grande sobre el ring con barras de velocidad, peso, empuje y carga.
- **Efectos de bloques:** chispas al empujar o chocar, humo al cargar y chapuzón al caer al agua.
- **Sonidos hechos con código** (Web Audio): rodar, choque, empujón, zumbido de carga, embestida, tambaleo, caída, chapuzón, orilla que se cae, alarma, cuenta de Pro y fanfarrias. Usan el volumen de la configuración.

**Ajuste de modelos** (2026-12-22, pedido por Marco): los modelos de la etapa 3 se guardan como **versión A** y se agregan las versiones **B** y **C** de cada robot para comparar.
- B y C usan formas en rampa (perfiles inclinados y troncos de pirámide) en lugar de cajas.
- La cuña mide exactamente el ancho de las paredes.
- Brick es más chico y bajo. Titan es mayormente blanco y su placa electrónica también.
- Para compararlas: `galeria.html` (solo en desarrollo). Para probar una en el juego: `?modelos=b` o `?modelos=c` en la dirección. El juego sigue usando la A hasta que Marco elija.
- **Marco eligió la versión B para los tres robots** (2026-12-22). A y C se conservan; se ven con `?modelos=a` o `?modelos=c`.
- **Etapa 3 aprobada por Marco** (visto bueno) el 2026-12-22. Lo siguiente es la etapa 4.

**Etapa 4 — "Rival de la computadora"** (2026-12-22, lista para revisión)
- `src/ai/brain.ts`: la computadora solo lee el estado y devuelve una intención, como el teclado. Sin 3D, sin reloj y con azar de semilla (podrá correr en el servidor).
- Perillas (`src/data/ai.ts`): reacción, agresividad, errores, cuidado de la orilla, esquivar y cuánto llena la carga. Tres niveles provisionales: Fácil, Normal y Difícil. Los 5 rivales del torneo (etapa 6) serán combinaciones de estas perillas.
- Comportamiento: se acerca por el lado del centro para empujar hacia afuera, embiste cuando el rival está en línea y la embestida no lo tira, esquiva embestidas, sale de la línea cuando lo acorralan contra la orilla y regresa si se tambalea. Si pasan 8 s sin contacto se impacienta y ataca más.
- Menú: "Rival" (Computadora / 2 jugadores) y el nivel. Contra la computadora, el jugador elige su robot y el de ella; F empieza. Sirven WASD + F y flechas + L. En pantalla se llama "Computadora" y su etiqueta es "CPU".
- Pruebas: 6 nuevas (misma semilla = misma partida, todas las partidas computadora contra computadora terminan en Arcade y Pro con todos los robots, le gana a un robot quieto, Difícil le gana a Fácil al menos 70 %, Difícil casi nunca se cae solo, y `ai/` es pura).

**Ajustes a la etapa 4** (2026-12-22, pedidos por Marco)
- **Ring que se encoge:** cada casilla tiene su propia columna de piedra hasta el agua. Al caerse, cae con su columna y por el hueco se ve el mar (antes quedaba un bloque gris debajo).
- **Menú en dos pasos:** el inicio solo tiene Arcade, Pro y Configuración. Al elegir modo aparece el paso "rival": Fácil, Normal o Difícil contra la computadora, o 2 jugadores. `Esc` o ◀ regresa un paso; desde la pantalla de robots, `Esc` vuelve al paso del rival. El menú recuerda y resalta la última elección.
- **En el taller (versión 1.1):** cada paso del menú se convierte en estaciones de la isla (ver la respuesta a Marco en la conversación): la estación "Arcade" y la "Pro" llevan a un muelle con los rivales; Configuración y Garaje son estaciones aparte.
- **Etapa 4 aprobada por Marco** (visto bueno, con sus ajustes) el 2026-12-22. Lo siguiente es la etapa 5.

**Etapa 5 — "Celular"** (2026-12-22, lista para revisión)
- `src/input/touch.ts`: cruceta a la izquierda (un dedo, se puede deslizar entre direcciones) y botón "Embestir" a la derecha (mantener para cargar; se llena con la carga y se pinta fuerte cuando ya se puede soltar). Aprietan las mismas teclas virtuales del jugador 1, así que las reglas reciben las mismas intenciones. Sueltan todo si se levanta el dedo, se cancela el toque, se cambia de app o se pausa. Vibración cortita si el celular la tiene.
- Se activan en pantallas táctiles (o con `?tactil=1` para probar en computadora). En celular se oculta "2 jugadores" (decisión 12), los atajos de teclado y el botón de controles; las barras suben arriba para dejar abajo los controles.
- Pantalla: el ring llena casi todo el ancho con el celular parado; la niebla se aleja junto con la cámara; los avisos largos se parten en dos líneas; con el celular acostado las tarjetas de robot son más angostas.
- Rendimiento: las columnas de piedra se dibujan como 2 grupos de instancias: de 287 a 151 dibujos por cuadro.
- Para probar en un celular real: `npm run celular` y abrir `http://<IP de la computadora>:4188` en el celular, en la misma red wifi.

**Ajustes a la etapa 5** (2026-12-22, tras probar Marco en su celular)
- **Celular acostado:** es la forma de jugar en celular. Al elegir modo se pide pantalla completa y se fija la orientación horizontal (donde el navegador lo permite; iPhone no). Si el celular está en vertical aparece "Gira tu celular" y, si había pelea, se pausa. En horizontal el marcador es compacto, las barras van arriba en las esquinas y la cámara deja ver la orilla de abajo entre la cruceta y el botón.
- **La pantalla ya no cambia de tamaño al tocar:** se bloquea el zoom (doble toque y pellizco) y el juego ocupa exactamente la parte visible de la pantalla, en lugar del alto "máximo" que cambia cuando aparece o se esconde la barra del navegador.
- El robot probador de celular corre en horizontal (iPhone 13 acostado).
- **iPhone (Safari):** una página no puede ocultar la barra de Safari ni pedir pantalla completa. Por eso RingBlock se puede instalar como app: `public/manifest.webmanifest` (pantalla completa, horizontal) y un ícono hecho con código (`public/icons/`). En Safari se agrega con Compartir → Agregar a inicio; el menú muestra ese consejo solo en iPhone y solo si no está instalado.
- **Pantallas bajitas** (celular acostado, sobre todo con la barra de Safari): menú con Arcade y Pro lado a lado y sin textos extra, pausa en dos columnas, aviso de asalto más chico y cámara un poco más lejos para que el marcador no tape el ring. "2 jugadores" ahora sí se oculta en celular (una regla de estilo más fuerte lo mostraba).
- **Etapa 5 aprobada por Marco** (visto bueno, probada en su iPhone 16) el 2026-12-22. Lo siguiente es la etapa 6.

**Etapa 6 — "Torneo y guardado"** (2026-12-22, lista para revisión)
- **Torneo** (`src/data/tournament.ts`): 5 rivales en escalera, cada uno con su robot, su pintura y sus perillas de la computadora. Provisionales: Rivet (Speedy, novato), Gasket (Brick, tímido), Skid (Speedy, kamikaze), Jolt (Titan, cargas largas) y Boulder (Brick, el campeón). Se entra desde el paso del rival (Arcade o Pro, misma escalera). Los rivales vencidos se pueden repetir; los siguientes se ven bloqueados ("???").
- **Pinturas** (`src/data/paints.ts`): Original + una por rival (Cobalto, Jade, Ceniza, Grana, Oro). Al vencer a un rival por primera vez te quedas con su pintura. Solo cambian el color principal y el de detalle de los modelos (`src/render/paint.ts`); los números del robot no cambian. Se eligen en la pantalla de elegir robot (W/S, ↑/↓ o tocando la muestra); la del jugador 1 se guarda por robot.
- **Guardado** (`src/save/progress.ts`): `ringblock.progress` en localStorage con versión 1: rivales vencidos y pintura de cada robot. Un guardado dañado, trucado o bloqueado no rompe el juego (pruebas en `tests/rules/progress.test.ts`).
- **Resultado:** "¡Gana Rivet!", premio de pintura, y botones "Siguiente rival" / "Revancha" y "Torneo".
- **Pruebas:** 67 de reglas (12 nuevas: torneo, guardado, cada rival termina sus partidas y Boulder le gana a Rivet). Robot probador: prueba nueva del torneo (sin poder correr aquí).
- **Ajuste del menú (2026-12-22, pedido de Marco):** después de Arcade o Pro, el paso "cómo jugar" tiene tres opciones: **Torneo**, **1 jugador** y **2 jugadores** (en celular solo las dos primeras). "1 jugador" abre un paso aparte con la dificultad (Fácil, Normal, Difícil). `Esc` o ◀ regresan un paso.
- **Etapa 6 aprobada por Marco** (visto bueno, con el ajuste del menú) el 2026-12-22. Lo siguiente es la etapa 7.

**Etapa 7 — "Publicar 1.0"** (2026-12-22)
- Repositorio **público** (decisión de Marco), para usar GitHub Pages gratis.
- `vite.config.ts` usa rutas relativas (`base: './'`), así funciona en `usuario.github.io/repositorio/`.
- Los atajos de prueba solo existen al programar o con `?pruebas=1`; la versión publicada no los trae. Probado con la compilación final: abre sin errores, con manifiesto e íconos.
- `.github/workflows/publicar.yml`: en cada cambio a `main` corre pruebas + tipos + compilación y, si pasan, publica en GitHub Pages. Si algo falla, no se publica.
- Nombres: existe un juego de rompecabezas llamado "RingBlocks" (Playgama, otro género); no se encontró una marca registrada "Ring Block". "Speedy" es una palabra común. Decisión pendiente de Marco.
- Repositorio: https://github.com/marcoguereca/RingBlock-Game · Juego: https://marcoguereca.github.io/RingBlock-Game/ (GitHub Pages con fuente "GitHub Actions", activado por Marco).
- **Etapa 7 aprobada por Marco** (visto bueno) el 2026-12-23. **Versión 1.0 publicada.** Lo siguiente es la versión 1.1, etapa 8 (Islitas).
- **Etapa 8 "Islitas" construida** (2026-12-23, rama `version-1.1`):
  - **Taller-isla** (`render/islandView.ts`, `ui/islandScreen.ts`): islita de 9×9 con camino, árbol y 5 estaciones: Torneo (copa), 1 jugador (ring de práctica), 2 jugadores (postes azul y amarillo), Garaje (cobertizo) y Configuración (engrane). Cada una con letrero; la elegida brilla.
  - **Moverse:** las flechas llevan a la estación que queda hacia ese lado (el robot rueda por el camino). Clic o toque: el robot va a la estación más cercana al dedo y entra al llegar. Enter entra.
  - **Arcade/Pro** pasó a un interruptor arriba del taller (tecla `M`). La dificultad de 1 jugador se abre encima del taller.
  - **Garaje:** la estación existe y avisa "Próximamente" (llega en la etapa 13). En celular, 2 jugadores se ve apagada y avisa que es para computadora.
  - **Torneo en islitas** (`render/tourView.ts`): cadena en zigzag; vencidos con ✓ y banderín, el siguiente brilla y los bloqueados en niebla. Tarjeta abajo con ◀ ▶, premio y ¡Pelear!; Esc vuelve al taller. La cámara se aleja para que quepan las 5.
  - El mar ya no tiene hueco bajo el ring (para que el torneo tenga agua alrededor).
  - Pruebas: 70 (3 nuevas: con las flechas se llega a cualquier estación en 1 o 2 pasos y los caminos van casilla por casilla dentro de la isla). Robot probador actualizado al taller.
  - **Arreglo:** las teclas no movían al robot en el taller ni cambiaban de islita en el torneo (el teclado de la pelea las apartaba antes). Probado con teclas reales.
- **Ambientes por país** (decisión de Marco, 2026-12-23, en entrevista):
  - El torneo se organiza **por países**: cada país es una fase con sus 5 rivales; ganar la fase abre el siguiente país. Fase 1: **Japón** (los 5 rivales actuales); fase 2: **México**. Cada país tiene 5 ambientes, uno por rival (cambio de Marco: antes eran 2 o 3) (ideas de Marco para Japón: mar con torii, volcán, azotea de una torre roja inspirada en la Torre de Tokio con cerezos).
  - En **1 jugador** y **2 jugadores** el ambiente es **al azar**.
  - Lugares reales se dibujan *inspirados*, con bloques y sin su nombre ni copia exacta.
  - **Peligros:** en **Arcade** cada ambiente trae su peligro (ideas provisionales: volcán con casillas que se vuelven lava, azotea con ráfagas de viento avisadas por pétalos; el mar con torii no tiene). En **Pro** solo cambia el paisaje: las reglas son las del ring clásico.
  - **Alcance:** la versión 1.1 trae **Japón y México completos** (**5 ambientes por país, uno por rival**: 10 en total; 5 rivales nuevos para México). Aviso dado: es más del doble de trabajo que solo Japón, así que la 1.1 tardará más.
  - **4 tipos de peligro que se repiten con distinta cara** (cada país usa cada tipo una vez, más un lugar base sin peligro):

    | Tipo | Japón | México |
    |---|---|---|
    | Sin peligro (base) | Mar con torii | Trajinera en los canales |
    | Casillas que desaparecen | Volcán (lava) | Pirámide en la selva (se hunden) |
    | Empujón | Azotea de la torre roja con cerezos (viento) | Desierto con nopales (remolinos) |
    | Resbalar | Monte nevado con aguas termales (hielo) | Azotea de la ciudad con lluvia (lámina mojada) |
    | Cosas que caen | Bosque de bambú (tallos) | Mercado (cajas de fruta) |

  - **Orden provisional (de más fácil a jefe):** Japón: Rivet mar → Gasket bambú → Skid azotea → Jolt monte nevado → Boulder volcán. México: trajinera → mercado → desierto → azotea con lluvia → pirámide.
  - **Azar en 1 y 2 jugadores:** solo entre los ambientes ya desbloqueados en el torneo (al inicio solo el mar con torii; cada rival vencido agrega su lugar). Usa el mismo avance guardado del torneo.
  - **Rivales de México** (fase 2, juegan mejor que los de Japón): 1 Axolotl (Titan, trajinera, pintura rosa mexicano) · 2 Colibrí (Speedy, mercado, turquesa) · 3 Coyote (Speedy, desierto, arena y café; espera a que cargues para contraatacar) · 4 Quetzal (Titan, azotea con lluvia, verde quetzal; cuida la orilla) · 5 Jaguar, jefe (Brick, pirámide, negro y oro).
  - **Plan nuevo de la 1.1** (aprobado por Marco): etapas 9 a 14 en §8 (Japón I y II, México I y II, garaje con cuchillas y música, publicar 1.1). En línea y sobrecalentamiento pasan a ser las etapas 15 y 16.
  - **Ajuste (Marco: las figuras no se entendían):** Torneo = podio oro/plata/bronce con copa (a un lado, para que el robot no lo tape); 1 jugador = un control de videojuego; 2 jugadores = dos controles azul y amarillo; Garaje = cortina metálica y llave inglesa. Figuras 1.6 veces más grandes y letreros más arriba.
- **Etapa 8 aprobada por Marco** (visto bueno, con el arreglo de teclas y las figuras nuevas) el 2026-12-23. Pendiente: probarla en su iPhone 16 y correr `npm run test:e2e` en su máquina. Lo siguiente es la etapa 9 (Japón I).
- **Etapa 9 "Japón I: bambú y volcán"** (2026-12-23, rama `version-1.1`; **aprobada por Marco** con el mapa de Japón y los nombres japoneses):
  - **Ambientes como datos** (`src/data/environments.ts`): mar con torii (sin peligro), bosque de bambú (cosas que caen) y volcán (casillas que desaparecen). Cada rival tiene su `environment`: Gasket → bambú, Boulder → volcán; Rivet, Skid y Jolt siguen en el mar hasta la etapa 10.
  - **Reglas** (`src/rules/hazards.ts`, puras y con semilla): aviso → golpe; estado nuevo del robot `stunned` (aturdido); `removeTiles` y `stunRobotsAt` en `match.ts`. Reglas detalladas en §2.9.2.
  - **Solo Arcade:** `hazards: true/false` en la tabla de modos. En Pro el volcán y el bambú se ven, pero no hay peligro.
  - **Computadora:** evita y abandona las casillas avisadas (más los rivales cuidadosos).
  - **Dibujo:** `render/scenery.ts` cambia agua, cielo, luces y decoración por lugar. Bambú: estanque verde, tallos alrededor (instancias), linternas de piedra y hojas que se mecen. Volcán: el ring dentro del cráter, lago de lava, paredes de basalto en escalones, ríos de lava, fumarolas y chispas (un cono atrás no se veía con esta cámara). `render/hazardView.ts`: sombra con borde amarillo y un tallo de **bambú seco dorado** (para no confundirlo con el bosque) que se tambalea en la punta de la fila y se vence como árbol cortado. Las casillas que se calientan se ponen rojo oscuro y la lava es amarillo-naranja, hundida.
  - **Avisos y sonidos:** al empezar la pelea en Arcade aparece el aviso del lugar ("¡Caen tallos! Quítate de la sombra" / "¡Lava! Las casillas que brillan desaparecen"); crujido al avisar, golpe sordo del tallo, burbujeo de la lava; hojas o brasas al golpe; el chapuzón es de lava en el volcán.
  - **Pantallas:** la tarjeta del torneo y la pantalla de elegir robot dicen el lugar. El taller y las islitas del torneo siguen en el mar. En 1 y 2 jugadores, por ahora, siempre el mar (el azar entre lugares desbloqueados es de la etapa 10).
  - **Pruebas:** 84 de reglas (88 con el mapa) (14 nuevas: Pro sin peligro, aviso antes del golpe, aturdido y luego se mueve, quitarse a tiempo salva, tambaleo + tallo = caída, lava que desaparece y vuelve sin tocar la orilla, caer en la lava pierde, tambaleo hacia la lava, el ring que se encoge no confunde la lava, misma semilla = mismos peligros, la computadora termina sus partidas con peligros y un rival cuidadoso casi siempre se quita). Robot probador: prueba nueva de ambientes (sin correr aquí). Atajo de prueba `setEnvironment(id)`.
  - Probado en el navegador de Claude (computadora y celular acostado): sin errores, unos 156 dibujos por cuadro.
  - **Panel de admin** (pedido de Marco, `src/ui/adminPanel.ts`): botón "Admin" abajo a la izquierda en el taller y el torneo. Desbloquear todo (5 rivales y todas las pinturas), reiniciar el progreso, elegir el lugar de 1 y 2 jugadores (normal, bambú o volcán) y "Pelear ya" contra cualquier rival del torneo. Aparece solo al programar (`npm run dev`) o con `?admin=1` en la dirección (también sirve con `npm run celular`). Desde la 1.1 **no aparece en la página publicada** (`adminAllowed`, decisión de Marco del 2026-12-23); en la 1.0 publicada sigue saliendo hasta que se publique la nueva.
  - **Mapa de Japón en el torneo** (pedido de Marco: ver el lugar de cada rival antes de entrar): las islitas en zigzag se cambiaron por una isla de bloques con forma de Japón (`render/tourView.ts`; la isla grande, más una isla al sur, otra de enfrente y otra al norte). Marco eligió la **ruta corta**, todo en la isla grande: mar con torii al suroeste (islita en el mar interior) → bambú → azotea de la torre roja (costa este) → monte nevado (montañas del centro) → volcán (al sur de las montañas, el jefe). Lugares *inspirados*, sin nombres reales. Cada parada lleva una **miniatura de su lugar** (torii rojo, bosquecito de bambú que se mece, torre roja y blanca con cerezos, monte nevado con aguas termales y vapor, volcán con cráter de lava y humo), visible también en los rivales bloqueados: la niebla tapa solo al robot. Camino punteado entre paradas. La tarjeta dice el lugar aun bloqueado; Skid y Jolt dicen "(pronto; hoy en el mar)" hasta la etapa 10 (`comingSoon` en `tournament.ts`). Sobre el mapa el agua va tranquila y sin el torii grande. Pruebas nuevas: `tests/rules/tourMap.test.ts` (4). El mapa de México (etapa 11) seguirá el mismo patrón. Ajuste de Marco: Jolt y Boulder quedaban muy pegados; se ensanchó el centro de la isla y se separaron (monte nevado más al norte, volcán más al sur).
  - **Nombres japoneses** (pedido de Marco; eligió "animales de Japón", igual que México usa animales de allá): Rivet → **Koi** (pez, mar con torii), Gasket → **Tanuki** (mapache, bambú), Skid → **Kitsune** (zorro, azotea), Jolt → **Saru** (mono de las nieves que se baña en aguas termales, monte nevado), Boulder → **Ryu** (dragón, jefe del volcán). Solo cambian nombre e identificador; robot, pintura y forma de pelear son iguales. El guardado no usa los nombres (cuenta rivales vencidos), así que el progreso se conserva. Las entradas viejas de este registro conservan los nombres de entonces.
- **Modo "Pro" → "Clásico"** (2026-12-23, decisión de Marco entre Competencia, Real y Clásico). Cambia el texto en el interruptor del taller, la pelea, el torneo, el menú de 1 jugador, la página "Cómo funciona", las pruebas y los documentos. El identificador interno sigue siendo `pro` (y el atajo de prueba `-pro`), así que el guardado y la elección del modo no cambian. Las entradas viejas de este registro conservan "Pro".
- **Etapa 9 guardada** (commit `4defbd6`) y **modo Clásico** (commit `f2c80e7`), subidos a `version-1.1`.
- **Etapa 10 "Japón II: azotea y monte nevado"** (2026-12-23, rama `version-1.1`; **aprobada por Marco**):
  - **Ambientes nuevos** (`src/data/environments.ts`): azotea de la torre roja (Kitsune, peligro "empujón") y monte nevado (Saru, peligro "resbalar"). Ya no hay rivales "en el mar por mientras".
  - **Empujón (viento):** desde los 4 s, cada 5 s, flechas blancas corren por el ring hacia donde va a soplar y la orilla de ese lado se marca con borde amarillo (1.7 s). La ráfaga mueve **una casilla** a cada robot en pie; si eso lo saca del ring, se cae. El que embiste no se mueve; al que se tambalea solo lo tira si el viento sopla hacia donde se asoma. No cuenta como golpe del rival (`blowRobots` en `match.ts`).
  - **Resbalar (hielo):** desde los 3 s, cada 5 s, una mancha de 3×2 casillas se pone azul (escarcha, 1.5 s) y luego se congela 6 s. Quien llega **rodando o empujado** a una casilla de hielo se sigue de largo hasta salir del hielo; si se sale del ring resbalando, **se cae sin tambaleo**. Las manchas pueden tocar la orilla. Nuevo `match.ice` y evento `slide`. La mancha sale cerca de un robot pero no debajo, para que alcance a verla.
  - **Computadora:** ve la orilla marcada por el viento y el hielo como casillas de peligro (`match.danger`) y las evita.
  - **Dibujo:** `render/rooftopScenery.ts` — azotea al atardecer: piso de concreto, barda con franja roja, aparatos de aire, tinaco, antena con foco rojo, cerezos en macetas, pétalos que vuelan con el viento (cambian de dirección con la ráfaga), la ciudad muy abajo con ventanas encendidas y la torre de celosía roja y blanca a un lado. En la azotea no hay agua: "caer" es caer al piso (polvo gris). `render/snowScenery.ts` — aguas termales turquesa alrededor del ring, orillas de nieve y roca, pinos nevados, picos blancos, vapor, nieve que cae y dos monos de las nieves bañándose. `render/hazardView.ts`: flechas del viento (una instancia por casilla). `render/arenaView.ts`: escarcha azul que late y hielo azul claro brillante.
  - **Sonidos:** silbido antes del viento y ráfaga; tintineo de escarcha, crujido al congelarse y roce al resbalar.
  - **1 y 2 jugadores:** el lugar sale **al azar entre los desbloqueados** (el mar siempre, más el de cada rival vencido; `unlockedEnvironments` en `save/progress.ts`). El panel de admin puede fijar uno o dejarlo "Al azar".
  - **Pruebas:** 96 de reglas (8 nuevas: aviso del viento en la orilla correcta, la ráfaga mueve a los dos, quien se queda en la orilla marcada se cae, la computadora cuidadosa se aleja, el hielo aparece y se derrite, resbalar hasta salir del hielo, resbalar fuera del ring tira sin tambaleo, lugares desbloqueados; más Clásico sin peligro y partidas de la computadora que terminan en los 4 lugares).
  - Probado en el navegador de Claude (computadora y celular acostado): flechas y ráfaga, hielo y resbalón con teclas reales, lugar al azar. Sin errores. Dibujos por cuadro: azotea 185, monte nevado 163, bambú 178 (la torre se juntó en 2 dibujos; antes la azotea llegaba a 251).
- **Etapa 11 "México I: trajinera, mercado y desierto"** (2026-12-23, rama `version-1.1`):
  - **Torneo por países** (`PHASES` en `src/data/tournament.ts`): Japón (rivales 1 a 5) y México (6 en adelante) en una sola fila, así que un guardado de la 1.0 sirve sin convertirlo: con Japón completo, México ya está abierto. Pestañas de país en la pantalla del torneo (también `↑` `↓`); México con 🔒 hasta vencer a Ryu. Al vencer a Ryu el mensaje dice "¡Campeón de Japón! Se abrió México." y el botón "Ir a México" lleva al mapa.
  - **Mapa de México** (`render/tourView.ts`), con paradas y miniaturas: trajinera (centro), mercado (sur), desierto (norte), y "Pronto" en la azotea con lluvia y la pirámide (etapa 12).
  - **Rivales:** Axolotl (Titan, rosa mexicano), Colibrí (Speedy, turquesa) y Coyote (Speedy, arena y café). Coyote trae una perilla nueva, **contraataque** (`counter` en `ai/brain.ts`): si cargas y no le apuntas, te ataca por el lado.
  - **Paisajes** (`canalScenery.ts`, `marketScenery.ts`, `desertScenery.ts`): canales verdes con trajineras, chinampas, patos y papel picado; plaza de mercado con puestos, fruta, piñatas y casas de colores; desierto con sahuaros, nopales con tunas, magueyes, mesetas y bolas de ramas que ruedan. `boxBatch.ts` junta muchos bloques en un solo dibujo.
  - **Peligros** (mismas reglas, otra cara con `look`): mercado = cajas de fruta que caen; desierto = remolino de arena (flechas color arena y un remolino que cruza el ring), cada 4.5 s. La trajinera no tiene peligro.
  - **Pruebas:** 107 de reglas (11 nuevas: fases y guardado viejo, peligros de México, contraataque de Coyote y mapa de México). Atajo de prueba nuevo `winMatch()`.
  - Probado en el navegador de Claude (computadora y celular acostado): paso de Japón a México, pestañas, mapa, las tres peleas, Clásico sin peligro, sin errores; 126 a 165 dibujos por cuadro.
- **Etapa 12 "México II: azotea con lluvia y pirámide"** (2026-12-23, rama `version-1.1`):
  - **Rivales:** Quetzal (Titan, verde quetzal; cuida la orilla) y Jaguar, el jefe (Brick, negro y oro; reacciona en 3 pasos y contraataca). La fase de México queda completa; al vencer a Jaguar: "¡Eres campeón del torneo!".
  - **Azotea de la capital con lluvia** (`rainScenery.ts`): tinacos, ropa tendida, tanques de gas, macetas, un perro, charcos, lluvia con ondas y casas de colores abajo. Peligro "resbalar" con **lámina mojada** acanalada (aviso azul oscuro), cada 4.5 s.
  - **Pirámide en la selva** (`jungleScenery.ts`): losas con musgo, pirámides escalonadas, árboles, helechos, estatuas de jaguar y tucanes. Peligro "casillas que desaparecen": las **losas color arena tiemblan y se hunden** en un hueco (4 a la vez).
  - **Pruebas:** 109 de reglas (cada país usa los mismos 4 tipos de peligro; las partidas de la computadora terminan en los 10 lugares).
  - Probado en el navegador de Claude (computadora y celular acostado): lámina, losas, mapa completo y mensaje de campeón; sin errores. Dibujos por cuadro: peleas ~133; el mapa con los 5 rivales a la vista llega a 259 (pantalla de menú, sin pelea).
- **Etapa 13 "Garaje, cuchillas y música"** (2026-12-23, rama `version-1.1`):
  - **Garaje** (`ui/garageScreen.ts`): desde la estación del taller, pintura de cada robot y cuchillas puestas o quitadas; se guarda con el progreso (`blades`, los guardados anteriores quedan sin cuchillas). El robot que queda a la vista es con el que sales.
  - **Reglas** (`rules/match.ts`, §2.9.1): bajan al cargar y suben al terminar; abajo ocupan las dos casillas de al lado (embestida de 3 columnas, rodar contra ellas es chocar, choque de frente en columnas vecinas); fuera del ring o sobre un hueco, se pierde sin tambaleo. Carga 35 % más lenta (`rules/stats.ts`).
  - **Decisiones tomadas al programar** (cambiables): las usan las personas (también el jugador 2); los rivales y la computadora no, pero sí se quitan de las 3 columnas. Quien ya estaba pegado a un lado al embestir también sale empujado.
  - **Dibujo** (`render/models/blades.ts`): hojas con dientes, paradas cuando están guardadas y **rojas** cuando ese lado está en la orilla. Las barras de "Carga rápida" lo reflejan y la tarjeta dice "Con cuchillas laterales".
  - De paso: en celular las 11 pinturas ya caben (usan dos filas).
  - **Música** (`data/music.ts` y `audio/music.ts`): tres piezas originales escritas como texto y tocadas con Web Audio — taller y menús (tranquila), peleas en Japón (cuerda y tambores) y peleas en México (marimba). Se repiten sin cortes, bajan en pausa y al terminar la partida, y obedecen el control "Música" de Configuración. Empieza con la primera tecla o toque (regla del navegador). Falta que Marco la escuche y diga si le gusta.
  - **Pruebas:** 128 de reglas (19 nuevas: cuchillas, la computadora, el guardado y la música).
- **Ajustes de la etapa 13 pedidos por Marco** (2026-12-23):
  - **Cajas del mercado con impacto:** al que le caen encima **sale volando a una esquina** (nunca fuera del ring) y las cajas **se quedan 5 s como bloques sólidos**: no se rueda ni se empuja a través de ellas, la embestida se estrella, y parpadean antes de desaparecer. El bambú no cambió (aturde en su lugar). Regla en `rules/match.ts` (`launchRobotsAt`, `match.blocks`); la computadora rodea los bloques.
  - **Música de pelea más intensa:** Japón al estilo *aikata* del teatro kabuki (inspirada en las peleas de One Piece, con melodía original): entrada con palos de madera, shamisen en dieciseisavos, flauta, taiko y campanita. México: trompeta y marimba rápidas. Se apura cuando el ring se va a encoger.
  - **Pruebas:** 139 de reglas.
  - Probado en el navegador de Claude (computadora y celular acostado): garaje, guardado, hojas abajo al cargar, aviso rojo, caída por la cuchilla y pelea contra la computadora.
- **Robots rediseñados por piezas** (2026-12-23, §2.9): los tres se arman con cuerpo, motores, ruedas,
  cuchilla central y cuchillas laterales (`render/models/parts.ts` y un archivo por robot). Las
  laterales tienen la forma de las de cada mini-sumo, van **verticales como torres** y bajan al cargar;
  reemplazan a las de sierra. Titan cambió a gris y cobre, sin el logo del felino; Brick y Speedy
  conservan el aspecto que Marco eligió. Las reglas no cambiaron.
- **Brick ajustado** (Marco aprobó Speedy y Titan): cuchilla central negra y pareja (sin los dos
  topes), con placa gris y muesca roja; engranes en un hueco del frente; placa atornillada a los
  costados; y **llantas grandes como las otras dos**, en los huecos de atrás (en su CAD faltaban por
  olvido). 163 pruebas (24 de los modelos).
- **Etapa 14: versión 1.1 publicada** (2026-12-23, con permiso de Marco). Se unió `version-1.1` a `main` con un commit de unión (sin pull request: `gh` no está instalado) y se marcó `v1.1.0`. Revisado antes con la compilación final: abre sin errores, peleas completas en varios lugares y vista de celular acostado. Sin probar: un teléfono real y `npm run test:e2e`. Falta la Release en GitHub (la crea Marco).
- **Versión 1.2 (rama `version-1.2`, pedidos de Marco del 2026-12-23):** (1) arreglo: el cartel de fin de partida tapaba la selección del siguiente rival, porque solo se actualiza peleando y `showSelect` no lo quitaba; (2) el bambú ahora lanza a una esquina y deja tallos como bloques, igual que el mercado (`blockTicks`); (3) pantalla de bienvenida: `src/render/introTimeline.ts` (guion puro, con pruebas), `src/render/introView.ts` (nubes, robots, explosiones) y `src/ui/introScreen.ts`. El sonido solo arranca tras un toque (regla de los navegadores): botón "Ver con sonido". Con "reducir movimiento" se queda la pose final. 170 pruebas.
- **1.2, segunda ronda:** la bienvenida espera un toque o una tecla (los navegadores no dejan sonar antes) y ya no ofrece verla sin sonido. **Ryu, México y la computadora en Difícil usan cuchillas laterales** (`blades` en `tournament.ts` y `ai.ts`); la computadora no carga ni voltea si una quedaría fuera del ring. En 40 partidas simuladas por rival contra la computadora Normal ganan parecido con y sin ellas (pegan más ancho, cargan más lento) y nunca se cayeron por su propia cuchilla. 173 pruebas.
- **1.2, tercera ronda (pedidos de Marco):** la animación arranca sola al cargar (sin botón previo); el sonido entra si el navegador lo permite o con el primer toque o tecla, y mientras no haya permiso no se programan efectos. Torneo desde Ryu alternado: con cuchillas (Ryu, Colibrí, Quetzal) o **mejorados** (`boost`: Axolotl, Coyote, Jaguar; +5 % peso y empuje, carga 15 % más corta, `boostStats`). En 180 partidas simuladas por rival contra la computadora Normal, los mejorados ganan 76 %, 91 % y 95 % (sin mejora 61, 83 y 90); un refuerzo mayor llegaba a 99 %. 174 pruebas.
- **1.2, sonido de la bienvenida:** si el navegador bloquea el audio al cargar, el primer toque reinicia la animación desde el cielo ya con sonido (`Sfx.whenAudible`), salvo que se esté apretando «Jugar». Si el sitio ya tiene permiso, suena desde el inicio y no se reinicia. 176 pruebas.
- **Versión 1.2 publicada** (2026-12-23, con permiso de Marco). Se unió `version-1.2` a `main` con un commit de unión y se marcó `v1.2.0`. Antes se revisó la compilación final: peleas completas contra Tanuki, Ryu, Axolotl, Colibrí y Jaguar sin errores, «Siguiente rival» con R y bienvenida en celular acostado. Sin probar: un teléfono real, el sonido a oído y `npm run test:e2e`.
- **1.3 (rama `version-1.3`):** modelos de diez robots nuevos (Japón y México) en `src/render/models/nuevos/`, con una base común de mini-sumo (`shared.ts`); Ryu, Colibrí y Quetzal traen cuchillas laterales. Solo se ven en `galeria.html?nuevos` (botón para cambiar de país y «Separar piezas»). Diseño pendiente de aprobar en `docs/superpowers/specs/2026-12-23-piezas-y-taller-design.md`. 220 pruebas.
- **1.3, piezas y taller (pedidos de Marco, 2026-12-23):** Japón vuelve a sus animales (Saru queda como samurái rojo, negro y oro). Un robot es un `Build` (`src/data/parts.ts`): de quién sale cada casilla; los rivales pelean con su propio robot completo y sueltan una pieza por victoria (`wins` en el guardado), con revancha más difícil (`rivalKnobs`). Nueva característica de agarre (empujones, hielo, viento). El garaje pasó a ser el taller (`workshopView.ts`, `workshopScreen.ts`); `buildLook` arma el dibujo mezclando piezas. Guardados de la 1.2: una victoria por rival vencido; las laterales se conservan solo si ya se venció a Ryu. Victorias del rival en 120 partidas simuladas contra la computadora Normal (Arcade/Clásico, %): Koi 0/2, Tanuki 32/37, Kitsune 42/35, Saru 53/63, Ryu 80/80, Axolotl 79/86, Colibrí 60/48, Coyote 93/90, Quetzal 79/82, Jaguar 100/100. Probado en el navegador: taller (computadora y celular acostado, teclado), premio, revancha y 2 jugadores. Sin probar: teléfono real y `npm run test:e2e`. 236 pruebas.
- **1.3, segunda ronda (pedidos de Marco, 2026-12-23):** (1) 1 y 2 jugadores muestran todo rival vencido; el torneo, los completos (`src/save/roster.ts`). (2) El taller muestra cada rival con las piezas ganadas y las casillas vacías; completo se puede armar. (3) Cuchillas laterales a elegir al escoger robot (`withSides`). (4) Combinaciones con nombre (`Progress.saved`, máximo 12, se validan al cargar). (5) Fotos de las piezas (`partThumbs.ts`, un segundo contexto WebGL). (6) Animación del premio (`prizeScreen.ts`). (7) El menú de inicio es un estadio (`stadium.ts`), 144 llamadas de dibujo. Probado en el navegador: computadora y celular acostado, guardar con teclado, 2 jugadores y premio. Sin probar: teléfono real y `npm run test:e2e`. 247 pruebas.
- **Versión 1.3 publicada** (2026-12-23, con permiso de Marco). Se unió `version-1.3` a `main` con un commit de unión y se marcó `v1.3.0`. Antes se revisó la compilación final: un guardado de la 1.2 se convierte bien (una pieza por rival vencido y las cuchillas puestas se conservan), peleas en cuatro lugares y en 2 jugadores, premio en celular acostado y sin errores. Sin probar: un teléfono real, el sonido a oído y `npm run test:e2e`.
- **1.3.1 (2026-12-23), tras probar Marco en su iPhone:** (1) Sin sonido: lo más probable es el modo silencio, que calla el audio web en iOS; ahora se pide `navigator.audioSession.type = 'playback'` (efecto secundario: pausa la música de otras apps), se desbloquea también con `touchend` y se reanuda desde `interrupted`. (2) La cruceta pasó a joystick (`stick.ts`: 4 direcciones, con margen en la diagonal). (3) Configuración en dos columnas en pantallas bajitas, taller con solo las piezas desplazables y `fit.ts` encoge lo que no quepa. Probado en el navegador a 667x320, 852x340 y 1180x760. **Sin verificar en un iPhone real.** 259 pruebas.
- **Versión 1.3.1 publicada** (2026-12-23, con permiso de Marco), marcada `v1.3.1`. Antes se revisó la compilación final a 852x340: palanca, Configuración sin desplazarse, taller, una pelea y consola sin errores. Sin probar: el sonido en un iPhone real y `npm run test:e2e`.
- **1.4, etapa 16 (rama `version-1.4`, 2026-12-23):** Battle Royale (estación en el ring del centro, `royaleMenu.ts`, `RING_GRANDE` 11×11 con salidas sorteadas, computadora que va por el más cercano, 3x cuando ya no hay personas en el ring, marcador de 4) y sobrecalentamiento solo en Arcade (`HEAT`; se multiplica en `pushCells`). Que el calor suba al embestir fue recomendación de Claude. De paso: la tarjeta del rival del torneo mostraba las barras del robot elegido antes, no las suyas. Probado en el navegador a 1024x768 y 852x340: partida de 4 completa, 2 personas con 3 robots, Clásico, revancha y torneo. Llamadas de dibujo: unas 190 en el estadio y hasta 215 en una pelea de 4 en el bambú (la meta es 160–190). Sin probar: teléfono real, sonido a oído y `npm run test:e2e`. 271 pruebas.
- **Versión 1.4 publicada** (2026-12-23, con permiso de Marco). Se unió `version-1.4` a `main` con un commit de unión y se marcó `v1.4.0`. Antes se revisó la compilación final: Battle Royale de 4 completo y de 3, torneo, 2 jugadores y consola sin errores. Sin probar: un teléfono real, el sonido a oído y `npm run test:e2e`.
- **1.4.1 (rama `version-1.4.1`, 2026-12-23):** Marco reporta que no se oye en el celular. El audio es igual al de la 1.3.1; causa probable (sin confirmar en un iPhone): el `AudioContext` se crea al cargar, sin un toque, por la bienvenida, y iOS no siempre lo revive. Ahora, si no está sonando y nació sin toque o quedó `interrupted`, el toque crea uno nuevo, reproduce un silencio y la música se rearma. Se agregó «Probar sonido» en Configuración para ver el estado en el aparato. 274 pruebas.
- **Versión 1.4.1 publicada** (2026-12-23, con permiso de Marco). Se unió `version-1.4.1` a `main` y se marcó `v1.4.1`. Antes se revisó la compilación final: Probar sonido dice que suena, una pelea y consola sin errores. Sin probar: el sonido en un iPhone real y `npm run test:e2e`.
- **2026-12-23:** Marco confirma que la 1.4.1 ya se oye en su celular. Falta probar ahí Battle Royale y el calor. Sigue la entrevista del plan en línea (`docs/plan-en-linea.md`), sin respuestas todavía.
- **2026-12-23, entrevista del plan en línea:** contestada. Primero que juegue mucha gente y aprenda algo de minisumo; retos del día antes que lo demás; celular primero; español e inglés desde ahora; nombre nuevo; sin gastar; cuentas opcionales más adelante; una versión pequeña al mes. El orden de fases propuesto está en `docs/plan-en-linea.md`, por aprobar.
- **2026-12-23, fase 1:** Marco elige preparar antes que los retos. Diseño de la versión 1.5 (nombre nuevo, español e inglés, cerrar atajos de prueba y mudanza a Cloudflare Workers) en `docs/superpowers/specs/2026-12-23-fase-1-listo-para-mostrar-design.md`, aprobado por Marco. Plan de trabajo en `docs/superpowers/plans/2026-12-23-fase-1-listo-para-mostrar.md`.
- **1.5, nombre elegido (2026-12-24):** Marco elige **Mini Rumble**. Sin juego ni marca con ese nombre exacto en Steam, App Store, búsquedas web y TMview (no es asesoría legal).
- **1.5, atajos de prueba (2026-12-24):** `?pruebas=1` y `?admin=1` solo en direcciones locales. Antes el panel de admin solo se bloqueaba en `github.io`.
- **1.5, idiomas (2026-12-24):** textos en `src/i18n/texts.ts`; el idioma se fija al cargar y cambiarlo recarga. Ajuste «Idioma / Language», oculto desde la pausa.
- **1.5, textos de la página (2026-12-24):** `index.html` con `data-i18n`; una prueba avisa si queda un texto sin clave. Marco pide que su nombre no salga en la dirección nueva.
- **1.5, nombres traducidos (2026-12-24):** lugares, avisos, países, piezas, pinturas, estaciones y rivales salen de `src/i18n/names.ts`; los datos ya no llevan texto (salvo nombres propios).
- **1.5, mensajes (2026-12-24):** marcador, avisos, premios y taller salen de `texts.ts`; `tests/rules/i18nScan.test.ts` avisa si queda español en el código. La etiqueta J1 es P1 en inglés. La descripción del rival en celular pasa de 1 a 2 renglones porque se cortaba. Revisado a 667×320 en los dos idiomas.
- **1.5, nombre nuevo (2026-12-24):** el juego pasa a llamarse **Mini Rumble** en pantalla, manifiesto y documentos. No cambian el repositorio ni las claves de guardado.
- **1.5, revisión final (2026-12-24):** otro agente revisó la rama. Se corrigen los títulos del taller y de elegir robot tapados en inglés a 667×320, y el botón «¿Seguro? Borrar» fuera de la pantalla (ahora «¿Seguro?»). Detalles menores quedan pendientes. Antes de la mudanza hay que decidir sobre los enlaces a GitHub de `como-funciona.html` y el `sourcemap`, que muestran el usuario o el nombre.
- **1.5, detalles de la revisión (2026-12-24):** textos en inglés; `winTitle` no toca las mayúsculas del nombre; el borrado usa una marca y no el texto; sin almacenamiento, el idioma viaja en `?idioma=`; el formulario de guardar oculta los botones de abajo; título del torneo más chico. Nuevas pruebas `tests/e2e/idiomas.spec.ts` (8), que en el entorno de Claude solo arrancan con el navegador sin ventana (headless shell).
- **1.5, publicado sin nombre (2026-12-24):** Marco quiere que lo que recibe quien juega no lleve su nombre (el repositorio sí puede). Se quitan los enlaces a GitHub de `como-funciona.html` y `sourcemap` pasa a `false`. `tests/rules/publicado.test.ts` lo vigila. La página actual en github.io sigue con el nombre en la dirección hasta la mudanza.
- **1.5, preparar Cloudflare (2026-12-24):** `wrangler.jsonc` (Worker `mini-rumble`, solo archivos) y `.node-version` 24; versión 1.5.0. Según su documentación: las visitas a archivos estáticos son gratis y sin límite; ni los términos generales ni los de desarrolladores prohíben el uso comercial del plan gratis, pero `workers.dev` se describe como pensado para proyectos personales, así que si el juego gana dinero conviene un dominio propio. No se admiten pagos con tarjeta en sitios gratis.
- **1.5, en Cloudflare (2026-12-24):** el juego queda en https://mini-rumble.gema-studio.workers.dev. El proyecto se renombró a `mini-rumble` y las vistas previas de otras ramas quedan apagadas. El subdominio `gema-studio` es de toda la cuenta: cambiarlo mueve también los demás sitios que hay en ella y las direcciones anteriores dejan de funcionar al instante.
- **1.6, páginas separadas (2026-12-24):** GitHub Pages publica las ramas `version-*` (pruebas) y Cloudflare publica `main`. Las dos tienen su propio avance guardado.
- **1.6, reto del día (2026-12-24):** `rules/challenge.ts` arma el reto con la fecha; `save/daily.ts` guarda mejor tiempo y racha.
- **1.6, sin emojis (2026-12-24):** los iconos son pixel art en `ui/pixelIcons.ts` (el iPhone pintaba símbolos como emoji); `tests/rules/icons.test.ts` lo vigila.
- **1.6, revisión (2026-12-24):** corregido un fallo que venía desde la 1.3 (después de un Battle Royale, elegir robot fallaba hasta recargar); la victoria del reto se guarda en cuanto se decide; el reto diario ya no incluye a Jaguar ni «sin embestir» contra Ryu o Quetzal, porque casi nadie los ganaba.
- **1.6, racha y puesto (2026-12-24):** el reto diario ya no da piezas (las dará el semanal, 1.7); `save/daily.ts` guarda los días cumplidos; `render/snackView.ts` es el fondo del reto.
- **1.7, reto semanal (2026-12-24):** `rules/weekly.ts` define las 18 peleas; `save/weekly.ts` decide la semana con la fecha del aparato y cuenta victorias; las piezas van en `progress.skins`. Una prueba comprueba que se ganan con el robot inicial (salvo la de Jaguar, que solo da un adorno).
- **1.7, tienda y estadio (2026-12-24):** `render/shopView.ts` y `ui/shopPanel.ts`; la tienda es la estación `retos`. La arena pasa a 17×13 y las banderas van delante de las gradas. El menú dibuja unas 197 llamadas (la meta era 190).
- **1.7, iconos (2026-12-24):** `render/voxelIcons.ts` fotografía en cubitos los mismos dibujos de `ui/pixelIcons.ts`; sin WebGL quedan los de pixel art.
- **1.7, skins nuevas (2026-12-24):** polar, pirata y astronauta se cambiaron por luchador, taquero, tiburón, dino, samurái y abeja (`render/models/nuevos/skins.ts`); cada una tiene sus números, pinturas y seis retos. El ciclo dura 12 semanas.
- **1.8, pantallas (2026-12-24):** en computadora (900×600 o más) la tienda crece. En celular acostado el taller pone «Menú» abajo a la izquierda y compacta la tarjeta; `.options.more` desvanece la última fila cuando hay más piezas.
- **1.8, referee (2026-12-24):** estación `referee` en `render/islandView.ts` (ocho en total: con las flechas se llega a todas en 3 pasos). `render/refereeView.ts` dibuja su puesto, la llama y el ring de la pantalla; sustituye al puesto de snacks. `ui/challengeStage.ts` decide el momento (listo, otra vez, festejo, cumplido). La tienda conserva sus focos para las piezas de la semana y ya no lleva llama.
- **1.9, puesto y festejo de la racha (2026-12-24):** `render/refereeView.ts` dibuja el puesto sin techo y la llama (`blockFlame` feliz o triste); `render/celebration.ts` es el festejo (vive en y=40 y se cambia la cámara). `ui/haptics.ts` vibra con `navigator.vibrate`; en iPhone solo intenta un truco con un interruptor nativo, sin confirmar (y la vibración sale al volver de la pelea, no de un toque). La clase `calm` en `body` detiene las animaciones de estilos con «reducir movimiento». El aviso de Safari queda anotado en `docs/plan-en-linea.md`.
- **1.9.1, estadio (2026-12-24):** `routeBetween` recorre el camino de regreso por las mismas casillas pintadas (antes calculaba otra esquina). Las agarraderas de `gamepad` son más delgadas que el cuerpo para que no parpadeen. Cada arreglo tiene prueba en `tests/rules/island.test.ts`.
- **1.10, tarjeta y nombre (2026-12-24):** `public/tarjeta.jpg` (1200×630, en español para todos) y `public/nombre.png` salen de una maqueta local con los modelos del juego (`.superpowers/inspiracion/tarjeta.js`, no está en el repositorio). Las etiquetas `og:` de `index.html` llevan la dirección completa de Cloudflare; si cambia la dirección, hay que cambiarlas. `tests/rules/compartir.test.ts` lo vigila.
- **1.10.1, preparar itch.io (2026-12-24):** «Compartir» pasa a `ui/share.ts` y manda siempre la dirección de Cloudflare.
  El marco de itch.io permite `web-share` pero no `clipboard-write`; si el portapapeles falla se usa `execCommand('copy')`.
  Probado en un marco que imita los permisos de itch.io (menú, carga, copia bloqueada) y en celular acostado en inglés;
  **sin probar en itch.io de verdad ni en un teléfono**. Pasos para subirlo en `docs/itchio.md`. 358 pruebas.
- **1.11, dudas y quejas (2026-12-24):** `ui/helpPanel.ts` y `feedback/send.ts` en el juego. `server/juego.ts`
  (Worker del juego, solo `POST /api/mensajes` y limpieza diaria) y `server/buzon.ts` (Worker aparte, solo lectura,
  que vuelve a comprobar el pase de Access en `server/access.ts`). Los dos usan D1; en desarrollo y pruebas,
  `node:sqlite` en memoria. Mientras el panel está abierto, sus teclas no llegan al juego. Probado en el navegador a
  844×390 (es, en) y 1280×720 (es). **Sin probar: Cloudflare de verdad (base, limitador, Access, cron) ni un
  teléfono (que el teclado no tape el texto).** La versión del mensaje sale de `package.json`: subirla al publicar.
  Pasos en `docs/buzon.md`. 377 pruebas.
- **1.12, cuentas y copia (2026-12-25):** `save/merge.ts` junta dos partidas (lo ganado nunca baja) y lo usan
  el juego y el servidor. `server/cuentas.ts` (`/api/cuenta`, D1, sin datos personales; del código y del pase solo
  la huella). `account/cloud.ts` sube cuando algo cambia y aplica lo que llega solo en el estadio o la intro.
  `ui/accountPanel.ts`, `render/robotPhoto.ts`, `public/privacidad.html`. Decisiones al construir: crear una cuenta
  siempre guarda lo que se ve en pantalla; entrar a otra cuenta aparta la partida anterior; si un aparato siguió la
  racha del otro, se suman los días. Probado con dos aparatos simulados (computadora 1280×720 en español, celular
  844×390 en inglés). **Sin probar: Cloudflare de verdad, iPhone ni itch.io.** Google, GitHub y récords quedan para
  la 1.13 y 1.14. Detalle en `docs/cuentas.md`.
- **1.13, Google y GitHub (2026-12-27):** `server/proveedores.ts` (flujo de código con estado y PKCE en la
  galleta `mr_paso`), rutas `/api/cuenta/{google,github}[/vuelta]` en `server/cuentas.ts`, tabla `identidades` con
  huellas HMAC (`CLAVE_HUELLAS`). El juego vuelve con `?cuenta=…` y lo cuenta al llegar al estadio. Decisión al
  construir: una cuenta nueva sin partida se queda con lo que se ve y aparta la anterior del aparato. En
  desarrollo, `server/proveedorDePrueba.ts` hace de Google y GitHub. **Sin probar contra Google ni GitHub de
  verdad.** Falta incluir la letra Roboto del botón de Google (hoy usa la del aparato). 430 pruebas.
- **1.13 publicada solo con GitHub (2026-12-27):** aplicación OAuth en la organización `GEMA-Studio` y claves
  como Secret en Cloudflare. El enlace para otras direcciones ya no nombra proveedores. Probado con Google
  quitado en 1280×720, 844×390 y 667×375, español e inglés. Google queda pendiente.
- **Letra del botón de Google (2026-12-27):** `src/fonts/roboto-latin-500-normal.woff2` (22 KB, `@fontsource/roboto`
  5, licencia OFL; aviso en `public/licencia-roboto.txt`), declarada como «Roboto Boton» en `styles.css`. Probada
  con los dos botones en 1280×720, 844×390 y 667×375, español e inglés. En Google Cloud: aplicación publicada,
  dominio `gema-studio.workers.dev` aceptado y sin logo (subirlo obligaría a pedir revisión).
- **Google probado de verdad (2026-12-27):** claves como Secret en Cloudflare e inicio de sesión hecho en la
  página publicada. La 1.13 queda completa.
- **1.14, récords del reto del día (2026-12-27), publicada el 2026-12-29:**
  - `src/rules/replay.ts`: la pelea del reto se arma y avanza igual en el juego y en el servidor (`createRun`,
    `stepRun`), con `RULES_VERSION` y una prueba que falla si las reglas cambian sin subirlo. El juego anota lo
    que aprieta la persona en cada paso y al ganar lo manda.
  - `server/records.ts` y `server/repetidor.ts`: `GET /api/records?dia=` (público) y `POST` (con cuenta). Repite
    la pelea en un Durable Object, guarda el mejor tiempo por cuenta y día y borra las tablas a los 7 días.
  - `src/ui/recordsPanel.ts` (dibujo) y `recordsView.ts` (qué enseña): botón en el reto, podio de tres, cuarto,
    quinto y tu lugar. Decidido con Marco: la tabla se ve sin cuenta.
  - Probado en desarrollo, en computadora y celular acostado, español e inglés: tres tipos de reto con el mismo
    tiempo en el juego y en el servidor, tabla llena, vacía, sin conexión y crear la cuenta desde la tabla.
    464 pruebas. Publicada y comprobada en la página: la repetición de una pelea en
    Cloudflare, la tabla y el borrado. Subida a itch.io, donde la tabla se ve.
    **Sin probar en un celular real ni mandar una marca desde itch.io.**
- **1.15.1, métricas con GameAnalytics (2026-12-29), en la 1.16 y apagadas:**
  - `src/metrics/rules.ts`: reglas puras (de dónde llega, dónde juega, cuándo se permite medir).
    `metrics.ts` decide si se manda, guarda en espera y nunca deja pasar un error al juego.
    `gameAnalytics.ts` es lo único que conoce el paquete (5.1.0 fijo, porque usa piezas internas), que se
    baja cuando el juego ya se puede usar.
  - Claves en `VITE_GA_KEY` y `VITE_GA_SECRET`, fuera del repositorio; sin ellas no se mide. Guía en
    `docs/metricas.md`, diseño en `docs/superpowers/specs/2026-12-29-metricas-design.md`.
  - Pruebas de reglas en `tests/rules/` y de navegador con `npm run test:metricas`.
  - **Falta para publicar:** decidir si se declara juego para niños, la respuesta de GameAnalytics, publicar antes la 1.15 y una
    visita real desde Cloudflare y otra desde itch.io.
- **1.16, menú del gran estadio (publicado el 2026-12-30):** Marco eligió la maqueta 14 entre 17 (`propuestas/`).
  La calle es un mapa de casillas (`src/data/street.ts`) con reglas puras de camino y manejo (`src/rules/street.ts`);
  `render/streetView.ts` la dibuja y reemplaza a `islandView.ts` y `stadium.ts`. Se maneja libre; tocar una opción,
  un cartel o un área lleva al robot en 1.6 s o menos. «1 jugador» y «2 jugadores» ahora son Modo solitario y Modo
  online; los identificadores `solo` y `dos` no cambian. La luz, las sombras y la niebla siguen al robot y se
  restauran al salir. Diseño y plan en `docs/superpowers/`.
- **Etapa 15, peleas en línea (1.16, publicada el 2026-12-30):** salas en Durable Objects (`server/espera.ts`,
  `server/sala.ts`, `server/salaCore.ts`) y el lado del juego en `src/net/`. El servidor corre las mismas reglas y
  decide; el juego manda intenciones. La espera son dos minijuegos. Marco la probó en celular y computadora por
  wifi. Sin probar: internet real, dos celulares y el gasto de una pelea en Cloudflare.
