// «Récords de hoy»: podio de tres, el cuarto, el quinto y tu lugar, cada quien con su robot. Se abre
// desde la pantalla del reto del día.
import type { CloudState } from '../account/cloud';
import { getLang, t } from '../i18n';
import { nicknameText } from '../i18n/nicknames';
import { robotPhoto } from '../render/robotPhoto';
import { TICK_RATE } from '../data/timing';
import type { RecordRow, RecordTable } from '../save/replay';
import { recordsView, type RecordsView } from './recordsView';

export interface RecordsActions {
  load(dia: string): Promise<RecordTable | 'offline'>;
  status(dia: string): 'none' | 'pending' | 'sent' | 'old';
  signedIn(): CloudState['signedIn'];
  /** Ir a crear la cuenta; al cerrarla se vuelve aquí. */
  join(): void;
}

export class RecordsPanel {
  private readonly panel: HTMLElement;
  /** Cambia al abrir o cerrar: lo que llegue tarde de antes se ignora. */
  private turn = 0;

  private readonly onKey = (e: KeyboardEvent) => {
    if (!this.isOpen || e.defaultPrevented) return;
    // Mientras está abierta, el teclado es suyo: las flechas no cambian de robot detrás.
    e.stopPropagation();
    if (e.code === 'Escape') {
      e.preventDefault();
      this.back();
    }
  };

  constructor(
    private readonly root: Document,
    private readonly actions: RecordsActions,
  ) {
    this.panel = this.el('records');
    this.el('records-back').addEventListener('click', () => this.back());
    this.panel.addEventListener('click', (e) => {
      if (e.target === this.panel) this.back();
    });
    this.el('records-join').addEventListener('click', () => actions.join());
    window.addEventListener('keydown', this.onKey, true);
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  /** `goal`: la frase del reto, como la dice el referee. */
  open(dia: string, goal: string): void {
    const turn = ++this.turn;
    this.el('records-goal').textContent = goal;
    this.draw(null, turn);
    this.panel.hidden = false;
    // Lo de atrás no recibe el foco del teclado mientras la tabla está abierta.
    this.el('challenge').inert = true;
    this.el('records-back').focus();
    void this.actions.load(dia).then((table) => {
      if (turn === this.turn) this.draw(recordsView(table, this.actions.status(dia), this.actions.signedIn()), turn);
    });
  }

  close(): void {
    this.turn++;
    this.panel.hidden = true;
    this.el('challenge').inert = false;
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey, true);
  }

  private back(): void {
    this.close();
    this.root.getElementById('challenge-records')?.focus();
  }

  /** `view` null = todavía cargando. */
  private draw(view: RecordsView | null, turn: number): void {
    const photos: { img: HTMLImageElement; row: RecordRow }[] = [];
    const make = (tag: string, className = '', text = '') => {
      const el = this.root.createElement(tag);
      el.className = className;
      el.textContent = text;
      return el;
    };
    const photo = (row: RecordRow) => {
      const img = this.root.createElement('img');
      img.alt = '';
      photos.push({ img, row });
      return img;
    };
    const name = (row: RecordRow) => {
      const nick = nicknameText(row.apodo, getLang());
      return row.yo ? t('records.you', { name: nick }) : nick;
    };
    const time = (row: RecordRow) => t('records.time', { s: (row.ticks / TICK_RATE).toFixed(1) });

    // El podio se ve 2, 1, 3; un lugar libre queda como un escalón vacío.
    this.el('records-podium').replaceChildren(
      ...(view?.podium ?? [null, null, null]).map((row, i) => {
        const place = [2, 1, 3][i];
        const li = make('li', `p${place}${row?.yo ? ' you' : ''}`);
        if (row) li.append(photo(row), make('span', '', name(row)), make('strong', '', time(row)));
        li.append(make('i', '', String(place)));
        return li;
      }),
    );
    const line = (row: RecordRow, i: number) => {
      const li = make('li', row.yo ? 'you' : i % 2 ? 'alt' : '');
      li.append(make('b', '', String(row.lugar)), photo(row), make('span', '', name(row)), make('strong', '', time(row)));
      return li;
    };
    const rows = (view?.list ?? []).map(line);
    if (view?.mine) {
      if (view.mine.lugar > 6) rows.push(make('li', 'dots', '...'));
      rows.push(line(view.mine, 0));
    }
    this.el('records-rows').replaceChildren(...rows);
    const note = this.el('records-note');
    note.textContent = view ? (view.note ? t(view.note) : '') : t('records.loading');
    note.hidden = !note.textContent;
    this.el('records-join').hidden = !view?.join;

    // Las fotos se hacen de una en una para no trabar el celular.
    const next = () => {
      const one = photos.shift();
      if (!one || turn !== this.turn) return;
      const src = robotPhoto(one.row.robot, one.row.pintura);
      if (src) one.img.src = src;
      setTimeout(next);
    };
    setTimeout(next);
  }

  private el(id: string): HTMLElement {
    return this.root.getElementById(id)!;
  }
}
