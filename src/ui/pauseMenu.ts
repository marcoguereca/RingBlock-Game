// Panel de pausa: continuar, reiniciar la partida, configuración o salir al menú.

export interface PauseActions {
  resume: () => void;
  restart: () => void;
  settings: () => void;
  quit: () => void;
  surrender: () => void;
}

export class PauseMenu {
  private readonly panel: HTMLElement;
  private readonly resume: HTMLButtonElement;

  constructor(private readonly root: Document, actions: PauseActions, onButton: () => void) {
    this.panel = root.getElementById('pause')!;
    this.resume = root.getElementById('resume-button') as HTMLButtonElement;
    root.getElementById('pause-button')!.addEventListener('click', onButton);
    this.resume.addEventListener('click', actions.resume);
    root.getElementById('restart-button')!.addEventListener('click', actions.restart);
    root.getElementById('pause-settings-button')!.addEventListener('click', actions.settings);
    root.getElementById('quit-button')!.addEventListener('click', actions.quit);
    root.getElementById('surrender-button')!.addEventListener('click', actions.surrender);
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  show(): void {
    this.panel.hidden = false;
    this.resume.focus();
  }

  /** En una pelea en línea no se puede reiniciar ni irse sin más, y la pelea no se detiene. */
  setOnline(online: boolean): void {
    for (const id of ['restart-button', 'quit-button']) this.root.getElementById(id)!.hidden = online;
    for (const id of ['surrender-button', 'pause-note']) this.root.getElementById(id)!.hidden = !online;
  }

  hide(): void {
    this.panel.hidden = true;
  }

  /** Mientras está abierta la configuración, la pausa se oculta pero el juego sigue en pausa. */
  setVisible(visible: boolean): void {
    this.panel.hidden = !visible;
  }
}
