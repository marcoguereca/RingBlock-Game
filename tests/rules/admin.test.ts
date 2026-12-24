import { describe, expect, it } from 'vitest';
import { adminAllowed, hooksAllowed, isLocalHost } from '../../src/ui/adminPanel';

describe('panel de admin', () => {
  it('en la página publicada no aparece, aunque se escriba ?admin=1', () => {
    expect(adminAllowed(false, 'marcoguereca.github.io', '?admin=1')).toBe(false);
  });

  it('en la computadora y en la prueba del celular aparece con ?admin=1', () => {
    expect(adminAllowed(false, '127.0.0.1', '?admin=1')).toBe(true);
    expect(adminAllowed(false, '192.168.1.20', '?admin=1')).toBe(true);
    expect(adminAllowed(false, '192.168.1.20', '')).toBe(false);
  });

  it('al programar aparece siempre', () => {
    expect(adminAllowed(true, 'localhost', '')).toBe(true);
  });
});

describe('direcciones locales', () => {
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
});
