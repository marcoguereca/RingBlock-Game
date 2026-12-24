import { ENVIRONMENTS, type EnvironmentId } from '../data/environments';
import { RIVALS } from '../data/tournament';
import { envName } from '../i18n/names';

// Panel de admin (solo para probar): desbloquear todo el torneo, reiniciarlo, elegir el lugar de
// 1 y 2 jugadores e ir directo a pelear contra un rival. Aparece al programar (npm run dev) o con
// ?admin=1 en una dirección local (la computadora o la red de casa); en lo publicado no aparece.
// No contiene reglas: solo llama a las acciones que le da el juego.

/** Si la dirección es de esta computadora o de la red de casa. Cualquier otra se trata como publicada. */
export function isLocalHost(hostname: string): boolean {
  if (hostname === 'localhost' || hostname === '[::1]') return true;
  const ip = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(hostname);
  if (!ip) return false;
  const [a, b] = [Number(ip[1]), Number(ip[2])];
  return a === 127 || a === 10 || (a === 192 && b === 168) || (a === 172 && b >= 16 && b <= 31);
}

/** Si el panel se muestra: al programar, o con ?admin=1 en una dirección local. */
export function adminAllowed(dev: boolean, hostname: string, search: string): boolean {
  return dev || (isLocalHost(hostname) && new URLSearchParams(search).get('admin') === '1');
}

/** Si se instalan los atajos de prueba: al programar, o con ?pruebas=1 en una dirección local. */
export function hooksAllowed(dev: boolean, hostname: string, search: string): boolean {
  return dev || (isLocalHost(hostname) && new URLSearchParams(search).get('pruebas') === '1');
}

export interface AdminActions {
  /** Cuántos rivales van vencidos (0 a 5). */
  beaten(): number;
  setBeaten(n: number): void;
  /** Lugar obligado en 1 y 2 jugadores; null = al azar entre los desbloqueados. */
  environment(): EnvironmentId | null;
  setEnvironment(id: EnvironmentId | null): void;
  /** Abre la pantalla de elegir robot contra ese rival del torneo. */
  fightRival(index: number): void;
  /** Da o quita todas las piezas de rival (para probar el taller). */
  setAllParts(all: boolean): void;
}

export class AdminPanel {
  private readonly button: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly status: HTMLElement;
  private readonly envButtons: HTMLButtonElement[] = [];

  constructor(root: Document, private readonly actions: AdminActions) {
    this.button = root.createElement('button');
    this.button.id = 'admin-button';
    this.button.type = 'button';
    this.button.textContent = 'Admin';
    this.button.addEventListener('click', () => this.toggle());

    this.panel = root.createElement('section');
    this.panel.id = 'admin-panel';
    this.panel.hidden = true;
    this.panel.setAttribute('aria-label', 'Panel de admin');
    this.panel.innerHTML = `
      <header><b>Admin</b><span>solo para probar</span><button type="button" data-close aria-label="Cerrar">✕</button></header>
      <h3>Torneo</h3>
      <p data-status></p>
      <div class="row">
        <button type="button" data-unlock>Desbloquear todo</button>
        <button type="button" data-parts>Todas las piezas</button>
        <button type="button" data-reset>Reiniciar progreso</button>
      </div>
      <h3>Lugar en 1 y 2 jugadores</h3>
      <div class="row" data-envs></div>
      <h3>Pelear ya (torneo)</h3>
      <div class="row" data-rivals></div>
      <small>Los peligros solo salen en Arcade (interruptor de arriba).</small>`;
    root.getElementById('app')!.append(this.button, this.panel);
    this.status = this.panel.querySelector('[data-status]')!;

    const q = <T extends Element>(sel: string) => this.panel.querySelector<T>(sel)!;
    q<HTMLButtonElement>('[data-close]').addEventListener('click', () => this.close());
    q<HTMLButtonElement>('[data-unlock]').addEventListener('click', () => {
      actions.setBeaten(RIVALS.length);
      this.refresh();
    });
    q<HTMLButtonElement>('[data-parts]').addEventListener('click', () => {
      actions.setAllParts(true);
      this.refresh();
    });
    q<HTMLButtonElement>('[data-reset]').addEventListener('click', () => {
      actions.setBeaten(0);
      this.refresh();
    });

    const envs: (EnvironmentId | null)[] = [null, ...(Object.keys(ENVIRONMENTS) as EnvironmentId[])];
    for (const id of envs) {
      const b = root.createElement('button');
      b.type = 'button';
      b.textContent = id ? envName(id) : 'Al azar (desbloqueados)';
      b.dataset.env = id ?? '';
      b.addEventListener('click', () => {
        actions.setEnvironment(id);
        this.refresh();
      });
      this.envButtons.push(b);
      q('[data-envs]').append(b);
    }

    RIVALS.forEach((r, i) => {
      const b = root.createElement('button');
      b.type = 'button';
      b.textContent = `${r.name} · ${envName(r.environment)}`;
      b.addEventListener('click', () => {
        if (actions.beaten() < i) actions.setBeaten(i); // para poder pelear contra él
        this.close();
        actions.fightRival(i);
      });
      q('[data-rivals]').append(b);
    });
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  toggle(): void {
    if (this.isOpen) this.close();
    else {
      this.refresh();
      this.panel.hidden = false;
    }
  }

  close(): void {
    this.panel.hidden = true;
  }

  private refresh(): void {
    const n = this.actions.beaten();
    this.status.textContent = n >= RIVALS.length ? `Todo desbloqueado: ${n} de ${RIVALS.length} rivales y todas las pinturas.` : `${n} de ${RIVALS.length} rivales vencidos.`;
    const env = this.actions.environment();
    for (const b of this.envButtons) b.classList.toggle('on', (b.dataset.env || null) === env);
  }
}
