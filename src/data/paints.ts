import type { RobotId } from './robots';
import { isOriginal, type PartSource } from './parts';
import { isSkin } from './skins';

// Pinturas de los robots (ARQUITECTURA.md §2.10 y etapa 6). Solo cambian el color: los números
// del robot son los mismos. "Original" son los colores de los diseños de Marco; las demás se ganan
// en el torneo. Provisionales.

export type PaintId = 'original' | 'cobalto' | 'jade' | 'ceniza' | 'grana' | 'oro' | 'rosa' | 'turquesa' | 'arena' | 'quetzal' | 'jaguar' | 'luchador' | 'taquero' | 'tiburon' | 'dino' | 'samurai' | 'abeja' | 'luchador-estandarte' | 'taquero-estandarte' | 'tiburon-estandarte' | 'dino-estandarte' | 'samurai-estandarte' | 'abeja-estandarte';

export interface Paint {
  id: PaintId;
  /** Color principal (cuerpo) y de detalle (franjas, orillas). null = los del robot. */
  main: number | null;
  accent: number | null;
  /** Color de la bandera (solo los estandartes). */
  flag?: number;
}

export const PAINTS: Record<PaintId, Paint> = {
  original: { id: 'original', main: null, accent: null },
  cobalto: { id: 'cobalto', main: 0x1e4fa3, accent: 0xf2f2ee },
  jade: { id: 'jade', main: 0x1f7a5a, accent: 0xf2c14e },
  ceniza: { id: 'ceniza', main: 0x6b7079, accent: 0x2ad1c9 },
  grana: { id: 'grana', main: 0x8e1b2e, accent: 0xe8c07a },
  oro: { id: 'oro', main: 0xd8a93a, accent: 0x1a1a1a },
  // México (etapa 11).
  rosa: { id: 'rosa', main: 0xe4007c, accent: 0xffd23f },
  turquesa: { id: 'turquesa', main: 0x13a8a0, accent: 0xf6f1e4 },
  arena: { id: 'arena', main: 0xd8b77c, accent: 0x6b4423 },
  quetzal: { id: 'quetzal', main: 0x0f8f5f, accent: 0xd3262e },
  jaguar: { id: 'jaguar', main: 0x17171c, accent: 0xf2b21c },
  // Skins (versión 1.7): la pintura y, con bandera, el estandarte.
  luchador: { id: 'luchador', main: 0x2657d6, accent: 0xe5b53a },
  taquero: { id: 'taquero', main: 0xf4f7fb, accent: 0xd8432f },
  tiburon: { id: 'tiburon', main: 0x3f6f9a, accent: 0xf4f7fb },
  dino: { id: 'dino', main: 0x4caf3f, accent: 0xffd23f },
  samurai: { id: 'samurai', main: 0x8f1f2b, accent: 0xe5b53a },
  abeja: { id: 'abeja', main: 0xffc21f, accent: 0x1c1d24 },
  'luchador-estandarte': { id: 'luchador-estandarte', main: 0xd8432f, accent: 0xffd23f, flag: 0x2657d6 },
  'taquero-estandarte': { id: 'taquero-estandarte', main: 0x1f7a3a, accent: 0xf6efe0, flag: 0x3fbf57 },
  'tiburon-estandarte': { id: 'tiburon-estandarte', main: 0x14324f, accent: 0x8fd0f2, flag: 0x3f6f9a },
  'dino-estandarte': { id: 'dino-estandarte', main: 0x235c2a, accent: 0xf07a1a, flag: 0xf07a1a },
  'samurai-estandarte': { id: 'samurai-estandarte', main: 0x1c1d24, accent: 0xd8432f, flag: 0xf4f7fb },
  'abeja-estandarte': { id: 'abeja-estandarte', main: 0x1c1d24, accent: 0xffc21f, flag: 0xf07a1a },
};

export const PAINT_ORDER: PaintId[] = ['original', 'cobalto', 'jade', 'ceniza', 'grana', 'oro', 'rosa', 'turquesa', 'arena', 'quetzal', 'jaguar', 'luchador', 'taquero', 'tiburon', 'dino', 'samurai', 'abeja', 'luchador-estandarte', 'taquero-estandarte', 'tiburon-estandarte', 'dino-estandarte', 'samurai-estandarte', 'abeja-estandarte'];

/** Las pinturas de skin no se ven hasta tenerlas (si no, la lista no cabe en el celular). */
export const isSkinPaint = (id: PaintId) => isSkin(id.replace('-estandarte', ''));

/** Colores originales de cada robot que una pintura reemplaza (deben coincidir con los modelos). */
export const ROBOT_BASE_COLORS: Record<RobotId, { main: number; accent: number }> = {
  brick: { main: 0x1d1e22, accent: 0xd3262e },
  speedy: { main: 0x24262b, accent: 0xf08a24 },
  titan: { main: 0x97989c, accent: 0xc26a14 },
};

/** Muestra de color para los botones: la pintura sobre el robot. */
export function paintSwatch(robot: RobotId, paint: PaintId): { main: number; accent: number } {
  const p = PAINTS[paint];
  const base = ROBOT_BASE_COLORS[robot];
  return { main: p.main ?? base.main, accent: p.accent ?? base.accent };
}

/** Color principal de las carcasas que no se pintan (debe coincidir con los modelos). */
const BODY_COLORS: Record<Exclude<PartSource, RobotId>, number> = {
  koi: 0xf2efe8,
  tanuki: 0x9a6536,
  kitsune: 0xd93a2b,
  saru: 0xb3201f,
  ryu: 0x1f8a5b,
  axolotl: 0xf593b4,
  colibri: 0x12a8a0,
  coyote: 0xb98b57,
  quetzal: 0x109a58,
  jaguar: 0xf0a92c,
  luchador: 0x2657d6,
  taquero: 0xf4f7fb,
  tiburon: 0x3f6f9a,
  dino: 0x4caf3f,
  samurai: 0x8f1f2b,
  abeja: 0xffc21f,
};

/** Color principal de un robot: el de su carcasa, ya pintada si es de Brick, Speedy o Titan. */
export function bodyColor(carcasa: PartSource, paint: PaintId): number {
  return isOriginal(carcasa) ? paintSwatch(carcasa, paint).main : BODY_COLORS[carcasa];
}
