import { describe, expect, it, vi } from 'vitest';
import { stockBuild, buildParts } from '../../src/data/parts';
import { OnlineMode, type OnlineHooks } from '../../src/game/onlineMode';
import { WAIT, WaitRoom } from '../../src/game/waitRoom';
import { inviteCode, inviteLink, homeUrl } from '../../src/net/invite';
import type { Online, OnlineState } from '../../src/net/online';
import type { Start } from '../../src/net/protocol';
import { PAINT } from '../../src/rules/paintFloor';
import { deriveStats } from '../../src/rules/stats';
import { NO_INTENT } from '../../src/rules/types';
import { PUBLIC_URL } from '../../src/ui/share';

const inicio = { t: 'inicio', lado: 0 } as Start;
function mode() {
  const stats = deriveStats(buildParts(stockBuild('brick')));
  const save = vi.fn();
  const room = new WaitRoom([stats, stats], { paint: 0, falling: 0 }, save, () => 5);
  let hooks!: OnlineHooks;
  const net = { state: { s: 'buscando' } as OnlineState, close: vi.fn(), search: vi.fn(), join: vi.fn(), invite: vi.fn() };
  const seen: string[] = [];
  const m = new OnlineMode({ kind: 'buscar' }, room, (h) => ((hooks = h), net as unknown as Online), { onState: (s) => seen.push(s.s), onEvents: () => seen.push('eventos') });
  const go = (s: OnlineState) => {
    net.state = s;
    hooks.onState(s);
  };
  return { m, room, save, net, seen, go, hooks };
}

describe('modo en línea', () => {
  it.each([PAINT.ticks - 1, PAINT.ticks, PAINT.ticks + 1])('el rival llega al terminar un minijuego (paso %i): la marca se guarda una vez', (at) => {
    const { m, room, save, go } = mode();
    for (let i = 0; i < WAIT.readyTicks + at; i++) room.step(NO_INTENT);
    go({ s: 'encontrado', inicio });
    expect(save).toHaveBeenCalledTimes(1);
    expect([m.fighting, m.wait]).toEqual([true, null]);
  });

  it('salir al mismo tiempo que llega', () => {
    const { m, net, seen, go, hooks } = mode();
    m.leave();
    go({ s: 'encontrado', inicio });
    hooks.onEvents([]);
    expect(m.fighting).toBe(false);
    expect(net.close).toHaveBeenCalledTimes(1);
    expect(seen).toEqual([]);
  });

  it('la revancha es otra pelea, no un final', () => {
    const { m, go } = mode();
    go({ s: 'encontrado', inicio });
    go({ s: 'fin', ganador: 0, motivo: 'pelea', pide: null });
    expect(m.over).toBe(true);
    go({ s: 'encontrado', inicio });
    expect(m.over).toBe(false);
  });
});

describe('enlaces de invitación', () => {
  const code = 'ABCDEFGH23';
  it('ida y vuelta', () => {
    expect(inviteLink(code)).toBe(`${PUBLIC_URL}?sala=${code}&de=compartir`);
    expect(inviteCode(new URL(inviteLink(code)).search)).toBe(code);
  });
  it.each(['', '?sala=', '?sala=ABCDEFGH2', '?sala=<script>12', '?sala=ABCDEFGH01', '?otra=ABCDEFGH23'])('rechaza %s', (search) => expect(inviteCode(search)).toBeNull());
  it('desde itch.io se usa la página principal; al programar, la local', () => {
    expect(homeUrl({ hostname: 'html-classic.itch.zone', origin: 'https://html-classic.itch.zone' })).toBe(PUBLIC_URL);
    expect(homeUrl({ hostname: '192.168.1.5', origin: 'http://192.168.1.5:8788' })).toBe('http://192.168.1.5:8788/');
    expect(homeUrl({ hostname: '10.evil.com', origin: 'https://10.evil.com' })).toBe(PUBLIC_URL);
  });
});
