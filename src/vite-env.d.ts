/// <reference types="vite/client" />

interface ThreeGameDiagnostics {
  frame: number;
  tick: number;
  screen: string;
  paused: boolean;
  mode: string;
  phase: string;
  winner: number | null;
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
  startRival(index: number): unknown;
  setPausedForScreenshot(paused: boolean): void | Promise<void>;
  /** Avanza N cuadros de 1/60 s de forma sincrónica. */
  advanceFrames(frames: number): void;
  setReducedMotion(enabled: boolean): void | Promise<void>;
  hideDebugUi(hidden: boolean): void | Promise<void>;
}

interface Window {
  __THREE_GAME_DIAGNOSTICS__?: ThreeGameDiagnostics;
  __THREE_GAME_TEST_HOOKS__?: ThreeGameTestHooks;
}
