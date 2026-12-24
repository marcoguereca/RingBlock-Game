import { describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/texts';
import { allChallenges } from '../../src/rules/challenge';
import { duelPicks, type FighterId } from '../../src/save/roster';

const mine: FighterId[] = ['brick', 'speedy', 'titan', 'koi'];

describe('elegir robot después de un Battle Royale', () => {
  it('solo quedan los dos jugadores, aunque antes pelearan tres o cuatro', () => {
    expect(duelPicks(['speedy', 'koi', 'saru', 'ryu'], [mine, mine])).toEqual(['speedy', 'koi']);
    expect(duelPicks(['brick', 'saru', 'ryu'], [mine, mine])).toEqual(['brick', 'titan']);
  });
});

describe('reto diario alcanzable', () => {
  it('no salen los combates que casi nadie gana: el campeón Jaguar, ni sin embestir contra Ryu o Quetzal', () => {
    const all = allChallenges();
    expect(all.filter((c) => c.rivals.includes('jaguar'))).toEqual([]);
    expect(all.filter((c) => c.kind === 'nocharge' && ['ryu', 'quetzal'].includes(c.rivals[0]))).toEqual([]);
  });
});

describe('inglés', () => {
  it('el reto usa la misma palabra que el botón (ram), no charge', () => {
    const texts = Object.entries(en).filter(([k]) => k.startsWith('challenge.')).map(([, v]) => v);
    expect(texts.filter((v) => /charg/i.test(v))).toEqual([]);
  });
});
