// «Guarda tu partida» y «Tu partida»: la cuenta sin datos personales. Se abre desde el estadio.
import type { Cloud, CloudResult } from '../account/cloud';
import { inAppBrowser, type Provider } from '../account/providers';
import { nicknameText } from '../i18n/nicknames';
import { getLang, t } from '../i18n';
import { PUBLIC_URL } from './share';

const PROBLEM = { offline: 'account.offline', wait: 'account.wait', unknown: 'account.unknown' } as const;
/** Cuánto espera el segundo toque de «Cerrar sesión», «Borrar» y «Crear código nuevo». */
const CONFIRM_MS = 4000;
const NAMES: Record<Provider, string> = { google: 'Google', github: 'GitHub' };
/** Con qué se vuelve de Google o GitHub (`?cuenta=`). */
export const RETURNS = ['ok', 'unida', 'ocupada', 'cancelada', 'error', 'espera'] as const;
export type Return = (typeof RETURNS)[number];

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
  /** Qué hacer al cerrarlo, cuando se abrió desde otra pantalla. */
  private closed: (() => void) | null = null;
  private readonly inApp = inAppBrowser(navigator.userAgent);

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
    for (const provider of ['google', 'github'] as const) {
      on(`account-${provider}`, () => location.assign(cloud.providerUrl(provider)));
      // Antes de salir a unir, se sube lo que falte: la página se vuelve a cargar.
      on(`account-link-${provider}`, () => void cloud.tick(true).then(() => location.assign(cloud.providerUrl(provider, true))));
    }
    this.el<HTMLAnchorElement>('account-elsewhere').href = PUBLIC_URL;
    on('account-create', () => void this.run(() => cloud.create()));
    on('account-have', () => this.showEnter(true));
    this.el<HTMLFormElement>('account-enter').addEventListener('submit', (e) => {
      e.preventDefault();
      const field = this.el<HTMLInputElement>('account-code-input');
      if (field.value.trim()) void this.run(() => cloud.enter(field.value), () => (field.value = ''));
    });
    on('account-nick-new', () => void this.run(() => cloud.newNickname()));
    on('account-code-copy', () => void this.copy());
    on('account-code-new', () => {
      const make = () => void this.run(() => cloud.newCode());
      // Sin código todavía no hay nada que anular: un solo toque.
      if (cloud.state().hasCode) this.twice('account-code-new', make);
      else make();
    });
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

  open(back?: Return, closed?: () => void): void {
    this.closed = closed ?? null;
    this.entering = false;
    this.panel.hidden = false;
    this.info = this.read();
    this.status(back ? t(back === 'espera' ? 'account.wait' : `account.back.${back}`) : '');
    this.onOpen();
    this.paint();
    this.el('account-back').focus();
  }

  private close(): void {
    this.disarm();
    this.panel.hidden = true;
    this.el('account-button').focus();
    const done = this.closed;
    this.closed = null;
    done?.();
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
    const usable = (provider: Provider) => s.providers.includes(provider) && !(provider === 'google' && this.inApp);
    for (const provider of ['google', 'github'] as const) {
      this.el(`account-${provider}`).hidden = !usable(provider);
      this.el(`account-link-${provider}`).hidden = !usable(provider) || s.linked.includes(provider);
    }
    this.el('account-inapp').hidden = !(this.inApp && s.providers.includes('google'));
    this.el('account-elsewhere').hidden = !s.elsewhere;
    if (!s.signedIn) return;
    this.el('account-nick').textContent = s.nickname ? nicknameText(s.nickname, getLang()) : '';
    this.el('account-saved').textContent = t(s.pending ? 'account.pending' : 'account.saved');
    this.el('account-saved').classList.toggle('pending', s.pending);
    this.el('account-when').textContent = s.pending ? t('account.pendingWhen') : this.since(s.savedAt);
    this.el('account-ticket').hidden = !s.code;
    this.el('account-code-copy').hidden = !s.code;
    this.el('account-code').textContent = s.code ?? '';
    this.el('account-nocode').hidden = !!s.code;
    this.el('account-nocode').textContent = t(s.hasCode ? 'account.noCode' : 'account.codeNone');
    this.el('account-keep').hidden = !s.code;
    this.el('account-keep').textContent = t(s.linked.length ? 'account.keepLinked' : 'account.keepCode');
    const make = this.el<HTMLButtonElement>('account-code-new');
    if (this.armed?.button !== make) make.textContent = t(s.hasCode ? 'account.newCode' : 'account.makeCode');
    const linked = this.el('account-linked');
    linked.hidden = !s.linked.length;
    linked.textContent = t('account.linked', { list: s.linked.map((p) => NAMES[p]).join(', ') });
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
