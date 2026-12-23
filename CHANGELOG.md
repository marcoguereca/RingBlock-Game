# Cambios de RingBlock

Cada versión publicada lleva una etiqueta en git (`v1.0.0`, `v1.1.0`...) y su página en
[Releases](https://github.com/marcoguereca/RingBlock-Game/releases). El plan completo está en
[ARQUITECTURA.md](ARQUITECTURA.md).

## [Sin publicar] — versión 1.1 (en la rama `version-1.1`)

- Planeado: taller-isla con 5 estaciones y torneo como cadena de islas (etapa 8), arenas con
  peligro (etapa 9), garaje con cuchillas laterales y música (etapa 10).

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
