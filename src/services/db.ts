import { readFileSync } from "node:fs";
import { Pool, type PoolClient, type PoolConfig, type QueryResultRow } from "pg";
import { getDatabaseEnv } from "@/lib/env";

// Única puerta a Postgres. Se conecta como `pasaporte_app` (FOUNDATION §7): sin llave
// maestra de Supabase y sin su librería.
//
// Los `numeric` (montos) llegan como texto, como los entrega `pg` por defecto.
// No se registra ningún type parser: nunca se pasan a número de punto flotante.

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

// En Vercel (serverless) cada instancia abre su propio pool: chico, para no agotar el pooler de Supabase.
// Con el pooler en modo transacción (puerto 6543) no se pueden usar sentencias preparadas con nombre; aquí
// nunca se pasa `name` a `query`, así que `pg` usa el protocolo sin nombre y funciona igual.
const POOL_MAX = process.env.VERCEL ? 2 : 5;

/** `ca`: el PEM como texto (tiene prioridad); `caPath`: ruta de un archivo local. */
export function buildPoolConfig(databaseUrl: string, ca?: string, caPath?: string): PoolConfig {
  let url: URL;
  try {
    url = new URL(databaseUrl);
  } catch {
    // Sin el valor: la URL lleva la contraseña.
    throw new Error("DATABASE_URL no tiene formato de URL (postgresql://usuario:clave@host:5432/base).");
  }
  if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") {
    throw new Error("DATABASE_URL debe empezar con postgresql://");
  }
  const local = LOCAL_HOSTS.has(url.hostname);

  // Los campos se pasan sueltos, no la cadena: así un `sslmode=` dentro de la URL
  // no puede aflojar la regla de TLS de abajo.
  return {
    host: url.hostname.replace(/^\[|\]$/g, ""),
    port: url.port ? Number(url.port) : 5432,
    user: decodeURIComponent(url.username),
    password: url.password ? decodeURIComponent(url.password) : undefined,
    database: decodeURIComponent(url.pathname.slice(1)) || "postgres",
    // Fuera de localhost, siempre TLS con el certificado verificado.
    ssl: local ? false : { rejectUnauthorized: true, ...(ca ? { ca } : caPath ? { ca: readFileSync(caPath, "utf8") } : {}) },
    max: POOL_MAX,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  };
}

// Un solo pool; sobrevive a la recarga de `next dev` guardándolo en globalThis.
const globalForDb = globalThis as unknown as { pasaportePool?: Pool };

function getPool(): Pool {
  if (!globalForDb.pasaportePool) {
    const { databaseUrl, ca, caPath } = getDatabaseEnv();
    const pool = new Pool(buildPoolConfig(databaseUrl, ca, caPath));
    // Un cliente inactivo que falla no debe tumbar el proceso.
    pool.on("error", (error) => console.error("Error en una conexión inactiva de la base:", error.message));
    globalForDb.pasaportePool = pool;
  }
  return globalForDb.pasaportePool;
}

/** Lo que comparten el pool y un cliente de transacción. */
export interface Queryable {
  query<R extends QueryResultRow = QueryResultRow>(text: string, values?: unknown[]): Promise<{ rows: R[]; rowCount: number | null }>;
}

export async function query<R extends QueryResultRow = QueryResultRow>(text: string, values?: unknown[]) {
  return getPool().query<R>(text, values);
}

// BEGIN / COMMIT, y ROLLBACK si `work` falla.
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await getPool().connect();
  try {
    await client.query("begin");
    const result = await work(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}

export async function checkConnection(): Promise<{ role: string }> {
  const { rows } = await query<{ role: string }>("select current_user as role");
  return { role: rows[0].role };
}

export async function closePool(): Promise<void> {
  await globalForDb.pasaportePool?.end();
  globalForDb.pasaportePool = undefined;
}
