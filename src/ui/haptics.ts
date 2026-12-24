// Vibración del celular para festejar.

/** Dos golpecitos y uno largo (milisegundos: vibra, pausa, vibra...). */
export const CHEER = [90, 60, 90, 60, 260];

export function vibrate(pattern: number[], nav: Navigator = navigator, doc: Document = document): void {
  if (typeof nav.vibrate === 'function') {
    nav.vibrate(pattern);
    return;
  }
  // iPhone: Safari no deja vibrar a las páginas. Cambiar un interruptor nativo escondido a veces da un
  // golpecito; si el sistema no lo permite, no pasa nada.
  const label = doc.createElement('label');
  const input = doc.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  label.style.display = 'none';
  doc.body.append(label);
  label.click();
  label.remove();
}
