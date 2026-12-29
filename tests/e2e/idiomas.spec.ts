import { expect, test, type Page } from '@playwright/test';

// Los dos idiomas en un celular acostado chico (667×320): nada tapado ni fuera de la pantalla, y
// cambiar de idioma no pierde el avance.

test.use({ viewport: { width: 667, height: 320 } });
test.beforeEach(({}, info) => test.skip(info.project.name !== 'desktop-chrome', 'basta con un navegador'));

/** Abre el juego en el idioma dado, como si ya estuviera elegido, y pasa la bienvenida. */
async function open(page: Page, language?: 'es' | 'en'): Promise<void> {
  if (language) {
    await page.addInitScript((lang) => {
      localStorage.setItem('ringblock.settings', JSON.stringify({ version: 1, settings: { language: lang } }));
    }, language);
  }
  // El tutorial tiene su propia prueba: aquí ya está visto.
  await page.addInitScript(() => {
    if (!localStorage.getItem('ringblock.progress')) localStorage.setItem('ringblock.progress', JSON.stringify({ version: 1, progress: { tutorial: 1 } }));
  });
  await page.goto('/?tactil=1');
  await page.locator('#intro-play').click();
}

const go = (page: Page, state: string) =>
  page.evaluate((name) => {
    const hooks = window.__THREE_GAME_TEST_HOOKS__!;
    hooks.setState(name);
    hooks.advanceFrames!(90);
  }, state);

/** Partes del título que alguna tarjeta tapa. */
const covered = (page: Page) =>
  page.evaluate(() => {
    const shown = (selector: string) => [...document.querySelectorAll(selector)].filter((e) => e.getClientRects().length);
    return shown('.select-head > *').flatMap((part) =>
      shown('.pick')
        .filter((card) => {
          const a = part.getBoundingClientRect();
          const b = card.getBoundingClientRect();
          return Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
        })
        .map(() => part.textContent!.trim()),
    );
  });

/** Abre Configuración desde el estadio. */
async function openSettings(page: Page, station: string): Promise<void> {
  await go(page, 'island');
  await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#station-name')).toHaveText(station);
  await page.locator('#station-enter').click();
}

const beaten = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('ringblock.progress')!).progress.beaten as number);

for (const language of ['es', 'en'] as const) {
  test(`en ${language}, las tarjetas no tapan los títulos`, async ({ page }) => {
    await open(page, language);
    for (const state of ['garage', 'select']) {
      await go(page, state);
      await expect.poll(() => covered(page), state).toEqual([]);
    }
  });

  test(`en ${language}, guardar y borrar un robot se puede sin salirse de la pantalla`, async ({ page }) => {
    await open(page, language);
    await go(page, 'garage');
    const garage = page.locator('#garage');
    await garage.locator('.save').click();
    const formButtons = garage.locator('.garage-card :is(.save-form, .ws-actions) button:visible');
    for (const button of await formButtons.all()) {
      const box = (await button.boundingBox())!;
      expect(box.y + box.height, await button.innerText()).toBeLessThanOrEqual(320);
    }
    await garage.locator('.save-form input').fill('Prueba');
    await garage.locator('.save-form input').press('Enter');

    const remove = garage.locator('.remove');
    await remove.click();
    await expect(remove).toHaveText(language === 'es' ? '¿Seguro?' : 'Sure? Delete');
    const box = (await remove.boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(320);
    await remove.click();
    await expect(remove).toBeHidden();
  });

  test(`en ${language}, el encabezado del torneo cabe en un renglón`, async ({ page }) => {
    await open(page, language);
    await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setProgress!(5));
    await go(page, 'tournament-pro');
    await page.locator('.tour-phases button').first().click();
    for (const selector of ['#tour-title', '#tournament button.back', '.tour-progress']) {
      const lines = await page.locator(selector).evaluate((el) => {
        const s = getComputedStyle(el);
        const inner = el.getBoundingClientRect().height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom) - parseFloat(s.borderTopWidth) - parseFloat(s.borderBottomWidth);
        return inner / (parseFloat(s.fontSize) * 1.35);
      });
      expect(lines, selector).toBeLessThan(1.6);
    }
  });
}

test('cambiar de idioma recarga y conserva el avance', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await open(page);
  await page.evaluate(() => window.__THREE_GAME_TEST_HOOKS__!.setProgress!(3));
  const first = await page.locator('html').getAttribute('lang');
  const other = first === 'es' ? 'en' : 'es';
  await openSettings(page, first === 'es' ? 'Configuración' : 'Settings');
  await page.locator('#set-language').selectOption(other);
  await expect(page.locator('html')).toHaveAttribute('lang', other);
  expect(await beaten(page)).toBe(3);
});

test('sin poder guardar, el idioma se puede cambiar igual', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new Error('bloqueado');
    };
  });
  await open(page);
  await page.locator('#tut-skip').click(); // sin guardado, para el juego es la primera vez
  const first = await page.locator('html').getAttribute('lang');
  const other = first === 'es' ? 'en' : 'es';
  await openSettings(page, first === 'es' ? 'Configuración' : 'Settings');
  await page.locator('#set-language').selectOption(other);
  await expect(page.locator('html')).toHaveAttribute('lang', other);
  await expect(page).toHaveURL(new RegExp(`idioma=${other}`));
});
