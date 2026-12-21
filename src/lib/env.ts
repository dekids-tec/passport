// Las variables se validan al usarlas, no al arrancar: `next build` no necesita secretos.
// Los mensajes dicen qué falta, nunca el valor.

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Falta la variable de entorno ${name}. Revisa .env.example.`);
  return value;
}

/**
 * `DATABASE_CA`: el certificado (PEM) como texto, para Vercel, que no tiene archivos. Tiene prioridad sobre
 * `DATABASE_CA_PATH` (la ruta de un archivo local). Acepta los saltos de línea reales o escritos como `\n`.
 */
export function getDatabaseEnv(): { databaseUrl: string; ca: string | undefined; caPath: string | undefined } {
  const ca = process.env.DATABASE_CA?.trim().replace(/\\n/g, "\n");
  if (ca && !ca.includes("BEGIN CERTIFICATE")) throw new Error("DATABASE_CA no parece un certificado PEM (debe incluir BEGIN CERTIFICATE).");
  return { databaseUrl: required("DATABASE_URL"), ca: ca || undefined, caPath: process.env.DATABASE_CA_PATH?.trim() || undefined };
}

export function getSessionSecret(): string {
  const secret = required("PASAPORTE_SESSION_SECRET");
  if (secret.length < 32) throw new Error("PASAPORTE_SESSION_SECRET es muy corta: usa al menos 32 caracteres.");
  return secret;
}

export function getRateLimitSalt(): string {
  const salt = required("RATE_LIMIT_SALT");
  if (salt.length < 16) throw new Error("RATE_LIMIT_SALT es muy corta: usa al menos 16 caracteres.");
  return salt;
}

/** Dirección pública de la app (sin diagonal final), para armar los QR. */
export function getAppUrl(): string {
  const raw = required("APP_URL");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("APP_URL no es una dirección válida (por ejemplo, https://pasaporte.dekids.mx).");
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("APP_URL debe empezar con https:// (o http:// en pruebas).");
  return url.origin + url.pathname.replace(/\/+$/, "");
}
