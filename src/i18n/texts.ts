// Todos los textos que ve el jugador, en español e inglés. Las variables van como {name}.
// Si falta una clave en inglés, TypeScript no compila.

export const es = {
  'settings.language.auto': 'Automático',
  'workshop.saved': 'Guardado: ya puedes elegir «{name}» en cualquier pelea.',
};

export const en: Record<keyof typeof es, string> = {
  'settings.language.auto': 'Automatic',
  'workshop.saved': 'Saved: you can now pick “{name}” in any fight.',
};
