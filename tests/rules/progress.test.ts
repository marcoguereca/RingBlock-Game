import { describe, expect, it } from 'vitest';
import { PAINTS } from '../../src/data/paints';
import { DROPS, stockBuild } from '../../src/data/parts';
import { PHASES, phaseOf, phaseRivals, RIVALS } from '../../src/data/tournament';
import { isPhaseOpen, phaseBeaten, loadProgress, newProgress, PROGRESS_KEY, recordWin, saveProgress, sanitizeProgress, setPaint, unlockedEnvironments, unlockedPaints, owns, partCount, resetBuild, setPart } from '../../src/save/progress';

function memoryStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (k: string) => (k in data ? data[k] : null),
    setItem: (k: string, v: string) => {
      data[k] = v;
    },
  };
}

describe('torneo', () => {
  it('cada rival tiene robot y pintura válidos, y da una pintura distinta', () => {
    for (const r of RIVALS) {
      expect(PAINTS[r.paint]).toBeDefined();
      expect(r.paint).not.toBe('original');
    }
    expect(new Set(RIVALS.map((r) => r.paint)).size).toBe(RIVALS.length);
  });

  it('dentro de cada país los rivales se ponen más difíciles: reaccionan cada vez más rápido', () => {
    for (const phase of PHASES) {
      const reaction = phaseRivals(phase).map((i) => RIVALS[i].knobs.reactionTicks);
      expect([...reaction].sort((a, b) => b - a), phase.name).toEqual(reaction);
      expect(reaction[reaction.length - 1], phase.name).toBeLessThan(reaction[0]);
    }
  });

  it('vencer al rival que sigue avanza el torneo y da su pintura', () => {
    const { progress, newPaint } = recordWin(newProgress(), 0);
    expect(progress.beaten).toBe(1);
    expect(newPaint).toBe(RIVALS[0].paint);
    expect(unlockedPaints(progress)).toEqual(['original', RIVALS[0].paint]);
  });

  it('a un rival bloqueado no se le puede ganar nada', () => {
    const p1 = recordWin(newProgress(), 0).progress;
    expect(recordWin(p1, 3)).toEqual({ progress: p1, newPaint: null, part: null });
    const champ = sanitizeProgress({ beaten: RIVALS.length });
    expect(recordWin(champ, RIVALS.length).newPaint).toBeNull();
  });

  it('solo se puede usar una pintura ganada', () => {
    const p = newProgress();
    expect(setPaint(p, 'titan', 'oro').paints.titan).toBe('original');
    const won = recordWin(p, 0).progress;
    expect(setPaint(won, 'titan', RIVALS[0].paint).paints.titan).toBe(RIVALS[0].paint);
  });
});

describe('guardado del progreso', () => {
  it('sin guardado se empieza de cero', () => {
    expect(loadProgress(memoryStorage())).toEqual(newProgress());
    expect(loadProgress(null)).toEqual(newProgress());
  });

  it('se guarda con número de versión y sobrevive al recargar', () => {
    const s = memoryStorage();
    let p = recordWin(recordWin(newProgress(), 0).progress, 1).progress;
    p = setPaint(p, 'brick', RIVALS[1].paint);
    saveProgress(s, p);
    expect(JSON.parse(s.data[PROGRESS_KEY]).version).toBe(1);
    expect(loadProgress(s)).toEqual(p);
  });

  it('un guardado dañado no rompe el juego', () => {
    expect(loadProgress(memoryStorage({ [PROGRESS_KEY]: '{esto no es json' }))).toEqual(newProgress());
    expect(loadProgress(memoryStorage({ [PROGRESS_KEY]: 'null' }))).toEqual(newProgress());
    expect(loadProgress(memoryStorage({ [PROGRESS_KEY]: '[1,2,3]' }))).toEqual(newProgress());
  });

  it('valores fuera de rango o trucados se corrigen', () => {
    const raw = { version: 1, progress: { beaten: 99, paints: { brick: 'oro', speedy: 'arcoiris', titan: 7 } } };
    const p = loadProgress(memoryStorage({ [PROGRESS_KEY]: JSON.stringify(raw) }));
    expect(p.beaten).toBe(RIVALS.length);
    expect(p.paints).toEqual({ brick: 'oro', speedy: 'original', titan: 'original' });
    // Una pintura que todavía no se gana vuelve a la original.
    const cheat = { version: 1, progress: { beaten: 1, paints: { brick: 'oro' } } };
    expect(loadProgress(memoryStorage({ [PROGRESS_KEY]: JSON.stringify(cheat) })).paints.brick).toBe('original');
    expect(sanitizeProgress({ beaten: -3 }).beaten).toBe(0);
    expect(sanitizeProgress({ beaten: 2.7 }).beaten).toBe(2);
  });

  it('si el navegador no deja guardar, el juego sigue', () => {
    const broken = {
      getItem: () => {
        throw new Error('bloqueado');
      },
      setItem: () => {
        throw new Error('lleno');
      },
    };
    expect(() => saveProgress(broken, newProgress())).not.toThrow();
    expect(loadProgress(broken)).toEqual(newProgress());
  });
});

describe('lugares para 1 y 2 jugadores', () => {
  it('el mar siempre; los demás se abren al vencer a su rival', () => {
    expect(unlockedEnvironments(newProgress())).toEqual(['mar']);
    expect(unlockedEnvironments({ ...newProgress(), beaten: 2 })).toEqual(['mar', 'bambu']);
    expect(unlockedEnvironments({ ...newProgress(), beaten: 5 }).sort()).toEqual(['azotea', 'bambu', 'mar', 'nevado', 'volcan']);
    expect(unlockedEnvironments({ ...newProgress(), beaten: 8 })).toEqual(expect.arrayContaining(['trajinera', 'mercado', 'desierto']));
  });
});

describe('países del torneo', () => {
  const [japon, mexico] = PHASES;

  it('los primeros 5 son de Japón y los siguientes de México', () => {
    expect(phaseRivals(japon)).toEqual([0, 1, 2, 3, 4]);
    expect(phaseRivals(mexico)[0]).toBe(5);
    RIVALS.forEach((r, i) => expect(r.country, r.name).toBe(phaseOf(i).id));
  });

  it('México se abre al vencer al último de Japón', () => {
    expect(isPhaseOpen({ ...newProgress(), beaten: 4 }, mexico)).toBe(false);
    expect(isPhaseOpen({ ...newProgress(), beaten: 5 }, mexico)).toBe(true);
  });

  it('un guardado de la 1.0 con Japón completo abre México sin convertir nada', () => {
    const saved = { version: 1, progress: { beaten: 5, paints: { brick: 'oro', speedy: 'jade', titan: 'original' } } };
    const p = loadProgress(memoryStorage({ [PROGRESS_KEY]: JSON.stringify(saved) }));
    expect(p.beaten).toBe(5);
    expect(p.paints.brick).toBe('oro');
    expect(isPhaseOpen(p, mexico)).toBe(true);
    expect(phaseBeaten(p, japon)).toBe(5);
    expect(phaseBeaten(p, mexico)).toBe(0);
    expect(recordWin(p, 5).newPaint).toBe(RIVALS[5].paint);
  });
});

describe('piezas ganadas', () => {
  it('cada victoria da la pieza que sigue; la revancha no avanza el torneo ni repite la pintura', () => {
    const first = recordWin(newProgress(), 0);
    expect(first.part).toBe(DROPS.koi[0]);
    const again = recordWin(first.progress, 0);
    expect(again).toMatchObject({ newPaint: null, part: DROPS.koi[1] });
    expect(again.progress.beaten).toBe(1);
    expect(again.progress.wins.koi).toBe(2);
  });

  it('cuando ya no quedan piezas, ganar no cambia nada', () => {
    let p = newProgress();
    for (const _ of DROPS.koi) p = recordWin(p, 0).progress;
    expect(recordWin(p, 0)).toEqual({ progress: p, newPaint: null, part: null });
    expect(partCount(p)).toEqual({ owned: 4, total: 43 });
  });

  it('las piezas propias son libres; las laterales se abren al vencer a Ryu', () => {
    const p = newProgress();
    expect(owns(p, 'titan', 'carcasa')).toBe(true);
    expect(owns(p, 'titan', 'laterales')).toBe(false);
    expect(owns(p, 'koi', 'llantas')).toBe(false);
    const won = sanitizeProgress({ beaten: 5 });
    expect(owns(won, 'titan', 'laterales')).toBe(true);
    expect(owns(won, 'ryu', 'laterales')).toBe(true);
    expect(owns(won, 'colibri', 'laterales')).toBe(false);
    expect(owns(won, 'koi', 'motores')).toBe(false);
  });

  it('solo se monta una pieza ganada, y «Como venía» regresa el robot', () => {
    const p = newProgress();
    expect(setPart(p, 'brick', 'llantas', 'koi')).toBe(p);
    expect(setPart(p, 'brick', 'laterales', 'brick')).toBe(p);
    const won = recordWin(p, 0).progress; // llantas de Koi
    const built = setPart(won, 'brick', 'llantas', 'koi');
    expect(built.builds.brick.llantas).toBe('koi');
    expect(won.builds.brick.llantas).toBe('brick');
    expect(setPart(built, 'brick', 'carcasa', 'titan').builds.brick.carcasa).toBe('titan');
    expect(resetBuild(built, 'brick').builds.brick).toEqual(stockBuild('brick'));
    const storage = memoryStorage();
    saveProgress(storage, built);
    expect(loadProgress(storage)).toEqual(built);
  });

  it('un guardado trucado no deja montar lo que no se ha ganado', () => {
    const raw = { beaten: 1, wins: { koi: 9, ryu: 3 }, builds: { brick: { carcasa: 'ryu', motores: 'nada', llantas: 'koi', cuchilla: 7, laterales: 'brick' }, speedy: 'x' } };
    const p = sanitizeProgress(raw);
    expect(p.wins.koi).toBe(4);
    expect(p.wins.ryu).toBe(0);
    expect(p.builds.brick).toEqual({ ...stockBuild('brick'), llantas: 'koi' });
    expect(p.builds.speedy).toEqual(stockBuild('speedy'));
  });

  it('un guardado de la 1.2 recibe la primera pieza de cada rival vencido', () => {
    const p = sanitizeProgress({ beaten: 6, paints: {}, blades: { titan: true } });
    for (const r of RIVALS.slice(0, 6)) expect(p.wins[r.id], r.id).toBe(1);
    expect(p.wins.colibri).toBe(0);
    expect(p.builds.titan.laterales).toBe('titan'); // ya venció a Ryu: conserva sus cuchillas
    expect(sanitizeProgress({ beaten: 2, blades: { titan: true } }).builds.titan.laterales).toBeNull();
  });
});

describe('fin de México', () => {
  it('son 5 por país y Jaguar es el último', () => {
    expect(RIVALS).toHaveLength(10);
    expect(phaseRivals(PHASES[1])).toEqual([5, 6, 7, 8, 9]);
    expect(RIVALS[9].id).toBe('jaguar');
  });

  it('un guardado de la etapa 11 (8 vencidos) sigue con Quetzal', () => {
    const p = sanitizeProgress({ beaten: 8 });
    expect(RIVALS[p.beaten].id).toBe('quetzal');
    expect(recordWin(p, 8).newPaint).toBe('quetzal');
  });
});
