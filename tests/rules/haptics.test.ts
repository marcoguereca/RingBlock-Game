import { describe, expect, it } from 'vitest';
import { CHEER, vibrate } from '../../src/ui/haptics';

// Vibración del festejo. Android la permite; el iPhone no, y solo queda probar con un interruptor nativo.

function fakeDoc() {
  const log: string[] = [];
  const make = (tag: string) => ({
    tag,
    type: '',
    style: {} as Record<string, string>,
    setAttribute: (name: string) => log.push(`${tag}[${name}]`),
    append: () => {},
    click: () => log.push(`${tag}.click`),
    remove: () => log.push(`${tag}.remove`),
  });
  return { log, doc: { createElement: make, body: { append: () => log.push('body.append') } } as unknown as Document };
}

describe('vibración', () => {
  it('donde se puede, vibra con el patrón del festejo', () => {
    const calls: unknown[] = [];
    const { log, doc } = fakeDoc();
    vibrate(CHEER, { vibrate: (p: unknown) => calls.push(p) > 0 } as unknown as Navigator, doc);
    expect(calls).toEqual([CHEER]);
    expect(log).toEqual([]);
  });

  it('en iPhone toca un interruptor escondido y lo quita', () => {
    const { log, doc } = fakeDoc();
    vibrate(CHEER, {} as Navigator, doc);
    expect(log).toEqual(['input[switch]', 'body.append', 'label.click', 'label.remove']);
  });
});
