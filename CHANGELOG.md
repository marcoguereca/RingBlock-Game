# Cambios de Mini Rumble

Cada versión publicada lleva una etiqueta en git (`v1.0.0`, `v1.1.0`...) y su página en
[Releases](https://github.com/marcoguereca/RingBlock-Game/releases). El plan completo está en
[ARQUITECTURA.md](ARQUITECTURA.md).

## [1.16.1] — sin publicar

- **El torneo sube de dificultad de a poco:** Tanuki, Kitsune, Saru y Ryu pelean más suave la primera vez y
  recuperan toda su fuerza en las revanchas. El reto del día y los récords no cambian.
- El nombre del juego sale desde el inicio de la portada, no a los 3 segundos.
- El logo del menú tiene fondo y el letrero «Gran final» ya no se encima con él ni con los botones de área.
- En celular, las pinturas son casi del doble de grandes y van en una fila que se desliza. También crecieron
  Arcade/Clásico, las cuchillas, «Listo» y los botones de arriba del torneo.

## [1.16.0] — 2026-12-30

- **Modo online:** busca rival o invita a un amigo con un enlace. Cada quien pelea con el robot que armó, en
  Arcade. Si se corta la conexión hay 10 segundos para volver, y al terminar se puede pedir revancha. Sin chat.
- **Dos minijuegos mientras llega el rival,** en un patio de juegos: «Pinta el piso» y «El piso se cae».
- **Menú nuevo, el gran estadio:** una calle con Taller, Estadio, Online, Festival y el Yokozuna dorado. El
  robot se maneja libre, y los carteles y botones de área lo llevan solo.
- «1 jugador» y «2 jugadores» ahora son **Modo solitario** y **Modo online**. Dos en el mismo teclado está
  dentro de Modo online, en computadora.
- El tutorial sigue la calle nueva y enseña a moverse y dónde cambiar el idioma.
- La ayuda y el aviso de privacidad explican las peleas en línea.
- En celular, el rival del torneo va a un lado y ya no tapa el mapa.
- Las métricas también cuentan las esperas, las peleas en línea y las invitaciones, sin decir contra quién.

## [1.15.1] — va en la 1.16.0; las métricas siguen apagadas

- **Métricas con GameAnalytics:** cuántos juegan, de dónde llegan, dónde se van y si vuelven
  ([guía](docs/metricas.md)). Sin las claves del servicio no se mide nada.
- Casilla **«Mandar datos de uso»** en Configuración. Viene marcada; al quitarla deja de mandar en el momento,
  en todas las pestañas abiertas del juego. En Europa y Reino Unido, o si el navegador pide no ser seguido, no se mide.
- El aviso de privacidad explica qué se manda, a quién y cómo apagarlo.
- El enlace que se comparte termina en `?de=compartir`, para saber cuántos llegan por recomendación.
- Cerrar el menú de compartir ya no cuenta como compartido.

## [1.15.0] — va en la 1.16.0

- **Tutorial de la primera partida:** sale solo al picar Jugar. Enseña a moverse, embestir y sacar al rival,
  y no avanza hasta que lo haces. Luego recorre el taller, el estadio y el torneo. Se puede saltar, y repetir
  desde los controles o, en celular, desde la ayuda.
- **Cuchillas laterales de Estreno**, de regalo al terminar la pelea guiada. Toman el color principal del
  robot que las lleva y pegan igual que las de Brick, Speedy y Titan.
- **Cara nueva para todo el juego,** a juego con el logo: títulos en Kanit con colores de fuego, textos en
  Baloo 2 y tarjetas azul noche con orilla amarilla. El menú ya muestra el logo.
- Al publicar, el servidor de cuentas va **antes** que el juego: el anterior no conoce estas cuchillas y las
  quitaría de las partidas guardadas en internet.

## [1.14.0] — 2026-12-29

- **Récords del reto del día:** podio de tres, cuarto y quinto, y tu lugar, cada quien con su robot y su
  apodo. El servidor repite la pelea, así que no se puede inventar un tiempo.
- La tabla la ve cualquiera; para entrar hace falta cuenta. Si ganas sin cuenta y la creas ese mismo día,
  tu tiempo sube.
- El aviso de privacidad explica los récords.

## [1.13.1] — 2026-12-27

- **Entrar con Google**, igual que con GitHub: no pide nombre ni correo.
- El botón de Google usa la letra Roboto, que va dentro del juego.

## [1.13.0] — 2026-12-27

- **Entrar con GitHub**, además del código de respaldo. No pide nombre ni correo, y se puede unir a una
  cuenta que ya tenía código.
- Entrar con Google queda preparado: su botón saldrá cuando esté configurado.
- En itch.io y en la página de pruebas se ofrece abrir la página principal para más formas de entrar.

## [1.12.0] — 2026-12-25

- **Guarda tu partida:** botón en el estadio para guardar el avance en internet con un código de respaldo y
  recuperarlo en otro aparato. No pide nombre ni correo. Lo ganado nunca baja al juntar dos aparatos.
- **Aviso de privacidad:** página aparte, en español e inglés.

## [1.11.0] — 2026-12-24

- **Dudas y quejas:** botón en el estadio con preguntas frecuentes y un mensaje privado de hasta 300 letras.
  No pide nombre ni correo y los quita si alguien los escribe. Los mensajes se borran a los 6 meses.
- **Página para leerlos:** aparte del juego, solo para mirar y protegida con Cloudflare Access.

## [1.10.1] — sin publicar por separado, va en la 1.11.0

- **Compartir:** manda siempre la dirección publicada, también desde itch.io o la página de pruebas. Si el
  aparato o la página no dejan abrir el menú o usar el portapapeles, copia el texto de otra forma.

## [1.10.0] — 2026-12-24

- **Tarjeta del enlace:** al pegar la dirección del juego en un chat sale una imagen con los robots en el dojo, el
  nombre y «Saca al rival del ring».
- **Nombre nuevo en la pantalla de bienvenida:** letras de torneo y una cinta roja con «Saca al rival del ring».
- **Estadio:** el robot ya no se sale del camino al ir en sentido contrario a las manecillas del reloj.
- **Estadio:** los controles de «1 jugador» y «2 jugadores» ya no parpadean en las agarraderas.

## [1.9.0] — 2026-12-24

- **Puesto del referee más chico y sin techo:** se ven la mesa, el referee y atrás un tablero de puntos, con la llama encima.
- **La llama dice cómo vas:** encendida y sonriente si ya cumpliste la racha de hoy; azul, triste y apagada si todavía no.
- **Festejo de la racha:** al cumplirla, rayos que giran, la llama que entra dando vueltas, explosiones de cubitos que
  caen como confeti y destellos. En Android el celular vibra.
- **Después del festejo:** el fuego de la tarjeta se mueve con destellos y dice «¡Ya cumpliste tu racha de hoy!».
- **Menos avisos:** se quitó del menú el aviso sobre la barra de Safari.

## [1.8.0] — 2026-12-24

- **Tienda en computadora:** las burbujas de los retos, las piezas y los botones son más grandes.
- **Taller en celular:** características y encabezado más compactos; se ven dos filas de piezas y la tercera se asoma.
- **Puesto del referee:** el reto del día tiene su propio edificio, aparte de la tienda, con la llama de la racha encima.
- **Pantalla del reto más sencilla:** una frase del referee, tu racha y un botón. Al ganar por primera vez en el día hay festejo.
- **Menú:** una llamita con tus días de racha sustituye al botón «Reto de hoy». La tienda ya no tiene esa pestaña.

## [1.7.0] — 2026-12-24

- **Reto semanal:** tres peleas por semana; cada una da una pieza de la skin, en orden.
- **Skins:** luchador, taquero, tiburón, dino, samurái y abeja, de dos semanas cada una. Sus piezas cambian la pelea, con
  ventaja y desventaja. Lo que no ganes vuelve cuando regresa la skin.
- **Tienda del torneo:** estación nueva del estadio, con tu robot en una vitrina y las piezas que faltan
  transparentes. Con retos pendientes, el puesto tiene una llama y focos.
- **Protector de racha:** al completar la semana. Perdona un día sin jugar; máximo dos.
- **Estadio más grande,** con banderas de diez países. En celular la cámara sigue a tu robot.
- **Iconos en bloques** en lugar de pixel art.

## [1.6.0] — 2026-12-24

- **Reto del día:** una pelea distinta cada día, igual para todos, con tu mejor tiempo, un dato de minisumo y
  botón para compartir, en un puesto de snacks de las gradas.
- **Racha:** un fuego en pixel art (dormido, encendido o triste), la semana de lunes a domingo y festejo al
  cumplir.
- **Corregido:** después de un Battle Royale, el juego fallaba al elegir robot hasta recargar la página.
- **Sin emojis:** el fuego, el candado, las espadas y las flechas son dibujos en pixel art.

## [1.5.0] — 2026-12-24

- **Nombre nuevo:** RingBlock ahora se llama **Mini Rumble**. El avance guardado se conserva.
- **Español e inglés:** el juego toma el idioma del aparato y se puede cambiar en Configuración.
- **Celular:** ya no se cortan las descripciones de los rivales, los títulos en inglés, el encabezado del
  torneo, los botones del taller ni la confirmación de borrar un robot.
- **Página publicada:** «Cómo funciona» ya no enlaza al código y no se publican los mapas del código.

## [1.4.1] — 2026-12-23

- **Sonido en iPhone:** si el motor de sonido se quedó bloqueado al cargar la página (o lo interrumpió
  una llamada), el siguiente toque crea uno nuevo.
- **Configuración → Probar sonido:** toca una fanfarria y dice si el navegador tiene el sonido
  bloqueado o el volumen está en 0.

## [1.4.0] — 2026-12-23

- **Battle Royale:** estación nueva al centro del estadio. Todos contra todos con 3 o 4 robots en un
  ring grande; gana quien quede de último, mejor de 3. Una persona contra la computadora, o dos en el
  mismo teclado (en computadora).
- **Sobrecalentamiento (Arcade):** cada embestida calienta tu robot y, mientras más caliente, más
  lejos te empujan. Se ve en una barra y con humo.
- **Estadio:** un poco más grande, con los cuatro robots peleando al centro.
- **Arreglo:** en el torneo, las barras de la tarjeta del rival ahora son las de su robot.

## [1.3.1] — 2026-12-23

- **Sonido en iPhone:** se oye aunque el teléfono esté en modo silencio y se recupera al volver a la app.
- **Celular:** la cruceta es ahora una palanca (joystick).
- **Ventanas:** Configuración, elegir robot, taller y las demás se ajustan al tamaño de la pantalla.

## [1.3.0] — 2026-12-23

- **Piezas:** diez rivales con robots propios (cinco de Japón y cinco de México) que sueltan una pieza
  cada vez que los vences: carcasa, motores, llantas, cuchilla central o cuchillas laterales. Cada
  revancha es más difícil. Son 43 piezas y se montan en Brick, Speedy y Titan.
- **Agarre:** las llantas ahora importan. Con agarre alto no resbalas, el viento no te mueve y cuesta
  empujarte; con agarre bajo, al revés.
- **Taller:** la estación Garaje ahora es un cuarto con mesa de trabajo y herramientas, donde armas y
  pintas cada robot. Cada pieza se ve en una imagen, los rivales salen con las piezas que ya tienes (y
  completos se pueden usar) y puedes guardar combinaciones con nombre.
- **Peleas rápidas:** en 1 y 2 jugadores aparecen todos los rivales vencidos, y en la pantalla de
  elegir robot se ponen o quitan las cuchillas laterales.
- **Premio:** al ganar una pieza sale una animación antes de la revancha.
- **Menú de inicio:** la islita ahora es un estadio con gradas, público y un ring al centro.
- **Cambio:** las cuchillas laterales de Brick, Speedy y Titan ya no están libres; se abren al vencer
  a Ryu. Los guardados de la 1.2 reciben una pieza por cada rival ya vencido.
- **Dificultad:** se reajustó cómo juegan Tanuki, Saru, Ryu, Axolotl, Coyote y Quetzal, porque ahora
  pelean con sus propias piezas.

## [1.2.0] — 2026-12-23

- **Pantalla de bienvenida:** la cámara baja del cielo al mar, los tres robots caen al ring y pelean
  con explosiones hasta que presionas **Jugar**. No es una pelea de verdad: es una animación.
  Arranca sola al cargar. Si el navegador no deja sonar todavía, con el primer toque vuelve a empezar
  desde el cielo para que la animación y la música vayan juntas.
- **Rivales difíciles más variados:** desde Ryu se alternan. Ryu, Colibrí y Quetzal traen las
  cuchillas laterales; Axolotl, Coyote y Jaguar no, pero traen un **robot mejorado** (pesa y empuja un
  poco más y carga antes). La computadora en Difícil usa cuchillas.
- **Bambú con impacto:** el tallo te lanza a una esquina y queda estorbando 5 s, como las cajas del mercado.
- **Arreglo:** al ganar en el torneo, "Siguiente rival" (o la tecla R) ya no se queda con el cartel de
  victoria encima.

## [1.1.0] — 2026-12-23

- **Taller-isla** (etapa 8): el menú de inicio ahora es una islita de bloques con tu robot y 5
  estaciones (Torneo, 1 jugador, 2 jugadores, Garaje y Configuración). Se llega con las flechas o
  con un clic o toque, y el interruptor Arcade/Clásico está arriba.
- **Torneo en islitas** (etapa 8): una islita por rival; las vencidas con banderín, la que sigue
  brilla y las bloqueadas en la niebla.
- **El modo Pro ahora se llama Clásico.** Las reglas son las mismas.
- **Rivales con nombres japoneses:** Koi, Tanuki, Kitsune, Saru y Ryu (antes Rivet, Gasket, Skid,
  Jolt y Boulder). Pelean igual; tu avance se conserva.
- **Mapa de Japón en el torneo:** cada rival está en su lugar del mapa, con una miniatura del
  paisaje donde pelea (torii, bambú, torre roja, monte nevado y volcán), visible desde antes de entrar.
- **Lugares con peligros** (etapa 9): Tanuki pelea en un **bosque de bambú** donde caen tallos
  (te dejan aturdido) y Ryu dentro de un **volcán** donde unas casillas se vuelven lava. Los
  peligros siempre avisan y solo existen en Arcade; en Clásico solo cambia el paisaje.
- **Azotea y monte nevado** (etapa 10): Kitsune pelea en la **azotea de la torre roja**, donde una
  ráfaga de viento mueve a todos una casilla (las flechas avisan hacia dónde), y Saru en el **monte
  nevado**, donde aparecen manchas de hielo en las que te resbalas de largo.
- **1 y 2 jugadores en lugares al azar**, entre los que ya abriste en el torneo.
- **México** (etapa 11): al vencer a Ryu se abre la segunda fase, con su mapa. Axolotl pelea en una
  **trajinera en los canales**, Colibrí en el **mercado** (caen cajas de fruta) y Coyote en el
  **desierto con nopales** (remolinos). Tres pinturas nuevas: Rosa mexicano, Turquesa y Arena y café.
- **México completo** (etapa 12): Quetzal pelea en una **azotea con lluvia** (lámina mojada que te
  hace resbalar) y Jaguar, el jefe, en una **pirámide en la selva** (losas que se hunden). Pinturas
  Verde quetzal y Negro y oro.
- **Garaje** (etapa 13): cambia la pintura de cada robot y ponle o quítale las **cuchillas
  laterales**. Bajan al cargar, hacen que tu embestida pegue en 3 casillas de ancho y la carga sea
  más lenta; si una queda fuera del ring, pierdes (se pone roja en la orilla).
- **Música** (etapa 13): tres piezas originales hechas con código, para el taller, las peleas en
  Japón y las peleas en México. Su volumen se ajusta en Configuración. La de pelea es rápida e
  intensa (shamisen y taiko en Japón; trompeta y marimba en México) y se apura al final.
- **Robots rediseñados:** más parecidos a los mini-sumos originales y armados por piezas. Las
  cuchillas laterales ya no son sierras: tienen la forma de cada robot, van verticales y bajan al
  cargar.
- **Cajas del mercado:** si te caen, sales volando a una esquina y quedan como bloques que estorban
  unos segundos.
- El panel de admin ya no aparece en la página publicada.

## [1.0.0] — 2026-12-23

Primera versión pública: <https://marcoguereca.github.io/RingBlock-Game/>

### Pelea
- Mini-sumo por casillas: los robots ruedan de casilla en casilla y ganan sacando al rival del ring.
- Choque (empuja 1 casilla) y embestida cargada (empuja 2 o 3). La única defensa es esquivar.
- Mejor de 3 asaltos de 45 s. Salida al azar en mitades opuestas, mirándose.
- **Arcade:** tambaleo de aviso en la orilla y ring que se encoge a los 30 s.
- **Pro:** cuenta de 5 s, sin tambaleo y sin ring que se encoge; si se acaba el tiempo, se repite.

### Robots
- Brick (pesado), Speedy (rápido) y Titan (empuje fuerte), inspirados en mini-sumos reales.
  Sus números salen de sus piezas.

### Contra quién
- 1 jugador contra la computadora en Fácil, Normal o Difícil.
- 2 jugadores en el mismo teclado.
- Torneo de 5 rivales en escalera (Rivet, Gasket, Skid, Jolt y Boulder); cada uno da su pintura.

### Pantallas y opciones
- Menú por pasos, pantalla de elegir robot y pintura, pausa, configuración (volumen, calidad,
  reducir movimiento, FPS, pantalla completa), mar de estilo japonés antiguo.
- Celular: cruceta y botón de embestir, juego acostado, instalable como app.
- Efectos de sonido hechos con código.

### Técnica
- Reglas separadas del dibujo, a 30 pasos por segundo y movidas por intenciones (listas para el modo en línea).
- Guardado en el navegador con número de versión.
- 67 pruebas de reglas; publicación automática en GitHub Pages si pasan.
