import { describe, expect, it } from 'vitest';
import { setLang, t } from '../../src/i18n';
import { barLabels } from '../../src/ui/robotBars';
import { envName, envTip, levelName, paintName, partName, phaseName, rivalBlurb, robotTagline, slotName, stationName, winTitle } from '../../src/i18n/names';
import { AI_LEVEL_ORDER } from '../../src/data/ai';
import { ENVIRONMENTS, type EnvironmentId } from '../../src/data/environments';
import { PAINT_ORDER } from '../../src/data/paints';
import { DROPS, RIVAL_IDS, SLOTS } from '../../src/data/parts';
import { ROBOT_ORDER } from '../../src/data/robots';
import { SKIN_IDS } from '../../src/data/skins';
import { PHASES } from '../../src/data/tournament';
import { STATIONS } from '../../src/render/islandView';

describe.each(['es', 'en'] as const)('nombres en %s', (lang) => {
  it('todo nombre existe', () => {
    setLang(lang);
    for (const id of Object.keys(ENVIRONMENTS) as EnvironmentId[]) {
      expect(envName(id), id).toBeTruthy();
      expect(!!envTip(id), `aviso de ${id}`).toBe(ENVIRONMENTS[id].hazard !== null);
    }
    for (const ph of PHASES) expect(phaseName(ph.id), ph.id).toBeTruthy();
    for (const id of PAINT_ORDER) expect(paintName(id), id).toBeTruthy();
    for (const id of RIVAL_IDS) {
      expect(rivalBlurb(id), id).toBeTruthy();
      for (const slot of DROPS[id]) expect(partName(id, slot), `${id} ${slot}`).toBeTruthy();
    }
    for (const slot of SLOTS) expect([slotName(slot), slotName(slot, true)].every(Boolean), slot).toBe(true);
    for (const id of SKIN_IDS) {
      expect(t(`skin.${id}`), id).toBeTruthy();
      for (const slot of SLOTS) {
        expect(partName(id, slot), `${id} ${slot}`).toBeTruthy();
        expect(t(`fx.${id}.${slot}`).split('|')[0], `${id} ${slot}`).toBeTruthy();
      }
    }
    for (const id of ROBOT_ORDER) expect(robotTagline(id), id).toBeTruthy();
    for (const id of AI_LEVEL_ORDER) expect(levelName(id), id).toBeTruthy();
    for (const s of STATIONS) expect(stationName(s.id), s.id).toBeTruthy();
    expect(barLabels().every(Boolean)).toBe(true);
  });
});

describe('nombres según el idioma', () => {
  it('cambian con el idioma, aunque el módulo ya esté cargado', () => {
    setLang('es');
    expect([slotName('carcasa'), barLabels()[0]]).toEqual(['Carcasa', 'Velocidad']);
    setLang('en');
    expect([slotName('carcasa'), barLabels()[0]]).toEqual(['Body', 'Speed']);
    expect([partName('koi', 'llantas'), partName('brick', 'carcasa')]).toEqual(['Whirlpool', 'Brick']);
  });
});

describe('aviso de quién gana', () => {
  it('no le cambia las mayúsculas al nombre que escribió el jugador', () => {
    setLang('en');
    expect(winTitle('iRobot', false)).toBe('iRobot wins!');
    setLang('es');
    expect(winTitle('iRobot', false)).toBe('¡Gana iRobot!');
  });

  it('a la computadora sin nombre la escribe como frase', () => {
    setLang('en');
    expect(winTitle('the computer', true)).toBe('The computer wins!');
    setLang('es');
    expect(winTitle('la computadora', true)).toBe('¡Gana la computadora!');
  });
});
