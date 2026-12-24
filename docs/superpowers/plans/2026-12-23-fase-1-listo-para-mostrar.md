# Fase 1 «Listo para mostrar» (1.5) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** publicar el juego con su nombre definitivo, en español e inglés, con los atajos de prueba cerrados y en su dirección nueva de Cloudflare.

**Architecture:** los textos viven en `src/i18n/texts.ts` (español e inglés) y el resto del código los pide con `t()`. `index.html` marca sus textos con `data-i18n`. Las reglas (`src/rules/`) no cambian.

**Tech Stack:** TypeScript, Vite, Vitest (sin DOM), Three.js. Sin dependencias nuevas. Cloudflare Workers Builds para publicar.

**Spec:** `docs/superpowers/specs/2026-12-23-fase-1-listo-para-mostrar-design.md`

## Global Constraints

- Rama `version-1.5`. Commits en español, con `Co-Authored-By: Claude Sonnet 5.6 <noreply@anthropic.com>`, y `git push` tras cada tarea. No se agrega `referencias/`.
- No se instala nada ni se agregan dependencias. Modelos y música no cambian.
- Algunos archivos usan CRLF: conservar el fin de línea de cada uno.
- Cada tarea anota una línea en `ARQUITECTURA.md` §9 y, si la nota el jugador, en `CHANGELOG.md` (1.5.0).
- Cada tarea termina con `npm run build` en verde.
- No cambian las claves `ringblock.progress` ni `ringblock.settings`, ni el nombre del repositorio.
- Publicar (unir a `main`, etiquetar, cambiar la página vieja) requiere permiso de Marco cada vez.
- Se traducen todos los textos del jugador; no los nombres de rivales ni de Brick/Speedy/Titan, ni el panel de admin.
- Inglés, mismo término siempre: Embestir = Ram · Asalto = Round · Carga = Charge · Taller = Workshop · Torneo = Tournament · Carcasa = Body · Motores = Motors · Llantas = Wheels · Cuchilla central = Front blade · Cuchillas laterales = Side blades · Pintura = Paint · Clásico = Classic · Arcade = Arcade · Jugador = Player · Computadora = Computer. Frases cortas, que un niño entienda.

## Review Focus

- Guardado de la 1.4.1 (opciones sin `language`, progreso existente): queda en Automático y no se pierde nada. → Tarea 2.
- Idioma del aparato que no es español ni inglés, o no informado: inglés. → Tarea 2.
- Nombre de combinación escrito por el jugador con `{`, `<` o `$&`: se ve tal cual. → Tarea 2.
- Textos en inglés más largos que el espacio en un celular de 667×320: nada cortado ni encimado. → Tarea 5.
- `?admin=1` en un dominio que imita una dirección local (`10.ejemplo.com`): no abre nada. → Tarea 1.

## Orden

Las tareas 1 a 5 no dependen del nombre. La 6 espera a que Marco lo elija; las 7 y 8 van después.

---

### Task 1: Cerrar los atajos de prueba

**Files:**
- Modify: `src/ui/adminPanel.ts`, `src/game/Game.ts` (≈ línea 373)
- Test: `tests/rules/admin.test.ts`

**Interfaces:**
- Produces: `isLocalHost(hostname: string): boolean`, `adminAllowed(dev, hostname, search): boolean`, `hooksAllowed(dev: boolean, hostname: string, search: string): boolean`.

- [ ] **Step 1: Pruebas que fallan**

```ts
it('solo las direcciones de la casa son locales', () => {
  for (const h of ['localhost', '127.0.0.1', '[::1]', '192.168.1.20', '10.0.0.5', '172.16.0.1', '172.31.255.1']) expect(isLocalHost(h), h).toBe(true);
  for (const h of ['juego.estudio.workers.dev', 'marcoguereca.github.io', '10.ejemplo.com', '192.168.1.1.nip.io', '172.32.0.1', '8.8.8.8']) expect(isLocalHost(h), h).toBe(false);
});
it('en una dirección publicada no abren ni el panel ni los atajos', () => {
  expect(adminAllowed(false, 'juego.estudio.workers.dev', '?admin=1')).toBe(false);
  expect(hooksAllowed(false, 'juego.estudio.workers.dev', '?pruebas=1')).toBe(false);
});
it('en local abren con su parámetro, y al programar siempre', () => {
  expect(hooksAllowed(false, '127.0.0.1', '?pruebas=1')).toBe(true);
  expect(hooksAllowed(false, '127.0.0.1', '')).toBe(false);
  expect(hooksAllowed(true, 'localhost', '')).toBe(true);
});
```

- [ ] **Step 2:** `npx vitest run tests/rules/admin.test.ts` → FAIL (`isLocalHost` no existe).
- [ ] **Step 3:** Implementar las tres funciones (IPv4 completa con ancla de inicio y fin) y usar `hooksAllowed` en `Game.ts`. Actualizar los comentarios que hablan de `github.io`.
- [ ] **Step 4:** La misma orden → PASS.
- [ ] **Step 5:** Commit `Atajos de prueba solo en direcciones locales`.

### Task 2: Base de idiomas y ajuste en Configuración

**Files:**
- Create: `src/i18n/texts.ts`, `src/i18n/index.ts`, `tests/rules/i18n.test.ts`
- Modify: `src/save/settings.ts`, `src/ui/settingsPanel.ts`, `src/main.ts`, `src/game/Game.ts`, `index.html` (solo el control de idioma), `playwright.config.ts`

**Interfaces:**
- Produces:
  - `save/settings.ts`: `type LanguageSetting = 'auto' | 'es' | 'en'`; `Settings.language` (por defecto `'auto'`; valor raro → `'auto'`; `SETTINGS_VERSION` sigue en 1).
  - `i18n/texts.ts`: `const es = { 'clave.punteada': '…' }`; `const en: Record<keyof typeof es, string>`. Variables como `{name}`.
  - `i18n/index.ts`: `type Lang = 'es' | 'en'`; `type TextKey = keyof typeof es`; `resolveLang(setting: LanguageSetting, navLang: string | undefined): Lang`; `setLang(lang: Lang): void`; `getLang(): Lang`; `t(key: TextKey, vars?: Record<string, string | number>): string`; `applyTexts(root: ParentNode): void`.
  - `SettingsPanel.open(onClose?: () => void, languageLocked?: boolean)`.

`applyTexts` pone `t(key)` como `innerHTML` en cada `[data-i18n]` (texto propio, nunca del jugador) y, para `data-i18n-attr="aria-label:clave;title:clave"`, pone esos atributos. No se llama a `t()` al cargar un módulo, solo dentro de funciones.

- [ ] **Step 1: Pruebas que fallan**

```ts
it('elige el idioma', () => {
  expect(resolveLang('auto', 'es-MX')).toBe('es');
  expect(resolveLang('auto', 'en-US')).toBe('en');
  expect(resolveLang('auto', 'fr-FR')).toBe('en');
  expect(resolveLang('auto', undefined)).toBe('en');
  expect(resolveLang('es', 'en-US')).toBe('es');
});
it('un guardado de la 1.4.1 queda en automático y conserva lo demás', () => {
  const s = sanitizeSettings({ masterVolume: 30, quality: 'baja' });
  expect([s.language, s.masterVolume, s.quality]).toEqual(['auto', 30, 'baja']);
  expect(sanitizeSettings({ language: 'fr' }).language).toBe('auto');
});
it('los dos idiomas están completos y con las mismas variables', () => {
  expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort());
  const vars = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();
  for (const k of Object.keys(es) as TextKey[]) {
    expect(es[k], k).not.toBe('');
    expect(en[k], k).not.toBe('');
    expect(vars(en[k]), k).toEqual(vars(es[k]));
  }
});
it('lo que escribe el jugador se ve tal cual', () => {
  setLang('es');
  expect(t('workshop.saved', { name: '{n}<b>$&' })).toContain('{n}<b>$&');
});
```

- [ ] **Step 2:** `npx vitest run tests/rules/i18n.test.ts` → FAIL (no existe `src/i18n`).
- [ ] **Step 3:** Implementar. `t` reemplaza en una sola pasada, con función de reemplazo. Primeras claves: las del control de idioma y `workshop.saved`.
- [ ] **Step 4:** Control `#set-language` en el grupo Imagen de Configuración, con la etiqueta fija «Idioma / Language» y opciones Automático, Español, English. `main.ts`: antes de crear `Game`, `setLang(resolveLang(…, navigator.language))`, `document.documentElement.lang` y `applyTexts(document)`. En `Game`, si tras un cambio `resolveLang(…) !== getLang()`, guardar y `location.reload()`. Abierto desde la pausa, `languageLocked = true`: el control se oculta y «Valores por defecto» conserva el idioma.
- [ ] **Step 5:** `playwright.config.ts`: `use.locale: 'es-MX'`, para que el robot probador siga viendo español.
- [ ] **Step 6:** `npm run build` → PASS. En el navegador: cambiar a English desde el menú recarga y el control lo recuerda; desde la pausa no aparece.
- [ ] **Step 7:** Commit `Idiomas: base y ajuste en Configuración`.

### Task 3: Textos fijos de la página

**Files:**
- Modify: `index.html`, `src/i18n/texts.ts`
- Test: `tests/rules/i18nHtml.test.ts`

**Interfaces:**
- Consumes: `applyTexts`, `es`.

- [ ] **Step 1: Prueba que falla.** Lee `index.html` como texto y lo recorre con una pila de etiquetas (sin librerías). Asegura:
  - `'todo texto visible tiene clave'`: cada texto con letras tiene un antepasado con `data-i18n`. Se ignoran `script`, `svg`, `kbd`, `title`, textos sin letras y `['Arcade', 'Battle Royale', 'RingBlock']`.
  - `'todo aria-label, title y placeholder tiene clave'`: el atributo aparece en el `data-i18n-attr` de su elemento.
  - `'las claves usadas existen'`: cada clave de ambos atributos está en `es`.
- [ ] **Step 2:** `npx vitest run tests/rules/i18nHtml.test.ts` → FAIL, con la lista de textos sin clave.
- [ ] **Step 3:** Marcar `index.html` y agregar las claves. El valor incluye los `<kbd>` del elemento; donde el código escribe `button.firstChild.textContent` (revancha, pelear, listo), el valor empieza con texto. Los elementos que el código rellena (`#station-name`, `#tour-name`, `#tour-num`…) quedan vacíos.
- [ ] **Step 4:** `npm run build` → PASS; en el navegador en inglés, pausa, configuración y controles salen en inglés.
- [ ] **Step 5:** Commit `Idiomas: textos fijos de la página`.

### Task 4: Nombres que vienen de los datos

**Files:**
- Create: `src/i18n/names.ts`, `tests/rules/i18nNames.test.ts`
- Modify: `src/data/{environments,tournament,paints,parts,robots,ai,arenas}.ts` (quitar los textos), `src/render/islandView.ts`, `src/ui/{partText,robotBars}.ts`, `src/save/roster.ts`, quienes los leen (`Game.ts`, `selectScreen`, `tournamentScreen`, `workshopScreen`, `adminPanel`, `hud`), `tests/rules/{parts,progress,island}.test.ts`

**Interfaces:**
- Produces (`i18n/names.ts`, todas devuelven el texto del idioma actual): `envName(id)`, `envTip(id): string | undefined` (solo lugares con peligro), `phaseName(id)`, `rivalBlurb(id)`, `paintName(id)`, `slotName(slot, short?: boolean)`, `partName(source, slot)` (para Brick, Speedy y Titan, su nombre), `robotTagline(id)`, `levelName(id)`, `stationName(id)`.
- Claves: `env.<id>.name`, `env.<id>.tip`, `phase.<id>`, `rival.<id>.blurb`, `paint.<id>`, `slot.<id>`, `slot.<id>.short`, `part.<rival>.<slot>`, `robot.<id>.tagline`, `level.<id>`, `station.<id>`. Armadas con plantillas de texto, para que TypeScript avise si falta una.

- [ ] **Step 1: Pruebas que fallan**

```ts
it.each(['es', 'en'] as const)('todo nombre existe en %s', (lang) => {
  setLang(lang);
  for (const id of Object.keys(ENVIRONMENTS) as EnvironmentId[]) expect(envName(id), id).toBeTruthy();
  for (const id of RIVAL_IDS) {
    expect(rivalBlurb(id), id).toBeTruthy();
    for (const slot of DROPS[id]) expect(partName(id, slot), `${id} ${slot}`).toBeTruthy();
  }
  for (const s of STATIONS) expect(stationName(s.id), s.id).toBeTruthy();
});
it('cambia con el idioma, aunque el módulo ya esté cargado', () => {
  setLang('es');
  expect(slotName('carcasa')).toBe('Carcasa');
  setLang('en');
  expect(slotName('carcasa')).toBe('Body');
});
```

- [ ] **Step 2:** `npx vitest run tests/rules/i18nNames.test.ts` → FAIL.
- [ ] **Step 3:** Implementar, pasar los textos a `texts.ts` y describir las piezas (`partText.ts`) y las barras (`robotBars.ts`) con `t()`. Las pruebas viejas que leían `PART_NAMES`, `.name` de fases o de estaciones usan las funciones nuevas; las que comparan frases fijan `setLang('es')`.
- [ ] **Step 4:** `npm run build` → PASS.
- [ ] **Step 5:** Commit `Idiomas: lugares, piezas, pinturas y rivales`.

### Task 5: Mensajes del juego y revisión en inglés

**Files:**
- Modify: `src/game/Game.ts`, `src/ui/{hud,selectScreen,tournamentScreen,workshopScreen,islandScreen,settingsPanel,royaleMenu,prizeScreen}.ts`, `src/save/roster.ts`, `src/render/{tourView,robotView}.ts`, `src/styles.css` (solo si algo no cabe)
- Test: `tests/rules/i18nScan.test.ts`

- [ ] **Step 1: Prueba que falla.** Recorre `src/**/*.ts` salvo `src/i18n/`, `src/ui/adminPanel.ts`, `src/gallery.ts` y `src/data/music.ts`; quita comentarios; junta los textos entre comillas o plantillas que no estén en una línea con `throw new Error`. Falla si alguno tiene `/[áéíóúñ¡¿]/i` o la palabra `/\b(Volver|Listo|Salir|Jugar|Jugador|Revancha|Guardar|Borrar|Premio|Taller|Torneo|Piezas|Pintura|Asalto|Gana|Rival|Menú)\b/`; muestra `archivo:línea`.
- [ ] **Step 2:** `npx vitest run tests/rules/i18nScan.test.ts` → FAIL, con la lista.
- [ ] **Step 3:** Pasar cada uno a `texts.ts`. Singular y plural, en claves separadas. La etiqueta `J1` es `P1` en inglés.
- [ ] **Step 4:** `npm run build` → PASS.
- [ ] **Step 5:** Revisión en el navegador a 667×320 con `?tactil=1&pruebas=1`, en inglés y en español: bienvenida, estadio, torneo (dos países), elegir robot, pelea con aviso de lugar, fin de partida, premio, taller, Battle Royale, pausa y configuración. En cada una, ningún texto cortado ni encimado (comprobar `scrollWidth <= clientWidth` en tarjetas y botones) y consola sin errores. Dejar progreso en 2 y la ventana en escritorio.
- [ ] **Step 6:** Commit `Idiomas: mensajes del juego`.

### Task 6: Nombre nuevo (espera la elección de Marco)

**Files:**
- Modify: `index.html`, `src/i18n/texts.ts`, `public/manifest.webmanifest`, `public/como-funciona.html`, `src/gallery.ts`, `README.md`, `docs/{README,como-jugar,reglas,codigo}.md`, `CLAUDE.md` si lo nombra
- Test: `tests/rules/i18nHtml.test.ts`

- [ ] **Step 1: Prueba que falla:** `'no queda el nombre viejo'`: `index.html`, el manifiesto y los valores de `es` y `en` no contienen `RingBlock`; `PROGRESS_KEY` sigue siendo `ringblock.progress` y `SETTINGS_KEY`, `ringblock.settings`. Actualizar la lista de textos ignorados con el nombre nuevo.
- [ ] **Step 2:** `npx vitest run tests/rules/i18nHtml.test.ts` → FAIL.
- [ ] **Step 3:** Cambiar el nombre. La descripción del manifiesto queda en los dos idiomas. No se toca el historial (`CHANGELOG.md`, `ARQUITECTURA.md` §9).
- [ ] **Step 4:** `npm run build` → PASS; portada y bienvenida muestran el nombre nuevo y caben a 667×320.
- [ ] **Step 5:** Commit `Nombre nuevo del juego`.

### Task 7: Publicar la 1.5.0 y conectar Cloudflare

**Files:**
- Create: `wrangler.jsonc`, `.node-version` (`24`)
- Modify: `package.json`, `package-lock.json`, `CHANGELOG.md`, `docs/versiones.md`, `README.md`

`wrangler.jsonc`: `name` = nombre nuevo en minúsculas (igual al del Worker en Cloudflare), `compatibility_date: "2026-12-23"`, `assets.directory: "./dist"`.

- [ ] **Step 1:** Confirmar en la documentación de Cloudflare el uso comercial del plan gratuito y los límites de Workers Builds; decirle a Marco lo que se encuentre.
- [ ] **Step 2:** Poner la versión 1.5.0 y sus notas; `npm run build` → PASS; commit `Versión 1.5.0`.
- [ ] **Step 3:** **Pedir permiso**, unir a `main`, etiquetar `v1.5.0`, `git push`; comprobar que GitHub Actions termina y la página vieja carga.
- [ ] **Step 4:** La dirección nueva **no debe llevar el nombre ni el correo de Marco** (pedido suyo, 2026-12-24): al crear la cuenta, el subdominio `workers.dev` es un apodo de estudio y el Worker se llama `mini-rumble`. Marco crea su cuenta (apodo de estudio), y en Workers conecta este repositorio, solo este: rama de producción `main`, construir `npm run build`, publicar `npx wrangler deploy`, sin publicar otras ramas. Claude lo guía; no escribe contraseñas ni acepta términos por él.
- [ ] **Step 5:** Comprobar la dirección nueva: carga, consola sin errores, `?admin=1` y `?pruebas=1` no hacen nada. Marco la prueba en su celular (sonido, avance al recargar, inglés).

### Task 8: Aviso en la dirección vieja (1.5.1)

**Files:**
- Create: `mudanza/index.html`
- Modify: `.github/workflows/publicar.yml`, `CHANGELOG.md`, `docs/versiones.md`, `README.md`, `package.json`, `package-lock.json`
- Test: `tests/rules/mudanza.test.ts`

- [ ] **Step 1: Prueba que falla:** `mudanza/index.html` contiene «Nos mudamos», «We moved» y un enlace a la dirección nueva (la que dio Cloudflare), y no tiene `<script`.
- [ ] **Step 2:** `npx vitest run tests/rules/mudanza.test.ts` → FAIL.
- [ ] **Step 3:** Página sola, con sus estilos dentro, legible en celular. En el flujo, `upload-pages-artifact` sube `mudanza` en vez de `dist`; las pruebas siguen igual.
- [ ] **Step 4:** `npm run build` → PASS; commit `Aviso de mudanza en la dirección vieja`.
- [ ] **Step 5:** **Pedir permiso**, unir a `main`, etiquetar `v1.5.1`, `git push`; comprobar que la dirección vieja muestra el aviso, el botón lleva a la nueva y la nueva sigue funcionando.
