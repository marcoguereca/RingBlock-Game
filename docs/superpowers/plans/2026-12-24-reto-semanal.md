# Plan de trabajo: versión 1.7 (reto semanal, skins, tienda y estadio)

Diseño: `docs/superpowers/specs/2026-12-24-reto-semanal-y-racha-design.md`. Se construye en la rama
`version-1.7`, en esta sesión, con una prueba que falla antes de cada regla. No se publica sin permiso.

1. **Reglas** (`data/skins.ts`, `rules/weekly.ts`): semana y skin según la fecha, los 18 retos y su pelea.
   Prueba: cada reto se puede ganar con el robot inicial (salvo el de Jaguar, que da solo el estandarte).
2. **Guardado** (`save/progress.ts`, `save/weekly.ts`, `save/daily.ts`): piezas de skin, avance de la semana
   y protector de racha. Un guardado viejo sigue igual.
3. **Skins** (`data/parts.ts`, `render/models/nuevos/skins.ts`, pinturas y textos en los dos idiomas).
4. **Tienda** (`render/shopView.ts`, `ui/shopPanel.ts`, `game/Game.ts`).
5. **Estadio** (`render/stadium.ts`, `render/islandView.ts`, cámara que sigue en celular, banderas, puesto).
6. **Iconos de bloques** (`render/voxelIcons.ts`, a partir de los mismos dibujos).
7. **Pruebas** en el navegador (celular acostado, español e inglés), `npm run build`, notas y commit.
