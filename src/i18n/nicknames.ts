// Apodos para las cuentas: dos palabras de una lista y un número, para que nadie escriba texto libre.
// La cuenta guarda los lugares en la lista, así cada quien lo ve en su idioma. Los adjetivos valen
// igual para «la tuerca» y «el motor». Solo se agrega al final: cambiar el orden cambia apodos.

export type Nickname = [noun: number, adjective: number, number: number];

export const NOUNS = [
  { es: 'Tuerca', en: 'Nut' }, { es: 'Tornillo', en: 'Screw' }, { es: 'Engrane', en: 'Gear' }, { es: 'Chispa', en: 'Spark' },
  { es: 'Motor', en: 'Motor' }, { es: 'Chip', en: 'Chip' }, { es: 'Pala', en: 'Blade' }, { es: 'Rueda', en: 'Wheel' },
  { es: 'Resorte', en: 'Spring' }, { es: 'Cable', en: 'Wire' }, { es: 'Antena', en: 'Antenna' }, { es: 'Circuito', en: 'Circuit' },
  { es: 'Sensor', en: 'Sensor' }, { es: 'Pistón', en: 'Piston' }, { es: 'Imán', en: 'Magnet' }, { es: 'Bloque', en: 'Block' },
  { es: 'Cometa', en: 'Comet' }, { es: 'Rayo', en: 'Bolt' }, { es: 'Trueno', en: 'Thunder' }, { es: 'Turbo', en: 'Turbo' },
  { es: 'Láser', en: 'Laser' }, { es: 'Radar', en: 'Radar' }, { es: 'Dron', en: 'Drone' }, { es: 'Puño', en: 'Fist' },
  { es: 'Escudo', en: 'Shield' }, { es: 'Ariete', en: 'Ram' }, { es: 'Taladro', en: 'Drill' }, { es: 'Martillo', en: 'Hammer' },
  { es: 'Yunque', en: 'Anvil' }, { es: 'Volcán', en: 'Volcano' }, { es: 'Meteoro', en: 'Meteor' }, { es: 'Pistacho', en: 'Pistachio' },
] as const;

export const ADJECTIVES = [
  { es: 'Veloz', en: 'Swift' }, { es: 'Feroz', en: 'Fierce' }, { es: 'Audaz', en: 'Bold' }, { es: 'Genial', en: 'Cool' },
  { es: 'Brillante', en: 'Bright' }, { es: 'Valiente', en: 'Brave' }, { es: 'Gigante', en: 'Giant' }, { es: 'Ágil', en: 'Nimble' },
  { es: 'Tenaz', en: 'Gritty' }, { es: 'Fugaz', en: 'Flash' }, { es: 'Imparable', en: 'Unstoppable' }, { es: 'Invencible', en: 'Unbeaten' },
  { es: 'Rebelde', en: 'Rebel' }, { es: 'Triunfal', en: 'Winning' }, { es: 'Fenomenal', en: 'Great' }, { es: 'Radiante', en: 'Shiny' },
] as const;

export function randomNickname(random: () => number = Math.random): Nickname {
  return [Math.floor(random() * NOUNS.length), Math.floor(random() * ADJECTIVES.length), 1 + Math.floor(random() * 99)];
}

export function nicknameText([noun, adjective, n]: Nickname, lang: 'es' | 'en'): string {
  const a = (NOUNS[noun] ?? NOUNS[0])[lang];
  const b = (ADJECTIVES[adjective] ?? ADJECTIVES[0])[lang];
  return lang === 'es' ? `${a} ${b} ${n}` : `${b} ${a} ${n}`;
}
