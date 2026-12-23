import { afterEach, describe, expect, it, vi } from 'vitest';
import { Music } from '../../src/audio/music';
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

/** Un motor de sonido que nace bloqueado si se crea sin un toque, como en el iPhone. */
function stubStubbornPhone(): { contexts: FakeAudio[]; tap: () => void } {
  const contexts: FakeAudio[] = [];
  let touching = false;
  class Ctx extends FakeAudio {
    constructor() {
      super(touching ? 'running' : 'suspended');
      contexts.push(this);
    }
  }
  const win = Object.assign(new EventTarget(), { AudioContext: Ctx, setInterval: () => 1, clearInterval: () => {}, setTimeout: () => 0 });
  vi.stubGlobal('window', win);
  vi.stubGlobal('navigator', {});
  vi.stubGlobal('document', { hidden: false });
  return {
    contexts,
    tap: () => {
      touching = true;
      win.dispatchEvent(new Event('touchend'));
      win.dispatchEvent(new Event('click'));
      touching = false;
    },
  };
}

const param = () => ({ value: 0, setValueAtTime: () => {}, linearRampToValueAtTime: () => {}, exponentialRampToValueAtTime: () => {}, setTargetAtTime: () => {}, cancelScheduledValues: () => {} });

class FakeAudio extends EventTarget {
  destination = {};
  currentTime = 0;
  sampleRate = 8000;
  closed = false;
  nodes = 0;
  constructor(public state: string) {
    super();
  }
  private node() {
    this.nodes++;
    return { context: this, gain: param(), frequency: param(), detune: param(), Q: param(), pan: param(), type: '', buffer: null, connect: (to: unknown) => to, disconnect: () => {}, start: () => {}, stop: () => {} };
  }
  createGain() { return this.node(); }
  createOscillator() { return this.node(); }
  createBiquadFilter() { return this.node(); }
  createBufferSource() { return this.node(); }
  createBuffer(_channels: number, length: number) { return { getChannelData: () => new Float32Array(length) }; }
  resume() { return Promise.resolve(); }
  close() { this.closed = true; this.state = 'closed'; return Promise.resolve(); }
}

describe('motor de sonido creado al cargar la página', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('si sigue bloqueado, el primer toque hace uno nuevo y suena', () => {
    const phone = stubStubbornPhone();
    const sfx = new Sfx();
    const heard = vi.fn();
    sfx.whenAudible(heard); // la bienvenida, al cargar
    expect(sfx.audible).toBe(false);
    phone.tap();
    expect(phone.contexts).toHaveLength(2);
    expect(phone.contexts[0].closed).toBe(true);
    expect(sfx.audible).toBe(true);
    expect(heard).toHaveBeenCalledTimes(1);
  });

  it('si ya suena, los toques no lo cambian', () => {
    const phone = stubStubbornPhone();
    const sfx = new Sfx();
    phone.tap();
    phone.tap();
    expect(phone.contexts).toHaveLength(1);
    expect(sfx.audible).toBe(true);
  });

  it('la música pasa al motor nuevo', () => {
    const phone = stubStubbornPhone();
    const sfx = new Sfx();
    const music = new Music(() => sfx.context());
    music.start(); // crea el primero, bloqueado
    expect(music.playing()).toBeNull();
    phone.tap();
    music.start();
    expect(music.playing()).toBe('taller');

    // Tras una llamada, el iPhone lo deja interrumpido: el siguiente toque lo rehace.
    phone.contexts.at(-1)!.state = 'interrupted';
    phone.tap();
    music.start();
    expect(phone.contexts.at(-1)!.state).toBe('running');
    expect(music.playing()).toBe('taller');
  });
});
