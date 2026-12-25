// Una base como la de Cloudflare D1 pero en memoria, para las pruebas y el servidor de desarrollo.
import type { Db, Statement } from './mensajes';

export async function memoryDb(): Promise<Db> {
  const { DatabaseSync } = await import('node:sqlite');
  const db = new DatabaseSync(':memory:');
  const statement = (sql: string, values: (string | number | null)[] = []): Statement => ({
    bind: (...next) => statement(sql, next as (string | number | null)[]),
    run: async () => db.prepare(sql).run(...values),
    first: async <T>() => (db.prepare(sql).get(...values) as T | undefined) ?? null,
    // node:sqlite devuelve objetos sin prototipo; se copian para que se comparen como los de D1.
    all: async <T>() => ({ results: db.prepare(sql).all(...values).map((row) => ({ ...row }) as T) }),
  });
  return { prepare: (sql) => statement(sql) };
}
