// «Guarda tu partida» y «Tu partida»: la cuenta sin datos personales. Se abre desde el estadio.
import type { Cloud, CloudResult } from '../account/cloud';
import { nicknameText } from '../i18n/nicknames';
import { getLang, t } from '../i18n';

const PROBLEM = { offline: 'account.offline', wait: 'account.wait', unknown: 'account.unknown' } as const;
/** Cuánto espera el segundo toque de «Cerrar sesión», «Borrar» y «Crear código nuevo». */
const CONFIRM_MS = 4000;

export interface AccountInfo {
  /** La foto del robot elegido. */
  photo: string;
  parts: number;
  streak: number;
}

export class AccountPanel {
  private readonly panel: HTMLElement;
  private readonly el: <T extends HTMLElement>(id: string) => T;
  private entering = false;
  private busy = false;
  private info: AccountInfo = { photo: '', parts: 0, streak: 0 };
  private armed: { button: HTMLButtonElement; label: string; timer: number } | null = null;

  /** Mientras está abierto, el teclado es de la pantalla: se corta antes de que lo oiga el juego. */
  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.isOpen) return;
    e.stopPropagation();
    if (e.code === 'Escape') {
      e.preventDefault();
      this.back();
    }
  };

  constructor(
    root: Document,
    private readonly cloud: Cloud,
    private readonly read: () => AccountInfo,
    private readonly onOpen: () => void,
  ) {
    this.el = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
    this.panel = this.el('account');
    const open = this.el<HTMLButtonElement>('account-button');
    open.hidden = false;
    open.addEventListener('click', () => this.open());
    this.el('account-back').addEventListener('click', () => this.back());
    this.panel.addEventListener('click', (e) => {
      if (e.target === this.panel) this.close();
    });
    const on = (id: string, work: () => void) => this.el(id).addEventListener('click', work);
    on('account-create', () => void this.run(() => cloud.create()));
    on('account-have', () => this.showEnter(true));
    this.el<HTMLFormElement>('account-enter').addEventListener('submit', (e) => {
      e.preventDefault();
      const field = this.el<HTMLInputElement>('account-code-input');
      if (field.value.trim()) void this.run(() => cloud.enter(field.value), () => (field.value = ''));
    });
    on('account-nick-new', () => void this.run(() => cloud.newNickname()));
    on('account-code-copy', () => void this.copy());
    on('account-code-new', () => this.twice('account-code-new', () => void this.run(() => cloud.newCode())));
    on('account-leave', () => this.twice('account-leave', () => void this.run(() => cloud.leave()), 'account.leaveSure'));
    on('account-remove', () => this.twice('account-remove', () => void this.run(() => cloud.remove())));
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
    this.disarm();
  }

  open(): void {
    this.entering = false;
    this.panel.hidden = false;
    this.info = this.read();
    this.status('');
    this.onOpen();
    this.paint();
    this.el('account-back').focus();
  }

  private close(): void {
    this.disarm();
    this.panel.hidden = true;
    this.el('account-button').focus();
  }

  private back(): void {
    if (this.entering) this.showEnter(false);
    else this.close();
  }

  private showEnter(entering: boolean): void {
    this.entering = entering;
    this.status('');
    this.paint();
    if (entering) this.el('account-code-input').focus();
  }

  private status(text: string): void {
    this.el('account-status').textContent = text;
  }

  /** Refresca lo que se ve (también lo llama el juego al terminar de guardar). */
  paint(): void {
    if (!this.isOpen) return;
    const s = this.cloud.state();
    this.el('account-anon').hidden = s.signedIn || this.entering;
    this.el('account-enter').hidden = s.signedIn || !this.entering;
    this.el('account-in').hidden = !s.signedIn;
    this.el('account-title').textContent = t(s.signedIn ? 'account.yours' : this.entering ? 'account.haveCode' : 'account.save');
    for (const img of this.panel.querySelectorAll<HTMLImageElement>('.account-robot')) {
      img.hidden = !this.info.photo;
      if (this.info.photo) img.src = this.info.photo;
    }
    this.el('account-parts').textContent = t('account.parts', { n: this.info.parts });
    this.el('account-streak').textContent = t('account.streak', { n: this.info.streak });
    if (!s.signedIn) return;
    this.el('account-nick').textContent = s.nickname ? nicknameText(s.nickname, getLang()) : '';
    this.el('account-saved').textContent = t(s.pending ? 'account.pending' : 'account.saved');
    this.el('account-saved').classList.toggle('pending', s.pending);
    this.el('account-when').textContent = s.pending ? t('account.pendingWhen') : this.since(s.savedAt);
    this.el('account-ticket').hidden = !s.code;
    this.el('account-code-copy').hidden = !s.code;
    this.el('account-code').textContent = s.code ?? '';
    this.el('account-nocode').hidden = !!s.code;
  }

  private since(at: number | null): string {
    const minutes = at ? Math.floor((Date.now() - at) / 60_000) : 0;
    if (minutes < 1) return t('account.now');
    if (minutes < 60) return t('account.minutes', { n: minutes });
    return minutes < 60 * 24 ? t('account.hours', { n: Math.floor(minutes / 60) }) : t('account.days', { n: Math.floor(minutes / 60 / 24) });
  }

  private async run(work: () => Promise<CloudResult>, done?: () => void): Promise<void> {
    if (this.busy) return;
    this.busy = true;
    this.panel.classList.add('busy');
    this.status(t('account.working'));
    const result = await work();
    this.busy = false;
    this.panel.classList.remove('busy');
    this.status(result === 'ok' ? '' : t(PROBLEM[result]));
    if (result === 'ok') {
      this.entering = false;
      done?.();
    }
    // Entrar puede haber traído otra partida.
    this.info = this.read();
    this.paint();
  }

  private async copy(): Promise<void> {
    const code = this.cloud.state().code;
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      this.status(t('account.copied'));
    } catch {
      this.status(t('account.copyByHand'));
    }
  }

  /** Lo que no tiene vuelta pide un segundo toque. */
  private twice(id: string, work: () => void, ask: 'account.sure' | 'account.leaveSure' = 'account.sure'): void {
    const button = this.el<HTMLButtonElement>(id);
    if (this.armed?.button === button) {
      this.disarm();
      work();
      return;
    }
    this.disarm();
    this.armed = { button, label: button.textContent ?? '', timer: window.setTimeout(() => this.disarm(), CONFIRM_MS) };
    button.textContent = t(ask);
  }

  private disarm(): void {
    if (!this.armed) return;
    clearTimeout(this.armed.timer);
    this.armed.button.textContent = this.armed.label;
    this.armed = null;
  }
}
