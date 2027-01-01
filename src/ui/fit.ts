// Ajusta ventanas emergentes y tarjetas para que quepan en cualquier pantalla (celular, tableta o
// computadora): si algo mide más que el espacio libre, se encoge completo con `zoom`.

/** Menos que esto ya no se lee ni se puede tocar: mejor desplazar. */
export const MIN_ZOOM = 0.6;
/** Espacio libre que se deja alrededor (px). */
const MARGIN = 12;

export function fitZoom(width: number, height: number, roomWidth: number, roomHeight: number): number {
  if (width <= 0 || height <= 0) return 1;
  const zoom = Math.min(1, roomWidth / width, roomHeight / height);
  return Math.max(MIN_ZOOM, Math.floor(zoom * 100) / 100);
}

/** En celular las pinturas van en una fila que se desliza: deja a la vista la elegida. */
export function showChosen(row: HTMLElement): void {
  const b = row.querySelector<HTMLElement>('[aria-pressed="true"]');
  if (!b) return;
  const a = b.getBoundingClientRect();
  const r = row.getBoundingClientRect();
  if (a.left < r.left || a.right > r.right) row.scrollLeft += a.left - r.left - (r.width - a.width) / 2;
}

/** Vigila los elementos de `selector` y los reajusta al abrirse, al cambiar o al girar la pantalla. */
export function keepFitted(doc: Document, selector: string): () => void {
  const elements = [...doc.querySelectorAll<HTMLElement>(selector)];
  const fit = () => {
    for (const el of elements) {
      el.style.zoom = '';
      el.style.maxHeight = '';
      if (!el.offsetWidth) continue; // escondido
      const roomWidth = window.innerWidth - MARGIN * 2;
      const roomHeight = window.innerHeight - MARGIN * 2;
      const zoom = fitZoom(el.offsetWidth, el.scrollHeight + el.offsetHeight - el.clientHeight, roomWidth, roomHeight);
      if (zoom === 1) continue;
      el.style.zoom = String(zoom);
      el.style.maxHeight = `${Math.floor(roomHeight / zoom)}px`;
    }
  };
  // Se mira la pantalla completa de cada elemento: al quitarle `hidden` o cambiar su texto se vuelve
  // a medir. Los cambios que hace `fit` son de estilo, que no se vigila (así no se repite solo).
  const observer = new MutationObserver(fit);
  const screens = new Set(elements.map((el) => el.parentElement!.closest<HTMLElement>('[id]')!));
  for (const screen of screens) {
    observer.observe(screen, { subtree: true, childList: true, attributes: true, attributeFilter: ['hidden'] });
  }
  window.addEventListener('resize', fit);
  return () => {
    observer.disconnect();
    window.removeEventListener('resize', fit);
  };
}
