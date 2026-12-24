// Al programar (`npm run dev`), los mensajes se atienden en la computadora, con una base que se borra
// al cerrar. No se publica.
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { handle } from './juego';
import { memoryDb } from './memoryDb';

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
    },
  };
}
