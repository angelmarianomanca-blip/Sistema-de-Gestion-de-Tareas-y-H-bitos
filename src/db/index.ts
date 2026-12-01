import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';

const globalForDb = globalThis as unknown as {
  sigthClient?: Client;
  sigthDb?: LibSQLDatabase<typeof schema>;
};

export function createDbConnection(url?: string, authToken?: string) {
  const dbUrl = url || process.env.DATABASE_URL || 'file:./local.db';
  const token = authToken ?? process.env.DATABASE_AUTH_TOKEN;
  const client = createClient({
    url: dbUrl,
    authToken: token && token.trim() !== '' ? token : undefined,
  });
  return {
    client,
    db: drizzle(client, { schema }),
  };
}

function getSingleton() {
  if (!globalForDb.sigthDb || !globalForDb.sigthClient) {
    const conn = createDbConnection();
    globalForDb.sigthClient = conn.client;
    globalForDb.sigthDb = conn.db;
  }
  return { client: globalForDb.sigthClient, db: globalForDb.sigthDb };
}

export const db = new Proxy({} as LibSQLDatabase<typeof schema>, {
  get(_target, prop) {
    const instance = getSingleton().db;
    const value = (instance as unknown as Record<PropertyKey, unknown>)[prop];
    return typeof value === 'function' ? value.bind(instance) : value;
  },
});

export function getRawClient(): Client {
  return getSingleton().client;
}

export function resetDbSingleton(url?: string, authToken?: string) {
  const conn = createDbConnection(url, authToken);
  globalForDb.sigthClient = conn.client;
  globalForDb.sigthDb = conn.db;
  return conn;
}

export type AppDatabase = LibSQLDatabase<typeof schema>;
