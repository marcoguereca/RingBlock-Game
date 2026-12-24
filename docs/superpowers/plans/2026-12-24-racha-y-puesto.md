# Plan: racha visual y puesto de snacks (1.6)

Diseño: `docs/superpowers/specs/2026-12-24-reto-semanal-y-racha-design.md`. Ejecución: en la misma sesión, prueba primero.

1. **El reto diario ya no da piezas.** Regresar `progress`, `roster`, torneo y taller a como estaban antes de las
   piezas de regalo (nunca se publicó en Cloudflare, no hay guardados que cuidar).
2. **Racha** (`save/daily.ts`): `moodAt(d, hoy)` → `on | off | sad`; `weekAt(d, hoy)` → lunes a domingo;
   `recordChallenge` devuelve `fresh` (primera vez del día) y `milestone` (7, 30, 100 o nada).
3. **Pantalla:** tres fuegos en pixel art, número, semana y festejo; el botón del menú muestra fuego y número.
4. **Puesto de snacks** (`render/snackView.ts`): gradas, público, carrito con toldo, palomitas y bebidas;
   el robot a la izquierda y la tarjeta a la derecha, como en el taller.
5. **Probar** en 667×320, computadora y celular parado, en español e inglés.
