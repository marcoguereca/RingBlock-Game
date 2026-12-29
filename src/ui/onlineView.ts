import { getLang, t } from '../i18n';
import { nicknameText } from '../i18n/nicknames';
import type { OnlineState } from '../net/online';
import type { Player, Side } from '../net/protocol';
import type { How } from '../game/onlineMode';

// Lo que se ve encima del ring en el modo en línea: a quién se espera, el rival que llegó, los cortes
// y el resultado.

export interface OnlineActions {
  leave(): void;
  share(): void;
  retry(): void;
  search(): void;
  rematch(): void;
}

export const nickOf = (p: Player) => nicknameText(p.apodo, getLang());

export class OnlineView {
  private readonly el: (id: string) => HTMLElement;
  private side: Side = 0;
  private deadline = 0;

  constructor(root: Document, private readonly touch: boolean, a: OnlineActions) {
    this.el = (id) => root.getElementById(id)!;
    for (const [id, act] of [
      ['net-leave', a.leave], ['net-share', a.share], ['net-retry', a.retry], ['net-search', a.search],
      ['net-again', a.rematch], ['net-other', a.search], ['net-menu', a.leave],
    ] as const) this.el(id).addEventListener('click', () => act());
  }

  /** Mientras no hay rival. */
  waiting(how: How, s: OnlineState): void {
    this.hide();
    const bar = this.el('net-bar');
    bar.hidden = false;
    const text =
      s.s === 'sin-conexion'
        ? t('net.offline')
        : s.s === 'adios'
          ? t(how.kind === 'entrar' && how.pase ? 'net.lostRoom' : `net.bye.${s.motivo}`)
          : t(how.kind === 'buscar' ? 'net.searching' : 'net.friend');
    this.el('net-text').textContent = text;
    this.el('net-share').hidden = !(how.kind === 'invitar' && s.s === 'invitando');
    this.el('net-retry').hidden = s.s !== 'sin-conexion';
    this.el('net-search').hidden = s.s !== 'adios' || s.motivo === 'version';
    bar.classList.toggle('busy', s.s === 'buscando' || s.s === 'invitando');
  }

  /** Aviso corto en la barra: enlace copiado, o el enlace si no se pudo copiar. */
  note(text: string): void {
    this.el('net-text').textContent = text;
  }

  found(players: [Player, Player], side: Side, photo: (p: Player) => string): void {
    this.hide();
    this.side = side;
    ([side, 1 - side] as Side[]).forEach((i, k) => {
      const card = this.el(`net-player-${k}`);
      card.dataset.seat = String(i);
      const url = photo(players[i]);
      const img = card.querySelector('img')!;
      img.hidden = !url;
      if (url) img.src = url;
      card.querySelector('b')!.textContent = nickOf(players[i]);
    });
    this.el('net-how').textContent = t(this.touch ? 'net.howTouch' : 'net.howKeys');
    this.el('net-found').hidden = false;
  }

  fighting(): void {
    this.hide();
  }

  paused(lado: Side, ms: number): void {
    this.hide();
    this.deadline = performance.now() + ms;
    this.el('net-away').hidden = false;
    this.el('net-away-text').textContent = t(lado === this.side ? 'net.reconnect' : 'net.rivalAway');
    this.tick(0);
  }

  /** El rival se enseña hasta que empieza el 3, 2, 1 (lo pone el marcador); y los segundos para volver. */
  tick(startsInMs: number): void {
    if (startsInMs <= 3000) this.el('net-found').hidden = true;
    if (this.el('net-away').hidden) return;
    const left = String(Math.max(0, Math.ceil((this.deadline - performance.now()) / 1000)));
    if (this.el('net-away-secs').textContent !== left) this.el('net-away-secs').textContent = left;
  }

  /** `score`: asaltos míos y del rival. */
  result(s: Extract<OnlineState, { s: 'fin' | 'adios' }>, score: [number, number]): void {
    const again = this.el('net-again') as HTMLButtonElement;
    const sub = this.el('net-sub');
    const fresh = this.el('net-result').hidden;
    if (s.s === 'fin' || fresh) this.hide();
    this.el('net-result').hidden = false;
    this.el('net-score').textContent = score.join(' – ');
    if (s.s === 'adios') {
      // Al terminar solo se fue el otro; a media pelea se perdió la sala.
      if (fresh) this.el('net-title').textContent = t('net.lostRoom');
      sub.textContent = t(fresh ? `net.bye.${s.motivo}` : 'net.gone');
      again.hidden = true;
      this.el('net-other').focus();
      return;
    }
    const won = s.ganador === this.side;
    this.el('net-title').textContent = t(s.ganador === -1 ? 'wait.tie' : won ? 'wait.won' : 'net.lost');
    again.hidden = s.motivo === 'desconexion';
    again.disabled = s.pide === this.side;
    sub.textContent =
      s.pide !== null
        ? t(s.pide === this.side ? 'net.asked' : 'net.wants')
        : s.motivo === 'pelea'
          ? ''
          : s.motivo === 'tiempo'
            ? t('net.end.tiempo')
            : t(`net.end.${s.motivo}.${won ? 'rival' : 'you'}`);
    if (fresh) (again.hidden ? this.el('net-other') : again).focus();
  }

  hide(): void {
    for (const id of ['net-bar', 'net-found', 'net-away', 'net-result']) this.el(id).hidden = true;
  }
}
