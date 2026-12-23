import { describe, expect, it } from 'vitest';
import { adminAllowed } from '../../src/ui/adminPanel';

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
