// El Durable Object que repite las peleas. No guarda nada: un Worker gratis solo tiene 10 ms de
// cálculo por petición y algunos retos tardan más; aquí hay de sobra.
import type { Build } from '../src/data/parts';
import { judgeReplay } from './records';

export class Repetidor {
  async fetch(request: Request): Promise<Response> {
    const { dia, robot, jugadas } = (await request.json()) as { dia: string; robot: Build; jugadas: string };
    return Response.json({ ticks: judgeReplay(dia, robot, jugadas) });
  }
}
