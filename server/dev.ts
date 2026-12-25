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
