# Dudas y quejas: plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, en esta misma sesión (el autor pidió no usar agentes extra).

**Goal:** Un botón en el estadio abre preguntas frecuentes y un mensaje privado; los mensajes se leen en una página aparte de solo lectura.

**Architecture:** El Worker del juego atiende además `POST /api/mensajes` y guarda en D1. Un segundo Worker muestra los mensajes, detrás de Cloudflare Access, y vuelve a comprobar el pase. En desarrollo, un complemento de Vite usa el mismo código con `node:sqlite` en memoria.

**Tech Stack:** TypeScript, Vite, Vitest, Cloudflare Workers y D1. Sin dependencias nuevas (el pase se comprueba con WebCrypto).

**Spec:** `docs/superpowers/specs/2026-12-24-dudas-y-quejas-design.md`

## Global Constraints

- Texto de 1 a 300 letras; tipos `duda` y `queja`; tope de 200 al día; se borran a los 180 días.
- No se guarda nombre, correo, IP ni identificador del aparato.
- Lo visible en el juego va en `src/i18n/texts.ts` (es y en). Sin emojis. Sin el nombre del autor en lo publicado.
- El botón mide 56 × 44, igual que `#controls-button`.
- Desde desarrollo nunca se manda a producción.
- No se publica, ni se crea nada en Cloudflare, sin permiso. El bloque `d1_databases` se agrega cuando exista la base.

## Review Focus

- Escribir `W A S D F L M`, `Enter` o `Esc` en el texto no mueve el robot ni entra a una estación (Task 2, navegador).
- Dos toques seguidos en «Enviar» mandan un solo mensaje (Task 2, navegador).
- Texto con etiquetas HTML, saltos de línea y símbolos se muestra tal cual, sin ejecutarse (Task 3, prueba).
- Sin red o con el servidor caído, el texto no se pierde y se avisa (Task 2, prueba).
- Cuerpo enorme, que no es JSON o con campos de otro tipo: 400 y nada guardado (Task 1, prueba).

---

### Task 1: Guardar mensajes

**Files:** Create `server/mensajes.ts`, `server/memoryDb.ts`, `server/juego.ts`; Test `tests/rules/mensajes.test.ts`; Modify `tsconfig.json` (incluir `server`).

**Interfaces — Produces:**
- `interface Db { prepare(sql: string): Statement }`, `Statement { bind(...v: unknown[]): Statement; run(): Promise<unknown>; first<T>(): Promise<T | null>; all<T>(): Promise<{ results: T[] }> }`
- `type NewMessage = { kind: 'duda' | 'queja'; text: string; lang: 'es' | 'en'; version: string; touch: boolean }`
- `parseMessage(raw: string): NewMessage | null` (rechaza más de 2000 caracteres de cuerpo)
- `scrub(text: string): string` (correos y 7 o más dígitos con separadores → `[quitado]`)
- `saveMessage(db: Db, msg: NewMessage, now: Date): Promise<'ok' | 'full'>` (crea la tabla si falta)
- `purgeOld(db: Db, now: Date): Promise<void>`
- `listMessages(db: Db): Promise<Row[]>` (200, nuevos primero; sin tabla: `[]`), `Row = { creado: string; tipo: string; texto: string; idioma: string; version: string; tactil: number }`
- `memoryDb(): Promise<Db>`
- `handle(request: Request, env: { DB?: Db; LIMITE?: { limit(o: { key: string }): Promise<{ success: boolean }> } }, now: Date): Promise<Response>`

- [ ] Prueba: cuerpo válido → 201 y una fila; `''`, 301 letras, tipo `otro`, no JSON, 3000 caracteres → 400 y cero filas; `scrub` de un correo y de `55 1234 5678`; «10.0 s el 24/12/2026» no cambia; el mensaje 201 del día → 503; limitador que dice no → 429; sin `DB` → 503; `OPTIONS` → 204; `GET` → 405; otra ruta → 404; `access-control-allow-origin: *`; `purgeOld` borra lo de hace 181 días y deja lo de hace 179.
- [ ] Correr `npx vitest run tests/rules/mensajes.test.ts`: falla porque no existe.
- [ ] Escribir los tres archivos. `juego.ts` exporta por defecto `{ fetch, scheduled }`; `scheduled` llama a `purgeOld`. La llave del limitador es `cf-connecting-ip` y no se guarda.
- [ ] Prueba en verde; commit.

### Task 2: Botón y pantalla

**Files:** Create `src/feedback/send.ts`, `src/ui/helpPanel.ts`, `server/dev.ts`; Modify `index.html`, `src/styles.css`, `src/i18n/texts.ts`, `src/game/Game.ts`, `vite.config.ts`, `tsconfig.json` (`resolveJsonModule`); Test `tests/rules/send.test.ts`.

**Interfaces — Consumes:** `handle`, `memoryDb`, `NewMessage`. **Produces:**
- `messagesUrl(dev: boolean): string` (`/api/mensajes` o `${PUBLIC_URL}api/mensajes`)
- `sendMessage(msg: NewMessage, url: string, fetcher?: typeof fetch): Promise<'sent' | 'wait' | 'failed'>` (`content-type: text/plain`, espera máxima 10 s)
- `class HelpPanel { constructor(root: Document, send: (kind, text) => Promise<SendResult>); get isOpen(): boolean; dispose(): void }`
- `mensajesDev(): Plugin` (rutas `/api/mensajes` y, desde Task 3, `/buzon`)

- [ ] Prueba: 201 → `sent`; 429 → `wait`; 503 y error de red → `failed`; la URL de desarrollo es relativa y la publicada empieza con `PUBLIC_URL`. Ver que falla.
- [ ] `#help-button` dentro de `#island-ui`; `#help` como `.overlay` con `.panel`. Preguntas con `<details name="faq">`; «¿Cómo embisto?» tiene un párrafo para `body.touch` y otro para teclado. Mientras está abierto, un `keydown` en `window` en fase de captura detiene la propagación y cierra con `Escape`; «Enviar» se desactiva mientras envía o si el texto está vacío.
- [ ] Prueba en verde; `npm run build`.
- [ ] Navegador, 844×390 táctil y computadora, es y en: abrir, teclear `wasdflm` y `Enter`, enviar, doble clic, `Esc`; revisar que solo llegó un mensaje. Commit.

### Task 3: Página para leer

**Files:** Create `server/access.ts`, `server/buzon.ts`, `server/buzon.wrangler.jsonc`; Modify `server/dev.ts`; Test `tests/rules/buzon.test.ts`.

**Interfaces — Consumes:** `Db`, `listMessages`, `Row`. **Produces:**
- `verifyAccess(token: string | null, config: { teamDomain: string; aud: string }, keys: () => Promise<JsonWebKey[]>, now: Date): Promise<{ email: string } | null>`
- `renderPage(rows: Row[]): string`
- `handle(request: Request, env: { DB?: Db; TEAM_DOMAIN?: string; POLICY_AUD?: string; CORREO?: string }, now: Date, keys?): Promise<Response>`

- [ ] Prueba (con un par de llaves RSA creado en la prueba): pase válido con el correo correcto → 200 con el texto; sin pase, firma de otra llave, vencido, `aud` distinto, emisor distinto, `alg: none`, correo distinto y configuración faltante → 403 sin ningún mensaje; `POST` → 405; `<script>` sale escapado; cabeceras `cache-control: no-store`, `x-robots-tag: noindex` y CSP `default-src 'none'`; la página no tiene `<form>`, `<button>` ni `<script>`. Ver que falla.
- [ ] Escribir: solo `RS256`, se revisan `iss`, `aud`, `exp`, `nbf` y `email === CORREO`; llaves de `${TEAM_DOMAIN}/cdn-cgi/access/certs`. Configuración del Worker: `workers_dev: true`, `preview_urls: false`.
- [ ] Prueba en verde; ver `/buzon` en el navegador de desarrollo. Commit.

### Task 4: Configuración y documentos

**Files:** Modify `wrangler.jsonc`, `ARQUITECTURA.md`, `CHANGELOG.md`, `docs/como-jugar.md`; Create `docs/buzon.md`.

- [ ] `wrangler.jsonc`: `main: server/juego.ts`, cron diario y `ratelimits` `LIMITE` (3 por 60 s).
- [ ] `docs/buzon.md`: los pasos del autor, uno por uno (Zero Trust con tarjeta, dos pasos, base D1, segundo Worker, Access, los tres secretos) y el bloque `d1_databases` que se agrega al publicar.
- [ ] `CHANGELOG.md` «1.11.0 — sin publicar»; nota en `ARQUITECTURA.md` §9 con lo que quedó sin probar.
- [ ] `npm run build`, commit y `git push`.
