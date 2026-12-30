/// <reference types="vite/client" />

interface ThreeGameDiagnostics {
  frame: number;
  tick: number;
  screen: string;
  tutorial: string | null;
  /** Sala de espera: minijuego, momento, vuelta, marca que llevas y bloques avisados. */
  wait: { game: string; phase: string; round: number; value: number; floor: number } | null;
  /** Pelea en línea: estado, lado, pasos confirmados e ida y vuelta en ms. */
  net: { state: string; side: number | null; steps: number; rtt: number } | null;
  paused: boolean;
  mode: string;
  /** Lugar de la pelea (mar, bambu, volcan...). */
  environment: string;
  /** Pieza que está sonando, o null. */
  music: string | null;
  hazard: { kind: string | null; warning: number; gone: number; blocks: number };
  phase: string;
  winner: number | null;
  /** La calle del menú: en qué área y opción está el robot. */
  street: { area: string; station: string | null; moving: boolean };
  bout: {
    phase: string;
    round: number;
    repeats: number;
    wins: number[];
    secondsLeft: number;
    warning: number;
    tiles: number;
    matchWinner: number | null;
  };
  robots: { x: number; y: number; mode: string; facing: string; charge: number }[];
  renderer: { calls: number; triangles: number; geometries: number; textures: number };
  canvas: { clientWidth: number; clientHeight: number; width: number; height: number; dpr: number };
}

interface ThreeGameTestHooks {
  seed(value: number): void | Promise<void>;
  setState(name: string): { state: string } | Promise<{ state: string }>;
  /** Fija los robots de cada jugador ('brick' | 'speedy' | 'titan'); aplica en la próxima partida. */
  setRobots(ids: string[]): { robots: string[] };
  /** null = 2 jugadores; "facil" | "normal" | "dificil" = contra la computadora (próxima partida). */
  setOpponent(level: string | null): unknown;
  setProgress(beaten: number): unknown;
  /** Todas las piezas de rival ganadas (o solo las de la escalera). */
  setAllParts(all: boolean): unknown;
  startRival(index: number): unknown;
  /** Abre el reto de ese día (AAAA-MM-DD; sin día = hoy). */
  startChallenge(day?: string): unknown;
  startRoyale(count?: number, people?: number, level?: string): unknown;
  /** Lugar de la pelea en 1 y 2 jugadores ('mar' | 'bambu' | 'volcan'); null = el normal. */
  setEnvironment(id: string | null): { environment: string };
  setPausedForScreenshot(paused: boolean): void | Promise<void>;
  /** Avanza N cuadros de 1/60 s de forma sincrónica. */
  advanceFrames(frames: number): void;
  winMatch(): { beaten: number };
  onlineHash(): { steps: number; hash: number; wins: number[] } | null;
  setReducedMotion(enabled: boolean): void | Promise<void>;
  hideDebugUi(hidden: boolean): void | Promise<void>;
}

interface Window {
  __THREE_GAME_DIAGNOSTICS__?: ThreeGameDiagnostics;
  __THREE_GAME_TEST_HOOKS__?: ThreeGameTestHooks;
}
