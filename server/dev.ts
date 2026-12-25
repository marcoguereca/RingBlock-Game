// Al programar (`npm run dev`), los mensajes se atienden en la computadora, con una base que se borra
// al cerrar. No se publica.
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { renderPage } from './buzon';
import { handle } from './juego';
import { memoryDb } from './memoryDb';
import { listMessages } from './mensajes';

export function mensajesDev(): Plugin {
  return {
    name: 'mensajes-dev',
    apply: 'serve',
    configureServer(server) {
      const db = memoryDb();
      server.middlewares.use('/api/cuenta', async (req: IncomingMessage, res: ServerResponse) => {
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
        const out = await handle(new Request(url, { method: req.method, headers, body: sends ? body : undefined }), { DB: await db }, new Date());
        res.statusCode = out.status;
        out.headers.forEach((value, name) => res.setHeader(name, value));
        res.end(await out.text());
      });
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
