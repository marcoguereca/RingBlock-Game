// «Dudas y quejas»: preguntas frecuentes y un mensaje privado. Se abre desde el estadio.
import { MAX_TEXT, type NewMessage } from '../../server/mensajes';
import type { SendResult } from '../feedback/send';
import { t } from '../i18n';

const RESULT = { sent: 'help.sent', wait: 'help.wait', failed: 'help.failed' } as const;

export class HelpPanel {
  private readonly button: HTMLButtonElement;
  private readonly panel: HTMLElement;
  private readonly close: HTMLButtonElement;
  private readonly field: HTMLTextAreaElement;
  private readonly submit: HTMLButtonElement;
  private readonly count: HTMLElement;
  private readonly status: HTMLElement;
  private kind: NewMessage['kind'] = 'duda';
  private sending = false;
  /** Mientras está abierto, el teclado es del texto: se corta antes de que lo oiga el juego. */
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.isOpen) return;
    e.stopPropagation();
    if (e.code !== 'Escape') return;
    e.preventDefault();
    this.setOpen(false);
  };

  constructor(
    root: Document,
    private readonly send: (kind: NewMessage['kind'], text: string) => Promise<SendResult>,
    private readonly onOpen: () => void,
    onTutorial: () => void,
  ) {
    const el = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
    this.button = el('help-button');
    this.panel = el('help');
    this.close = el('help-close');
    this.field = el('help-text');
    this.submit = el('help-send');
    this.count = el('help-count');
    this.status = el('help-status');
    this.field.maxLength = MAX_TEXT;
    this.button.addEventListener('click', () => this.setOpen(true));
    this.close.addEventListener('click', () => this.setOpen(false));
    // En celular no hay botón de controles: el tutorial se repite desde aquí.
    el('help-tutorial').addEventListener('click', () => {
      this.setOpen(false);
      onTutorial();
    });
    this.panel.addEventListener('click', (e) => {
      if (e.target === this.panel) this.setOpen(false);
    });
    const kinds = this.panel.querySelectorAll<HTMLButtonElement>('[data-kind]');
    for (const choice of kinds) {
      choice.addEventListener('click', () => {
        this.kind = choice.dataset.kind as NewMessage['kind'];
        for (const other of kinds) other.setAttribute('aria-pressed', String(other === choice));
      });
    }
    this.field.addEventListener('input', () => {
      this.status.textContent = '';
      this.paint();
    });
    this.submit.addEventListener('click', () => void this.deliver());
    window.addEventListener('keydown', this.onKey, true);
    this.paint();
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
  }

  private setOpen(open: boolean): void {
    this.panel.hidden = !open;
    if (!this.sending) this.status.textContent = '';
    if (open) this.onOpen();
    (open ? this.close : this.button).focus();
  }

  private paint(): void {
    this.count.textContent = `${this.field.value.length}/${MAX_TEXT}`;
    this.submit.disabled = this.sending || !this.field.value.trim();
  }

  private async deliver(): Promise<void> {
    const text = this.field.value.trim();
    if (!text || this.sending) return;
    this.sending = true;
    this.field.readOnly = true;
    this.status.textContent = t('help.sending');
    this.paint();
    const result = await this.send(this.kind, text);
    this.sending = false;
    this.field.readOnly = false;
    // Si no se mandó, lo escrito se queda.
    if (result === 'sent') this.field.value = '';
    this.status.textContent = t(RESULT[result]);
    this.paint();
  }
}
