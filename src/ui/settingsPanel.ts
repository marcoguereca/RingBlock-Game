import { resetSettings, type LanguageSetting, type Quality, type Settings } from '../save/settings';
import { t } from '../i18n';

// Panel de configuración: lo abre el menú o la pausa. Avisa cada cambio para aplicarlo y guardarlo.

export class SettingsPanel {
  private readonly panel: HTMLElement;
  private readonly el: {
    master: HTMLInputElement;
    sfx: HTMLInputElement;
    music: HTMLInputElement;
    quality: HTMLSelectElement;
    motion: HTMLInputElement;
    fps: HTMLInputElement;
    usage: HTMLInputElement;
    language: HTMLSelectElement;
    fullscreen: HTMLButtonElement;
  };
  private returnFocus: HTMLElement | null = null;
  private onClose: (() => void) | null = null;
  /** Cambiar de idioma recarga la página: en plena pelea no se ofrece. */
  private languageLocked = false;

  constructor(
    root: Document,
    private settings: Settings,
    private readonly onChange: (s: Settings) => void,
    /** Intenta sonar y devuelve qué decirle a la persona. */
    onTestSound: () => Promise<string>,
    /** Donde no se mide, la casilla no se enseña. */
    usageAvailable: boolean,
  ) {
    const $ = <T extends HTMLElement>(id: string) => root.getElementById(id) as T;
    this.panel = $('settings');
    this.el = {
      master: $('set-master'),
      sfx: $('set-sfx'),
      music: $('set-music'),
      quality: $('set-quality'),
      motion: $('set-motion'),
      fps: $('set-fps'),
      usage: $('set-usage'),
      language: $('set-language'),
      fullscreen: $('set-fullscreen'),
    };
    this.el.usage.closest('fieldset')!.hidden = !usageAvailable;
    const read = () => {
      this.settings = {
        masterVolume: Number(this.el.master.value),
        sfxVolume: Number(this.el.sfx.value),
        musicVolume: Number(this.el.music.value),
        quality: this.el.quality.value as Quality,
        reducedMotion: this.el.motion.checked,
        showFps: this.el.fps.checked,
        language: this.el.language.value as LanguageSetting,
        usage: this.el.usage.checked,
      };
      this.paint();
      this.onChange(this.settings);
    };
    for (const input of [this.el.master, this.el.sfx, this.el.music]) input.addEventListener('input', read);
    for (const input of [this.el.quality, this.el.motion, this.el.fps, this.el.language, this.el.usage]) input.addEventListener('change', read);
    this.el.fullscreen.addEventListener('click', () => this.toggleFullscreen());
    document.addEventListener('fullscreenchange', () => this.paintFullscreen());
    $('settings-sound').addEventListener('click', () => {
      void onTestSound().then((text) => {
        const status = $('settings-sound-status');
        status.textContent = text;
        status.hidden = false;
      });
    });
    $('settings-reset').addEventListener('click', () => {
      this.settings = resetSettings(this.settings, this.languageLocked);
      this.paint();
      this.onChange(this.settings);
    });
    $('settings-close').addEventListener('click', () => this.close());
    this.panel.addEventListener('click', (e) => {
      if (e.target === this.panel) this.close();
    });
    this.paint();
  }

  get isOpen(): boolean {
    return !this.panel.hidden;
  }

  open(onClose?: () => void, languageLocked = false): void {
    this.languageLocked = languageLocked;
    this.el.language.parentElement!.hidden = languageLocked;
    this.returnFocus = document.activeElement as HTMLElement | null;
    this.onClose = onClose ?? null;
    this.paint();
    this.panel.querySelector<HTMLElement>('#settings-sound-status')!.hidden = true;
    this.panel.hidden = false;
    this.el.master.focus();
  }

  close(): void {
    if (!this.isOpen) return;
    this.panel.hidden = true;
    this.returnFocus?.focus();
    const cb = this.onClose;
    this.onClose = null;
    cb?.();
  }

  /** La casilla cambió en otra pestaña. Lo demás no se toca. */
  showUsage(usage: boolean): void {
    this.settings = { ...this.settings, usage };
    this.el.usage.checked = usage;
  }

  private paint(): void {
    const s = this.settings;
    this.el.master.value = String(s.masterVolume);
    this.el.sfx.value = String(s.sfxVolume);
    this.el.music.value = String(s.musicVolume);
    this.el.quality.value = s.quality;
    this.el.motion.checked = s.reducedMotion;
    this.el.fps.checked = s.showFps;
    this.el.language.value = s.language;
    this.el.usage.checked = s.usage;
    for (const input of [this.el.master, this.el.sfx, this.el.music]) {
      const out = this.panel.querySelector<HTMLOutputElement>(`output[for="${input.id}"]`);
      if (out) out.textContent = input.value;
    }
    this.paintFullscreen();
  }

  private paintFullscreen(): void {
    const can = !!document.documentElement.requestFullscreen;
    this.el.fullscreen.hidden = !can;
    this.el.fullscreen.textContent = t(document.fullscreenElement ? 'settings.exitFullscreen' : 'settings.fullscreen');
  }

  private toggleFullscreen(): void {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen().catch(() => {});
  }
}
