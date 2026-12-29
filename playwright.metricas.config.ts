import { defineConfig, devices } from '@playwright/test';

// Las pruebas de las métricas: el juego con claves de mentira y sin salida a internet.
const PORT = 5189;

export default defineConfig({
  testDir: './tests/metricas',
  // Uno a la vez, como en playwright.config.ts: varios WebGL juntos se estorban.
  workers: 1,
  timeout: 60_000,
  expect: {
    timeout: 5_000,
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    locale: 'es-MX',
    // La zona decide si se mide.
    timezoneId: 'America/Mexico_City',
    // Aunque una petición se escape de la prueba, no encuentra a dónde ir.
    launchOptions: { args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] },
  },
  webServer: {
    command: `npx vite --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    // Uno ya abierto no tendría las claves de mentira.
    reuseExistingServer: false,
    timeout: 20_000,
    env: { VITE_GA_KEY: 'a'.repeat(32), VITE_GA_SECRET: 'b'.repeat(40) },
  },
  projects: [
    {
      name: 'desktop-chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chromium', viewport: { width: 1280, height: 720 } },
    },
  ],
});
