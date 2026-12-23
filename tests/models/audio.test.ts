import { afterEach, describe, expect, it, vi } from 'vitest';
import { Sfx } from '../../src/audio/sfx';

/** Un audio de mentira: empieza bloqueado o permitido, como decida el navegador. */
function stubAudio(allowed: boolean): { allow: () => void } {
  let created: FakeContext | null = null;
  class FakeContext extends EventTarget {
    state = allowed ? 'running' : 'suspended';
    destination = {};
    constructor() {
      super();
      created = this;
    }
    createGain() {
      return { gain: { value: 0 }, connect: () => {} };
    }
    resume() {
      return Promise.resolve();
    }
  }
  vi.stubGlobal('window', Object.assign(new EventTarget(), { AudioContext: FakeContext }));
  return {
    allow: () => {
      created!.state = 'running';
      created!.dispatchEvent(new Event('statechange'));
    },
  };
}

describe('aviso de que ya se puede oír', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('avisa enseguida si el navegador ya deja sonar', () => {
    stubAudio(true);
    const heard = vi.fn();
    new Sfx().whenAudible(heard);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('si está bloqueado avisa una sola vez, cuando se desbloquea', () => {
    const audio = stubAudio(false);
    const heard = vi.fn();
    new Sfx().whenAudible(heard);
    expect(heard).not.toHaveBeenCalled();
    audio.allow();
    audio.allow();
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

/** Lo que pide el iPhone para que un juego suene. */
describe('sonido en iPhone', () => {
  afterEach(() => vi.unstubAllGlobals());

  function stubPhone(state: string): { resume: ReturnType<typeof vi.fn>; session: { type: string }; win: EventTarget } {
    const resume = vi.fn(() => Promise.resolve());
    class FakeContext extends EventTarget {
      state = state;
      destination = {};
      createGain() {
        return { gain: { value: 0 }, connect: () => {} };
      }
      resume = resume;
    }
    const win = Object.assign(new EventTarget(), { AudioContext: FakeContext });
    const session = { type: 'auto' };
    vi.stubGlobal('window', win);
    vi.stubGlobal('navigator', { audioSession: session });
    return { resume, session, win };
  }

  it('pide sonar aunque el teléfono esté en modo silencio', () => {
    const phone = stubPhone('running');
    new Sfx().context();
    expect(phone.session.type).toBe('playback');
  });

  it('se reanuda si el sistema lo interrumpió (llamada, otra app)', () => {
    const phone = stubPhone('interrupted');
    new Sfx().context();
    expect(phone.resume).toHaveBeenCalled();
  });

  it('un toque terminado (touchend) también lo desbloquea', () => {
    const phone = stubPhone('suspended');
    new Sfx();
    phone.win.dispatchEvent(new Event('touchend'));
    expect(phone.resume).toHaveBeenCalled();
  });
});
