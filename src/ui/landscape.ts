// Celular acostado: al empezar a jugar se pide pantalla completa y se fija la orientación horizontal.
// Los navegadores solo lo permiten justo después de un toque, y algunos (iPhone) no lo permiten:
// en ese caso no pasa nada y se muestra el aviso de "gira tu celular" si está parado.

export async function goLandscape(): Promise<void> {
  const root = document.documentElement;
  try {
    if (!document.fullscreenElement && root.requestFullscreen) await root.requestFullscreen({ navigationUI: 'hide' });
  } catch {
    // Sin pantalla completa: se sigue jugando igual.
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    await orientation.lock?.('landscape');
  } catch {
    // El navegador no deja fijar la orientación (o no está en pantalla completa).
  }
}

/** Pantalla táctil sostenida en vertical. */
export function isPortrait(): boolean {
  return window.matchMedia('(orientation: portrait)').matches;
}
