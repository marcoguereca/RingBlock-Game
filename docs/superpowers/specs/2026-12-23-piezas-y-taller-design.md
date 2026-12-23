# RingBlock 1.3 — robots nuevos, piezas y taller

**Estado:** construido en la rama `version-1.3`, sin publicar. Incluye Japón y México.
La dificultad se ajustó con partidas simuladas contra la computadora Normal (ver ARQUITECTURA.md §9);
Coyote quedó algo más difícil que en la 1.2 y falta probarlo a mano.

## Para qué

Que cada persona arme un robot que no existe, con piezas que se ganan venciendo rivales. El torneo
deja de ser solo "llegar al final": volver a pelear tiene premio.

**No es:** un editor libre de bloques, una tienda, ni piezas que se compren o salgan al azar.

## Los cinco robots de Japón

Cada uno tiene su aspecto y sus piezas. Toda pieza tiene algo bueno y algo malo.

**Aspecto (pedido de Marco):** inspirado, no idéntico al animal, y sencillo. Todos comparten la
forma de un mini-sumo: cuerpo bajo y cuadrado, pala ancha al frente y dos ruedas.
En los dos países el animal se nota; los de México son de inspiración prehispánica y colores vivos. Sin sombreros, sarapes ni carrilleras: pueden leerse como estereotipos.

| Japón | Se reconoce por | México | Se reconoce por |
|---|---|---|---|
| Koi | escamas, aletas, bigotes y cola, sin ojos | Axolotl | cabeza ancha, branquias grandes y sonrisa |
| Tanuki | antifaz, hoja, panza, orugas y tambor | Colibrí | pico largo, garganta magenta y alas hacia atrás |
| Kitsune | orejas, ojos rasgados, tres colas y fuego azul | Coyote | orejas grandes, hocico, cola esponjada y greca |
| Saru | samurái: armadura roja, negra y oro, con media luna | Quetzal | copete, pico amarillo, pecho rojo y cola larga |
| Ryu | cuernos, dragón en la tapa, colmillos y alas | Jaguar | cabeza con colmillos, manchas, cola y zarpas |

Ryu, Colibrí y Quetzal traen cuchillas laterales (como en el torneo de hoy). Las piezas y los números
de abajo son de Japón; los de México se definen cuando se aprueben sus modelos.

| Robot | Carcasa | Motores | Llantas | Cuchilla central |
|---|---|---|---|---|
| **Koi** (blanco y naranja, escamas y aleta) | *Escamas*: muy ligera | *Aleta*: rápidos, empujan poco | *Remolino*: rápidas, poco agarre | *Boca*: carga muy rápido, empuja poco |
| **Tanuki** (café con antifaz y hoja) | *Barril*: muy pesada | *Tambor*: empujan mucho, lentos | *Orugas*: mucho agarre, lentas | *Panza*: empuja fuerte, carga lento |
| **Kitsune** (rojo, orejas y cola) | *Zorro*: algo ligera | *Fuego fatuo*: rapidísimos, muy débiles | *Huellas*: agarre normal, rápidas, carga algo más lenta | *Colmillo*: embestida más larga, empuja poco |
| **Saru** (gris y café, cara roja, brazos) | *Mono*: algo pesada | *Trepador*: un poco rápidos y fuertes, carga algo más lenta | *Garras*: mucho agarre, embestida más corta | *Puños*: empuja muy fuerte, embestida corta |
| **Ryu** (verde y oro, cuernos) | *Dragón*: pesada | *Trueno*: rápidos y fuertes, carga más lenta | *Nube*: no resbalan, el viento las mueve el doble | *Mandíbula*: la que más empuja y la que más tarda |

Ryu tiene además las cuchillas laterales *Alas* (3 casillas de ancho; cargan 25 % más lento).
En total: **21 piezas nuevas**.

### Números de partida (provisionales; se ajustan con partidas simuladas)

| Pieza | Valores |
|---|---|
| Carcasas (peso) | Escamas 0.7 · Barril 1.6 · Zorro 0.9 · Mono 1.15 · Dragón 1.35 |
| Motores (velocidad / fuerza) | Aleta 1.4 / 0.85 · Tambor 0.85 / 1.2 · Fuego fatuo 1.7 / 0.75 · Trepador 1.15 / 1.05 (carga ×1.1) · Trueno 1.3 / 1.1 (carga ×1.15) |
| Llantas (pasos por casilla / agarre) | Remolino −1 / bajo · Orugas +1 / alto · Huellas −1 / medio (carga ×1.1) · Garras 0 / alto (embestida −1) · Nube 0 / alto contra hielo, viento ×2 |
| Cuchillas (empuje / carga mín–máx / alcance) | Boca 0.85 / 6–18 / 4 · Panza 1.2 / 12–30 / 4 · Colmillo 0.9 / 8–24 / 5 · Puños 1.3 / 10–28 / 3 · Mandíbula 1.4 / 14–36 / 4 |

**Agarre** es una característica nueva, con su propia barra:
- **Alto:** no resbala en hielo ni lluvia, el viento no lo mueve y cuesta un poco más empujarlo (×1.15).
- **Medio:** como hoy.
- **Bajo:** resbala y cuesta menos empujarlo (×0.85).

Las piezas de Brick, Speedy y Titan quedan como están hoy, con agarre medio.

## Cómo se ganan

- Cada victoria contra un rival de Japón da **una pieza** de ese rival.
- La **primera** victoria además avanza el torneo y da su pintura, como hoy. Las revanchas son opcionales.
- Cada revancha es más difícil: reacciona antes, se equivoca menos y esquiva más.

| Rival | 1.ª | 2.ª | 3.ª | 4.ª | 5.ª |
|---|---|---|---|---|---|
| Koi | llantas | motores | carcasa | cuchilla | |
| Tanuki | carcasa | cuchilla | llantas | motores | |
| Kitsune | motores | carcasa | cuchilla | llantas | |
| Saru | cuchilla | llantas | motores | carcasa | |
| Ryu | laterales | cuchilla | carcasa | motores | llantas |

- Los rivales pelean con su robot completo. Ya no necesitan el "robot mejorado" en Japón.
- **Cuchillas laterales:** dejan de estar libres. Las de Brick, Speedy, Titan y las *Alas* se abren al
  vencer a Ryu la primera vez.
- **Avance guardado de antes:** cada rival ya vencido cuenta como una victoria, así que se entrega su
  primera pieza.
- **México** funciona igual (ver «Piezas de México»). Axolotl, Coyote y Jaguar conservan el «robot mejorado».

## Piezas de México

| Rival | Carcasa (peso) | Motores (velocidad / fuerza) | Llantas | Cuchilla (empuje / carga / alcance) | Laterales |
|---|---|---|---|---|---|
| Axolotl | Laguna 1.25 | Branquia 1.1 / 1.0, carga ×0.9 | Chinampa: no resbalan, viento ×1.5 | Sonrisa 1.1 / 10–28 / 4 | |
| Colibrí | Tornasol 0.65 | Zumbido 1.8 / 0.75 | Flor: −1 paso, viento ×2 | Pico 0.8 / 5–16 / 5 | Plumas, carga ×1.2 |
| Coyote | Aullido 0.85 | Sigilo 1.35 / 0.95 | Escudo: agarre alto, carga ×1.15 | Greca 1.05 / 8–22 / 4 | |
| Quetzal | Penacho 1.05 | Viento 1.45 / 1.05, carga ×1.15 | Jade: carga ×0.85, viento ×2 | Obsidiana 1.3 / 10–30 / 4 | Plumaje, carga ×1.2 |
| Jaguar | Guerrero 1.5 | Selva 1.25 / 1.1, carga ×1.1 | Sol: agarre alto, carga ×1.1 | Zarpas 1.45 / 14–34 / 4 | |

Orden en que sueltan: Axolotl carcasa, llantas, cuchilla, motores · Colibrí motores, cuchilla,
carcasa, llantas, laterales · Coyote llantas, carcasa, motores, cuchilla · Quetzal laterales, motores,
llantas, cuchilla, carcasa · Jaguar cuchilla, motores, llantas, carcasa.

## El taller (la estación Garaje, que pasa a llamarse Taller)

Un cuarto visto por dentro: paredes, mesa de trabajo donde gira el robot, tablero de herramientas,
repisas con las piezas ganadas y una lámpara. Se quita el ring en el mar.

- Eliges cuál de tus tres robots editar y cambias cinco cosas: carcasa, motores, llantas, cuchilla
  central y laterales. "Como venía" lo regresa a su estado original.
- Las barras (Velocidad, Peso, Empuje, Carga rápida, Agarre) cambian al instante.
- Una pieza que no tienes se ve apagada y dice contra quién se gana.
- En 1 y 2 jugadores se usan tus robots armados; los dos comparten las piezas ganadas.
- El botón "◀ Taller" pasa a llamarse **"◀ Menú"**, para que "taller" sea solo este cuarto.

Las pinturas cambian el color principal y el de detalle de cada pieza del robot.

## Formas de construirlo

1. **Piezas como datos, cada una con su modelo (elegida).** El juego ya arma los robots con cuerpo,
   motores, ruedas y cuchillas en las mismas medidas; solo hay que sumar piezas y características.
2. Robots completos que se desbloquean: menos trabajo, pero no se pueden mezclar.
3. Editor libre de bloques: mucho más grande y sin forma clara de dar características.

## Orden de trabajo

1. **Koi como muestra** en la galería, para aprobar el estilo antes de hacer los demás.
2. Reglas: piezas, agarre, premios y guardado, con pruebas.
3. Los otros cuatro robots.
4. El taller y la pantalla de piezas.
5. Revanchas en el torneo y ajuste de dificultad con simulaciones.
6. Aparte, después: **el inicio como estadio de torneo de robots** (su propio diseño).

## Queda a criterio de quien lo construya

Detalle de cada modelo, textos de la pantalla y ajuste fino de los números, sin cambiar el carácter
de cada pieza.
