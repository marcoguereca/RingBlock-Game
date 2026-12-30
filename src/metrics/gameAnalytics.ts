// Lo único que conoce el paquete de GameAnalytics. Se baja cuando el juego ya se puede usar.
// Usa piezas internas porque las funciones públicas solo encolan: por eso la versión va fija; revisar al actualizarla.
import type { ProgressStep, Sink } from './metrics';
import { PLACES, SOURCES, type Place, type Source } from './rules';

export function loadGameAnalytics(key: string, secret: string, version: string, place: Place): (source: Source) => Promise<Sink> {
  return async (source) => {
    // Los tipos anuncian un GameAnalytics suelto que el archivo para navegador no exporta.
    const { gameanalytics } = await import('gameanalytics');
    const { GameAnalytics, EGAProgressionStatus, EGAErrorSeverity } = gameanalytics;
    const STATUS: Record<ProgressStep, number> = {
      empieza: EGAProgressionStatus.Start,
      gana: EGAProgressionStatus.Complete,
      pierde: EGAProgressionStatus.Fail,
    };

    GameAnalytics.configureBuild(version);
    GameAnalytics.configureAvailableCustomDimensions01([...SOURCES]);
    GameAnalytics.configureAvailableCustomDimensions02([...PLACES]);
    GameAnalytics.setCustomDimension01(source);
    GameAnalytics.setCustomDimension02(place);

    // initialize ya manda una petición: se deja para un instante después, por si
    // la casilla se apagó mientras el paquete se bajaba.
    let started = false;
    let stopped = false;
    const start = () => {
      if (started || stopped) return;
      started = true;
      GameAnalytics.initialize(key, secret);
    };
    setTimeout(start, 0);
    /** Antes de initialize el paquete tira lo que le llegue. */
    const ready = <T extends unknown[]>(action: (...args: T) => void) => (...args: T) => {
      start();
      action(...args);
    };

    return {
      design: ready((id: string, value?: number) => GameAnalytics.addDesignEvent(id, value)),
      progress: ready((step: ProgressStep, what: string, detail?: string) => GameAnalytics.addProgressionEvent(STATUS[step], what, detail)),
      error: ready((name: string) => GameAnalytics.addErrorEvent(EGAErrorSeverity.Error, name)),
      pause: ready(() => {
        GameAnalytics.onStop();
        // Ya, antes de que el celular congele la página: si no, la ausencia contaría como juego.
        gameanalytics.threading.GAThreading.flush();
      }),
      resume: ready(() => GameAnalytics.onResume()),
      off: () => {
        stopped = true;
        // En el acto: nada de lo encolado llega a correr.
        gameanalytics.state.GAState.setEnabledEventSubmission(false);
        gameanalytics.threading.GAThreading.stopPump();
      },
    };
  };
}
