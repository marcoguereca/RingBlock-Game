import * as THREE from 'three';
import { RING_CLASICO, RING_GRANDE } from '../data/arenas';
import { ENVIRONMENTS, type EnvironmentId } from '../data/environments';
import { MODES } from '../data/modes';
import type { RobotId } from '../data/robots';
import { TICK_RATE } from '../data/timing';
import { KeyboardInput } from '../input/keyboard';
import { TouchControls } from '../input/touch';
import { goLandscape, isPortrait } from '../ui/landscape';
import { oldCopy, PUBLIC_URL, SHARE_URL, shareResult, type ShareWays } from '../ui/share';
import { keepFitted } from '../ui/fit';
import { ArenaView, toWorld, WATER_Y } from '../render/arenaView';
import { SeaView, WATER } from '../render/seaView';
import { Scenery } from '../render/scenery';
import { HazardView } from '../render/hazardView';
import { PreviewView } from '../render/previewView';
import { WorkshopScreen } from '../ui/workshopScreen';
import { BENCH_TOP, WorkshopView } from '../render/workshopView';
import { RefereeView } from '../render/refereeView';
import { ShopView, type ShopLook } from '../render/shopView';
import { ShopPanel, type ShopArt, type ShopRow, type ShopScreenView } from '../ui/shopPanel';
import { SKIN_IDS, weekPieces, type SkinPiece } from '../data/skins';
import { challengesOf, weeklyBout, type WeeklyChallenge } from '../rules/weekly';
import { addWin, loadWeekly, saveWeekly, weekOf, winsOf, type Weekly } from '../save/weekly';
import { Effects } from '../render/effects';
import { Music } from '../audio/music';
import { Sfx } from '../audio/sfx';
import { trackFor } from '../data/music';
import { SelectScreen } from '../ui/selectScreen';
import { disposeObject3D } from '../render/dispose';
import { createRenderer, resizeRenderer } from '../render/renderer';
import { RobotView } from '../render/robotView';
import { parseArena } from '../rules/arena';
import { createBout, rematch, stepBout, timeLeftTicks, type BoutEvent, type BoutState } from '../rules/bout';
import { boostStats, deriveStats } from '../rules/stats';
import { DIR_VECTORS, NO_INTENT, type Intent, type MatchState, type ModeConfig, type RobotState, RobotStats } from '../rules/types';
import { ControlsPanel } from '../ui/controlsPanel';
import { messagesUrl, sendMessage } from '../feedback/send';
import { HelpPanel } from '../ui/helpPanel';
import { createCloud, type Cloud } from '../account/cloud';
import { AccountPanel, RETURNS, type Return } from '../ui/accountPanel';
import { RecordsPanel } from '../ui/recordsPanel';
import { robotPhoto } from '../render/robotPhoto';
import type { SaveData } from '../save/merge';
import { version } from '../../package.json';
import { Tutorial } from './Tutorial';
import type { Lesson } from '../rules/tutorial';
import { isHalfway, needsTutorial, setHalfway } from '../save/tutorial';
import { Hud, type Seat } from '../ui/hud';
import { Menu, type Opponent } from '../ui/menu';
import { createBrain, think, type AiBrain } from '../ai/brain';
import { AI_LEVELS } from '../data/ai';
import { PAINTS, paintSwatch, type PaintId } from '../data/paints';
import { buildParts, DROPS, isOriginal, PART_SOURCES, SLOTS, STARTER, stockBuild, withSides, type Build, type RivalId, type Slot } from '../data/parts';
import { PHASES, phaseOf, rivalKnobs, RIVALS } from '../data/tournament';
import { recordWait, grantSkin, isChampion, markTutorial, loadProgress, partCount, owns, sanitizeProgress as loadProgressFrom, recordWin, saveProgress, setPaint, setPart, resetBuild, unlockedEnvironments, unlockedPaints, deleteCombo, saveCombo, type FighterId, type Progress } from '../save/progress';
import { fighterBuild, duelPicks, fighterName, fighterPaint, fighterTagline, isUsable, ownedSlots, rivalStock, roster } from '../save/roster';
import { createPartThumbs } from '../render/partThumbs';
import { PrizeScreen } from '../ui/prizeScreen';
import { TournamentScreen } from '../ui/tournamentScreen';
import { IslandScreen } from '../ui/islandScreen';
import { StreetView } from '../render/streetView';
import type { StationId } from '../data/street';
import { TourView } from '../render/tourView';
import type { BladeChoice, RobotPaints } from '../ui/selectScreen';
import { OnlinePanel } from '../ui/onlinePanel';
import { nickOf, OnlineView } from '../ui/onlineView';
import { Online, type OnlineState } from '../net/online';
import { boutHash } from '../net/fight';
import { AWAY_MS, type Player, type Start } from '../net/protocol';
import { homeUrl, inviteCode, inviteLink } from '../net/invite';
import { randomNickname, type Nickname } from '../i18n/nicknames';
import { OnlineMode, type How } from './onlineMode';
import { WaitRoom } from './waitRoom';
import { floorColor, paintRival } from '../data/floorColors';
import { RoyaleMenu, type RoyaleSetup } from '../ui/royaleMenu';
import { PauseMenu } from '../ui/pauseMenu';
import { SettingsPanel } from '../ui/settingsPanel';
import { adminAllowed, AdminPanel, hooksAllowed } from '../ui/adminPanel';
import { ChallengePanel, type ChallengeView } from '../ui/challengePanel';
import { CHEER, vibrate } from '../ui/haptics';
import { stageOf } from '../ui/challengeStage';
import { factFor } from '../i18n/facts';
import { challengeFor, DASHES, judge, ruleIntent, type Challenge, type Verdict } from '../rules/challenge';
import { createRun, encodeInputs, RULES_VERSION, stepRun, type ReplayRun } from '../rules/replay';
import { bestFor, dayKey, grantShield, loadDaily, recordChallenge, saveDaily, streakAt, type Daily, moodAt, weekAt } from '../save/daily';
import type { Cue } from '../render/introTimeline';
import { IntroView } from '../render/introView';
import { IntroScreen } from '../ui/introScreen';
import { SETTINGS_KEY, browserStorage, languageReloadUrl, saveSettings, startSettings, storedUsage, type Settings } from '../save/settings';
import { getLang, resolveLang, t } from '../i18n';
import type { Metrics } from '../metrics/metrics';
import { envName, envTip, levelName, paintName, partName, phaseName, rivalBlurb, slotName, stationName, winTitle } from '../i18n/names';

// El director: junta intenciones, avanza las reglas a paso fijo y avisa al dibujo y al HUD.

const TICK = 1 / TICK_RATE;
/** island = la calle del gran estadio · menu = dificultad o Battle Royale (sobre la calle) · tour = islitas del torneo. */
type Screen = 'intro' | 'island' | 'menu' | 'tour' | 'garage' | 'select' | 'playing';
type ModeId = ModeConfig['id'];

const isSlot = (p: SkinPiece): p is Slot => (SLOTS as readonly string[]).includes(p);

/** Pelea de reto en curso: la del día o una de la semana (`weekly`). */
interface Run {
  c: Challenge;
  dashes: number;
  verdict: Verdict | null;
  ticks: number;
  after: number;
  weekly?: { w: WeeklyChallenge; week: ReturnType<typeof weekOf> };
  /** Solo en el reto del día: la pelea repetible y lo que se ha apretado, para los récords. */
  daily?: { run: ReplayRun; steps: Intent[] };
}

/** Segundos con un decimal (30 pasos = 1 s). */
const seconds = (ticks: number) => (ticks / TICK_RATE).toFixed(1);

/** ¿Es un robot inicial tal como viene? */
const isStarterRobot = (b: Build) => isOriginal(b.carcasa as RobotId) && b.laterales === null && [b.motores, b.llantas, b.cuchilla].every((s) => s === b.carcasa);

export class Game {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
  private readonly input: KeyboardInput;
  private readonly touch: TouchControls;
  /** Pantalla táctil (o ?tactil=1 para probar en computadora): palanca, botón y solo contra la computadora. */
  private readonly isTouch =
    new URLSearchParams(window.location.search).get('tactil') === '1' || window.matchMedia('(pointer: coarse)').matches;
  private readonly hud = new Hud(document);
  private readonly arena = parseArena(RING_CLASICO);
  private readonly arenaView: ArenaView;
  /** Ring grande de Battle Royale. */
  private readonly bigArena = parseArena(RING_GRANDE);
  private readonly bigArenaView: ArenaView;
  private readonly royaleMenu: RoyaleMenu;
  /** Battle Royale en curso (o por empezar), o null en las peleas de 2. */
  private royale: RoyaleSetup | null = null;
  private readonly onlinePanel: OnlinePanel;
  /** Se está eligiendo robot para jugar en línea. */
  private online = false;
  private readonly onlineView: OnlineView;
  /** Buscar, invitar o entrar con un enlace. */
  private how: How = { kind: 'buscar' };
  /** Modo en línea en curso: la sala de espera y después la pelea. */
  private net: OnlineMode | null = null;
  /** La última pelea en línea cuyo final ya se contó. */
  private countedDuel: Start | null = null;
  /** Colores del piso en la sala de espera: el mío y el de la computadora. */
  private waitColors: [number, number] = [0, 0];
  /** Robot que tenía el segundo lugar, para devolverlo al salir de la sala. */
  private waitSeat: FighterId = 'titan';
  /** Los minijuegos de la espera, o null. */
  private get wait(): WaitRoom | null {
    return this.net?.wait ?? null;
  }

  /** La pelea en línea, o null si todavía no hay rival. */
  private get duel(): OnlineMode | null {
    return this.net?.fighting ? this.net : null;
  }

  /** Reto del día en curso, o null en las demás peleas. */
  private run: Run | null = null;
  private weekly: Weekly = loadWeekly(browserStorage());
  /** Tutorial en curso, o null. */
  private tutorial: Tutorial | null = null;
  private readonly shopPanel: ShopPanel;
  private readonly shopView = new ShopView();
  /** La vitrina enseña la skin completa en vez de lo que ya tienes. */
  private shopFull = false;
  /** Hacia dónde mira la cámara que sigue al robot en el menú (celular). */
  /** Lo que la tienda dice sobre la última pelea, y la pieza que cae si se ganó. */
  private shopResult: { banner: string; piece: SkinPiece | null } | null = null;
  private daily: Daily = loadDaily(browserStorage());
  private readonly challengePanel: ChallengePanel;
  /** Día que muestra el panel del reto (el de la pelea, aunque ya pasara la medianoche). */
  private panelDay = '';
  /** Lo que muestra el panel del reto sobre la última pelea. */
  private challengeResult: { outcome: string; won: boolean; fresh: boolean; milestone: string | null } | null = null;
  /** Robots de la computadora en Battle Royale, en los lugares que no son de personas. */
  private rivals: FighterId[] = [];
  private readonly sea: SeaView;
  /** Paisaje del ambiente: agua, cielo, luces y decoración. */
  private readonly scenery: Scenery;
  /** Sombra y tallo del peligro "cosas que caen". */
  private readonly hazardView = new HazardView();
  /** Ambiente de la pelea actual (en el torneo, el del rival). */
  private env: EnvironmentId = 'mar';
  /** Solo pruebas: obliga un ambiente en 1 y 2 jugadores. */
  private forcedEnv: EnvironmentId | null = null;
  private readonly controls: ControlsPanel;
  private readonly menu: Menu;
  private readonly select: SelectScreen;
  private readonly previews: PreviewView[];
  private readonly garage: WorkshopScreen;
  /** Robot que se está viendo en el taller (puede ser un rival incompleto). */
  private garageId: FighterId = 'brick';
  private readonly thumbs = createPartThumbs();
  private readonly prize = new PrizeScreen(document);
  /** Encoge las ventanas y tarjetas que no quepan en la pantalla. */
  private readonly unfit = keepFitted(document, '.overlay .panel, #prize .prize-box, #controls-panel .panel, #select .pick, #garage .stats-card');
  private readonly workshop = new WorkshopView();
  private readonly refereeView = new RefereeView();
  /** Robot grande que gira en la mesa del taller. */
  private readonly garagePreview: PreviewView;
  private pendingMode: ModeId = 'arcade';
  /** Rival elegido en el menú. */
  private opponent: Opponent = { kind: 'cpu', level: 'normal' };
  /** Por cada lugar, el cerebro de la computadora, o null si lo maneja una persona. */
  private brains: (AiBrain | null)[] = [null, null];
  private readonly effects = new Effects();
  private readonly sfx = new Sfx();
  private readonly music = new Music(() => this.sfx.context());
  private splashed: boolean[] = [];
  /** Robots que van volando (lanzados por las cajas), para el golpe al aterrizar. */
  private airborne: boolean[] = [];
  private lastCount = -1;
  private readonly pauseMenu: PauseMenu;
  private readonly settingsPanel: SettingsPanel;
  private readonly help: HelpPanel;
  private account: AccountPanel | null = null;
  private cloud: Cloud | null = null;
  private cloudTimer = 0;
  /** Se volvió de Google o GitHub: se cuenta cómo fue al llegar al estadio. */
  private accountReturn: Return | null = null;
  private records: RecordsPanel | null = null;
  /** Al salir del juego se sube lo pendiente; al volver se trae lo de otros aparatos. */
  private readonly onVisibility = () => {
    if (document.visibilityState === 'hidden') {
      this.metrics.hidden();
      this.syncCloud(true);
    } else {
      // Antes de volver a mandar: a una pestaña congelada el aviso de las otras le puede llegar tarde.
      this.syncUsage();
      this.metrics.visible();
      void this.cloud?.start().then(() => this.account?.paint());
    }
  };
  /** Otra pestaña cambió las opciones (sin clave: se borró todo el guardado). */
  private readonly onStorage = (e: StorageEvent) => {
    if (e.key === SETTINGS_KEY || e.key === null) this.syncUsage();
  };
  /** Al volver de otra aplicación (por ejemplo, de compartir el enlace) la conexión pudo cortarse. */
  private readonly onBack = () => {
    if (document.visibilityState === 'visible') this.net?.net.wake();
  };
  private settings: Settings = startSettings(browserStorage(), window.location.search);
  private readonly sun: THREE.DirectionalLight;
  private readonly fpsEl = document.getElementById('fps')!;
  private fpsFrames = 0;
  private fpsTime = 0;
  private maxDpr = 2;
  /** Pausa pedida por el jugador (botón o Esc). */
  private userPaused = false;
  private readonly onGlobalKey = (e: KeyboardEvent) => {
    if (e.code !== 'Escape' && e.code !== 'KeyP') return;
    if (e.defaultPrevented || e.repeat) return;
    if (this.settingsPanel.isOpen) {
      if (e.code === 'Escape') this.settingsPanel.close();
      return;
    }
    if (this.panelOpen || this.screen !== 'playing') return;
    if (this.userPaused) this.resume();
    else this.pause();
  };
  private bout!: BoutState;
  /** Robot elegido por cada jugador. */
  private picks: FighterId[] = ['brick', 'titan'];
  /** Cuchillas laterales pedidas al elegir robot (null = como viene). */
  private blades: BladeChoice[] = [null, null];
  /** Pintura de cada jugador en la partida actual. */
  private paints: PaintId[] = ['original', 'original'];
  /** Progreso del torneo y pinturas del jugador 1 (guardado en el navegador). */
  private progress: Progress = loadProgress(browserStorage());
  /** Pinturas del jugador 2 en 2 jugadores (solo mientras el juego está abierto). */
  private p2Paints: RobotPaints = { brick: 'original', speedy: 'original', titan: 'original' };
  /** Rival del torneo que se está jugando (índice en RIVALS) o null en partida rápida. */
  private tourIndex: number | null = null;
  /** La última partida del torneo la ganó el jugador. */
  private tourWon = false;
  private readonly tournament: TournamentScreen;
  private shownMatch: MatchState | null = null;
  private views: RobotView[] = [];
  private screen: Screen = 'island';
  private readonly island = new StreetView();
  private readonly tourView = new TourView();
  private readonly islandUi: IslandScreen;
  /** Al llegar el robot a la estación, entrar (se pidió con clic o toque). */
  private enterOnArrive = false;
  /** Acercamiento de la cámara: 1 en el ring y el taller; más lejos para ver toda la cadena del torneo. */
  private camZoom = 1;
  /** Pixeles que se corre la imagen a la izquierda (mapa del torneo en celular). */
  private camLeft = 0;
  private accumulator = 0;
  private last = 0;
  private frame = 0;
  private rafId = 0;
  private paused = false;
  private panelOpen = false;
  /** Semilla para la próxima partida; null = al azar; 'fixed' = salidas fijas del mapa (pruebas). */
  private nextSeed: number | 'fixed' | null = null;
  private elapsed = 0;
  private readonly intro = new IntroView((kind) => this.introSound(kind));
  private introUi!: IntroScreen;

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly metrics: Metrics,
  ) {
    this.renderer = createRenderer(canvas);
    // Cielo y lejanía color papel, como un grabado antiguo: el mar se pierde en el papel.
    this.scene.background = new THREE.Color(0xefe4cc);
    this.scene.fog = new THREE.Fog(0xefe4cc, 34, 64);
    const hemi = new THREE.HemisphereLight(0xfff6e6, 0x2c4670, 1.35);
    this.scene.add(hemi);
    const sun = (this.sun = new THREE.DirectionalLight(0xfff1dc, 2.2));
    sun.position.set(-6, 12, 7);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 40 });
    this.scene.add(sun, sun.target);
    this.arenaView = new ArenaView(this.arena);
    this.scene.add(this.arenaView.group);
    this.bigArenaView = new ArenaView(this.bigArena);
    this.bigArenaView.group.visible = false;
    this.scene.add(this.bigArenaView.group);
    // Sin hueco bajo el ring: así el torneo (islitas sueltas) también tiene agua alrededor.
    this.sea = new SeaView(WATER_Y, 0);
    this.scene.add(this.sea.group);
    this.scenery = new Scenery(this.scene, this.sea, hemi, sun, WATER_Y);
    this.scene.add(this.hazardView.group);
    this.scene.add(this.effects.mesh);
    this.island.group.visible = false;
    this.tourView.group.visible = false;
    this.scene.add(this.island.group, this.tourView.group);
    this.island.onArrive = (id) => {
      if (!this.enterOnArrive) return;
      this.enterOnArrive = false;
      if (this.screen === 'island' && !this.tutorial) this.enterStation(id);
    };
    this.island.onPlace = () => this.updateStationCard();
    canvas.addEventListener('pointerdown', this.onCanvasDown);
    canvas.addEventListener('pointermove', this.onCanvasMove);
    canvas.addEventListener('pointerup', this.onCanvasUp);
    canvas.addEventListener('pointercancel', this.onCanvasCancel);

    this.input = new KeyboardInput(window, undefined, (code) => {
      if (code === 'KeyR' && this.screen === 'playing' && this.bout.phase === 'matchOver' && !this.prize.open && !this.panelOpen && !this.settingsPanel.isOpen) this.rematchAction();
    });
    document.body.classList.toggle('touch', this.isTouch);
    if (this.isTouch) {
      // Al elegir modo (un toque real) se pide pantalla completa y celular acostado.
      document.addEventListener('click', () => void goLandscape());
      // Si giran el celular a vertical a media pelea, se pausa.
      window.matchMedia('(orientation: portrait)').addEventListener('change', () => {
        if (isPortrait() && this.screen === 'playing' && !this.userPaused) this.pause();
        this.input.clear();
        this.touch.releaseAll();
      });
    }
    this.touch = new TouchControls(document, this.input, 0);
    this.controls = new ControlsPanel(document, (open) => {
      this.panelOpen = open;
      this.input.clear();
    }, () => this.startTutorial());
    this.menu = new Menu(
      document,
      (mode, opponent) => {
        // En celular solo se juega contra la computadora (ARQUITECTURA.md, decisión 12).
        this.opponent = this.isTouch && opponent.kind === 'local' ? { kind: 'cpu', level: 'normal' } : opponent;
        this.tourIndex = null;
        this.royale = null;
        this.blades = [null, null];
        this.showSelect(mode);
      },
      () => this.rematchAction(),
      () => this.backFromMatch(),
      () => this.showIsland(),
    );
    this.challengePanel = new ChallengePanel(document, {
      back: () => this.showIsland(),
      play: () => this.startChallenge(this.panelDay),
      pick: (step) => this.pickChallengeRobot(step),
      share: () => this.shareChallenge(),
      records: () => {
        this.sfx.ui();
        this.openRecords();
      },
      next: () => {
        this.sfx.ui();
        this.challengeResult = null;
        this.challengePanel.show(this.challengeView(challengeFor(this.panelDay)));
      },
    });
    this.shopPanel = new ShopPanel(document, {
      back: () => this.showIsland(),
      play: (row) => this.startWeekly(row),
      full: (on) => {
        this.shopFull = on;
        this.sfx.ui();
        this.refreshShop();
      },
      wear: () => this.wearSkin(),
      pick: (step) => this.pickShopRobot(step),
    });
    document.getElementById('challenge-open')!.addEventListener('click', () => {
      this.sfx.ui();
      this.showChallenge();
    });
    this.onlinePanel = new OnlinePanel(
      document,
      () => {
        this.sfx.ui();
        this.pickOnline({ kind: 'buscar' });
      },
      () => {
        this.sfx.ui();
        this.pickOnline({ kind: 'invitar' });
      },
      () => {
        this.sfx.ui();
        this.pickLocal();
      },
      () => this.showIsland(),
    );
    this.onlineView = new OnlineView(document, this.isTouch, {
      leave: () => {
        this.sfx.ui();
        this.showIsland();
      },
      share: () => this.shareInvite(),
      retry: () => {
        this.net?.net.again();
        this.canvas.focus();
      },
      search: () => {
        this.sfx.ui();
        this.searchAgain();
      },
      rematch: () => this.rematchAction(),
    });
    document.addEventListener('visibilitychange', this.onBack);
    window.addEventListener('pagehide', this.onPageHide);
    this.royaleMenu = new RoyaleMenu(
      document,
      (setup) => this.startRoyale(setup),
      () => this.showIsland(),
    );
    this.tournament = new TournamentScreen(
      document,
      (i) => this.startTournamentRival(i),
      () => this.showIsland(),
      (i) => this.tourView.select(i),
      // Se llama al entrar al torneo y al cambiar de país (antes de elegir el rival).
      (phase) => this.tourView.build(this.progress, phase),
    );
    this.islandUi = new IslandScreen(
      document,
      () => {
        const id = this.island.station;
        if (!id) return;
        if (this.island.moving) this.enterOnArrive = true;
        else this.enterStation(id);
      },
      (area) => {
        if (this.tutorial) return;
        this.enterOnArrive = false;
        this.island.goToArea(area);
        this.sfx.ui();
      },
      (mode) => {
        this.pendingMode = mode;
        this.sfx.ui();
      },
      () => this.screen !== 'island' || !!this.tutorial || this.settingsPanel.isOpen || this.menu.visible || this.royaleMenu.visible || this.onlinePanel.visible || this.challengePanel.visible,
    );
    this.select = new SelectScreen(
      document,
      (picks, paints, blades) => {
        this.blades = blades;
        this.choose(picks, paints);
        this.sfx.ui();
      },
      (picks, paints, blades) => {
        this.blades = blades;
        this.choose(picks, paints);
        if (this.online) this.startWait();
        else this.startBout(this.pendingMode);
      },
      () => {
        if (this.online) this.showOnline();
        else if (this.royale) this.showRoyale();
        else if (this.tourIndex !== null) this.showTournament(this.pendingMode);
        else if (this.opponent.kind === 'cpu') this.showLevel();
        else this.showIsland();
      },
    );
    this.previews = [0, 1].map((p) => {
      const w = toWorld(this.arena, p === 0 ? 2 : 6, 4);
      const v = new PreviewView(p, w.x, w.z);
      this.scene.add(v.root);
      return v;
    });
    this.garage = new WorkshopScreen(document, {
      // El robot que dejas a la vista en el taller es con el que sales.
      robot: (id) => {
        this.garageId = id;
        // Un rival incompleto solo se mira: no es con el que sales.
        if (isUsable(this.progress, id)) this.picks[0] = id;
        this.showGarageRobot();
        this.sfx.ui();
      },
      save: (id, name) => {
        const saved = saveCombo(this.progress, name, id);
        if (saved.id) this.saveGarage(saved.progress);
        return saved;
      },
      remove: (id) => this.saveGarage(deleteCombo(this.progress, id)),
      thumb: this.thumbs,
      equip: (id, slot, source) => this.saveGarage(setPart(this.progress, id, slot, source)),
      paint: (id, paint) => this.saveGarage(setPaint(this.progress, id, paint)),
      reset: (id) => this.saveGarage(resetBuild(this.progress, id)),
      back: () => {
        this.sfx.ui();
        this.showIsland();
      },
      blocked: () => this.settingsPanel.isOpen,
    });
    this.garagePreview = new PreviewView(0, 0, 0);
    this.garagePreview.root.position.y = BENCH_TOP;
    this.scene.add(this.workshop.group, this.refereeView.group, this.shopView.group, this.garagePreview.root);
    this.settingsPanel = new SettingsPanel(
      document,
      this.settings,
      (s) => {
        const saved = this.applySettings(s, true);
        // Los textos se ponen al cargar: para cambiar de idioma se recarga la página.
        if (resolveLang(s.language, navigator.language) !== getLang()) {
          window.location.replace(languageReloadUrl(window.location.href, s.language, saved));
        }
      },
      () => this.testSound(),
      this.metrics.available,
    );
    this.pauseMenu = new PauseMenu(
      document,
      {
        resume: () => this.resume(),
        restart: () => {
          this.resume();
          if (this.wait) this.wait.retry();
          else if (this.tutorial) this.tutorial.retry();
          else this.startRematch();
        },
        settings: () => {
          this.pauseMenu.setVisible(false);
          this.settingsPanel.open(() => this.pauseMenu.show(), true);
        },
        quit: () => {
          this.resume();
          if (this.tutorial) this.tutorial.skip();
          else this.backFromMatch();
        },
        surrender: () => {
          this.resume();
          // Sin conexión no hay a quién avisarle: se sale y el otro gana al acabarse el tiempo.
          if (this.net?.net.state.s === 'pausa' && !this.net.net.online) this.showIsland();
          else this.net?.net.surrender();
        },
      },
      () => (this.userPaused ? this.resume() : this.pause()),
    );
    this.help = new HelpPanel(
      document,
      (kind, text) => sendMessage({ kind, text, lang: getLang(), version, touch: this.isTouch }, messagesUrl(import.meta.env.DEV)),
      () => this.input.clear(),
      () => this.startTutorial(),
    );
    this.startCloud();
    this.scene.add(this.intro.group);
    this.introUi = new IntroScreen(document, () => {
      const first = !this.accountReturn && needsTutorial(this.progress, this.daily, this.weekly, isHalfway(browserStorage()));
      if (first) this.startTutorial();
      else this.showIsland();
      this.sfx.ui();
    });
    window.addEventListener('keydown', this.onGlobalKey);
    window.addEventListener('storage', this.onStorage);
    this.applySettings(this.settings, false);
    this.newBout('arcade');
    const code = inviteCode(window.location.search);
    const ticket = this.takeTicket();
    if (ticket) {
      this.pickOnline({ kind: 'entrar', ...ticket });
      this.startWait();
    } else if (code) {
      // Que al recargar no vuelva a entrar a la misma sala.
      const address = new URL(window.location.href);
      address.searchParams.delete('sala');
      history.replaceState(history.state, '', address);
      this.pickOnline({ kind: 'entrar', codigo: code });
    } else this.showIntro();
    // Atajos de prueba (cambiar el torneo, avanzar cuadros...): solo al programar o con ?pruebas=1
    // en una dirección local, para que el juego publicado no los tenga.
    if (hooksAllowed(import.meta.env.DEV, window.location.hostname, window.location.search)) this.installDebugHooks();
    // Panel de admin (desbloquear todo, elegir lugar): al programar o con ?admin=1 en local; nunca en lo publicado.
    if (adminAllowed(import.meta.env.DEV, window.location.hostname, window.location.search)) this.installAdmin();
  }

  start(): void {
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - this.last) / 1000);
      this.last = now;
      if (!this.paused) this.update(dt);
      this.render(dt);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  private pause(): void {
    if (this.screen !== 'playing' || this.bout.phase === 'matchOver' || this.userPaused) return;
    this.userPaused = true;
    this.input.clear();
    this.bout.match.robots.forEach((_, i) => this.sfx.chargeStop(i));
    this.pauseMenu.setOnline(!!this.duel);
    this.pauseMenu.show();
  }

  private resume(): void {
    if (!this.userPaused) return;
    this.userPaused = false;
    this.pauseMenu.hide();
    this.input.clear();
    this.canvas.focus();
  }

  /** La casilla de datos de uso vale para todas las pestañas: aquí se pone como quedó guardada. */
  private syncUsage(): void {
    const usage = storedUsage(browserStorage(), this.settings.usage);
    if (usage === this.settings.usage) return;
    this.settings = { ...this.settings, usage };
    this.settingsPanel.showUsage(usage);
    this.metrics.setOn(usage);
  }

  /** Devuelve false si había que guardar y el navegador no dejó. */
  private applySettings(s: Settings, save: boolean): boolean {
    if (save && s.usage === this.settings.usage) {
      // Cambió otra cosa: que guardar el volumen no vuelva a encender lo que se apagó en otra pestaña.
      this.syncUsage();
      s = { ...s, usage: this.settings.usage };
    }
    this.settings = s;
    const saved = !save || saveSettings(browserStorage(), s);
    // También al abrir: pudo apagarse en otra pestaña mientras esta cargaba.
    this.metrics.setOn(s.usage);
    this.maxDpr = s.quality === 'alta' ? 2 : s.quality === 'media' ? 1.5 : 1;
    this.sun.castShadow = s.quality !== 'baja';
    this.arenaView.setReducedMotion(s.reducedMotion);
    this.bigArenaView.setReducedMotion(s.reducedMotion);
    this.sea.setFrozen(s.reducedMotion);
    this.fpsEl.hidden = !s.showFps;
    this.sfx.setVolume(s.masterVolume, s.sfxVolume);
    this.music.setVolume(s.masterVolume, s.musicVolume);
    this.effects.amount = s.reducedMotion ? 0.5 : 1;
    this.island.calm = s.reducedMotion;
    this.island.setQuality(s.quality);
    document.body.classList.toggle('calm', s.reducedMotion); // para las animaciones hechas con estilos
    return saved;
  }

  /** Cuántos robots hay en el ring. */
  private seats(): number[] {
    return Array.from({ length: this.royale?.count ?? 2 }, (_, i) => i);
  }

  private isCpu(seat: number): boolean {
    return this.royale ? seat >= this.royale.people : seat === 1 && this.opponent.kind === 'cpu';
  }

  /** Qué robot ocupa cada lugar. */
  private idAt(seat: number): FighterId {
    if (this.run && seat > 0) return this.run.c.rivals[seat - 1];
    return this.royale && seat >= this.royale.people ? this.rivals[seat - this.royale.people] : this.picks[seat];
  }

  private setPicks(picks: FighterId[], paints: PaintId[] = this.paints): void {
    this.picks = picks.slice();
    this.paints = this.seats().map((i) => (this.royale && this.isCpu(i) ? this.paintFor(i, this.idAt(i)) : paints[i]));
    this.previews.forEach((v, i) => v.setRobot(this.buildFor(i), this.paints[i]));
  }

  /**
   * Con qué piezas pelea cada jugador: las personas, con lo que armaron en el taller; los rivales del
   * torneo, con su robot completo; la computadora, con el robot tal como viene. Encima va lo que se
   * haya pedido en el botón de cuchillas laterales.
   */
  private buildFor(player: number, id: FighterId = this.idAt(player)): Build {
    if (this.tutorial?.lesson) return player > 0 ? stockBuild('speedy') : { ...stockBuild('brick'), laterales: this.tutorial.bladed ? STARTER : null };
    if (this.run && player > 0) {
      const r = RIVALS.find((x) => x.id === id)!;
      return stockBuild(r.id, !!r.blades);
    }
    if (this.run?.weekly && player === 0) return withSides(this.baseBuild(player, id), this.run.weekly.w.sides);
    if (this.royale && this.isCpu(player)) return this.baseBuild(player, id);
    const rival = player === 1 && this.tourIndex !== null ? RIVALS[this.tourIndex] : null;
    if (rival) return stockBuild(rival.id, !!rival.blades);
    const choice = this.blades[player] && !this.canBlades(player) ? null : this.blades[player];
    return withSides(this.baseBuild(player, id), choice);
  }

  private baseBuild(player: number, id: FighterId): Build {
    if (!this.isCpu(player)) return fighterBuild(this.progress, id);
    const level = this.royale?.level ?? (this.opponent.kind === 'cpu' ? this.opponent.level : 'normal');
    const source = id as RivalId;
    const stock = isOriginal(id as RobotId) ? stockBuild(id as RobotId) : PART_SOURCES.includes(source) ? rivalStock(source) : fighterBuild(this.progress, id);
    return AI_LEVELS[level].blades ? withSides(stock, true) : stock;
  }

  /** En las partidas rápidas la otra tarjeta es libre; las tuyas se abren al vencer a Ryu. */
  private canBlades(player: number): boolean {
    if (player === 1) return this.tourIndex === null;
    return (this.opponent.kind === 'local' && this.tourIndex === null) || owns(this.progress, 'brick', 'laterales');
  }

  private paintFor(player: number, id: FighterId): PaintId {
    if (!isOriginal(id as RobotId)) return fighterPaint(this.progress, id);
    if (this.isCpu(player)) return 'original';
    if (player === 0) return this.progress.paints[id as RobotId];
    return this.opponent.kind === 'local' && this.tourIndex === null ? this.p2Paints[id as RobotId] : 'original';
  }

  private showGarage(): void {
    this.leaveChallenge();
    this.prize.close();
    this.screen = 'garage';
    this.select.hide();
    this.tournament.hide();
    this.menu.hide();
    this.islandUi.hide();
    document.getElementById('match-over')!.hidden = true;
    this.scenery.set('taller');
    if (!roster(this.progress, 'workshop').includes(this.picks[0])) this.picks[0] = 'brick';
    this.garageId = this.picks[0];
    this.showGarageRobot();
    this.garage.show(this.garageId, this.progress);
    this.input.clear();
  }

  private showGarageRobot(): void {
    const id = this.garageId;
    this.garagePreview.setRobot(fighterBuild(this.progress, id), fighterPaint(this.progress, id), isUsable(this.progress, id) ? undefined : ownedSlots(this.progress, id));
  }

  private saveGarage(progress: Progress): Progress {
    this.progress = progress;
    saveProgress(browserStorage(), progress);
    // Al borrar o guardar una combinación cambia cuál se ve: la pantalla avisa después.
    if (!roster(progress, 'workshop').includes(this.garageId)) this.garageId = 'brick';
    this.showGarageRobot();
    this.sfx.ui();
    return progress;
  }

  /** Cambio en la pantalla de elegir robot: la pintura del jugador 1 se guarda para ese robot. */
  private choose(picks: FighterId[], paints: PaintId[]): void {
    this.setPicks(picks, paints);
    const mine = picks[0] as RobotId;
    if (isOriginal(mine) && this.progress.paints[mine] !== paints[0]) {
      this.progress = setPaint(this.progress, mine, paints[0]);
      saveProgress(browserStorage(), this.progress);
    }
    if (this.opponent.kind === 'local' && isOriginal(picks[1] as RobotId)) this.p2Paints[picks[1] as RobotId] = paints[1];
  }

  private showSelect(mode: ModeId, online = false): void {
    this.leaveChallenge();
    this.online = online;
    this.garage.hide(); // se puede llegar desde el taller con el panel de admin
    this.prize.close();
    this.pendingMode = mode;
    this.screen = 'select';
    // El cartel de fin de partida solo se actualiza peleando: al venir de "Siguiente rival" hay que quitarlo.
    document.getElementById('match-over')!.hidden = true;
    this.menu.hide();
    this.tournament.hide();
    this.islandUi.hide();
    const rival = this.tourIndex !== null ? RIVALS[this.tourIndex] : null;
    // En el torneo se pelea en el lugar del rival. En 1 y 2 jugadores, al azar entre los lugares
    // desbloqueados (el mar y los de los rivales ya vencidos), salvo que el panel de admin fije uno.
    const places = unlockedEnvironments(this.progress);
    this.setEnvironment(rival ? rival.environment : (this.forcedEnv ?? places[Math.floor(Math.random() * places.length)]));
    const all = (p: PaintId): RobotPaints => ({ brick: p, speedy: p, titan: p });
    const p2 = rival ? all('original') : this.opponent.kind === 'cpu' ? all('original') : this.p2Paints;
    const rosters: [FighterId[], FighterId[]] = [roster(this.progress, rival ? 'tour' : 'match'), roster(this.progress, 'match')];
    const picks: FighterId[] = duelPicks(this.picks, rosters);
    const royale = this.royale;
    if (royale) this.rivals = this.pickRivals(royale.count - royale.people, picks.slice(0, royale.people), rosters[1]);
    this.setPicks(picks, picks.map((id, i) => this.paintFor(i, id)));
    this.newBout(mode); // ring completo de fondo (el anterior pudo haberse encogido)
    this.select.show({
      picks: this.picks,
      rosters,
      blades: this.blades,
      canBlades: [this.canBlades(0), this.canBlades(1)],
      paints: [this.progress.paints, p2],
      unlocked: unlockedPaints(this.progress),
      solo: this.online || royale?.people === 1,
      hint: this.online
        ? t('wait.pick')
        : royale
        ? t(royale.people === 1 ? 'select.royale.one' : 'select.royale.two', { names: this.rivals.map((id) => fighterName(this.progress, id)).join(', ') })
        : undefined,
      cpuLabel: royale
        ? null
        : rival
        ? `${phaseName(phaseOf(this.tourIndex!).id)} ${this.tourIndex! - phaseOf(this.tourIndex!).from + 1} · ${rival.name} · ${envName(rival.environment)}`
        : this.opponent.kind === 'cpu'
          ? t('select.cpuLevel', { level: levelName(this.opponent.level) })
          : null,
      rival: rival ? { name: rival.name, tagline: rivalBlurb(rival.id), boost: !!rival.boost } : undefined,
      info: (player, id) => ({
        name: fighterName(this.progress, id),
        tagline: fighterTagline(this.progress, id),
        // La tarjeta del rival del torneo enseña sus piezas, no las del robot que estaba elegido.
        build: rival && player === 1 ? this.buildFor(1) : this.baseBuild(player, id),
        paint: fighterPaint(this.progress, id),
      }),
    });
    this.input.clear();
  }

  /** Robots para la computadora: sin repetir mientras alcancen. */
  private pickRivals(count: number, taken: FighterId[], from: FighterId[]): FighterId[] {
    const shuffled = from
      .map((id) => ({ id, k: Math.random() }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.id);
    const fresh = shuffled.filter((id) => !taken.includes(id));
    const pool = fresh.concat(shuffled.filter((id) => taken.includes(id)));
    return Array.from({ length: count }, (_, i) => pool[i % pool.length]);
  }

  /** «2 jugadores»: buscar rival, invitar o en este teclado. */
  private showOnline(): void {
    this.showIsland();
    this.screen = 'menu';
    // En celular no hay teclado que compartir.
    this.onlinePanel.show(stationName('dos'), !this.isTouch);
  }

  private pickLocal(): void {
    this.onlinePanel.hide();
    this.opponent = { kind: 'local' };
    this.tourIndex = null;
    this.royale = null;
    this.blades = [null, null];
    this.showSelect(this.pendingMode);
  }

  /** Elegir robot para jugar en línea: siempre en Arcade, sin cambiar las reglas elegidas en el estadio. */
  private pickOnline(how: How): void {
    this.how = how;
    this.onlinePanel.hide();
    this.opponent = { kind: 'cpu', level: 'normal' };
    this.tourIndex = null;
    this.royale = null;
    this.blades = [null, null];
    const { pendingMode } = this;
    this.showSelect('arcade', true);
    this.pendingMode = pendingMode;
  }

  /** La sala de espera: minijuegos hasta que llegue un rival. */
  private startWait(): void {
    const player = { robot: this.buildFor(0), pintura: this.paints[0], apodo: this.nickname() };
    const mine = floorColor(player.robot.carcasa, player.pintura);
    const cpu = paintRival(mine);
    this.waitSeat = this.picks[1];
    this.setPicks([this.picks[0], cpu.robot], [this.paints[0], cpu.paint]);
    this.waitColors = [mine, floorColor(cpu.robot, cpu.paint)];
    this.startBout('arcade');
    // Con pase se regresa a una pelea que ya se contó.
    if (!('pase' in this.how)) this.metrics.track(`espera:${this.how.kind}`);
    // Un patio de juegos, para que no parezca que ya empezó la pelea.
    this.scenery.set('patio');
    this.effects.splashColors = this.scenery.splashColors;
    this.arenaView.setPlayground(true);
    this.hud.setTip(null);
    this.hud.setColors(this.waitColors.map((c) => `#${c.toString(16).padStart(6, '0')}`));
    const stats = [0, 1].map((i) => deriveStats(buildParts(this.buildFor(i)))) as [RobotStats, RobotStats];
    const room = new WaitRoom(
      stats,
      this.progress.waitBest,
      (game, value) => saveProgress(browserStorage(), (this.progress = recordWait(this.progress, game, value))),
      () => this.takeSeed() ?? 1,
    );
    this.net = new OnlineMode(this.how, room, (hooks) => new Online({ url: homeUrl(window.location), player, ...hooks }), {
      onState: (state) => this.onNet(state),
      onEvents: (events) => {
        this.showDuel();
        for (const e of events) this.onEvent(e);
      },
    });
    this.showWait();
    this.onlineView.waiting(this.how, this.net.net.state);
    this.net.begin();
  }

  /** Se recarga o se cierra la página a media pelea: queda con qué volver. */
  private readonly onPageHide = () => {
    const ticket = this.net?.net.ticket;
    try {
      if (ticket) sessionStorage.setItem('ringblock.pelea', JSON.stringify({ ...ticket, at: Date.now() }));
    } catch {
      // Sin dónde guardarlo no se puede volver.
    }
  };

  private takeTicket(): { codigo: string; pase: string } | null {
    try {
      const raw = sessionStorage.getItem('ringblock.pelea');
      sessionStorage.removeItem('ringblock.pelea');
      const kept = JSON.parse(raw ?? 'null') as { codigo: string; pase: string; at: number } | null;
      return kept && Date.now() - kept.at < AWAY_MS ? { codigo: kept.codigo, pase: kept.pase } : null;
    } catch {
      return null;
    }
  }

  /** El de la cuenta o, sin cuenta, uno sorteado que se queda en el aparato. */
  private nickname(): Nickname {
    const mine = this.cloud?.state().nickname;
    if (mine) return mine;
    const key = 'ringblock.apodo';
    try {
      const kept = JSON.parse(localStorage.getItem(key) ?? 'null') as unknown;
      if (Array.isArray(kept) && kept.length === 3 && kept.every((n) => Number.isInteger(n))) return kept as Nickname;
    } catch {
      // Dañado o sin permiso para guardar: se sortea otro.
    }
    const fresh = randomNickname();
    try {
      localStorage.setItem(key, JSON.stringify(fresh));
    } catch {
      // Sin dónde guardarlo, dura lo que dure la página.
    }
    return fresh;
  }

  /** Cambió la conexión: llegó alguien, se cortó o terminó la pelea. */
  private onNet(state: OnlineState): void {
    const net = this.net!;
    switch (state.s) {
      case 'encontrado':
        // Con órdenes es una pelea a la que se vuelve después de recargar.
        if (!state.inicio.ordenes[0]) this.metrics.track('pelea:empieza:enlinea');
        this.startDuel(state.inicio.jugadores, state.inicio.lugar);
        this.onlineView.found(state.inicio.jugadores, state.inicio.lado, (p) => robotPhoto(p.robot, p.pintura));
        this.sfx.matchWin();
        break;
      case 'peleando':
        this.onlineView.fighting();
        break;
      case 'pausa':
        this.showDuel();
        this.onlineView.paused(state.lado, state.quedanMs);
        break;
      default:
        if (!net.fighting) {
          this.onlineView.waiting(this.how, state);
          break;
        }
        if (state.s !== 'fin' && state.s !== 'adios') break;
        if (state.s === 'fin' && this.countedDuel !== net.start) {
          // El aviso se repite cuando alguien pide revancha.
          this.countedDuel = net.start;
          const how = state.ganador === -1 ? 'empate' : state.ganador === net.start!.lado ? 'gana' : 'pierde';
          this.metrics.track(`pelea:termina:enlinea:${how}`);
          this.metrics.fightOver();
        }
        this.closePanels();
        this.showDuel();
        {
          const { wins } = net.net.fight!.bout;
          const side = net.start!.lado;
          if (state.s === 'fin' && state.pide === null) this.sfx.matchWin();
          this.onlineView.result(state, [wins[side], wins[1 - side]]);
        }
    }
  }

  /** Nada puede quedar tapando la pelea que empieza ni su resultado. */
  private closePanels(): void {
    if (this.settingsPanel.isOpen) this.settingsPanel.close();
    if (this.controls.isOpen) this.controls.setOpen(false);
    this.resume();
  }

  private startDuel(players: [Player, Player], place: EnvironmentId): void {
    this.closePanels();
    this.arenaView.setOwners(null);
    this.hud.setColors();
    this.setEnvironment(place);
    this.showDuel();
    this.shownMatch = null;
    this.brains = [null, null];
    const me = this.net!.start!.lado;
    this.hud.setSeats(
      players.map((p, i): Seat => {
        const name = i === me ? t('wait.me') : nickOf(p);
        return { label: name, spoken: i === me ? t('net.spokenMe') : name, wins: '' };
      }),
    );
    this.input.clear();
    this.accumulator = 0;
    this.canvas.focus();
  }

  /** Un cuadro de la pelea en línea. No se detiene con la pausa: solo dejo de mandar órdenes. */
  private updateDuel(duel: OnlineMode, dt: number): void {
    const busy = this.panelOpen || this.userPaused || this.settingsPanel.isOpen;
    this.elapsed += dt;
    this.accumulator += dt;
    while (this.accumulator >= TICK) {
      this.accumulator -= TICK;
      duel.net.sample(busy ? NO_INTENT : this.personIntent(duel.net.view()!.robots[duel.start!.lado], 1));
    }
    this.showDuel();
    this.onlineView.tick(duel.net.startsIn());
  }

  /** La pelea en pantalla: la confirmada, con mi robot adelantado. */
  private showDuel(): void {
    const { net, over } = this.duel!;
    this.bout = { ...net.fight!.bout, match: net.view()! };
    if (over) Object.assign(this.bout, { phase: 'matchOver', matchWinner: null });
    // Arcade no trae cuenta regresiva: aquí hace falta, para que nadie empiece distraído.
    else if (net.state.s === 'encontrado') Object.assign(this.bout, { phase: 'countdown', phaseTicks: Math.min(90, Math.max(1, Math.ceil(net.startsIn() / 1000) * TICK_RATE)) });
  }

  private searchAgain(): void {
    if (!this.net) return;
    this.leaveWait();
    this.online = true;
    this.how = { kind: 'buscar' };
    this.setPicks(this.picks, this.picks.map((id, i) => this.paintFor(i, id)));
    this.startWait();
  }

  private shareInvite(): void {
    const { state } = this.net!.net;
    if (state.s !== 'invitando') return;
    const text = t('net.shareText');
    const url = inviteLink(state.codigo, homeUrl(window.location));
    void shareResult(text, this.shareWays(), url).then((result) => {
      if (result === 'shared' || result === 'copied') this.metrics.track('invitacion');
      if (!this.wait) return;
      if (result === 'copied') this.onlineView.note(t('net.copied'));
      else if (result === 'manual') this.onlineView.note(url);
      this.canvas.focus();
    });
  }

  private stepWait(): void {
    const room = this.wait!;
    const { round, phase } = room;
    for (const e of room.step(this.personIntent(room.match.robots[0], 1))) this.onEvent(e);
    if (room.phase !== phase && room.phase === 'result' && room.result!.fresh) this.sfx.saved();
    if (room.round !== round) this.input.clear();
    this.showWait();
  }

  /** La pelea en pantalla es la del minijuego. */
  private showWait(): void {
    const room = this.wait!;
    this.bout.match = room.match;
    this.bout.warning = room.warning;
    this.arenaView.setOwners(room.owner, this.waitColors);
  }

  private leaveWait(): void {
    this.online = false;
    if (!this.net) return;
    this.net.leave();
    this.net = null;
    this.onlineView.hide();
    this.shownMatch = null;
    this.picks[1] = this.waitSeat;
    this.arenaView.setOwners(null);
    this.hud.setColors();
  }

  /** Panel de Battle Royale, encima del estadio. */
  private showRoyale(): void {
    this.showIsland();
    this.screen = 'menu';
    this.royaleMenu.show(this.pendingMode, this.isTouch);
  }

  private startRoyale(setup: RoyaleSetup): void {
    this.royale = this.isTouch ? { ...setup, people: 1 } : setup;
    this.opponent = this.royale.people === 2 ? { kind: 'local' } : { kind: 'cpu', level: setup.level };
    this.tourIndex = null;
    this.blades = [null, null];
    this.royaleMenu.hide();
    this.showSelect(this.pendingMode);
  }

  /** Cambia el lugar de la pelea: paisaje, peligro (solo Arcade) y aviso. */
  private setEnvironment(id: EnvironmentId): void {
    this.env = id;
    const env = ENVIRONMENTS[id];
    this.scenery.set(env.scenery);
    this.arenaView.setPlayground(false);
    this.effects.splashColors = this.scenery.splashColors;
    this.hud.setTip(envTip(id) ?? null);
  }

  /** Taller-isla: tu robot entre las 5 estaciones (versión 1.1, etapa 8). */
  /** Pantalla de bienvenida: la animación de fondo hasta que se presione "Jugar". */
  private showIntro(): void {
    this.garage.hide(); // se puede llegar desde el taller con el panel de admin
    this.scenery.set('mar');
    this.screen = 'intro';
    this.menu.hide();
    this.select.hide();
    this.islandUi.hide();
    this.tournament.hide();
    this.intro.start(this.settings.reducedMotion);
    this.introUi.show();
    // Si el navegador ya deja sonar esta página, la música arranca de una vez. Si no (ningún sitio
    // puede sonar antes de un toque), con el primer toque la animación vuelve a empezar desde el cielo
    // para que vayan juntas.
    this.sfx.whenAudible(() => {
      this.music.start();
      if (this.screen !== 'intro' || this.introUi.pressingPlay) return;
      this.intro.start(this.settings.reducedMotion);
      this.introUi.show();
    });
    this.input.clear();
  }

  /** Sonidos de la animación. */
  private introSound(kind: Cue['kind']): void {
    // Sin permiso todavía: los sonidos se quedarían guardados y saldrían todos juntos después.
    if (!this.sfx.audible) return;
    if (kind === 'boom') this.sfx.clash();
    else if (kind === 'big') {
      this.sfx.clash();
      this.sfx.collapse();
    } else if (kind === 'land') this.sfx.thud();
    else if (kind === 'dash') this.sfx.dash();
    else this.sfx.splash();
  }

  /** La cuenta opcional. Sin dónde guardar (modo privado de algunos navegadores) no se ofrece. */
  private startCloud(): void {
    const storage = browserStorage() ? window.localStorage : null;
    if (!storage) return;
    const dev = import.meta.env.DEV;
    const address = new URL(location.href);
    this.accountReturn = RETURNS.find((r) => r === address.searchParams.get('cuenta')) ?? null;
    if (address.searchParams.has('cuenta')) {
      // Que al recargar no vuelva a salir el aviso.
      address.searchParams.delete('cuenta');
      history.replaceState(history.state, '', address);
    }
    this.cloud = createCloud({
      url: `${dev ? '/' : PUBLIC_URL}api/cuenta`,
      keepPass: !dev && location.origin !== new URL(PUBLIC_URL).origin,
      storage,
      read: () => ({ progress: this.progress, daily: this.daily, weekly: this.weekly }),
      apply: (save) => this.applySave(save),
      // Ni a media pelea ni con el taller abierto.
      canApply: () => !this.tutorial && (this.screen === 'island' || this.screen === 'intro'),
    });
    this.account = new AccountPanel(
      document,
      this.cloud,
      () => ({
        photo: robotPhoto(fighterBuild(this.progress, this.picks[0]), fighterPaint(this.progress, this.picks[0])),
        parts: partCount(this.progress).owned,
        streak: streakAt(this.daily, dayKey(new Date())),
      }),
      () => this.input.clear(),
    );
    this.records = new RecordsPanel(document, {
      load: (day) => this.loadRecords(day),
      status: (day) => this.cloud!.recordStatus(day),
      signedIn: () => this.cloud!.state().signedIn,
      join: () => {
        // La cuenta se crea en el estadio (ahí se puede traer otra partida) y al cerrar se vuelve.
        const day = this.panelDay;
        this.showIsland();
        this.account?.open(undefined, () => {
          this.showChallenge(day);
          this.openRecords();
        });
      },
    });
    document.getElementById('challenge-records')!.hidden = false;
    this.cloudTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') this.syncCloud(false);
    }, 4000);
    document.addEventListener('visibilitychange', this.onVisibility);
    void this.cloud.start().then(() => this.account?.paint());
  }

  /** Sube lo que cambió. `leaving`: la página se está ocultando. */
  private syncCloud(leaving: boolean): void {
    if (!this.cloud) return;
    void this.cloud.tick(leaving).then(() => this.account?.paint());
  }

  /** La partida que llegó de la copia. */
  private applySave(save: SaveData): void {
    this.progress = save.progress;
    this.daily = save.daily;
    this.weekly = save.weekly;
    saveProgress(browserStorage(), this.progress);
    saveDaily(browserStorage(), this.daily);
    saveWeekly(browserStorage(), this.weekly);
    if (this.screen !== 'island') return;
    this.showIslandRobot();
    this.showStreakButton();
    this.updateStationCard();
  }

  private showIsland(): void {
    this.leaveChallenge();
    this.royale = null;
    this.royaleMenu.hide();
    this.onlinePanel.hide();
    this.prize.close();
    this.intro.stop();
    this.introUi.hide();
    this.camera.userData.zoom = undefined; // la animación movió la cámara: se vuelve a calcular
    this.scenery.set('estadio'); // el menú de inicio
    this.select.hide();
    this.tournament.hide();
    this.menu.hide();
    this.screen = 'island';
    document.getElementById('match-over')!.hidden = true;
    this.garage.hide();
    this.showIslandRobot();
    this.showStreakButton();
    this.islandUi.setMode(this.pendingMode);
    this.islandUi.show();
    this.updateStationCard();
    this.input.clear();
    if (this.accountReturn && this.account) {
      this.account.open(this.accountReturn);
      this.accountReturn = null;
    }
  }

  /** Dificultad de "1 jugador", encima del taller. */
  private showLevel(): void {
    this.showIsland();
    this.screen = 'menu';
    this.menu.show(this.pendingMode);
  }

  /** Texto de la tarjeta según la estación donde está el robot. */
  private updateStationCard(): void {
    const id = this.island.station;
    this.islandUi.setArea(this.island.area);
    if (!id) {
      this.islandUi.setStation(t('card.roam'), t(this.isTouch ? 'card.roamTouch' : 'card.roamKeys'), false);
      return;
    }
    const b = this.progress.beaten;
    const next = phaseOf(b);
    const desc: Record<StationId, string> = {
      torneo: isChampion(this.progress)
        ? t('card.champion')
        : t('card.next', { rival: RIVALS[b].name, country: phaseName(next.id), n: b - next.from + 1, total: next.planned }),
      solo: t('card.solo'),
      retos: t('card.shop'),
      referee: t('card.referee'),
      royale: t('card.royale'),
      dos: t(this.isTouch ? 'card.twoTouch' : 'card.two'),
      garaje: t('card.workshop'),
      config: t('card.settings'),
    };
    this.islandUi.setStation(stationName(id), desc[id], true);
  }

  /** Entrar a la estación donde está el robot. */
  private enterStation(id: StationId): void {
    this.sfx.ui();
    switch (id) {
      case 'torneo':
        this.showTournament(this.pendingMode);
        break;
      case 'solo':
        this.showLevel();
        break;
      case 'retos':
        this.showShop();
        break;
      case 'referee':
        this.showChallenge();
        break;
      case 'royale':
        this.showRoyale();
        break;
      case 'dos':
        this.showOnline();
        break;
      case 'garaje':
        this.showGarage();
        break;
      case 'config':
        this.settingsPanel.open();
        break;
    }
  }

  private readonly downAt = { x: 0, y: 0 };
  /** Dedo o ratón que maneja al robot por la calle: a dónde se arrastró desde que se apoyó. */
  private drag: { id: number; dx: number; dy: number; on: boolean } | null = null;
  private readonly onCanvasDown = (e: PointerEvent) => {
    this.downAt.x = e.clientX;
    this.downAt.y = e.clientY;
    if (this.screen !== 'island' || this.drag) return;
    this.drag = { id: e.pointerId, dx: 0, dy: 0, on: false };
    this.canvas.setPointerCapture(e.pointerId);
  };
  private readonly onCanvasMove = (e: PointerEvent) => {
    const { drag } = this;
    if (drag?.id !== e.pointerId) return;
    drag.dx = e.clientX - this.downAt.x;
    drag.dy = e.clientY - this.downAt.y;
    if (Math.hypot(drag.dx, drag.dy) > 16) drag.on = true;
  };
  private readonly onCanvasCancel = () => {
    this.drag = null;
  };

  /** Hacia dónde maneja el jugador en la calle: arrastrando o con las teclas. */
  private streetDirection(): { dx: number; dz: number } | null {
    if (this.screen !== 'island' || this.tutorial || this.settingsPanel.isOpen) return null;
    const { drag } = this;
    const dir = drag?.on ? { dx: drag.dx, dz: drag.dy } : this.islandUi.direction;
    if (dir) this.enterOnArrive = false;
    return dir;
  }

  /** Clic o toque en la escena: en la calle va a la opción, al cartel o a la casilla; en el torneo elige la islita. */
  private readonly onCanvasUp = (e: PointerEvent) => {
    const dragged = this.drag?.id === e.pointerId && this.drag.on;
    if (this.drag?.id === e.pointerId) this.drag = null;
    if (dragged) return;
    if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) > 12) return;
    if (this.settingsPanel.isOpen) return;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    if (this.screen === 'island') {
      const tap = this.island.hit(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height, this.camera);
      if (!tap) return;
      if ('stop' in tap) {
        this.enterOnArrive = false;
        this.island.travel(tap.stop);
      } else if (tap.station === this.island.station && !this.island.moving) {
        this.enterStation(tap.station);
        return;
      } else {
        this.enterOnArrive = true;
        this.island.goTo(tap.station);
      }
      this.sfx.ui();
    } else if (this.screen === 'menu' && this.challengePanel.visible) {
      if (this.refereeView.hitsMine(ndc, this.camera)) this.pickChallengeRobot(1);
    } else if (this.screen === 'tour') {
      const i = this.tourView.hit(ndc, this.camera);
      if (i === null) return;
      if (i === this.tournament.selected) this.tournament.fight();
      else {
        this.tournament.select(i);
        this.sfx.ui();
      }
    }
  };

  /** Lista de rivales del torneo, en el modo elegido (Arcade o Clásico). */
  private showTournament(mode: ModeId): void {
    this.leaveChallenge();
    this.garage.hide(); // se puede llegar desde el taller con el panel de admin
    this.prize.close();
    const focus = this.tourIndex ?? this.progress.beaten;
    this.pendingMode = mode;
    this.select.hide();
    this.menu.hide();
    this.islandUi.hide();
    this.screen = 'tour';
    this.scenery.set('mar');
    // Sobre el mapa: sin el torii grande ni la neblina, y el agua tranquila para que se lea la costa.
    this.sea.decor.visible = false;
    this.sea.setPalette({ ...WATER.mar, pale: WATER.mar.light, foam: WATER.mar.pale, waves: 0.35 });
    document.getElementById('match-over')!.hidden = true;
    this.tournament.show(this.progress, mode === 'pro' ? t('rules.classic') : 'Arcade', focus);
    this.input.clear();
  }

  private startTournamentRival(index: number): void {
    if (index > this.progress.beaten || index >= RIVALS.length) return; // bloqueado
    this.tourIndex = index;
    this.royale = null;
    this.blades = [null, null];
    this.opponent = { kind: 'cpu', level: 'normal' }; // el cerebro usa las perillas del rival
    this.showSelect(this.pendingMode);
  }

  /** Botón "Revancha" / "Siguiente rival" (o la tecla R) al terminar la partida. */
  private rematchAction(): void {
    if (this.duel) {
      this.sfx.ui();
      this.duel.net.rematch();
      return;
    }
    if (this.tourIndex !== null && this.tourWon && this.tourIndex + 1 < RIVALS.length) {
      // Al terminar un país se ve primero el mapa del que sigue.
      if (phaseOf(this.tourIndex + 1) !== phaseOf(this.tourIndex)) {
        this.tourIndex += 1;
        this.showTournament(this.pendingMode);
      } else this.startTournamentRival(this.tourIndex + 1);
      return;
    }
    this.startRematch();
  }

  /** El robot que anda por la isla: el último con el que jugaste, como lo armaste. */
  private showIslandRobot(): void {
    // La combinación elegida pudo borrarse.
    if (!roster(this.progress, 'workshop').includes(this.picks[0])) this.picks[0] = 'brick';
    this.island.setRobot(fighterBuild(this.progress, this.picks[0]), fighterPaint(this.progress, this.picks[0]));
  }

  /** Botón "Menú" / "Torneo" o "Salir al menú" de la pausa. */
  private backFromMatch(): void {
    if (this.run?.weekly) this.showShop();
    else if (this.run) this.showChallenge(this.run.c.day);
    else if (this.tourIndex !== null) this.showTournament(this.pendingMode);
    else this.showIsland();
  }

  /** Fin de la partida: en el torneo, una victoria avanza la escalera y puede dar una pintura. */
  private onMatchOver(): void {
    if (this.run) return; // el reto muestra su propio resultado
    if (!this.tutorial) {
      this.countFight('termina');
      this.metrics.fightOver();
    }
    const reward = document.getElementById('match-reward')!;
    const rematchBtn = document.getElementById('rematch-button')!;
    const menuBtn = document.getElementById('menu-button')!;
    reward.hidden = true;
    this.tourWon = false;
    menuBtn.textContent = t(this.tourIndex === null ? 'result.menu' : 'station.torneo');
    if (this.tourIndex !== null && this.bout.matchWinner === 0) {
      const rival = RIVALS[this.tourIndex];
      const { progress, newPaint, part } = recordWin(this.progress, this.tourIndex);
      this.progress = progress;
      saveProgress(browserStorage(), progress);
      // Solo una victoria nueva de la escalera pasa al siguiente; una revancha se puede repetir.
      this.tourWon = newPaint !== null;
      const lines: string[] = [];
      if (part) {
        const piece = t('part.label', { slot: slotName(part), name: partName(rival.id, part)! });
        lines.push(t('prize.won', { part: piece }));
        if (part === 'laterales' && rival.id === 'ryu') lines.push(t('prize.sides'));
        const complete = isUsable(progress, rival.id);
        if (complete) lines.push(t('prize.complete', { rival: rival.name }));
        const total = DROPS[rival.id].length;
        this.prize.show({
          image: this.thumbs(rival.id, part, 360),
          title: piece,
          sub: complete ? t('prize.completeUse', { rival: rival.name }) : t('prize.count', { n: progress.wins[rival.id], total, rival: rival.name }),
          still: this.settings.reducedMotion,
        });
        this.sfx.saved();
      }
      if (newPaint) {
        const sw = paintSwatch(isOriginal(this.picks[0] as RobotId) ? (this.picks[0] as RobotId) : 'brick', newPaint);
        const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
        lines.push(`<i class="sw" style="--m:${hex(sw.main)};--a:${hex(sw.accent)}"></i> ${t('prize.paint', { paint: paintName(newPaint) })}`);
        // ¿Era el último de su país? Se anuncia el país que se abre.
        const phase = phaseOf(this.tourIndex);
        const opened = PHASES.find((p) => p.from === this.tourIndex! + 1);
        if (isChampion(progress)) lines.push(t('prize.champion'));
        else if (opened) lines.push(t('prize.phase', { phase: phaseName(phase.id), next: phaseName(opened.id) }));
      }
      reward.innerHTML = lines.join(' ') || t('prize.all', { rival: rival.name });
      reward.hidden = false;
    }
    const next = this.tourWon && this.tourIndex !== null && this.tourIndex + 1 < RIVALS.length;
    const trip = next && phaseOf(this.tourIndex! + 1) !== phaseOf(this.tourIndex!);
    rematchBtn.firstChild!.textContent = `${trip ? t('result.goTo', { phase: phaseName(phaseOf(this.tourIndex! + 1).id) }) : t(next ? 'result.nextRival' : 'result.rematchWord')} `;
  }

  /** Le cuenta al medidor que empezó o terminó una pelea (los retos van aparte). */
  private countFight(step: 'empieza' | 'termina'): void {
    const won = this.bout.matchWinner === 0;
    if (this.tourIndex !== null) {
      this.metrics.progress(step === 'empieza' ? step : won ? 'gana' : 'pierde', 'torneo', RIVALS[this.tourIndex].id);
      return;
    }
    const two = this.royale ? this.royale.people === 2 : this.opponent.kind === 'local';
    const mode = this.royale ? 'royale' : two ? 'dos' : 'solo';
    // Entre dos personas no hay un ganador «de casa».
    this.metrics.track(step === 'empieza' ? `pelea:empieza:${mode}` : `pelea:termina:${mode}:${two ? 'fin' : won ? 'gana' : 'pierde'}`);
  }

  private startBout(mode: ModeId): void {
    this.prize.close();
    this.newBout(mode);
    // La sala de espera son minijuegos; la pelea se cuenta cuando llega el rival.
    if (!this.online) this.countFight('empieza');
    this.screen = 'playing';
    this.menu.hide();
    this.select.hide();
    this.islandUi.hide();
    this.tournament.hide();
    this.shownMatch = null;
    this.canvas.focus();
  }

  private startRematch(): void {
    if (this.run) {
      if (this.run.weekly) this.startWeekly(weekPieces(this.run.weekly.week.half).indexOf(this.run.weekly.w.piece));
      else this.startChallenge(this.run.c.day);
      return;
    }
    this.prize.close();
    this.bout = rematch(this.bout, this.takeSeed());
    this.countFight('empieza');
    this.makeBrain();
    this.screen = 'playing';
    this.menu.hide();
    this.input.clear();
    this.accumulator = 0;
  }

  private newBout(mode: ModeId): void {
    // Una pelea normal: sin reglas de reto.
    this.run = null;
    this.hud.setNote(null);
    const boost = this.tourIndex !== null && !!RIVALS[this.tourIndex].boost;
    const stats = this.seats().map((i) => {
      const s = deriveStats(buildParts(this.buildFor(i)));
      return boost && i === 1 ? boostStats(s) : s;
    });
    this.bout = createBout(this.royale ? this.bigArena : this.arena, MODES[mode], stats, this.takeSeed(), ENVIRONMENTS[this.env].hazard);
    this.makeBrain();
    this.input.clear();
    this.accumulator = 0;
  }

  private makeBrain(): void {
    const rival = this.tourIndex !== null ? RIVALS[this.tourIndex] : null;
    this.shownMatch = null; // etiquetas J2 / CPU
    const level = this.royale?.level ?? (this.opponent.kind === 'cpu' ? this.opponent.level : 'normal');
    const knobs = rival ? rivalKnobs(rival, this.progress.wins[rival.id]) : AI_LEVELS[level].knobs;
    const run = this.run;
    this.brains = this.seats().map((i) => {
      if (!this.isCpu(i)) return null;
      // En el reto del día, los cerebros son los de la pelea repetible.
      if (run?.daily) return run.daily.run.brains[i - 1];
      // En el semanal, el mismo rival para todos: sus perillas y la semilla del reto.
      if (run) return createBrain(i, RIVALS.find((r) => r.id === run.c.rivals[i - 1])!.knobs, run.c.seed + i);
      return createBrain(i, knobs, Math.floor(Math.random() * 2 ** 31));
    });
    this.hud.setSeats(this.seats().map((i) => this.seatName(i)));
  }

  /** Cómo se llama cada lugar en el marcador y en los avisos. */
  private seatName(i: number): Seat {
    const seat = (label: string, spoken = label): Seat => ({ label, spoken, wins: winTitle(spoken, false) });
    if (!this.isCpu(i)) return seat(t('seat.player', { n: i + 1 }), t('seat.playerSpoken', { n: i + 1 }));
    const rival = this.tourIndex !== null ? RIVALS[this.tourIndex] : null;
    if (rival) return seat(rival.name);
    if (this.run) return seat(fighterName(this.progress, this.idAt(i)));
    if (!this.royale) return { label: t('seat.cpu'), spoken: t('seat.cpuSpoken'), wins: winTitle('', true) };
    return seat(fighterName(this.progress, this.idAt(i)));
  }

  /** Intención de cada robot: teclado para las personas, el cerebro para la computadora. */
  private sampleIntents(): Intent[] {
    const people = this.brains.filter((b) => !b).length;
    return this.bout.match.robots.map((r) => {
      const brain = this.brains[r.id];
      return brain ? think(brain, this.bout.match) : this.personIntent(r, people);
    });
  }

  private personIntent(r: RobotState, people: number): Intent {
    const ready = r.mode === 'idle' || r.mode === 'teetering' || r.mode === 'charging';
    if (people > 1) return this.input.sample(r.id, ready);
    // Un jugador: sirven las dos combinaciones de teclas (WASD + F o flechas + L).
    const a = this.input.sample(0, ready);
    const b = this.input.sample(1, ready);
    return { move: a.move ?? b.move, movePressed: a.movePressed || b.movePressed, charge: a.charge || b.charge };
  }

  /** Un paso de cualquier pelea que no sea el reto del día. */
  private stepOther(): BoutEvent[] {
    const intents = this.sampleIntents();
    if (this.run) intents[0] = ruleIntent(this.run.c, this.run.dashes, intents[0]);
    return stepBout(this.bout, intents);
  }

  /** En el reto del día se anota lo apretado y la pelea avanza igual que en el servidor de récords. */
  private stepDaily(daily: NonNullable<Run['daily']>): BoutEvent[] {
    const intent = this.personIntent(this.bout.match.robots[0], 1);
    daily.steps.push(intent);
    return stepRun(daily.run, intent);
  }

  /** Empieza el tutorial desde el principio (la primera vez, o al repetirlo). */
  private startTutorial(): void {
    const storage = browserStorage();
    // Quien ya lo había terminado recupera su Brick como lo tenía armado.
    const keep = this.progress.tutorial === 2 && !isHalfway(storage) ? this.progress.builds.brick : null;
    const { pendingMode } = this;
    const pick = this.picks[0];
    this.metrics.track('tutorial:empieza');
    this.pendingMode = 'arcade';
    this.picks[0] = 'brick';
    const save = (p: Progress) => saveProgress(storage, (this.progress = p));
    const stats = (id: RobotId, blades = false) => deriveStats(buildParts({ ...stockBuild(id), laterales: blades ? STARTER : null }));
    this.tutorial = new Tutorial(document, {
      touch: this.isTouch,
      arena: this.arena,
      stats: (blades) => [stats('brick', blades), stats('speedy')],
      fight: (lesson) => this.showLesson(lesson),
      givePrize: () => {
        if (this.progress.tutorial === 2) return; // ya son suyas: directo al taller
        setHalfway(storage, true);
        save(markTutorial(this.progress, 2));
        this.prize.show({
          image: this.thumbs(STARTER, 'laterales', 360, { carcasa: 'brick', paint: fighterPaint(this.progress, 'brick') }),
          title: slotName('laterales'),
          sub: t('tut.prize'),
          still: this.settings.reducedMotion,
        });
        this.sfx.saved();
      },
      prizeOpen: () => this.prize.open,
      garage: () => this.showGarage(),
      island: () => this.showIsland(),
      goTo: (id) => {
        this.island.goTo(id);
        this.sfx.ui();
      },
      arriveAtWorkshop: () => {
        this.island.snapTo('config');
        this.island.goTo('garaje');
      },
      stationSpot: (id) => this.island.spotOf(id, this.camera, this.canvas.clientWidth, this.canvas.clientHeight),
      tournament: () => {
        this.tourIndex = null;
        this.showTournament('arcade');
      },
      step: (id) => this.metrics.track(`tutorial:paso:${id}`),
      end: (skipped) => {
        this.metrics.track(skipped ? 'tutorial:salta' : 'tutorial:termina');
        this.tutorial = null;
        setHalfway(storage, false);
        this.pendingMode = pendingMode;
        this.picks[0] = pick;
        save(markTutorial(keep ? { ...this.progress, builds: { ...this.progress.builds, brick: keep } } : this.progress, 1));
        if (skipped) this.showIsland();
      },
    });
    this.tutorial.start();
  }

  /** Una lección del tutorial en el ring: Brick contra un rival que no molesta, en el mar. */
  private showLesson(lesson: Lesson): void {
    this.leaveChallenge();
    this.intro.stop();
    this.introUi.hide();
    this.camera.userData.zoom = undefined; // la animación movió la cámara
    this.garage.hide();
    this.prize.close();
    this.menu.hide();
    this.select.hide();
    this.islandUi.hide();
    this.tournament.hide();
    document.getElementById('match-over')!.hidden = true;
    this.royale = null;
    this.tourIndex = null;
    this.blades = [null, null];
    this.opponent = { kind: 'cpu', level: 'facil' };
    this.setEnvironment('mar');
    this.hud.setTip(null);
    this.setPicks(['brick', 'speedy'], [fighterPaint(this.progress, 'brick'), 'original']);
    this.bout = lesson.bout;
    this.makeBrain();
    this.input.clear();
    this.accumulator = 0;
    this.screen = 'playing';
    this.shownMatch = null;
  }

  private stepTutorial(): void {
    const lesson = this.tutorial!.lesson!;
    const events = this.tutorial!.stepFight(this.personIntent(lesson.bout.match.robots[0], 1));
    // Si ya pasó a otra lección, la pelea en pantalla es la nueva.
    if (this.tutorial?.lesson !== lesson) return;
    for (const e of events) this.onEvent(e);
    this.bout = lesson.bout;
  }

  private takeSeed(): number | undefined {
    const seed = this.nextSeed === 'fixed' ? undefined : (this.nextSeed ?? Math.floor(Math.random() * 2 ** 31));
    this.nextSeed = null;
    return seed;
  }

  /** Cada asalto nuevo trae robots en otra posición: se recrean sus vistas. */
  private syncViews(): void {
    const match = this.bout.match;
    // En línea lo que se dibuja es una copia nueva en cada cuadro: cuenta la pelea confirmada.
    const { duel } = this;
    const shown = duel ? duel.net.fight!.bout.match : match;
    if (shown === this.shownMatch) return;
    this.shownMatch = shown;
    for (const v of this.views) {
      this.scene.remove(v.root);
      disposeObject3D(v.root);
    }
    this.views = match.robots.map((r) => {
      const p = duel?.start!.jugadores[r.id];
      const v = p
        ? new RobotView(r.id, p.robot, r.id === duel!.start!.lado ? t('wait.me') : nickOf(p), p.pintura)
        : new RobotView(r.id, this.buildFor(r.id), this.brains[r.id] ? 'CPU' : t('tag.player', { n: r.id + 1 }), this.paints[r.id], this.wait ? this.waitColors[r.id] : undefined);
      v.snapTo(match, r);
      this.scene.add(v.root);
      return v;
    });
  }

  private update(dt: number): void {
    this.tutorial?.update();
    if (this.duel) {
      this.updateDuel(this.duel, dt);
      this.beepCountdown();
      return;
    }
    if (this.screen !== 'playing' || this.panelOpen || this.userPaused || this.settingsPanel.isOpen) return;
    this.elapsed += dt;
    // Battle Royale: si ya no queda ninguna persona en el ring, lo que falta se ve 3 veces más rápido.
    const watching =
      !!this.royale && this.bout.phase === 'fighting' && this.bout.match.robots.every((r) => this.brains[r.id] || r.mode === 'falling' || r.mode === 'out');
    this.accumulator += watching ? dt * 3 : dt;
    while (this.accumulator >= TICK) {
      this.accumulator -= TICK;
      if (this.wait) {
        this.stepWait();
        continue;
      }
      if (this.tutorial) {
        if (!this.tutorial.lesson) return; // el premio, sobre el ring
        this.stepTutorial();
        if (this.screen !== 'playing') return;
        continue;
      }
      const events = this.run?.daily ? this.stepDaily(this.run.daily) : this.stepOther();
      for (const e of events) this.onEvent(e);
      if (this.run && this.stepChallenge(events)) return;
    }
    this.beepCountdown();
  }

  /** Cuenta regresiva: un pitido por segundo. */
  private beepCountdown(): void {
    const count = this.bout.phase === 'countdown' ? Math.ceil(this.bout.phaseTicks / TICK_RATE) : -1;
    if (count !== this.lastCount && count > 0) this.sfx.countdown();
    this.lastCount = count;
  }

  private showChallenge(day = dayKey(new Date())): void {
    const result = this.challengeResult;
    this.showIsland();
    this.screen = 'menu';
    this.challengeResult = result;
    this.panelDay = day;
    this.islandUi.hide(); // el ring del referee ocupa la pantalla
    this.showChallengeRobot();
    this.challengePanel.show(this.challengeView(challengeFor(day)));
    if (this.isTouch && this.challengePanel.celebrating) vibrate(CHEER);
  }

  private showChallengeRobot(): void {
    const id = this.challengeRobot();
    this.refereeView.setFighters(
      { build: fighterBuild(this.progress, id), paint: fighterPaint(this.progress, id) },
      challengeFor(this.panelDay).rivals.map((rival) => ({ build: stockBuild(rival, !!RIVALS.find((r) => r.id === rival)!.blades), paint: 'original' as const })),
    );
  }

  /** El botón del menú lleva el fuego y los días de racha. */
  private showStreakButton(): void {
    const today = dayKey(new Date());
    const n = streakAt(this.daily, today);
    const button = document.getElementById('challenge-open')!;
    button.dataset.mood = moodAt(this.daily, today);
    button.setAttribute('aria-label', `${t('challenge.title')}: ${n} ${t(n === 1 ? 'streak.labelOne' : 'streak.label')}`);
    document.getElementById('challenge-open-streak')!.textContent = String(n);
    // Mientras falte el reto de hoy, la llamita y el puesto del referee llaman; la tienda, con piezas por ganar.
    const week = weekOf(today);
    const daily = bestFor(this.daily, today) === null;
    button.toggleAttribute('data-pending', daily);
    this.island.setPending({ daily, weekly: weekPieces(week.half).some((p) => !this.progress.skins[week.skin].includes(p)) });
  }

  /** «Gana a … sin embestir», como lo dice el referee. */
  private goalSentence(c: Challenge): string {
    const [a, b] = c.rivals.map((id) => RIVALS.find((r) => r.id === id)!.name);
    return t(`challenge.goal.${c.kind}`, { rivals: b ? t('challenge.pair', { a, b }) : a });
  }

  private challengeView(c: Challenge): ChallengeView {
    const best = bestFor(this.daily, c.day);
    const result = this.challengeResult;
    const stage = stageOf(best !== null, result);
    const streak = streakAt(this.daily, c.day);
    const mood = moodAt(this.daily, c.day);
    const letters = t('streak.week').split(' ');
    const week = weekAt(this.daily, c.day);
    const lost = mood === 'sad' && stage !== 'done';
    return {
      stage,
      say: result?.outcome ?? (stage === 'done' ? t('challenge.doneSay') : this.goalSentence(c)),
      robot: fighterName(this.progress, this.challengeRobot()),
      mood,
      count: streak,
      label: t(lost ? 'streak.lost' : streak === 1 ? 'streak.labelOne' : 'streak.label'),
      week: week.map((d, i) => ({ letter: letters[i], done: d.done, today: d.today })),
      weekLabel: t('streak.weekLabel', { n: week.filter((d) => d.done).length }),
      shields: this.daily.shields,
      shieldsLabel: t('streak.shields', { n: this.daily.shields }),
      button: t(stage === 'done' ? 'challenge.share' : stage === 'retry' ? 'challenge.again' : 'challenge.play'),
      more: stage === 'done' ? t('challenge.improve', { time: seconds(best!) }) : null,
      party:
        stage === 'celebrate'
          ? {
              days: streak === 1 ? t('streak.partyOne') : t('streak.party', { n: streak }),
              milestone: result!.milestone,
              fact: factFor(c.day, getLang()),
            }
          : null,
    };
  }

  /** El robot elegido en el taller; si todavía está incompleto, Brick. */
  private challengeRobot(): FighterId {
    return roster(this.progress, 'tour').includes(this.picks[0]) ? this.picks[0] : 'brick';
  }

  private pickChallengeRobot(step: number): void {
    const mine = roster(this.progress, 'tour');
    const at = mine.indexOf(this.challengeRobot());
    this.picks[0] = mine[(at + step + mine.length) % mine.length];
    this.showChallengeRobot();
    this.sfx.ui();
    this.challengePanel.show(this.challengeView(challengeFor(this.panelDay)));
  }

  private startChallenge(day = dayKey(new Date())): void {
    const c = challengeFor(day);
    const note = c.kind === 'three' ? t('challenge.dashes', { n: DASHES }) : t(`challenge.desc.${c.kind}`);
    const run: Run = { c, dashes: 0, verdict: null, ticks: 0, after: 0 };
    this.startRun(run, note, (_arena, player) => {
      run.daily = { run: createRun(c, player), steps: [] };
      return run.daily.run.bout;
    });
  }

  /** Una de las tres peleas de la semana (`row` = su lugar en el camino). */
  private startWeekly(row: number): void {
    const week = weekOf(dayKey(new Date()));
    const w = challengesOf(week.skin, week.half)[row];
    const attempt = Math.floor(Math.random() * 10_000);
    this.startRun({ c: w.fight, dashes: 0, verdict: null, ticks: 0, after: 0, weekly: { w, week } }, this.goalText(w), (arena, player) =>
      weeklyBout(w, arena, player, attempt),
    );
  }

  private startRun(run: Run, note: string, bout: (arena: typeof this.arena, player: ReturnType<typeof deriveStats>) => BoutState): void {
    const { c } = run;
    this.metrics.progress('empieza', run.weekly ? 'semanal' : 'reto');
    this.challengePanel.hide();
    this.shopPanel.hide();
    this.prize.close();
    this.challengeResult = null;
    this.shopResult = null;
    this.tourIndex = null;
    this.blades = [null, null];
    this.opponent = { kind: 'cpu', level: 'normal' };
    this.royale = c.rivals.length > 1 ? { count: c.rivals.length === 2 ? 3 : 4, people: 1, level: 'normal' } : null;
    this.run = run;
    this.picks[0] = this.challengeRobot();
    this.setEnvironment(c.env);
    this.setPicks(this.seats().map((i) => this.idAt(i)), this.seats().map((i) => this.paintFor(i, this.idAt(i))));
    this.hud.setTip(c.kind === 'hazard' || run.weekly ? (envTip(c.env) ?? null) : null);
    this.hud.setNote(note);
    this.bout = bout(this.royale ? this.bigArena : this.arena, deriveStats(buildParts(this.buildFor(0))));
    this.makeBrain();
    this.input.clear();
    this.accumulator = 0;
    this.screen = 'playing';
    this.menu.hide();
    this.select.hide();
    this.islandUi.hide();
    this.tournament.hide();
    this.shownMatch = null;
    this.canvas.focus();
  }

  /** Lleva la cuenta del reto. Devuelve true cuando ya terminó y se cambió de pantalla. */
  private stepChallenge(events: readonly BoutEvent[]): boolean {
    const run = this.run!;
    const dashes = events.filter((e) => e.type === 'dash' && e.robot === 0).length;
    run.dashes += dashes;
    if (dashes && run.c.kind === 'three') this.hud.setNote(t('challenge.dashes', { n: Math.max(0, DASHES - run.dashes) }));
    if (run.verdict === null) {
      run.verdict = judge(run.c, events);
      if (run.verdict) {
        run.ticks = this.bout.clock;
        // Se guarda ya: salir o reiniciar mientras cae el rival no borra la victoria.
        this.settleChallenge();
      }
      if (run.verdict === 'charge') this.hud.setNote(t('challenge.lost.charge'));
      return false;
    }
    // Un momento para ver la caída antes de volver al panel.
    if (++run.after < 60) return false;
    if (run.weekly) this.showShop();
    else this.showChallenge(run.c.day);
    return true;
  }

  private settleChallenge(): void {
    this.metrics.progress(this.run!.verdict === 'won' ? 'gana' : 'pierde', this.run!.weekly ? 'semanal' : 'reto');
    this.metrics.fightOver();
    if (this.run!.weekly) {
      this.settleWeekly();
      return;
    }
    const { c, verdict, ticks } = this.run!;
    let fresh = false;
    let milestone: string | null = null;
    let outcome: string;
    if (verdict === 'won') {
      const recorded = recordChallenge(this.daily, c.day, ticks, isStarterRobot(this.buildFor(0)));
      this.daily = recorded.daily;
      saveDaily(browserStorage(), this.daily);
      outcome = t(recorded.improved ? 'challenge.record' : 'challenge.won', { time: seconds(ticks) });
      fresh = recorded.fresh;
      if (recorded.milestone) milestone = t(`streak.m${recorded.milestone as 7 | 30 | 100}`);
      if (fresh) this.sfx.saved();
      this.sendToRecords(ticks);
    } else outcome = t(`challenge.lost.${verdict!}`);
    this.challengeResult = { outcome, won: verdict === 'won', fresh, milestone };
  }

  private openRecords(): void {
    const c = challengeFor(this.panelDay);
    this.records?.open(c.day, this.goalSentence(c));
  }

  /** La tabla de ese día; antes manda la jugada que falte, para que ya salga. */
  private async loadRecords(day: string) {
    const cloud = this.cloud!;
    await cloud.tick();
    const table = await cloud.records(day);
    // Si otra subida iba en camino, la jugada puede llegar un momento después.
    if (table === 'offline' || table.yo || !cloud.state().signedIn || cloud.recordStatus(day) !== 'pending') return table;
    await new Promise((done) => setTimeout(done, 1500));
    await cloud.tick();
    return cloud.records(day);
  }

  /** Guarda la jugada ganada; con cuenta se manda sola y el servidor la repite. */
  private sendToRecords(ticks: number): void {
    const { c, daily } = this.run!;
    if (!daily) return;
    this.cloud?.keepRecord({ dia: c.day, ticks, reglas: RULES_VERSION, robot: this.buildFor(0), pintura: this.paints[0], jugadas: encodeInputs(daily.steps) });
    this.syncCloud(false);
  }

  /** Deja todo como en una pelea normal. */
  private leaveChallenge(): void {
    this.leaveWait();
    if (this.run) this.royale = null;
    this.run = null;
    this.hud?.setNote(null);
    this.challengeResult = null;
    this.challengePanel?.hide();
    this.records?.close();
    this.shopResult = null;
    this.shopPanel?.hide();
  }

  private settleWeekly(): void {
    const { w, week } = this.run!.weekly!;
    if (this.run!.verdict !== 'won') {
      this.shopResult = { banner: t('shop.lost'), piece: null };
      return;
    }
    this.weekly = addWin(this.weekly, week.monday, w.piece);
    saveWeekly(browserStorage(), this.weekly);
    const n = winsOf(this.weekly, week.monday, w.piece);
    if (n < w.wins) {
      this.shopResult = { banner: t('shop.again', { n, total: w.wins }), piece: null };
      return;
    }
    this.progress = grantSkin(this.progress, week.skin, w.piece);
    saveProgress(browserStorage(), this.progress);
    let banner = t('shop.won', { piece: this.pieceName(w.piece) });
    // Los tres de la semana: protector de racha.
    if (weekPieces(week.half).every((p) => this.progress.skins[week.skin].includes(p))) {
      this.daily = grantShield(this.daily);
      saveDaily(browserStorage(), this.daily);
      banner += ` ${t('shop.shield')}`;
    }
    this.shopResult = { banner, piece: w.piece };
    this.sfx.saved();
  }

  private showShop(): void {
    const result = this.shopResult;
    this.showIsland();
    this.screen = 'menu';
    this.islandUi.hide();
    const { skin } = weekOf(dayKey(new Date()));
    // La pintura es el regalo de bienvenida: la barra no empieza en cero.
    if (!this.progress.skins[skin].includes('pintura')) {
      this.progress = grantSkin(this.progress, skin, 'pintura');
      saveProgress(browserStorage(), this.progress);
    }
    this.shopFull = false;
    this.refreshShop();
    if (result?.piece) this.shopView.celebrate(isSlot(result.piece) ? result.piece : null);
    this.shopResult = result;
    this.shopPanel.show(this.shopScreen());
  }

  /** Pone en la vitrina tu robot con lo ganado y muestra la pantalla. */
  private refreshShop(): void {
    this.shopView.show(this.shopLook());
    this.shopPanel.show(this.shopScreen());
  }

  private shopLook(): ShopLook {
    const { skin, half } = weekOf(dayKey(new Date()));
    const id = this.challengeRobot();
    const owned = this.progress.skins[skin];
    const week = weekPieces(half);
    const build = { ...fighterBuild(this.progress, id) };
    const slots = week.filter(isSlot);
    for (const slot of SLOTS) if (owned.includes(slot) || (this.shopFull && slots.includes(slot))) build[slot] = skin;
    const banner = owned.includes('estandarte') || (this.shopFull && week.includes('estandarte'));
    return {
      build,
      paint: banner ? `${skin}-estandarte` : skin,
      skin,
      ghosts: this.shopFull ? [] : slots.filter((slot) => !owned.includes(slot)),
      ghostFlag: !banner && week.includes('estandarte') ? PAINTS[`${skin}-estandarte`].flag! : null,
    };
  }

  private pieceName(piece: SkinPiece): string {
    if (piece === 'estandarte') return t('piece.estandarte');
    if (piece === 'pintura') return t('piece.pintura');
    return slotName(piece, true);
  }

  private goalText(w: WeeklyChallenge): string {
    const sides = w.sides === null ? null : t(w.sides ? 'weekly.sidesOn' : 'weekly.sidesOff');
    const where = t(`weekly.in.${w.fight.env as 'mar'}`);
    const detail = sides ?? where;
    if (w.kind === 'royale') return t('weekly.royale', { place: detail });
    if (w.wins > 1) return t('weekly.wins', { n: w.wins, place: detail });
    return t('weekly.duel', { rival: RIVALS.find((r) => r.id === w.fight.rivals[0])!.name, place: detail });
  }

  private shopScreen(): ShopScreenView {
    const today = dayKey(new Date());
    const week = weekOf(today);
    const { skin, half } = week;
    const owned = this.progress.skins[skin];
    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    const art = (piece: SkinPiece): ShopArt => {
      if (isSlot(piece)) return { img: this.thumbs(skin, piece) };
      const id: PaintId = piece === 'estandarte' ? `${skin}-estandarte` : skin;
      const paint = PAINTS[id];
      return { main: hex(piece === 'estandarte' ? paint.flag! : paint.main!), accent: hex(paint.accent!) };
    };
    const slots = (['pintura', ...weekPieces(half)] as SkinPiece[]).map((piece) => ({ label: this.pieceName(piece), art: art(piece), on: owned.includes(piece) }));
    const have = slots.filter((s) => s.on).length;
    const left = slots.length - have;
    let open = true; // los retos se abren en orden
    const rows: ShopRow[] = challengesOf(skin, half).map((w) => {
      const done = owned.includes(w.piece);
      const state = done ? 'done' : open ? 'now' : 'lock';
      if (!done) open = false;
      const fx = isSlot(w.piece) ? (t(`fx.${skin}.${w.piece}`).split('|') as [string, string?]) : null;
      return {
        state,
        goal: this.goalText(w),
        lead: t(`weekly.${done ? 'got' : 'need'}.${w.piece as Slot}`),
        piece: this.pieceName(w.piece),
        fx,
        icon: w.kind === 'royale' ? 'var(--px-royale)' : `url("${this.thumbs(w.fight.rivals[0], 'carcasa')}")`,
        gift: art(w.piece),
        wins: done ? w.wins : winsOf(this.weekly, week.monday, w.piece),
        total: w.wins,
      };
    });
    const robot = this.challengeRobot();
    const earned = SLOTS.filter((slot) => owned.includes(slot));
    const paint: PaintId = owned.includes('estandarte') ? `${skin}-estandarte` : skin;
    const wearing = earned.every((slot) => fighterBuild(this.progress, robot)[slot] === skin);
    return {
      skin: t(`skin.${skin}`),
      next: t('shop.next', { skin: t(`skin.${SKIN_IDS[(SKIN_IDS.indexOf(skin) + 1) % SKIN_IDS.length]}`) }),
      slots,
      count: left === 0 ? t('shop.done') : t(left === 1 ? 'shop.countOne' : 'shop.count', { n: have, total: slots.length, left }),
      ratio: have / slots.length,
      rows,
      banner: this.shopResult?.banner ?? null,
      full: this.shopFull,
      robot: fighterName(this.progress, robot),
      wear: earned.length
        ? wearing && fighterPaint(this.progress, robot) === paint
          ? { label: t('shop.wearing'), disabled: true }
          : { label: t('shop.wear'), disabled: false }
        : null,
    };
  }

  /** Monta en tu robot todo lo que ya ganaste de la skin. */
  private wearSkin(): void {
    const { skin } = weekOf(dayKey(new Date()));
    const robot = this.challengeRobot();
    const owned = this.progress.skins[skin];
    let p = this.progress;
    for (const slot of SLOTS) if (owned.includes(slot)) p = setPart(p, robot, slot, skin);
    p = setPaint(p, robot, owned.includes('estandarte') ? `${skin}-estandarte` : skin);
    this.progress = p;
    saveProgress(browserStorage(), p);
    this.sfx.saved();
    this.shopResult = null;
    this.refreshShop();
  }

  private pickShopRobot(step: number): void {
    const mine = roster(this.progress, 'tour');
    const at = mine.indexOf(this.challengeRobot());
    this.picks[0] = mine[(at + step + mine.length) % mine.length];
    this.sfx.ui();
    this.shopResult = null;
    this.refreshShop();
  }

  private shareChallenge(): void {
    const today = dayKey(new Date());
    const c = challengeFor(this.daily.day || today);
    const best = bestFor(this.daily, c.day);
    if (best === null) return;
    const [, month, date] = c.day.split('-');
    const text = t('challenge.shareText', {
      date: `${date}/${month}`,
      rule: t(`challenge.kind.${c.kind}`),
      time: seconds(best),
      streak: streakAt(this.daily, today),
      robot: t(this.daily.stock ? 'challenge.stock' : 'challenge.upgraded'),
    });
    void shareResult(text, this.shareWays()).then((result) => {
      if (result === 'shared' || result === 'copied') this.metrics.track('compartir');
      if (result === 'copied') this.challengePanel.note(t('challenge.copied'));
      else if (result === 'manual') this.challengePanel.note(`${text} ${SHARE_URL}`);
    });
  }

  private shareWays(): ShareWays {
    return {
      menu: this.isTouch && navigator.share ? (data) => navigator.share(data) : undefined,
      // Sin https (por ejemplo, por la red de la casa) no hay portapapeles.
      clipboard: navigator.clipboard ? (full) => navigator.clipboard.writeText(full) : undefined,
      oldCopy: (full) => oldCopy(document, full),
    };
  }

  /** Lo que pasó en las reglas se convierte en chispas y sonidos. */
  private onEvent(e: BoutEvent): void {
    const robots = this.bout.match.robots;
    const at = (id: number) => toWorld(this.bout.match.arena, robots[id].x, robots[id].y);
    switch (e.type) {
      case 'roll':
        this.sfx.roll();
        break;
      case 'bump':
        if (e.target === null) this.sfx.bump();
        break;
      case 'push': {
        // Las chispas salen entre los dos robots (el empujado ya va en camino).
        const a = at(e.attacker);
        const m = robots[e.target].motion;
        const b = toWorld(this.bout.match.arena, m.fromX, m.fromY);
        const strength = Math.min(2, 0.6 + e.cells * 0.4);
        this.effects.sparks((a.x + b.x) / 2, 0.35, (a.z + b.z) / 2, strength);
        this.sfx.push(strength);
        break;
      }
      case 'clash': {
        const a = at(e.robots[0]);
        const b = at(e.robots[1]);
        this.effects.sparks((a.x + b.x) / 2, 0.4, (a.z + b.z) / 2, 2);
        this.sfx.clash();
        break;
      }
      case 'chargeStart': {
        const r = robots[e.robot];
        const secs = (r.stats.chargeMaxTicks * this.bout.mode.chargeTimeMult) / TICK_RATE;
        this.sfx.chargeStart(e.robot, secs);
        break;
      }
      case 'dash':
        this.sfx.chargeStop(e.robot);
        this.sfx.dash();
        break;
      case 'teeter':
        this.sfx.teeter();
        break;
      case 'saved':
        this.sfx.saved();
        break;
      case 'fall':
        this.sfx.chargeStop(e.robot);
        this.sfx.fall();
        break;
      case 'collapse':
        this.sfx.collapse();
        break;
      case 'hazardWarn':
        if (e.kind === 'wind') this.sfx.windWarn();
        else if (e.kind === 'ice') this.sfx.frost();
        else this.sfx.creak();
        break;
      case 'slide':
        this.sfx.slide();
        break;
      case 'hazardStrike': {
        const arena = this.bout.match.arena;
        const def = this.bout.hazard.def;
        const look = def?.look;
        if (e.kind === 'wind') {
          // Ráfaga: pétalos (o arena del remolino) que salen volando junto a cada robot.
          const v = e.dir ? DIR_VECTORS[e.dir] : { dx: 1, dy: 0 };
          this.scenery.rooftop.blow(v.dx, v.dy);
          for (const r of this.bout.match.robots) {
            const w = toWorld(arena, r.x, r.y);
            this.effects.burst(w.x, 0.3, w.z, look === 'remolino' ? [0xe2c792, 0xc99a5c] : [0xf8bfd0, 0xffffff], 8, 2);
          }
          this.sfx.gust();
        } else if (e.kind === 'ice') {
          for (const c of e.cells) {
            const w = toWorld(arena, c.x, c.y);
            this.effects.burst(w.x, 0.1, w.z, look === 'lamina' ? [0xbfe6ff, 0x7fa3c4] : [0xffffff, 0xbfe6ff], 4, 2);
          }
          if (look === 'lamina') this.sfx.splash();
          else this.sfx.freeze();
        } else if (e.kind === 'falling') {
          // El tallo (o las cajas) pega: hojas y astillas, o fruta, a lo largo de la fila.
          for (const c of e.cells) {
            const w = toWorld(arena, c.x, c.y);
            if (look === 'cajas') {
              this.effects.burst(w.x, 0.3, w.z, [0xf06a1a, 0xffd23f], 5);
              this.effects.burst(w.x, 0.3, w.z, [0xd3262e, 0xb8864e], 4);
            } else this.effects.burst(w.x, 0.3, w.z, [0x9fbf4f, 0xe0c45a], 6);
          }
          this.sfx.thud();
        } else {
          for (const c of e.cells) {
            const w = toWorld(arena, c.x, c.y);
            if (look === 'hundido') this.effects.burst(w.x, 0, w.z, [0x8a7f6a, 0xc9a86a], 8, 2);
            else this.effects.burst(w.x, 0, w.z, [0xffc65a, 0xff5a12], 8, 4);
          }
          if (look === 'hundido') this.sfx.collapse();
          else this.sfx.sizzle();
        }
        break;
      }
      case 'stunned':
        this.sfx.bump();
        break;
      case 'launched': {
        const m = robots[e.robot].motion;
        const w = toWorld(this.bout.match.arena, m.fromX, m.fromY);
        this.effects.sparks(w.x, 0.4, w.z, 2);
        this.effects.burst(w.x, 0.4, w.z, this.debrisColors(), 10, 4);
        this.sfx.launch();
        break;
      }
      case 'blocksGone':
        for (const c of e.cells) {
          const w = toWorld(this.bout.match.arena, c.x, c.y);
          this.effects.burst(w.x, 0.4, w.z, this.debrisColors(), 6, 2);
        }
        this.sfx.creak();
        break;
      case 'shrinkWarning':
        this.sfx.alarm();
        break;
      case 'go':
        if (this.bout.mode.countdownTicks > 0) this.sfx.go();
        break;
      case 'roundResult':
        if (e.result.winner >= 0) this.sfx.roundWin();
        break;
      case 'matchOver':
        if (this.duel) break; // el resultado lo dice el servidor
        this.sfx.matchWin();
        this.onMatchOver();
        break;
      default:
        break;
    }
  }

  /** `animDt` mueve las animaciones del escenario (casillas que caen); 0 = congeladas. */
  private render(dt: number, animDt = this.paused ? 0 : dt): void {
    this.frame++;
    // El torneo se ve desde más lejos para que quepan las 5 islitas; el cambio es suave.
    const wide = this.camera.aspect >= 1.9;
    const bigRing = this.bout.baseArena.id === this.bigArena.id;
    // En celular acostado la tarjeta del rival va a la derecha (styles.css): el mapa se corre a lo que queda libre.
    const beside = this.screen === 'tour' && this.camera.aspect > 1 && this.canvas.clientHeight <= 500;
    // 1.45 × alto = lo que mide el mapa más ancho (México); 262 = la tarjeta y sus orillas.
    const zoomTarget = beside ? 1.6 * Math.max(1, (this.canvas.clientHeight * 1.45) / Math.max(200, this.canvas.clientWidth - 262)) : this.screen === 'tour' ? (wide ? 1.4 : 2.05) : bigRing ? (wide ? 1.1 : 1.24) : 1;
    this.camZoom += (zoomTarget - this.camZoom) * Math.min(1, dt * 6);
    if (Math.abs(zoomTarget - this.camZoom) < 0.002) this.camZoom = zoomTarget;
    const leftTarget = beside ? 122 : 0;
    this.camLeft += (leftTarget - this.camLeft) * Math.min(1, dt * 6);
    if (Math.abs(leftTarget - this.camLeft) < 0.5) this.camLeft = leftTarget;
    resizeRenderer(this.renderer, this.camera, this.maxDpr, this.camZoom, this.camLeft);
    // La niebla se aleja junto con la cámara (en celular parado la cámara está más lejos).
    const fog = this.scene.fog as THREE.Fog;
    const camDist = this.camera.position.length();
    fog.near = camDist * 1.8;
    fog.far = camDist * 3.4;
    this.fpsFrames++;
    this.fpsTime += dt;
    if (this.fpsTime >= 0.5) {
      if (this.settings.showFps) this.fpsEl.textContent = `${Math.round(this.fpsFrames / this.fpsTime)} FPS`;
      this.fpsFrames = 0;
      this.fpsTime = 0;
    }
    this.syncViews();
    const match = this.bout.match;
    const mine = this.accumulator / TICK;
    const alpha = this.paused ? 0 : this.duel ? this.duel.net.alpha(mine) : mine;
    const hz = this.bout.hazard;
    const kind = hz.def?.kind;
    const ringView = bigRing ? this.bigArenaView : this.arenaView;
    ringView.update(match.arena, this.bout.warning, this.elapsed, animDt, {
      hot: kind === 'vanishing' ? hz.warning : [],
      gone: hz.gone,
      frost: kind === 'ice' ? hz.warning : [],
      ice: match.ice,
      sink: hz.def?.kind === 'vanishing' && hz.def.look === 'hundido',
      wet: hz.def?.kind === 'ice' && hz.def.look === 'lamina',
    });
    this.hazardView.update(hz, match.arena, this.bout.clock, this.bout.phase === 'fighting' ? alpha : 0);
    this.sea.update(animDt);
    this.scenery.update(animDt, this.elapsed);
    match.robots.forEach((r, i) => this.views[i].update(match, r, alpha, this.elapsed));
    this.robotEffects(match, animDt);
    const selecting = this.screen === 'select';
    const inGarage = this.screen === 'garage';
    // Qué lugar se ve: el ring (elegir robot y pelea), el taller-isla o las islitas del torneo.
    const inReferee = this.screen === 'menu' && this.challengePanel.visible; // el reto del día
    const inShop = this.screen === 'menu' && this.shopPanel.visible; // el reto de la semana
    const inIsland = (this.screen === 'island' || this.screen === 'menu') && !inReferee && !inShop;
    const inTour = this.screen === 'tour';
    const inRing = !inIsland && !inTour && !inGarage && !inReferee && !inShop;
    const inIntro = this.screen === 'intro';
    if (inIntro) {
      this.intro.update(animDt);
      this.intro.applyCamera(this.camera, this.scene);
      if (this.intro.elapsed > 0.3) this.introUi.revealTitle();
    }
    this.workshop.group.visible = inGarage;
    if (inGarage) this.workshop.applyCamera(this.camera);
    this.refereeView.group.visible = inReferee;
    if (inReferee) {
      this.refereeView.setParty(this.challengePanel.celebrating);
      this.refereeView.update(performance.now() / 1000, this.settings.reducedMotion);
      this.refereeView.applyCamera(this.camera);
    }
    this.shopView.group.visible = inShop;
    if (inShop) {
      this.shopView.update(dt, this.settings.reducedMotion);
      this.shopView.applyCamera(this.camera);
    }
    this.arenaView.group.visible = inRing && !bigRing;
    this.bigArenaView.group.visible = inRing && bigRing;
    this.effects.mesh.visible = inRing;
    this.hazardView.group.visible &&= inRing && !selecting && !inGarage;
    this.island.group.visible = inIsland;
    this.tourView.group.visible = inTour;
    if (inIsland) this.island.update(animDt, this.streetDirection());
    this.lightStreet(inIsland, dt);
    if (inTour) this.tourView.update(animDt);
    for (const v of this.views) v.root.visible = inRing && !selecting && !inGarage && !inIntro;
    this.garagePreview.root.visible = inGarage;
    if (inGarage) this.garagePreview.update(dt, performance.now() / 1000);
    this.previews.forEach((p, i) => {
      p.root.visible = selecting && !(i === 1 && (this.online || this.royale?.people === 1));
      if (selecting) p.update(dt, performance.now() / 1000);
    });
    if (this.screen === 'playing' && this.wait) this.hud.updateWait(this.wait, this.bout);
    else if (this.screen === 'playing') this.hud.update(this.bout, !!this.duel);
    this.updateTouch();
    // Música: la tranquila en el taller y los menús; en la pelea, la del país del lugar.
    // En Arcade se apura cuando el ring está por encogerse.
    const rush = this.screen === 'playing' && this.bout.mode.shrink && this.bout.clock >= this.bout.mode.shrinkStartTicks;
    this.music.play(this.screen === 'playing' ? trackFor(this.env) : inIntro ? 'japon' : 'taller', rush ? 1.12 : 1);
    this.music.setDucked(this.screen === 'playing' && (this.userPaused || this.bout.phase === 'matchOver'));
    document.body.dataset.screen = this.screen;
    this.renderer.render(this.scene, this.camera);
    this.publishDiagnostics();
  }

  private streetLit = false;
  /** La calle es larga: la cámara, el sol, las sombras y la niebla siguen al robot. Al salir, todo vuelve a su lugar. */
  private lightStreet(on: boolean, dt: number): void {
    const { sun } = this;
    if (on !== this.streetLit) {
      this.streetLit = on;
      const s = on ? 15 : 10;
      Object.assign(sun.shadow.camera, { left: -s, right: s, top: s, bottom: -s, far: on ? 60 : 40 });
      sun.shadow.camera.updateProjectionMatrix();
      this.island.snapCamera();
      if (!on) {
        sun.position.set(-6, 12, 7);
        sun.target.position.set(0, 0, 0);
      }
    }
    if (!on) return;
    this.island.applyCamera(this.camera, sun, dt, this.canvas.clientHeight < 500, this.tutorial?.step === 'garaje' ? 'garaje' : null);
    const fog = this.scene.fog as THREE.Fog;
    fog.near = 60;
    fog.far = 170;
  }

  /** Controles táctiles: visibles solo peleando (sin pausa) y el botón se llena con la carga. */
  private updateTouch(): void {
    const show = this.isTouch && this.screen === 'playing' && !this.userPaused && !this.settingsPanel.isOpen && this.bout.phase !== 'matchOver';
    if (show === this.touch.root.hidden) this.touch.setVisible(show);
    if (!show) return;
    const r = this.bout.match.robots[this.duel?.start!.lado ?? 0];
    const mode = this.bout.mode;
    const max = Math.round(r.stats.chargeMaxTicks * mode.chargeTimeMult);
    const min = Math.round(r.stats.chargeMinTicks * mode.chargeTimeMult);
    const charging = r.mode === 'charging';
    this.touch.setCharge(charging ? r.charge / max : 0, charging && r.charge >= min);
  }

  /** Colores de las astillas de lo que cae: madera de las cajas o bambú. */
  private debrisColors(): [number, number] {
    const def = this.bout.hazard.def;
    return def?.kind === 'falling' && def.look === 'cajas' ? [0xc19159, 0x7a5230] : [0xe0c45a, 0x9fbf4f];
  }

  /** Humo al cargar, chapuzón al tocar el agua y fin del zumbido si se soltó la carga. */
  private robotEffects(match: MatchState, dt: number): void {
    match.robots.forEach((r, i) => {
      const view = this.views[i];
      if (!view) return;
      const pos = view.root.position;
      if (r.mode === 'charging' && dt > 0) {
        const max = r.stats.chargeMaxTicks * match.mode.chargeTimeMult;
        const back = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[r.facing];
        this.effects.smoke(pos.x + back[0] * 0.35, 0.45, pos.z + back[1] * 0.35, 0.25 + 0.6 * (r.charge / max));
      } else if (this.sfx.isCharging(i)) {
        this.sfx.chargeStop(i);
      }
      const inWater = (r.mode === 'falling' || r.mode === 'out') && pos.y < WATER_Y + 0.3;
      if (inWater && !this.splashed[i]) {
        this.effects.splash(pos.x, WATER_Y + 0.2, pos.z);
        this.sfx.splash();
      }
      this.splashed[i] = inWater || (this.splashed[i] && r.mode === 'out');
      // Sobrecalentado: humea.
      if (r.heat > 0.5 && dt > 0 && r.mode !== 'falling' && r.mode !== 'out') this.effects.smoke(pos.x, 0.75, pos.z, r.heat * 0.35);
      const flying = r.motion.kind === 'launch' && r.motion.elapsed < r.motion.total;
      if (this.airborne[i] && !flying && r.mode === 'stunned') {
        this.effects.burst(pos.x, 0.1, pos.z, [0xd8c7a0, 0xffffff], 14, 3);
        this.sfx.thud();
      }
      this.airborne[i] = flying;
    });
    this.effects.update(dt);
  }

  private publishDiagnostics(): void {
    const info = this.renderer.info;
    const b = this.bout;
    window.__THREE_GAME_DIAGNOSTICS__ = {
      frame: this.frame,
      tick: b.match.tick,
      screen: this.screen,
      tutorial: this.tutorial?.step ?? null,
      wait: this.wait && { game: this.wait.game, phase: this.wait.phase, round: this.wait.round, value: this.wait.value, floor: this.wait.warning.length },
      net: this.net && { state: this.net.net.state.s, side: this.net.start?.lado ?? null, steps: this.net.net.fight?.steps ?? 0, rtt: Math.round(this.net.net.rtt) },
      street: { area: this.island.area, station: this.island.station, moving: this.island.moving },
      paused: this.userPaused,
      mode: b.mode.id,
      environment: this.env,
      music: this.music.playing(),
      hazard: { kind: b.hazard.def?.kind ?? null, warning: b.hazard.warning.length, gone: b.hazard.gone.length, blocks: b.match.blocks.length },
      phase: b.match.phase,
      winner: b.match.winner,
      bout: {
        phase: b.phase,
        round: b.round,
        repeats: b.repeats,
        wins: b.wins.slice(),
        secondsLeft: Math.ceil(timeLeftTicks(b) / TICK_RATE),
        warning: b.warning.length,
        tiles: b.match.arena.tiles.flat().filter(Boolean).length,
        matchWinner: b.matchWinner,
      },
      robots: b.match.robots.map((r) => ({ x: r.x, y: r.y, mode: r.mode, facing: r.facing, charge: r.charge, heat: r.heat })),
      renderer: {
        calls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures,
      },
      canvas: {
        clientWidth: this.canvas.clientWidth,
        clientHeight: this.canvas.clientHeight,
        width: this.canvas.width,
        height: this.canvas.height,
        dpr: this.renderer.getPixelRatio(),
      },
    };
  }

  /** Cambia cuántos rivales van vencidos (admin y pruebas) y actualiza lo que se ve. */
  private setBeaten(beaten: number): void {
    this.progress = loadProgressFrom({ ...this.progress, beaten });
    saveProgress(browserStorage(), this.progress);
    if (this.screen === 'island' || this.screen === 'menu') {
      this.showIslandRobot();
      this.updateStationCard();
    }
    if (this.screen === 'tour') this.showTournament(this.pendingMode);
  }

  /** Admin y pruebas: todas las piezas de rival, o ninguna (vuelven a quedar las de la escalera). */
  private setAllParts(all: boolean): void {
    const beaten = all ? RIVALS.length : this.progress.beaten;
    const wins = Object.fromEntries(RIVALS.map((r) => [r.id, all ? DROPS[r.id].length : 1]));
    this.progress = loadProgressFrom({ ...this.progress, beaten, wins });
    saveProgress(browserStorage(), this.progress);
    if (this.screen === 'tour') this.showTournament(this.pendingMode);
    if (this.screen === 'garage') this.showGarage();
  }

  /** Botón "Probar sonido": toca una fanfarria y dice qué pasa, para saber por qué no se oye. */
  private testSound(): Promise<string> {
    this.sfx.unlockNow(); // dentro del toque: aquí el navegador sí da permiso
    return new Promise((done) =>
      window.setTimeout(() => {
        if (this.sfx.status !== 'running') return done(t('sound.blocked', { status: this.sfx.status }));
        if (this.settings.masterVolume === 0 || this.settings.sfxVolume === 0) return done(t('sound.zero'));
        this.sfx.matchWin();
        done(t('sound.ok'));
      }, 300),
    );
  }

  private installAdmin(): void {
    new AdminPanel(document, {
      beaten: () => this.progress.beaten,
      setBeaten: (n) => this.setBeaten(n),
      environment: () => this.forcedEnv,
      setEnvironment: (id) => {
        this.forcedEnv = id;
      },
      setAllParts: (all) => this.setAllParts(all),
      fightRival: (i) => {
        this.settingsPanel.close();
        this.menu.hide();
        this.startTournamentRival(i);
      },
    });
  }

  private installDebugHooks(): void {
    window.__THREE_GAME_TEST_HOOKS__ = {
      seed: (value: number) => {
        this.nextSeed = value; // se usa en la próxima partida
      },
      setState: (name: string) => {
        // 'menu' | 'fight' | 'fight-pro' | 'fixed-start' | 'fixed-start-pro'
        // Da por ganado (o perdido) el reto en curso y vuelve a su pantalla.
        if (name === 'run-won' || name === 'run-lost') {
          const run = this.run;
          if (!run) return { state: 'none' };
          run.verdict = name === 'run-won' ? 'won' : 'out';
          run.ticks = 300;
          this.settleChallenge();
          if (run.weekly) this.showShop();
          else this.showChallenge(run.c.day);
          return { state: name };
        }
        if (name === 'tutorial-won') {
          this.tutorial?.jump('round');
          if (this.tutorial?.lesson) Object.assign(this.tutorial.lesson, { frozen: false, armed: true, done: true, after: 0 });
          return { state: name };
        }
        if (name === 'tutorial') {
          this.startTutorial();
          return { state: name };
        }
        if (name === 'shop') {
          this.showShop();
          return { state: name };
        }
        // Pone el robot en una opción de la calle: 'station:solo', 'station:torneo'...
        if (name.startsWith('station:')) {
          this.showIsland();
          this.island.snapTo(name.slice(8) as StationId);
          return { state: name };
        }
        if (name === 'menu' || name === 'island') {
          this.showIsland();
          return { state: name };
        }
        if (name === 'level' || name === 'level-pro') {
          this.pendingMode = name === 'level' ? 'arcade' : 'pro';
          this.showLevel();
          return { state: name };
        }
        if (name === 'tournament' || name === 'tournament-pro') {
          this.showTournament(name === 'tournament' ? 'arcade' : 'pro');
          return { state: name };
        }
        if (name === 'intro') {
          this.showIntro();
          return { state: name };
        }
        if (name === 'garage') {
          this.showGarage();
          return { state: name };
        }
        if (name === 'select' || name === 'select-pro') {
          this.showSelect(name === 'select' ? 'arcade' : 'pro');
          return { state: name };
        }
        const m = /^(fight|fixed-start)(-pro)?$/.exec(name);
        if (!m) throw new Error(`Estado desconocido: ${name}`);
        if (m[1] === 'fixed-start') this.nextSeed = 'fixed';
        this.startBout(m[2] ? 'pro' : 'arcade');
        return { state: name };
      },
      setOpponent: (level: string | null) => {
        // Para pruebas: null = 2 jugadores; 'facil' | 'normal' | 'dificil' = contra la computadora.
        this.opponent = level === 'facil' || level === 'normal' || level === 'dificil' ? { kind: 'cpu', level } : { kind: 'local' };
        this.tourIndex = null;
        this.royale = null;
        return { opponent: this.opponent };
      },
      startChallenge: (day?: string) => {
        this.startChallenge(day);
        return { day: this.run!.c.day, kind: this.run!.c.kind };
      },
      startRoyale: (count = 4, people = 1, level = 'normal') => {
        // Para pruebas: abre la elección de robot de Battle Royale.
        this.startRoyale({ count: count === 3 ? 3 : 4, people: people === 2 ? 2 : 1, level: level === 'facil' || level === 'dificil' ? level : 'normal' });
        return { royale: this.royale };
      },
      setAllParts: (all: boolean) => {
        // Para pruebas: todas las piezas de rival ganadas.
        this.setAllParts(all);
        return { beaten: this.progress.beaten };
      },
      setProgress: (beaten: number) => {
        // Para pruebas: cuántos rivales del torneo van vencidos (se guarda en el navegador).
        this.setBeaten(beaten);
        return { beaten: this.progress.beaten };
      },
      startRival: (index: number) => {
        // Para pruebas: abre la pantalla de elegir robot contra el rival `index` del torneo.
        this.startTournamentRival(index);
        return { tourIndex: this.tourIndex };
      },
      setEnvironment: (id: string | null) => {
        // Para pruebas: lugar de la pelea en 1 y 2 jugadores (y en la próxima partida). null = el normal.
        this.forcedEnv = id && id in ENVIRONMENTS ? (id as EnvironmentId) : null;
        this.setEnvironment(this.forcedEnv ?? 'mar');
        return { environment: this.env };
      },
      winMatch: () => {
        // Para pruebas: termina la partida como ganada por el jugador 1 (premios y pantalla final).
        this.bout.phase = 'matchOver';
        this.bout.matchWinner = 0;
        this.bout.wins = [2, 0];
        this.onMatchOver();
        return { beaten: this.progress.beaten };
      },
      setRobots: (ids: string[]) => {
        // Para pruebas: fija los robots y empieza la partida de nuevo con el mismo modo.
        this.picks = ids.map((id) => (roster(this.progress, 'workshop').includes(id as FighterId) ? (id as FighterId) : 'speedy'));
        this.shownMatch = null;
        return { robots: this.picks.slice() };
      },
      setPausedForScreenshot: (paused: boolean) => {
        this.paused = paused;
      },
      advanceFrames: (frames: number) => {
        // Avanza el juego a 60 cuadros/s sin depender del reloj de la pestaña (pruebas en segundo plano).
        for (let i = 0; i < frames; i++) {
          this.update(1 / 60);
          this.render(1 / 60, 1 / 60);
        }
      },
      onlineHash: () => {
        // Para comparar la pelea confirmada de los dos juegos en el mismo paso.
        const fight = this.net?.net.fight;
        return fight ? { steps: fight.steps, hash: boutHash(fight.bout), wins: fight.bout.wins.slice() } : null;
      },
      setReducedMotion: () => {},
      hideDebugUi: () => {},
    };
  }

  dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.input.dispose();
    this.touch.dispose();
    this.controls.dispose();
    this.help.dispose();
    this.account?.dispose();
    this.records?.dispose();
    clearInterval(this.cloudTimer);
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('visibilitychange', this.onBack);
    window.removeEventListener('pagehide', this.onPageHide);
    this.net?.leave();
    window.removeEventListener('storage', this.onStorage);
    this.menu.dispose();
    this.royaleMenu.dispose();
    this.onlinePanel.dispose();
    this.tournament.dispose();
    this.introUi.dispose();
    this.tutorial?.dispose();
    this.prize.dispose();
    this.unfit();
    this.islandUi.dispose();
    this.canvas.removeEventListener('pointerdown', this.onCanvasDown);
    this.canvas.removeEventListener('pointermove', this.onCanvasMove);
    this.canvas.removeEventListener('pointerup', this.onCanvasUp);
    this.canvas.removeEventListener('pointercancel', this.onCanvasCancel);
    this.select.dispose();
    this.music.dispose();
    this.sfx.dispose();
    window.removeEventListener('keydown', this.onGlobalKey);
    disposeObject3D(this.scene);
    this.renderer.dispose();
    window.__THREE_GAME_DIAGNOSTICS__ = undefined;
    window.__THREE_GAME_TEST_HOOKS__ = undefined;
  }
}
