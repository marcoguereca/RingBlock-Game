import { describe, expect, it } from 'vitest';
import { arrivalOf, canMeasure, placeOf } from '../../src/metrics/rules';

// De dónde llega la gente y cuándo se permite medir. Un error aquí ensucia las cifras o mide a quien no se debe.

const HOST = 'mini-rumble.gema-studio.workers.dev';
const from = (search: string, referrer = '', host = HOST) => arrivalOf(search, referrer, host);

describe('de dónde llega', () => {
  it('el enlace propio manda, con o sin número', () => {
    expect(from('?de=tiktok-3')).toEqual({ source: 'tiktok', link: 'tiktok-3' });
    expect(from('?de=youtube')).toEqual({ source: 'youtube', link: 'youtube' });
    expect(from('?de=compartir', 'https://www.tiktok.com/')).toEqual({ source: 'compartir', link: 'compartir' });
  });

  it('un enlace inventado cuenta como «otro» y no se guarda', () => {
    for (const bad of ['?de=marco', '?de=tiktok-9999', '?de=TIKTOK', '?de=<b>', '?de=', '?de=directo']) {
      expect(from(bad)).toEqual({ source: 'otro', link: null });
    }
  });

  it('sin enlace, por la página anterior', () => {
    expect(from('', 'https://www.tiktok.com/')).toEqual({ source: 'tiktok', link: null });
    expect(from('', 'https://l.instagram.com/').source).toBe('instagram');
    expect(from('', 'https://youtu.be/x').source).toBe('youtube');
    expect(from('', 'https://m.facebook.com/').source).toBe('facebook');
    expect(from('', 'https://www.google.com.mx/').source).toBe('buscador');
    expect(from('', 'https://www.bing.com/').source).toBe('buscador');
    expect(from('', 'https://duckduckgo.com/').source).toBe('buscador');
    expect(from('', 'https://gema-studio.itch.io/mini-rumble').source).toBe('itch');
    expect(from('', '', 'html-classic.itch.zone').source).toBe('itch');
    expect(from('', 'https://notiktok.com/').source).toBe('otro');
    expect(from('', 'https://google.ejemplo.com/').source).toBe('otro');
    expect(from('').source).toBe('directo');
  });

  it('volver de iniciar sesión, o recargar, no es llegar de otro lado', () => {
    for (const back of ['https://accounts.google.com/', 'https://github.com/', `https://${HOST}/`]) {
      expect(from('', back).source).toBe('directo');
    }
    expect(from('', 'http://127.0.0.1:5188/', '127.0.0.1:5188').source).toBe('directo');
  });
});

describe('página anterior ilegible', () => {
  it('no rompe nada y cuenta como llegada directa', () => {
    expect(from('', 'no es url')).toEqual({ source: 'directo', link: null });
  });
});

describe('dónde se juega', () => {
  it('itch, instalada o web', () => {
    expect(placeOf('html.itch.zone', false)).toBe('itch');
    expect(placeOf(HOST, true)).toBe('instalada');
    expect(placeOf(HOST, false)).toBe('web');
  });
});

describe('cuándo se mide', () => {
  const ok = { key: 'a'.repeat(32), secret: 'b'.repeat(40), storage: true, timeZone: 'America/Mexico_City', optedOut: false };

  it('con claves, guardado, permiso y fuera de Europa', () => {
    expect(canMeasure(ok)).toBe(true);
  });

  it('si falta algo, no', () => {
    for (const no of [{ key: '' }, { secret: 'corta' }, { storage: false }, { optedOut: true }, { timeZone: '' }, { timeZone: 'UTC' }, { timeZone: 'Etc/GMT+1' }]) {
      expect(canMeasure({ ...ok, ...no })).toBe(false);
    }
  });

  it('ni en Europa ni en Reino Unido, tampoco en sus islas y territorios', () => {
    for (const timeZone of ['Europe/Madrid', 'Europe/London', 'Atlantic/Canary', 'Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Reykjavik', 'Atlantic/Faroe', 'Atlantic/Faeroe', 'Arctic/Longyearbyen', 'Africa/Ceuta', 'Asia/Nicosia', 'Asia/Famagusta', 'America/Martinique', 'America/Guadeloupe', 'America/Cayenne', 'America/Marigot', 'Indian/Reunion', 'Indian/Mayotte']) {
      expect(canMeasure({ ...ok, timeZone })).toBe(false);
    }
  });
});
