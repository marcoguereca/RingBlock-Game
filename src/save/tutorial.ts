import type { Daily } from './daily';
import type { Progress } from './progress';
import type { Weekly } from './weekly';

// ¿Le toca el tutorial a quien pica «Jugar»? Solo la primera vez y sin avance. Quien lo cerró después
// de recibir las cuchillas lo vuelve a empezar: eso se anota aparte, en este aparato.

export const HALFWAY_KEY = 'ringblock.tutorial';

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

export function needsTutorial(p: Progress, daily: Daily, weekly: Weekly, halfway: boolean): boolean {
  if (halfway) return true;
  const played =
    p.beaten > 0 || p.saved.length > 0 || Object.values(p.skins).some((s) => s.length > 0) || daily.days.length > 0 || Object.values(weekly.wins).some((n) => n > 0);
  return p.tutorial === 0 && !played;
}

export function isHalfway(storage: StorageLike | null): boolean {
  try {
    return storage?.getItem(HALFWAY_KEY) === '1';
  } catch {
    return false;
  }
}

export function setHalfway(storage: StorageLike | null, on: boolean): void {
  try {
    storage?.setItem(HALFWAY_KEY, on ? '1' : '0');
  } catch {
    // Modo privado: solo no se recuerda que quedó a la mitad.
  }
}
