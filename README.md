# Mini Rumble

**[Jugar ahora](https://marcoguereca.github.io/RingBlock-Game/)** · Versión 1.4.1

Mini-sumo de bloques para el navegador: saca al robot rival del ring. Se juega contra la
computadora, en un torneo de 10 rivales (Japón y México) o con un amigo en el mismo teclado. En celular se juega
con el teléfono acostado y se puede instalar como app.

Hecho con Three.js, TypeScript y Vite. Los modelos y los sonidos están hechos con código.

## Jugar

- **Computadora:** WASD o flechas para rodar, `F` o `L` (mantener y soltar) para embestir.
- **Celular:** palanca (joystick) a la izquierda y botón de embestir a la derecha.

## Programar

```bash
npm install
npm run dev        # http://127.0.0.1:5188
npm test           # pruebas de reglas
npm run build      # pruebas + tipos + compilación en dist/
npm run test:e2e   # robot probador en navegador (Playwright)
```

Cada cambio en `main` se prueba y se publica solo en GitHub Pages
(`.github/workflows/publicar.yml`). Si una prueba falla, no se publica.

## Documentación

- **[Cómo funciona, en un dibujo](https://marcoguereca.github.io/RingBlock-Game/como-funciona.html)**: las partes del juego en bloques.
- [docs/](docs/README.md): cómo jugar, reglas, código y versiones.
- [ARQUITECTURA.md](ARQUITECTURA.md): todas las decisiones, sus motivos y el plan por etapas.
- [CHANGELOG.md](CHANGELOG.md): qué trae cada versión.

## Licencias de terceros

Las skills de `.claude/skills/` son de sus autores y conservan su licencia (MIT o Apache 2.0,
ver el archivo `LICENSE` de cada una).
