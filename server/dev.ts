// Al programar (`npm run dev`), los mensajes se atienden en la computadora, con una base que se borra
// al cerrar. No se publica.
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { renderPage } from './buzon';
import { handle } from './juego';
import { memoryDb } from './memoryDb';
import { listMessages } from './mensajes';
import { TEST_KEYS, testNet } from './proveedorDePrueba';

export function mensajesDev(): Plugin {
  return {
    name: 'mensajes-dev',
    apply: 'serve',
    configureServer(server) {
      const db = memoryDb();
      // En desarrollo, «Google» y «GitHub» devuelven de una vez, siempre con la misma persona.
      const net = { ...testNet, authorize: '/api/prueba-de-entrada' };
      server.middlewares.use('/api/prueba-de-entrada', (req: IncomingMessage, res: ServerResponse) => {
        const query = new URL(req.url ?? '', 'http://dev').searchParams;
        res.statusCode = 302;
        res.setHeader('location', `${query.get('redirect_uri')}?code=101&state=${query.get('state')}`);
        res.end();
      });
      const forward = async (req: IncomingMessage, res: ServerResponse) => {
        let body = '';
        for await (const chunk of req) body += chunk;
        const headers = new Headers();
        for (const name of ['authorization', 'cookie', 'origin', 'content-type']) {
          const value = req.headers[name];
          if (typeof value === 'string') headers.set(name, value);
        }
        // La dirección completa: la galleta se compara con el `origin` de la petición.
        const url = `http://${req.headers.host}${(req as IncomingMessage & { originalUrl?: string }).originalUrl}`;
        const sends = req.method === 'POST' || req.method === 'PUT';
        const out = await handle(new Request(url, { method: req.method, headers, body: sends ? body : undefined }), { DB: await db, ...TEST_KEYS }, new Date(), net);
        res.statusCode = out.status;
        out.headers.forEach((value, name) => res.setHeader(name, value));
        // Puede haber dos galletas, y juntas en una sola línea no valen.
        if (out.headers.getSetCookie().length) res.setHeader('set-cookie', out.headers.getSetCookie());
        res.end(await out.text());
      };
      server.middlewares.use('/api/cuenta', forward);
      server.middlewares.use('/api/records', forward);
      server.middlewares.use('/api/mensajes', async (req: IncomingMessage, res: ServerResponse) => {
        let body = '';
        for await (const chunk of req) body += chunk;
        const request = new Request('http://dev/api/mensajes', { method: req.method, body: req.method === 'POST' ? body : undefined });
        res.statusCode = (await handle(request, { DB: await db }, new Date())).status;
        res.end();
      });
      // Vista de la página para leer, con los mensajes de prueba. La publicada pide pase de Access.
      server.middlewares.use('/buzon', async (_req: IncomingMessage, res: ServerResponse) => {
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(renderPage(await listMessages(await db)));
      });
    },
  };
}
