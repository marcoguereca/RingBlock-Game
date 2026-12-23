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
