import type { RobotId } from './robots';

// Pinturas de los robots (ARQUITECTURA.md §2.10 y etapa 6). Solo cambian el color: los números
// del robot son los mismos. "Original" son los colores de los diseños de Marco; las demás se ganan
// en el torneo. Provisionales.

export type PaintId = 'original' | 'cobalto' | 'jade' | 'ceniza' | 'grana' | 'oro' | 'rosa' | 'turquesa' | 'arena' | 'quetzal' | 'jaguar';

export interface Paint {
  id: PaintId;
  name: string;
  /** Color principal (cuerpo) y de detalle (franjas, orillas). null = los del robot. */
  main: number | null;
  accent: number | null;
}

export const PAINTS: Record<PaintId, Paint> = {
  original: { id: 'original', name: 'Original', main: null, accent: null },
  cobalto: { id: 'cobalto', name: 'Cobalto', main: 0x1e4fa3, accent: 0xf2f2ee },
  jade: { id: 'jade', name: 'Jade', main: 0x1f7a5a, accent: 0xf2c14e },
  ceniza: { id: 'ceniza', name: 'Ceniza', main: 0x6b7079, accent: 0x2ad1c9 },
  grana: { id: 'grana', name: 'Grana', main: 0x8e1b2e, accent: 0xe8c07a },
  oro: { id: 'oro', name: 'Oro', main: 0xd8a93a, accent: 0x1a1a1a },
  // México (etapa 11).
  rosa: { id: 'rosa', name: 'Rosa mexicano', main: 0xe4007c, accent: 0xffd23f },
  turquesa: { id: 'turquesa', name: 'Turquesa', main: 0x13a8a0, accent: 0xf6f1e4 },
  arena: { id: 'arena', name: 'Arena y café', main: 0xd8b77c, accent: 0x6b4423 },
  quetzal: { id: 'quetzal', name: 'Verde quetzal', main: 0x0f8f5f, accent: 0xd3262e },
  jaguar: { id: 'jaguar', name: 'Negro y oro', main: 0x17171c, accent: 0xf2b21c },
};

export const PAINT_ORDER: PaintId[] = ['original', 'cobalto', 'jade', 'ceniza', 'grana', 'oro', 'rosa', 'turquesa', 'arena', 'quetzal', 'jaguar'];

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
